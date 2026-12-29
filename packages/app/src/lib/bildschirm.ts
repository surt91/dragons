/**
 * Bildschirm anlassen, solange das Spiel zu sehen ist (Screen Wake Lock). Der Browser nimmt die Sperre von selbst
 * zurück, sobald der Tab verschwindet; beim Wiederkommen wird sie neu angefordert.
 */

/** Ob der Browser das hier anbietet: nur über https (oder localhost), und nicht jeder kennt es. */
export const kannBildschirmAnlassen = (): boolean => typeof navigator !== 'undefined' && 'wakeLock' in navigator;

/** Hält den Bildschirm wach, bis die zurückgegebene Funktion gerufen wird. */
export function lasseBildschirmAn(): () => void {
  if (!kannBildschirmAnlassen()) return () => {};
  let aktiv = true;
  let laeuft = false;
  let sperre: WakeLockSentinel | null = null;
  const anfordern = async (): Promise<void> => {
    if (!aktiv || laeuft || document.visibilityState !== 'visible' || (sperre && !sperre.released)) return;
    laeuft = true;
    try {
      const neu = await navigator.wakeLock.request('screen');
      // inzwischen ausgeschaltet
      if (aktiv) sperre = neu;
      else void neu.release();
    } catch (fehler) {
      // Das Gerät lehnt ab, etwa im Energiesparmodus: Das Spiel läuft weiter, der nächste Versuch kommt beim Wiederkommen
      console.info('Bildschirm bleibt nicht an:', fehler);
    } finally {
      laeuft = false;
    }
  };
  const beiWechsel = (): void => void anfordern();
  document.addEventListener('visibilitychange', beiWechsel);
  void anfordern();
  return () => {
    aktiv = false;
    document.removeEventListener('visibilitychange', beiWechsel);
    void sperre?.release();
    sperre = null;
  };
}
