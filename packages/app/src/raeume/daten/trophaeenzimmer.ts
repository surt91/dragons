/**
 * Trophäenzimmer (ADR 0023, ADR 0026) hinter der Tür im Kontor: ein feierlicher Raum als Panorama aus **Abschnitten**
 * gleicher Höhe, die nahtlos aneinander anschließen. Ein Abschnitt ist Daten (Kennung, Breite, Bildschlüssel, seine
 * Möbel und Plätze, Bedingung, unter der es ihn gibt); der Raum reiht die Abschnitte, die es im Spielstand gibt, von
 * links nach rechts aneinander, und die Breite des Panoramas folgt daraus. Ein Anbau ist ein neuer Eintrag in
 * `ABSCHNITTE` mit eigener Bedingung (so das Tor zur Halle des Wächters, ADR 0032); eine neue Möbelart verlangt der
 * Compiler in `moebelEintragen`.
 *
 * Grundzimmer, von links: Eingang (Tür zurück ins Kontor, Pokalschrank), Ehrenhalle (Podeste der Ehrenplätze, darüber
 * das Wandstück), Vitrine, Erinnerungen (Erinnerungswand über dem Schubladenschrank, rechts daneben die Truhe an der
 * Wand). Je Kontor-Stufe hat jeder Abschnitt ein eigenes Bild (`<bild>-<stufe>`): Die Stufen dürfen verschieden aussehen
 * und mit dem Ausbau epischer werden; gleich bleiben nur die Linien an den Abschnittsgrenzen (`ANSCHLUSS`).
 *
 * Plätze sind im Bild **nicht** zu sehen (keine leeren Rahmen, Haken, hellen Stellen, Felder): Wand, Schrank und
 * Vitrine sehen leer einfach leer aus. Freie Plätze zeigt die Bühne nur beim Zeigen und Ziehen (ADR 0026).
 *
 * Maßstab: Menschenmaß wie im Kontor, etwas näher (Weltmaßstab 1,0). Keine Drachen im Raum (nur Bildnisse in Rahmen).
 * Dieselbe Geometrie steht in `werkzeuge/raeume/layout.py` (`TROPHAEENZIMMER`); test/trophaeenzimmer.test.ts gleicht ab.
 *
 * Anker: `pokalschrank` und `vitrine` (linke Unterkante des Rasters, `b` = Breite; Zellgröße `ZELLE`, oberstes Fach des
 * Pokalschranks doppelt hoch), `ehrenplatz-1…n` (Fuß eines Stücks auf dem Podest), `rahmen-1…n` (Unterkante eines
 * Rahmens, `h` = Rahmenhöhe), `wandstueck-<id>`. Flächen: `pokalschrank`, `vitrine`, `ehrenplatz-1…n` (Podest),
 * `schubladenschrank`, `truhe`, `tuer`. Keine Masken.
 */
import { type Rasterlage, type Rastermass, type Spielstand, TROPHAEENZIMMER_STUFEN, type WandstueckId, waechterhalleOffen } from '@drachen/kern';
import { gibtBild, istPlatzhalter } from '../bilder.ts';
import type { Anker, Kachel, Polygon, Variante } from '../typen.ts';
import type { Raster } from '../../lib/trophaeenzimmer.ts';

// ------------------------------------------------------------------ Maße der Möbel

/** Größe einer Zelle in Bühnenpixeln: ein Platz im Pokalschrank (Fachhöhe), ein Feld der Vitrine. */
export const ZELLE = {
  pokalschrank: { b: 100, h: 130 },
  vitrine: { b: 80, h: 80 },
} as const satisfies Readonly<Record<Raster, { readonly b: number; readonly h: number }>>;

/**
 * Höhe des obersten Fachs (Zeile 0) in Zellhöhen: Im Pokalschrank ist es doppelt so hoch und nimmt die großen Pokale auf
 * (Auftraggeber, 2026-11-17).
 */
export const OBERFACH = { pokalschrank: 2, vitrine: 1 } as const satisfies Readonly<Record<Raster, number>>;

