/**
 * Entwicklerhilfen: Vorführstände (`?demo=`), Entwicklerseite (`#/minispiele`), Editor der Bühne (`?editor`), Grafikprobe
 * (`?grafikprobe`), vorbereitete Spielstände (Menü → Spielstand) und Testmodus der Minispiele (`test=`). Nur die veröffentlichte Fassung
 * (`npm run -w packages/app build:release`, Vite-Modus `release`) hat sie nicht. Der gewöhnliche Produktionsbuild behält
 * sie, weil Browser-Prüfungen, Aufnahmen und Leistungsmessung gegen ihn laufen.
 *
 * Schalter und Nachladen stehen zusammen in dieser Datei: Der Bundler lässt ein `import()` nur weg, wenn die Bedingung im
 * selben Modul steht. Dass nichts davon mitkommt, prüft `ohneEntwicklerhilfen` (vite.config.ts) beim Bauen.
 */
export const entwicklerteile = import.meta.env.MODE === 'release' ? null : {
  demo: () => import('./demo.ts'),
  grafikprobe: () => import('./grafikprobe.ts'),
  minispiele: () => import('../seiten/Minispiele.svelte'),
  editor: () => import('../buehne/Editor.svelte'),
  spielstaende: () => import('../fenster/SpielstaendeFenster.svelte'),
};

/** Für Hilfen ohne eigenen nachgeladenen Teil. */
export const ENTWICKLERHILFEN: boolean = entwicklerteile !== null;
