/**
 * Einzelteile des Zeichenplans: Farben/Rampen, Beine, Flügel, Hörner, Bodenschatten, Rückenkamm, Schwanzspitze,
 * Barthaare und Porträt-Grenzen. Reine Hilfsfunktionen für `planAus()` (`plan.ts`).
 */
import type { Aussehen, Hsl } from '@drachen/kern';
import { flach, rampe, type Rampe } from '../farbe.ts';
import { bogenlaengen, type Kontrollpunkt, roehre } from '../geometrie/kurven.ts';
import type { Bein, Fluegel, Geometrie, Horn, Rechteck } from '../geometrie/typen.ts';
import { type Punkt, drehe, laenge, lerp, mal, minus, normiert, plus, senkrecht, skalar, winkelVon } from '../geometrie/vektor.ts';
import { type KopfMeta, TEILE, type TeilName, type UV } from '../teile/manifest.ts';
import type { Material, schuppenFuer } from './material.ts';
import { faecher, feld, gitter, linie, type Netz, netzGrenzen, seil } from './netz.ts';

const klemme = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : lo));
const glatt01 = (x: number): number => {
  const t = klemme(x, 0, 1);
  return t * t * (3 - 2 * t);
};
/** Helligkeit einer Farbe ändern, Rest übernehmen. */
const hell = (c: Hsl, l: number): Hsl => ({ h: c.h, s: c.s, l: klemme(l, 0, 1) });

/** Sprite je Schwanzspitze, dazu die Länge der eigentlichen Spitze relativ zu `spitzenGroesse`. */
const SPITZEN_TEIL = {
  spaten: { teil: 'spaten', laenge: 1.0 },
  stachel: { teil: 'giftstachel', laenge: 1.05 },
  keule: { teil: 'keule', laenge: 1.9 },
  quaste: { teil: 'quaste', laenge: 1.35 },
} as const;

// ---------------------------------------------------------------- Sprites

/** Achsen eines Sprites: ex = Bild-x, ey = Bild-oben (gespiegelt = andere Händigkeit). */
function achsen(ey: Punkt, gespiegelt = false): { ex: Punkt; ey: Punkt } {
  const e = normiert(ey);
  return { ex: gespiegelt ? senkrecht(e) : [e[1], -e[0]], ey: e };
}

function sprite(
  anker: Punkt,
  ax: { ex: Punkt; ey: Punkt },
  breiteW: number,
  hoeheW: number,
  ankerUV: UV,
  unterteilung = 2,
): Netz {
  const abb = (u: number, v: number): Punkt =>
    plus(anker, plus(mal(ax.ex, (u - ankerUV[0]) * breiteW), mal(ax.ey, (ankerUV[1] - v) * hoeheW)));
  return gitter(abb, unterteilung, unterteilung);
}

/**
 * Sprite per Ähnlichkeitsabbildung zweier Bildpunkte auf zwei Weltpunkte (Drehung + Skalierung,
 * optional gespiegelt). `skala` vergrößert das Bild um den ersten Punkt.
 */
function spriteZwei(teil: TeilName, uvA: UV, uvB: UV, weltA: Punkt, weltB: Punkt, gespiegelt = false, skala = 1, unterteilung = 2): Netz {
  const { breite: W, hoehe: H } = TEILE[teil];
  const bild = (uv: UV): Punkt => [uv[0] * W, (gespiegelt ? 1 : -1) * uv[1] * H];
  const a = bild(uvA), b = bild(uvB);
  const lb = Math.max(1e-6, laenge(minus(b, a)));
  const s = (laenge(minus(weltB, weltA)) / lb) * skala;
  const w = winkelVon(minus(weltB, weltA)) - winkelVon(minus(b, a));
  return gitter((u, v) => plus(weltA, mal(drehe(minus(bild([u, v]), a), w), s)), unterteilung, unterteilung);
}

// ---------------------------------------------------------------- Farben & Kontext

export interface FarbRampen {
  haut: Rampe;
  bauchR: Rampe;
  hornR: Rampe;
  membranR: Rampe;
  knochenR: Rampe;
  stachelR: Rampe;
  plattenR: Rampe;
  krallenR: Rampe;
  maehneR: Rampe;
  musterStaerke: number;
  schillern: number;
  muster: { musterRampe: Rampe; muster: number; musterStreckung: UV };
}

/** Gradient-Maps und Muster-Parameter eines Aussehens. */
export function farbRampen(a: Aussehen): FarbRampen {
  const haut = rampe(a.farbe);
  const bauchR = rampe(a.bauch, 0.6);
  const musterR = rampe(hell(a.muster.farbe, Math.max(0.12, a.muster.farbe.l)), 0.25);
  const hornR = rampe(a.horn, 0.6);
  const membranR = rampe(a.haut, 0.5);
  const knochenR = rampe(hell(a.farbe, a.farbe.l * 0.8), 0.45);
  const stachelR = rampe(hell(a.farbe, a.farbe.l * 0.75), 0.4);
  const plattenR = rampe(hell(a.farbe, a.farbe.l * 0.85), 0.5);
  const krallenR = rampe({ h: a.horn.h, s: a.horn.s * 0.8, l: Math.min(0.32, a.horn.l * 0.6) }, 0.5);
  const maehneHsl: Hsl = a.maehne ?? { h: a.haut.h, s: a.haut.s * 0.7, l: Math.min(0.92, a.haut.l + 0.15) };
  const maehneR = rampe(maehneHsl, 0.6);
  const musterStaerke = klemme(a.muster.kontrast * 1.4, 0, 1);
  const schillern = klemme(a.schillern, 0, 1);
  const musterStreckung: UV = a.muster.typ === 'streifen' ? [1, 2.2] : [1, 1];
  const muster = { musterRampe: musterR, muster: musterStaerke, musterStreckung };
  return { haut, bauchR, hornR, membranR, knochenR, stachelR, plattenR, krallenR, maehneR, musterStaerke, schillern, muster };
}

