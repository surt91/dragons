import { describe, expect, it } from 'vitest';
import {
  type Spielstand, bereiteStartVor, eigeneDrachen, festtagInWoche, haltInfo, kalender, neuesSpiel,
  nennungen, pruefeStart, pruefeVorhaben, waehleVorhaben, weiter, werteStartAus,
} from '@drachen/kern';
import { haltKurz, haltZiel, istOffen, leistenAnlass, offenText, offeneHalte, rueckfragen } from '../src/lib/halte.ts';
import { RAUM_IDS, danebenSchliesst, fensterAusText, wegklickbar } from '../src/lib/fenster.ts';
import { DEMOS } from '../src/lib/demo.ts';

/** Am Festtag: alle möglichen Nennungen, den ersten selbst führen, alle austragen (wie die App). */
function festtagSpielen(s0: Spielstand): Spielstand {
  let s = s0;
  const f = festtagInWoche(s.woche);
  if (!f) return s;
  for (const d of eigeneDrachen(s)) {
    const v = f.veranstaltungen.find((x) => pruefeStart(s, x.id, d.id) === null);
    if (v) s = bereiteStartVor(s, v.id, d.id).stand;
  }
  for (const start of s.wettbewerb.offeneStarts.filter((x) => x.festtag === f.id)) {
    s = werteStartAus(s, start.id, start.fuehrung === 'selbst' ? 0.5 : 'coach').stand;
  }
  return s;
}

/** Spielstand für die Kurzformen der Fenster-Adressen. */
const stand0 = neuesSpiel(1);

