/**
 * Haltungsprofile je Bauplan (raumansichten.md, „Haltungsprofile je Bauplan“).
 *
 * Ein gemeinsames Skelett mit Genwerten reicht nicht: Im Vergleich mit den Konzeptbildern wirkten die langen Drachen
 * flach. Jeder Bauplan hat deshalb ein eigenes Profil – Grundstand, Gelenkkette der Beine, typische Kurven von Leib,
 * Hals und Schwanz und ihre Grenzen – für jede Pose. `bauen()` liest nur noch diese Tabellen; die Gene (Neigung,
 * S-Krümmung, Schwanzsenkung, Rollung …) modulieren die Profile, ersetzen sie aber nicht.
 *
 * - **Vierbeiner** (Glut-, Funkendrache): wie bisher, etwas höher gestellt, Schwanz in sanfter S-Form, Spitze nach Gen
 *   eingerollt.
 * - **Wyvern**: steht aufrecht auf zwei langen Vogelbeinen (Oberschenkel, Unterschenkel, Lauf), der Rumpf ist um die
 *   Hüfte geneigt, der Hals S-förmig erhoben, der Schwanz als Gegengewicht leicht angehoben mit eingerollter Spitze.
 *   Liegend und fressend stützt er sich auf den Flügelbug, schlafend liegt er eingerollt.
 * - **Lindwurm**: Vorderkörper auf den Vorderbeinen erhoben, der übrige Leib in zwei Bögen am Boden, schlafend eingerollt.
 * - **Himmelsdrache**: Leib in allen Posen in zwei bis drei Bögen gewellt; die Beine hängen bzw. setzen leicht auf.
 *   Liegend und schlafend bildet der Leib Bögen am Boden, schlafend mit umgelegtem Schwanz.
 *
 * Winkel in Grad. Leibwinkel zählen vom Rücken zum Schwanz hin: + = nach unten (Brust höher als Hüfte).
 */
import type { Bauplan, Pose } from '@drachen/kern';
import type { BeinArt, FluegelArt } from './haltung.ts';

/**
 * Wie der Leib (Rumpf und Schwanz) gelegt wird:
 * - 'winkel': Winkelkette von der Schulter nach hinten (Gen-Neigung, Wölbung, Welle, Schwanzform),
 * - 'boden': Höhenprofil über dem Boden – Abstieg vom Träger, dann Bögen (Scheitel frei, Täler aufliegend).
 */
export type Leibfuehrung = 'winkel' | 'boden';

/** 'stand': Beine tragen; 'boden': Bauch liegt auf; 'schwebe': ohne Bodenkontakt; 'tuer': nur Hals und Kopf über der Boxtür. */
export type Lage = 'stand' | 'boden' | 'schwebe' | 'tuer';

/**
 * 'frei': Halswinkel aus Gen und Profil; 'futter': Kopf zum Boden; 'ruhe': Kopf ruht tief (Schlaf).
 */
export type HalsZiel = 'frei' | 'futter' | 'ruhe';

/**
 * Schwanzform:
 * - 'gen': S-Form aus den Genen (Senkung, Frequenz, Phase),
 * - 'gegengewicht': gestreckt nach hinten, leicht angehoben (Wyvern),
 * - 'boden': liegt auf, das Ende hebt sich im Bogen,
 * - 'umlegen': um den Körper gelegt, Spitze vorn, liegt flach am Boden (schlafend; `rollung` wirkt hier nicht),
 * - 'umlegenFern': ebenso, aber auf der fernen Seite hinter dem Körper am Boden; die Spitze biegt vor der Schnauze zum
 *   Betrachter ab (Lindwurm: der lange Schwanz verdeckte auf der nahen Seite Hals und Kopf),
 * - 'flug' bzw. 'gang': schwingt im Flügelschlag bzw. im Schritt mit.
 */
export type SchwanzForm = 'gen' | 'gegengewicht' | 'boden' | 'umlegen' | 'umlegenFern' | 'flug' | 'gang';