export interface PlanTeileKontext {
  a: Aussehen;
  geo: Geometrie;
  st: number;
  tuer: boolean;
  skelett: boolean;
  farben: FarbRampen;
  schuppenG: ReturnType<typeof schuppenFuer>;
  zeileGlied: number;
  kachelGlied: number;
  koerperRO: readonly number[];
  koerperRU: readonly number[];
  koerperBogen: readonly number[];
  /** Je Stützstelle der Faktor, um den der Hals vor dem gemalten Kopf dünner gezeichnet wird als die Geometrie (1 = nicht). */
  halsVerjuengt: readonly number[];
  neu: (name: string, netz: Netz, material: Material, schatten?: boolean) => void;
}

/** Röhre aus Kontrollpunkten als geschuppter Streifen bzw. Knochenschaft (Beine, Flügelarm). */
function gliedNetz(k: PlanTeileKontext, ctrl: Kontrollpunkt[], proSeg = 9, faktor = 1.12): Netz {
  const roe = roehre(ctrl, proSeg);
  const r = roe.s.map((x) => x[2] * faktor);
  if (k.skelett) {
    return seil(roe.mitte, roe.norm, r, r, { kachel: { aspekt: TEILE.glied.breite / TEILE.glied.hoehe }, quer: 4 });
  }
  return seil(roe.mitte, roe.norm, r, r, { welt: { kachel: k.kachelGlied, zeile: k.zeileGlied }, quer: 4 });
}

function kralleZeichnen(k: PlanTeileKontext, basis: Punkt, spitze: Punkt, helligkeit: number, name: string, skala = 1.25): void {
  if (laenge(minus(spitze, basis)) < 1e-3) return;
  const m = TEILE.kralle.meta;
  k.neu(name, spriteZwei('kralle', m.basis, m.spitze, basis, spitze, false, skala), {
    textur: 'kralle', haut: k.farben.krallenR, hell: helligkeit, kontrast: 1.05,
  });
}

/** Stachel-Sprite mit Ansatz `basis`, Bild-oben entlang `oben`, Höhe `h`. */
export function stachelZeichnen(
  k: PlanTeileKontext, name: string, basis: Punkt, oben: Punkt, h: number, farbe: Rampe, extra: Partial<Material> = {},
): void {
  const info = TEILE.stachel;
  const ax = achsen(oben);
  // Bild-x zeigt zum Kopf (Spitze neigt sich nach hinten)
  if (skalar(ax.ex, [1, 0]) < 0 && extra.fadeQ === undefined) ax.ex = mal(ax.ex, -1);
  k.neu(name, sprite(basis, ax, h * (info.breite / info.hoehe), h, info.meta.basis, 3), {
    textur: 'stachel', haut: farbe, schillern: k.farben.schillern * 0.5, ...extra,
  });
}

// ---------------------------------------------------------------- Bodenschatten

export function bodenschattenZeichnen(k: PlanTeileKontext): void {
  const { geo, st, tuer, neu } = k;
  if (geo.schwebt || tuer) return;
  const K = geo.koerper;
  const rumpfX = K.mitte.slice(Math.max(0, geo.index.huefte - 8), geo.index.kopf + 1).map((p) => p[0]);
  const x0 = Math.min(...rumpfX), x1 = Math.max(...rumpfX);
  const cx = (x0 + x1) / 2, rx = Math.max(10 * st, (x1 - x0) * 0.75);
  const rand: Punkt[] = [];
  for (let i = 0; i <= 40; i++) {
    const w = (i / 40) * Math.PI * 2;
    rand.push([cx + Math.cos(w) * rx, Math.sin(w) * Math.max(3 * st, rx * 0.07)]);
  }
  neu('bodenschatten', faecher([cx, 0], rand), { textur: null, haut: flach({ h: 30, s: 0.25, l: 0.14 }), deckung: 0.2, fadeQ: [1, 0] }, true);
  for (const b of [...geo.beine.fern, ...geo.beine.nah]) {
    const fx = (b.zehe[0] + b.fuss[0]) / 2;
    const r: Punkt[] = [];
    for (let i = 0; i <= 24; i++) {
      const w = (i / 24) * Math.PI * 2;
      r.push([fx + Math.cos(w) * b.zehR * 4, Math.sin(w) * b.zehR * 0.8]);
    }
    neu('fussschatten', faecher([fx, 0], r), { textur: null, haut: flach({ h: 30, s: 0.25, l: 0.12 }), deckung: b.fern ? 0.18 : 0.3, fadeQ: [1, 0] }, true);
  }
}

// ---------------------------------------------------------------- Beine

