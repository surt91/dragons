/**
 * Bewegungen des Bänderkampfs (ADR 0028) für alle Baupläne: die Grundstellung im Ring, die vier Ansagen (gehaltene
 * Stellungen mit Anlauf), die feinen Zeichen (klein, mit jeder Ansage kombinierbar) und die Ausführungen (kurze
 * Bewegungen mit Höhepunkt).
 *
 * Wie die übrigen Bewegungen ist jede eine reine Funktion (Figur, Zeit) → Stellung, also anhaltbar und nachspielbar.
 * Ansagen und Ausführungen sind Abweichungen von der Grundstellung: Bei t = 0 sind sie die Grundstellung, Ausführungen
 * enden wieder dort (Aufgeben und Jubel bleiben in ihrer Schlussstellung). Wie stark ein Bauplan eine Bewegung
 * ausführt, steht im Profil `KAMPF_PROFIL`; die Bewegungen selbst kennen keine Arten.
 *
 * `kampfFolge` setzt einen Gang aus Schritten zusammen (Ansage halten → Ausführung → Getroffen → Grundstellung) und
 * blendet zwischen ihnen über; `kampfMasse` und `kampfPaar` geben der App die Maße zweier Figuren im Ring.
 */
import type { Bauplan } from '@drachen/kern';
import type { Punkt } from '../geometrie/vektor.ts';
import { ALLE_MORPHS, type Morphs, OHNE_MORPHS, TAU, beinLaenge, blinzeln, grad, halsAb, halsBeugen, klemme, schnauzeAufHoehe, grabendeFuesse, schlaengeln, schwanzEnde, spitzeNach, weich } from './bewegung-hilfen.ts';
import { flammenUmrisse } from './flamme.ts';
import type { Gliederfigur } from './gliederung.ts';
import {
  BAND_ORTE, type BandOrt, type KampfBewegung, type KampfFeinZeichen, type KampfKommando, type KampfZeichen,
} from './kampf-namen.ts';
import { auf } from './matrix.ts';
import { type Loesung, type Stellung, kieferMaximum, loese, mische, ruheStellung } from './stellung.ts';

// ------------------------------------------------------------------ Profile je Bauplan

/**
 * Wie ein Bauplan die Bewegungen des Kampfs hält. Winkel in Grad, Strecken als Anteil der Beinlänge (`hb`) bzw. der
 * Rumpflänge (`rl`).
 */
interface KampfProfil {
  /** Ducken: Rumpf senken (hb) und nach vorn neigen (Grad). */
  duckTiefe: number;
  duckNeigung: number;
  /** Zurückweichen und Luftholen: Rumpf aufrichten (Grad). */
  aufrichten: number;
  /** Der Schwanz liegt am Boden (Lindwurm): Neigungen des Rumpfes werden am ersten Schwanzglied ausgeglichen. */
  schwanzAmBoden: boolean;
  /** Anteil des Schwanzes (vom Rumpf aus), der beim Schweifheben ruhig bleibt (lange Leiber heben nur das Ende). */
  schweifRuhig: number;
  /** Gesamtwinkel, um den sich der Schwanz beim Schweifheben aufbiegt (Grad). */
  schweifBogen: number;
  /** Vorderleib (Rumpfglieder vor der Wurzel, nur lange Drachen) je Glied heben (+) bzw. senken (−), Grad. */
  vorderleib: number;
  /** Die Flügel sind zugleich die Arme (Wyvern): als Schild weiter nach vorn. */
  fluegelArme: boolean;
  /** Wogen des Vorderleibs in der Grundstellung (Grad; nur der schwebende Himmelsdrache). */
  wogen: number;
  /** Anteil, mit dem sich der Rumpf senkt (der Lindwurm liegt schon am Boden: 0). */
  senken: number;
  /** Zurückweichen: Vorderleib je Glied (Grad; der Lindwurm zieht ihn in Windungen zurück). */
  zurueckVorderleib: number;
  /**
   * Luftholen: Hals heben (Grad am ersten Glied) und Flügel zurücknehmen (Grad). Beim Wyvern steht der nahe Flügel vor
   * dem Hals; er geht weiter zurück und der Hals weniger hoch, sonst verschwände der Kopf hinter ihm.
   */
  luftHals: number;
  luftFluegel: number;
}

const KAMPF_PROFIL = {
  vierbeiner: {
    duckTiefe: 0.26, duckNeigung: 9, aufrichten: 11, schwanzAmBoden: false, schweifRuhig: 0, schweifBogen: 190, vorderleib: 0, fluegelArme: false, senken: 1, wogen: 0,
    zurueckVorderleib: 0, luftHals: 22, luftFluegel: 12,
  },
  wyvern: {
    duckTiefe: 0.22, duckNeigung: 16, aufrichten: 13, schwanzAmBoden: false, schweifRuhig: 0, schweifBogen: 175, vorderleib: 0, fluegelArme: true, senken: 1, wogen: 0,
    zurueckVorderleib: 0, luftHals: 6, luftFluegel: 34,
  },
  wurm: {
    duckTiefe: 0, duckNeigung: 5, aufrichten: 4, schwanzAmBoden: true, schweifRuhig: 0.45, schweifBogen: 200, vorderleib: 7, fluegelArme: false, senken: 0, wogen: 0,
    zurueckVorderleib: -5, luftHals: 22, luftFluegel: 0,
  },
  himmel: {
    duckTiefe: 0.35, duckNeigung: 7, aufrichten: 9, schwanzAmBoden: false, schweifRuhig: 0.35, schweifBogen: 200, vorderleib: 5, fluegelArme: false, senken: 1, wogen: 2,
    zurueckVorderleib: 3, luftHals: 22, luftFluegel: 0,
  },
} as const satisfies Record<Bauplan, KampfProfil>;

const profil = (f: Gliederfigur): KampfProfil => KAMPF_PROFIL[f.aussehen.bauplan];

// ------------------------------------------------------------------ Maße der Figur

/** Mittlere Beinlänge (ohne Beine: die Höhe des Kopfes). */
function hb(f: Gliederfigur): number {
  if (f.beine.length === 0) return f.aussehen.kopfHoehe;
  return f.beine.reduce((s, _, i) => s + beinLaenge(f, i), 0) / f.beine.length;
}
const rl = (f: Gliederfigur): number => f.aussehen.rumpfLaenge;

