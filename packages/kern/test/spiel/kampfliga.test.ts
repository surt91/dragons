/**
 * Kampfliga (ADR 0032): Spielplan, Tabelle, Nennung zusätzlich zum selbst geführten Start, Ligapokal und die Regel,
 * dass ein einzelner Ligakampf nichts bekommt, was an Plätzen hängt.
 */
import { describe, expect, it } from 'vitest';
import {
  type Ehrung, KAMPF, KAMPFLIGA, LIGA_REIHENFOLGE, LIGEN, NENNUNGSLIMIT, RIVALEN, RIVALEN_IDS, SPIELTAG_WOCHEN, type Spielstand, type StartErgebnis,
  ZUECHTER, aushaengeschild, bereiteStartVor, championtitel, deserialisiere, ehreGestuete, eigeneZeile, festtageImJahr, hatEhrentitel,
  jahreswertung, ligaMitglieder, ligaPaarungen, ligaausgangAus, ligatabelle, nennungen, offeneSelbstStarts, pokale, pruefeSelbstFuehren,
  pruefeStart, rivalenBilanz, spielplan, stammkaempfer, startaussicht, trophaeen, trophaeenGroesse, werteStartAus, zuchtRufDeckel,
  type Veranstaltung, absoluteWoche, beendeWoche, kalender,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

declare const process: {
  getBuiltinModule(id: 'node:fs'): { readFileSync(pfad: string, kodierung: 'utf8'): string };
  getBuiltinModule(id: 'node:url'): { fileURLToPath(url: string): string };
};
const ORDNER = process.getBuiltinModule('node:url').fileURLToPath(import.meta.url).replace(/[^/\\]+$/, 'staende/');

/** Ligakampf-Veranstaltung einer Liga am n-ten Spieltag eines Jahres. */
function spieltag(jahr: number, liga: Veranstaltung['liga'], n: number): Veranstaltung {
  const f = festtageImJahr(jahr).find((x) => x.wocheImJahr === SPIELTAG_WOCHEN[n])!;
  return f.veranstaltungen.find((v) => v.liga === liga && v.disziplin === 'kampf')!;
}

/** Ein erfundenes Ergebnis eines Ligakampfs (für Szenarien ohne Minispiel). */
function ligaErgebnis(v: Veranstaltung, baender: { eigen: number; gegner: number }, drachenId = 'T1'): StartErgebnis {
  const ausgang = ligaausgangAus(baender);
  return {
    startId: `S-${v.id}`, veranstaltungId: v.id, veranstaltung: v.name, liga: v.liga, disziplin: v.disziplin, festtag: v.festtag,
    meisterschaft: v.meisterschaft, fuehrung: 'selbst', drachenId, woche: v.woche, p: 0.5, quelleP: 'spieler',
    ergebnis: ausgang === 'sieg' ? 115 : 10, direkt: true, teilnehmer: 2, rangliste: [], preisgeld: 90, rufAenderung: 0, erfahrung: 3,
    zweikampf: { gegnerErgebnis: ausgang === 'sieg' ? 8 : 112, baender }, ligakampf: { gegner: { name: 'Rotwind', gestuet: RIVALEN[0]!.name, art: 'glutdrache' }, ausgang },
  };
}

function mitDrache(seed = 1): { s: Spielstand; ids: string[] } {
  let s: Spielstand = { ...reich(leeresGestuet(seed)), woche: festtageImJahr(1)[0]!.woche };
  const ids: string[] = [];
  for (let i = 0; i < 5; i++) {
    const r = fuegeTierHinzu(s, { art: 'glutdrache', geschlecht: 'maennlich', alter: 60 });
    s = r.stand;
    ids.push(r.id);
  }
  return { s, ids };
}

describe('Spielplan', () => {
  it('sieben Rivalen je Liga und Jahr; jeder trifft jeden genau einmal, das eigene Gestüt an jedem Spieltag einen anderen', () => {
    expect(SPIELTAG_WOCHEN).toHaveLength(KAMPFLIGA.gestuete - 1);
    for (const seed of [1, 2, 3, 9]) {
      for (const jahr of [1, 2, 5]) {
        for (const liga of LIGA_REIHENFOLGE) {
          const m = ligaMitglieder(seed, jahr, liga);
          expect(new Set(m).size).toBe(KAMPFLIGA.gestuete - 1);
          const paare = new Set<string>();
          const gegner: string[] = [];
          for (let r = 0; r < SPIELTAG_WOCHEN.length; r++) {
            const p = ligaPaarungen(seed, jahr, liga, r);
            expect(p).toHaveLength(KAMPFLIGA.gestuete / 2);
            expect(p[0]!.antwortet).toBe('eigen');
            gegner.push(p[0]!.sagtAn);
            const amTag = p.flatMap((x) => [x.antwortet, x.sagtAn]);
            expect(new Set(amTag).size).toBe(KAMPFLIGA.gestuete);
            for (const x of p) paare.add([x.antwortet, x.sagtAn].sort().join('|'));
          }
          expect(paare.size).toBe((KAMPFLIGA.gestuete * (KAMPFLIGA.gestuete - 1)) / 2);
          expect(new Set(gegner).size).toBe(KAMPFLIGA.gestuete - 1);
        }
      }
    }
  });

  it('das Gestüt mit Kampf-Aushängeschild steht in dessen Liga, und sein Kämpfer dort ist das Aushängeschild', () => {
    const kampf = RIVALEN_IDS.filter((id) => ZUECHTER[id]?.disziplin === 'kampf');
    expect(kampf.length).toBeGreaterThan(0);
    for (const seed of [1, 4, 7]) {
      for (const jahr of [1, 2, 3, 4]) {
        for (const id of kampf) {
          const a = aushaengeschild(seed, id, jahr)!;
          expect(ligaMitglieder(seed, jahr, a.liga)).toContain(id);
          const s = { ...leeresGestuet(seed), woche: festtageImJahr(jahr)[0]!.woche - 1 };
          const tag = spielplan(s, a.liga, jahr).find((x) => x.gegner.rivale === id)!;
          expect(tag.gegner.aushaengeschild?.rivale).toBe(id);
          expect(tag.gegner.name).toBe(a.schild.name);
        }
      }
    }
  });
});

describe('Tabelle', () => {
  it('ohne eigene Kämpfe: jeder Rivale sieben Kämpfe, Siege und Niederlagen gehen auf, Punkte 2 / 1 / 0', () => {
    for (const seed of [2, 5]) {
      const s: Spielstand = { ...leeresGestuet(seed), woche: 25 };
      for (const liga of LIGA_REIHENFOLGE) {
        const t = ligatabelle(s, liga, 1);
        expect(t.gewertet).toBe(7);
        const rivalen = t.zeilen.filter((z) => !z.eigen);
        for (const z of rivalen) {
          expect(z.kaempfe).toBe(7);
          expect(z.siege + z.unentschieden + z.niederlagen).toBe(7);
          expect(z.punkte).toBe(KAMPFLIGA.punkte.sieg * z.siege + KAMPFLIGA.punkte.unentschieden * z.unentschieden);
          expect(z.baenderGewonnen).toBeLessThanOrEqual(7 * KAMPF.baender);
        }
        // Die Gegner des eigenen Gestüts kämpften gegen den Gastkämpfer: der zählt nicht, darum gehen Siege und Niederlagen nur ungefähr auf.
        const s0 = rivalen.reduce((a, z) => a + z.siege, 0);
        const n0 = rivalen.reduce((a, z) => a + z.niederlagen, 0);
        expect(Math.abs(s0 - n0)).toBeLessThanOrEqual(7);
        // Reihenfolge: Punkte absteigend; wer nicht gekämpft hat, steht hinten.
        const p = t.zeilen.filter((z) => z.kaempfe > 0).map((z) => z.punkte);
        expect(p).toEqual([...p].sort((a, b) => b - a));
        expect(t.zeilen.at(-1)!.eigen).toBe(true);
        // Derselbe Stand ergibt dieselbe Tabelle.
        expect(ligatabelle({ ...s }, liga, 1)).toEqual(t);
      }
    }
  });

  it('der eigene Kampf zählt sofort; sein Gegner bekommt das Gegenteil; Bänder sind abgerissen zu verloren', () => {
    const s0: Spielstand = { ...leeresGestuet(3), woche: festtageImJahr(1)[0]!.woche };
    const v = spieltag(1, 'dorf', 0);
    const vorher = ligatabelle(s0, 'dorf');
    expect(vorher.gewertet).toBe(0);
    const s: Spielstand = { ...s0, wettbewerb: { ...s0.wettbewerb, ergebnisse: [ligaErgebnis(v, { eigen: 3, gegner: 1 })] } };
    const t = ligatabelle(s, 'dorf');
    expect(t.gewertet).toBe(1);
    expect(eigeneZeile(t)).toMatchObject({ kaempfe: 1, siege: 1, punkte: KAMPFLIGA.punkte.sieg, baenderGewonnen: 2, baenderVerloren: 0 });
    const gegner = spielplan(s, 'dorf')[0]!.gegner.rivale;
    expect(t.zeilen.find((z) => z.team === gegner)).toMatchObject({ kaempfe: 1, niederlagen: 1, baenderGewonnen: 0, baenderVerloren: 2 });
    // Unentschieden bei gleich vielen Bändern.
    const u: Spielstand = { ...s0, wettbewerb: { ...s0.wettbewerb, ergebnisse: [ligaErgebnis(v, { eigen: 2, gegner: 2 })] } };
    expect(eigeneZeile(ligatabelle(u, 'dorf'))).toMatchObject({ unentschieden: 1, punkte: KAMPFLIGA.punkte.unentschieden });
    expect(spielplan(u, 'dorf')[0]).toMatchObject({ zustand: 'gespielt', ergebnis: { ausgang: 'unentschieden' } });
    expect(spielplan(u, 'dorf')[1]!.zustand).toBe('kommt');
  });
});

describe('Nennung', () => {
  it('der Ligakampf belegt keine Nennung und darf zusätzlich zum selbst geführten Start selbst gekämpft werden', () => {
    const { s, ids } = mitDrache();
    const f = festtageImJahr(1)[0]!;
    const feld = f.veranstaltungen.filter((v) => v.liga === 'dorf' && v.disziplin !== 'kampf');
    let t = s;
    let i = 0;
    for (const v of feld) {
      if (i >= NENNUNGSLIMIT) break;
      if (pruefeStart(t, v.id, ids[i]!) !== null) continue;
      t = bereiteStartVor(t, v.id, ids[i]!, { fuehrung: i === 0 ? 'selbst' : 'personal' }).stand;
      i++;
    }
    expect(nennungen(t, f.id).frei).toBe(0);
    const kampf = spieltag(1, 'dorf', 0);
    expect(pruefeStart(t, kampf.id, ids[NENNUNGSLIMIT]!)).toBeNull();
    expect(pruefeSelbstFuehren(t, kampf.id)).toBeNull();
    expect(startaussicht(t, kampf.id, ids[NENNUNGSLIMIT]!).selbstMoeglich).toBe(true);
    const r = bereiteStartVor(t, kampf.id, ids[NENNUNGSLIMIT]!);
    expect(r.vorbereitung.fuehrung).toBe('selbst');
    expect(nennungen(r.stand, f.id).frei).toBe(0);
    // Zwei Minispiele warten: zuerst der Start im Feld, dann der Ligakampf.
    const offen = offeneSelbstStarts(r.stand, f.id);
    expect(offen).toHaveLength(2);
    expect(offen[1]).toBe(r.vorbereitung.start.id);
    // Ein zweiter Ligakampf derselben Liga geht nicht; ein Drache startet höchstens einmal je Festtag.
    expect(pruefeStart(r.stand, kampf.id, ids[4]!)).toMatch(/je Gestüt/i);
    expect(pruefeStart(r.stand, spieltag(1, 'regional', 0).id, ids[0]!)).not.toBeNull();
  });
});

describe('Kein Leser von platz vergibt für Ligakämpfe etwas', () => {
  it('Siege im Ligakampf geben keinen Pokal, keine Rosette, keinen Titel, keine Urkunde und heben den Ruf-Deckel nicht', () => {
    const { s, ids } = mitDrache(4);
    let t = s;
    const v = spieltag(1, 'dorf', 0);
    // Echte Ligakämpfe mit dem Personal: Ergebnisse ohne Platz.
    const r0 = bereiteStartVor(t, v.id, ids[0]!, { fuehrung: 'personal' });
    const r = werteStartAus(r0.stand, r0.vorbereitung.start.id, 'coach');
    expect(r.ergebnis.platz).toBeUndefined();
    expect(r.stand.post.filter((b) => b.art === 'urkunde')).toHaveLength(0);
    expect(r.stand.drachen[ids[0]!]!.titel).toEqual([]);
    // Viele erfundene Siege desselben Drachen in allen Ligen.
    const siege = LIGA_REIHENFOLGE.flatMap((l) => [0, 1, 2, 3].map((n) => ligaErgebnis(spieltag(1, l, n), { eigen: 3, gegner: 0 }, ids[0]!)));
    t = { ...s, woche: 30, wettbewerb: { ...s.wettbewerb, ergebnisse: siege } };
    expect(pokale(t)).toEqual([]);
    expect(trophaeen(t).filter((x) => x.art === 'pokal' || x.art === 'rosette' || x.art === 'meisterpokal')).toEqual([]);
    expect(championtitel(t)).toEqual([]);
    expect(hatEhrentitel(t, ids[0]!)).toBe(false);
    expect(zuchtRufDeckel(t)).toBe(LIGEN.dorf.rufBis);
    for (const id of RIVALEN_IDS) for (const b of rivalenBilanz(t, id).liste) expect(b.unserPlatz).toBeNull();
    // Die Jahreswertung der anderen Disziplinen liest sie nicht.
    for (const tab of jahreswertung(t, 1).tabellen) if (tab.modus === 'feld') expect(tab.rangliste.find((x) => x.eigen)!.punkte).toBe(0);
  });

  it('der Ligapokal: Ehrung des Ersten statt Ehrenteller, zählt für Ruf-Deckel und Championtitel des Stammkämpfers', () => {
    const { s, ids } = mitDrache(6);
    const ergebnisse = SPIELTAG_WOCHEN.map((_, n) => ligaErgebnis(spieltag(1, 'regional', n), { eigen: 3, gegner: 0 }, ids[1]!));
    let t: Spielstand = { ...s, woche: absoluteWoche(1, 24), gestuet: { ...s.gestuet, ruf: 30 }, wettbewerb: { ...s.wettbewerb, ergebnisse } };
    expect(eigeneZeile(ligatabelle(t, 'regional')).rang).toBe(1);
    expect(stammkaempfer(t, 'regional', 1)).toBe(ids[1]);
    t = ehreGestuete(t).stand;
    const e = t.wettbewerb.ehrungen.find((x: Ehrung) => x.disziplin === 'kampf')!;
    expect(e).toMatchObject({ jahr: 1, liga: 'regional', rang: 1 });
    const pokal = trophaeen(t).find((x) => x.schluessel === 'ehrung:1:regional:kampf')!;
    expect(pokal.art).toBe('ligapokal');
    expect(pokal.name).toMatch(/Ligapokal Regionalliga Kampf, Jahr 1/);
    expect(trophaeenGroesse(pokal).nurOben).toBe(false);
    expect(trophaeenGroesse({ art: 'ligapokal', liga: 'koeniglich' }).nurOben).toBe(true);
    expect(zuchtRufDeckel(t)).toBe(Math.min(60, LIGEN.regional.rufBis));
    expect(t.post.at(-1)!.text).not.toMatch(/undefined/);
    // Drei Ligapokale machen den Stammkämpfer zum Champion.
    const drei: Ehrung[] = [1, 2, 3].map((jahr) => ({ ...e, jahr }));
    const mehr = [1, 2, 3].flatMap((jahr) => SPIELTAG_WOCHEN.map((_, n) => ligaErgebnis(spieltag(jahr, 'regional', n), { eigen: 3, gegner: 0 }, ids[1]!)));
    const champ: Spielstand = { ...t, woche: 80, wettbewerb: { ...t.wettbewerb, ergebnisse: mehr, ehrungen: drei } };
    expect(championtitel(champ)).toEqual([{ drachenId: ids[1], disziplin: 'kampf', woche: expect.any(Number) }]);
  });
});

describe('Alte Kampf-Ergebnisse aus der Zeit der Rangliste (ADR 0028)', () => {
  it('ein eingefrorener Stand lädt; alte Pokale bleiben, alte Kämpfe zählen in der Tabelle als Sieg oder Niederlage', () => {
    const s = deserialisiere(process.getBuiltinModule('node:fs').readFileSync(`${ORDNER}version-6-kampfrangliste.json`, 'utf8'));
    const alt = s.wettbewerb.ergebnisse.filter((e) => e.disziplin === 'kampf');
    expect(alt.length).toBeGreaterThan(3);
    expect(alt.every((e) => e.platz !== undefined && e.ligakampf === undefined)).toBe(true);
    // Die alten Pokale und Rosetten bleiben, auch die der Meisterschaft (Woche 11).
    expect(pokale(s).filter((p) => p.disziplin === 'kampf')).toHaveLength(alt.filter((e) => e.platz! <= 3).length);
    const jahr = 2;
    const imJahr = alt.filter((e) => kalender(e.woche).jahr === jahr && SPIELTAG_WOCHEN.includes(kalender(e.woche).wocheImJahr));
    const z = eigeneZeile(ligatabelle(s, 'dorf', jahr));
    expect(z.kaempfe).toBe(imJahr.length);
    expect(z.siege + z.niederlagen).toBe(imJahr.length);
    expect(z.unentschieden).toBe(0);
    // Weiterspielen bis zur Ehrung geht.
    let x = s;
    while (x.woche <= absoluteWoche(jahr, 24)) x = beendeWoche(x).stand;
    expect(eigeneZeile(ligatabelle(x, 'dorf', jahr)).kaempfe).toBe(imJahr.length);
  });
});