/** Gelenke eines Beins, zwischen denen ein Skelett-Knochen liegt. */
type Gelenk = 'anker' | 'knie' | 'knoechel' | 'zehe';
interface SkelettAbschnitt {
  von: Gelenk;
  bis: Gelenk;
  /** Radius des Schafts relativ zur Beindicke. */
  r: number;
}
/** Oberschenkel/Oberarm, Unterschenkel, Mittelfuß – von oben nach unten (gezeichnet wird unten zuerst). */
const SKELETT_ABSCHNITTE: readonly SkelettAbschnitt[] = [
  { von: 'anker', bis: 'knie', r: 0.4 },
  { von: 'knie', bis: 'knoechel', r: 0.32 },
  { von: 'knoechel', bis: 'zehe', r: 0.26 },
];
/**
 * Hantelprofil eines Skelett-Knochens aus `skelett-glied`: [Anteil der Länge, Radius relativ zum Schaft]. Die verdickten
 * Enden ragen etwas über die Gelenke hinaus, sodass sich benachbarte Knochen überlappen, und laufen gerundet aus statt
 * gerade abgeschnitten.
 */
const KNOCHEN_PROFIL: readonly (readonly [number, number])[] = [
  [-0.1, 0.55], [-0.06, 1.15], [0.03, 1.8], [0.15, 1.05], [0.5, 0.9], [0.85, 1.05], [0.97, 1.8], [1.06, 1.15], [1.1, 0.55],
];
/** Bis hierher (Anteil der Länge) reicht der Gelenkkopf am oberen Ende eines Knochens. */
const GELENKKOPF_BIS = 0.15;

/**
 * Gelenkkopf am oberen Ende des Skelett-Oberschenkels als Kapsel (vom überstehenden Ende bis hinter die Verdickung,
 * mit etwas Rand): Die Papierfigur nimmt ihn in den Schnitt des oberen Beinteils auf, damit der Knochen dort nicht gerade
 * abgeschnitten wird.
 */
export function skelettGelenkkopf(b: Bein, st: number): { a: Punkt; b: Punkt; ra: number; rb: number } {
  const d = Math.max(0.5 * st, b.dicke);
  const [o] = SKELETT_ABSCHNITTE;
  const kopf = KNOCHEN_PROFIL.filter(([t]) => t <= GELENKKOPF_BIS);
  const r = o!.r * d * Math.max(...kopf.map(([, f]) => f)) * 1.1 + st;
  return { a: lerp(b[o!.von], b[o!.bis], kopf[0]![0]), b: lerp(b[o!.von], b[o!.bis], GELENKKOPF_BIS), ra: r, rb: r };
}

/**
 * Skelettbein (Skelett-Teilesatz): je Abschnitt ein eigener Knochen mit verdickten Enden, der untere zuerst, der
 * Oberschenkel obenauf. Ohne Kontaktschatten, Muskelprofil und weich ausgeblendeten Ansatz – das Skelett hat keinen
 * Körper, in den das Bein übergehen könnte.
 */
function skelettBeinZeichnen(k: PlanTeileKontext, b: Bein, helligkeit: number, name: string): void {
  const d = Math.max(0.5 * k.st, b.dicke);
  const material = knochenMaterial(k, helligkeit);
  k.neu(`${name}-zehen`, gliedNetz(k, [[...b.zehe, b.zehR * 0.9, 1, 1], [...b.fuss, b.zehR * 0.7, 1, 1]], 4, 1.0), material);
  [...SKELETT_ABSCHNITTE].reverse().forEach((s, i) => {
    k.neu(`${name}-knochen${i}`, knochenNetz(k, b[s.von], b[s.bis], s.r * d, KNOCHEN_PROFIL), material);
  });
  b.krallen.forEach((kr, j) => {
    const basis = lerp(kr[0]!, kr[3] ?? kr[0]!, 0.5);
    kralleZeichnen(k, basis, kr[2] ?? basis, helligkeit, `${name}-kralle${j}`);
  });
}

/** Material aller Skelett-Knochen außerhalb von Rumpf und Kopf (Beine, Becken, Schulterblatt). */
function knochenMaterial(k: PlanTeileKontext, helligkeit: number): Material {
  return {
    textur: 'glied', modus: 'normal', skelett: true, haut: k.farben.haut, hell: helligkeit, rundung: 0.15, schillern: k.farben.schillern,
  };
}

/** Ein Skelett-Knochen von A nach B mit Profil [Anteil der Länge, Radius relativ zu `r`]. */
function knochenNetz(k: PlanTeileKontext, A: Punkt, B: Punkt, r: number, profil: readonly (readonly [number, number])[]): Netz {
  return gliedNetz(k, profil.map(([t, f]): Kontrollpunkt => [...lerp(A, B, t), r * f, 1, 1]), 5, 1.0);
}

// ---------------------------------------------------------------- Becken und Schulterblatt (Skelett)

/**
 * Querlage (q, 0 = Rücken) der Wirbelkörper im Skelett-Körperstreifen (`skelett-koerper`): Hier setzen Darmbein und
 * Schulterblatt an der Wirbelsäule an.
 */
const SKELETT_WIRBEL_MITTE_Q = 0.24;

/**
 * Ein Knochen des Becken- oder Schultergürtels. Lage im Rahmen des Gelenks: Ursprung im Hüft- bzw. Schultergelenk
 * (`Bein.anker`), x entlang des Leibes zum Kopf hin, y quer zur Wirbelsäule hinauf; Einheit ist der Abstand vom Gelenk
 * zur Wirbelsäule (y = 1 liegt auf den Wirbelkörpern). So gehen die Knochen mit jeder Pose und jeder Statur mit.
 */