/** Rand um ein Stück in seinem Feld (Bühnenpixel). */
export const RAND = 8;

/** Podest eines Ehrenplatzes: Breite und Höhe (Boden bis Oberkante, auf der das Stück steht). */
export const PODEST = { breite: 170, hoehe: 240 } as const;

export const WANDPLATZ = { breite: 150, hoehe: 140 } as const;

/**
 * Rahmen der Erinnerungswand (gemalter Bilderrahmen `requisiten/bilderrahmen`, eine eigene Ebene): Größe, lichte Weite
 * (`innen`, Anteile des Rahmenbilds u0, v0, u1, v1: die Leinwand, wie sie `schaustuecke.py` beim Liefern misst
 * (`lieferung.innen` in der Herkunft), je Seite etwa 1 % nach innen), Abstand der Rahmen und der Reihen. Das Bild im
 * Rahmen bleibt in der lichten Weite (Tests). `holzkante`: wo die Leisten wirklich beginnen; bis dorthin reicht ein
 * Drachenporträt, dessen Hals am Bildrand abgeschnitten ist, sonst stünde der Schnitt frei auf der Leinwand.
 */
export const RAHMEN = {
  b: 120, h: 148, innen: [0.165, 0.123, 0.86, 0.883], holzkante: [0.137, 0.105, 0.866, 0.9], abstandX: 140, reiheH: 175,
} as const;

/**
 * Zellraster der Erinnerungswand als Salonhängung (D3): feste Wandfläche über dem Schubladenschrank im Abschnitt
 * `erinnerungen`, frei von Deckenleiste, Täfelung, Abschnittsrändern, Wandplatz 2 und Kronleuchter.
 */
export const SALON = {
  spalten: 14,
  zeilen: 9,
  zelle: 42,
  luecke: 8,
  /** Linke obere Ecke der Wandfläche relativ zum linken Rand des Abschnitts `erinnerungen`. */
  x0: 66,
  y0: 98,
} as const;

export type SalonFormat = 'quer' | 'hoch' | 'quadrat';

export interface SalonEintrag {
  readonly platz: number;
  readonly format: SalonFormat;
  /** Höherer Rang (z. B. jüngere Woche) wird zuerst und prominenter platziert. */
  readonly rang: number;
}

export interface SalonPlatz {
  readonly platz: number;
  readonly belegt: boolean;
  /** Unterkante-Mitte in Bühnenpixeln (wie alle Rahmen-Anker). */
  readonly x: number;
  readonly y: number;
  /** Außenmaß des 9-Slice-Rahmens in Bühnenpixeln. */
  readonly b: number;
  readonly h: number;
  readonly spalte: number;
  readonly zeile: number;
  readonly spalten: number;
  readonly zeilen: number;
}

const SALON_GROESSEN = {
  quer: { gross: [5, 4], normal: [4, 3], kompakt: [3, 2] },
  hoch: { gross: [4, 5], normal: [3, 4], kompakt: [2, 3] },
  quadrat: { gross: [4, 4], normal: [3, 3], kompakt: [2, 2] },
} as const satisfies Readonly<Record<SalonFormat, Readonly<Record<'gross' | 'normal' | 'kompakt', readonly [number, number]>>>>;

/**
 * Deterministische Salonhängung im Raster (`SALON`): größere und jüngere Erinnerungen zuerst, lückenarm um die
 * Wandmitte gepackt und als Gruppe in die Wandfläche zentriert. Freie Plätze (`null`) füllen die verbleibenden Lücken
 * für den Umräum-Modus.
 */
