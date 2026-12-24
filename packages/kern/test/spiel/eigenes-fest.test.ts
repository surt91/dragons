import { describe, expect, it } from 'vitest';
import {
  type Ausschreibung, FEST_ARTEN, FEST_ART, FEST_STUFE, FEST_STUFEN, LIGEN, NENNUNGSLIMIT, RIVALEN_MIT_GESICHT, type RivaleId, type SpielArt, type Spielstand,
  VERHAELTNIS_STUFE, VERHAELTNIS_STUFEN, anschlagbrett, beendeWoche, bereiteStartVor, feldBesetzung, festGrund, festkosten, festtag, festtagDerWoche,
  festtagInWoche, kalender, kalenderVorschau, deserialisiere, naechsterAnlass, naechsterFesttermin, pruefeEigenesFest, pruefeStart, richteFestAus,
  rivaleVon, rivalenBilanz, rivalenVerhaeltnis, serialisiere, titelName, turnierTeilnehmerListe, veranstaltung, verhaeltnisMindestens, weiter, werteStartAus,
} from '../../src/index.ts';
import { SCHWIERIGKEITEN } from '../../src/spiel/daten/schwierigkeit.ts';
import { AUSSCHREIBUNGEN } from '../../src/spiel/daten/eigenes-fest.ts';
import { baueEigenesFest } from '../../src/spiel/festtage.ts';
import type { Schwierigkeit } from '../../src/spiel/typen.ts';
import { spiele } from '../../werkzeuge/spieler.ts';
import { fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

/** Ein Gestüt, das alle Rivalen kennt, mit drei startfähigen Drachen. */
function gastgeber(seed = 5, ruf = 70, art: SpielArt = 'glutdrache'): { s: Spielstand; ids: string[] } {
  let s: Spielstand = { ...leeresGestuet(seed), woche: 2 };
  const ids: string[] = [];
  for (let i = 0; i < 3; i++) {
    const r = fuegeTierHinzu(s, { art, geschlecht: 'maennlich', entwicklung: 1, aenderung: { erfahrung: { schau: 100, rennen: 100, zielschiessen: 100, kampf: 100 } } });
    s = r.stand;
    ids.push(r.id);
  }
  const begegnet = Object.fromEntries(RIVALEN_MIT_GESICHT.map((rivale) => [rivale, { rivale, anlass: 'podest' as const, woche: 0 }]));
  return { s: { ...s, gestuet: { ...s.gestuet, geld: 20000, ruf }, rivalen: { begegnet } }, ids };
}
const gaeste: readonly RivaleId[] = ['kaltfurt', 'silberquell'];
const fest = (teil: Partial<Ausschreibung> = {}): Ausschreibung => ({ stufe: 'mittel', art: 'schau', gaeste, ...teil });
function bisZumFest(s: Spielstand): Spielstand {
  while (s.woche < s.eigenesFest!.woche) s = beendeWoche(s).stand;
  return s;
}

describe('Eigener Festtag (ADR 0049)', () => {
  it('liegt nie auf einem Festtag des Kalenders', () => {
    for (let w = 0; w < 96; w++) {
      const t = naechsterFesttermin(w);
      expect(t).toBeGreaterThan(w);
      expect(festtagInWoche(t)).toBeNull();
    }
  });

  it('jede Ausschreibung hat eine Kennung, aus der allein das Fest wieder entsteht', () => {
    for (const a of AUSSCHREIBUNGEN.values()) {
      const f = baueEigenesFest(27, a);
      expect(festtag(f.id)).toEqual(f);
      expect(veranstaltung(f.veranstaltungen[0]!.id)).toEqual(f.veranstaltungen[0]);
    }
    expect(() => festtag('J2-W4-hof-klein-schau-niemand')).toThrow();
    expect(() => veranstaltung('J2-W4-hof-klein-schau-niemand-wettbewerb')).toThrow();
  });

  it('bleibt immer eine Ausgabe, selbst wenn jede eigene Anmeldung den ersten Preis holt', () => {
    for (const schwierigkeit of Object.keys(SCHWIERIGKEITEN) as Schwierigkeit[]) {
      for (const stufe of FEST_STUFEN) {
        for (let n = 1; n <= FEST_STUFE[stufe].gaesteHoechstens; n++) {
          const k = festkosten({ schwierigkeit }, stufe, n);
          const zurueck = NENNUNGSLIMIT * Math.max(...FEST_STUFE[stufe].preisgeld);
          expect(k.gesamt).toBe(k.preisgeld + k.bewirtung + k.gaeste);
          expect((k.gesamt - zurueck) / k.gesamt, `${schwierigkeit} ${stufe} ${n}`).toBeGreaterThan(0.25);
        }
      }
    }
  });

  it('prüft Ruf, Gäste, Geld und einmal im Jahr', () => {
    const { s } = gastgeber();
    expect(pruefeEigenesFest(s, fest())).toBeNull();
    expect(pruefeEigenesFest(s, fest({ gaeste: [] }))).toMatch(/mindestens einen Gast/);
    expect(pruefeEigenesFest(s, fest({ stufe: 'klein', gaeste: RIVALEN_MIT_GESICHT }))).toMatch(/Mehr als 2/);
    expect(pruefeEigenesFest(s, fest({ gaeste: ['nebelmoor'] }))).toMatch(/kennst du noch nicht/);
    expect(pruefeEigenesFest({ ...s, rivalen: { begegnet: {} } }, fest())).toMatch(/kennst du noch nicht/);
    expect(pruefeEigenesFest({ ...s, gestuet: { ...s.gestuet, ruf: 59 } }, fest({ stufe: 'gross' }))).toMatch(/Ruf 60/);
    expect(pruefeEigenesFest({ ...s, gestuet: { ...s.gestuet, geld: festkosten(s, 'mittel', 2).gesamt - 1 } }, fest())).toMatch(/Nicht genug Geld/);
    let x = richteFestAus(s, fest());
    expect(x.gestuet.geld).toBe(s.gestuet.geld - festkosten(s, 'mittel', 2).gesamt);
    expect(() => richteFestAus(x, fest())).toThrow(/steht schon/);
    x = beendeWoche(bisZumFest(x)).stand;
    expect(festGrund(x)).toMatch(/Dieses Jahr/);
    while (kalender(naechsterFesttermin(x.woche)).jahr === 1) x = beendeWoche(x).stand;
    expect(festGrund(x)).toBeNull();
  });

  it('steht im Kalender und lässt die eigenen Drachen antreten wie an jedem Festtag', () => {
    const { s: s0, ids } = gastgeber();
    let s = richteFestAus(s0, fest({ art: 'flugrennen' }));
    expect(kalenderVorschau(s).some((v) => v.gaeste)).toBe(true);
    // „Weiter“ hält in der Woche des Fests.
    let r = weiter(s);
    while (r.stand.woche < s.eigenesFest!.woche) r = weiter(r.stand);
    expect(r.stand.woche).toBe(s.eigenesFest!.woche);
    expect(r.halte.some((h) => h.art === 'festtag' && h.festtagId === festtagDerWoche(s, r.stand.woche)!.id)).toBe(true);
    s = bisZumFest(s);
    const brett = anschlagbrett(s);
    expect(brett.heute).toBe(true);
    expect(brett.eintraege).toHaveLength(1);
    expect(naechsterAnlass(s)).toMatchObject({ name: 'Hoffest', inWochen: 0 });
    const v = brett.eintraege[0]!.veranstaltung;
    expect(brett.eintraege[0]!.zugang).toBeNull();
    const geld = s.gestuet.geld;
    for (const id of ids) {
      expect(pruefeStart(s, v.id, id)).toBeNull();
      const a = bereiteStartVor(s, v.id, id);
      const r = werteStartAus(a.stand, a.vorbereitung.start.id, 'coach');
      expect(r.ergebnis.preisgeld).toBe(v.preisgeld[r.ergebnis.platz! - 1] ?? 0);
      s = r.stand;
    }
    expect(s.gestuet.geld - geld).toBe(s.wettbewerb.ergebnisse.reduce((x, e) => x + e.preisgeld, 0));
    // Die Bilanz kennt die Gäste auch noch, wenn ein anderes Fest im Stand steht.
    const { eigenesFest: _, ...danach } = s;
    for (const g of gaeste) expect(rivalenBilanz(danach, g).begegnungen).toBe(1);
  });

  it('jede Art lässt sich austragen, auch mit einem Sieg samt Titel und Urkunde', () => {
    for (const art of FEST_ARTEN) {
      let gesiegt = false;
      for (let seed = 1; seed <= 25 && !gesiegt; seed++) {
        const { s: s0, ids } = gastgeber(seed, 70, art === 'flugrennen' ? 'wyvern' : 'glutdrache');
        const s = bisZumFest(richteFestAus(s0, fest({ stufe: 'klein', art })));
        const v = festtagDerWoche(s, s.woche)!.veranstaltungen[0]!;
        expect(v.disziplin).toBe(FEST_ART[art].disziplin);
        const a = bereiteStartVor(s, v.id, ids[0]!);
        const r = werteStartAus(a.stand, a.vorbereitung.start.id, 1);
        expect(r.ergebnis.platz).toBeGreaterThan(0);
        if (r.ergebnis.platz !== 1) continue;
        gesiegt = true;
        const titel = r.stand.drachen[ids[0]!]!.titel.find((t) => t.art === 'sieger')!;
        expect(titelName(titel)).toMatch(/^Sieger Hoffest: /);
        expect(r.stand.post.at(-1)!.text).toMatch(/beim Hoffest/);
      }
      expect(gesiegt, art).toBe(true);
    }
  });

  it('geladene Rivalen stehen in jeder Art und Stufe sicher im Feld', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const { s } = gastgeber(seed);
      for (const stufe of FEST_STUFEN) for (const art of FEST_ARTEN) {
        const a = fest({ stufe, art, gaeste: RIVALEN_MIT_GESICHT.slice(0, stufe === 'klein' ? 2 : 3) });
        const v = baueEigenesFest(3, a).veranstaltungen[0]!;
        const feld = feldBesetzung(seed, v);
        expect(feld).toHaveLength(7);
        expect(new Set(feld.map((x) => x.rivale.name)).size).toBe(7);
        for (const g of a.gaeste) expect(feld.some((x) => 'id' in x.rivale && x.rivale.id === g), `${seed} ${art} ${g}`).toBe(true);
        if (v.modus === 'turnier') {
          const liste = turnierTeilnehmerListe(s, v, SCHWIERIGKEITEN.ausgewogen);
          expect(liste).toHaveLength(8);
          expect(new Set(liste.map((t) => rivaleVon(t) ?? 'eigen')).size).toBe(8);
          for (const g of a.gaeste) expect(liste.some((t) => rivaleVon(t) === g)).toBe(true);
        }
      }
    }
  });

  it('bringt danach Ruf bis zum Deckel der Liga, ein besseres Verhältnis und genau einen Dankesbrief', () => {
    for (const [stufe, ruf] of [['klein', 24], ['klein', 70], ['mittel', 30], ['gross', 99]] as const) {
      const def = FEST_STUFE[stufe];
      const s = bisZumFest(richteFestAus(gastgeber(3, ruf).s, fest({ stufe })));
      const nachher = beendeWoche(s).stand;
      expect(nachher.gestuet.ruf - s.gestuet.ruf).toBe(Math.max(0, Math.min(def.ruf, LIGEN[def.liga].rufBis - ruf)));
      for (const g of RIVALEN_MIT_GESICHT) expect(rivalenVerhaeltnis(nachher, g)!.punkte).toBe(gaeste.includes(g) ? def.verhaeltnis : 0);
      const dank = nachher.post.filter((b) => b.rivale?.anlass === 'festdank');
      expect(dank).toHaveLength(1);
      expect(gaeste).toContain(dank[0]!.rivale!.id);
      expect(dank[0]!.folgen!.length).toBe(1 + gaeste.length);
      expect(beendeWoche(nachher).stand.post.filter((b) => b.rivale?.anlass === 'festdank')).toHaveLength(1);
    }
  });

  it('das Verhältnis kennt Stufen und gilt nur für Rivalen, denen man begegnet ist', () => {
    const { s } = gastgeber();
    for (const stufe of VERHAELTNIS_STUFEN) {
      const x: Spielstand = { ...s, rivalen: { ...s.rivalen, verhaeltnis: { kaltfurt: VERHAELTNIS_STUFE[stufe].ab } } };
      expect(rivalenVerhaeltnis(x, 'kaltfurt')!.stufe).toBe(stufe);
      expect(verhaeltnisMindestens(x, 'kaltfurt', stufe)).toBe(true);
      expect(verhaeltnisMindestens(x, 'silberquell', stufe)).toBe(stufe === 'bekannt');
      expect(verhaeltnisMindestens({ ...x, rivalen: { ...x.rivalen, begegnet: {} } }, 'kaltfurt', 'bekannt')).toBe(false);
    }
    expect(rivalenVerhaeltnis(s, 'nebelmoor')).toBeNull();
  });

  it('ein Stand ohne die neuen Felder lädt; mit ihnen kommt er unverändert zurück', () => {
    const { s } = gastgeber();
    const alt = deserialisiere(serialisiere(s));
    expect(alt.eigenesFest).toBeUndefined();
    expect(rivalenVerhaeltnis(alt, 'kaltfurt')).toMatchObject({ punkte: 0, stufe: 'bekannt' });
    expect(beendeWoche(alt).stand.eigenesFest).toBeUndefined();
    const neu = beendeWoche(bisZumFest(richteFestAus(alt, fest()))).stand;
    expect(deserialisiere(serialisiere(neu))).toEqual(neu);
  });

  it('der simulierte Spieler richtet Feste aus und spielt sie zu Ende', () => {
    const s = spiele(3, { haltung: 'zucht', p: 0.6, hoffest: true }, { jahre: 3 });
    expect(s.woche).toBe(72);
    expect(s.eigenesFest).toBeDefined();
    expect(Object.values(s.rivalen.verhaeltnis ?? {}).some((x) => x > 0)).toBe(true);
    expect(s.wettbewerb.ergebnisse.some((e) => veranstaltung(e.veranstaltungId).gaeste)).toBe(true);
  }, 60000);
});
