/**
 * Gezeichnete Teile der feinen Zeichen des Kampfs, die ein Gelenk allein nicht deutlich genug macht, alle als
 * ausgeschnittene Papierformen mit Tuschekante wie Flamme und Bänder:
 *
 * - Nüstern glühen: weiche Glut, ein Funke und zwei Rauchkringel an der Schnauze.
 * - Krallen graben: ein Wall aufgeschobenen Sandes vor den Zehen, Klümpchen fliegen im Bogen nach hinten.
 * - Schuppen sträuben sich: eine Reihe aufgestellter Schuppen in der Farbe des Drachen entlang Hals und Rücken (dazu
 *   hebt sich der Kamm, stellung.ts).
 * - Schweifspitze zuckt: kurze Zitterstriche beiderseits der Spitze (dazu schlägt sie am Gelenk, kampf.ts).
 *
 * Alles in Welt-Koordinaten; gezeichnet wird mit der Abbildung der Figur.
 */
import { hslCss } from '../farbe.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import { grabendeFuesse, schwanzEnde } from './bewegung-hilfen.ts';
import type { Gliederfigur } from './gliederung.ts';
import { KAMPF_FEINE_ZEICHEN, type KampfFeinZeichen } from './kampf-namen.ts';
import { hautAbbildung } from './haut.ts';
import { type Mat, auf } from './matrix.ts';
import type { Loesung } from './stellung.ts';

const TUSCHE = 'rgba(60, 34, 12, 0.85)';
const SAND = ['#c39a58', '#a97f43', '#d8b77a'] as const;

/** Nüstern in der Ruhelage: oben auf der Schnauze, kurz hinter ihrer Spitze. */
const NUESTERN = new WeakMap<Gliederfigur, Punkt>();
function nuesternRuhe(f: Gliederfigur): Punkt {
  let p = NUESTERN.get(f);
  if (!p) {
    const L = f.aussehen.kopfLaenge, s = f.schnauze;
    const vorn = f.geo.kopf.umriss.filter((q) => q[0] > s[0] - 0.14 * L);
    const oben = vorn.reduce((m, q) => (q[1] > m[1] ? q : m), s);
    p = [oben[0] - 0.02 * L, oben[1] - 0.05 * f.aussehen.kopfHoehe];
    NUESTERN.set(f, p);
  }
  return p;
}

