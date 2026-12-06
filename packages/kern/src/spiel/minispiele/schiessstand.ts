/**
 * Zielschießen-Minispiel – reine Logik ohne DOM: Lage der Ziele, Fadenkreuz, Wind, Ladung, Schuss und Wertung.
 *
 * Leitsatz: **Was man sieht, ist, was gewertet wird.** Das Fadenkreuz zeigt den Einschlag (`einschlag`), der Odem
 * fliegt auf derselben Bahn dorthin (`flugpunkt`), und getroffen ist, was im gezeichneten Umriss liegt (`imZiel`).
 *
 * Der Drache steht vorn links am Stand; die Ziele stehen in der Tiefe der Bahn (perspektivisch kleiner, je weiter).
 * Im Wettbewerb steht immer nur das Ziel, das dran ist (`aufgestellt`): Es klappt beim Schwenk hoch, das vorige vorher
 * weg. So überdecken sich Ziele nie. Stehende Ziele (Ranken-Probe) stehen alle zugleich, nebeneinander aufgereiht. Je Ziel ein Schuss: Der Drache schwenkt zum Ziel, der Spieler zielt, hält zum Aufladen
 * und lässt los. Das erste Ziel ist ein ruhiger Auftakt mit mehr Zeit.
 * - Die **Hand wackelt** um den Zielpunkt; Ausschlag und Tempo kommen aus der Führung des Drachen (Präzision,
 *   Gelassenheit). Wer im ruhigen Moment loslässt, trifft die Mitte.
 * - **Wind** versetzt den Odem zur Seite, mit der Entfernung stärker und in Böen schwankend; ein kräftiger Odem
 *   (Abdrift) hält dagegen. Das Fadenkreuz rechnet ihn ein: Der Spieler sieht, wohin er vorhalten muss.
 * - Hinter der **Reichweite** fällt der Odem ab, eine halbe Ladung trägt weniger weit; auch das zeigt das Kreuz.
 * - Die **Ladung** füllt sich in der Aufladezeit, hält dann die Haltezeit (das Fadenkreuz wird dabei unruhiger) und
 *   verpufft danach. Tonkrüge zerspringen nur unter (fast) voller Ladung.
 * - Je Ziel bleibt eine feste Zeit (Zielbahn); der Schwenk zum Ziel zählt mit (Wendigkeit).
 *
 * **Die Punkte sind die Wertung** (ADR 0021): je Schuss der Ring (10 bis 1, `SCHUSS_PUNKTE`), beim Krug zersprungen oder
 * mit Sprung. Ziele und Wind sind für alle Starter einer Veranstaltung gleich; der Drache macht es leichter oder
 * schwerer (ruhige Hand, kräftiger Odem, Reichweite, Schwenk). Gegner, Personal und Assistenzmodus schießen nicht Bild
 * für Bild: Ihre Punkte liegen nach ihrer Führungsgüte zwischen zwei simulierten Schützen mit ihrem Drachen
 * (`bezugspunkte`): bestmöglich (rechnet Wind und Abfall ein, lässt im ruhigsten Moment los) und sauber (zielt mit der
 * Hand auf die Mitte, ohne dem Kreuz vorzuhalten, und lässt bei voller Ladung los).
 */
import { erzeugeZufall } from '../../zufall.ts';
import {
  BAHN_REGEL, KRUG_BAUCH, KRUG_LADUNG, SCHIESSSTAND, SCHIESSSTAND_BREITE as BREITE, SCHIESSSTAND_HOEHE as HOEHE, SCHUSS_PUNKTE,
  type ZielForm,
} from '../daten/minispiele.ts';
import type { Zielbahn } from '../typen.ts';
import type { Zielfuehrung, Zielschiessaufgabe, Zielscheibe, Zielwind } from '../zielschiessen.ts';
import { type Spielstaerke, auf01 } from './fuehrung.ts';

const ZIELSCHIESSEN_SPIEL = SCHIESSSTAND;
export { BAHN_REGEL, KRUG_BAUCH, KRUG_LADUNG };

/** Wertung: Ringe (Punkte nach dem Abstand zur Mitte) oder Krug (zerspringt nur unter voller Ladung). */
export type Wertung = 'ringe' | 'krug';

/** Die Wertung folgt aus der Gestalt: Gezeichnet und gewertet wird dasselbe Ziel. */
export const FORM_WERTUNG = { scheibe: 'ringe', mast: 'ringe', krug: 'krug' } as const satisfies Readonly<Record<ZielForm, Wertung>>;

/** Zielbahn eines einzelnen Ziels (in der 3-Etappen-Meisterschaft trägt jedes Ziel seine eigene Bahn, sonst `aufgabe.bahn`). */
export function bahnVonZiel(aufgabe: Pick<Zielschiessaufgabe, 'bahn' | 'ziele'>, index: number): Zielbahn {
  return aufgabe.ziele[index]?.bahn ?? aufgabe.bahn;
}