// ------------------------------------------------------------------ Griffe an der Stellung

/** Biegt den Hals: das erste Halsglied um `anfang`, das letzte um `ende` (Grad), dazwischen linear. */
function hals(f: Gliederfigur, p: Stellung, anfang: number, ende: number): void {
  const ab = halsAb(f), n = p.vorn.length - ab;
  for (let j = ab; j < p.vorn.length; j++) {
    const u = n > 1 ? (j - ab) / (n - 1) : 0;
    p.vorn[j]! += grad(anfang * (1 - u) + ende * u);
  }
}
/** Summe der Winkel vor der Wurzel: Vorderleib und Hals (rad). */
const kettenSumme = (p: Stellung): number => p.vorn.reduce((s, w) => s + w, 0);

/** Vorderleib der langen Drachen (Rumpfglieder vor der Wurzel) je Glied um `w` Grad heben. */
function vorderleib(f: Gliederfigur, p: Stellung, w: number): void {
  for (let j = 0; j < Math.min(halsAb(f), p.vorn.length); j++) p.vorn[j]! += grad(w);
}

/**
 * Schwanz biegen: Glied j (vom Rumpf aus) um `anfang` … `ende` Grad, + = nach unten. `ruhig`: Anteil, der bleibt. Liegt
 * der Schwanz am Boden (Lindwurm), kann er sich nur heben.
 */
function schwanz(f: Gliederfigur, p: Stellung, anfang: number, ende: number, ruhig = 0): void {
  if (profil(f).schwanzAmBoden) {
    anfang = Math.min(0, anfang);
    ende = Math.min(0, ende);
  }
  const n = p.hinten.length, ab = Math.floor(n * ruhig);
  for (let j = ab; j < n; j++) {
    const u = n - ab > 1 ? (j - ab) / (n - ab - 1) : 0;
    p.hinten[j]! += grad(anfang * (1 - u) + ende * u);
  }
}

/**
 * Rumpf neigen (Grad, + = Brust hoch). Der Schwanz hält dabei weitgehend seine Lage (richtet sich der Rumpf auf, sänke
 * er sonst in den Boden); beim Lindwurm bleibt er ganz am Boden.
 */
function neigen(f: Gliederfigur, p: Stellung, w: number): void {
  p.dreh += grad(w);
  const halten = profil(f).schwanzAmBoden ? 1 : w > 0 ? 0.8 : 0.3;
  if (p.hinten.length > 0) p.hinten[0]! -= grad(w) * halten;
}

/** Rumpf senken um `anteil` der Beinlänge (nach dem Profil: der Lindwurm liegt schon). */
function senken(f: Gliederfigur, p: Stellung, anteil: number): void {
  p.dy -= anteil * hb(f) * profil(f).senken;
}

/** Kopf so drehen, dass die Schnauze um `blick` Grad über der Waagrechten der Ruhelage steht (gleicht Rumpf und Hals aus). */
function blick(f: Gliederfigur, p: Stellung, blickGrad: number, anteil = 1): void {
  const soll = grad(blickGrad) - p.dreh - kettenSumme(p);
  p.kopf += (soll - p.kopf) * anteil;
}

/** Alle Füße um dx (Welt) versetzen, angehoben um `hub` (Anteil der Beinlänge, nur am Boden stehende Drachen). */
function fuesse(f: Gliederfigur, p: Stellung, dx: number, hub = 0, nur?: (r: Gliederfigur['beine'][number]) => boolean): void {
  const h = hb(f);
  f.beine.forEach((r, i) => {
    if (nur && !nur(r)) return;
    const x = p.fuss[i]!;
    x.dx += dx;
    x.dy += hub * h;
  });
}

/** Füße, die graben bzw. beim Stoß vorangehen (`grabendeFuesse`). */
const vorderfuss = (f: Gliederfigur) => {
  const graben = new Set(grabendeFuesse(f).map((r) => r.bein));
  return (r: Gliederfigur['beine'][number]): boolean => graben.has(r.bein);
};

// ------------------------------------------------------------------ Grundstellung

/** Grundstellung im Ring: wach, leicht geduckt, Kopf zum Gegner, der Schwanz peitscht langsam. */
function kampfstand(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = ruheStellung(f), st = f.geo.statur, a = (TAU * t) / 2.4;
  p.atem = m.atmen ? 0.022 * Math.sin(a) : 0;
  p.dy = -0.05 * hb(f) + st * 0.8 * Math.sin(a);
  neigen(f, p, -2);
  hals(f, p, -3, -1);
  p.vorn = p.vorn.map((w, j) => w + grad(0.8) * Math.sin((TAU * t) / 3.2 + j * 0.5));
  p.hinten = p.hinten.map((w, j) => w + grad(Math.min(6, 2 + 0.8 * j)) * Math.sin((TAU * t) / 2 - j * 0.7));
  p.spitze = spitzeNach(f, grad(6), (TAU * t) / 2 - p.hinten.length * 0.7);
  schlaengeln(f, p, t, 3.2, grad(profil(f).wogen), grad(1.6));
  blick(f, p, 2);
  p.fluegelInnen = grad(1.5) * Math.sin(a + 0.8);
  p.fluegelHand = grad(2.5) * Math.sin(a + 0.2);
  p.augenZu = m.blinzeln ? blinzeln(t + 1.7) : 0;
  return p;
}


// ------------------------------------------------------------------ Ansagen

/** Anlauf einer Ansage (Sekunden), danach wird sie gehalten. */
const KAMPF_ANLAUF = 0.5;

/** Ducken (kündigt Vorstoß an): Vorderkörper tief, Kopf vor, Hinterhand gespannt, Flügel eng. */
function duckenDazu(f: Gliederfigur, p: Stellung, s: number): void {
  const pr = profil(f), h = hb(f);
  senken(f, p, pr.duckTiefe * s);
  neigen(f, p, -pr.duckNeigung * s);
  vorderleib(f, p, -pr.vorderleib * s);
  hals(f, p, -18 * s, 0);
  blick(f, p, 6, 0.8 * s);
  p.fluegelInnen += grad(14) * s;
  p.fluegelHand += grad(35) * s;
  schwanz(f, p, -1 * s, -2 * s);
  // Hinterhand gespannt: Hinterfüße etwas zurück, Vorderfüße vor
  f.beine.forEach((r, i) => (p.fuss[i]!.dx += (r.bein.vorne ? 0.1 : -0.12) * h * s));
}

