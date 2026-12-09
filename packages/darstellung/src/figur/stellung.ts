/**
 * Stellung der Gliederfigur: Gelenkwinkel, Fußziele und Morphs als Zahlen – und ihre Umsetzung in Matrizen.
 *
 * Eine Stellung ist ein kleiner Satz Zahlen und lässt sich deshalb mischen: Übergänge zwischen Bewegungen entstehen
 * durch lineares Überblenden. Der Rumpf ist die Wurzel; Hals, Kopf und Schwanz hängen als Ketten daran
 * (Vorwärtskinematik), die Beine werden rückwärts gelöst (die Füße bleiben am Boden, Knie und Hüfte folgen).
 *
 * Der Unterkiefer dreht am Kiefergelenk des Kopfes (`kiefer`, 0 = geschlossen, höchstens der Winkel, für den das
 * Maulinnere gezeichnet ist). Beim Feuerspucken gehört eine Flamme zur Stellung (`feuer`, Stärke 0 … 1).
 *
 * Für den Bänderkampf trägt die Stellung die Stärke der feinen Zeichen (`fein`, 0 … 1), den Zustand der drei Bänder
 * (`band`) und die Wende (`wende`: 0 = Blick nach vorn, 1 = umgedreht wie eine gewendete Papierfigur). Das Zeichnen
 * liest sie aus der Lösung; Gelenkwinkel, die zu einem feinen Zeichen gehören, setzt `feinesZeichen` (kampf.ts).
 *
 * Morphs sind alles, was über das Drehen am Gelenk hinausgeht: Atmen (Rumpf dehnt sich quer), Flügel stauchen (Schlag
 * in die Tiefe), Blinzeln (zweites Kopfbild) und das leichte Wackeln von Hand bewegter Papierteile.
 *
 * „Stellung“ heißt hier, was der Spike „Pose“ nannte: `Pose` ist im Kern schon der Name der Haltung (stehend, liegend …).
 */
import type { Bein } from '../geometrie/typen.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import { type Gliederfigur, schlagAnteil } from './gliederung.ts';
import { gemischt } from './haut.ts';
import { BAND_ORTE, type BandOrt, KAMPF_FEINE_ZEICHEN, type KampfFeinZeichen } from './kampf-namen.ts';
import { type Mat, EINS, auf, dehne, dreheUm, mal, schiebe } from './matrix.ts';

const winkel = (a: Punkt, b: Punkt): number => Math.atan2(b[1] - a[1], b[0] - a[0]);

// ------------------------------------------------------------------ Stellung

export interface Stellung {
  /** Rumpf: Versatz in Welt-Einheiten und Drehung (rad) um die Rumpfmitte. */
  dx: number;
  dy: number;
  dreh: number;
  /** Atmen: relative Dehnung des Rumpfes quer zur Achse. */
  atem: number;
  /** Drehung je Leibteil vom Rumpf zum Kopf hin (rad). */
  vorn: number[];
  /** Drehung je Leibteil vom Rumpf zum Schwanzende hin (rad). */
  hinten: number[];
  kopf: number;
  /** Flügel: Drehung des Innenteils (rad), Schließen der Hand (rad, + = zum Rücken), Stauchung 0 … 1. */
  fluegelInnen: number;
  fluegelHand: number;
  stauch: number;
  /** Nur Flugfigur: Hebung der Flügel im Schlag (Grad, + = oben). Die Flügel kippen um die Längsachse des Rumpfes. */
  schlag: number;
  /** Je Bein: Versatz des Knöchelziels gegenüber dem Stand und Drehung des Fußes. */
  fuss: { dx: number; dy: number; dreh: number }[];
  /** Augen zu (ab 0,5 geschlossen). */
  augenZu: number;
  /** Drehung der Schwanzspitze (Quaste, Spaten …) um das Schwanzende (rad). */
  spitze: number;
  /** Öffnung des Kiefers (rad, 0 = Maul zu). */
  kiefer: number;
  /** Flamme aus dem Maul: Stärke 0 … 1 und Bildtakt des Flackerns (ganze Zahl; auch für Glut, Sand und Bänder). */
  feuer: number;
  flackern: number;
  /** Feine Zeichen des Kampfs: Stärke 0 … 1 je Zeichen (gezeichnet: Glut der Nüstern, Sand, gesträubter Kamm). */
  fein: Record<KampfFeinZeichen, number>;
  /**
   * Bänder: 0 = fest; größer 0 = seit so vielen Sekunden abgerissen (es fliegt und fällt, nach `BAND_FALL` ist es weg).
   * Gezeichnet werden sie nur, wenn das Zeichnen eine Bandfarbe bekommt (`ZeichenOptionen.baender`).
   */
  band: Record<BandOrt, number>;
  /** Wende 0 … 1: Die ganze Figur dreht sich um die Hochachse der Rumpfmitte (0,5 = auf der Kante, 1 = umgedreht). */
  wende: number;
}

