/**
 * Ablauf der Ringvorführung in der App (rein, ohne DOM): was bis zu einer Spielzeit geschehen ist.
 *
 *   lauf → ende                                (Einzelschau)
 *   lauf → cut → finalring → ende              (Schaumeisterschaft, ADR 0043)
 *              → ende                          (nach der Vorrunde ausgeschieden)
 *
 * Gerechnet wird mit den Regeln des Kerns (`ringvorfuehrung`, `cutPlatz`). Die Komponente gibt nur Zeit und Eingaben
 * hinein und zeigt den Stand; beim Zuschauen endet derselbe Lauf mit dem gewerteten Ergebnis (`schauLauf`).
 */
import { SCHAUFORMAT, type SchauGegner } from '@drachen/kern';
import { type Zwischenwertung, zwischenwertung } from '../zwischenwertung.ts';
import {
  type Programm, type SchauMerkmal, imLaufabschnitt, pNachRunde, richterQualitaeten, richterTafelPunkte, rundenEnde, rundenZahl, werteSchauAus,
} from './logik.ts';

type Gegner = Pick<SchauGegner, 'name' | 'gestuet' | 'vorrunde'>;

/** Was über den ganzen Lauf fest steht. */
export interface Schauaufgabe<G extends Gegner> {
  readonly programm: Programm;
  readonly drache: string;
  /** Gegner der Schaumeisterschaft; in der Einzelschau leer. */
  readonly gegner: readonly G[];
  /** Richterpunkte bei einer Leistung p (`schauErgebnis` des Kerns). */
  readonly punkteBei: (p: number) => number;
}

export interface SchauAblauf<G extends Gegner> {
  readonly phase: 'lauf' | 'cut' | 'finalring' | 'ende';
  /** Zeiten der Takte des Spielers in den Laufabschnitten. */
  readonly druecke: readonly number[];
  /** Je entschiedenem Moment die Wahl, `null` nach abgelaufener Zeit. Der nächste offene Moment ist der am Ende der Liste. */
  readonly wahlen: readonly (SchauMerkmal | null)[];
  /** Richterpunkte nach jeder fertigen Runde (ADR 0021). */
  readonly staende: readonly number[];
  /** Tafeln der einzelnen Richter je fertiger Runde. */
  readonly tafeln: readonly (readonly number[])[];
  /** Zwischenwertung nach der Vorrunde, sobald sie erreicht ist. */
  readonly cut: Zwischenwertung | null;
  /** Gegner im Finalring, bester der Vorrunde zuerst. */
  readonly finalgegner: readonly G[];
}

/** Eingaben eines simulierten Spielers oder des Coaches. */
type Eingaben = ReturnType<typeof import('./logik.ts').coachEingaben>;

export function beginne<G extends Gegner>(): SchauAblauf<G> {
  return { phase: 'lauf', druecke: [], wahlen: [], staende: [], tafeln: [], cut: null, finalgegner: [] };
}

export function istMeisterschaft(a: Schauaufgabe<Gegner>): boolean {
  return a.programm.schauformat === 'meisterschaft' && a.gegner.length > 0;
}

const laeuft = (ab: SchauAblauf<Gegner>): boolean => ab.phase === 'lauf' || ab.phase === 'finalring';

/** Der Moment, dessen Wahl zur Zeit t noch offen ist, oder `null`. */
export function offenerMoment(a: Schauaufgabe<Gegner>, ab: SchauAblauf<Gegner>, t: number): number | null {
  const i = a.programm.momente.findIndex((m, k) => k >= ab.wahlen.length && t >= m.beginn && t <= m.beginn + m.dauer);
  return i < 0 ? null : i;
}

/** Ein Takt zur Zeit t; er zählt nur in einem Laufabschnitt und nicht, solange eine Wahl offen ist. */
export function druecke<G extends Gegner>(a: Schauaufgabe<G>, ab: SchauAblauf<G>, t: number): SchauAblauf<G> {
  if (!laeuft(ab) || !imLaufabschnitt(a.programm, t) || offenerMoment(a, ab, t) !== null) return ab;
  return { ...ab, druecke: [...ab.druecke, t] };
}

/** Die Wahl im offenen Moment. */
export function waehle<G extends Gegner>(a: Schauaufgabe<G>, ab: SchauAblauf<G>, merkmal: SchauMerkmal, t: number): SchauAblauf<G> {
  const i = offenerMoment(a, ab, t);
  if (!laeuft(ab) || i === null) return ab;
  return { ...ab, wahlen: [...bisMoment(ab.wahlen, i), merkmal] };
}