describe('Halte in der Oberfläche', () => {
  it('Spielstart: Plan der Jahreszeit ist offen, „Weiter“ fragt nach – mit einem Vorhaben nicht mehr', () => {
    const s = neuesSpiel(7);
    const offen = offeneHalte(s);
    expect(offen.map((h) => h.art)).toContain('jahreszeit');
    expect(haltZiel(s, offen.find((h) => h.art === 'jahreszeit')!).fenster).toEqual({ art: 'jahreszeit' });
    expect(rueckfragen(s).map((r) => r.art)).toEqual(['jahreszeit']);
    const b = waehleVorhaben(s, 'wanderzeit');
    expect(offeneHalte(b)).toHaveLength(0);
    expect(rueckfragen(b)).toHaveLength(0);
  });

  it('ein ganzes Jahr: jeder Halt führt an einen gültigen Ort, Festtage sind nach dem Austragen erledigt', () => {
    let s = waehleVorhaben(neuesSpiel(11), 'wanderzeit');
    const arten = new Set<string>();
    let festtage = 0;
    for (let i = 0; i < 60 && kalender(s.woche).jahr === 1; i++) {
      s = weiter(s).stand;
      for (const h of haltInfo(s).halte) {
        arten.add(h.art);
        const ziel = haltZiel(s, h);
        expect(ziel.knopf.length, h.art).toBeGreaterThan(0);
        expect(haltKurz(s, h).length, h.art).toBeGreaterThan(0);
        if (ziel.raum) expect(RAUM_IDS).toContain(ziel.raum);
        if (ziel.raum === 'box') expect(s.drachen[ziel.parameter!], h.art).toBeDefined();
        if (ziel.fenster?.art === 'ei') expect(s.eier[ziel.fenster.eiId]).toBeDefined();
        if (ziel.fenster?.art === 'bindungsmoment') expect(s.post.some((b) => b.id === (ziel.fenster as { briefId: string }).briefId)).toBe(true);
      }
      const festHalt = haltInfo(s).halte.find((h) => h.art === 'festtag');
      if (festHalt) {
        expect(istOffen(festHalt)).toBe(true);
        // Offene Entscheidungen gehen dem nächsten Anlass vor; ein Klick öffnet sie wie das Fähnchen.
        expect(leistenAnlass(s)).toMatchObject({ text: expect.stringMatching(/^Noch offen: .*Festtag/), ziel: { fenster: { art: 'halt' } } });
        expect(rueckfragen(s).some((r) => r.art === 'festtag')).toBe(true);
        s = festtagSpielen(s);
        festtage++;
        expect(nennungen(s, festHalt.festtagId!).starts.length).toBeGreaterThan(0);
        expect(istOffen(haltInfo(s).halte.find((h) => h.art === 'festtag')!)).toBe(false);
        if (offeneHalte(s).length === 0) expect(leistenAnlass(s).text).toBe(`Diese Woche: ${festtagInWoche(s.woche)!.name}`);
      } else if (offeneHalte(s).length === 0) {
        const anlass = leistenAnlass(s);
        expect(anlass.text).toMatch(/ (nächste Woche|in \d+ Wochen)$/);
        expect(anlass.ziel.fenster?.art).toBe('anschlagbrett');
      }
      if (pruefeVorhaben(s, 'wanderzeit') === null) s = waehleVorhaben(s, 'wanderzeit');
    }
    expect(kalender(s.woche).jahr).toBe(2);
    expect(festtage).toBe(8);
    expect(arten).toContain('jahreszeit');
    expect(arten).toContain('schlupf');
  });

  it('Eier ohne Nest: „Weiter“ fragt erst in der letzten Woche nach, alle in einer Frage', () => {
    let s = DEMOS.ausgebaut().stand;
    const eier = (st: Spielstand) => rueckfragen(st).filter((r) => r.art === 'gelege');
    const gelagert = (st: Spielstand) => Object.values(st.eier).filter((e) => e.zustand === 'gelagert').length;
    for (let i = 0; i < 4 && eier(s).length === 0; i++) s = weiter(s, { maxWochen: 1 }).stand;
    const n = gelagert(s);
    expect(n).toBeGreaterThan(1);
    expect(eier(s)).toEqual([{ art: 'gelege', text: `${n} Eier ohne Nest gehen nächste Woche an Halter.`, ziel: { raum: 'bruthaus', fenster: { art: 'eierkiste' }, knopf: 'Zur Eierkiste' } }]);
    // die Frage sagt die Wahrheit: eine Woche später sind sie weg
    expect(gelagert(weiter(s, { maxWochen: 1 }).stand)).toBe(0);
    const eines = Object.values(s.eier).find((e) => e.zustand === 'gelagert')!;
    const uebrig = { ...s, eier: Object.fromEntries(Object.entries(s.eier).filter(([, e]) => e.zustand !== 'gelagert' || e === eines)) };
    expect(eier(uebrig)).toMatchObject([{ text: 'Ein Ei ohne Nest geht nächste Woche an einen Halter.', ziel: { fenster: { art: 'ei', eiId: eines.id } } }]);
  });

  it('Statuszeile: Briefe heißen nach ihrer Art, Gleiches wird gezählt, ohne Rufnamen steht „Schlüpfling“', () => {
    const halt = (art: 'brief' | 'gelege' | 'kinderstube', mehr: object) => ({ art, text: '', schluessel: art, ort: 'post', entscheidung: true, dringend: false, ...mehr }) as const;
    const anfrage = { ...stand0, post: [{ ...stand0.post[0]!, id: 'B9', art: 'deckanfrage' as const }] };
    expect(haltKurz(anfrage, halt('brief', { briefId: 'B9' }))).toBe('Deckanfrage');
    const d = Object.values(stand0.drachen)[0]!;
    const namenlos = { ...stand0, drachen: { ...stand0.drachen, [d.id]: { ...d, benannt: false } } };
    expect(haltKurz(namenlos, halt('kinderstube', { drachenId: d.id }))).toBe('Schlüpfling: Kinderstube');
    expect(offenText(stand0, [halt('gelege', { eiId: 'E1' }), halt('gelege', { eiId: 'E2' })])).toBe('Noch offen: 2 Eier warten');
  });

  it('Fenster-Kurztexte für die neuen Fenster', () => {
    expect(fensterAusText('jahreszeit', stand0)).toEqual({ art: 'jahreszeit' });
    expect(fensterAusText('halt', stand0)).toEqual({ art: 'halt' });
    expect(fensterAusText('ausflug:D1', stand0)).toEqual({ art: 'ausflug', drachenId: 'D1' });
    expect(fensterAusText('technik:D2', stand0)).toEqual({ art: 'technik', drachenId: 'D2' });
    expect(fensterAusText('bindungsmoment:B3-1', stand0)).toEqual({ art: 'bindungsmoment', briefId: 'B3-1' });
    expect(fensterAusText('ergebnis:J1-W2', stand0)).toEqual({ art: 'ergebnis', festtagId: 'J1-W2' });
    expect(fensterAusText('standardtafel:wyvern', stand0)).toEqual({ art: 'standardtafel', artId: 'wyvern' });
    expect(fensterAusText('weiterFragen:einzel', stand0)).toEqual({ art: 'weiterFragen', einzel: true });
    expect(fensterAusText('kinderstube', stand0)).toEqual({ art: 'kinderstube' });
    expect(fensterAusText('wochenprogramm', stand0)).toBeNull();
  });

  it('Vorführstände: Kinderstube bewohnt, „ausgebaut“ am Festtag mit einem selbst geführten offenen Start', () => {
    const k = DEMOS.kinderstube().stand;
    expect(Object.values(k.drachen).some((d) => d.kinderstube && d.benannt)).toBe(true);
    const a = DEMOS.ausgebaut().stand;
    expect(festtagInWoche(a.woche)).not.toBeNull();
    expect(a.wettbewerb.offeneStarts.some((x) => x.fuehrung === 'selbst')).toBe(true);
  });

  it('Kurzformen der Adresse löst der Spielstand auf; ohne passenden Eintrag öffnet sich nichts', () => {
    const a = DEMOS.ausgebaut().stand;
    const selbst = a.wettbewerb.offeneStarts.find((x) => x.fuehrung === 'selbst')!;
    expect(fensterAusText('minispiel:erster', a)).toEqual({ art: 'minispiel', startId: selbst.id });
    expect(fensterAusText('minispiel:erster', stand0)).toBeNull();
    expect(fensterAusText('ergebnis:letzter', stand0)).toBeNull();
    expect(fensterAusText('bindungsmoment:erster', stand0)).toBeNull();
    expect(fensterAusText('ei:gelege', stand0)).toBeNull();
    const mitBrief = { ...stand0, post: [...stand0.post, { ...stand0.post[0]!, id: 'B-neu', art: 'zeitraum' as const }] };
    expect(fensterAusText('brief:zeitraum', mitBrief)).toEqual({ art: 'brief', briefId: 'B-neu' });
    expect(fensterAusText('brief:B7', stand0)).toEqual({ art: 'brief', briefId: 'B7' });
  });

  it('nur ein laufendes Minispiel lässt sich nicht wegklicken; der Übungslauf schon', () => {
    expect(wegklickbar({ art: 'minispiel', startId: 'S1' })).toBe(false);
    expect(wegklickbar({ art: 'uebungslauf', drachenId: 'D1', ziel: { disziplin: 'schau' } })).toBe(true);
    expect(wegklickbar({ art: 'post' })).toBe(true);
    expect(wegklickbar({ art: 'rivalenVorstellung', rivaleId: 'ammerland' })).toBe(true);
  });

  it('die Gründung schließt mit Esc, aber nicht durch einen Klick daneben', () => {
    expect(wegklickbar({ art: 'gruenden' })).toBe(true);
    expect(danebenSchliesst({ art: 'gruenden' })).toBe(false);
    expect(danebenSchliesst({ art: 'einstieg' })).toBe(true);
    expect(danebenSchliesst({ art: 'minispiel', startId: 'S1' })).toBe(false);
  });

  it('Rivalen-Begegnung als Halt führt zur Vorstellungs-Szene und Kurztext nennt das Gestüt', () => {
    const halt = {
      art: 'rivalenBegegnung',
      text: 'Du bist Gräfin Adelheid von Ammerland begegnet.',
      schluessel: 'rivale:ammerland',
      ort: 'rivale',
      entscheidung: false,
      dringend: false,
      rivaleId: 'ammerland',
    } as const;
    expect(haltZiel(stand0, halt)).toEqual({
      fenster: { art: 'rivalenVorstellung', rivaleId: 'ammerland' },
      knopf: 'Begegnung ansehen',
    });
    expect(haltKurz(stand0, halt)).toBe('Haus Ammerland');
    expect(fensterAusText('rivalenVorstellung:ammerland', stand0)).toEqual({
      art: 'rivalenVorstellung',
      rivaleId: 'ammerland',
    });
  });
});