export function salonHaengung(eintraege: readonly (SalonEintrag | null)[], wandX0: number, wandY0: number): ReadonlyMap<number, SalonPlatz> {
  const { spalten: S, zeilen: Z, zelle, luecke } = SALON;
  const gitter: boolean[][] = Array.from({ length: Z }, () => Array.from({ length: S }, () => false));
  const frei = (s0: number, z0: number, bw: number, bh: number): boolean => {
    if (s0 < 0 || z0 < 0 || s0 + bw > S || z0 + bh > Z) return false;
    for (let z = z0; z < z0 + bh; z++) for (let s = s0; s < s0 + bw; s++) if (gitter[z]![s]) return false;
    return true;
  };
  const belegen = (s0: number, z0: number, bw: number, bh: number): void => {
    for (let z = z0; z < z0 + bh; z++) for (let s = s0; s < s0 + bw; s++) gitter[z]![s] = true;
  };
  const nachbarn = (s0: number, z0: number, bw: number, bh: number): number => {
    let n = 0;
    for (let s = s0; s < s0 + bw; s++) {
      if (z0 > 0 && gitter[z0 - 1]![s]) n++;
      if (z0 + bh < Z && gitter[z0 + bh]![s]) n++;
    }
    for (let z = z0; z < z0 + bh; z++) {
      if (s0 > 0 && gitter[z]![s0 - 1]) n++;
      if (s0 + bw < S && gitter[z]![s0 + bw]) n++;
    }
    return n;
  };
  const findeLage = (groessen: readonly (readonly [number, number])[]): { s: number; z: number; bw: number; bh: number } | null => {
    for (const [bw, bh] of groessen) {
      let best: { s: number; z: number; wert: number } | null = null;
      for (let z = 0; z <= Z - bh; z++) {
        for (let s = 0; s <= S - bw; s++) {
          if (!frei(s, z, bw, bh)) continue;
          const dx = s + bw / 2 - S / 2;
          const dy = z + bh / 2 - Z / 2;
          const wert = dx * dx * 0.7 + dy * dy - nachbarn(s, z, bw, bh) * 0.35;
          if (!best || wert < best.wert) best = { s, z, wert };
        }
      }
      if (best) return { s: best.s, z: best.z, bw, bh };
    }
    return null;
  };

  interface Roh { platz: number; belegt: boolean; s: number; z: number; bw: number; bh: number }
  const belegtListe = eintraege
    .filter((e): e is SalonEintrag => e !== null)
    .sort((a, b) => b.rang - a.rang || a.platz - b.platz);
  const roh: Roh[] = [];
  const mitHighlight = belegtListe.length <= 6;
  belegtListe.forEach((e, idx) => {
    const g = SALON_GROESSEN[e.format];
    const groessen: readonly (readonly [number, number])[] = idx === 0 && mitHighlight
      ? [g.gross, g.normal, g.kompakt, [2, 2]]
      : [g.normal, g.kompakt, [2, 2]];
    const lage = findeLage(groessen);
    if (!lage) return;
    belegen(lage.s, lage.z, lage.bw, lage.bh);
    roh.push({ platz: e.platz, belegt: true, ...lage });
  });

  // Gruppe der belegten Bilder mittig in die Wandfläche setzen
  let shiftX = 0;
  let shiftY = 0;
  if (roh.length > 0) {
    const minS = Math.min(...roh.map((r) => r.s));
    const maxS = Math.max(...roh.map((r) => r.s + r.bw));
    const minZ = Math.min(...roh.map((r) => r.z));
    const maxZ = Math.max(...roh.map((r) => r.z + r.bh));
    shiftX = ((S - (minS + maxS)) / 2) * zelle;
    shiftY = ((Z - (minZ + maxZ)) / 2) * zelle;
  }

  // Freie Plätze für den Umräum-Modus in die verbleibenden Zellen legen
  const freieRoh: Roh[] = [];
  eintraege.forEach((e, platz) => {
    if (e !== null) return;
    const lage = findeLage([[3, 3], [3, 2], [2, 3], [2, 2]]);
    if (!lage) return;
    belegen(lage.s, lage.z, lage.bw, lage.bh);
    freieRoh.push({ platz, belegt: false, ...lage });
  });

  const ergebnis = new Map<number, SalonPlatz>();
  const gesamtB = S * zelle;
  const gesamtH = Z * zelle;
  const eintragen = (r: Roh, dx: number, dy: number, klemmen: boolean) => {
    const b = r.bw * zelle - luecke;
    const h = r.bh * zelle - luecke;
    let x = wandX0 + r.s * zelle + (r.bw * zelle) / 2 + dx;
    let y = wandY0 + (r.z + r.bh) * zelle - luecke / 2 + dy;
    if (klemmen) {
      x = Math.max(wandX0 + b / 2, Math.min(wandX0 + gesamtB - b / 2, x));
      y = Math.max(wandY0 + h, Math.min(wandY0 + gesamtH, y));
    }
    ergebnis.set(r.platz, { platz: r.platz, belegt: r.belegt, x, y, b, h, spalte: r.s, zeile: r.z, spalten: r.bw, zeilen: r.bh });
  };
  for (const r of roh) eintragen(r, shiftX, shiftY, false);
  for (const r of freieRoh) eintragen(r, shiftX, shiftY, true);
  return ergebnis;
}