/** Feine Zeichen alle aus. */
const keinFeines = (): Record<KampfFeinZeichen, number> => ({ krallen: 0, schuppen: 0, schweifspitze: 0, nuestern: 0 });
/** Alle Bänder fest. */
const festeBaender = (): Record<BandOrt, number> => ({ hals: 0, flanke: 0, schweif: 0 });

export function ruheStellung(f: Gliederfigur): Stellung {
  return {
    dx: 0, dy: 0, dreh: 0, atem: 0, vorn: new Array<number>(f.leib.length - 1 - f.wurzel).fill(0),
    hinten: new Array<number>(f.wurzel).fill(0), kopf: 0, fluegelInnen: 0, fluegelHand: 0, stauch: 0, schlag: f.schlagRuhe ?? 0,
    fuss: f.beine.map(() => ({ dx: 0, dy: 0, dreh: 0 })), augenZu: 0, spitze: 0, kiefer: 0, feuer: 0, flackern: 0,
    fein: keinFeines(), band: festeBaender(), wende: 0,
  };
}

export function mische(a: Stellung, b: Stellung, t: number): Stellung {
  const m = (x: number, y: number): number => x + (y - x) * t;
  return {
    dx: m(a.dx, b.dx), dy: m(a.dy, b.dy), dreh: m(a.dreh, b.dreh), atem: m(a.atem, b.atem),
    vorn: a.vorn.map((x, i) => m(x, b.vorn[i] ?? 0)), hinten: a.hinten.map((x, i) => m(x, b.hinten[i] ?? 0)), kopf: m(a.kopf, b.kopf),
    fluegelInnen: m(a.fluegelInnen, b.fluegelInnen), fluegelHand: m(a.fluegelHand, b.fluegelHand), stauch: m(a.stauch, b.stauch), schlag: m(a.schlag, b.schlag),
    fuss: a.fuss.map((x, i) => ({ dx: m(x.dx, b.fuss[i]?.dx ?? 0), dy: m(x.dy, b.fuss[i]?.dy ?? 0), dreh: m(x.dreh, b.fuss[i]?.dreh ?? 0) })),
    augenZu: m(a.augenZu, b.augenZu), spitze: m(a.spitze, b.spitze), kiefer: m(a.kiefer, b.kiefer), feuer: m(a.feuer, b.feuer),
    flackern: t < 0.5 ? a.flackern : b.flackern,
    fein: mischeJe(KAMPF_FEINE_ZEICHEN, a.fein, b.fein, m), band: mischeJe(BAND_ORTE, a.band, b.band, m), wende: m(a.wende, b.wende),
  };
}

function mischeJe<K extends string>(schluessel: readonly K[], a: Record<K, number>, b: Record<K, number>, m: (x: number, y: number) => number): Record<K, number> {
  const aus = {} as Record<K, number>;
  for (const k of schluessel) aus[k] = m(a[k], b[k]);
  return aus;
}

// ------------------------------------------------------------------ Lösen: Stellung → Matrizen

