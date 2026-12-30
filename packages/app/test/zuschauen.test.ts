/** Dem Coach zuschauen (ADR 0067): Die App zeigt genau den Lauf, den der Kern wertet. */
import { describe, expect, it } from 'vitest';
import {
  type SchiessGegner, type Spielstand, coachSchuetze, echtzeitkampf as ek, kampfVerlauf, offeneSelbstStarts, personalLauf, phaenotypVon,
  schauErgebnis, schauProgramm, schiessstand, setzeFuehrung, startvorbereitung, treteAn, werteStartAus, werteTurnierRundeAus, zuschauStarts,
} from '@drachen/kern';
import { DEMOS, type DemoName } from '../src/lib/demo.ts';
import * as schau from '../src/minispiele/schau/ablauf.ts';
import { coachEingaben } from '../src/minispiele/schau/logik.ts';
import * as ziel from '../src/minispiele/zielschiessen/ablauf.ts';
import { pilotZuege } from '../src/minispiele/kampf/ablauf.ts';

/** Vorführstand, dessen Kampf das Personal führt. */
function mitPersonal(demo: 'kampf' | 'turnier'): { stand: Spielstand; startId: string; festtag: string } {
  const { stand } = DEMOS[demo]();
  const start = stand.wettbewerb.offeneStarts.find((x) => startvorbereitung(stand, x.id).aufgabe.disziplin === 'kampf')!;
  return { stand: setzeFuehrung(stand, start.id, 'personal'), startId: start.id, festtag: start.festtag };
}

describe('Zuschauen', () => {
  it('Bänderkampf: Die gezeigten Züge des Coaches enden mit dem gewerteten Bänderstand', () => {
    const { stand, startId, festtag } = mitPersonal('kampf');
    expect(zuschauStarts(stand, festtag)).toEqual([startId]);
    expect(offeneSelbstStarts(stand, festtag)).toEqual([]);
    const a = startvorbereitung(stand, startId).aufgabe;
    if (a.disziplin !== 'kampf' || a.aufgabe.art !== 'baender') throw new Error('kein Bänderkampf');
    const { p } = personalLauf(stand, startId);
    const gezeigt = kampfVerlauf(a.aufgabe, pilotZuege(a.aufgabe, p, a.aufgabe.seed));
    const { ergebnis, stand: danach } = werteStartAus(stand, startId, 'coach');
    expect(gezeigt.vorbei).toBe(true);
    expect(ergebnis.p).toBe(p);
    expect(ergebnis.zweikampf?.baender).toEqual({ eigen: gezeigt.eigen.baender, gegner: gezeigt.gegner.baender });
    expect(zuschauStarts(danach, festtag)).toEqual([]);
  });

  it('Turnier: In jeder Runde endet der gezeigte Kampf mit den gewerteten Lebenspunkten; Runde für Runde wie am Stück', () => {
    const { stand, startId } = mitPersonal('turnier');
    let s = stand;
    for (;;) {
      const { aufgabe: a, start } = startvorbereitung(s, startId);
      const { runde } = start.turnier!;
      if (a.disziplin !== 'kampf' || a.aufgabe.art !== 'ko') throw new Error('kein K.-o.-Kampf');
      const { p } = personalLauf(s, startId);
      const gezeigt = ek.echtzeitBeiP(a.aufgabe, p, a.aufgabe.seed);
      const r = werteTurnierRundeAus(s, startId, 'coach');
      const { teilnehmer, spiele } = r.weiter ? r.turnier : r.ergebnis.turnier!;
      const ich = teilnehmer.findIndex((t) => t.eigen);
      const m = spiele.find((x) => x.runde === runde && x.teilnehmer.includes(ich))!;
      const lp = m.teilnehmer[0] === ich ? m.lp! : [m.lp![1], m.lp![0]];
      expect(lp).toEqual([gezeigt.eigen.lp, gezeigt.gegner.lp]);
      s = r.stand;
      if (!r.weiter) break;
    }
    expect(s).toEqual(werteStartAus(stand, startId, 'coach').stand);
  });

  it('nur Starts des Personals: Ein selbst geführter oder angetretener steht nicht zur Wahl', () => {
    const { stand, startId, festtag } = mitPersonal('kampf');
    const selbst = setzeFuehrung(stand, startId, 'selbst');
    expect(zuschauStarts(selbst, festtag)).toEqual([]);
    expect(() => personalLauf(treteAn(selbst, startId), startId)).toThrow();
  });
});

/** Bilder je Sekunde: gleichmäßig und ruckelnd; das Ergebnis darf nicht davon abhängen. */
const BILDER = [1 / 60, 0.043];
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

/** Starts der Disziplin aus einem Vorführstand, vom Personal geführt, je Seed ein anderes Feld und ein anderer Lauf. */
function* laeufe(demo: DemoName, disziplin: 'schau' | 'zielschiessen') {
  const { stand } = DEMOS[demo]();
  const start = stand.wettbewerb.offeneStarts.find((x) => startvorbereitung(stand, x.id).aufgabe.disziplin === disziplin)!;
  for (const seed of SEEDS) {
    const s = setzeFuehrung({ ...stand, zufall: { ...stand.zufall, seed } }, start.id, 'personal');
    yield { v: startvorbereitung(s, start.id), lauf: personalLauf(s, start.id), gewertet: werteStartAus(s, start.id, 'coach').ergebnis, drache: s.drachen[start.drachenId]! };
  }
}

