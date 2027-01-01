/**
 * Bildlauf eines scrollenden Bereichs (Fensterkörper, Buchseite): ob oben und unten noch Inhalt folgt. Wie das untere
 * Ende dann aussieht (Verlauf ins Papier, „weiter unten ▾“), steht in `Schnittrand.svelte`. Der Bildlauf selbst bleibt,
 * wie der Spieler ihn lässt.
 */
export interface Bildlauf {
  /** der Inhalt ist höher als der Bereich: Hinweis „weiter unten“ steht darunter */
  readonly ueberlauf: boolean;
  readonly mehrOben: boolean;
  readonly mehrUnten: boolean;
  /** Höhe der waagrechten Bildlaufleiste (schmale Fenster), über der die Sicht endet */
  readonly leiste: number;
  /** die senkrechte Bildlaufleiste liegt über dem Inhalt (Firefox, macOS), statt ihm Breite zu nehmen */
  readonly leisteDarueber: boolean;
}

/** Anfangszustand, bevor gemessen ist */
export const BILDLAUF_LEER: Bildlauf = { ueberlauf: false, mehrOben: false, mehrUnten: false, leiste: 0, leisteDarueber: false };

/** Höhe des Hinweises „weiter unten ▾“ (in spiel.css: .mehr-hinweis, 1.5rem) */
function hinweisHoehe(): number {
  return 1.5 * parseFloat(getComputedStyle(document.documentElement).fontSize);
}

/** Meldet den Bildlauf eines Bereichs, neu beim Scrollen, bei Größenänderungen, neuen Inhalten, Bildern und Schriften. */
export function bildlaufBeobachten(k: HTMLElement, melde: (b: Bildlauf) => void): () => void {
  let ueberlauf = false;
  let geplant = 0;
  const messen = (): void => {
    if (geplant) return;
    geplant = requestAnimationFrame(() => {
      geplant = 0;
      // gegen die Höhe, die der Bereich ohne den Hinweis hätte
      ueberlauf = k.scrollHeight > k.clientHeight + (ueberlauf ? hinweisHoehe() : 0) + 2;
      melde({ ueberlauf, mehrOben: k.scrollTop > 2, mehrUnten: k.scrollTop + k.clientHeight < k.scrollHeight - 2, leiste: k.offsetHeight - k.clientHeight, leisteDarueber: k.offsetWidth === k.clientWidth });
    });
  };
  messen();
  const beob = new ResizeObserver(messen);
  beob.observe(k);
  for (const kind of k.children) beob.observe(kind);
  const mut = new MutationObserver(messen);
  mut.observe(k, { childList: true, subtree: true });
  k.addEventListener('load', messen, true);
  k.addEventListener('scroll', messen, { passive: true });
  void document.fonts?.ready.then(messen);
  return () => {
    cancelAnimationFrame(geplant);
    beob.disconnect();
    mut.disconnect();
    k.removeEventListener('load', messen, true);
    k.removeEventListener('scroll', messen);
  };
}