/** Wertung der Ziele einer Bahn (aus ihrer Gestalt). */
export function wertungVon(bahn: Zielbahn): Wertung {
  return FORM_WERTUNG[BAHN_REGEL[bahn].form];
}


/** Ab welcher Ladung ein Ziel der Bahn zerspringen kann (`null`: Es zerspringt nie). */
export function zerspringtAb(bahn: Zielbahn): number | null {
  const wertung = wertungVon(bahn);
  switch (wertung) {
    case 'ringe':
      return null;
    case 'krug':
      return KRUG_LADUNG;
    default:
      return wertung satisfies never;
  }
}

/** Ringe einer Scheibe (gleich breit; der innerste ist die Mitte). Zeichnung und Wertung nutzen dieselbe Zahl. */
export const RINGE = SCHUSS_PUNKTE.ringe;

/** Ring aus dem Abstand zur Mitte (Zielradien): `RINGE` innen bis 1 außen. Der Ring ist zugleich die Punktzahl. */
export function ring(abstand: number): number {
  return Math.max(1, Math.min(RINGE, RINGE - Math.floor(abstand * RINGE)));
}

/** Kubische Bézierkurve, abgetastet (ohne Startpunkt). */
function bezier(p0: readonly [number, number], p1: readonly [number, number], p2: readonly [number, number], p3: readonly [number, number], n = 10): [number, number][] {
  return Array.from({ length: n }, (_, k) => {
    const t = (k + 1) / n, u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ];
  });
}

/**
 * Umriss des Tonkrugs in Zielradien um die Mitte (y nach unten): schmaler Hals, breiter Bauch, schmaler Fuß. Die
 * Zeichnung zieht genau diesen Linienzug, die Wertung prüft gegen ihn.
 */
export const KRUG_UMRISS: readonly (readonly [number, number])[] = (() => {
  const rechts = [
    [0.3, -0.9] as const,
    ...bezier([0.3, -0.9], [0.26, -0.65], [0.82, -0.45], [0.8, 0.15]),
    ...bezier([0.8, 0.15], [0.78, 0.6], [0.45, 0.82], [0.38, 0.9]),
  ];
  const links = [...rechts].reverse().map(([x, y]) => [-x, y] as const);
  return [...rechts, ...links];
})();

/** Liegt der Punkt (in Zielradien um die Mitte) im Linienzug? (gerade-ungerade-Regel) */
function imLinienzug(zug: readonly (readonly [number, number])[], x: number, y: number): boolean {
  let innen = false;
  for (let i = 0, j = zug.length - 1; i < zug.length; j = i++) {
    const [xi, yi] = zug[i]!, [xj, yj] = zug[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) innen = !innen;
  }
  return innen;
}

/** Ob ein Punkt (in Zielradien um die Mitte) im gezeichneten Ziel der Bahn liegt. */
export function imZiel(bahn: Zielbahn, dx: number, dy: number): boolean {
  const wertung = wertungVon(bahn);
  switch (wertung) {
    case 'ringe':
      return Math.hypot(dx, dy) <= 1;
    case 'krug':
      return imLinienzug(KRUG_UMRISS, dx, dy);
    default:
      return wertung satisfies never;
  }
}

// ------------------------------------------------------------------ Lage der Ziele

export interface ZielLage {
  /** Mitte des Ziels (logische Pixel). */
  x: number;
  y: number;
  /** Radius (logische Pixel). */
  r: number;
  /** Fußpunkt des Ständers am Boden. */
  boden: number;
  /** Maßstab der Tiefe (1 = vorn). */
  massstab: number;
}

/** Maßstab in einer Entfernung (0 = Stand, 1 = weitestes Ziel). */
export function tiefenMassstab(entfernung: number): number {
  return 1.5 / (1 + 2.4 * entfernung);
}

/** Bodenhöhe (logische Pixel) in einer Entfernung. */
export function bodenY(entfernung: number): number {
  const z = ZIELSCHIESSEN_SPIEL;
  return z.horizont + z.bodenTiefe * tiefenMassstab(entfernung) * 0.75;
}

export function zielLage(ziel: Zielscheibe, bahn: Zielbahn): ZielLage {
  const z = ZIELSCHIESSEN_SPIEL;
  const m = tiefenMassstab(ziel.entfernung);
  const r = z.zielRadius * ziel.groesse * m;
  const boden = bodenY(ziel.entfernung);
  return { x: z.fluchtX + ziel.seite * z.seitenweite * m, y: boden - BAHN_REGEL[bahn].staender * m - r, r, boden, massstab: m };
}

// ------------------------------------------------------------------ Wackeln und Wind

/** Phasen des Wackelns je Ziel (aus dem Seed). */
export interface Wackeln {
  readonly phasen: readonly [number, number, number, number];
}

/**
 * Atem der Hand (0–1): Die Hand wird im Takt des Atems ruhig und wieder unruhig, damit der Spieler den ruhigen Moment
 * kommen sieht. Ein Atemzug dauert `atem / √Tempo` Sekunden; im ruhigsten Moment bleibt `atemRest` des Ausschlags.
 */