/** Pseudozufall 0 … 1 aus zwei ganzen Zahlen. */
function rausch(i: number, k: number): number {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function pfad(ctx: CanvasRenderingContext2D, V: Mat, punkte: readonly Punkt[], zu = true): void {
  ctx.beginPath();
  punkte.forEach((q, j) => {
    const z = auf(V, q);
    if (j === 0) ctx.moveTo(z[0], z[1]);
    else ctx.lineTo(z[0], z[1]);
  });
  if (zu) ctx.closePath();
}

/** Länge, an der sich die Größe der Zeichen ausrichtet: die Kopflänge, aber nicht kleiner als 45 % des Rumpfes. */
const mass = (f: Gliederfigur): number => Math.max(f.aussehen.kopfLaenge, f.aussehen.rumpfLaenge * 0.45);

/** Größen der Zeichen (Anteile von `mass`); Zeichnen und Grenzen lesen beide hier. */
const GROESSE = {
  /** Radius der Glut; Rauch steigt bis `rauch` über die Nüster. */
  glut: 0.3, rauch: 0.6,
  /** Wall vor den Krallen; Klümpchen fliegen bis `weit[0] + weit[1]` nach hinten und `hoch[0] + hoch[1]` hoch. */
  wall: 0.3, wallHoch: 0.09, weit: [0.45, 0.35], hoch: [0.25, 0.25], klumpen: 0.085,
  /** Höhe einer gesträubten Schuppe (Grund und Staffelung) und halbe Breite. */
  schuppe: [0.16, 0.04], schuppeBreit: 0.06,
  /** Zitterstriche: innerer Radius und Abstand des äußeren, als Anteil von `zittern`. */
  zittern: 0.32, zitterRing: [0.9, 0.45],
} as const;

// ------------------------------------------------------------------ Nüstern

function zeichneNuestern(ctx: CanvasRenderingContext2D, f: Gliederfigur, l: Loesung, V: Mat, s: number): void {
  const m = auf(l.lage[f.kopf]!, nuesternRuhe(f));
  const L = mass(f), massstab = Math.hypot(V[0], V[1]);
  const flacker = 0.85 + 0.15 * rausch(l.flackern, 7);
  const z = auf(V, m), r = L * GROESSE.glut * (0.7 + 0.3 * s) * flacker * massstab;
  ctx.save();
  const g = ctx.createRadialGradient(z[0], z[1], 0, z[0], z[1], r);
  g.addColorStop(0, `rgba(255, 246, 180, ${s})`);
  g.addColorStop(0.3, `rgba(255, 160, 40, ${0.85 * s})`);
  g.addColorStop(0.65, `rgba(235, 90, 25, ${0.35 * s})`);
  g.addColorStop(1, 'rgba(220, 60, 20, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(z[0], z[1], r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(0.5, massstab * 0.25);
  ctx.strokeStyle = TUSCHE;
  // Funke an der Nüster und zwei kleine, die aufsteigen
  const funke = (c: Punkt, k: number, dreh: number): void => {
    const pts: Punkt[] = Array.from({ length: 10 }, (_, i) => {
      const w = (i / 10) * Math.PI * 2 + dreh, rr = i % 2 === 0 ? k : k * 0.42;
      return [c[0] + Math.cos(w) * rr, c[1] + Math.sin(w) * rr];
    });
    pfad(ctx, V, pts);
    ctx.fillStyle = '#ffd04a';
    ctx.fill();
    ctx.stroke();
  };
  ctx.globalAlpha = Math.min(1, 0.3 + s);
  funke(m, L * 0.07 * (0.6 + 0.4 * s), l.flackern * 0.7);
  for (let i = 0; i < 2; i++) {
    const u = ((l.flackern / 9 + i * 0.5) % 1 + 1) % 1;
    ctx.globalAlpha = s * (1 - u);
    funke([m[0] + L * (0.05 + 0.08 * u) * (i ? 1 : -0.4), m[1] + L * (0.08 + 0.3 * u)], L * 0.035, i + u * 4);
  }
  // Rauch: zwei Kringel, die nach oben steigen und vergehen
  for (let i = 0; i < 2; i++) {
    const u = ((l.flackern / 12 + i * 0.5) % 1 + 1) % 1;
    const q: Punkt = [m[0] - L * (0.04 + 0.12 * u) + Math.sin(u * 7 + i) * L * 0.03, m[1] + L * (0.1 + 0.4 * u)];
    const zq = auf(V, q);
    ctx.globalAlpha = s * 0.5 * (1 - u);
    ctx.fillStyle = 'rgb(96, 86, 80)';
    ctx.beginPath();
    ctx.arc(zq[0], zq[1], Math.max(0.8, L * (0.04 + 0.05 * u) * massstab), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ Krallen

function zeichneSand(ctx: CanvasRenderingContext2D, f: Gliederfigur, l: Loesung, V: Mat, s: number): void {
  const L = mass(f), massstab = Math.hypot(V[0], V[1]);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(0.5, massstab * 0.25);
  ctx.strokeStyle = TUSCHE;
  grabendeFuesse(f).forEach((r, nr) => {
    const zeh = auf(l.lage[r.fuss]!, r.bein.zehe);
    const x0 = zeh[0];
    // Wall aus aufgeschobenem Sand hinter den Krallen, mit Furche
    const w = L * GROESSE.wall * s, h = L * GROESSE.wallHoch * s;
    pfad(ctx, V, [[x0 - w * 1.1, 0], [x0 - w * 0.7, h * 0.8], [x0 - w * 0.3, h], [x0, h * 0.55], [x0 + w * 0.3, 0]]);
    ctx.globalAlpha = Math.min(1, s * 1.5);
    ctx.fillStyle = SAND[0];
    ctx.fill();
    ctx.stroke();
    pfad(ctx, V, [[x0 - w * 0.75, h * 0.35], [x0 - w * 0.15, h * 0.42]], false);
    ctx.stroke();
    // Klümpchen im Bogen nach hinten
    for (let i = 0; i < 7; i++) {
      const u = ((l.flackern / 8 + i / 7 + nr * 0.13) % 1 + 1) % 1;
      const weit = L * (GROESSE.weit[0] + GROESSE.weit[1] * rausch(i, nr)), hoch = L * (GROESSE.hoch[0] + GROESSE.hoch[1] * rausch(i + 9, nr));
      const c: Punkt = [x0 - L * 0.05 - weit * u, h * 0.6 + 4 * hoch * u * (1 - u)];
      const g = L * GROESSE.klumpen * (0.6 + 0.4 * rausch(i + 3, nr)) * (0.6 + 0.4 * s);
      const brocken: Punkt[] = Array.from({ length: 5 }, (_, j) => {
        const a = (j / 5) * Math.PI * 2 + i, rr = g * (0.7 + 0.5 * rausch(i * 5 + j, nr + 1));
        return [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr];
      });
      pfad(ctx, V, brocken);
      ctx.globalAlpha = s * (u < 0.85 ? 1 : (1 - u) / 0.15);
      ctx.fillStyle = SAND[(i + nr) % SAND.length]!;
      ctx.fill();
      ctx.stroke();
    }
  });
  ctx.restore();
}

// ------------------------------------------------------------------ Schuppen

/** Stützstellen, an denen sich Schuppen aufstellen: vom Hals über den Rücken bis zur Hüfte, etwa jede dritte. */
const SCHUPPEN = new WeakMap<Gliederfigur, number[]>();
function schuppenStellen(f: Gliederfigur): number[] {
  let st = SCHUPPEN.get(f);
  if (!st) {
    const K = f.geo.koerper, n = K.mitte.length, iH = f.geo.index.huefte;
    const ende = Math.round(iH + (n - 1 - iH) * 0.88);
    const schritt = Math.max(1, Math.round((ende - iH) / 14));
    st = [];
    for (let i = iH; i <= ende; i += schritt) st.push(i);
    SCHUPPEN.set(f, st);
  }
  return st;
}

function zeichneSchuppen(ctx: CanvasRenderingContext2D, f: Gliederfigur, l: Loesung, V: Mat, s: number): void {
  const K = f.geo.koerper, L = mass(f), massstab = Math.hypot(V[0], V[1]);
  const farbe = f.aussehen.farbe;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(0.5, massstab * 0.22);
  ctx.strokeStyle = TUSCHE;
  // abgesetzt von der Leibfarbe: helle Drachen bekommen dunkle Schuppen, dunkle helle
  ctx.fillStyle = hslCss({ h: farbe.h, s: farbe.s, l: farbe.l > 0.45 ? farbe.l * 0.55 : Math.min(0.85, farbe.l * 1.5 + 0.22) });
  schuppenStellen(f).forEach((i, k) => {
    const M = hautAbbildung(f, l.zeichnen, i), b = K.oben[i]!, n = K.norm[i]!, t = K.tang[i]!;
    // gestaffelt, im Bildtakt leicht zitternd
    const h = L * (GROESSE.schuppe[0] + GROESSE.schuppe[1] * (k % 2)) * s * (0.92 + 0.08 * Math.sin(l.flackern * 2.1 + k)), w = L * GROESSE.schuppeBreit;
    const neig = 0.35;
    const spitze: Punkt = [b[0] + (n[0] - t[0] * neig) * h, b[1] + (n[1] - t[1] * neig) * h];
    const schuppe: Punkt[] = [
      [b[0] - n[0] * w * 0.4 - t[0] * w, b[1] - n[1] * w * 0.4 - t[1] * w], spitze,
      [b[0] - n[0] * w * 0.4 + t[0] * w, b[1] - n[1] * w * 0.4 + t[1] * w],
    ];
    pfad(ctx, V, schuppe.map((q) => auf(M, q)));
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();
}

// ------------------------------------------------------------------ Schweifspitze

function zeichneZittern(ctx: CanvasRenderingContext2D, f: Gliederfigur, l: Loesung, V: Mat, s: number): void {
  const e = schwanzEnde(f), m = auf(l.lage[e.teil]!, e.p);
  const L = mass(f) * GROESSE.zittern, massstab = Math.hypot(V[0], V[1]);
  ctx.save();
  ctx.strokeStyle = TUSCHE;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(0.8, massstab * 0.55);
  ctx.globalAlpha = Math.min(1, s * 1.2);
  // je Seite zwei kurze Bögen um die Spitze
  for (const seite of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const r = L * (GROESSE.zitterRing[0] + GROESSE.zitterRing[1] * k), a0 = seite > 0 ? -0.55 : Math.PI - 0.55;
      const pts: Punkt[] = Array.from({ length: 6 }, (_, i) => {
        const a = a0 + (i / 5) * 1.1;
        return [m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r];
      });
      pfad(ctx, V, pts, false);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------------ zusammen

interface GezeichnetesZeichen {
  /** Wo es liegt: auf dem Leib (gleich nach ihm gezeichnet) oder über der ganzen Figur. */
  ebene: 'leib' | 'oben';
  /** Ob es auch das Skelett zeigt (ohne Haut sträuben sich keine Schuppen). */
  amSkelett: boolean;
  zeichne: (ctx: CanvasRenderingContext2D, f: Gliederfigur, l: Loesung, V: Mat, s: number) => void;
  /** Punkte, die es höchstens erreicht (für die Grenzen der Figur). */
  punkte: (f: Gliederfigur, l: Loesung) => Punkt[];
}

/** Je feines Zeichen sein gezeichneter Teil. */
const GEZEICHNET = {
  nuestern: {
    ebene: 'oben', amSkelett: true, zeichne: zeichneNuestern,
    punkte: (f, l) => {
      const m = auf(l.lage[f.kopf]!, nuesternRuhe(f)), L = mass(f), r = L * GROESSE.glut;
      return [[m[0] - r, m[1] - r], [m[0] + r, m[1] + L * GROESSE.rauch]];
    },
  },
  krallen: {
    ebene: 'oben', amSkelett: true, zeichne: zeichneSand,
    punkte: (f, l) => grabendeFuesse(f).flatMap((r): Punkt[] => {
      const z = auf(l.lage[r.fuss]!, r.bein.zehe), L = mass(f);
      const weit = 0.05 + GROESSE.weit[0] + GROESSE.weit[1] + GROESSE.klumpen, hoch = GROESSE.wallHoch + GROESSE.hoch[0] + GROESSE.hoch[1] + GROESSE.klumpen;
      return [[z[0] - L * Math.max(weit, GROESSE.wall * 1.1), 0], [z[0] + L * GROESSE.wall * 0.3, L * hoch]];
    }),
  },
  schuppen: {
    ebene: 'leib', amSkelett: false, zeichne: zeichneSchuppen,
    punkte: (f, l) => schuppenStellen(f).flatMap((i): Punkt[] => {
      const q = auf(hautAbbildung(f, l.zeichnen, i), f.geo.koerper.oben[i]!), L = mass(f);
      const h = L * (GROESSE.schuppe[0] + GROESSE.schuppe[1]), b = L * GROESSE.schuppeBreit;
      return [[q[0] - h - b, q[1] - h - b], [q[0] + h + b, q[1] + h + b]];
    }),
  },
  schweifspitze: {
    ebene: 'oben', amSkelett: true, zeichne: zeichneZittern,
    punkte: (f, l) => {
      const e = schwanzEnde(f), m = auf(l.lage[e.teil]!, e.p), r = mass(f) * GROESSE.zittern * (GROESSE.zitterRing[0] + GROESSE.zitterRing[1]);
      return [[m[0] - r, m[1] - r], [m[0] + r, m[1] + r]];
    },
  },
} as const satisfies Record<KampfFeinZeichen, GezeichnetesZeichen>;

/** Ab dieser Stärke wird ein feines Zeichen gezeichnet. */
const SICHTBAR = 0.01;

/** Ob ein feines Zeichen an dieser Figur gezeichnet wird. */
function gezeigt(f: Gliederfigur, l: Loesung, z: KampfFeinZeichen): boolean {
  return l.fein[z] > SICHTBAR && (!f.skelett || (GEZEICHNET[z] as GezeichnetesZeichen).amSkelett);
}

/** Zeichnet die gezeichneten Teile der feinen Zeichen einer Ebene: `leib` gleich nach dem Leib, `oben` über der Figur. */
export function zeichneKampfzeichen(ctx: CanvasRenderingContext2D, f: Gliederfigur, l: Loesung, V: Mat, ebene: 'leib' | 'oben'): void {
  for (const z of KAMPF_FEINE_ZEICHEN) {
    const def: GezeichnetesZeichen = GEZEICHNET[z];
    if (def.ebene === ebene && gezeigt(f, l, z)) def.zeichne(ctx, f, l, V, Math.min(1, l.fein[z]));
  }
}

/** Punkte, die die gezeichneten Zeichen höchstens erreichen (für die Grenzen der Figur). */
export function kampfzeichenPunkte(f: Gliederfigur, l: Loesung): Punkt[] {
  return KAMPF_FEINE_ZEICHEN.flatMap((z) => (gezeigt(f, l, z) ? (GEZEICHNET[z] as GezeichnetesZeichen).punkte(f, l) : []));
}