interface GuertelKnochen {
  von: Punkt;
  bis: Punkt;
  /** Radius des Schafts relativ zur Beindicke. */
  r: number;
  /** Profil wie `KNOCHEN_PROFIL`: [Anteil der Länge, Radius relativ zum Schaft]. */
  profil: readonly (readonly [number, number])[];
}
type Guertel = 'becken' | 'schulter';

/** Becken (Darmbein-Schaufel an der Wirbelsäule, Sitzbein nach hinten) und Schulterblatt; gezeichnet in dieser Reihenfolge. */
const SKELETT_GUERTEL = {
  becken: [
    // Darmbein-Schaufel: flache Platte längs der Wirbelsäule, vorn breit, hinten spitz zulaufend
    { von: [-0.4, 0.92], bis: [0.95, 1.0], r: 0.34, profil: [[-0.06, 0.45], [0.05, 1.1], [0.3, 1.6], [0.6, 2.2], [0.85, 2.35], [0.97, 1.9], [1.04, 1.1], [1.07, 0.4]] },
    // Sitzbein: vom Hüftgelenk nach hinten, mit Sitzbeinhöcker am Ende
    { von: [0, 0], bis: [-0.8, -0.12], r: 0.3, profil: [[-0.06, 0.8], [0.05, 1.3], [0.3, 0.85], [0.75, 0.9], [0.95, 1.45], [1.05, 1.1], [1.1, 0.5]] },
    // Darmbein-Hals: von der Hüftpfanne schräg nach vorn hinauf in die Schaufel
    { von: [0, 0], bis: [0.3, 0.85], r: 0.36, profil: [[-0.08, 0.9], [0.06, 1.7], [0.3, 1.0], [0.7, 1.15], [1.0, 1.5], [1.08, 0.8]] },
  ],
  schulter: [
    // Schulterblatt: Gelenkpfanne am Schultergelenk, schmaler Hals, breite Platte bis an die Wirbelsäule (oben nach hinten geneigt)
    { von: [0, 0], bis: [-0.35, 0.95], r: 0.34, profil: [[-0.08, 0.9], [0.04, 1.6], [0.18, 0.85], [0.45, 1.7], [0.75, 2.6], [0.92, 2.8], [1.02, 2.2], [1.07, 1.0]] },
  ],
} as const satisfies Record<Guertel, readonly GuertelKnochen[]>;

/**
 * Becken (Hinterbein) bzw. Schulterblatt (Vorderbein) eines Skelettbeins: von der Wirbelsäule über dem Ansatz bis zum
 * Gelenk, im Stil der Beinknochen. Wird vor dem Bein gezeichnet, damit der Gelenkkopf darüber liegt. Nur im Skelett.
 */
export function guertelZeichnen(k: PlanTeileKontext, b: Bein, helligkeit: number, name: string): void {
  if (!k.skelett) return;
  const K = k.geo.koerper;
  const i = Math.max(0, Math.min(K.mitte.length - 1, b.ankerIndex));
  const t = normiert(K.tang[i] ?? [1, 0]), n = K.norm[i] ?? [0, 1];
  const rO = k.koerperRO[i] ?? 0, rU = k.koerperRU[i] ?? 0;
  const wirbel = plus(K.mitte[i]!, mal(n, rO - (rO + rU) * SKELETT_WIRBEL_MITTE_Q));
  const d = Math.max(0.5 * k.st, b.dicke);
  // Abstand Gelenk – Wirbelsäule; liegt das Gelenk ungewöhnlich hoch, bleibt der Gürtel trotzdem sichtbar
  const L = Math.max(d * 1.2, skalar(minus(wirbel, b.anker), n));
  const welt = (p: Punkt): Punkt => plus(b.anker, plus(mal(t, p[0] * L), mal(n, p[1] * L)));
  const material = knochenMaterial(k, helligkeit);
  SKELETT_GUERTEL[b.vorne ? 'schulter' : 'becken'].forEach((kn, j) => {
    k.neu(`${name}-knochen${j}`, knochenNetz(k, welt(kn.von), welt(kn.bis), kn.r * d, kn.profil), material);
  });
}

