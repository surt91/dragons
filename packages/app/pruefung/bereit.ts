/** Warteprüfung vor einem Foto, gemeinsam für Oberflächenprüfung und Kontaktbögen. */
import { type Spieler, abfragen } from './spieler.ts';

/**
 * Wartet, bis die Seite für ein Foto steht: Schriften und Bilder geladen, keine Drachenbilder mehr in Arbeit, alle
 * Hotspots der Bühne bereit (`data-bereit`) und die Lage (Höhe der Seite und des Fensters, Zahl der Elemente) über
 * zwei Prüfungen gleich. Liefert `null`, wenn das innerhalb der Zeitgrenze gelang, sonst was zuletzt fehlte.
 */
export async function bereitFuerFoto(s: Spieler, ms = 20000): Promise<string | null> {
  let vorher: string | null = null;
  let gleich = 0;
  let fehlt = '';
  const ok = await abfragen(async () => {
    await s.ruhe();
    const z = await s.page.evaluate(() => {
      const f = document.querySelector('[data-fensterschicht]');
      const offen = {
        schriften: document.fonts.status === 'loaded' ? 0 : 1,
        bilder: [...document.images].filter((i) => !i.complete).length,
        gemalt: document.querySelectorAll('[data-bild="laedt"]').length,
        beschaeftigt: document.querySelectorAll('[aria-busy=true]').length,
        buehne: ((document.querySelector('[data-bereit]') as HTMLElement | null)?.dataset['bereit'] ?? 'ja') === 'ja' ? 0 : 1,
      };
      return {
        offen,
        zeichen: [document.documentElement.scrollHeight, f?.getBoundingClientRect().height ?? 0, f?.querySelectorAll('*').length ?? 0, f?.textContent?.length ?? 0].join(':'),
      };
    });
    const fertig = Object.values(z.offen).every((n) => n === 0);
    fehlt = fertig ? (z.zeichen === vorher ? '' : `Lage wechselt (${vorher} → ${z.zeichen})`)
      : Object.entries(z.offen).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(', ');
    gleich = fertig && z.zeichen === vorher ? gleich + 1 : 0;
    vorher = z.zeichen;
    return gleich >= 2;
  }, s.ms(ms));
  return ok ? null : fehlt;
}