/** Füllt verpasste Momente vor dem Moment `i` mit `null`. */
function bisMoment(wahlen: SchauAblauf<Gegner>['wahlen'], i: number): SchauAblauf<Gegner>['wahlen'] {
  return wahlen.length >= i ? wahlen : [...wahlen, ...Array.from({ length: i - wahlen.length }, () => null)];
}

/** Spielt die vorbereiteten Eingaben aus der Zeit nach `von` bis `bis` ein (Zuschauen, Testmodus). */
export function spieleEin<G extends Gegner>(a: Schauaufgabe<G>, ab: SchauAblauf<G>, e: Eingaben, von: number, bis: number): SchauAblauf<G> {
  if (!laeuft(ab)) return ab;
  const neu = e.druecke.filter((d) => d > von && d <= bis && imLaufabschnitt(a.programm, d));
  let x = neu.length === 0 ? ab : { ...ab, druecke: [...ab.druecke, ...neu] };
  e.wahlZeiten.forEach((t, i) => {
    const w = e.wahlen[i];
    if (w && t > von && t <= bis) x = waehle(a, x, w, t);
  });
  return x;
}

/** Lässt die Zeit bis t laufen: abgelaufene Wahlen, fertige Runden, Zwischenwertung, Ende. Ändert sich nichts, bleibt es derselbe Ablauf. */
export function weiter<G extends Gegner>(a: Schauaufgabe<G>, ab: SchauAblauf<G>, t: number): SchauAblauf<G> {
  if (!laeuft(ab)) return ab;
  const { programm } = a;
  const vorbei = programm.momente.filter((m) => t >= m.beginn + m.dauer).length;
  let x: SchauAblauf<G> = ab.wahlen.length >= vorbei ? ab : { ...ab, wahlen: bisMoment(ab.wahlen, vorbei) };
  while (x.staende.length < rundenZahl(programm) && t >= rundenEnde(programm, x.staende.length)) {
    x = mitRunde(a, x);
    if (x.phase === 'lauf' && istMeisterschaft(a) && x.staende.length === programm.vorrunden) return mitCut(a, x);
  }
  return t >= programm.ende ? { ...x, phase: 'ende' } : x;
}

function mitRunde<G extends Gegner>(a: Schauaufgabe<G>, ab: SchauAblauf<G>): SchauAblauf<G> {
  const { programm } = a;
  const r = ab.staende.length;
  const stand = a.punkteBei(pNachRunde(programm, ab.druecke, ab.wahlen, r));
  const zuwachs = stand - (ab.staende[r - 1] ?? a.punkteBei(0));
  const moment = programm.momente[r];
  const qualitaeten = moment ? richterQualitaeten(moment, ab.wahlen[r] ?? null, programm.gremium, programm.staerken) : programm.gremium.map(() => 0.5);
  return { ...ab, staende: [...ab.staende, stand], tafeln: [...ab.tafeln, richterTafelPunkte(zuwachs, qualitaeten)] };
}

function mitCut<G extends Gegner>(a: Schauaufgabe<G>, ab: SchauAblauf<G>): SchauAblauf<G> {
  const { finalisten } = SCHAUFORMAT[a.programm.schauformat];
  return {
    ...ab, phase: 'cut',
    cut: zwischenwertung(a.drache, ab.staende.at(-1)!, a.gegner.map((g) => ({ name: g.name, gestuet: g.gestuet, punkte: g.vorrunde })), finalisten),
    finalgegner: [...a.gegner].sort((x, y) => y.vorrunde - x.vorrunde).slice(0, Math.max(0, finalisten - 1)),
  };
}

/** Nach der Zwischenwertung: in den Finalring oder, ausgeschieden, ans Ende. */
export function nachCut<G extends Gegner>(ab: SchauAblauf<G>): SchauAblauf<G> {
  return ab.phase === 'cut' ? { ...ab, phase: ab.cut?.weiter ? 'finalring' : 'ende' } : ab;
}

/** Ergebnis eines beendeten Laufs; wer nach der Vorrunde ausscheidet, behält ihren Stand. */
export function ergebnis(a: Schauaufgabe<Gegner>, ab: SchauAblauf<Gegner>): {
  readonly p: number; readonly punkte: number; readonly dauer: number; readonly auswertung: ReturnType<typeof werteSchauAus>;
} {
  const { programm } = a;
  const letzte = ab.staende.length - 1;
  const p = pNachRunde(programm, ab.druecke, ab.wahlen, letzte);
  return {
    p, punkte: a.punkteBei(p), dauer: ab.cut?.weiter === false ? rundenEnde(programm, letzte) : programm.ende,
    auswertung: werteSchauAus(programm, ab.druecke, ab.wahlen),
  };
}
