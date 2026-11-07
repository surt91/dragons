/**
 * Flügelschlag im Rennen – reine Logik ohne DOM: aus dem Flugzustand folgen Schlagfrequenz und Gleitwunsch,
 * daraus die Animationsphase der Bildfolge (Sprite-Blatt aus `@drachen/darstellung`, Phase 0 = Flügel oben).
 *
 * - Reisetempo: ruhiger Schlag
 * - Sprinten und Steigen: schneller, je steiler, desto schneller
 * - im Windschatten: etwas ruhiger (der Drache wird mitgezogen)
 * - erschöpft: langsame, schwere Schläge, kein Gleiten
 * - Thermik oder Sinken: Gleiten – der Schlag läuft bis zur Gleitstellung weiter und hält dort an
 *
 * Flügellose Drachen (Körperwelle, kein Gleitbild) „gleiten“ mit langsamer Welle statt anzuhalten.
 */
import type { Fahrwerte } from './logik.ts';

export interface FlugAnimation {
  /** Phase im Schlagzyklus, 0 … 1. */
  phase: number;
  /** Gleitbild statt Schlag. */
  gleiten: boolean;
}

export const FLUG_START: FlugAnimation = { phase: 0, gleiten: false };

/** Phase, in der der Abschlag die Gleitstellung durchläuft (dort wird angehalten bzw. weitergeschlagen). */
export const GLEIT_PHASE = 0.17;

export const FLUG = {
  /** Schläge je Sekunde im Reiseflug. */
  reise: 1.8,
  sprint: 3.0,
  /** Zusätzlich beim Steigen mit voller Steigrate. */
  steigen: 1.2,
  windschatten: 1.5,
  erschoepft: 1.25,
  /** Wellen je Sekunde, wenn ein flügelloser Drache „gleitet“. */
  welleGleiten: 0.6,
  /** Ab diesem Anteil der Steigrate gilt der Drache als sinkend (y wächst nach unten). */
  sinken: 0.3,
} as const;

export interface FlugLage {
  /** Senkrechte Geschwindigkeit (px/s, positiv = sinken, Bildschirm-y zeigt nach unten). */
  vy: number;
  sprintet: boolean;
  erschoepft: boolean;
  thermik: boolean;
  windschatten: boolean;
}

/** Schlagfrequenz (Hz) und ob der Drache gleiten möchte. */
export function schlagTakt(lage: FlugLage, fw: Pick<Fahrwerte, 'steig'>): { frequenz: number; gleiten: boolean } {
  if (lage.erschoepft) return { frequenz: FLUG.erschoepft, gleiten: false };
  const steigen = Math.max(0, Math.min(1, -lage.vy / Math.max(1, fw.steig)));
  let frequenz: number = lage.sprintet ? FLUG.sprint : lage.windschatten ? FLUG.windschatten : FLUG.reise;
  frequenz += FLUG.steigen * steigen;
  const sinkt = lage.vy > FLUG.sinken * fw.steig;
  const gleiten = !lage.sprintet && steigen < 0.15 && (lage.thermik || sinkt);
  return { frequenz, gleiten };
}

const bruch = (x: number): number => x - Math.floor(x);

/**
 * Animation um `dt` Sekunden weiterführen. Mit Gleitbild hält der Schlag an, sobald die Phase die Gleitstellung
 * erreicht; endet das Gleiten, geht es von dort aus weiter. Ohne Gleitbild (Körperwelle) läuft die Welle langsam.
 */
export function flugSchritt(f: FlugAnimation, takt: { frequenz: number; gleiten: boolean }, dt: number, gleitbild: boolean): FlugAnimation {
  const schritt = Math.max(0, Math.min(0.25, Number.isFinite(dt) ? dt : 0));
  if (!gleitbild) {
    return { phase: bruch(f.phase + (takt.gleiten ? FLUG.welleGleiten : takt.frequenz) * schritt), gleiten: false };
  }
  if (f.gleiten) return takt.gleiten ? f : { phase: GLEIT_PHASE, gleiten: false };
  const vorher = bruch(f.phase);
  const weg = takt.frequenz * schritt;
  if (takt.gleiten) {
    // erreicht der Schlag in diesem Schritt die Gleitstellung? (auch über das Zyklusende hinweg)
    const bis = (GLEIT_PHASE - vorher + 1) % 1;
    if (bis <= weg) return { phase: GLEIT_PHASE, gleiten: true };
  }
  return { phase: bruch(vorher + weg), gleiten: false };
}

/** Einzelbild der Folge: Gleitbild oder das zur Phase nächstgelegene Bild des Zyklus. */
export function flugBild(f: FlugAnimation, bilder: number, gleitbild: number | null): number {
  if (f.gleiten && gleitbild !== null) return gleitbild;
  const n = Math.max(1, Math.floor(bilder));
  return Math.round(bruch(f.phase) * n) % n;
}
