/**
 * Rechnung des Steuerknüppels unter dem Finger (ADR 0066), ohne Oberfläche: Der Knüppel steht, wo der Finger aufsetzt;
 * danach zählt nur, wie weit er von dort weggeschoben wird. Alle Maße in Bildschirmpunkten, denn sie gelten dem Daumen.
 */

export interface Punkt {
  readonly x: number;
  readonly y: number;
}

/** `senkrecht`: stufenlos nach oben und unten. `kreuz`: eine von vier Richtungen. `frei`: stufenlos in jede Richtung. */
export type KnueppelArt = 'senkrecht' | 'kreuz' | 'frei';

export const RICHTUNGEN = ['hoch', 'rechts', 'runter', 'links'] as const;
export type Richtung = (typeof RICHTUNGEN)[number];

export const KNUEPPEL = {
  /** Voller Ausschlag. Weiter draußen kommt die Mitte mit, damit Umkehren sofort wirkt. */
  weg: 40,
  /** So weit darf ein ruhender Daumen wackeln. */
  ruhe: 6,
  /** Kreuz: ab hier gilt eine Richtung, darunter ist sie wieder frei. */
  an: 20,
  aus: 12,
  /** Kreuz: So viel deutlicher muss eine neue Richtung sein, sonst flattert es auf der Diagonalen. */
  deutlicher: 1.3,
  /** Frei: So stark ist die Mitte gespreizt, damit kleine Ausschläge fein zielen (1 = gleichmäßig). */
  feinheit: 1.7,
} as const;

/** Auslenkung des Fingers und die Mitte, die er bei zu weitem Weg hinter sich herzieht. */
export function auslenken(mitte: Punkt, finger: Punkt, art: KnueppelArt): { readonly mitte: Punkt; readonly weg: Punkt } {
  const dx = art === 'senkrecht' ? 0 : finger.x - mitte.x;
  const dy = finger.y - mitte.y;
  const laenge = Math.hypot(dx, dy);
  if (laenge <= KNUEPPEL.weg) return { mitte, weg: { x: dx, y: dy } };
  const f = KNUEPPEL.weg / laenge;
  const weg = { x: dx * f, y: dy * f };
  return { mitte: { x: mitte.x + dx - weg.x, y: mitte.y + dy - weg.y }, weg };
}

/** Ausschlag nach unten (+1) oder oben (−1), stufenlos; um die Mitte herum 0. */
export function ausschlag(weg: Punkt): number {
  const ueber = Math.max(0, Math.abs(weg.y) - KNUEPPEL.ruhe) / (KNUEPPEL.weg - KNUEPPEL.ruhe);
  return ueber === 0 ? 0 : Math.sign(weg.y) * Math.min(1, ueber);
}

/** Schub in jede Richtung, Länge 0 bis 1: um die Mitte herum 0, dann erst sacht und außen voll. */
export function schub(weg: Punkt): Punkt {
  const laenge = Math.hypot(weg.x, weg.y);
  const ueber = Math.min(1, Math.max(0, laenge - KNUEPPEL.ruhe) / (KNUEPPEL.weg - KNUEPPEL.ruhe));
  if (ueber === 0) return { x: 0, y: 0 };
  const f = ueber ** KNUEPPEL.feinheit / laenge;
  return { x: weg.x * f, y: weg.y * f };
}

/** Die Richtung, in die ein Weg am ehesten zeigt; `null` ohne Weg. */
export function hauptrichtung({ x, y }: Punkt): Richtung | null {
  if (x === 0 && y === 0) return null;
  return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'rechts' : 'links') : y > 0 ? 'runter' : 'hoch';
}

/** Gewählte Richtung im Kreuz; `bisher` hält sie fest, bis der Finger zurück ist oder deutlich woanders hin zeigt. */
export function richtungAus(weg: Punkt, bisher: Richtung | null): Richtung | null {
  const laenge = Math.hypot(weg.x, weg.y);
  if (laenge < (bisher ? KNUEPPEL.aus : KNUEPPEL.an)) return null;
  const x = Math.abs(weg.x), y = Math.abs(weg.y);
  const neu = hauptrichtung(weg);
  return bisher && neu !== bisher && Math.max(x, y) < KNUEPPEL.deutlicher * Math.min(x, y) ? bisher : neu;
}