export function beinZeichnen(k: PlanTeileKontext, b: Bein, helligkeit: number, name: string): void {
  const { a, geo, st, farben, schuppenG, neu } = k;
  if (k.skelett) {
    skelettBeinZeichnen(k, b, helligkeit, name);
    return;
  }
  const K = geo.koerper;
  const d = Math.max(0.5 * st, b.dicke);
  const n = K.norm[b.ankerIndex] ?? [0, 1];
  // eigenes Dickenprofil mit kräftigerem Oberschenkel; der Ansatz liegt tiefer im Körper
  const oben = plus(b.anker, mal(n, d * 0.7));
  const ctrl: Kontrollpunkt[] = b.kette === 'vogel'
    ? [
        // Vogelbein: muskulöser Oberschenkel bis zum Knie, schlanker Unterschenkel, dünner Lauf
        [...oben, d * 1.35, 1, 1],
        [...lerp(b.anker, b.knie, 0.3), d * 1.45, 1, 1],
        [...lerp(b.anker, b.knie, 0.75), d * 1.0, 1, 1],
        [...b.knie, d * 0.62, 1, 1],
        [...lerp(b.knie, b.knoechel, 0.5), d * 0.45, 1, 1],
        [...b.knoechel, d * 0.36, 1, 1],
        [...lerp(b.knoechel, b.zehe, 0.5), d * 0.3, 1, 1],
        [...b.zehe, b.zehR, 1, 1],
        [...b.fuss, b.zehR * 0.8, 1, 1],
      ]
    : b.vorne
    ? [
        [...oben, d * 1.0, 1, 1],
        [...lerp(b.anker, b.knie, 0.15), d * 1.02, 1, 1],
        [...lerp(b.anker, b.knie, 0.6), d * 0.78, 1, 1],
        [...b.knie, d * 0.52, 1, 1],
        [...b.knoechel, d * 0.36, 1, 1],
        [...b.zehe, b.zehR, 1, 1],
        [...b.fuss, b.zehR * 0.8, 1, 1],
      ]
    : [
        [...oben, d * 1.25, 1, 1],
        [...lerp(b.anker, b.knie, 0.2), d * 1.32, 1, 1],
        [...lerp(b.anker, b.knie, 0.62), d * 0.95, 1, 1],
        [...b.knie, d * 0.55, 1, 1],
        [...b.knoechel, d * 0.36, 1, 1],
        [...b.zehe, b.zehR, 1, 1],
        [...b.fuss, b.zehR * 0.8, 1, 1],
      ];
  if (!b.fern) {
    // weicher Kontaktschatten auf dem Körper rund um den Oberschenkel
    const mitte = lerp(b.anker, b.knie, 0.32);
    const t = normiert(minus(b.knie, b.anker));
    const rand: Punkt[] = [];
    for (let j = 0; j <= 32; j++) {
      const w = (j / 32) * Math.PI * 2;
      rand.push(plus(mitte, plus(mal(t, Math.cos(w) * d * 1.9), mal(senkrecht(t), Math.sin(w) * d * 1.75))));
    }
    neu(`${name}-schatten`, faecher(mitte, rand), {
      textur: null, haut: flach(hell(a.farbe, a.farbe.l * 0.45)), mischung: 'multiplizieren', deckung: 0.26, fadeQ: [1, 0.25],
    });
  }
  // Ansatz weich in den Körper überblenden: Halbebene entlang der Körperachse
  const ebeneD = skalar(b.anker, n);
  neu(name, gliedNetz(k, ctrl), {
    textur: 'glied', modus: 'glied', schuppen: schuppenG, haut: farben.haut, ...farben.muster, hell: helligkeit, rundung: 0.8,
    schillern: farben.schillern, fadeEbene: [n[0], n[1], ebeneD - d * 0.9, ebeneD + d * 0.35],
  });
  b.krallen.forEach((kr, j) => {
    const basis = lerp(kr[0]!, kr[3] ?? kr[0]!, 0.5);
    kralleZeichnen(k, basis, kr[2] ?? basis, helligkeit, `${name}-kralle${j}`);
  });
}

// ---------------------------------------------------------------- Flügel

