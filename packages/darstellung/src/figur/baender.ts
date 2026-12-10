/**
 * Die drei Bänder des Bänderkampfs (Hals, Flanke, Schweif) als Teil der Figur: ein Streifen quer um den Leib mit
 * Knoten und zwei Enden, ausgeschnitten wie die Flamme (Papier mit Tuschekante), nicht gemalt. Jedes Band hängt an
 * einer Stelle des Leibes und folgt dort der Haut (`hautAbbildung`); abgerissen fliegt es kurz, fällt zu Boden und verschwindet.
 *
 * Alles in Welt-Koordinaten; gezeichnet wird mit der Abbildung der Figur.
 */
import type { Roehre } from '../geometrie/kurven.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import type { Gliederfigur } from './gliederung.ts';
import { BAND_ORTE, type BandOrt, type BandSeite } from './kampf-namen.ts';
import { hautAbbildung } from './haut.ts';
import { type Mat, auf } from './matrix.ts';
import type { Loesung } from './stellung.ts';

/** Lage eines Bandes in der Ruhelage: Stützstelle der Leibröhre, Mitte, Ober- und Unterkante des Leibes. */
export interface BandAnker {
  stelle: number;
  mitte: Punkt;
  oben: Punkt;
  unten: Punkt;
  /** Richtung des Leibes (zum Kopf hin, Einheitsvektor). */
  laengs: Punkt;
}

/** Wo am Leib die Bänder sitzen: Anteil der Bogenlänge im Abschnitt (Hals: von der Schulter, Flanke: von der Hüfte, Schweif: von der Spitze). */
const SITZ = { hals: 0.42, flanke: 0.62, schweif: 0.62 } as const satisfies Record<BandOrt, number>;

/** Sekunden, die ein abgerissenes Band fliegt und fällt; danach ist es weg. */
export const BAND_FALL = 1.4;

/**
 * Farben je Seite: Grund, Streifen und Knoten. Einzige Quelle der Bänderfarben: Die App nimmt den Grund auch für die
 * Fahne des Richters, die Bänder im Sand und die Bänder-Anzeige über der Bühne.
 */
export const BAND_FARBEN = {
  // Blau und Violett: kein Drache der Spielarten trägt sie als Grundfarbe (der Glutdrache ist rot, der Funkendrache
  // golden); der helle Mittelstreifen hebt das Band auch vom hellblauen Himmelsdrachen ab
  eigen: { grund: '#24489a', streifen: '#e6eeff' },
  gegner: { grund: '#6b2d8f', streifen: '#f2c75c' },
} as const satisfies Record<BandSeite, { grund: string; streifen: string }>;
const TUSCHE = 'rgba(40, 24, 10, 0.88)';

/**
 * Anker der drei Bänder aus der Leibröhre. `iH`/`iS` sind Hüfte und Schulter, `rO`/`rU` die Radien oben und unten.
 */
export function bandAnker(
  K: Roehre, iH: number, iS: number, rO: readonly number[], rU: readonly number[],
): Record<BandOrt, BandAnker> {
  const n = K.mitte.length;
  const s: number[] = [0];
  for (let i = 1; i < n; i++) s.push(s[i - 1]! + Math.hypot(K.mitte[i]![0] - K.mitte[i - 1]![0], K.mitte[i]![1] - K.mitte[i - 1]![1]));
  /** Index im Abschnitt [von, bis] bei Anteil u der Bogenlänge. */
  const bei = (von: number, bis: number, u: number): number => {
    const ziel = s[von]! + (s[bis]! - s[von]!) * u;
    let i = von;
    while (i < bis && s[i]! < ziel) i++;
    return i;
  };
  const anker = (i: number): BandAnker => {
    const m = K.mitte[i]!, nn = K.norm[i]!;
    return {
      stelle: i, mitte: m, laengs: K.tang[i]!,
      oben: [m[0] + nn[0] * rO[i]!, m[1] + nn[1] * rO[i]!], unten: [m[0] - nn[0] * rU[i]!, m[1] - nn[1] * rU[i]!],
    };
  };
  return {
    hals: anker(bei(iS, n - 1, SITZ.hals)),
    flanke: anker(bei(iH, iS, SITZ.flanke)),
    schweif: anker(bei(0, iH, SITZ.schweif)),
  };
}

