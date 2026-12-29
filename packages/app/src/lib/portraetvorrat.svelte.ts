/**
 * Vorrat der Porträts: Im Leerlauf entstehen die Köpfe des Zuchtbuchs, eines nach dem anderen, lebende zuerst. Einmal
 * gezeichnet bleiben sie im Bildspeicher (`raum-bitmaps.ts`); ohne Vorrat zeichnete das erste Öffnen nach dem Laden alle
 * auf einmal.
 *
 * Sichtbares geht vor: Das nächste Porträt beginnt erst, wenn kein anderes Drachenbild entsteht. Ruht wie der
 * Mustervorrat, während „Weiter“ läuft und solange ein Minispiel spielt.
 */
import { zuchtbuch } from '@drachen/kern';
import { spielschleifen } from '../minispiele/spielschleife.svelte.ts';
import { drachenRaumBild, drachenRaumBildSofort, drachenbilderInArbeit, portraetOptionen } from './drachenbilder.ts';
import { imLeerlauf } from './leerlauf.ts';
import { oberflaeche } from './oberflaeche.svelte.ts';
import { spiel } from './spiel.svelte.ts';

/** Größe der Köpfe auf den Karten des Zuchtbuchs (CSS-Pixel). */
export const ZUCHTBUCH_KOPF = 54;

/** Höchstens so viele Porträts je Stand: Im Speicher der Papierfiguren (48) bleibt Platz für die Räume. */
const PORTRAET_VORRAT = 32;

/** Nach dem Start (Stufe 2 des Vorladens) einmal aufrufen; folgt danach jedem neuen Stand. */
export function startePortraetvorrat(): void {
  $effect.root(() => {
    $effect(() => {
      const s = spiel.stand;
      if (oberflaeche.beschaeftigt || spielschleifen.laufend > 0) return;
      const o = portraetOptionen(ZUCHTBUCH_KOPF);
      let offen: ReturnType<typeof zuchtbuch> | null = null;
      let aktuell = true;
      const weiter = (): void => {
        if (aktuell) imLeerlauf(schritt);
      };
      const schritt = (): void => {
        if (!aktuell) return;
        if (!offen) {
          const linie = zuchtbuch(s);
          offen = [...linie.filter((e) => e.lebt), ...linie.filter((e) => !e.lebt)].slice(0, PORTRAET_VORRAT);
        }
        if (drachenbilderInArbeit()) return weiter();
        while (offen[0] && drachenRaumBildSofort(offen[0].aussehen, o)) offen.shift();
        const e = offen.shift();
        // Scheitert ein Bild (keine Grafik), ruht der Vorrat bis zum nächsten Stand; den Fehler meldet, wer es zeigt
        if (e) drachenRaumBild(e.aussehen, o, 'hinten').then(weiter, () => {});
      };
      weiter();
      return () => {
        aktuell = false;
      };
    });
  });
}