export function fluegelZeichnen(k: PlanTeileKontext, f: Fluegel, helligkeit: number, name: string): void {
  const { a, st, farben, schuppenG, neu } = k;
  const S = Math.max(1e-3, f.spannweite);
  const sk = S / 200;
  // 1. Flughaut je Feld, radial vom Handgelenk W. Jedes Feld bekommt einen Sektor der gemalten Haut
  //    zwischen zwei dicken Adern; benachbarte Felder teilen sich die Ader, die unter dem Finger liegt.
  const mm = TEILE.membran.meta;
  const ruecken = minus(f.R, f.B);
  const rueckenN = normiert(senkrecht(ruecken));
  const ansatz = Math.max(3 * st, a.rumpfDicke * 0.22);
  const zurHand = skalar(minus(f.W, f.B), rueckenN) >= 0 ? 1 : -1;
  // Das Skelett hat keine Flughaut mehr: Es bleiben Arm- und Fingerknochen (Schritt 3).
  if (!k.skelett) f.felder.forEach((fe, j) => {
    const [w0, w1, rAussen] = (fe.innen ? mm.innen : mm.sektoren[j % mm.sektoren.length]) ?? [50, 90, 0.66];
    // im Innenfeld blendet die Haut zum Rücken hin (Linie B → R) weich in den Körper
    const alpha = (_q: number, s: number, i: number): number => {
      if (!fe.innen || f.fern) return 1;
      const r = fe.rand[i]!;
      const p = lerp(f.W, r, s);
      const t = skalar(minus(p, f.B), ruecken) / Math.max(1e-6, skalar(ruecken, ruecken));
      if (t < -0.15 || t > 1.15) return 1;
      // jenseits der Linie (Wölbung in den Rumpf hinein, siehe bauen) zählt als Abstand 0: dort ist die Haut fast durchsichtig
      const abstand = Math.max(0, skalar(minus(p, f.B), rueckenN) * zurHand);
      return 1 - 0.85 * (1 - glatt01(abstand / ansatz)) * (1 - glatt01((Math.abs(t - 0.5) - 0.5) / 0.15));
    };
    const uvVon = (q: number, s: number): Punkt => {
      const w = ((w0 + (w1 - w0) * q) * Math.PI) / 180;
      const r = mm.radiusInnen + (rAussen - mm.radiusInnen) * s;
      return [mm.knoten[0] + Math.cos(w) * r, mm.knoten[1] + Math.sin(w) * r];
    };
    neu(`${name}-haut${j}`, feld(f.W, fe.rand, 12, uvVon, alpha), {
      textur: 'membran', modus: 'feld', feld: 0.7, haut: farben.membranR,
      hell: helligkeit, deckung: 0.97, kontrast: 0.85, schillern: farben.schillern * 0.6,
    });
  });
  // 2. Hinterkante als feine dunkle Linie (Skelettflügel sind offen und haben keine durchgehende Hautkante)
  const iF0 = f.hautUmriss.indexOf(f.F[0]!);
  const kante = f.hautUmriss.slice(iF0 + 1, f.hautUmriss.length - 1);
  if (!k.skelett && kante.length > 2) {
    const l = linie(kante);
    const r = kante.map(() => 0.8 * st);
    neu(`${name}-kante`, seil(l.mitte, l.norm, r, r, { quer: 2 }), {
      textur: null, haut: flach(hell(a.haut, a.haut.l * 0.32)), hell: helligkeit, deckung: 0.5, kante: 0.5,
    });
  }
  // 3. Finger: Knochen mit Horn-Malerei (bzw. geradem Knochenschaft beim Skelett), leicht gebogen
  f.knochen.slice(2).forEach((kn, j) => {
    const d0 = minus(kn.bis, kn.von);
    const quer = normiert([d0[1], -d0[0]]);
    const pts: Punkt[] = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      pts.push(plus(lerp(kn.von, kn.bis, u), mal(quer, Math.sin(u * Math.PI) * laenge(d0) * 0.045)));
    }
    const l = linie(pts);
    const r = k.skelett
      ? pts.map((_, i) => kn.rVon * (2.1 - 1.7 * (i / 12)))
      : pts.map(() => kn.rVon * 1.7);
    neu(
      `${name}-finger${j}`,
      k.skelett
        ? seil(l.mitte, l.norm, r, r, { kachel: { aspekt: TEILE.glied.breite / TEILE.glied.hoehe }, quer: 2 })
        : seil(l.mitte, l.norm, r, r, { u: [0.03, 1], flip: (l.norm[0]?.[1] ?? 0) < 0, quer: 2 }),
      k.skelett
        ? { textur: 'glied', modus: 'normal', skelett: true, haut: farben.haut, hell: helligkeit, kontrast: 1.0, rundung: 0.3 }
        : { textur: 'horn', haut: farben.knochenR, hell: helligkeit, kontrast: 0.9 },
    );
  });
  // 4. Flügelarm: verjüngt, mit Muskelansatz an der Schulter und rundem Ellbogen
  const { R, E, W } = f;
  const oberarm = minus(E, R);
  const beuge = mal(normiert(senkrecht(oberarm)), -laenge(oberarm) * 0.06);
  const armCtrl: Kontrollpunkt[] = [
    [...minus(R, mal(normiert(oberarm), 6 * sk)), 10.5 * sk, 1, 1],
    [...plus(lerp(R, E, 0.4), beuge), 8.2 * sk, 1, 1],
    [...E, 5.4 * sk, 1, 1],
    [...lerp(E, W, 0.5), 4.3 * sk, 1, 1],
    [...W, 4 * sk, 1, 1],
  ];
  neu(`${name}-arm`, gliedNetz(k, armCtrl, 8, 1.0), k.skelett
    ? {
        textur: 'glied', modus: 'normal', skelett: true, haut: farben.haut, hell: helligkeit, rundung: 0.4,
        schillern: farben.schillern, fadeKreis: [R[0], R[1], 3 * sk, 11 * sk],
      }
    : {
        textur: 'glied', modus: 'glied', schuppen: schuppenG, haut: farben.haut, ...farben.muster, hell: helligkeit, rundung: 0.9,
        schillern: farben.schillern, fadeKreis: [R[0], R[1], 3 * sk, 11 * sk],
      });
  // 5. Daumenkralle am Handgelenk
  kralleZeichnen(k, W, f.daumen[1], helligkeit, `${name}-daumen`, 1.15);
}

// ---------------------------------------------------------------- Hörner

/**
 * Strecke (in Hornradien), über die der Hornfuß einblendet. Kurz, damit das Horn satt auf gemalten Kammstacheln und
 * Schuppen aufsitzt statt milchig durchzuscheinen; lang genug, dass am Fuß keine harte Kante steht.
 */
const HORN_FUSS_EINBLENDEN = 0.35;