export interface Posenprofil {
  lage: Lage;
  leib: Leibfuehrung;
  beine: BeinArt;
  fluegel: FluegelArt;
  /** Faktor auf die Gen-Neigung, Aufrichtung um den Träger (+ = Brust hoch) und Zuschlag zur Wölbung. */
  rumpf: { neigung: number; aufrichtung: number; woelbung: number };
  /** Höhe des Trägers relativ zur Standhöhe (nur 'stand'). */
  hoehe: number;
  /**
   * Körperwelle. 'winkel': Amplitude = max(Gen-Welle · faktor, mindest) in Grad, Bogenlänge aus dem Gen (Rumpflänge /
   * Frequenz). 'boden': `mindest` = Scheitelhöhe in Rumpfdicken, `boegen` Bögen hinter dem Abstieg.
   * `wandert`: die Welle läuft im Bewegungszyklus nach hinten.
   */
  welle: { faktor: number; mindest: number; boegen: number; wandert: boolean } | null;
  /**
   * Hals: Ziel; Halswinkel = Gen-Winkel · gen + winkel; Faktor auf die S-Krümmung; Längenfaktor (der ruhende Kopf liegt
   * näher am Körper). Bei 'futter' und 'ruhe' ist `winkel` die Biegung entlang des Halses und `s` der Anteil der S-Form.
   */
  hals: { ziel: HalsZiel; gen: number; winkel: number; s: number; laenge: number };
  /**
   * Schwanz: Form, Anhebung am Ansatz (+ = hoch), Faktor auf die Gen-Senkung, Faktor auf die Rollung (beim umgelegten
   * Schwanz: ob sich eine zu lange Spitze vor der Brust hochrollt).
   */
  schwanz: { form: SchwanzForm; hebung: number; senkung: number; rollung: number };
  /**
   * Kopf: Drehung (Grad), `gemalt`: Drehung ist das Ziel für den gemalten Kopf (der Gen-Kopfwinkel wird ausgeglichen);
   * Ansatz des gemalten Kopfes; Augen.
   */
  kopf: { drehung: number; gemalt: boolean; ansatz: 'unten' | 'hinten'; augenZu: boolean };
}

/** Gelenkkette eines Beins: Segmentlängen (Oberschenkel, Unterschenkel, Lauf) als Anteile der Bezugslänge. */
export interface Gelenkkette {
  segmente: readonly [number, number, number];
  /** Richtung des Laufs vom Zeh zum Knöchel im Stand (Grad; 90 = senkrecht, > 90 = nach hinten geneigt). */
  laufWinkel: number;
}

export interface Haltungsprofil {
  bauplan: Bauplan;
  name: string;
  /** Welche Beinpaare tragen und wie sie gebaut sind ('saeuger': kurzer Lauf; 'vogel': digitigrad, drei lange Glieder). */
  beine: { paare: 'vier' | 'hinten' | 'vorne'; art: 'saeuger' | 'vogel'; vorne: Gelenkkette; hinten: Gelenkkette };
  /**
   * Grundstand: Träger (Punkt, dessen Höhe die Beine bestimmen; der Rumpf neigt sich um ihn), Standhöhe =
   * beinHoehe · bein + rumpfDicke · rumpf. Beim Himmelsdrachen ist das die Schwebehöhe; seine Beine sind nur
   * `beinLaenge` · beinHoehe lang.
   */
  stand: { traeger: 'schulter' | 'huefte'; bein: number; rumpf: number; beinLaenge: number };
  /** Rollung der Schwanzspitze: Rollwinkel bei schwanzRollung = 1, Anteil des Schwanzes, der sich rollt. */
  rollung: { grad: number; anteil: number };
  /**
   * Verjüngung des Schwanzes (Exponent): ≈ 1 = gleichmäßig von der Schwanzwurzel zur Spitze; > 1 = der Schwanz bleibt
   * länger kräftig und läuft erst zum Ende hin aus (Himmelsdrache: sonst wird das letzte Drittel zum dünnen Draht).
   */
  verjuengung: number;
  /**
   * Aufbiegen des Halses im Liegen und Schlafen (L3, Variante D): Die Halsglieder beugen sich am Grund stark und vorn
   * wieder auf, Anteil 1 − aufbiegen · k/(n−1) für das k-te von n Gliedern. 0 = gleichmäßig; Werte unter 2. Der Kopf
   * dreht dadurch weniger gegen das letzte Halsglied.
   */
  liegeHals: number;
  posen: Readonly<Record<Pose, Posenprofil>>;
}