function zeigeSchau(v: ReturnType<typeof startvorbereitung>, aussehen: Parameters<typeof schauProgramm>[1], lauf: { p: number; seed: number }, dt: number) {
  const { aufgabe: a, start } = v;
  if (a.disziplin !== 'schau') throw new Error('keine Schau');
  const nennung = start.schau!;
  const programm = schauProgramm(a, aussehen, v.werte, nennung);
  const aufgabe = {
    programm, drache: 'Eigener', gegner: a.gegnerFeld ?? [], punkteBei: (p: number) => schauErgebnis(nennung.korridor, nennung.basiswert, nennung.rauschen, p),
  };
  const eingaben = coachEingaben(programm, lauf.p, lauf.seed);
  let ab: schau.SchauAblauf<(typeof aufgabe.gegner)[number]> = schau.beginne();
  const phasen = new Set<string>();
  for (let von = -Infinity, t = 0; ab.phase !== 'ende'; von = t, t += dt) {
    ab = schau.nachCut(schau.weiter(aufgabe, schau.spieleEin(aufgabe, ab, eingaben, von, t), t));
    phasen.add(ab.phase);
  }
  return { ...schau.ergebnis(aufgabe, ab), phasen, ab };
}

function zeigeSchiessen(v: ReturnType<typeof startvorbereitung>, lauf: { p: number; seed: number }, dt: number) {
  const { aufgabe: a } = v;
  if (a.disziplin !== 'zielschiessen') throw new Error('kein Zielschießen');
  const aufgabe: ziel.Zielaufgabe<SchiessGegner> = {
    stand: schiessstand.erzeugeStand(a.aufgabe, a.seed), drache: 'Eigener', gegner: a.gegnerFeld ?? [], seed: a.seed, vorlauf: 1.5, gegnerDauer: 1.15,
  };
  let ab = ziel.beginne(aufgabe);
  let schuetze = coachSchuetze(lauf.p, ab.stand, lauf.seed);
  const phasen = new Set<string>();
  for (let t = 0; ab.phase !== 'fertig'; t += dt) {
    const stechen = ab.duell?.stechen;
    ab = ziel.nachCut(aufgabe, ziel.weiter(aufgabe, ab, t, (z) => schuetze(z)).ab);
    if (ab.duell?.stechen && !stechen) {
      schuetze = coachSchuetze(lauf.p, ab.stand, lauf.seed, true);
      phasen.add('stechen');
    }
    phasen.add(ab.phase);
  }
  return { punkte: ziel.punkte(ab), phasen, ab };
}

describe('Der gezeigte Lauf ist der gewertete', () => {
  it.each(['ausgebaut', 'schaumeisterschaft'] as const)('Schau (%s): gleiche Richterpunkte, gleiches p', (demo) => {
    for (const { v, lauf, gewertet, drache } of laeufe(demo, 'schau')) {
      for (const dt of BILDER) {
        const gezeigt = zeigeSchau(v, phaenotypVon(drache).aussehen, lauf, dt);
        expect(gezeigt.punkte).toBe(gewertet.ergebnis);
        expect(gezeigt.p).toBe(gewertet.p);
        expect(gezeigt.phasen.has('finalring')).toBe(gezeigt.ab.cut?.weiter === true);
      }
    }
  });

  it.each(['zielschiessen', 'schiessmeisterschaft'] as const)('Zielschießen (%s): gleiche Punkte', (demo) => {
    for (const { v, lauf, gewertet } of laeufe(demo, 'zielschiessen')) {
      for (const dt of BILDER) expect(zeigeSchiessen(v, lauf, dt).punkte).toBe(gewertet.ergebnis);
    }
  });

  it('Schaumeisterschaft: Führungsgüte 0 scheidet nach der Vorrunde aus, 1 kommt in den Finalring', () => {
    for (const { v, drache } of laeufe('schaumeisterschaft', 'schau')) {
      const felder = [0, 1].map((p) => zeigeSchau(v, phaenotypVon(drache).aussehen, { p, seed: 5 }, BILDER[0]!));
      for (const f of felder) {
        expect(f.ab.cut!.zeilen.findIndex((z) => z.eigen) + 1).toBe(f.ab.cut!.platz);
        expect(f.ab.staende).toHaveLength(f.ab.cut!.weiter ? 4 : 2);
      }
      expect(felder[0]!.ab.cut!.platz).toBeGreaterThanOrEqual(felder[1]!.ab.cut!.platz);
    }
  });

  it('Zielschieß-Meisterschaft: Im Duell zeigt die Tafel die Summen und Einschläge beider Seiten', () => {
    let duelle = 0;
    for (const { v } of laeufe('schiessmeisterschaft', 'zielschiessen')) {
      for (const seed of [1, 2, 3]) {
        const { ab, phasen } = zeigeSchiessen(v, { p: 1, seed }, BILDER[1]!);
        if (!ab.duell) continue;
        duelle++;
        const d = ziel.duellstand(ab);
        expect(d.gegner).toBe(ab.duell.gegner.finaleSchuesse.reduce((s, x) => s + x.wert, 0));
        expect(d.eigen).toBe(ab.z.schuesse.slice(4, 7).reduce((s, x) => s + x.wert, 0));
        expect(phasen.has('stechen')).toBe(d.eigen === d.gegner);
        expect(d.spuren.filter((x) => !x.eigen)).toHaveLength(d.eigen === d.gegner ? 4 : 3);
      }
    }
    expect(duelle).toBeGreaterThan(0);
  });
});
