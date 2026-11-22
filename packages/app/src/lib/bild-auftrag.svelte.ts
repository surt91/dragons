/**
 * Gemeinsamer Zeichenauftrag für Renderer-Bilder (DrachenBild, DrachenKopf, EiBild, buehne/Figur):
 *
 * - Abonniert `grafik.versuch` (lib/grafik.ts), sodass „Erneut versuchen“ im Grafikhinweis jedes gescheiterte Bild
 *   automatisch neu anfragt.
 * - Prüft vorab den synchronen Cache (`sofort`), damit fertige Bilder ohne „laedt“-Zwischenschritt erscheinen.
 * - Schützt mit `aktuell` vor verspäteten Antworten nach Parameterwechsel oder Aushängen.
 */
import { grafik } from './grafik.ts';

export type BildStand = 'laedt' | 'fertig' | 'fehler';

export interface BildQuelle<T> {
  /** Synchroner Cache-Treffer, falls vorhanden. */
  readonly sofort?: () => T | null | undefined;
  /** Asynchroner Zeichenauftrag (läuft nur, wenn `sofort` nichts liefert). */
  readonly laden: () => Promise<T>;
}

export interface BildAuftrag<T> {
  readonly stand: BildStand;
  readonly wert: T | null;
  readonly meldung: string | null;
}

/**
 * Reaktiver Zeichenauftrag im Komponenten-Kontext (`$effect`). `quelle` wird im Effekt synchron gelesen: alle darin
 * gelesenen Props/Zustände (z. B. `aussehen`, Maße) lösen bei Änderung einen neuen Auftrag aus.
 * Mit `behalten: true` bleibt der letzte fertige Wert stehen, bis ein neuer Auftrag fertig ist (Bühnenfiguren).
 */
export function bildAuftrag<T>(quelle: () => BildQuelle<T>, optionen?: { readonly behalten?: boolean }): BildAuftrag<T> {
  const behalten = optionen?.behalten === true;
  let stand = $state<BildStand>('laedt');
  let wert = $state.raw<T | null>(null);
  let meldung = $state<string | null>(null);

  $effect(() => {
    void grafik.versuch;
    const q = quelle();
    const treffer = q.sofort?.() ?? null;
    if (treffer !== null) {
      stand = 'fertig';
      wert = treffer;
      meldung = null;
      return;
    }
    let aktuell = true;
    stand = 'laedt';
    meldung = null;
    if (!behalten) wert = null;
    q.laden().then(
      (ergebnis) => {
        if (!aktuell) return;
        stand = 'fertig';
        wert = ergebnis;
        meldung = null;
      },
      (fehler: unknown) => {
        if (!aktuell) return;
        stand = 'fehler';
        meldung = fehler instanceof Error ? fehler.message : String(fehler);
        if (!behalten) wert = null;
      },
    );
    return () => {
      aktuell = false;
    };
  });

  return {
    get stand() {
      return stand;
    },
    get wert() {
      return wert;
    },
    get meldung() {
      return meldung;
    },
  };
}