/**
 * Linien, die an jeder Abschnittsgrenze auf derselben Höhe durchlaufen (Bühnen-y): Deckenleiste, Oberkante der
 * Täfelung, Fußleiste (Übergang Wand – Dielen). `rand`: so breit bleibt an jeder Abschnittsgrenze neutrale Wand ohne
 * Möbel, Lichtkegel und Wandschmuck (Bühnenpixel je Seite).
 */
export const ANSCHLUSS = { decke: 46, taefelung: 520, fussleiste: 790, rand: 60 } as const;

// ------------------------------------------------------------------ Abschnitte

/** Ein Möbel bzw. Platz in einem Abschnitt; x relativ zum linken Rand des Abschnitts, y auf der Bühne. */
type Moebel =
  /** Tür zurück ins Kontor (Rechteck x0, y0, x1, y1). */
  | { readonly art: 'tuer'; readonly rechteck: readonly [number, number, number, number] }
  /**
   * Pokalschrank bzw. Vitrine: Mitte und Unterkante des Rasters (unterstes Fach); die Größe kommt aus dem Kern. `boden`:
   * Unterkante des Möbels (Fläche bis dorthin). `lichteJeStufe`: optionale gemessene lichte Weite `[x0, y0, x1, y1]`
   * des gemalten Schranks (z. B. Stufe 3, G4), wenn das Gemälde enger ist als `spalten × ZELLE.b` bzw. `OBERFACH`.
   */
  | { readonly art: 'pokalschrank' | 'vitrine'; readonly mitte: number; readonly unten: number; readonly boden: number; readonly lichteJeStufe?: readonly (readonly [number, number, number, number] | null)[] }
  /** Podeste der Ehrenplätze: je Kontor-Stufe die Mitten (Platz 0 …), Fuß auf dem Boden bei `boden`. */
  | { readonly art: 'podeste'; readonly jeStufe: readonly (readonly number[])[]; readonly boden: number }
  /** Erinnerungswand: Mitte und Unterkante der unteren Reihe; zwei Reihen, oben die größere Hälfte. */
  | { readonly art: 'erinnerungswand'; readonly mitte: number; readonly unten: number }
  | { readonly art: 'schubladenschrank' | 'truhe'; readonly rechteck: readonly [number, number, number, number] }
  /** Wandstück mit festem Platz (Fuß und Höhe des gemalten Bilds). */
  | { readonly art: 'wandstueck'; readonly id: WandstueckId; readonly x: number; readonly y: number; readonly h: number }
  /** Wandplatz für Wilddrachenhorn und wandtaugliche Trophäen, frei je Kontor-Stufe. */
  | { readonly art: 'wandplatz'; readonly platz: number; readonly abStufe: number; readonly x: number; readonly y: number }
  /** Portal zur Halle des Wächters (ADR 0032, eigener Raum hinter der Tür). */
  | { readonly art: 'waechtertuer'; readonly rechteck: readonly [number, number, number, number] };

/** Wann es einen Abschnitt gibt; jede Bedingung folgt aus dem Spielstand. */
type AbschnittBedingung = { readonly art: 'immer' } | { readonly art: 'waechtertuer' };

