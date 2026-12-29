/**
 * Vollbild: blendet die Leisten von Browser und Gerät aus. Browser erlauben das nur auf eine Berührung hin, also
 * geschieht es beim ersten Tippen. Wer das Vollbild selbst verlässt (Wischgeste, Zurück), behält die Leisten, bis er
 * die Seite neu lädt oder den Schalter wieder einschaltet.
 */

/** Ob der Browser Vollbild anbietet (iPhones nicht; dort hilft der Start vom Startbildschirm). */
export const kannVollbild = (): boolean => typeof document !== 'undefined' && document.fullscreenEnabled === true;

/** So nah beieinander (ms) gehören Ende des Vollbilds und Wechsel zu einer anderen App zusammen. */
const APPWECHSEL_MS = 2000;

/** Hält das Spiel im Vollbild, bis die zurückgegebene Funktion gerufen wird. */
export function haltImVollbild(): () => void {
  // vom Startbildschirm gestartet, gibt es keine Leisten
  if (!kannVollbild() || matchMedia('(display-mode: fullscreen)').matches) return () => {};
  let verlassen = false;
  let betreten = false;
  let endeUm = -Infinity, wechselUm = -Infinity;
  const betrete = (): void => {
    if (verlassen || document.fullscreenElement) return;
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch((fehler: unknown) => {
      // Die Berührung zählte nicht (etwa ein Wischen): Das nächste Tippen versucht es wieder
      console.info('Kein Vollbild:', fehler);
    });
  };
  // Beim Wechsel zu einer anderen App beendet der Browser das Vollbild von selbst, mal kurz vor, mal kurz nach dem
  // Ausblenden der Seite. Das war nicht der Spieler: Danach holt das nächste Tippen es zurück.
  const beiWechsel = (): void => {
    if (document.fullscreenElement) {
      betreten = true;
      return;
    }
    endeUm = performance.now();
    verlassen = betreten && document.visibilityState === 'visible' && endeUm - wechselUm > APPWECHSEL_MS;
  };
  const beiSichtbarkeit = (): void => {
    wechselUm = performance.now();
    if (wechselUm - endeUm < APPWECHSEL_MS) verlassen = false;
  };
  document.addEventListener('fullscreenchange', beiWechsel);
  document.addEventListener('visibilitychange', beiSichtbarkeit);
  // `pointerup` statt `click`: Minispiele fangen das Tippen auf ihre Leinwand ab
  document.addEventListener('pointerup', betrete, { capture: true });
  // eben über den Schalter eingeschaltet
  if (navigator.userActivation?.isActive) betrete();
  return () => {
    document.removeEventListener('fullscreenchange', beiWechsel);
    document.removeEventListener('visibilitychange', beiSichtbarkeit);
    document.removeEventListener('pointerup', betrete, { capture: true });
    if (document.fullscreenElement === document.documentElement) void document.exitFullscreen();
  };
}