export function atem(f: number, phase: number, t: number): number {
  const z = ZIELSCHIESSEN_SPIEL;
  const periode = z.atem / Math.sqrt(Math.max(0.05, f));
  return z.atemRest + (1 - z.atemRest) * (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / periode + phase));
}

/** Auslenkung des Fadenkreuzes (Einheitskreis, Betrag höchstens etwa 1) zur Zeit t bei Tempo f (1/s). */
export function wackeln(w: Wackeln, f: number, t: number): [number, number] {
  const tau = 2 * Math.PI * f * t;
  const [a, b, c, d] = w.phasen;
  const h = atem(f, a + d, t);
  return [
    (h * (0.75 * Math.sin(tau + a) + 0.3 * Math.sin(1.73 * tau + b))) / 1.05,
    (h * (0.7 * Math.sin(0.91 * tau + c) + 0.3 * Math.sin(2.31 * tau + d))) / 1.0,
  ];
}

/** Böenfaktor zur Zeit t (um 1). */
export function boe(wind: Zielwind, phase: number, t: number): number {
  return 1 + wind.boeen * (0.6 * Math.sin((2 * Math.PI * t) / 3.7 + phase) + 0.4 * Math.sin((2 * Math.PI * t) / 1.9 + 2 * phase));
}

/** Seitenversatz des Odems in Pixeln am Ziel (positiv nach rechts). */
export function windVersatz(a: Zielschiessaufgabe, lage: ZielLage, ziel: Zielscheibe, boenFaktor: number): number {
  return a.wind.richtung * a.wind.staerke * boenFaktor * a.fuehrung.abdrift * ZIELSCHIESSEN_SPIEL.wind * ziel.entfernung * lage.r / Math.max(0.2, ziel.groesse);
}

/** Abfall des Odems in Pixeln am Ziel (positiv nach unten): hinter der Reichweite der Ladung. */
export function abfall(f: Zielfuehrung, lage: ZielLage, ziel: Zielscheibe, ladung: number): number {
  const z = ZIELSCHIESSEN_SPIEL;
  const reichweite = f.reichweite * (z.reichweiteLeer + (1 - z.reichweiteLeer) * auf01(ladung));
  return Math.max(0, ziel.entfernung - reichweite) * 10 * z.abfall * lage.r / Math.max(0.2, ziel.groesse);
}

// ------------------------------------------------------------------ Spiel

/** Alles Feste eines Spiels: die Aufgabe des Kerns und die Lage der Ziele. */
export interface Stand {
  readonly aufgabe: Zielschiessaufgabe;
  readonly lagen: readonly ZielLage[];
  readonly wackeln: readonly Wackeln[];
  /** Phase der Böen. */
  readonly boenPhase: number;
  /** Wo das Fadenkreuz nach dem Schwenk steht, relativ zur Zielmitte in Zielradien. */
  readonly ansatz: readonly (readonly [number, number])[];
  /** Startpunkt des Fadenkreuzes vor dem ersten Schwenk. */
  readonly start: readonly [number, number];
}

export function erzeugeStand(aufgabe: Zielschiessaufgabe, seed: number): Stand {
  const z = erzeugeZufall(seed ^ 0x5c1e);
  const lagen = aufgabe.ziele.map((ziel, i) => zielLage(ziel, bahnVonZiel(aufgabe, i)));
  return {
    aufgabe,
    lagen,
    wackeln: aufgabe.ziele.map(() => ({ phasen: [z.zahl() * 6.28, z.zahl() * 6.28, z.zahl() * 6.28, z.zahl() * 6.28] as const })),
    boenPhase: z.zahl() * 6.28,
    ansatz: aufgabe.ziele.map(() => {
      const w = z.zahl() * 6.28;
      const abstand = 2.2 + z.zahl() * 1.4;
      return [Math.cos(w) * abstand, Math.sin(w) * abstand] as const;
    }),
    start: [ZIELSCHIESSEN_SPIEL.fluchtX - 120, ZIELSCHIESSEN_SPIEL.horizont + 60],
  };
}

export type Phase = 'schwenk' | 'zielen' | 'laden' | 'flug' | 'treffer' | 'fertig';

/**
 * Warum ein Schuss nicht saß (für die Rückmeldung): vom Wind verweht, zu kurz (hinter der Reichweite), zu früh
 * losgelassen (halbe Ladung), verwackelt, daneben gezielt; beim Krug mit Sprung: nicht mittig. `null` bei einem
 * sauberen Treffer, einem zersprungenen Krug und wenn die Zeit um ist.
 */
export type Fehlgrund = 'wind' | 'kurz' | 'frueh' | 'wackeln' | 'gezielt' | 'rand';

