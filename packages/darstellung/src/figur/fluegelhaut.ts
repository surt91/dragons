/**
 * Flügelhaut (Taskliste Feinschliff, F5): Der Innenteil eines Flügels (Arm und innere Membran) ist ein Bild, dessen
 * hinterer Rand am Rücken bleibt, während sich Arm und Hand bewegen. Starr am Innenglied schwang der hintere
 * Membranansatz `B` beim Anlegen, im Kampf und beim Abschlag vom Rumpf weg (durch Bauch oder Schulter).
 *
 * Aufbau: ein Fächer um das Schultergelenk R, dessen Keile ihre Spitze in R haben und bis über den Rand aller
 * Schnittformen reichen. Der Winkel φ wird von der Richtung R→B aus zur Membran hin gemessen:
 * - φ ≤ 0 (Rand am Rücken und die Wölbung in den Rumpf): fest am Rumpf;
 * - von B bis zum letzten Finger: weich vom Rumpf zum Innenglied überblendet (lineares Skinning);
 * - letzter Finger bis über den Ellbogen hinaus (Arm, Lasche unter der Hand): starr am Innenglied, passend zur Hand;
 * - auf der Rückseite der Schulter (nur die runde Gelenkkappe) zurück zum Rumpf, damit der Fächer ringsum stetig ist.
 * Weil Rumpf und Innenglied R auf denselben Punkt bringen, bleibt die gemeinsame Spitze dort.
 */
import type { Fluegel } from '../geometrie/typen.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import type { Form } from './gliederung.ts';
import type { NetzEcke } from './haut.ts';

const GRAD = Math.PI / 180;
/** Größter Winkel je Keil, wo der Fächer starr ist bzw. überblendet (rad). */
const KEIL_STARR = 60 * GRAD, KEIL_BLENDE = 8 * GRAD;
/** Spielraum des Fächers über die äußersten Schnittformen hinaus (rad). */
const SAUM = 12 * GRAD;

const glatt = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const formPunkte = (f: Form): { p: Punkt; r: number }[] =>
  f.art === 'vieleck' ? f.punkte.map((p) => ({ p, r: f.aufblasen }))
    : f.art === 'kreis' ? [{ p: f.mitte, r: f.radius }]
      : [{ p: f.a, r: f.ra }, { p: f.b, r: f.rb }];

/** Punkte auf den Rändern der Schnittformen (Vieleckkanten unterteilt, Kapseln und Kreise ringsum), je mit Saum. */
function randProben(formen: readonly Form[]): { p: Punkt; r: number }[] {
  const aus: { p: Punkt; r: number }[] = [];
  const ring = (m: Punkt, r: number): void => {
    for (let k = 0; k < 12; k++) aus.push({ p: [m[0] + r * Math.cos((k * Math.PI) / 6), m[1] + r * Math.sin((k * Math.PI) / 6)], r: 0 });
  };
  for (const f of formen) {
    if (f.art === 'kreis') ring(f.mitte, f.radius);
    else if (f.art === 'kapsel') {
      for (let k = 0; k <= 8; k++) { const u = k / 8; ring([f.a[0] + (f.b[0] - f.a[0]) * u, f.a[1] + (f.b[1] - f.a[1]) * u], f.ra + (f.rb - f.ra) * u); }
    } else {
      f.punkte.forEach((a, i) => {
        const b = f.punkte[(i + 1) % f.punkte.length]!;
        for (let k = 0; k < 6; k++) aus.push({ p: [a[0] + ((b[0] - a[0]) * k) / 6, a[1] + ((b[1] - a[1]) * k) / 6], r: f.aufblasen });
      });
    }
  }
  return aus;
}

/**
 * Netz der Flügelhaut. `formen`: Schnittformen des Innenteils; `rumpf`, `innen`: Glieder (Index in `teile`), an
 * denen der Rücken bzw. Arm hängen.
 */
