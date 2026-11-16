/**
 * Voraussetzungen von Ausflugsszenen und Wahlen (design/systeme/abenteuer.md), ausgewertet gegen `stand.ausfluege`.
 * Eigenes Modul, damit Ausflug, Proben und Abenteuerbuch sie gleich lesen, ohne einander zu kennen.
 */
import type { AusflugSzeneDef, AusflugVoraussetzung } from './daten/ausfluege.ts';
import type { Ausflugsstand } from './typen.ts';

/** Ist eine Voraussetzung im Stand der Ausflüge erfüllt? */
export function voraussetzungErfuellt(v: AusflugVoraussetzung, a: Ausflugsstand): boolean {
  switch (v.art) {
    case 'erlebt': return a.erlebt[v.szene] !== undefined;
    case 'abgeschlossen': return a.erlebt[v.szene]?.abgeschlossen !== undefined;
    case 'geruecht': return a.geruechte.includes(v.geruecht);
    case 'gegenstand': return a.gegenstaende.includes(v.gegenstand);
    default: {
      const unbekannt: never = v;
      throw new Error(`Unbekannte Voraussetzung ${JSON.stringify(unbekannt)}`);
    }
  }
}

/** Sind alle erfüllt (fehlt die Liste: ja)? */
export function alleErfuellt(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand): boolean {
  return (liste ?? []).every((v) => voraussetzungErfuellt(v, a));
}

/** Kann die Szene vorkommen? Voraussetzungen erfüllt, nicht abgeschlossen, mindestens eine Wahl möglich. */
export function szeneMoeglich(def: AusflugSzeneDef, a: Ausflugsstand): boolean {
  return a.erlebt[def.id]?.abgeschlossen === undefined && alleErfuellt(def.voraussetzungen, a)
    && def.wahl.some((w) => alleErfuellt(w.voraussetzungen, a));
}