export interface Schuss {
  readonly ziel: number;
  /** Ausgang: getroffen, daneben, Zeit um. */
  readonly art: 'treffer' | 'daneben' | 'zeit';
  readonly grund: Fehlgrund | null;
  /** Wohin die Hand beim Loslassen zielte (mit Wackeln) und wo der Odem einschlug (logische Pixel). */
  readonly abX: number;
  readonly abY: number;
  readonly x: number;
  readonly y: number;
  /** Abstand des Einschlags zur Mitte in Zielradien. */
  readonly abstand: number;
  readonly ladung: number;
  /** Krug zersprungen (nur Tonkrüge). */
  readonly zersprungen: boolean;
  /** Punkte des Schusses (`SCHUSS_PUNKTE`): der Ring, beim Krug zersprungen oder mit Sprung, sonst 0. */
  readonly wert: number;
  /** Zeit des Loslassens. */
  readonly t: number;
}

export interface Zustand {
  readonly t: number;
  readonly ziel: number;
  readonly phase: Phase;
  readonly phaseSeit: number;
  /** Beginn des aktuellen Ziels (mit Schwenk). */
  readonly zielSeit: number;
  /** Zielpunkt des Spielers ohne Wackeln (logische Pixel). */
  readonly x: number;
  readonly y: number;
  /** Zielpunkt beim Beginn des Schwenks (für die Bewegung). */
  readonly vonX: number;
  readonly vonY: number;
  readonly ladung: number;
  /** Seit wann die Ladung voll ist. */
  readonly vollSeit: number | null;
  /** Nach dem Verpuffen muss der Spieler erst loslassen, bevor er neu lädt. */
  readonly gesperrt: boolean;
  readonly verpufft: number;
  readonly schuesse: readonly Schuss[];
}

export interface Eingabe {
  /** Zeigerposition (logische Pixel); hat Vorrang vor den Tasten. */
  readonly zeigerX: number | null;
  readonly zeigerY: number | null;
  /** Tasten: Richtung −1, 0, 1. */
  readonly dx: number;
  readonly dy: number;
  readonly fein: boolean;
  /** Ladetaste gehalten. */
  readonly laden: boolean;
}

export const KEINE_EINGABE: Eingabe = { zeigerX: null, zeigerY: null, dx: 0, dy: 0, fein: false, laden: false };

export function startZustand(s: Stand): Zustand {
  return {
    t: 0, ziel: 0, phase: 'schwenk', phaseSeit: 0, zielSeit: 0, x: s.start[0], y: s.start[1], vonX: s.start[0], vonY: s.start[1],
    ladung: 0, vollSeit: null, gesperrt: false, verpufft: 0, schuesse: [],
  };
}

/** Ansatzpunkt des Fadenkreuzes nach dem Schwenk zu Ziel i. */
function ansatzpunkt(s: Stand, i: number): [number, number] {
  const l = s.lagen[i]!;
  const [ax, ay] = s.ansatz[i]!;
  // in Zielradien, aber nicht weiter als ein Stück neben dem Ziel (große Krüge)
  const r = Math.min(Math.max(l.r, 14), 34);
  return [l.x + ax * r, l.y + ay * r];
}

/** Unruhe der Hand: 1 beim Zielen und Laden, wächst über die Haltezeit. */
export function unruhe(s: Stand, z: Zustand): number {
  if (z.phase !== 'laden' || z.vollSeit === null) return 1;
  const u = auf01((z.t - z.vollSeit) / Math.max(0.05, s.aufgabe.fuehrung.haltezeit));
  return 1 + (ZIELSCHIESSEN_SPIEL.haltUnruhe - 1) * u;
}

/** Wohin die Hand gerade zielt: Zielpunkt des Spielers mit Wackeln. */
export function handpunkt(s: Stand, z: Zustand): [number, number] {
  const i = Math.min(z.ziel, s.lagen.length - 1);
  const l = s.lagen[i]!;
  const f = s.aufgabe.fuehrung;
  const amp = f.zittern * l.r * unruhe(s, z);
  const [wx, wy] = wackeln(s.wackeln[i]!, f.zitterTempo, z.t);
  return [z.x + wx * amp, z.y + wy * amp];
}

/** Versatz des Odems von der Hand bis zum Einschlag (Wind und Abfall bei der Ladung) in logischen Pixeln. */
function versatz(s: Stand, z: Pick<Zustand, 'ziel' | 't' | 'ladung'>, ladung = z.ladung): { wind: number; fall: number } {
  const i = Math.min(z.ziel, s.lagen.length - 1);
  const ziel = s.aufgabe.ziele[i]!, l = s.lagen[i]!;
  return {
    wind: windVersatz(s.aufgabe, l, ziel, boe(s.aufgabe.wind, s.boenPhase, z.t)),
    fall: abfall(s.aufgabe.fuehrung, l, ziel, ladung),
  };
}

/**
 * Wo der Odem einschlüge, ließe der Spieler jetzt los: Hand (mit Wackeln), Wind (mit der Böe von jetzt) und Abfall
 * (bei der Ladung von jetzt). Das Fadenkreuz steht genau hier, und genau hier wertet `schiesse`.
 */