export function fluegelhaut(f: Pick<Fluegel, 'R' | 'B' | 'F'>, formen: readonly Form[], rumpf: number, innen: number): NetzEcke[] {
  const R = f.R, letzter = f.F[f.F.length - 1]!;
  const winkel = (p: Punkt): number => Math.atan2(p[1] - R[1], p[0] - R[0]);
  const wB = winkel(f.B);
  const roh = (p: Punkt): number => { const d = winkel(p) - wB; return Math.atan2(Math.sin(d), Math.cos(d)); };
  // zur Membran hin positiv
  const sinn = roh(letzter) >= 0 ? 1 : -1;
  const phi = (p: Punkt): number => sinn * roh(p);
  // Winkelbereich der Schnittformen; Punkte dicht an R (Gelenkkappe) liegen im ringsum laufenden Fächer
  let vorn = Math.max(phi(letzter), 1e-3), hinten = 0;
  for (const fo of formen) for (const { p, r } of formPunkte(fo)) {
    const d = Math.hypot(p[0] - R[0], p[1] - R[1]);
    if (d <= r + 1e-6) continue;
    const a = phi(p), breit = Math.asin(Math.min(1, r / d));
    vorn = Math.max(vorn, a + breit);
    if (a < Math.PI / 2) hinten = Math.min(hinten, a - breit);
  }
  const blende = phi(letzter);
  vorn = Math.min(vorn + SAUM, Math.PI * 1.25);
  hinten = Math.max(hinten - SAUM, -Math.PI / 2);
  // Abschnitte [von, bis, w(von), w(bis), größter Keil] zur Membran hin, ringsum geschlossen
  const abschnitte: [number, number, number, number, number][] = [
    [hinten, 0, 0, 0, KEIL_STARR],
    [0, blende, 0, 1, KEIL_BLENDE],
    [blende, vorn, 1, 1, KEIL_STARR],
    [vorn, hinten + 2 * Math.PI, 1, 0, KEIL_STARR],
  ];
  // Strahlen des Fächers: Winkel und Gewicht
  const strahlen: { a: number; w: number }[] = [];
  for (const [von, bis, w0, w1, keil] of abschnitte) {
    if (bis <= von) continue;
    const n = Math.max(1, Math.ceil((bis - von) / keil)), schritt = (bis - von) / n;
    for (let k = strahlen.length === 0 ? 0 : 1; k <= n; k++) strahlen.push({ a: von + k * schritt, w: w0 + (w1 - w0) * glatt(k / n) });
  }
  // Jeder Keil reicht nur so weit wie die Schnittformen in seinem Winkelbereich: Die Keile hinter der Schulter tragen
  // nur die Gelenkkappe, und jedes Stück kostet beim Zeichnen so viel wie die Fläche seines Ausschnitts.
  const reicht = new Array<number>(strahlen.length - 1).fill(0);
  for (const { p, r } of randProben(formen)) {
    let a = phi(p);
    if (a < hinten) a += 2 * Math.PI;
    const d = Math.hypot(p[0] - R[0], p[1] - R[1]) + r;
    for (let k = 0; k < reicht.length; k++) {
      const breit = d > 1e-6 ? Math.asin(Math.min(1, r / d)) : Math.PI;
      if (a + breit >= strahlen[k]!.a && a - breit <= strahlen[k + 1]!.a) reicht[k] = Math.max(reicht[k]!, d);
    }
  }
  const netz: NetzEcke[] = strahlen.map(({ a, w }, k) => {
    const keil = Math.max(k > 0 ? a - strahlen[k - 1]!.a : 0, k + 1 < strahlen.length ? strahlen[k + 1]!.a - a : 0);
    // Die Sehne jedes Keils liegt außerhalb seiner Schnittformen
    const radius = (Math.max(reicht[k - 1] ?? 0, reicht[k] ?? 0, 1) * 1.05) / Math.cos(keil / 2) + 1;
    const richtung = wB + sinn * a;
    return { teil: rumpf, nachbar: innen, w, oben: R, unten: [R[0] + Math.cos(richtung) * radius, R[1] + Math.sin(richtung) * radius] };
  });
  return netz;
}
