/**
 * Simulierte Läufe in Schau, Rennen und Zielschießen (ADR 0067): Führt nicht der Spieler, sondern das Personal oder der
 * Assistenzmodus, entsteht das Ergebnis aus einem ganzen Lauf ihrer Führungsgüte p, nach denselben Regeln wie beim
 * Spieler. Die App zeigt beim Zuschauen genau diesen Lauf (gleiche Aufgabe, gleiches p, gleicher Seed). Den Kampf
 * rechnet `kampfBeiP`.
 *
 * Hier stehen auch die Zwischenwertungen und das Scheibenduell der Meisterschaften (ADR 0043), damit Minispiel und Wertung
 * dieselben nehmen.
 */
import type { Aussehen } from '../aussehen.ts';
import { SCHAUFORMAT, SCHIESSFORMAT } from './daten/minispiele.ts';
import { type Programm, coachEingaben, erzeugeProgramm, pNachRunde, rundenZahl } from './minispiele/ringvorfuehrung.ts';
import { erzeugeCoachPilot, rennzeit, simuliere } from './minispiele/rennlauf.ts';
import {
  type Schuetze, type Stand, type Zustand, erzeugeCoachSchuetze, erzeugeStand, meisterScheibe, punkte, schritt, startZustand,
} from './minispiele/schiessstand.ts';
import type { SchauNennung } from './typen.ts';
import { rundeErgebnis } from './wettbewerb-einheit.ts';
import { alsLeistung, pAusErgebnis } from './wettbewerb-leistung.ts';
import { type Minispielaufgabe, type SchauGegner, type SchiessGegner, schauErgebnis, schauTeilpunkte } from './wettbewerb-wertung.ts';

type Aufgabe<D extends Minispielaufgabe['disziplin']> = Extract<Minispielaufgabe, { readonly disziplin: D }>;

/** Ergebnis eines Laufs in der Einheit der Disziplin und die Führungsgüte, die er wirklich hatte. */
export interface Laufergebnis {
  readonly ergebnis: number;
  readonly p: number;
}

/** Platz in einer Zwischenwertung; bei Gleichstand steht der eigene Drache vorn. */
export function cutPlatz(eigen: number, gegner: readonly number[]): number {
  return 1 + gegner.filter((x) => x > eigen).length;
}

// ---------------------------------------------------------------- Schau

/** Ablauf der Vorführung eines Starts, im Minispiel und in der Wertung derselbe. */
export function schauProgramm(
  a: Aufgabe<'schau'>, aussehen: Aussehen, werte: Readonly<Record<string, number>>, schau: SchauNennung,
): Programm {
  const erscheinung = schauErgebnis(schau.korridor, schau.basiswert, schau.rauschen, 0);
  return erzeugeProgramm({
    aussehen, werte, seed: a.seed, richterKennung: a.richterKennung, schauformat: a.schauformat,
    erscheinungTeile: schauTeilpunkte(werte, erscheinung).length,
  });
}

/** Zieht der Vorrundenstand in den Finalring der Schaumeisterschaft ein? */
export function imFinalring(vorrunde: number, gegner: readonly SchauGegner[]): boolean {
  return cutPlatz(vorrunde, gegner.map((g) => g.vorrunde)) <= SCHAUFORMAT.meisterschaft.finalisten;
}

/** Vorführung der Führungsgüte p; in der Meisterschaft endet sie nach der Vorrunde, wenn es nicht für den Finalring reicht. */
export function schauLauf(a: Aufgabe<'schau'>, programm: Programm, schau: SchauNennung, p: number, seed: number): Laufergebnis {
  const { druecke, wahlen } = coachEingaben(programm, p, seed);
  const nach = (runde: number): Laufergebnis => {
    const erreicht = pNachRunde(programm, druecke, wahlen, runde);
    return { p: erreicht, ergebnis: schauErgebnis(schau.korridor, schau.basiswert, schau.rauschen, erreicht) };
  };
  if (a.gegnerFeld) {
    const vorrunde = nach(programm.vorrunden - 1);
    if (!imFinalring(vorrunde.ergebnis, a.gegnerFeld)) return vorrunde;
  }
  return nach(rundenZahl(programm) - 1);
}

// ---------------------------------------------------------------- Rennen

/** Rennen der Führungsgüte p über die Strecke des Starts. */
export function rennLauf(a: Aufgabe<'rennen'>, p: number, seed: number): Laufergebnis {
  const z = simuliere(a.strecke, a.fahrwerte, erzeugeCoachPilot(p, a.strecke, a.fahrwerte, seed));
  const ergebnis = rundeErgebnis('rennen', rennzeit(z));
  return { ergebnis, p: pAusErgebnis('rennen', alsLeistung('rennen', a.bezug), ergebnis) };
}

// ---------------------------------------------------------------- Zielschießen

/** Ziel, mit dem eine Etappe der Zielschieß-Meisterschaft vorbei ist: die Zwischenwertung kommt davor. */
export const SCHIESS_CUTS = [2, 4] as const;
const DUELL_AB = SCHIESS_CUTS[1];
const DUELL_SCHUESSE = SCHIESSFORMAT.meisterschaft.etappen[2]!.ziele;

