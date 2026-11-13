/**
 * Haltungen (Posen) und Bewegungszyklen: Parameter, aus denen `bauen()` das Skelett je Pose legt.
 *
 * Ruhende Posen ('stehend', 'liegend', 'schlafend', 'fressend') sind Standbilder. Bewegte Posen
 * ('fliegend', 'laufend') durchlaufen über die Animationsphase `phase ∈ [0, 1)` einen Zyklus:
 * Flügelschlag (Abschlag kräftig, Aufschlag mit angewinkelten Flügeln) bzw. Gangzyklus der Beine.
 * Flügellose Baupläne bewegen sich mit einer wandernden Körperwelle (Himmelsdrache, Lindwurm).
 */
import type { Aussehen, Pose } from '@drachen/kern';

/** Alle Posen des ganzen Drachen in fester Reihenfolge ('boxtuer' zeigt nur Hals und Kopf und steht für sich). */
export const POSEN: readonly Pose[] = ['stehend', 'liegend', 'schlafend', 'fressend', 'fliegend', 'laufend'];

/**
 * Varianten der Boxtür-Pose: 'wach' – Kopf erhoben, Blick nach vorn; 'doesen' – Kopf auf der Tür abgelegt, Augen zu;
 * 'fressen' – Kopf gesenkt, die Schnauze knapp über bzw. hinter der Türkante (Raufe an der Tür).
 */
export type BoxtuerVariante = 'wach' | 'doesen' | 'fressen';
export const BOXTUER_VARIANTEN: readonly BoxtuerVariante[] = ['wach', 'doesen', 'fressen'];

/** Bewegte Posen mit Animationsphase. */
export const BEWEGTE_POSEN: readonly Pose[] = ['fliegend', 'laufend'];

export interface BauOptionen {
  /** Haltung; Standard 'stehend'. */
  pose?: Pose;
  /** Animationsphase 0 … 1 für 'fliegend' und 'laufend' (ein Flügelschlag bzw. ein Doppelschritt). */
  phase?: number;
  /** Nur 'fliegend': Gleitflug – Flügel ruhig ausgebreitet, kein Mitwippen. */
  gleiten?: boolean;
  /**
   * Nur 'fressend' und 'schlafend': Korrektur der Kopfhöhe in Welt-Einheiten. Der Zeichenplan gleicht damit
   * den kleinen Unterschied zwischen prozeduralem und gemaltem Kopf aus.
   */
  kopfKorrektur?: number;
  /** Nur 'boxtuer': Variante (Standard 'wach'). */
  variante?: BoxtuerVariante;
  /**
   * Nur 'boxtuer': Höhe der Türkante über dem Boden in Welt-Einheiten. Standard: `tuerHoehe(aussehen)` – für Jungtiere
   * kann die App die Türhöhe des erwachsenen Referenztiers übergeben, dann schaut der Kopf gerade so über die Tür.
   */
  tuerHoehe?: number;
  /**
   * Nur 'boxtuer': Die Türkante liegt um so viel tiefer (Welt-Einheiten). Der Zeichenplan setzt das, wenn der Hals
   * eines Jungtiers den Kopf beim Dösen oder Fressen nicht über die Tür bringt – es steht dann höher (auf dem Stroh).
   */
  tuerSenkung?: number;
}

/** Wie die Beine gesetzt werden. */
export type BeinArt = 'stehen' | 'baumeln' | 'liegen' | 'anziehen' | 'laufen';
/**
 * Wie die Flügel gehalten werden: in der Bildebene gezeigt ('zeigen'), an den Rumpf gelegt ('angelegt'), im Schlag
 * ('schlag') bzw. gefaltet und auf den Flügelbug gestützt wie ein Arm ('stuetzen', Wyvern liegend und fressend).
 */
export type FluegelArt = 'zeigen' | 'angelegt' | 'schlag' | 'stuetzen';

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
export function fluegelSchlag(phase: number, fluegelHebung = 0, gleiten = false): Schlag {
  if (gleiten) return { hebung: GLEIT_HEBUNG + fluegelHebung * 0.3, streckung: 1, wippen: 0 };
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

/** Werkzeug für die Phase. */
export const phaseVon = (o: BauOptionen): number => bruch(Number.isFinite(o.phase) ? (o.phase ?? 0) : 0);
export { bruch, glatt };