export interface Abschnitt {
  readonly id: string;
  readonly breite: number;
  /** Bildschlüssel ohne Stufe; das Bild der Stufe heißt `<bild>-<stufe>`. */
  readonly bild: string;
  readonly bedingung: AbschnittBedingung;
  readonly moebel: readonly Moebel[];
}

/** Das Grundzimmer (vorläufig, abzunehmen); Breite des Raums = Summe der Breiten. */
export const ABSCHNITTE: readonly Abschnitt[] = [
  {
    id: 'eingang', breite: 1000, bild: 'trophaeenzimmer/eingang', bedingung: { art: 'immer' },
    moebel: [
      { art: 'tuer', rechteck: [60, 230, 240, 800] },
      { art: 'pokalschrank', mitte: 620, unten: 740, boden: 800, lichteJeStufe: [null, null, [385, 116, 857, 735]] },
      // Gründungsurkunde (ADR 0031): zwischen Tür und Pokalschrank, schmal genug für den breiten Schrank der Stufe 3
      { art: 'wandstueck', id: 'gruendungsurkunde', x: 320, y: 412, h: 120 },
      // Schild und Schwert: über der Tür, unter der Deckenleiste
      { art: 'wandstueck', id: 'schildUndSchwert', x: 150, y: 165, h: 105 },
    ],
  },
  {
    id: 'ehrenhalle', breite: 1000, bild: 'trophaeenzimmer/ehrenhalle', bedingung: { art: 'immer' },
    moebel: [
      { art: 'podeste', jeStufe: [[502], [406, 598], [400, 600, 170, 830]], boden: 820 },
      { art: 'wandstueck', id: 'meisterurkunde', x: 500, y: 330, h: 170 },
      // links neben der Meisterurkunde, zwischen den Leuchtern und über Wandplatz 3; rechts ist der Platz für das
      // Dankschreiben des Königs frei (kommt mit den Königlichen Aufträgen nach 1.0)
      { art: 'wandstueck', id: 'standardtreue', x: 360, y: 245, h: 140 },
      { art: 'wandplatz', platz: 3, abStufe: 3, x: 285, y: 395 },
      { art: 'wandplatz', platz: 4, abStufe: 3, x: 715, y: 395 },
    ],
  },
  {
    id: 'vitrine', breite: 800, bild: 'trophaeenzimmer/vitrine', bedingung: { art: 'immer' },
    moebel: [
      // Stufe 3 füllt das gemalte Tuch: Das Raster bleibt darauf, sonst ragen Stücke am Rand über die Kante
      { art: 'vitrine', mitte: 400, unten: 700, boden: 800, lichteJeStufe: [null, null, [174, 368, 626, 688]] },
      { art: 'wandplatz', platz: 0, abStufe: 1, x: 190, y: 300 },
      { art: 'wandplatz', platz: 1, abStufe: 1, x: 610, y: 300 },
    ],
  },
  {
    id: 'erinnerungen', breite: 1000, bild: 'trophaeenzimmer/erinnerungen', bedingung: { art: 'immer' },
    moebel: [
      { art: 'erinnerungswand', mitte: 340, unten: 440 },
      { art: 'schubladenschrank', rechteck: [80, 600, 580, 800] },
      { art: 'truhe', rechteck: [660, 690, 880, 810] },
      { art: 'wandplatz', platz: 2, abStufe: 2, x: 795, y: 440 },
    ],
  },
  {
    id: 'waechtertuer', breite: 1000, bild: 'trophaeenzimmer/waechtertuer', bedingung: { art: 'waechtertuer' },
    moebel: [
      { art: 'waechtertuer', rechteck: [290, 240, 710, 810] },
    ],
  },
];

export function gibtAbschnitt(stand: Spielstand, a: Abschnitt): boolean {
  switch (a.bedingung.art) {
    case 'immer': return true;
    case 'waechtertuer': return waechterhalleOffen(stand);
    default: return a.bedingung satisfies never;
  }
}

