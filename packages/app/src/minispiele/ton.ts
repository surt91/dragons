/**
 * Leise Taktgeräusche über WebAudio. Ohne Ton (Einstellung, fehlende Unterstützung oder
 * blockierter Audiokontext) bleiben alle Aufrufe wirkungslos – das Spiel ist auch ohne Ton
 * vollständig spielbar (alle Hinweise sind sichtbar).
 */
export class Taktgeber {
  private ctx: AudioContext | null = null;

  constructor(an: boolean) {
    if (!an) return;
    try {
      this.ctx = new AudioContext();
      void this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null;
    }
  }

  /** Spielt einen kurzen Klick in `inSekunden` (≥ 0). */
  klick(inSekunden: number, art: 'schritt' | 'treffer' | 'moment' = 'schritt'): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const start = ctx.currentTime + Math.max(0, inSekunden);
    const osz = ctx.createOscillator();
    const huelle = ctx.createGain();
    osz.type = art === 'moment' ? 'triangle' : 'sine';
    osz.frequency.value = art === 'treffer' ? 880 : art === 'moment' ? 523 : 392;
    const lautstaerke = art === 'schritt' ? 0.07 : 0.1;
    huelle.gain.setValueAtTime(0.0001, start);
    huelle.gain.exponentialRampToValueAtTime(lautstaerke, start + 0.005);
    huelle.gain.exponentialRampToValueAtTime(0.0001, start + (art === 'moment' ? 0.35 : 0.08));
    osz.connect(huelle).connect(ctx.destination);
    osz.start(start);
    osz.stop(start + 0.4);
  }

  schliessen(): void {
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}
