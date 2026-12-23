import { describe, expect, it } from 'vitest';
import {
  HALTE, POST_MAX, type Spielstand, ZEITRAUM_BRIEFE_MAX, benenneDrache, bereiteStartVor, bestaetigeZuwendung, deserialisiere,
  festtagErledigt, festtagNennbar, haltInfo, naechsteWoche, nennungen, neuesSpiel, offenerSelbstStart, serialisiere, setzeZuwendung,
  veranstaltungFuer, verpaareDrachen, weiter, werteStartAus,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

/** Drückt „Weiter“, bis die Woche erreicht ist; liefert Stand und alle Halte (Woche, Arten). */
function bis(s0: Spielstand, woche: number): { stand: Spielstand; halte: { woche: number; arten: string[] }[] } {
  let s = s0;
  const halte: { woche: number; arten: string[] }[] = [];
  while (s.woche < woche) {
    const r = weiter(s);
    s = r.stand;
    halte.push({ woche: s.woche, arten: r.halte.map((h) => h.art) });
  }
  return { stand: s, halte };
}

function paar(seed = 1) {
  let s = leeresGestuet(seed);
  const w = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', alter: 60, aenderung: { bindung: 30, rufname: 'Asche', benannt: true } });
  const m = fuegeTierHinzu(w.stand, { art: 'funkendrache', geschlecht: 'maennlich', alter: 60, aenderung: { bindung: 30, rufname: 'Glut', benannt: true } });
  s = m.stand;
  return { s, w: w.id, m: m.id };
}

describe('Weiter bis zum nächsten Halt', () => {
  it('ein gesehenes, unversorgtes Ei hält in seiner letzten Woche noch einmal, bevor es an einen Halter geht', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { s: s0, w, m } = paar(seed);
      let s = verpaareDrachen({ ...s0, gestuet: { ...s0.gestuet, geld: 5000 } }, w, m).stand;
      const eier = Object.keys(s.eier);
      expect(eier.length).toBeGreaterThan(0);
      let gewarnt = false;
      for (let i = 0; i < 6 && eier.some((id) => s.eier[id]); i++) {
        const r = weiter(s);
        // Auch wenn „Weiter“ mehrere Wochen läuft: Vor dem Verlust steht ein dringender Halt
        if (r.halte.some((h) => h.art === 'gelege' && h.dringend)) {
          gewarnt = true;
          expect(eier.every((id) => r.stand.eier[id])).toBe(true);
        }
        s = r.stand;
      }
      expect(gewarnt).toBe(true);
      expect(eier.some((id) => s.eier[id])).toBe(false);
    }
  });

  it('Spielstart hält mit dem Plan der Jahreszeit; Bestätigen erledigt den Halt', () => {
    const s = neuesSpiel(1);
    const info = haltInfo(s);
    expect(info.halte.map((h) => [h.art, h.ort, h.entscheidung])).toEqual([['jahreszeit', 'jahreszeitplan', true]]);
    expect(info.halt!.text).toMatch(/Jahr 1 beginnt.*Schwerpunkte/);
    expect(haltInfo(bestaetigeZuwendung(s)).halte[0]!.erledigt).toBe(true);
    expect(haltInfo(bestaetigeZuwendung(s)).halt).toBeNull();
  });

  it('hält am Festtag, schreibt den Brief über den Zeitraum und nennt den Ort für die App', () => {
    const s = { ...neuesSpiel(2), eier: {} };
    const r = weiter(s);
    expect(r.stand.woche).toBe(1);
    expect(r.halt).toMatchObject({ art: 'festtag', ort: 'anschlagbrett', festtagId: 'J1-W2', entscheidung: true });
    expect(r.halt!.text).toMatch(/Festtag Frühlingsfest/);
    expect(r.bericht).toMatchObject({ von: 0, bis: 1, wochen: 1 });
    const brief = r.stand.post.find((b) => b.id === r.bericht.briefId)!;
    expect(brief).toMatchObject({ art: 'zeitraum', absender: 'Stallbursche Jost', betreff: 'Bericht zur Woche 1, Jahr 1' });
    expect(brief.text).not.toMatch(/Zuwendung|Jetzt steht an/);
    expect(brief.folgen).toEqual([`Ausgaben ${Math.round(r.bericht.finanzen.ausgaben)} Gold`, `In der Truhe ${Math.round(r.stand.gestuet.geld)} Gold`]);
    expect(r.stand.zeit.zeitraum).toMatchObject({ von: 1, wochen: 0, ereignisse: [] });
    expect(haltInfo(r.stand).halt).toMatchObject({ art: 'festtag', erledigt: false });
    // Die Einladung bleibt ein eigener Brief.
    expect(r.stand.post.some((b) => b.art === 'einladung' && b.festtagId === 'J1-W2')).toBe(true);
  });

  it('der Festtag ist erledigt, wenn niemand mehr nennbar ist und kein selbst geführter Start mehr wartet – auch mit freien Nennungen', () => {
    // Zwei startfähige Drachen, drei Nennungen: Nach beiden Nennungen bleibt eine frei.
    const { s: s0, w, m } = paar(8);
    const r = weiter(bestaetigeZuwendung(s0));
    const f = r.halt!.festtagId!;
    expect(r.halt).toMatchObject({ art: 'festtag' });
    expect(festtagNennbar(r.stand, f)).toBe(true);
    const v = (id: string) => veranstaltungFuer(r.stand, f, 'dorf', 'schau', id)!.id;
    let s = bereiteStartVor(r.stand, v(w), w, { fuehrung: 'selbst' }).stand;
    s = bereiteStartVor(s, v(m), m, { fuehrung: 'personal' }).stand;
    expect(nennungen(s, f).frei).toBe(1);
    expect(festtagNennbar(s, f)).toBe(false);
    // Der selbst geführte Start wartet noch auf das Minispiel.
    const selbst = offenerSelbstStart(s, f)!;
    expect(selbst).not.toBeNull();
    expect(festtagErledigt(s, f)).toBe(false);
    expect(haltInfo(s).halte.find((h) => h.art === 'festtag')!.erledigt).toBe(false);
    s = werteStartAus(s, selbst, 0.5).stand;
    expect(offenerSelbstStart(s, f)).toBeNull();
    expect(festtagErledigt(s, f)).toBe(true);
    expect(haltInfo(s).halte.find((h) => h.art === 'festtag')!.erledigt).toBe(true);
    expect(haltInfo(s).halt).toBeNull();
  });

  it('Schlupf, Name und Kinderstube halten; reine Phasenwechsel erscheinen nur im Bericht (ADR 0037)', () => {
    const r = weiter(neuesSpiel(3));
    expect(r.stand.woche).toBe(1);
    expect(r.halte.map((h) => h.art)).toEqual(['schlupf', 'namenGeben', 'festtag']);
    const kind = r.halte[0]!.drachenId!;
    expect(r.halte[0]).toMatchObject({ ort: 'bruthaus' });
    const s = benenneDrache(r.stand, kind, 'Flämmchen');
    expect(haltInfo(s).halte.find((h) => h.art === 'namenGeben')!.erledigt).toBe(true);
    const lauf = bis(s, 14);
    const arten = lauf.halte.flatMap((h) => h.arten);
    expect(arten).not.toContain('phasenwechsel');
    expect(arten).not.toContain('erwachsen');
    expect(arten).toContain('kinderstube');
    // Die Kinderstube hält nur einmal, auch über die Bedenkzeit.
    expect(arten.filter((x) => x === 'kinderstube')).toHaveLength(1);
  });

  it('ein legebereites Weibchen hält nur beim ersten Auftreten, nicht jede Woche', () => {
    const { s: s0, w } = paar(4);
    const s = aendereDrache(s0, w, { letztesGelege: -11 });
    const lauf = bis(s, 24);
    const verpaarung = lauf.halte.filter((h) => h.arten.includes('verpaarung'));
    expect(verpaarung.map((h) => h.woche)).toEqual([1]);
    // Kein Halt ohne Anlass: nur Festtage, Jahreszeiten und der eine Zuchthalt.
    expect(lauf.halte.every((h) => h.arten.length > 0)).toBe(true);
  });

  it('ein ruhiges Vierteljahr braucht wenige Klicks: Festtage und der Beginn der nächsten Jahreszeit', () => {
    const { s } = paar(5);
    const lauf = bis(setzeZuwendung(s, []), 6);
    expect(lauf.halte.map((h) => [h.woche, h.arten.join('+')])).toEqual([[1, 'festtag'], [4, 'festtag'], [6, 'jahreszeit']]);
    // Ohne einen startfähigen Drachen hält auch kein Festtag.
    const jung = fuegeTierHinzu(leeresGestuet(6), { geschlecht: 'weiblich', alter: 0, aenderung: { benannt: true } });
    expect(bis(jung.stand, 6).halte.flatMap((h) => h.arten)).not.toContain('festtag');
  });

  it('Abschied, Warnungen und Bindungsmomente halten', () => {
    const { s: s0, w, m } = paar(7);
    let s = aendereDrache(s0, w, { geschluepft: -1000 });
    let r = weiter(s);
    expect(r.halt).toMatchObject({ art: 'abschied', drachenId: w, ort: 'post' });
    expect(r.halt!.briefId).toBeDefined();
    // Notunterbringung: eine Warnung je Jahreszeit.
    s = s0;
    for (let i = 0; i < 3; i++) s = fuegeTierHinzu(s, { geschlecht: 'maennlich', alter: 40 }).stand;
    const lauf = bis(s, 6);
    expect(lauf.halte.flatMap((h) => h.arten).filter((x) => x === 'warnung')).toHaveLength(1);
    // Bindungsmoment.
    s = setzeZuwendung(aendereDrache(s0, m, { bindung: 49.9 }), [{ taetigkeit: 'spielen', ziel: m }]);
    r = weiter(s);
    expect(r.halt).toMatchObject({ art: 'bindungsmoment', drachenId: m, ort: 'post' });
    expect(r.halt!.text).toBe('Glut und du: Verbunden.');
  });

  it('„Weiter“ ergibt deterministisch dasselbe wie die Einzelschritte', () => {
    let a = neuesSpiel(8);
    let b = a;
    for (let i = 0; i < 20; i++) {
      const r = weiter(a);
      a = r.stand;
      let q = naechsteWoche(b);
      const berichte = [...q.bericht.wochenberichte];
      while (q.halte.length === 0) {
        q = naechsteWoche(q.stand);
        berichte.push(...q.bericht.wochenberichte);
      }
      b = q.stand;
      expect(b).toEqual(a);
      expect(q.halte).toEqual(r.halte);
      expect(berichte).toEqual(r.bericht.wochenberichte);
      expect(weiter(neuesSpiel(8)).stand).toEqual(weiter(neuesSpiel(8)).stand);
    }
    // Einzelschritt ohne Halt: kein Brief, der Zeitraum wächst.
    const ruhig = naechsteWoche(paar(9).s);
    expect(ruhig.halte.length > 0 || ruhig.stand.zeit.zeitraum.wochen === 1).toBe(true);
    expect(weiter(paar(9).s, { maxWochen: 1 }).stand).toEqual(ruhig.stand);
  });

  it('die Post läuft nicht über: höchstens 200 Briefe, höchstens 30 Berichte über einen Zeitraum', () => {
    let s = neuesSpiel(10);
    let stopps = 0;
    while (s.woche < 8 * 24) {
      s = weiter(s).stand;
      stopps++;
    }
    expect(stopps).toBeGreaterThan(8 * 12);
    expect(s.post.length).toBeLessThanOrEqual(POST_MAX);
    expect(s.post.filter((b) => b.art === 'zeitraum').length).toBeLessThanOrEqual(ZEITRAUM_BRIEFE_MAX);
    expect(Object.keys(s.zeit.gesehen).length).toBeLessThan(80);
    expect(Object.values(s.zeit.gesehen).every((w) => w >= s.woche - HALTE.gedaechtnisWochen)).toBe(true);
  });

  it('Halte und Zeitraum überstehen Speichern und Laden', () => {
    let s = neuesSpiel(11);
    s = weiter(weiter(s).stand).stand;
    s = naechsteWoche(s).stand;
    const geladen = deserialisiere(serialisiere(s));
    expect(geladen).toEqual(s);
    expect(haltInfo(geladen)).toEqual(haltInfo(s));
    expect(weiter(geladen)).toEqual(weiter(s));
  });
});