export function einschlag(s: Stand, z: Zustand): [number, number] {
  const [hx, hy] = handpunkt(s, z);
  const v = versatz(s, z);
  return [hx + v.wind, hy + v.fall];
}

/**
 * Punkt der Flugbahn bei u ∈ [0, 1] vom Maul (`start`) zum Einschlag: erst auf die Hand zu und im Bogen nach oben,
 * dann versetzen Wind und Abfall den Odem immer stärker (quadratisch), bis er bei u = 1 im Einschlag liegt. Dieselbe
 * Bahn zeigt die Vorschau beim Zielen und fliegt der Feuerball.
 */
export function flugpunkt(
  start: readonly [number, number], hand: readonly [number, number], ziel: readonly [number, number], hoehe: number, u: number,
): [number, number] {
  const dx = ziel[0] - hand[0], dy = ziel[1] - hand[1];
  return [
    start[0] + (hand[0] - start[0]) * u + dx * u * u,
    start[1] + (hand[1] - start[1]) * u + dy * u * u - hoehe * 4 * u * (1 - u),
  ];
}

/** Höhe des Bogens zum Ziel i (logische Pixel). */
export function bogenhoehe(s: Stand, i: number): number {
  const [h0, h1] = ZIELSCHIESSEN_SPIEL.bogen;
  return h0 + h1 * s.aufgabe.ziele[i]!.entfernung;
}

/** Zeit für Ziel i (s): das erste ist ein ruhiger Auftakt. */
export function zeitFuer(s: Stand, i: number): number {
  return BAHN_REGEL[bahnVonZiel(s.aufgabe, i)].zeitJeZiel * (i === 0 ? ZIELSCHIESSEN_SPIEL.auftakt : 1);
}

/** Verbleibende Zeit für das aktuelle Ziel (s). */
export function restzeit(s: Stand, z: Zustand): number {
  return Math.max(0, z.zielSeit + zeitFuer(s, z.ziel) - z.t);
}

/** Flugzeit des Odems zum Ziel i. */
export function flugzeit(s: Stand, i: number): number {
  return ZIELSCHIESSEN_SPIEL.flug[0] + ZIELSCHIESSEN_SPIEL.flug[1] * s.aufgabe.ziele[i]!.entfernung;
}

/**
 * Welche Ziele gerade stehen und wie weit sie aufgestellt sind (0 liegt flach, 1 steht). Nacheinander: Beim Schwenk
 * klappt das vorige Ziel weg, danach das neue hoch; es steht nie mehr als ein Ziel ganz oder teilweise. Stehend: alle
 * Ziele stehen die ganze Zeit (`zieleAufstellen` hält sie auseinander).
 */
export function aufgestellt(s: Stand, z: Zustand): { ziel: number; hoehe: number }[] {
  const aufstellung = s.aufgabe.aufstellung;
  switch (aufstellung) {
    case 'nacheinander': return nacheinanderAufgestellt(s, z);
    case 'stehend': return s.lagen.map((_, ziel) => ({ ziel, hoehe: 1 }));
    default: return aufstellung satisfies never;
  }
}

function nacheinanderAufgestellt(s: Stand, z: Zustand): { ziel: number; hoehe: number }[] {
  if (z.phase === 'fertig') return z.ziel > 0 ? [{ ziel: Math.min(z.ziel, s.lagen.length) - 1, hoehe: 1 }] : [];
  if (z.phase !== 'schwenk') return [{ ziel: z.ziel, hoehe: 1 }];
  const u = auf01((z.t - z.phaseSeit) / Math.max(0.05, s.aufgabe.fuehrung.schwenkzeit));
  const w = ZIELSCHIESSEN_SPIEL.wegklappen;
  if (u < w) return z.ziel > 0 ? [{ ziel: z.ziel - 1, hoehe: 1 - u / w }] : [];
  return [{ ziel: z.ziel, hoehe: (u - w) / (1 - w) }];
}

/**
 * Warum ein Fehlschuss nicht saß: Der Anteil (Wind, halbe Ladung, Wackeln, Abfall), ohne den er getroffen hätte. Hätte
 * volles Laden gereicht, ist das der Grund; sonst der größte Anteil, der gereicht hätte. Sonst war schon die Hand daneben.
 */
function fehlgrund(s: Stand, z: Zustand, x: number, y: number): Fehlgrund {
  const l = s.lagen[z.ziel]!;
  const [hx, hy] = handpunkt(s, z);
  const v = versatz(s, z);
  const voll = versatz(s, z, 1);
  const kandidaten: { grund: Fehlgrund; dx: number; dy: number }[] = [
    { grund: 'wind', dx: v.wind, dy: 0 },
    { grund: 'frueh', dx: 0, dy: v.fall - voll.fall },
    { grund: 'wackeln', dx: hx - z.x, dy: hy - z.y },
    { grund: 'kurz', dx: 0, dy: v.fall },
  ];
  const bahn = bahnVonZiel(s.aufgabe, z.ziel);
  let bester: { grund: Fehlgrund; weite: number } | null = null;
  for (const k of kandidaten) {
    const weite = Math.hypot(k.dx, k.dy);
    if (weite < 1e-6 || !imZiel(bahn, (x - k.dx - l.x) / l.r, (y - k.dy - l.y) / l.r)) continue;
    if (k.grund === 'frueh') return 'frueh';
    if (!bester || weite > bester.weite) bester = { grund: k.grund, weite };
  }
  return bester?.grund ?? 'gezielt';
}