/** Ein Umriss mit Füllfarbe. */
export interface BandForm {
  punkte: Punkt[];
  farbe: 'grund' | 'streifen';
  /** Deckkraft (beim Verschwinden des gefallenen Bandes kleiner 1). */
  deckung: number;
  /** Abgerissen: fliegt frei und liegt beim Zeichnen über der ganzen Figur. */
  fallend: boolean;
}

const plus = (a: Punkt, b: Punkt, k = 1): Punkt => [a[0] + b[0] * k, a[1] + b[1] * k];

/** Pseudozufall −1 … 1 aus zwei ganzen Zahlen. */
function rausch(i: number, k: number): number {
  const x = Math.sin(i * 57.3 + k * 113.9) * 31871.13;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Umrisse eines festen Bandes in der Ruhelage: Streifen quer über den Leib (leicht gewölbt, mit
 * hellem Mittelstreifen), Knoten auf dem Rücken und zwei Enden, die nach hinten unten hängen und im Bildtakt flattern.
 */
function festesBand(a: BandAnker, takt: number, nr: number): BandForm[] {
  const quer: Punkt = [a.oben[0] - a.unten[0], a.oben[1] - a.unten[1]];
  const dicke = Math.hypot(quer[0], quer[1]) || 1;
  const L = a.laengs, b = Math.max(dicke * 0.16, 1.5);
  const woelb = (u: number): number => Math.sin(Math.PI * u) * dicke * 0.1;
  const streifen = (breite: number): Punkt[] => {
    const pts: Punkt[] = [];
    const n = 8;
    for (let i = 0; i <= n; i++) pts.push(plus(plus(a.unten, quer, i / n), L, breite / 2 + woelb(i / n)));
    for (let i = n; i >= 0; i--) pts.push(plus(plus(a.unten, quer, i / n), L, -breite / 2 + woelb(i / n)));
    return pts;
  };
  // Knoten auf der Oberseite, die Enden hängen nach hinten (gegen die Leibrichtung) und fallen
  const knoten = plus(a.oben, L, woelb(1));
  const runter: Punkt = [-quer[0] / dicke, -quer[1] / dicke];
  const ende = (seite: number): Punkt[] => {
    const lang = dicke * (0.55 + 0.12 * seite);
    const flattern = 0.18 * rausch(takt, nr * 3 + seite);
    const richtung = plus([-L[0] * (0.75 + flattern), -L[1] * (0.75 + flattern)], runter, 0.55 + 0.25 * seite);
    const l = Math.hypot(richtung[0], richtung[1]) || 1;
    const d: Punkt = [richtung[0] / l, richtung[1] / l], q: Punkt = [-d[1], d[0]];
    const spitze = plus(knoten, d, lang);
    return [
      plus(knoten, q, b * 0.45), plus(plus(knoten, d, lang * 0.5), q, b * 0.55), plus(spitze, q, b * 0.6),
      plus(plus(spitze, d, -b * 0.5), q, 0), plus(spitze, q, -b * 0.6), plus(plus(knoten, d, lang * 0.5), q, -b * 0.55), plus(knoten, q, -b * 0.45),
    ];
  };
  const schleife = (w: number): Punkt[] => Array.from({ length: 9 }, (_, i) => {
    const t = (i / 9) * Math.PI * 2;
    return plus(plus(knoten, L, Math.cos(t) * b * 0.75 * w), quer, (Math.sin(t) * b * 0.6) / dicke);
  });
  return [
    { punkte: ende(1), farbe: 'grund', deckung: 1, fallend: false },
    { punkte: ende(0), farbe: 'grund', deckung: 1, fallend: false },
    { punkte: streifen(b), farbe: 'grund', deckung: 1, fallend: false },
    { punkte: streifen(b * 0.32), farbe: 'streifen', deckung: 1, fallend: false },
    { punkte: schleife(1), farbe: 'grund', deckung: 1, fallend: false },
  ];
}

/**
 * Abgerissenes Band `u` Sekunden nach dem Abriss (Welt): Es löst sich als offener Streifen vom Leib, fliegt ein Stück
 * nach hinten oben, dreht sich und fällt zu Boden; in der letzten Drittelsekunde verblasst es.
 */
function fallendesBand(a: BandAnker, M: Mat, u: number): BandForm[] {
  const g = BAND_FALL;
  const quer: Punkt = [a.oben[0] - a.unten[0], a.oben[1] - a.unten[1]];
  const dicke = Math.hypot(quer[0], quer[1]) || 1;
  const start = auf(M, a.mitte), hinten = auf(M, [a.mitte[0] - a.laengs[0], a.mitte[1] - a.laengs[1]]);
  const zurueck: Punkt = [hinten[0] - start[0], hinten[1] - start[1]];
  // Flug: nach hinten oben geworfen, dann Fall; am Boden bleibt es liegen
  const vx = dicke * 1.6, vy = dicke * 2.4, schwere = dicke * 9;
  const mx = start[0] + zurueck[0] * vx * Math.min(u, 0.9);
  const my = Math.max(dicke * 0.05, start[1] + vy * u - 0.5 * schwere * u * u);
  const dreh = u * 5.5;
  const c = Math.cos(dreh), s = Math.sin(dreh), lang = dicke * 1.2, b = Math.max(dicke * 0.22, 1.5);
  const p = (x: number, y: number): Punkt => [mx + x * c - y * s, my + x * s + y * c];
  const punkte: Punkt[] = [];
  for (let i = 0; i <= 8; i++) punkte.push(p(-lang / 2 + (lang * i) / 8, Math.sin(i * 0.9 + u * 9) * b * 0.6 + b / 2));
  for (let i = 8; i >= 0; i--) punkte.push(p(-lang / 2 + (lang * i) / 8, Math.sin(i * 0.9 + u * 9) * b * 0.6 - b / 2));
  const deckung = Math.max(0, Math.min(1, (g - u) / 0.35));
  return [{ punkte, farbe: 'grund', deckung, fallend: true }];
}

/** Umrisse aller Bänder einer Lösung (Welt), in Zeichenreihenfolge. */
export function bandUmrisse(f: Gliederfigur, l: Loesung): BandForm[] {
  const aus: BandForm[] = [];
  BAND_ORTE.forEach((ort, nr) => {
    const a = f.baender[ort], u = l.band[ort];
    const M = hautAbbildung(f, l.zeichnen, a.stelle);
    if (!(u > 0)) {
      for (const form of festesBand(a, l.flackern, nr)) aus.push({ ...form, punkte: form.punkte.map((q) => auf(M, q)) });
    } else if (u < BAND_FALL) {
      aus.push(...fallendesBand(a, M, u));
    }
  });
  return aus;
}

/**
 * Zeichnet die Bänder einer Seite mit der Abbildung Welt → Kontext: die festen (`fallend` = false, auf dem Leib) oder
 * die abgerissenen (über der ganzen Figur).
 */
export function zeichneBaender(ctx: CanvasRenderingContext2D, f: Gliederfigur, l: Loesung, V: Mat, seite: BandSeite, fallend: boolean): void {
  const formen = bandUmrisse(f, l).filter((x) => x.fallend === fallend);
  if (formen.length === 0) return;
  const massstab = Math.hypot(V[0], V[1]);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(0.5, massstab * 0.3);
  ctx.strokeStyle = TUSCHE;
  for (const form of formen) {
    ctx.beginPath();
    form.punkte.forEach((q, j) => {
      const z = auf(V, q);
      if (j === 0) ctx.moveTo(z[0], z[1]);
      else ctx.lineTo(z[0], z[1]);
    });
    ctx.closePath();
    ctx.globalAlpha = form.deckung;
    ctx.fillStyle = BAND_FARBEN[seite][form.farbe];
    ctx.fill();
    if (form.farbe === 'grund') ctx.stroke();
  }
  ctx.restore();
}