/** Zurückweichen (kündigt Abwehr an): Gewicht nach hinten, Kopf eingezogen, Flügel als Schild, eine Pranke erhoben. */
function zurueckweichenDazu(f: Gliederfigur, p: Stellung, s: number): void {
  const pr = profil(f), h = hb(f), weg = -0.14 * rl(f) * s;
  p.dx += weg;
  fuesse(f, p, weg);
  senken(f, p, 0.1 * s);
  neigen(f, p, pr.aufrichten * s);
  vorderleib(f, p, pr.zurueckVorderleib * s);
  hals(f, p, 22 * s, -30 * s);
  blick(f, p, -24, s);
  p.fluegelInnen -= grad(pr.fluegelArme ? 40 : 55) * s;
  p.fluegelHand += grad(pr.fluegelArme ? 45 : 30) * s;
  schwanz(f, p, 1 * s, 3 * s);
  // die nahe Vorderpranke hebt sich schützend vor die Brust
  const pranke = f.beine.findIndex((r) => r.bein.vorne && !r.bein.fern);
  if (pranke >= 0) {
    const x = p.fuss[pranke]!;
    x.dx += 0.22 * h * s;
    x.dy += 0.42 * h * s;
    x.dreh += grad(35) * s;
  }
}

/** Schweif heben (kündigt Ausweichen an): Schweif hoch geschwungen, Körper leicht seitlich. */
function schweifHebenDazu(f: Gliederfigur, p: Stellung, s: number, t: number): void {
  const pr = profil(f), n = Math.max(1, p.hinten.length * (1 - pr.schweifRuhig));
  const je = -pr.schweifBogen / n;
  schwanz(f, p, je * 0.5 * s, je * 1.5 * s, pr.schweifRuhig);
  p.hinten = p.hinten.map((w, j) => w + grad(4) * s * Math.sin((TAU * t) / 1.6 - j * 0.6));
  p.spitze += grad(-25) * s;
  p.wende += 0.13 * s;
  neigen(f, p, 3 * s);
  blick(f, p, 6, s * 0.5);
  p.fluegelInnen -= grad(6) * s;
  p.fluegelHand -= grad(8) * s;
}

/** Luftholen (kündigt Odem an): Brust gehoben und geweitet, Kopf zurück, Schnauze hoch, Kiefer leicht offen. */
function luftholenDazu(f: Gliederfigur, p: Stellung, s: number, t: number, m: Morphs): void {
  const pr = profil(f), h = hb(f);
  neigen(f, p, pr.aufrichten * 0.8 * s);
  p.dy += 0.04 * h * s;
  vorderleib(f, p, pr.vorderleib * 1.7 * s);
  hals(f, p, pr.luftHals * s, 8 * s);
  blick(f, p, 46, s);
  p.atem += (m.atmen ? 0.1 + 0.03 * Math.sin((TAU * t) / 1.8) : 0.1) * s;
  p.kiefer = Math.max(p.kiefer, kieferMaximum(f) * 0.35 * s);
  p.fluegelInnen += grad(pr.luftFluegel) * s;
  p.fluegelHand -= grad(22) * s;
  schwanz(f, p, 1 * s, 2 * s);
}

const ANSAGE = {
  ducken: (f, p, s) => duckenDazu(f, p, s),
  zurueckweichen: (f, p, s) => zurueckweichenDazu(f, p, s),
  schweifHeben: (f, p, s, t) => schweifHebenDazu(f, p, s, t),
  luftholen: (f, p, s, t, m) => luftholenDazu(f, p, s, t, m),
} as const satisfies Record<KampfZeichen, (f: Gliederfigur, p: Stellung, s: number, t: number, m: Morphs) => void>;

function ansage(z: KampfZeichen) {
  return (f: Gliederfigur, t: number, m: Morphs): Stellung => {
    const p = kampfstand(f, t, m);
    ANSAGE[z](f, p, weich(t / KAMPF_ANLAUF), t, m);
    return p;
  };
}

// ------------------------------------------------------------------ Feine Zeichen

/** Zucken der Schweifspitze: drei schnelle Schläge, dann eine Pause (Zyklus 1,2 s), −1 … 1. */
function zucken(t: number): number {
  const u = ((t % 1.2) + 1.2) % 1.2;
  return u < 0.48 ? Math.sin((TAU * u) / 0.16) * Math.sin((Math.PI * u) / 0.48) : 0;
}

/**
 * Legt ein feines Zeichen der Stärke `s` (0 … 1) über eine Stellung: die Gelenke, die dazu gehören, und die Stärke in
 * `fein` für das Zeichnen. Krallen graben sich in den Sand (Vorderfüße, beim Wyvern die Füße, der schwebende
 * Himmelsdrache senkt sie dazu auf den Boden), die Schuppen sträuben sich (der Kamm hebt sich, der Leib plustert sich
 * auf), die Schweifspitze zuckt (ohne Spitze die letzten Schwanzglieder), die Nüstern glühen.
 */
export function feinesZeichen(f: Gliederfigur, p: Stellung, z: KampfFeinZeichen, t: number, s = 1): Stellung {
  if (s <= 0) return p;
  p.flackern = Math.floor(t * 12);
  switch (z) {
    case 'krallen': {
      const h = hb(f), schwebend = !f.geo.boden.amBoden;
      f.beine.forEach((r, i) => {
        if (!vorderfuss(f)(r)) return;
        const x = p.fuss[i]!, kratzen = 0.5 + 0.5 * Math.sin((TAU * t) / 0.7 + (r.bein.fern ? 1.3 : 0));
        x.dreh -= grad(16) * s;
        x.dx -= 0.1 * h * s * kratzen;
        // schwebend: die Krallen reichen bis in den Sand
        if (schwebend) x.dy -= h * 2 * s;
      });
      break;
    }
    case 'schuppen':
      p.atem += 0.045 * s;
      break;
    case 'schweifspitze': {
      const k = zucken(t), n = p.hinten.length, ohneSpitze = f.spitze < 0;
      p.spitze += grad(45) * s * k;
      if (n > 0) p.hinten[n - 1]! += grad(ohneSpitze ? 30 : 18) * s * k;
      if (n > 1) p.hinten[n - 2]! += grad(ohneSpitze ? 16 : 8) * s * zucken(t - 0.03);
      break;
    }
    case 'nuestern':
      break;
    default: {
      const nie: never = z;
      throw new Error(`unbekanntes feines Zeichen ${String(nie)}`);
    }
  }
  p.fein[z] = Math.max(p.fein[z], z === 'nuestern' ? s * (0.8 + 0.2 * Math.sin((TAU * t) / 0.9)) : s);
  return p;
}