// ---------------------------------------------------------------- Bausteine

const KOPF_WACH: Posenprofil['kopf'] = { drehung: 0, gemalt: false, ansatz: 'unten', augenZu: false };
// Liegend kommt der Hals flacher von hinten unten, als der gemalte Halsstumpf zeigt: Kopf ohne Halsansatz. Der
// Lindwurm trägt den Hals liegend steil aufgerichtet; dort passt der gemalte Stumpf (Ansatz von hinten stünde quer).
const KOPF_LIEGEN: Posenprofil['kopf'] = { drehung: -3, gemalt: false, ansatz: 'hinten', augenZu: false };
const KOPF_LIEGEN_AUFRECHT: Posenprofil['kopf'] = { ...KOPF_LIEGEN, ansatz: 'unten' };
const KOPF_GESTRECKT = (drehung: number): Posenprofil['kopf'] => ({ drehung, gemalt: true, ansatz: 'hinten', augenZu: false });
const KOPF_SCHLAF: Posenprofil['kopf'] = { drehung: -9, gemalt: true, ansatz: 'hinten', augenZu: true };
const KOPF_FRESSEN: Posenprofil['kopf'] = { drehung: -72, gemalt: true, ansatz: 'unten', augenZu: false };

/** Pose mit Standardwerten: Stand auf den Beinen, Winkelkette, Gen-Hals und Gen-Schwanz ohne Zuschläge. */
function pose(p: Partial<Omit<Posenprofil, 'hals' | 'schwanz' | 'rumpf'>> & {
  hals?: Partial<Posenprofil['hals']>; schwanz?: Partial<Posenprofil['schwanz']>; rumpf?: Partial<Posenprofil['rumpf']>;
}): Posenprofil {
  return {
    lage: 'stand', leib: 'winkel', beine: 'stehen', fluegel: 'angelegt', hoehe: 1, welle: null, kopf: KOPF_WACH,
    ...p,
    rumpf: { neigung: 1, aufrichtung: 0, woelbung: 0, ...p.rumpf },
    hals: { ziel: 'frei', gen: 1, winkel: 0, s: 1, laenge: 1, ...p.hals },
    schwanz: { form: 'gen', hebung: 0, senkung: 1, rollung: 1, ...p.schwanz },
  };
}

/** Gen-Welle (Hybride mit Schlangenleib); bei reinen Vierbeinern und Wyvern 0. */
const GEN_WELLE = { faktor: 1, mindest: 0, boegen: 0, wandert: false };

/** Kopf zum Futter: Halswinkel per Suche, Biegung −40° entlang des Halses. */
const FUTTER: Partial<Posenprofil['hals']> = { ziel: 'futter', winkel: -40, s: 0.15 };
/** Kopf ruht (Schlaf): Halswinkel per Suche, leichte Biegung, Hals verkürzt (eingerollt). */
const RUHE: Partial<Posenprofil['hals']> = { ziel: 'ruhe', winkel: 18, s: 0.1, laenge: 0.72 };

const SAEUGER: Haltungsprofil['beine'] = {
  paare: 'vier', art: 'saeuger',
  vorne: { segmente: [0.5, 0.46, 0.24], laufWinkel: 78 },
  hinten: { segmente: [0.5, 0.46, 0.3], laufWinkel: 112 },
};

/**
 * Boxtür: nur Hals und Kopf. Der Hals steigt steil hinter der Türkante auf und schwingt nach vorn; die Variante
 * (wach, dösen, fressen) legt `bauen` fest. `winkel` ist hier der Winkel des oberen Halsendes, `s` die S-Krümmung.
 */
const TUER = (hals: Partial<Posenprofil['hals']> = {}): Posenprofil =>
  pose({ lage: 'tuer', beine: 'stehen', fluegel: 'angelegt', hals: { winkel: 34, s: 1, ...hals }, schwanz: { rollung: 0 } });

// ---------------------------------------------------------------- Profile

