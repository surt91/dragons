/**
 * Vorrat der Jahreswertung: Im Leerlauf entstehen die Gegnerfelder, die Anschlagbrett und Jahreswertung brauchen, eines
 * nach dem anderen (je Veranstaltung wenige Millisekunden). Der Kern merkt sie sich nur, solange die Seite offen ist;
 * nach dem Laden eines Stands hing das erste Öffnen des Anschlagbretts sonst, bis das ganze Jahr simuliert war.
 *
 * Ruht wie der Mustervorrat, während „Weiter“ läuft und solange ein Minispiel spielt.
 */
import { jahreswertungVorrechnen, kalender } from '@drachen/kern';
import { spielschleifen } from '../minispiele/spielschleife.svelte.ts';
import { imLeerlauf } from './leerlauf.ts';
import { oberflaeche } from './oberflaeche.svelte.ts';
import { spiel } from './spiel.svelte.ts';

/** Nach dem Start (Stufe 2 des Vorladens) einmal aufrufen; folgt danach jedem neuen Stand. */
export function starteWertungsvorrat(): void {
  $effect.root(() => {
    $effect(() => {
      const s = spiel.stand;
      if (oberflaeche.beschaeftigt || spielschleifen.laufend > 0) return;
      const { jahr } = kalender(s.woche);
      // die Jahreswertung zeigt zu Beginn eines Jahres das vergangene
      const laeufe = [jahr, jahr - 1].filter((j) => j >= 1).map((j) => jahreswertungVorrechnen(s, j));
      let aktuell = true;
      const schritt = (): void => {
        if (!aktuell) return;
        while (laeufe[0]?.next().done) laeufe.shift();
        if (laeufe.length > 0) imLeerlauf(schritt);
      };
      imLeerlauf(schritt);
      return () => {
        aktuell = false;
      };
    });
  });
}