// ------------------------------------------------------------------ Ausführungen

/** Optionen der Ausführungen. */
export interface KampfOptionen {
  /** Vorstoß: Strecke (Welt), um die die Figur nach vorn stößt; Standard `KAMPF_WEITE` mal Rumpflänge. */
  weite?: number;
  /** Feines Zeichen, das die Figur zeigt (bei Ansagen nach dem Anlauf). */
  fein?: KampfFeinZeichen | null;
  /** Atmen und Blinzeln (Standard: an). */
  morphe?: Morphs;
}
/** Standardweite des Vorstoßes als Anteil der Rumpflänge. */
const KAMPF_WEITE = 0.55;

/** Glocke 0 → 1 → 0 zwischen a und d (Anstieg bis b, gehalten bis c). */
const glocke = (t: number, a: number, b: number, c: number, d: number): number => weich((t - a) / (b - a)) * (1 - weich((t - c) / (d - c)));
/** Bogen 0 → 1 → 0 (Sinus) zwischen a und b, z. B. für die Höhe eines Sprungs. */
const bogen = (t: number, a: number, b: number): number => Math.sin(Math.PI * klemme((t - a) / (b - a), 0, 1));

function vorstoss(f: Gliederfigur, t: number, m: Morphs, o: KampfOptionen): Stellung {
  const p = kampfstand(f, t, m), h = hb(f);
  const weite = o.weite ?? KAMPF_WEITE * rl(f);
  duckenDazu(f, p, 0.75 * glocke(t, 0, 0.22, 0.26, 0.4));
  const vor = glocke(t, 0.24, 0.5, 0.62, 1.15);
  p.dx += weite * vor;
  fuesse(f, p, weite * vor, 0.22 * bogen(t, 0.26, 0.6), vorderfuss(f));
  fuesse(f, p, weite * vor, 0.12 * bogen(t, 0.32, 0.66), (r) => !vorderfuss(f)(r));
  p.dy += 0.1 * h * bogen(t, 0.24, 0.62);
  const stoss = glocke(t, 0.3, 0.5, 0.6, 0.95);
  neigen(f, p, -8 * stoss);
  vorderleib(f, p, -profil(f).vorderleib * stoss);
  hals(f, p, -22 * stoss, 6 * stoss);
  blick(f, p, -10, stoss);
  p.fluegelInnen += grad(22) * vor;
  p.fluegelHand += grad(30) * vor;
  schwanz(f, p, -3 * vor, -1 * vor);
  return p;
}

function abwehr(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = kampfstand(f, t, m), h = hb(f), pr = profil(f);
  const e = glocke(t, 0, 0.3, 1.0, 1.4);
  senken(f, p, 0.2 * e);
  neigen(f, p, 2 * e);
  vorderleib(f, p, -pr.vorderleib * 0.6 * e);
  hals(f, p, -6 * e, -34 * e);
  blick(f, p, -30, 0.8 * e);
  p.fluegelInnen -= grad(pr.fluegelArme ? 48 : 38) * e;
  p.fluegelHand += grad(pr.fluegelArme ? 40 : 18) * e;
  p.fein.schuppen = Math.max(p.fein.schuppen, e);
  p.atem += 0.05 * e;
  p.flackern = Math.floor(t * 12);
  schwanz(f, p, 2 * e, 4 * e);
  f.beine.forEach((r, i) => (p.fuss[i]!.dx += (r.bein.vorne ? 0.14 : -0.1) * h * e));
  return p;
}

function ausweichen(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = kampfstand(f, t, m), h = hb(f);
  const r = glocke(t, 0, 0.3, 0.5, 1.0);
  const weg = -0.38 * rl(f) * r;
  p.dx += weg;
  fuesse(f, p, weg, 0.25 * bogen(t, 0.02, 0.42));
  p.dy += 0.16 * h * bogen(t, 0, 0.45);
  p.wende += 0.3 * r;
  neigen(f, p, 7 * r);
  hals(f, p, 10 * r, -6 * r);
  blick(f, p, 8, r);
  schwanz(f, p, -6 * r, -4 * r);
  p.fluegelInnen -= grad(10) * r;
  return p;
}

function schweifhieb(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = kampfstand(f, t, m);
  const w = glocke(t, 0.02, 0.44, 0.92, 1.36);
  p.wende += w;
  const weg = -0.2 * rl(f) * w;
  p.dx += weg;
  fuesse(f, p, weg, 0.15 * (bogen(t, 0.02, 0.3) + bogen(t, 0.95, 1.25)));
  // Schwanz: erst hoch gebogen, dann peitscht er gestreckt nach vorn unten (Höhepunkt 0,7 s)
  const hoch = glocke(t, 0.25, 0.5, 0.55, 0.68), schlag = glocke(t, 0.55, 0.7, 0.8, 1.1);
  schwanz(f, p, -12 * hoch, -26 * hoch, profil(f).schweifRuhig * 0.5);
  schwanz(f, p, -12 * schlag, 3 * schlag, profil(f).schweifRuhig * 0.5);
  p.spitze += grad(-20) * hoch + grad(25) * schlag;
  neigen(f, p, -5 * schlag);
  hals(f, p, 8 * w, 0);
  return p;
}

/** Kopfwinkel, um den die Flamme beim Odem gesenkt bzw. gehoben wird, damit sie waagrecht auf den Gegner zielt. */
const ODEM_ZIEL = new WeakMap<Gliederfigur, number>();
function odemZiel(f: Gliederfigur): number {
  let w = ODEM_ZIEL.get(f);
  if (w === undefined) {
    const p = odemOhneZiel(f, 0.9, OHNE_MORPHS);
    const zunge = flammenUmrisse(f, loese(f, p))[0];
    w = 0;
    if (zunge && zunge.length > 2) {
      const wurzel = zunge[0]!, mitte = zunge[Math.floor(zunge.length / 4)]!;
      w = -Math.atan2(mitte[1] - wurzel[1], mitte[0] - wurzel[0]) - grad(2);
    }
    ODEM_ZIEL.set(f, w);
  }
  return w;
}

