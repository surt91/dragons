/**
 * Vorleser: spielt die Sprachaufnahmen eines Fensters nacheinander ab (ADR 0059). Es spricht immer nur einer; wer neu
 * anfängt, unterbricht den vorigen. Ob überhaupt vorgelesen wird, entscheidet `einstellungen.stimmen` (`Fenster.svelte`).
 * Fehlt eine Aufnahme oder kann der Browser sie nicht abspielen, bleibt es still: Der Text steht ja da.
 */
import { klang } from './klang.ts';

class Vorleser {
  private laufend: AbortController | null = null;
  /** Was in einem geöffneten Fenster schon vorgelesen wurde: Kehrt man aus dem Handbuch zurück, beginnt es nicht von vorn. */
  private readonly gelesen = new WeakMap<object, string>();

  /**
   * Liest die Aufnahmen vor, falls sie in dieser `oeffnung` (dem Auftrag des Fensters) nicht schon dran waren.
   * Liefert, womit das Fenster sie abbricht.
   */
  lies(aufnahmen: readonly string[], oeffnung: object): () => void {
    const schluessel = aufnahmen.join(' ');
    if (this.gelesen.get(oeffnung) === schluessel) return () => {};
    this.gelesen.set(oeffnung, schluessel);
    this.laufend?.abort();
    const lauf = (this.laufend = new AbortController());
    void this.spiele(aufnahmen, lauf.signal).catch((e: unknown) => {
      if (!lauf.signal.aborted) console.warn('Vorlesen nicht möglich', e);
    });
    return () => lauf.abort();
  }

  /** Beim nächsten Mal liest dieses Fenster wieder von vorn (stumm geschaltet). */
  vergiss(oeffnung: object): void {
    this.gelesen.delete(oeffnung);
  }

  private async spiele(aufnahmen: readonly string[], abbruch: AbortSignal): Promise<void> {
    const { STIMMEN_DATEIEN } = await import('./stimmen-dateien.ts');
    const adressen = aufnahmen.flatMap((id) => STIMMEN_DATEIEN.get(id) ?? []);
    // ein halber Brief klingt schlimmer als keiner
    if (adressen.length < aufnahmen.length) return;
    const daten = adressen.map(async (a) => (await fetch(a, { signal: abbruch })).arrayBuffer());
    // was nach einem Abbruch noch scheitert, wartet niemand mehr ab
    for (const d of daten) d.catch(() => {});
    for (const d of daten) {
      if (abbruch.aborted) return;
      await klang.sprich(await d, abbruch);
    }
  }
}

export const vorleser = new Vorleser();