/** Der Schuss beim Loslassen: Einschlag wie das Fadenkreuz; getroffen, wenn er im gezeichneten Ziel liegt. */
export function schiesse(s: Stand, z: Zustand): Schuss {
  const i = z.ziel;
  const l = s.lagen[i]!;
  const [abX, abY] = handpunkt(s, z);
  const [x, y] = einschlag(s, z);
  const bahn = bahnVonZiel(s.aufgabe, i);
  const abstand = Math.hypot(x - l.x, y - l.y) / l.r;
  const treffer = imZiel(bahn, (x - l.x) / l.r, (y - l.y) / l.r);
  let wert = 0;
  let zersprungen = false;
  let grund: Fehlgrund | null = treffer ? null : fehlgrund(s, z, x, y);
  if (treffer) {
    const wertung = wertungVon(bahn);
    switch (wertung) {
      case 'ringe':
        wert = ring(abstand);
        break;
      case 'krug':
        // zerspringen lässt ihn nur ein kräftiger Odem in den Bauch; sonst bekommt er einen Sprung
        zersprungen = z.ladung >= KRUG_LADUNG && abstand <= KRUG_BAUCH;
        wert = zersprungen ? SCHUSS_PUNKTE.zersprungen : SCHUSS_PUNKTE.sprung;
        if (!zersprungen) grund = z.ladung < KRUG_LADUNG ? 'frueh' : 'rand';
        break;
      default:
        wertung satisfies never;
    }
  }
  return { ziel: i, art: treffer ? 'treffer' : 'daneben', grund, abX, abY, x, y, abstand, ladung: z.ladung, zersprungen, wert, t: z.t };
}

const begrenze = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

/** Ein Simulationsschritt (rein: liefert einen neuen Zustand). */
export function schritt(s: Stand, z: Zustand, e: Eingabe, dt: number = ZIELSCHIESSEN_SPIEL.dt): Zustand {
  if (z.phase === 'fertig') return z;
  const t = z.t + dt;
  const f = s.aufgabe.fuehrung;
  const n = s.aufgabe.ziele.length;
  const neu = (teil: Partial<Zustand>): Zustand => ({ ...z, t, ...teil });
  const naechstes = (schuesse: readonly Schuss[]): Zustand => {
    const ziel = z.ziel + 1;
    if (ziel >= n) return neu({ phase: 'fertig', phaseSeit: t, schuesse, ladung: 0, vollSeit: null });
    return neu({ ziel, phase: 'schwenk', phaseSeit: t, zielSeit: t, schuesse, vonX: z.x, vonY: z.y, ladung: 0, vollSeit: null, gesperrt: e.laden });
  };

  switch (z.phase) {
    case 'schwenk': {
      const u = auf01((t - z.phaseSeit) / Math.max(0.05, f.schwenkzeit));
      const [zx, zy] = ansatzpunkt(s, z.ziel);
      const g = u * u * (3 - 2 * u);
      const x = z.vonX + (zx - z.vonX) * g, y = z.vonY + (zy - z.vonY) * g;
      return u >= 1 ? neu({ x, y, phase: 'zielen', phaseSeit: t, gesperrt: z.gesperrt && e.laden }) : neu({ x, y, gesperrt: z.gesperrt && e.laden });
    }
    case 'zielen':
    case 'laden': {
      // Zielen: Zeiger setzt den Zielpunkt, Tasten schieben ihn
      let x = z.x, y = z.y;
      if (e.zeigerX !== null && e.zeigerY !== null) {
        x = e.zeigerX;
        y = e.zeigerY;
      } else {
        const v = e.fein ? ZIELSCHIESSEN_SPIEL.tempoFein : ZIELSCHIESSEN_SPIEL.tempo;
        x += e.dx * v * dt;
        y += e.dy * v * dt;
      }
      x = begrenze(x, 0, BREITE);
      y = begrenze(y, 0, HOEHE);
      if (restzeit(s, { ...z, t }) <= 0) {
        const verfehlt: Schuss = { ziel: z.ziel, art: 'zeit', grund: null, abX: x, abY: y, x, y, abstand: Infinity, ladung: 0, zersprungen: false, wert: 0, t };
        return naechstes([...z.schuesse, verfehlt]);
      }
      const gesperrt = z.gesperrt && e.laden;
      if (z.phase === 'zielen') {
        if (e.laden && !gesperrt) return neu({ x, y, gesperrt, phase: 'laden', phaseSeit: t, ladung: 0, vollSeit: null });
        return neu({ x, y, gesperrt });
      }
      // Laden: loslassen schießt
      if (!e.laden) {
        const schuss = schiesse(s, { ...z, t, x, y });
        return neu({ x, y, phase: 'flug', phaseSeit: t, schuesse: [...z.schuesse, schuss], ladung: 0, vollSeit: null });
      }
      const ladung = Math.min(1, z.ladung + dt / Math.max(0.05, f.aufladezeit));
      const vollSeit = z.vollSeit ?? (ladung >= 1 ? t : null);
      if (vollSeit !== null && t - vollSeit > f.haltezeit) {
        // verpufft: die Ladung ist weg, erst loslassen, dann neu laden
        return neu({ x, y, phase: 'zielen', phaseSeit: t, ladung: 0, vollSeit: null, gesperrt: true, verpufft: z.verpufft + 1 });
      }
      return neu({ x, y, ladung, vollSeit });
    }
    case 'flug':
      return t - z.phaseSeit >= flugzeit(s, z.ziel) ? neu({ phase: 'treffer', phaseSeit: t }) : neu({});
    case 'treffer':
      return t - z.phaseSeit >= ZIELSCHIESSEN_SPIEL.trefferZeit ? naechstes(z.schuesse) : neu({});
    default:
      return z.phase satisfies 'fertig';
  }
}