function odemOhneZiel(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = kampfstand(f, t, m);
  const ein = glocke(t, 0, 0.3, 0.32, 0.45), spuck = glocke(t, 0.38, 0.5, 1.3, 1.6);
  p.kopf += grad(16) * ein;
  hals(f, p, 6 * ein - 6 * spuck, 4 * ein - 2 * spuck);
  neigen(f, p, 4 * ein - 2 * spuck);
  p.atem += m.atmen ? 0.07 * ein : 0;
  p.dx += 0.05 * rl(f) * spuck;
  fuesse(f, p, 0.05 * rl(f) * spuck, 0, vorderfuss(f));
  p.kiefer = kieferMaximum(f) * Math.max(0.25 * ein, spuck);
  p.feuer = spuck;
  p.flackern = Math.floor(t * 12);
  if (spuck > 0.3) p.augenZu = 0;
  return p;
}

function odem(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = odemOhneZiel(f, t, m);
  p.kopf += odemZiel(f) * glocke(t, 0.38, 0.5, 1.3, 1.6);
  return p;
}

function getroffen(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = kampfstand(f, t, m), h = hb(f);
  const z = bogen(t, 0, 0.3), rueck = glocke(t, 0, 0.25, 0.45, 1.2);
  const weg = -0.18 * rl(f) * rueck;
  p.dx += weg;
  fuesse(f, p, weg, 0.18 * bogen(t, 0.02, 0.3));
  p.dy += 0.06 * h * z;
  neigen(f, p, 9 * z);
  hals(f, p, 12 * z, 6 * z);
  p.kopf += grad(20) * z;
  p.fluegelInnen -= grad(14) * z;
  p.fluegelHand -= grad(22) * z;
  schwanz(f, p, 4 * z, 8 * z);
  if (z > 0.35) p.augenZu = 1;
  return p;
}

/** Verbeugung ohne Hals: Rumpf gesenkt und vorgeneigt, Flügel angelegt (Anteil e). */
function verbeugenRumpf(f: Gliederfigur, p: Stellung, e: number): void {
  const h = hb(f), pr = profil(f);
  senken(f, p, 0.14 * e);
  neigen(f, p, -6 * e);
  vorderleib(f, p, -pr.vorderleib * e);
  p.fluegelInnen += grad(18) * e;
  p.fluegelHand += grad(40) * e;
  schwanz(f, p, 3 * e, 5 * e);
  f.beine.forEach((r, i) => (p.fuss[i]!.dx += (r.bein.vorne ? 0.1 : 0) * h * e));
}

/** Anteil, um den sich der Kopf beim Verbeugen zurückdreht (die Schnauze zeigt schräg nach unten). */
const VERBEUGEN_KOPF = 0.55;
/** Halswinkel der Verbeugung: Die Schnauze kommt bis eine halbe Kopfhöhe über den Boden (gesucht an genau der Endhaltung). */
const VERBEUGUNG = new WeakMap<Gliederfigur, number>();
function verbeugung(f: Gliederfigur): number {
  let w = VERBEUGUNG.get(f);
  if (w === undefined) {
    const basis = kampfstand(f, 0, OHNE_MORPHS);
    w = schnauzeAufHoehe(f, f.aussehen.kopfHoehe * 0.5, (x) => {
      const p = mische(basis, basis, 0);
      verbeugen(f, p, x, 1);
      return p;
    });
    VERBEUGUNG.set(f, w);
  }
  return w;
}

/**
 * Aus der Kampfhaltung `p` verbeugen, Anteil `e`: Der Hals beugt sich wie beim Fressen aus der Ruhelage um `w · e`
 * (nur bis knapp über den Boden), der Kopf dreht anteilig zurück, dann senken sich Rumpf und Flügel.
 */
function verbeugen(f: Gliederfigur, p: Stellung, w: number, e: number): void {
  const q = ruheStellung(f);
  halsBeugen(f, q, w * e);
  p.vorn = p.vorn.map((x, j) => x * (1 - e) + (q.vorn[j] ?? 0));
  p.kopf = p.kopf * (1 - e) + w * e * VERBEUGEN_KOPF;
  verbeugenRumpf(f, p, e);
}

function aufgeben(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = kampfstand(f, t, m);
  verbeugen(f, p, verbeugung(f), weich(t / 1.3));
  if (t > 1.1) p.augenZu = 1;
  return p;
}

/** Rumpf sinkt erschöpft zu Boden, Flügel falten sich an, Schwanz ruht (K.-o.-Endhaltung, ADR 0036). */
function niedersinkenRumpf(f: Gliederfigur, p: Stellung, e: number): void {
  const h = hb(f), pr = profil(f);
  senken(f, p, 0.42 * e);
  neigen(f, p, -10 * e);
  vorderleib(f, p, -pr.vorderleib * 1.1 * e);
  p.fluegelInnen += grad(22) * e;
  p.fluegelHand += grad(52) * e;
  schwanz(f, p, 5 * e, 7 * e);
  f.beine.forEach((r, i) => (p.fuss[i]!.dx += (r.bein.vorne ? 0.14 : -0.06) * h * e));
}

const NIEDERSINKEN_KOPF = 0.6;
const NIEDERSINKEN = new WeakMap<Gliederfigur, number>();
/** Halswinkel der K.-o.-Endhaltung: Die Schnauze ruht knapp über dem Boden (gesucht an genau dieser Endhaltung). */
function niedersinkenWinkel(f: Gliederfigur): number {
  let w = NIEDERSINKEN.get(f);
  if (w === undefined) {
    const basis = kampfstand(f, 0, OHNE_MORPHS);
    w = schnauzeAufHoehe(f, f.aussehen.kopfHoehe * 0.2, (x) => {
      const p = mische(basis, basis, 0);
      niedersinken(f, p, x, 1);
      return p;
    });
    NIEDERSINKEN.set(f, w);
  }
  return w;
}

/**
 * Aus der Kampfhaltung `p` zu Boden sinken, Anteil `e`: Die erhobene Kampfhaltung des Halses blendet aus, der Hals beugt
 * sich aus der Ruhelage um `w · e`, der Kopf dreht anteilig zurück, der Rumpf sinkt (darauf wirkt der Vorderleib auch
 * an den ersten Halsgliedern).
 */