/** Gegner in der Zwischenwertung nach Etappe 1 (alle) bzw. Etappe 2 (die nach Etappe 1 übrigen) mit ihren Punkten. */
export function etappenGegner<G extends SchiessGegner>(gegner: readonly G[], etappe: 1 | 2): { readonly gegner: G; readonly punkte: number }[] {
  if (etappe === 1) return gegner.map((g) => ({ gegner: g, punkte: g.etappe1 }));
  const uebrig = [...gegner].sort((a, b) => b.etappe1 - a.etappe1).slice(0, SCHIESSFORMAT.meisterschaft.etappen[0]!.weiter - 1);
  return uebrig.map((g) => ({ gegner: g, punkte: g.etappe2 }));
}

/** Der Gegner im Scheibenduell: der beste der Zwischenwertung nach Etappe 2. */
export function duellant<G extends SchiessGegner>(gegner: readonly G[]): G | null {
  return etappenGegner(gegner, 2).sort((a, b) => b.punkte - a.punkte)[0]?.gegner ?? null;
}

/** Bei Gleichstand im Duell: der Stand mit einer weiteren großen Scheibe, vor der Schütze und Uhr neu ansetzen. */
export function stechschuss(stand: Stand, z: Zustand, seed: number): { readonly stand: Stand; readonly z: Zustand } {
  const ziel = stand.aufgabe.ziele.length;
  return {
    stand: erzeugeStand({ ...stand.aufgabe, ziele: [...stand.aufgabe.ziele, meisterScheibe()] }, seed),
    z: { ...z, ziel, phase: 'schwenk', phaseSeit: z.t, zielSeit: z.t, ladung: 0, vollSeit: null },
  };
}

/** Ausgang des Scheibenduells und die Punkte in der Rangliste. */
export function duellAusgang(z: Pick<Zustand, 'schuesse'>, gegner: SchiessGegner): {
  readonly eigen: number; readonly gegner: number; readonly gewonnen: boolean; readonly ergebnis: number;
} {
  const summe = (x: readonly { readonly wert: number }[]): number => x.reduce((s, y) => s + y.wert, 0);
  const eigen = summe(z.schuesse.slice(DUELL_AB, DUELL_AB + DUELL_SCHUESSE));
  const dort = summe(gegner.finaleSchuesse);
  let gewonnen = eigen > dort;
  if (eigen === dort) {
    const schuss = z.schuesse[DUELL_AB + DUELL_SCHUESSE];
    const wert = schuss?.wert ?? 0;
    gewonnen = wert !== gegner.stechen.wert ? wert > gegner.stechen.wert : (schuss?.abstand ?? Infinity) <= gegner.stechen.abstand;
  }
  const ergebnis = gewonnen ? Math.min(80, Math.max(40 + eigen, gegner.ergebnis + 1)) : Math.max(40, Math.min(40 + eigen, gegner.ergebnis - 1));
  return { eigen, gegner: dort, gewonnen, ergebnis };
}

/** Schütze des Personals auf einem Stand; für den Stechschuss setzt er neu an. */
export function coachSchuetze(p: number, stand: Stand, seed: number, stechen = false): Schuetze {
  return erzeugeCoachSchuetze(p, stand, stechen ? seed ^ 0x57ec : seed);
}

/** Schießen der Führungsgüte p, in der Meisterschaft über die Etappen bis zum Scheibenduell. */
export function schiessLauf(a: Aufgabe<'zielschiessen'>, p: number, seed: number): Laufergebnis {
  const stand = erzeugeStand(a.aufgabe, a.seed);
  const laufe = (s: Stand, von: Zustand, schuetze: Schuetze, bisZiel = Infinity): Zustand => {
    let z = von;
    while (z.phase !== 'fertig' && z.ziel < bisZiel) z = schritt(s, z, schuetze(z));
    return z;
  };
  const fertig = (ergebnis: number): Laufergebnis => ({ ergebnis, p: pAusErgebnis('zielschiessen', alsLeistung('zielschiessen', a.bezug), ergebnis) });
  const schuetze = coachSchuetze(p, stand, seed);
  let z = startZustand(stand);
  const feld = a.gegnerFeld;
  const imDuell = feld ? duellant(feld) : null;
  if (!feld || !imDuell) return fertig(punkte(laufe(stand, z, schuetze)));
  for (const etappe of [1, 2] as const) {
    z = laufe(stand, z, schuetze, SCHIESS_CUTS[etappe - 1]);
    const platz = cutPlatz(punkte(z), etappenGegner(feld, etappe).map((x) => x.punkte));
    if (platz > SCHIESSFORMAT.meisterschaft.etappen[etappe - 1]!.weiter) return fertig(punkte(z));
  }
  z = laufe(stand, z, schuetze);
  const d = duellAusgang(z, imDuell);
  if (d.eigen === d.gegner) {
    const s = stechschuss(stand, z, a.seed);
    z = laufe(s.stand, s.z, coachSchuetze(p, s.stand, seed, true));
  }
  return fertig(duellAusgang(z, imDuell).ergebnis);
}
