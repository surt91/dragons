/**
 * Voraussetzungen von Ausflugsszenen und Wahlen (design/systeme/abenteuer.md), ausgewertet gegen `stand.ausfluege`.
 * Eigenes Modul, damit Ausflug, Proben und Abenteuerbuch sie gleich lesen, ohne einander zu kennen.
 */
import { ABENTEUER_TEXTE, GEGENSTAENDE, type GegenstandId } from './daten/abenteuer.ts';
import type { AusflugSzeneDef, AusflugVoraussetzung } from './daten/ausfluege.ts';
import { JAHRESZEIT_NAMEN, kalender } from './grundlagen.ts';
import type { Ausflugsstand } from './typen.ts';

/** Ist eine Voraussetzung im Stand der Ausflüge (und optional der Woche für Jahreszeiten, E1) erfüllt? */
export function voraussetzungErfuellt(v: AusflugVoraussetzung, a: Ausflugsstand, woche?: number): boolean {
  switch (v.art) {
    case 'erlebt': return a.erlebt[v.szene] !== undefined;
    case 'abgeschlossen': return a.erlebt[v.szene]?.abgeschlossen !== undefined;
    case 'geruecht': return a.geruechte.includes(v.geruecht);
    case 'gegenstand': return a.gegenstaende.includes(v.gegenstand);
    case 'jahreszeit': return woche === undefined ? true : kalender(woche).jahreszeit === v.jahreszeit;
    default: {
      const unbekannt: never = v;
      throw new Error(`Unbekannte Voraussetzung ${JSON.stringify(unbekannt)}`);
    }
  }
}

/**
 * Was eine Art von Voraussetzung für Buch und Anzeige ist: Teil der Kette (wird erzählt, nicht verraten), Ausrüstung
 * (wird als „fehlt“ genannt) oder Jahreszeit (E1: „Erst im Winter.“). Eine neue Art meldet sich hier mit einem Typfehler.
 */
export const VORAUSSETZUNG_ROLLE = {
  erlebt: 'kette',
  abgeschlossen: 'kette',
  geruecht: 'kette',
  gegenstand: 'ausruestung',
  jahreszeit: 'zeit',
} as const satisfies Readonly<Record<AusflugVoraussetzung['art'], 'kette' | 'ausruestung' | 'zeit'>>;

/** Fehlende Ausrüstung einer Liste von Voraussetzungen als Gegenstands-IDs (`GEGENSTAENDE`). */
export function fehlendeGegenstandIds(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand): GegenstandId[] {
  return (liste ?? []).flatMap((v) => {
    if (VORAUSSETZUNG_ROLLE[v.art] !== 'ausruestung' || voraussetzungErfuellt(v, a)) return [];
    switch (v.art) {
      case 'gegenstand': return [v.gegenstand];
      case 'erlebt': case 'abgeschlossen': case 'geruecht': case 'jahreszeit': return [];
      default: return v satisfies never;
    }
  });
}

/** Fehlende Ausrüstung einer Liste von Voraussetzungen, in Worten („Laterne“). */
export function fehlendeGegenstaende(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand): string[] {
  return fehlendeGegenstandIds(liste, a).map((id) => GEGENSTAENDE[id].name);
}

/** Erfüllt, was zur Kette gehört (ohne Ausrüstung und Jahreszeit)? */
export function ketteErfuellt(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand): boolean {
  return (liste ?? []).every((v) => VORAUSSETZUNG_ROLLE[v.art] !== 'kette' || voraussetzungErfuellt(v, a));
}

/** Sind alle erfüllt (fehlt die Liste: ja)? */
export function alleErfuellt(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand, woche?: number): boolean {
  return (liste ?? []).every((v) => voraussetzungErfuellt(v, a, woche));
}

/**
 * Warum die Szene gerade nicht vorkommen kann, oder `null`, wenn sie möglich ist (eine Wahrheit mit `szeneMoeglich`).
 * Nennt fehlende Ausrüstung oder Jahreszeit (E1) der Szene und – nur wenn keine freie Wahl möglich ist – die der freien
 * Wahl mit den wenigsten fehlenden Gegenständen.
 */
export function szeneFehlt(def: AusflugSzeneDef, a: Ausflugsstand, woche?: number): string | null {
  if (a.erlebt[def.id]?.abgeschlossen !== undefined) return ABENTEUER_TEXTE.geruechtErledigt;
  const szeneOk = alleErfuellt(def.voraussetzungen, a, woche);
  const frei = def.wahl.filter((w) => w.oeffnetDurch === undefined);
  const wahlOk = frei.some((w) => alleErfuellt(w.voraussetzungen, a, woche));
  if (szeneOk && wahlOk) return null;
  if (woche !== undefined) {
    const fehlZeit = (def.voraussetzungen ?? []).find(
      (v): v is Extract<AusflugVoraussetzung, { art: 'jahreszeit' }> => v.art === 'jahreszeit' && !voraussetzungErfuellt(v, a, woche),
    );
    if (fehlZeit) return `Erst im ${JAHRESZEIT_NAMEN[fehlZeit.jahreszeit]}.`;
  }
  const wahlFehlt = wahlOk
    ? []
    : frei
      .filter((w) => ketteErfuellt(w.voraussetzungen, a))
      .map((w) => fehlendeGegenstaende(w.voraussetzungen, a))
      .sort((x, y) => x.length - y.length)[0] ?? [];
  const fehlt = [...new Set([...fehlendeGegenstaende(def.voraussetzungen, a), ...wahlFehlt])];
  return fehltText(fehlt);
}

/**
 * Kann die Szene vorkommen? Voraussetzungen erfüllt, nicht abgeschlossen, mindestens eine Wahl möglich, die jedem
 * Drachen offen steht (eine vom Drachen geöffnete Wahl zählt nicht, ADR 0032: sonst säße ein anderer Drache fest).
 */
export function szeneMoeglich(def: AusflugSzeneDef, a: Ausflugsstand, woche?: number): boolean {
  return szeneFehlt(def, a, woche) === null;
}

/**
 * Die offenen Szenen einer Kette (Schritte einer Schatzsuche, Stationen eines Abenteuers): alle, die nicht abgeschlossen
 * sind und die die Kette schon erlaubt (Gerücht gehört bzw. was davor kommt abgeschlossen). Bei einer geordneten Kette
 * ist das höchstens eine, bei einer ungeordneten Gruppe (C1) alle offenen der Gruppe; in der Reihenfolge der Kette.
 */
export function offeneSzenenDerKette(szenen: readonly AusflugSzeneDef[], a: Ausflugsstand): AusflugSzeneDef[] {
  return szenen.filter((x) => a.erlebt[x.id]?.abgeschlossen === undefined && ketteErfuellt(x.voraussetzungen, a));
}

/** Sperrgrund aus fehlender Ausrüstung („Dafür fehlt euch: Laterne.“), ohne Namen allgemein. */
export function fehltText(fehlt: readonly string[]): string {
  return fehlt.length > 0 ? `${ABENTEUER_TEXTE.fehltEuch} ${fehlt.join(', ')}.` : ABENTEUER_TEXTE.fehltEuchEtwas;
}
