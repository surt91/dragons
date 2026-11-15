/**
 * Ob die App Drachen und Eier malen kann – aus Sicht der Zeichenaufträge (drachenbilder.ts), nicht des Spielstands.
 *
 * - `bereit`: Die letzten Aufträge gelangen (Anfangszustand).
 * - `unterbrochen`: Der WebGL-Kontext ging verloren; Aufträge warten auf seine Rückkehr und laufen dann von selbst neu.
 * - `fehlt`: Kein WebGL, oder der Kontext kam nicht in der Frist der Darstellung zurück. Bilder zeigen „Bild nicht
 *   verfügbar“, ein Hinweis bietet „Erneut versuchen“ (`grafikErneutVersuchen`); das Spiel bleibt bedienbar.
 *
 * Haken für Prüfwerkzeuge: `data-grafik` an <html>. Komponenten lesen `grafik.zustand` bzw. `grafik.versuch`
 * (reaktiv); ein neuer Versuch erhöht `versuch`, damit Bilder, die gescheitert sind, neu anfragen.
 */
import { GrafikFehler, beobachteGrafik, grafikNeuVersuchen } from '@drachen/darstellung';
import { createSubscriber } from 'svelte/reactivity';

export type Grafikzustand = 'bereit' | 'unterbrochen' | 'fehlt';

/**
 * So oft darf ein Auftrag hintereinander unterbrochen werden. Kommt der Kontext immer wieder nur kurz zurück, gilt die
 * Grafik danach als fehlend, statt dass der Auftrag endlos neu beginnt.
 */
export const UNTERBRECHUNGEN_HOECHSTENS = 3;

let zustand: Grafikzustand = 'bereit';
let versuch = 0;
const hoerer = new Set<() => void>();
const abonnieren = createSubscriber((aktualisieren) => {
  hoerer.add(aktualisieren);
  return () => hoerer.delete(aktualisieren);
});

function haken(): void {
  if (typeof document !== 'undefined') document.documentElement.dataset['grafik'] = zustand;
}
haken();

function melden(neu: Grafikzustand): void {
  if (neu === zustand) return;
  zustand = neu;
  haken();
  for (const f of hoerer) f();
}

/** Keine Grafik: einmal je Wechsel in die Konsole (App-Regel 3), sichtbar wird es über `grafik.zustand`. */
function fehlt(f: GrafikFehler): GrafikFehler {
  if (zustand !== 'fehlt') console.error('Drachen und Eier lassen sich nicht malen:', f);
  melden('fehlt');
  return f;
}

// Verlust und Rückkehr meldet der Renderer selbst, auch wenn gerade kein Auftrag läuft
beobachteGrafik((z) => {
  switch (z) {
    case 'verloren':
      return melden('unterbrochen');
    case 'bereit':
      return melden('bereit');
    case 'aufgegeben':
      fehlt(new GrafikFehler('fehlt', 'Der WebGL-Kontext kam nicht zurück'));
      return;
    default:
      return z satisfies never;
  }
});

export const grafik = {
  get zustand(): Grafikzustand {
    abonnieren();
    return zustand;
  },
  get versuch(): number {
    abonnieren();
    return versuch;
  },
};

/** „Erneut versuchen“: Der nächste Auftrag legt einen neuen Kontext an; gescheiterte Bilder fragen neu an. */
export function grafikErneutVersuchen(): void {
  grafikNeuVersuchen();
  versuch++;
  zustand = 'bereit';
  haken();
  for (const f of hoerer) f();
}

/**
 * Führt einen Zeichenauftrag aus (Teile laden eingeschlossen). Geht der Kontext dabei verloren, beginnt er nach dessen
 * Rückkehr von vorn – der Renderer wartet darauf von selbst. Fehlt die Grafik, scheitert er mit dem `GrafikFehler`.
 */
export async function mitGrafik<T>(auftrag: () => Promise<T>): Promise<T> {
  for (let unterbrochen = 0; ; unterbrochen++) {
    try {
      const wert = await auftrag();
      melden('bereit');
      return wert;
    } catch (f) {
      if (!(f instanceof GrafikFehler)) throw f;
      switch (f.art) {
        case 'unterbrochen':
          if (unterbrochen + 1 < UNTERBRECHUNGEN_HOECHSTENS) {
            melden('unterbrochen');
            continue;
          }
          throw fehlt(new GrafikFehler('fehlt', `Zeichenauftrag ${UNTERBRECHUNGEN_HOECHSTENS}-mal unterbrochen`));
        case 'fehlt':
          throw fehlt(f);
        default:
          return f.art satisfies never;
      }
    }
  }
}