const VIERBEINER: Haltungsprofil = {
  bauplan: 'vierbeiner',
  name: 'Vierbeiner',
  beine: SAEUGER,
  stand: { traeger: 'schulter', bein: 1.18, rumpf: 0.35, beinLaenge: 1 },
  rollung: { grad: 250, anteil: 0.3 },
  verjuengung: 0.95,
  liegeHals: 1.6,
  posen: {
    stehend: pose({ fluegel: 'zeigen', rumpf: { aufrichtung: 3 }, welle: GEN_WELLE, hals: { winkel: 20, s: 1.2 } }),
    liegend: pose({
      lage: 'boden', beine: 'liegen', rumpf: { neigung: 0.25, aufrichtung: 2 }, welle: { ...GEN_WELLE, faktor: 0.8 },
      hals: { winkel: -8 }, schwanz: { form: 'boden' }, kopf: KOPF_LIEGEN,
    }),
    schlafend: pose({
      lage: 'boden', beine: 'liegen', rumpf: { neigung: 0.25, aufrichtung: 2, woelbung: 6 }, welle: { ...GEN_WELLE, faktor: 0.8 },
      hals: RUHE, schwanz: { form: 'umlegen', rollung: 0 }, kopf: KOPF_SCHLAF,
    }),
    fressend: pose({ rumpf: { aufrichtung: -4 }, hoehe: 0.96, welle: GEN_WELLE, hals: FUTTER, schwanz: { rollung: 0.8 }, kopf: KOPF_FRESSEN }),
    fliegend: pose({
      lage: 'schwebe', beine: 'anziehen', fluegel: 'schlag', rumpf: { neigung: 0.2, woelbung: -4 },
      hals: { gen: 0.3, s: 0.35 }, schwanz: { form: 'flug', rollung: 0.4 }, kopf: KOPF_GESTRECKT(-4),
    }),
    laufend: pose({
      beine: 'laufen', rumpf: { neigung: 0.6 }, hoehe: 0.94, welle: GEN_WELLE,
      hals: { gen: 0.6, s: 0.6 }, schwanz: { form: 'gang', rollung: 0.7 }, kopf: KOPF_GESTRECKT(-7),
    }),
    boxtuer: TUER(),
  },
};

const WYVERN: Haltungsprofil = {
  bauplan: 'wyvern',
  name: 'Wyvern',
  // Vogelbein: Oberschenkel nach vorn, Unterschenkel zurück zur Ferse, langer Lauf steil zum Zeh
  beine: {
    paare: 'hinten', art: 'vogel',
    vorne: { segmente: [0.5, 0.46, 0.24], laufWinkel: 78 },
    hinten: { segmente: [0.5, 0.58, 0.34], laufWinkel: 122 },
  },
  stand: { traeger: 'huefte', bein: 1.62, rumpf: 0, beinLaenge: 1 },
  rollung: { grad: 280, anteil: 0.3 },
  verjuengung: 0.95,
  liegeHals: 1.0,
  posen: {
    stehend: pose({
      fluegel: 'zeigen', rumpf: { aufrichtung: 2 }, hals: { winkel: 22, s: 1.9 },
      schwanz: { form: 'gegengewicht', hebung: 14, senkung: 0.5 },
    }),
    liegend: pose({
      lage: 'boden', beine: 'liegen', fluegel: 'stuetzen', rumpf: { neigung: 0.2, aufrichtung: 6 },
      hals: { winkel: -2, s: 1.4 }, schwanz: { form: 'boden' }, kopf: KOPF_LIEGEN,
    }),
    schlafend: pose({
      lage: 'boden', beine: 'liegen', rumpf: { neigung: 0.2, aufrichtung: 2, woelbung: 8 },
      hals: RUHE, schwanz: { form: 'umlegen', rollung: 0 }, kopf: KOPF_SCHLAF,
    }),
    fressend: pose({
      fluegel: 'stuetzen', rumpf: { neigung: 0, aufrichtung: -16 }, hoehe: 0.8,
      hals: FUTTER, schwanz: { form: 'gegengewicht', hebung: 22, senkung: 0.5, rollung: 0.8 }, kopf: KOPF_FRESSEN,
    }),
    fliegend: pose({
      lage: 'schwebe', beine: 'anziehen', fluegel: 'schlag', rumpf: { neigung: 0.2, woelbung: -3 },
      hals: { gen: 0.3, s: 0.5 }, schwanz: { form: 'flug', rollung: 0.3 }, kopf: KOPF_GESTRECKT(-4),
    }),
    laufend: pose({
      beine: 'laufen', rumpf: { neigung: 0.5 }, hoehe: 0.94,
      hals: { winkel: 8, s: 1.3 }, schwanz: { form: 'gegengewicht', hebung: 8, senkung: 0.4, rollung: 0.8 },
    }),
    boxtuer: TUER({ s: 1.4 }),
  },
};