function niedersinken(f: Gliederfigur, p: Stellung, w: number, e: number): void {
  const q = ruheStellung(f);
  halsBeugen(f, q, w * e);
  p.vorn = p.vorn.map((x, j) => x * (1 - e) + (q.vorn[j] ?? 0));
  p.kopf = p.kopf * (1 - e) + w * e * NIEDERSINKEN_KOPF;
  niedersinkenRumpf(f, p, e);
}

/** K.-o.-Endhaltung: Der besiegte Drache sinkt erschöpft zu Boden und legt den Kopf ab (schließt sanft die Augen). */
function niedergesunken(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = kampfstand(f, t, m);
  const e = weich(t / 1.5);
  niedersinken(f, p, niedersinkenWinkel(f), e);
  p.atem *= 1 - 0.5 * e;
  p.augenZu = Math.max(p.augenZu, weich((t - 0.7) / 0.6));
  return p;
}

function jubel(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = kampfstand(f, t, m), h = hb(f), pr = profil(f);
  const e = weich(t / 0.5);
  fuesse(f, p, 0, 0.2 * bogen(t, 0.1, 0.55));
  p.dy += 0.14 * h * bogen(t, 0.08, 0.6);
  neigen(f, p, pr.aufrichten * 0.8 * e);
  vorderleib(f, p, pr.vorderleib * e);
  hals(f, p, 14 * e, 4 * e);
  blick(f, p, 30, e);
  p.kiefer = kieferMaximum(f) * 0.8 * glocke(t, 0.3, 0.5, 0.9, 1.3);
  const faecheln = Math.sin((TAU * t) / 1.4);
  p.fluegelInnen -= grad(24 + 4 * faecheln) * e;
  p.fluegelHand -= grad(26) * e;
  schwanz(f, p, -5 * e, -8 * e);
  return p;
}

// ------------------------------------------------------------------ Tabelle

type KampfArt = 'stand' | 'ansage' | 'ausfuehrung';

export interface KampfBewegungDef {
  name: string;
  art: KampfArt;
  /** Ansage: Anlauf, danach gehalten; Ausführung: Dauer bis zurück in der Grundstellung (bzw. in der Schlussstellung). */
  dauer: number;
  /** Höhepunkt (Sekunden ab Beginn): Treffer, Flamme voll, weiteste Auslenkung. */
  hoehepunkt: number;
  /** Bleibt in der Schlussstellung (Aufgeben, Jubel) statt zur Grundstellung zurückzukehren. */
  bleibt: boolean;
  /** Dauer, über die die Bewegung gezeigt bzw. für ihre Grenzen abgetastet wird (Ansagen ein Stück gehalten). */
  schleife: number;
  /** Gewinnt diese Ausführung, folgt ihr ab hier (Sekunden ab Beginn) ein Konter (`schweifhieb`); sonst null. */
  konterAb: number | null;
  stellung: (f: Gliederfigur, t: number, m: Morphs, o: KampfOptionen) => Stellung;
}

/** Alle Bewegungen des Kampfs. */
export const KAMPF_BEWEGUNG = {
  kampfstand: { name: 'Grundstellung im Ring', art: 'stand', dauer: 2.4, hoehepunkt: 0, bleibt: true, schleife: 4.8, konterAb: null, stellung: kampfstand },
  ducken: { name: 'Ansage: duckt sich', art: 'ansage', dauer: KAMPF_ANLAUF, hoehepunkt: KAMPF_ANLAUF, bleibt: true, schleife: 3.6, konterAb: null, stellung: ansage('ducken') },
  zurueckweichen: { name: 'Ansage: weicht zurück', art: 'ansage', dauer: KAMPF_ANLAUF, hoehepunkt: KAMPF_ANLAUF, bleibt: true, schleife: 3.6, konterAb: null, stellung: ansage('zurueckweichen') },
  schweifHeben: { name: 'Ansage: hebt den Schweif', art: 'ansage', dauer: KAMPF_ANLAUF, hoehepunkt: KAMPF_ANLAUF, bleibt: true, schleife: 3.6, konterAb: null, stellung: ansage('schweifHeben') },
  luftholen: { name: 'Ansage: holt Luft', art: 'ansage', dauer: KAMPF_ANLAUF, hoehepunkt: KAMPF_ANLAUF, bleibt: true, schleife: 3.6, konterAb: null, stellung: ansage('luftholen') },
  vorstoss: { name: 'Vorstoß', art: 'ausfuehrung', dauer: 1.2, hoehepunkt: 0.52, bleibt: false, schleife: 1.6, konterAb: null, stellung: vorstoss },
  abwehr: { name: 'Abwehr', art: 'ausfuehrung', dauer: 1.4, hoehepunkt: 0.5, bleibt: false, schleife: 1.8, konterAb: null, stellung: (f, t, m) => abwehr(f, t, m) },
  ausweichen: { name: 'Ausweichen', art: 'ausfuehrung', dauer: 1.0, hoehepunkt: 0.45, bleibt: false, schleife: 1.4, konterAb: 0.55, stellung: (f, t, m) => ausweichen(f, t, m) },
  odem: { name: 'Odem', art: 'ausfuehrung', dauer: 1.8, hoehepunkt: 0.7, bleibt: false, schleife: 2.2, konterAb: null, stellung: (f, t, m) => odem(f, t, m) },
  schweifhieb: { name: 'Schweifhieb (Konter)', art: 'ausfuehrung', dauer: 1.4, hoehepunkt: 0.72, bleibt: false, schleife: 1.8, konterAb: null, stellung: (f, t, m) => schweifhieb(f, t, m) },
  getroffen: { name: 'Getroffen', art: 'ausfuehrung', dauer: 1.2, hoehepunkt: 0.12, bleibt: false, schleife: 1.6, konterAb: null, stellung: (f, t, m) => getroffen(f, t, m) },
  aufgeben: { name: 'Aufgeben (Verbeugen)', art: 'ausfuehrung', dauer: 1.6, hoehepunkt: 1.3, bleibt: true, schleife: 2.8, konterAb: null, stellung: (f, t, m) => aufgeben(f, t, m) },
  niedergesunken: { name: 'Niedergesunken (K. o.)', art: 'ausfuehrung', dauer: 1.8, hoehepunkt: 1.5, bleibt: true, schleife: 3.0, konterAb: null, stellung: (f, t, m) => niedergesunken(f, t, m) },
  jubel: { name: 'Jubel des Siegers', art: 'ausfuehrung', dauer: 1.6, hoehepunkt: 0.4, bleibt: true, schleife: 2.8, konterAb: null, stellung: (f, t, m) => jubel(f, t, m) },
} as const satisfies Record<KampfBewegung, KampfBewegungDef>;