// ------------------------------------------------------------------ Geometrie

const rechteck = (x0: number, y0: number, x1: number, y1: number): Polygon => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Höhe einer Zeile des Rasters (das oberste Fach des Pokalschranks ist höher; mit `gesamtH` trägt das oberste Fach den Rest). */
export function zeilenHoehe(moebel: Raster, zeile: number, mass?: Rastermass, gesamtH?: number): number {
  if (zeile === 0 && mass && gesamtH !== undefined) return Math.max(ZELLE[moebel].h, gesamtH - (mass.zeilen - 1) * ZELLE[moebel].h);
  return ZELLE[moebel].h * (zeile === 0 ? OBERFACH[moebel] : 1);
}

/** Oberkante einer Zeile, gemessen von der Unterkante des Rasters (`unten`) aus. */
function zeilenOben(moebel: Raster, mass: Rastermass, unten: number, zeile: number, gesamtH?: number): number {
  let y = unten;
  for (let z = mass.zeilen - 1; z >= zeile; z--) y -= zeilenHoehe(moebel, z, mass, gesamtH);
  return y;
}

/** Linke obere Ecke und Größe eines Rasters mit der linken Unterkante am Anker. */
export function rasterRechteck(moebel: Raster, mass: Rastermass, a: Anker): { x: number; y: number; b: number; h: number } {
  const y = zeilenOben(moebel, mass, a.y, 0, a.h);
  return { x: a.x, y, b: a.b ?? mass.spalten * ZELLE[moebel].b, h: a.y - y };
}

/** Rechteck der Felder, die ein Stück der Größe `groesse` an `lage` bedeckt (x0, y0, x1, y1). */
export function feldRechteck(
  moebel: Raster, mass: Rastermass, a: Anker, lage: Rasterlage, groesse: { breite: number; hoehe: number },
): { x0: number; y0: number; x1: number; y1: number } {
  const spalteB = a.b !== undefined ? a.b / mass.spalten : ZELLE[moebel].b;
  const x0 = a.x + lage.spalte * spalteB;
  const unterste = lage.zeile + groesse.hoehe - 1;
  return {
    x0, x1: x0 + groesse.breite * spalteB,
    y0: zeilenOben(moebel, mass, a.y, lage.zeile, a.h),
    y1: zeilenOben(moebel, mass, a.y, unterste, a.h) + zeilenHoehe(moebel, unterste, mass, a.h),
  };
}

/** Unterkanten-Mitten der Rahmen: zwei Reihen, oben die größere Hälfte, jede Reihe mittig unter `mitte`. */
function rahmenLagen(zahl: number, mitte: number, unten: number): Anker[] {
  const oben = Math.ceil(zahl / 2);
  const reihe = (n: number, y: number) => Array.from({ length: n }, (_, i) => ({ x: mitte + (i - (n - 1) / 2) * RAHMEN.abstandX, y, h: RAHMEN.h }));
  return [...reihe(oben, unten - RAHMEN.reiheH), ...reihe(zahl - oben, unten)];
}

/** Bild eines Abschnitts bei dieser Stufe. */
export const abschnittBild = (a: Abschnitt, stufe: number): string => `${a.bild}-${stufe}`;