/** Summe der Werte aller Schüsse. */
export function punkte(z: Pick<Zustand, 'schuesse'>): number {
  return z.schuesse.reduce((a, x) => a + x.wert, 0);
}

// ------------------------------------------------------------------ Schützen (Bezugsläufe, Testmodus)

export type Schuetze = (z: Zustand) => Eingabe;
export type SchuetzenArt = 'ideal' | 'sauber' | Spielstaerke;

interface Profil {
  /** Anteil von Wind und Abfall, den der Schütze einrechnet. */
  readonly vorhalt: number;
  /** Fester Zielfehler je Ziel in Zielradien (Streuung). */
  readonly fehler: number;
  /** Loslassen: im ruhigsten Moment (vorausschauend), wenn das Fadenkreuz nah genug ist, oder sofort bei voller Ladung. */
  readonly loslassen: 'bester' | 'ruhig' | 'sofort';
  /** Schwelle für „ruhig“: Ausschlag als Anteil des größten. */
  readonly schwelle: number;
  /** Verzögerung nach der vollen Ladung bzw. dem ruhigen Moment (s). */
  readonly verzoegerung: number;
  /** So lange zielt er nach dem Schwenk, bevor er lädt (s). */
  readonly bedenkzeit: number;
}

const PROFILE: Readonly<Record<SchuetzenArt, Profil>> = {
  ideal: { vorhalt: 1, fehler: 0.05, loslassen: 'bester', schwelle: 0, verzoegerung: 0, bedenkzeit: 0.3 },
  gut: { vorhalt: 0.9, fehler: 0.12, loslassen: 'ruhig', schwelle: 0.3, verzoegerung: 0.05, bedenkzeit: 0.9 },
  mittel: { vorhalt: 0.75, fehler: 0.2, loslassen: 'ruhig', schwelle: 0.45, verzoegerung: 0.1, bedenkzeit: 1.4 },
  sauber: { vorhalt: 0, fehler: 0.1, loslassen: 'sofort', schwelle: 1, verzoegerung: 0.1, bedenkzeit: 0.8 },
  schwach: { vorhalt: 0.25, fehler: 0.45, loslassen: 'sofort', schwelle: 1, verzoegerung: 0.3, bedenkzeit: 2 },
};

/** Ausschlag des Wackelns (Betrag) zur Zeit t für Ziel i, ohne Haltunruhe, als Anteil des größten. */
function ausschlag(s: Stand, i: number, t: number): number {
  const [wx, wy] = wackeln(s.wackeln[i]!, s.aufgabe.fuehrung.zitterTempo, t);
  return Math.hypot(wx, wy) / 1.45;
}

/**
 * Erzeugt einen simulierten Schützen.
 * - `ideal`: bestmöglicher Schütze (Güte 1) – rechnet Wind und Abfall ganz ein und sucht in der Haltezeit den ruhigsten Moment.
 * - `sauber`: sauberer Schütze ohne Gespür (Güte 0,30) – zielt mit der Hand auf die Mitte (hält nicht vor), lässt bei voller Ladung los.
 * - `gut` / `mittel` / `schwach`: Testmodus mit Zielfehler, weniger Vorhalt und schlechterem Moment.
 */
export function erzeugeSchuetze(art: SchuetzenArt, s: Stand, seed = 1): Schuetze {
  return schuetzeAusProfil(PROFILE[art], s, seed);
}

/**
 * Simulierter Gegner-Schütze für die Zielschieß-Meisterschaft (C10, ADR 0043): aus Führungsgüte `fuehrung ∈ [0, 1]`
 * und Seed entstehen deterministische Schüsse mit echten Einschlag-Koordinaten („Was man sieht, wird gewertet“).
 */
