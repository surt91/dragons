/**
 * Bildvorrat: hält nach dem Start die Bilder bereit, die der Spielstand jetzt und in den nächsten Wochen zeigt – neue
 * Geräte, Pokale und Baustufen, sobald der Stand sie hat, die nächste Jahreszeit kurz vor ihrem Beginn. Welche Bilder
 * das sind, sagt `bildvorrat` (quellen.ts); geladen wird nur, was noch fehlt.
 */
import { spiel } from '../spiel.svelte.ts';
import { ladeImHintergrund } from './laden.ts';
import { bildvorrat } from './quellen.ts';

/** Nach Stufe 2 einmal aufrufen; folgt danach jedem neuen Stand. */
export function starteBildvorrat(): void {
  $effect.root(() => {
    $effect(() => {
      const stand = spiel.stand;
      // Die Szenen aller Räume kosten einige Millisekunden: kurz warten, damit „Weiter“ nicht für jede Woche rechnet
      const uhr = setTimeout(() => {
        const { raeume, bald } = bildvorrat(stand);
        void ladeImHintergrund([...raeume, ...bald]);
      }, RUHE_MS);
      return () => clearTimeout(uhr);
    });
  });
}

const RUHE_MS = 300;