/**
 * Stellung einer Bewegung des Kampfs zur Zeit t (Sekunden ab ihrem Beginn). Vor dem Beginn ist es die Grundstellung;
 * nach dem Ende einer Ausführung die Grundstellung, nach Aufgeben und Jubel deren Schlussstellung. Ein feines Zeichen
 * kommt bei Ansagen nach dem Anlauf dazu.
 */
export function kampfStellung(f: Gliederfigur, bewegung: KampfBewegung, t: number, o: KampfOptionen = {}): Stellung {
  const def: KampfBewegungDef = KAMPF_BEWEGUNG[bewegung];
  const m = o.morphe ?? ALLE_MORPHS;
  const u = Math.max(0, t);
  const p = def.art === 'ausfuehrung' && !def.bleibt && u >= def.dauer ? kampfstand(f, u, m) : def.stellung(f, u, m, o);
  if (o.fein) feinesZeichen(f, p, o.fein, t, def.art === 'ansage' ? weich((u - KAMPF_ANLAUF * 0.6) / 0.4) : 1);
  return p;
}

// ------------------------------------------------------------------ Folge eines Gangs

/** Ein Schritt einer Folge: Bewegung ab Zeitpunkt `ab` (Sekunden), mit feinem Zeichen. */
export interface KampfSchritt {
  bewegung: KampfBewegung;
  ab: number;
  fein?: KampfFeinZeichen | null;
}

export interface KampfFolgeOptionen {
  /** Vorstoß: Strecke bis zum Gegner (siehe `kampfPaar`). */
  weite?: number;
  /** Zeitpunkt (Sekunden der Folge), zu dem ein Band abreißt; ein Band, das schon fehlt, bekommt einen weit zurückliegenden. */
  abriss?: Partial<Record<BandOrt, number>>;
  morphe?: Morphs;
}

/** Überblendung zwischen zwei Schritten einer Folge (Sekunden). */
export const KAMPF_BLENDE = 0.22;

/**
 * Stellung in einer Folge von Schritten zur Zeit t: Jeder Schritt läuft ab seinem Beginn; in den ersten
 * `KAMPF_BLENDE` Sekunden eines Schritts läuft der vorige weiter und wird übergeblendet. Vor dem ersten Schritt steht die
 * Figur in der Grundstellung. Bänder reißen zu den Zeitpunkten in `abriss`.
 */
export function kampfFolge(f: Gliederfigur, schritte: readonly KampfSchritt[], t: number, o: KampfFolgeOptionen = {}): Stellung {
  const folge = [...schritte].sort((a, b) => a.ab - b.ab);
  let i = -1;
  while (i + 1 < folge.length && folge[i + 1]!.ab <= t) i++;
  const bei = (k: number): Stellung => {
    if (k < 0) return kampfStellung(f, 'kampfstand', t, { morphe: o.morphe });
    const s = folge[k]!;
    return kampfStellung(f, s.bewegung, t - s.ab, { weite: o.weite, fein: s.fein, morphe: o.morphe });
  };
  let p = bei(i);
  if (i >= 0 && t - folge[i]!.ab < KAMPF_BLENDE) p = mische(bei(i - 1), p, weich((t - folge[i]!.ab) / KAMPF_BLENDE));
  for (const ort of BAND_ORTE) {
    const ab = o.abriss?.[ort];
    if (ab !== undefined) p.band[ort] = Math.max(0, t - ab);
  }
  return p;
}

/** Ausgang eines Gangs aus Sicht einer Seite (entscheidet der Kern); `offen`: keiner reißt ein Band. */
export type GangAusgang = 'sieg' | 'niederlage' | 'offen';

export interface GangAngaben {
  /** Ansage und feines Zeichen, die diese Seite zeigt (bei einer Finte passen sie nicht zum Kommando). */
  zeichen: KampfZeichen;
  fein?: KampfFeinZeichen | null;
  kommando: KampfKommando;
  gegner: KampfKommando;
  ausgang: GangAusgang;
  /** Beginn der Ausführung (Sekunden der Folge); bis dahin wird die Ansage gehalten. */
  start: number;
}

/** Zeitpunkt des Treffers, wenn `sieger` gewinnt: Höhepunkt seiner Ausführung bzw. des Konters, der ihr folgt. */
function trefferZeit(sieger: KampfKommando, start: number): number {
  const konter = KAMPF_BEWEGUNG[sieger].konterAb;
  return konter === null ? start + KAMPF_BEWEGUNG[sieger].hoehepunkt : start + konter + KAMPF_BEWEGUNG.schweifhieb.hoehepunkt;
}

/**
 * Schritte eines Gangs für eine Seite: Ansage halten, ausführen; der Sieger kontert, wenn seine Ausführung es vorsieht
 * (Ausweichen → Schweifhieb), der Verlierer zuckt beim Treffer zurück. `treffer` ist für beide Seiten derselbe
 * Zeitpunkt (dann reißt das Band, `KampfFolgeOptionen.abriss`); null, wenn der Gang offen bleibt.
 */
export function kampfGang(g: GangAngaben): { schritte: KampfSchritt[]; treffer: number | null } {
  const schritte: KampfSchritt[] = [{ bewegung: g.zeichen, ab: 0, fein: g.fein ?? null }, { bewegung: g.kommando, ab: g.start }];
  switch (g.ausgang) {
    case 'offen':
      return { schritte, treffer: null };
    case 'sieg': {
      const konter = KAMPF_BEWEGUNG[g.kommando].konterAb;
      if (konter !== null) schritte.push({ bewegung: 'schweifhieb', ab: g.start + konter });
      return { schritte, treffer: trefferZeit(g.kommando, g.start) };
    }
    case 'niederlage': {
      const treffer = trefferZeit(g.gegner, g.start);
      schritte.push({ bewegung: 'getroffen', ab: treffer });
      return { schritte, treffer };
    }
    default: {
      const nie: never = g.ausgang;
      throw new Error(`unbekannter Ausgang ${String(nie)}`);
    }
  }
}