export function erzeugeGegnerSchuetze(fuehrung: number, s: Stand, seed: number): Schuetze {
  const f = auf01(fuehrung);
  const profil: Profil = {
    vorhalt: 0.25 + 0.72 * f,
    fehler: 0.44 - 0.36 * f,
    loslassen: f >= 0.65 ? 'ruhig' : 'sofort',
    schwelle: 0.65 - 0.35 * f,
    verzoegerung: 0.22 - 0.16 * f,
    bedenkzeit: 0.9,
  };
  return schuetzeAusProfil(profil, s, seed);
}

function schuetzeAusProfil(pr: Profil, s: Stand, seed: number): Schuetze {
  const zufall = erzeugeZufall(seed ^ 0x7a11);
  const fehler = s.aufgabe.ziele.map(() => [zufall.gauss() * pr.fehler, zufall.gauss() * pr.fehler] as const);
  const f = s.aufgabe.fuehrung;
  /** Beim besten Schützen: geplanter Zeitpunkt des Loslassens je Ziel. */
  const plan = new Map<number, number>();

  return (z) => {
    if (z.phase !== 'zielen' && z.phase !== 'laden') return KEINE_EINGABE;
    const i = z.ziel;
    const l = s.lagen[i]!;
    // Zielpunkt: Mitte, gegen den Versatz zum Einschlag vorgehalten (bei voller Ladung), dazu der eigene Fehler
    const v = versatz(s, z, 1);
    const zx = l.x - pr.vorhalt * v.wind + fehler[i]![0] * l.r;
    const zy = l.y - pr.vorhalt * v.fall + fehler[i]![1] * l.r;
    const zielen = { zeigerX: zx, zeigerY: zy, dx: 0, dy: 0, fein: false };
    if (z.phase === 'zielen') {
      const bereit = z.t - z.zielSeit >= f.schwenkzeit + pr.bedenkzeit && !z.gesperrt;
      return { ...zielen, laden: bereit };
    }
    // Laden
    if (z.vollSeit === null) return { ...zielen, laden: true };
    const seitVoll = z.t - z.vollSeit;
    const spaetestens = Math.max(0, f.haltezeit - 0.1);
    switch (pr.loslassen) {
      case 'sofort':
        return { ...zielen, laden: seitVoll < Math.min(pr.verzoegerung, spaetestens) };
      case 'ruhig': {
        const ruhig = ausschlag(s, i, z.t - pr.verzoegerung) <= pr.schwelle;
        return { ...zielen, laden: !(ruhig || seitVoll >= spaetestens) };
      }
      case 'bester': {
        if (!plan.has(i)) {
          // vorausschauend: der ruhigste Zeitpunkt in der Haltezeit (Unruhe wächst mit der Zeit)
          let bester = z.t, wert = Infinity;
          for (let u = 0; u <= spaetestens; u += ZIELSCHIESSEN_SPIEL.dt) {
            const w = ausschlag(s, i, z.t + u) * (1 + (ZIELSCHIESSEN_SPIEL.haltUnruhe - 1) * (u / Math.max(0.05, f.haltezeit)));
            if (w < wert) {
              wert = w;
              bester = z.t + u;
            }
          }
          plan.set(i, bester);
        }
        return { ...zielen, laden: z.t < plan.get(i)! - 1e-9 };
      }
    }
  };
}

/** Simuliert ein ganzes Schießen mit einem Schützen. */
export function simuliere(s: Stand, schuetze: Schuetze, maxZeit: number = SCHIESSSTAND.maxZeit): Zustand {
  let z = startZustand(s);
  while (z.phase !== 'fertig' && z.t < maxZeit) z = schritt(s, z, schuetze(z));
  return z;
}

// ------------------------------------------------------------------ Bezugsläufe

/** Höchstpunktzahl einer Aufgabe: jedes Ziel voll. */
export function hoechstpunkte(a: Pick<Zielschiessaufgabe, 'ziele'>): number {
  return a.ziele.length * Math.max(SCHUSS_PUNKTE.ringe, SCHUSS_PUNKTE.zersprungen);
}

/** Bezugspunkte eines Drachen auf einer Aufgabe: bestmöglicher und sauberer Schütze (ohne Vorhalt); kein Punkt ist Güte 0. */
export interface Bezugspunkte {
  readonly null: number;
  readonly sauber: number;
  readonly ideal: number;
}

export function bezugspunkte(s: Stand): Bezugspunkte {
  const ideal = Math.max(1, punkte(simuliere(s, erzeugeSchuetze('ideal', s))));
  const roh = punkte(simuliere(s, erzeugeSchuetze('sauber', s)));
  const [min, max] = ZIELSCHIESSEN_SPIEL.sauberAnteil;
  return { null: 0, ideal, sauber: begrenze(roh, min * ideal, max * ideal) };
}