export function hornZeichnen(k: PlanTeileKontext, h: Horn, basisWelt: Punkt, helligkeit: number, name: string): void {
  const { farben, neu } = k;
  const versatz = minus(basisWelt, h.basis);
  const ctrl = h.ctrl.map((c): Kontrollpunkt => [c[0] + versatz[0], c[1] + versatz[1], c[2], c[3], c[4]]);
  const spitze = ctrl[ctrl.length - 1];
  if (!spitze || ctrl.length < 2) return;
  const laengeH = laenge(minus([spitze[0], spitze[1]], basisWelt));
  if (laengeH < 1e-3) return;
  if (h.typ === 'geweih') {
    // Geweih: gemaltes Sprite, aufgerichtet entlang der Hornrichtung
    const info = TEILE.geweih;
    const hoeheW = laengeH * 1.05;
    const ax = achsen(minus([spitze[0], spitze[1]], basisWelt), true);
    neu(name, sprite(basisWelt, ax, hoeheW * (info.breite / info.hoehe), hoeheW, info.meta.basis, 3), {
      textur: 'geweih', haut: farben.hornR, hell: helligkeit, fadeS: [0, 0], fadeQ: [0.995, 0.93],
    });
    return;
  }
  const r0 = (ctrl[0]?.[2] ?? 0) * 1.5;
  if (r0 <= 0) return;
  const roe = roehre(ctrl, 5);
  const r = roe.mitte.map(() => r0);
  // Kurze, breite Hörner: nur den vorderen Teil der Malerei nutzen (höchstens 2,5-fach gestaucht)
  const bogenH = bogenlaengen(roe.mitte).at(-1) ?? laengeH;
  const hAspekt = TEILE.horn.breite / TEILE.horn.hoehe;
  const du = klemme(((bogenH / (2 * r0)) / hAspekt) * 2.5, 0.25, 1);
  neu(name, seil(roe.mitte, roe.norm, r, r, { u: [1 - du, 1], flip: (roe.norm[0]?.[1] ?? 0) < 0, quer: 2 }), {
    textur: 'horn', haut: farben.hornR, hell: helligkeit, fadeS: [0, (HORN_FUSS_EINBLENDEN * r0) / bogenH], kontrast: 0.85,
  });
}

// ---------------------------------------------------------------- Rückenkamm, Schwanzspitze, Barthaare

export function rueckenZeichnen(k: PlanTeileKontext): void {
  const { geo, st, farben, neu } = k;
  if (geo.ruecken.length === 0) return;
  // Vor dem Kopf ist der Hals dünner gezeichnet als die Geometrie: Dort rückt der Kamm mit dem Rücken nach unten und wird
  // im gleichen Maß kleiner, sonst schwebt er über dem Hals (Lindwurm, besonders deutlich bei Jungtieren).
  const ruecken = geo.ruecken.map((r) => {
    const f = k.halsVerjuengt[r.index] ?? 1;
    if (f >= 1) return r;
    const m = geo.koerper.mitte[r.index]!;
    return { ...r, basis: plus(m, mal(minus(r.basis, m), f)), h: r.h * f };
  });
  switch (geo.rueckenTyp) {
    case 'stacheln':
      ruecken.forEach((r, j) => stachelZeichnen(k, `stachel${j}`, minus(r.basis, mal(r.n, 3 * st)), r.n, r.h * 1.5, farben.stachelR));
      break;
    case 'platten': {
      const info = TEILE.platte;
      ruecken.forEach((r, j) => {
        const hoeheW = r.h * 1.7;
        const basis = minus(r.basis, mal(r.n, 2.5 * st));
        neu(`platte${j}`, sprite(basis, { ex: r.t, ey: r.n }, hoeheW * (info.breite / info.hoehe), hoeheW, info.meta.basis, 3), {
          textur: 'platte', haut: farben.plattenR, kontrast: 1.0, schillern: farben.schillern * 0.5,
        });
      });
      break;
    }
    case 'maehne': {
      // Mähne: gemalte Locken, die vom Rücken nach hinten wehen (hinten zuerst, vordere liegen oben)
      const m = TEILE.maehne.meta;
      ruecken.forEach((r, j) => {
        const wurzel = minus(r.basis, mal(r.n, 2.5 * st));
        const lang = r.h * (2.1 + 0.25 * ((j * 5) % 3));
        const ende = plus(wurzel, plus(mal(r.t, -lang), mal(r.n, lang * 0.32)));
        neu(`maehne${j}`, spriteZwei('maehne', m.wurzel, m.ende, wurzel, ende, true, 1, 3), {
          textur: 'maehne', haut: farben.maehneR, kontrast: 0.55, hell: 1 - 0.05 * (j % 2), schillern: farben.schillern * 0.6,
        });
      });
      break;
    }
  }
}

export function spitzeZeichnen(k: PlanTeileKontext): void {
  const { a, geo, st, farben, koerperRO, koerperRU, koerperBogen, neu } = k;
  const K = geo.koerper;
  const sp = geo.spitze;
  if (!sp) return;
  const { teil, laenge: laengeSpitze } = SPITZEN_TEIL[sp.typ];
  const info = TEILE[teil];
  const meta = info.meta;
  // Die eigentliche Spitze (ab `spitzeAb`) ist so lang wie die Gene vorgeben; das gemalte
  // Schwanzstück davor liegt über dem Schwanzende und blendet weich ein.
  const breiteW = (sp.w * laengeSpitze) / Math.max(0.1, 1 - meta.spitzeAb);
  const hoeheW = breiteW / (info.breite / info.hoehe);
  let oben = senkrecht(sp.d);
  if (oben[1] < 0) oben = mal(oben, -1);
  const farbe = sp.typ === 'quaste' ? farben.maehneR : rampe(hell(a.farbe, a.farbe.l * 0.9), 0.45);
  // Das gemalte Schwanzstück ist gerade. Rollt sich das Schwanzende ein, reicht es nur so weit zurück, wie der
  // Schwanz dieser Geraden folgt – sonst ragt es als dunkler Schatten aus der Rolle (Quaste am dünnen Schwanzende).
  const stummel = breiteW * meta.spitzeAb;
  let gerade = stummel;
  for (let i = 1; i < K.mitte.length && koerperBogen[i]! < stummel; i++) {
    const v = minus(K.mitte[i]!, sp.p);
    const quer = Math.abs(v[1] * sp.d[0] - v[0] * sp.d[1]);
    if (quer > 0.3 * ((koerperRO[i] ?? 0) + (koerperRU[i] ?? 0)) + 0.5 * st) {
      gerade = koerperBogen[i]!;
      break;
    }
  }
  const anteil = klemme(gerade / Math.max(1e-6, stummel), 0, 1);
  neu('schwanzspitze', sprite(sp.p, { ex: sp.d, ey: oben }, breiteW, hoeheW, [meta.spitzeAb, meta.ankerV], 6), {
    textur: teil, haut: farbe, fadeS: [meta.spitzeAb * (1 - 0.45 * anteil), meta.spitzeAb * (1 - 0.05 * anteil) + 1e-4],
    schillern: farben.schillern * 0.5,
    ...(sp.typ === 'quaste' ? {} : farben.muster),
  });
}