// ------------------------------------------------------------------ Maße für die App

/** Maße einer Figur im Ring (Welt-Einheiten der Figur, Blick nach rechts, Boden bei y = 0). */
export interface KampfMasse {
  /** Vorderster und hinterster Punkt in der Grundstellung. */
  vorn: number;
  hinten: number;
  /** Standfläche (x von … bis) der Füße bzw. des aufliegenden Leibes. */
  stand: readonly [number, number];
  /** Maul in der Grundstellung. */
  maul: Punkt;
  /** Vorderster Punkt beim Höhepunkt des Vorstoßes ohne Weite (Hals und Kopf gestreckt); dazu kommt die Weite. */
  stossOhneWeite: number;
  /** Spitze der Flamme beim Höhepunkt des Odems (x). */
  odem: number;
  /** Weiteste Stelle des Schwanzes zum Gegner hin beim Höhepunkt des Schweifhiebs (x). */
  schweifhieb: number;
  /** Vorderster Punkt beim Höhepunkt des Ausweichens (so weit ist die Figur aus der Linie). */
  ausweichen: number;
}

/** Grobe Umrisspunkte einer gelösten Stellung (Welt): Leibröhre, Kopf, Füße, Flügel, Schwanzspitze. */
function umrissPunkte(f: Gliederfigur, l: Loesung): Punkt[] {
  const aus: Punkt[] = [];
  const K = f.geo.koerper;
  for (let i = 0; i < K.mitte.length; i += 2) {
    const M = l.lage[f.stelleTeil[i]!]!;
    aus.push(auf(M, K.oben[i]!), auf(M, K.unten[i]!));
  }
  for (const q of f.geo.kopf.umriss) aus.push(auf(l.lage[f.kopf]!, q));
  for (const r of f.beine) for (const q of [r.bein.zehe, r.bein.fuss]) aus.push(auf(l.lage[r.fuss]!, q));
  for (const r of f.fluegel) for (const q of r.fluegel.F) aus.push(auf(l.lage[r.hand >= 0 ? r.hand : r.innen]!, q));
  const e = schwanzEnde(f);
  aus.push(auf(l.lage[e.teil]!, e.p));
  return aus;
}

const MASSE = new WeakMap<Gliederfigur, KampfMasse>();
const STILL: KampfOptionen = { morphe: OHNE_MORPHS };

/** Maße der Figur im Ring (einmal je Figur berechnet). */
export function kampfMasse(f: Gliederfigur): KampfMasse {
  let m = MASSE.get(f);
  if (!m) {
    const xs = (b: KampfBewegung, t: number, o: KampfOptionen = STILL): number[] => umrissPunkte(f, loese(f, kampfStellung(f, b, t, o))).map((q) => q[0]);
    const stand = xs('kampfstand', 0);
    const l = loese(f, kampfStellung(f, 'odem', KAMPF_BEWEGUNG.odem.hoehepunkt, STILL));
    const flamme = flammenUmrisse(f, l).flat();
    const maulL = loese(f, kampfStellung(f, 'kampfstand', 0, STILL));
    const k = f.kiefer?.lage.maullinie;
    const maul = k && k.length > 0 ? auf(maulL.lage[f.kopf]!, k[k.length - 1]!) : auf(maulL.lage[f.kopf]!, f.schnauze);
    const schwanzSpitze = (t: number): number => {
      const ls = loese(f, kampfStellung(f, 'schweifhieb', t, STILL));
      const e = schwanzEnde(f), ende = auf(ls.lage[e.teil]!, e.p);
      return ende[0];
    };
    m = {
      vorn: Math.max(...stand), hinten: Math.min(...stand),
      stand: [f.geo.boden.von, f.geo.boden.bis],
      maul,
      stossOhneWeite: Math.max(...xs('vorstoss', KAMPF_BEWEGUNG.vorstoss.hoehepunkt, { ...STILL, weite: 0 })),
      odem: flamme.length > 0 ? Math.max(...flamme.map((q) => q[0])) : maul[0],
      schweifhieb: Math.max(schwanzSpitze(KAMPF_BEWEGUNG.schweifhieb.hoehepunkt), ...xs('schweifhieb', KAMPF_BEWEGUNG.schweifhieb.hoehepunkt)),
      ausweichen: Math.max(...xs('ausweichen', KAMPF_BEWEGUNG.ausweichen.hoehepunkt)),
    };
    MASSE.set(f, m);
  }
  return m;
}

/** Aufstellung zweier Figuren im Ring, beide im selben Maßstab (Welt-Einheiten). */
export interface KampfPaar {
  /**
   * Abstand der Weltursprünge: Die linke Figur steht bei x = 0 mit Blick nach rechts, die rechte gespiegelt bei
   * x = `abstand` (dort mit `weltAbbildung(…, gespiegelt = true)` zeichnen).
   */
  abstand: number;
  /** Lücke zwischen den Vorderseiten in der Grundstellung. */
  luecke: number;
  /** Weite des Vorstoßes je Figur (für `kampfStellung`/`kampfFolge`): der Stoß endet an der Brust des Gegners. */
  weite: [number, number];
}

/**
 * Stellt zwei Figuren so auf, dass der Odem des kürzeren Drachen den Gegner erreicht und jeder Vorstoß bis an den
 * Gegner reicht: Die Lücke ist 85 % der kürzeren Flamme.
 */
export function kampfPaar(links: Gliederfigur, rechts: Gliederfigur): KampfPaar {
  const a = kampfMasse(links), b = kampfMasse(rechts);
  const flamme = Math.min(a.odem - a.vorn, b.odem - b.vorn);
  const luecke = 0.85 * flamme;
  const abstand = a.vorn + luecke + b.vorn;
  // Stoß bis eine Viertel-Kopflänge hinter die Vorderseite des Gegners
  const weite = (m: KampfMasse, g: Gliederfigur): number => Math.max(0, m.vorn + luecke + 0.25 * g.aussehen.kopfLaenge - m.stossOhneWeite);
  return { abstand, luecke, weite: [weite(a, rechts), weite(b, links)] };
}