/** Was ein Abschnitt in die Variante einträgt (Anker und Flächen in Bühnenpixeln, x schon verschoben). */
function moebelEintragen(m: Moebel, x0: number, stufe: number, anker: Record<string, Anker>, flaechen: Record<string, Polygon>): void {
  const masse = TROPHAEENZIMMER_STUFEN[stufe - 1]!;
  const rand = 20;
  switch (m.art) {
    case 'tuer': case 'schubladenschrank': case 'truhe': case 'waechtertuer': {
      const [a, b, c, d] = m.rechteck;
      flaechen[m.art] = rechteck(x0 + a, b, x0 + c, d);
      return;
    }
    case 'pokalschrank': case 'vitrine': {
      const mass = masse[m.art];
      const lichte = m.lichteJeStufe?.[stufe - 1] ?? null;
      const b = lichte ? lichte[2] - lichte[0] : mass.spalten * ZELLE[m.art].b;
      const a: Anker = lichte
        ? { x: x0 + lichte[0], y: lichte[3], b, h: lichte[3] - lichte[1] }
        : { x: x0 + m.mitte - b / 2, y: m.unten, b };
      anker[m.art] = a;
      const r = rasterRechteck(m.art, mass, a);
      flaechen[m.art] = rechteck(r.x - rand, r.y - rand, r.x + r.b + rand, m.boden);
      return;
    }
    case 'podeste':
      (m.jeStufe[stufe - 1] ?? []).forEach((mx, i) => {
        const x = x0 + mx;
        const oben = m.boden - PODEST.hoehe;
        anker[`ehrenplatz-${i + 1}`] = { x, y: oben };
        flaechen[`ehrenplatz-${i + 1}`] = rechteck(x - PODEST.breite / 2, oben, x + PODEST.breite / 2, m.boden);
      });
      return;
    case 'erinnerungswand':
      anker['erinnerungswand'] = { x: x0 + SALON.x0, y: SALON.y0, b: SALON.spalten * SALON.zelle, h: SALON.zeilen * SALON.zelle };
      rahmenLagen(masse.rahmen, x0 + m.mitte, m.unten).forEach((a, i) => (anker[`rahmen-${i + 1}`] = a));
      return;
    case 'wandstueck':
      anker[`wandstueck-${m.id}`] = { x: x0 + m.x, y: m.y, h: m.h };
      return;
    case 'wandplatz':
      if (stufe < m.abStufe) return;
      anker[`wandplatz-${m.platz + 1}`] = { x: x0 + m.x, y: m.y, h: WANDPLATZ.hoehe };
      flaechen[`wandplatz-${m.platz + 1}`] = rechteck(
        x0 + m.x - WANDPLATZ.breite / 2, m.y - WANDPLATZ.hoehe, x0 + m.x + WANDPLATZ.breite / 2, m.y,
      );
      return;
    default: m satisfies never;
  }
}

/**
 * Die Variante zu einer Kontor-Stufe und den Abschnitten, die es gibt: Kacheln des Hintergrunds nebeneinander, Breite
 * als Summe, Anker und Flächen jedes Abschnitts um seinen linken Rand verschoben.
 */
export function zimmerVariante(stufe: number, abschnitte: readonly Abschnitt[]): Variante {
  const anker: Record<string, Anker> = {};
  const flaechen: Record<string, Polygon> = {};
  const kacheln: Kachel[] = [];
  let x = 0;
  for (const a of abschnitte) {
    for (const m of a.moebel) moebelEintragen(m, x, stufe, anker, flaechen);
    kacheln.push({ bild: abschnittBild(a, stufe), x, breite: a.breite });
    x += a.breite;
  }
  const platzhalter = kacheln.some((k) => !gibtBild(k.bild) || istPlatzhalter(k.bild));
  const zusatz = abschnitte.map((a) => a.id).join('+');
  const grund = ABSCHNITTE.filter((a) => a.bedingung.art === 'immer').map((a) => a.id).join('+');
  return {
    id: `trophaeenzimmer-${stufe}${zusatz === grund ? '' : `-${zusatz}`}`,
    hintergrund: { standard: kacheln },
    breite: x,
    blickStart: 900,
    weltmassstab: 1,
    licht: { art: 'warm', x: 0.5, y: 0 },
    platzhalter: platzhalter ? `Trophäenzimmer (Stufe ${stufe}): Skizze der Abschnitte` : undefined,
    anker,
    masken: [],
    belegt: {},
    flaechen,
  };
}

/** Je Ausbaustufe des Kontors die Variante des Grundzimmers (so viele wie `TROPHAEENZIMMER_STUFEN`; Editor und Tests). */
export const TROPHAEENZIMMER_VARIANTEN: readonly Variante[] = TROPHAEENZIMMER_STUFEN.map((_, i) => zimmerVariante(i + 1, ABSCHNITTE));
