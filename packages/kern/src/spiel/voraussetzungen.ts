/**
 * Voraussetzungen von Ausflugsszenen und Wahlen (design/systeme/abenteuer.md), ausgewertet gegen `stand.ausfluege`.
 * Eigenes Modul, damit Ausflug, Proben und Abenteuerbuch sie gleich lesen, ohne einander zu kennen.
 */
import { ABENTEUER_TEXTE, GEGENSTAENDE } from './daten/abenteuer.ts';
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

/**
 * Was eine Art von Voraussetzung für Buch und Anzeige ist: Teil der Kette (wird erzählt, nicht verraten) oder Ausrüstung
 * (wird als „fehlt“ genannt). Eine neue Art meldet sich hier mit einem Typfehler.
 */
export const VORAUSSETZUNG_ROLLE = {
  erlebt: 'kette',
  abgeschlossen: 'kette',
  geruecht: 'kette',
  gegenstand: 'ausruestung',
} as const satisfies Readonly<Record<AusflugVoraussetzung['art'], 'kette' | 'ausruestung'>>;

/** Fehlende Ausrüstung einer Liste von Voraussetzungen, in Worten („Laterne“). */
export function fehlendeGegenstaende(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand): string[] {
  return (liste ?? []).flatMap((v) => {
    if (VORAUSSETZUNG_ROLLE[v.art] !== 'ausruestung' || voraussetzungErfuellt(v, a)) return [];
    switch (v.art) {
      case 'gegenstand': return [GEGENSTAENDE[v.gegenstand].name];
      case 'erlebt': case 'abgeschlossen': case 'geruecht': return [];
      default: return v satisfies never;
    }
  });
}

/** Erfüllt, was zur Kette gehört (ohne Ausrüstung)? */
export function ketteErfuellt(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand): boolean {
  return (liste ?? []).every((v) => VORAUSSETZUNG_ROLLE[v.art] !== 'kette' || voraussetzungErfuellt(v, a));
}

/** Sind alle erfüllt (fehlt die Liste: ja)? */
export function alleErfuellt(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand): boolean {
  return (liste ?? []).every((v) => voraussetzungErfuellt(v, a));
}

/**
 * Kann die Szene vorkommen? Voraussetzungen erfüllt, nicht abgeschlossen, mindestens eine Wahl möglich, die jedem
 * Drachen offen steht (eine vom Drachen geöffnete Wahl zählt nicht, ADR 0032: sonst säße ein anderer Drache fest).
 */
export function szeneMoeglich(def: AusflugSzeneDef, a: Ausflugsstand): boolean {
  return a.erlebt[def.id]?.abgeschlossen === undefined && alleErfuellt(def.voraussetzungen, a)
    && def.wahl.some((w) => w.oeffnetDurch === undefined && alleErfuellt(w.voraussetzungen, a));
}

/**
 * Die nächste Szene einer Kette (Schritte einer Schatzsuche, Stationen eines Abenteuers): die erste, die nicht
 * abgeschlossen ist, wenn die Kette sie schon erlaubt (Gerücht gehört bzw. die vorige abgeschlossen); sonst `null`.
 */
export function naechsteSzeneDerKette(szenen: readonly AusflugSzeneDef[], a: Ausflugsstand): AusflugSzeneDef | null {
  const naechste = szenen.find((x) => a.erlebt[x.id]?.abgeschlossen === undefined);
  return naechste && ketteErfuellt(naechste.voraussetzungen, a) ? naechste : null;
}

/** Sperrgrund aus fehlender Ausrüstung („Dafür fehlt euch: Laterne.“), ohne Namen allgemein. */
export function fehltText(fehlt: readonly string[]): string {
  return fehlt.length > 0 ? `${ABENTEUER_TEXTE.fehltEuch} ${fehlt.join(', ')}.` : ABENTEUER_TEXTE.fehltEuchEtwas;
}