export interface Loesung {
  /** Je Teil: Lage des Teils in Welt-Koordinaten (Abbildung aus der Ruhelage). */
  lage: Mat[];
  /** Je Teil: Abbildung zum Zeichnen (Lage mit Morph). */
  zeichnen: Mat[];
  augenZu: boolean;
  /** Öffnung des Kiefers (rad), auf 0 … größten Winkel der Kopfform begrenzt; 0 ohne Kiefergelenk. */
  kiefer: number;
  /** Flamme: Stärke 0 … 1 und Bildtakt. */
  feuer: number;
  flackern: number;
  /** Feine Zeichen (0 … 1) und Bänder wie in der Stellung. */
  fein: Record<KampfFeinZeichen, number>;
  band: Record<BandOrt, number>;
}

/** Größter Öffnungswinkel des Kiefers einer Figur (rad); 0 ohne Kiefergelenk. */
export function kieferMaximum(f: Gliederfigur): number {
  return f.kiefer?.lage.max ?? 0;
}

/** Pseudozufall −1 … 1 aus zwei ganzen Zahlen. */
function rausch(i: number, k: number): number {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export interface LoeseOptionen {
  /** Stärke des Papierwackelns in rad (0 = aus) und der Bildtakt, in dem es wechselt. */
  wackeln?: number;
  takt?: number;
}

export function loese(f: Gliederfigur, p: Stellung, optionen: LoeseOptionen = {}): Loesung {
  const lage: Mat[] = f.teile.map(() => EINS), zeichnen: Mat[] = f.teile.map(() => EINS);
  const zittern = (i: number): number => (optionen.wackeln ? optionen.wackeln * rausch(i + 1, optionen.takt ?? 0) : 0);
  const K = f.geo.koerper;
  const wurzelTeil = f.leib[f.wurzel]!;
  const mitte = f.teile[wurzelTeil]!.gelenk;
  const rumpfWinkel = winkel(K.mitte[f.geo.index.huefte]!, K.mitte[f.geo.index.schulter]!);

  const W = mal(schiebe(p.dx, p.dy), dreheUm(mitte, p.dreh));
  lage[wurzelTeil] = W;
  zeichnen[wurzelTeil] = mal(W, dehne(mitte, rumpfWinkel, 1 - p.atem * 0.2, 1 + p.atem));

  // Leibkette zum Kopf hin, dann der Kopf
  let F = W;
  for (let k = f.wurzel + 1; k < f.leib.length; k++) {
    const ti = f.leib[k]!;
    F = mal(F, dreheUm(f.teile[ti]!.gelenk, (p.vorn[k - f.wurzel - 1] ?? 0) + zittern(ti)));
    lage[ti] = zeichnen[ti] = F;
  }
  lage[f.kopf] = zeichnen[f.kopf] = mal(F, dreheUm(f.teile[f.kopf]!.gelenk, p.kopf + zittern(f.kopf)));
  lage[f.halsende] = zeichnen[f.halsende] = lage[f.kopf]!;
  // Unterkiefer am Kiefergelenk des Kopfes: öffnet nach unten (im Uhrzeigersinn bei Blick nach rechts)
  const kiefer = Math.max(0, Math.min(kieferMaximum(f), Number.isFinite(p.kiefer) ? p.kiefer : 0));
  if (f.kiefer) lage[f.kiefer.teil] = zeichnen[f.kiefer.teil] = mal(lage[f.kopf]!, dreheUm(f.kiefer.lage.drehpunkt, -kiefer));
  // Leibkette zum Schwanzende hin
  F = W;
  for (let k = f.wurzel - 1; k >= 0; k--) {
    const ti = f.leib[k]!;
    F = mal(F, dreheUm(f.teile[ti]!.gelenk, (p.hinten[f.wurzel - 1 - k] ?? 0) + zittern(ti)));
    lage[ti] = zeichnen[ti] = F;
  }
  // Schwanzspitze am Schwanzende; aufgeklebte Teile (Rückenkamm) folgen der Haut an ihrem Fuß
  if (f.spitze >= 0 && f.geo.spitze) lage[f.spitze] = zeichnen[f.spitze] = mal(F, dreheUm(f.geo.spitze.p, p.spitze + zittern(f.spitze)));
  const straeuben = Math.max(0, Math.min(1, p.fein.schuppen));
  for (const x of f.anhang) {
    const fuss = gemischt(lage, x.gewicht);
    lage[x.teil] = straeuben > 0 ? mal(fuss, kammGestraeubt(f, x, straeuben, p.flackern)) : fuss;
    zeichnen[x.teil] = straeuben > 0 ? lage[x.teil]! : gemischt(zeichnen, x.gewicht);
  }

  // Flügel: Innenteil am Rumpf, Hand am Innenteil; der ferne Flügel läuft leicht nach
  for (const r of f.fluegel) {
    const fl = r.fluegel;
    const nach = fl.fern ? 0.82 : 1;
    let Fi = lage[f.leib[r.eltern]!]!;
    if (f.schlagRuhe !== null) {
      // Flügelschlag: Der Flügel kippt um die Längsachse; in der Seitenansicht staucht sich seine Spannweite und
      // schlägt unter den Rumpf durch (das Papierteil wird gespiegelt).
      const ruhe = schlagAnteil(f.schlagRuhe, fl.fern);
      if (Math.abs(ruhe) > 1e-3) Fi = mal(Fi, dehne(fl.R, 0, 1, schlagAnteil(p.schlag, fl.fern) / ruhe));
    }
    Fi = mal(Fi, dreheUm(fl.R, p.fluegelInnen * nach + zittern(r.innen)));
    if (p.stauch > 1e-4) Fi = mal(Fi, dehne(fl.R, winkel(fl.R, fl.W), 1, 1 - p.stauch));
    lage[r.innen] = zeichnen[r.innen] = Fi;
    if (r.hand >= 0) lage[r.hand] = zeichnen[r.hand] = mal(Fi, dreheUm(fl.W, p.fluegelHand * r.schliessen * nach + zittern(r.hand)));
  }

  // Beine: rückwärts gelöst – Hüfte bzw. Schulter folgt dem Rumpf, der Knöchel bleibt am Ziel
  f.beine.forEach((r, i) => {
    const b = r.bein, ziel = p.fuss[i] ?? { dx: 0, dy: 0, dreh: 0 };
    // Becken bzw. Schulterblatt sitzt fest am Rumpf
    if (r.guertel >= 0) {
      lage[r.guertel] = lage[f.leib[r.eltern]!]!;
      zeichnen[r.guertel] = zeichnen[f.leib[r.eltern]!]!;
    }
    const A = auf(lage[f.leib[r.eltern]!]!, b.anker);
    const l1 = Math.hypot(b.knie[0] - b.anker[0], b.knie[1] - b.anker[1]), l2 = Math.hypot(b.knoechel[0] - b.knie[0], b.knoechel[1] - b.knie[1]);
    let T: Punkt;
    if (f.geo.boden.amBoden) {
      T = [b.knoechel[0] + ziel.dx, Math.max(b.knoechel[1] + ziel.dy, knoechelBoden(b, f.geo.statur) - 0.001)];
    } else {
      // schwebende Drachen: die Beine baumeln mit dem Rumpf mit; legt sich der Drache hin, bleiben die Füße auf dem Boden
      T = auf(lage[f.leib[r.eltern]!]!, [b.knoechel[0] + ziel.dx, b.knoechel[1] + ziel.dy]);
      T = [T[0], Math.max(T[1], b.knoechel[1] - Math.min(b.zehe[1], b.fuss[1]) + b.zehR)];
    }
    const dMin = Math.abs(l1 - l2) + 0.02 * (l1 + l2), dMax = (l1 + l2) * 0.999;
    let d = Math.hypot(T[0] - A[0], T[1] - A[1]);
    if (d < dMin) {
      // zu nah (hingelegt): das Fußziel weicht waagrecht aus, das Bein klappt zusammen
      const hy = T[1] - A[1];
      const hx = Math.sqrt(Math.max(0, dMin * dMin - hy * hy));
      T = [A[0] + (b.vorne ? 1 : -1) * hx, T[1]];
      d = Math.max(dMin, Math.hypot(T[0] - A[0], T[1] - A[1]));
    } else if (d > dMax) {
      T = [A[0] + ((T[0] - A[0]) / d) * dMax, A[1] + ((T[1] - A[1]) / d) * dMax];
      d = dMax;
    }
    const ex = (T[0] - A[0]) / d, ey = (T[1] - A[1]) / d;
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    // Knie auf derselben Seite wie in der Ruhelage
    const seite = Math.sign((b.knoechel[0] - b.anker[0]) * (b.knie[1] - b.anker[1]) - (b.knoechel[1] - b.anker[1]) * (b.knie[0] - b.anker[0])) || 1;
    const knie: Punkt = [A[0] + ex * a - ey * h * seite, A[1] + ey * a + ex * h * seite];
    const von = (ruhe: Punkt, neu: Punkt, w: number): Mat => mal(schiebe(neu[0] - ruhe[0], neu[1] - ruhe[1]), dreheUm(ruhe, w));
    lage[r.oben] = zeichnen[r.oben] = von(b.anker, A, winkel(A, knie) - winkel(b.anker, b.knie));
    lage[r.unten] = zeichnen[r.unten] = von(b.knie, knie, winkel(knie, T) - winkel(b.knie, b.knoechel));
    lage[r.fuss] = zeichnen[r.fuss] = von(b.knoechel, T, ziel.dreh);
  });

  wenden(lage, zeichnen, auf(W, mitte)[0], p.wende);
  return {
    lage, zeichnen, augenZu: p.augenZu >= 0.5, kiefer, feuer: Math.max(0, Math.min(1, p.feuer)), flackern: p.flackern, fein: p.fein, band: p.band,
  };
}

/**
 * Tiefste Lage des Fußgelenks über dem Boden (Welt-y): Liegt der Drache, senkt sich das Gelenk bis knapp über den Boden
 * (die Beindicke trägt es), höchstens bis zur Stehhöhe hinauf.
 */
export const knoechelBoden = (b: Bein, statur: number): number => Math.min(b.knoechel[1], b.dicke * 0.6 + statur);

/**
 * Wende: die ganze Figur dreht sich um die Hochachse durch x = `cx` (in der Seitenansicht: Stauchen bzw. Spiegeln in x).
 * Gemeinsame Matrizen (aufgeklebte Teile, Lage = Zeichnen) bleiben gemeinsam.
 */
function wenden(lage: Mat[], zeichnen: Mat[], cx: number, wende: number): void {
  const c = Number.isFinite(wende) ? Math.cos(Math.PI * Math.max(0, Math.min(1, wende))) : 1;
  if (c >= 1 - 1e-9) return;
  const S: Mat = [c, 0, 0, 1, cx * (1 - c), 0];
  const gewendet = new Map<Mat, Mat>();
  const wende1 = (m: Mat): Mat => {
    let n = gewendet.get(m);
    if (!n) gewendet.set(m, (n = mal(S, m)));
    return n;
  };
  for (let i = 0; i < lage.length; i++) {
    lage[i] = wende1(lage[i]!);
    zeichnen[i] = wende1(zeichnen[i]!);
  }
}

/**
 * Gesträubter Kamm (feines Zeichen „Schuppen“): Das aufgeklebte Teil hebt sich ein Stück von seinem Leibteil ab und
 * zittert im Bildtakt um wenige Grad, Nachbarn gegenläufig. Abbildung im Ruheraster des Leibteils.
 */
function kammGestraeubt(f: Gliederfigur, x: Gliederfigur['anhang'][number], s: number, takt: number): Mat {
  const h = s * x.hub;
  const zittern = (x.teil % 2 === 0 ? 1 : -1) * (takt % 2 === 0 ? 1 : -0.4) * s * 0.05;
  return mal(schiebe(x.oben[0] * h, x.oben[1] * h), dreheUm(f.teile[x.teil]!.gelenk, zittern));
}
