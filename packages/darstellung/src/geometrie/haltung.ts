/**
 * Haltungen, aus denen `bauen()` das Skelett legt: der Stand und der Flug (Phase 0 des Flügelschlags, Flügel oben). Die
 * Gliederfigur nimmt beide als Ausgangslage; jede weitere Haltung und jede Bewegung entsteht dort (figur/) und nutzt
 * dafür die Zyklen hier (Flügelschlag, Fußbahn). Flügellose Baupläne fliegen mit einer Körperwelle (Himmelsdrache, Lindwurm).
 */
import type { Aussehen } from '@drachen/kern';

/** Posen, aus denen `bauen()` einen ganzen Drachen legt. */
export type BauPose = 'stehend' | 'fliegend';

/** Alle Posen von `bauen()` in fester Reihenfolge. */
export const POSEN: readonly BauPose[] = ['stehend', 'fliegend'];

export interface BauOptionen {
  /** Haltung; Standard 'stehend'. */
  pose?: BauPose;
}

/** Wie die Beine gesetzt werden. */
export type BeinArt = 'stehen' | 'baumeln' | 'anziehen' | 'laufen';
/** Wie die Flügel gehalten werden: in der Bildebene gezeigt ('zeigen'), an den Rumpf gelegt ('angelegt') bzw. im Schlag ('schlag'). */
export type FluegelArt = 'zeigen' | 'angelegt' | 'schlag';

const bruch = (x: number): number => x - Math.floor(x);
const glatt = (x: number): number => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

/** Flügelstellung im Schlagzyklus: Hebung (Grad, + = oben) und Streckung (1 = ganz gestreckt). */
export interface Schlag {
  hebung: number;
  streckung: number;
  /** Mitwippen des Rumpfes (−1 … 1, + = oben). */
  wippen: number;
}

/** Anteil des Abschlags am Zyklus. */
const ABSCHLAG = 0.42;
/** Hebung im Gleitflug (leichte V-Stellung). */
export const GLEIT_HEBUNG = 28;

/**
 * Flügelschlag: Phase 0 = Flügel oben. Der Abschlag (kräftig, gestreckt) dauert 42 % des Zyklus, der
 * Aufschlag (Flügel angewinkelt, Hand nachgezogen) den Rest. Der Rumpf hebt sich im Abschlag.
 */
export function fluegelSchlag(phase: number, fluegelHebung = 0): Schlag {
  const p = bruch(Number.isFinite(phase) ? phase : 0);
  const oben = 72 + fluegelHebung * 0.5, unten = -58;
  let hebung: number, streckung: number;
  if (p < ABSCHLAG) {
    const u = p / ABSCHLAG;
    hebung = oben - (oben - unten) * (0.5 - 0.5 * Math.cos(Math.PI * u));
    streckung = 1;
  } else {
    const u = (p - ABSCHLAG) / (1 - ABSCHLAG);
    hebung = unten + (oben - unten) * (0.5 - 0.5 * Math.cos(Math.PI * u));
    streckung = 1 - 0.5 * Math.sin(Math.PI * Math.pow(u, 0.8));
  }
  // Rumpf: am höchsten kurz nach dem Ende des Abschlags, am tiefsten am Ende des Aufschlags
  const wippen = Math.cos(2 * Math.PI * (p - ABSCHLAG - 0.04));
  return { hebung, streckung, wippen };
}

/**
 * Fußbahn im Gangzyklus: Stand (Fuß am Boden, gleitet nach hinten) und Schwung (angehoben, nach vorn).
 * Liefert den Versatz in Schrittweiten (−1 … 1, + = vorn) und die Hubhöhe (0 … 1).
 */
export function fussBahn(phase: number, standAnteil = 0.5): { vor: number; hub: number } {
  const q = bruch(phase);
  if (q < standAnteil) return { vor: 1 - 2 * (q / standAnteil), hub: 0 };
  const u = (q - standAnteil) / (1 - standAnteil);
  return { vor: -1 + 2 * glatt(u), hub: Math.sin(Math.PI * u) };
}

/** Phasenversatz je Bein im Trab bzw. Wechselschritt. */
export function beinVersatz(a: Pick<Aussehen, 'bauplan'>, vorne: boolean, fern: boolean): number {
  if (a.bauplan === 'wyvern' || a.bauplan === 'wurm') return fern ? 0.5 : 0;
  // Trab: diagonale Paare gleichzeitig (nah-vorn mit fern-hinten)
  return vorne !== fern ? 0 : 0.5;
}

export { glatt };