const WURM: Haltungsprofil = {
  bauplan: 'wurm',
  name: 'Lindwurm',
  beine: { ...SAEUGER, paare: 'vorne' },
  stand: { traeger: 'schulter', bein: 1.3, rumpf: 0.8, beinLaenge: 1 },
  rollung: { grad: 300, anteil: 0.3 },
  verjuengung: 0.95,
  liegeHals: 1.6,
  posen: {
    stehend: pose({
      leib: 'boden', welle: { faktor: 1, mindest: 1.15, boegen: 2, wandert: false },
      hals: { winkel: 26, s: 1.3 }, schwanz: { form: 'boden' },
    }),
    liegend: pose({
      lage: 'boden', leib: 'boden', beine: 'liegen', welle: { faktor: 1, mindest: 1.1, boegen: 2, wandert: false },
      hals: { winkel: 4 }, schwanz: { form: 'boden' }, kopf: KOPF_LIEGEN_AUFRECHT,
    }),
    schlafend: pose({
      // Hufeisen: flacher Leibbogen, Kopf flach vor der Brust, der Schwanz liegt auf der fernen Seite herum bis vor die Schnauze
      lage: 'boden', leib: 'boden', beine: 'liegen', welle: { faktor: 1, mindest: 0.8, boegen: 1, wandert: false },
      hals: { ...RUHE, laenge: 0.9, winkel: 8 }, schwanz: { form: 'umlegenFern', rollung: 0 }, kopf: KOPF_SCHLAF,
    }),
    fressend: pose({
      leib: 'boden', hoehe: 0.92, welle: { faktor: 1, mindest: 1.15, boegen: 2, wandert: false },
      hals: FUTTER, schwanz: { form: 'boden', rollung: 0.8 }, kopf: KOPF_FRESSEN,
    }),
    // ohne Flügel: schlängelt mit wandernden Bögen über den Boden
    fliegend: pose({
      leib: 'boden', beine: 'laufen', hoehe: 0.86, welle: { faktor: 1, mindest: 1.3, boegen: 2, wandert: true },
      hals: { gen: 0.6, s: 0.6 }, schwanz: { form: 'boden', rollung: 0.6 }, kopf: KOPF_GESTRECKT(-7),
    }),
    laufend: pose({
      leib: 'boden', beine: 'laufen', hoehe: 0.9, welle: { faktor: 1, mindest: 1.3, boegen: 2, wandert: true },
      hals: { gen: 0.6, winkel: -4, s: 0.8 }, schwanz: { form: 'boden', rollung: 0.7 }, kopf: KOPF_GESTRECKT(-7),
    }),
    boxtuer: TUER({ s: 1.1 }),
  },
};