/** Barthaare (wenn der Kopf keine gemalten hat): Strähnen mit der Malerei der Mähnenlocke. */
export function barthaareZeichnen(k: PlanTeileKontext, kopf: { welt: (uv: UV) => Punkt; meta: KopfMeta }): void {
  const { geo, st, farben, neu } = k;
  const m = TEILE.maehne.meta;
  const { breite: W, hoehe: H } = TEILE.maehne;
  const start = geo.kopf.barthaare[0]?.[0];
  if (!start) return;
  const versatz = minus(kopf.welt(kopf.meta.maul), [start[0], start[1]]);
  // Achse der Locke im Bild (Pixel), daraus die Querrichtung in uv
  const achse: Punkt = [(m.ende[0] - m.wurzel[0]) * W, (m.ende[1] - m.wurzel[1]) * H];
  const querPx = normiert(senkrecht(achse));
  const breiteUV = 0.22;
  geo.kopf.barthaare.forEach((ctrl, j) => {
    // leicht nach unten hängend (Schwerkraft), sonst wie in der Geometrie
    const letzter = ctrl.at(-1)!;
    const laengeB = laenge(minus([letzter[0], letzter[1]], [ctrl[0]![0], ctrl[0]![1]]));
    const pts = ctrl.map((c, i): Punkt => {
      const t = ctrl.length > 1 ? i / (ctrl.length - 1) : 0;
      const y = c[1] + versatz[1] - t * t * laengeB * 0.28;
      return [c[0] + versatz[0], geo.schwebt ? y : Math.max(y, 0.6 * st)];
    });
    const roe = roehre(pts.map((p, i) => [p[0], p[1], ctrl[i]![2], 1, 1] as const), 5);
    const l = linie(roe.mitte);
    const r = roe.mitte.map((_, i) => Math.max(0.35 * st, (ctrl[0]?.[2] ?? 1) * 2 * Math.pow(1 - i / Math.max(1, roe.mitte.length - 1), 0.7)));
    const netz = seil(l.mitte, l.norm, r, r, { quer: 3 });
    for (let i = 0; i < netz.uv.length; i += 2) {
      const s = netz.uv[i]!, q = netz.uv[i + 1]!;
      const px = m.wurzel[0] * W + achse[0] * (0.1 + 0.85 * s) + querPx[0] * (q - 0.5) * breiteUV * W;
      const py = m.wurzel[1] * H + achse[1] * (0.1 + 0.85 * s) + querPx[1] * (q - 0.5) * breiteUV * W;
      netz.uv[i] = px / W;
      netz.uv[i + 1] = py / H;
    }
    neu(`barthaar${j}`, netz, { textur: 'maehne', haut: farben.maehneR, kontrast: 0.9, kante: 0.3, schillern: farben.schillern * 0.5 });
  });
}

// ---------------------------------------------------------------- Porträt-Grenzen

/** Porträt: Kopf (gemalter Umriss, Hörner, Stacheln, Barthaare) und oberer Hals. */
export function portraetGrenzen(
  a: Aussehen,
  geo: Geometrie,
  befehle: readonly { name: string; netz: Netz }[],
  kontur: readonly Punkt[],
  koerperBogen: readonly number[],
  koerperLaenge: number,
  koerperRO: readonly number[],
  koerperRU: readonly number[],
  bbox: Rechteck,
): Rechteck {
  const K = geo.koerper;
  const portraet: Rechteck = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const dazu = (p: Punkt): void => {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) return;
    portraet.minX = Math.min(portraet.minX, p[0]);
    portraet.minY = Math.min(portraet.minY, p[1]);
    portraet.maxX = Math.max(portraet.maxX, p[0]);
    portraet.maxY = Math.max(portraet.maxY, p[1]);
  };
  kontur.forEach(dazu);
  for (const b of befehle) {
    if (!/^(horn-|kamm|wange|barthaar)/.test(b.name)) continue;
    const g = netzGrenzen(b.netz);
    if (g) {
      dazu([g.minX, g.minY]);
      dazu([g.maxX, g.maxY]);
    }
  }
  const halsStueck = Math.max(a.kopfLaenge * 0.9, a.halsLaenge * 0.7);
  for (let i = K.mitte.length - 1; i >= 0 && koerperLaenge - koerperBogen[i]! <= halsStueck; i--) {
    dazu(plus(K.mitte[i]!, mal(K.norm[i]!, koerperRO[i]!)));
    dazu(minus(K.mitte[i]!, mal(K.norm[i]!, koerperRU[i]!)));
  }
  if (!Number.isFinite(portraet.minX)) Object.assign(portraet, bbox);
  return portraet;
}