const HIMMEL: Haltungsprofil = {
  bauplan: 'himmel',
  name: 'Himmelsdrache',
  beine: SAEUGER,
  stand: { traeger: 'schulter', bein: 1, rumpf: 0.35, beinLaenge: 0.42 },
  rollung: { grad: 260, anteil: 0.3 },
  verjuengung: 1.7,
  liegeHals: 1.0,
  posen: {
    stehend: pose({
      lage: 'schwebe', beine: 'baumeln', welle: { faktor: 1.45, mindest: 40, boegen: 0, wandert: false },
      hals: { winkel: 8, s: 1.3 }, schwanz: { senkung: 0.8 },
    }),
    liegend: pose({
      lage: 'boden', leib: 'boden', beine: 'liegen', welle: { faktor: 1, mindest: 1.5, boegen: 3, wandert: false },
      hals: { winkel: 6, s: 1.2 }, schwanz: { form: 'boden' }, kopf: KOPF_LIEGEN,
    }),
    schlafend: pose({
      lage: 'boden', leib: 'boden', beine: 'liegen', welle: { faktor: 1, mindest: 2.2, boegen: 2, wandert: false },
      hals: { ...RUHE, laenge: 0.8 }, schwanz: { form: 'umlegen', rollung: 0 }, kopf: KOPF_SCHLAF,
    }),
    // die Beine setzen leicht auf, der Leib bleibt in Bögen
    fressend: pose({
      hoehe: 0.5, welle: { faktor: 1.25, mindest: 34, boegen: 0, wandert: false },
      hals: FUTTER, schwanz: { senkung: 0.8, rollung: 0.8 }, kopf: KOPF_FRESSEN,
    }),
    fliegend: pose({
      lage: 'schwebe', beine: 'anziehen', fluegel: 'schlag', rumpf: { neigung: 0.2 }, welle: { faktor: 1.2, mindest: 24, boegen: 0, wandert: true },
      hals: { gen: 0.3, s: 0.35 }, schwanz: { form: 'flug', rollung: 0.25 }, kopf: KOPF_GESTRECKT(-4),
    }),
    laufend: pose({
      lage: 'schwebe', beine: 'laufen', rumpf: { neigung: 0.6 }, welle: { faktor: 1.2, mindest: 24, boegen: 0, wandert: true },
      hals: { gen: 0.6, s: 0.6 }, schwanz: { form: 'gang', rollung: 0.7 }, kopf: KOPF_GESTRECKT(-7),
    }),
    boxtuer: TUER({ s: 1.3 }),
  },
};

/** Haltungsprofile aller Baupläne. */
export const HALTUNGSPROFILE: Readonly<Record<Bauplan, Haltungsprofil>> = {
  vierbeiner: VIERBEINER,
  wyvern: WYVERN,
  wurm: WURM,
  himmel: HIMMEL,
};

/** Profil eines Bauplans (unbekannte Baupläne: Vierbeiner). */
export function haltungsprofil(bauplan: Bauplan): Haltungsprofil {
  return HALTUNGSPROFILE[bauplan] ?? VIERBEINER;
}

// ---------------------------------------------------------------- Kurven

const klemme01 = (x: number): number => Math.max(0, Math.min(1, x));
const glatt = (x: number): number => {
  const t = klemme01(x);
  return t * t * (3 - 2 * t);
};

/** Stützwerte der Nackenform (S-Kurve): am Ansatz flach, in der Mitte steil, zum Kopf hin wieder flacher. */
const NACKEN: readonly (readonly [t: number, f: number])[] = [[0, -1.05], [0.25, -0.8], [0.5, 0.25], [0.75, 0.55], [1, -0.45]];

/**
 * Nackenform an der Stelle t ∈ [0, 1] (Ansatz → Kopf), stückweise glatt interpoliert. Multipliziert mit der S-Krümmung
 * ergibt sie den Winkelzuschlag je Halssegment.
 */
export function nackenForm(t: number): number {
  const x = klemme01(t);
  let i = 0;
  while (i < NACKEN.length - 2 && NACKEN[i + 1]![0] < x) i++;
  const [t0, f0] = NACKEN[i]!, [t1, f1] = NACKEN[i + 1]!;
  return f0 + (f1 - f0) * glatt((x - t0) / (t1 - t0));
}

/**
 * Eingerollte Schwanzspitze: zusätzlicher Winkel (Grad) an der Stelle t ∈ [0, 1] des Schwanzes. Die Rollung beginnt bei
 * 1 − anteil und nimmt zur Spitze hin immer stärker zu (Spirale). Positive Winkel rollen bauchwärts ein (der Rücken
 * bleibt außen, die Stacheln stehen nach außen).
 */
export function rollWinkel(t: number, grad: number, anteil: number): number {
  if (grad <= 0 || anteil <= 0) return 0;
  const u = klemme01((t - (1 - anteil)) / anteil);
  return grad * Math.pow(u, 1.7);
}

/** Bogen am Boden (Scheitelhöhe 1 in der Mitte, 0 an den Enden), weich auslaufend. */
export function bogen(u: number): number {
  if (u <= 0 || u >= 1) return 0;
  return Math.pow(Math.sin(Math.PI * u), 1.4);
}
