/**
 * Hash-Routen (`#/gestuet`, `#/drache/glutdrache`, `#/minispiele?spiel=rennen`) – reine Funktionen.
 *
 * Hash-Routen funktionieren ohne Server-Konfiguration – auch aus einem Unterverzeichnis
 * oder direkt aus dem Build. Abfrageparameter hinter dem Hash dienen Entwicklerseiten
 * und dem Testmodus. Der reaktive Zustand liegt in navigation.svelte.ts.
 */

export type SeitenId =
  | 'gestuet'
  | 'drache'
  | 'zucht'
  | 'plaene'
  | 'wettbewerbe'
  | 'markt'
  | 'labor'
  | 'einstellungen'
  | 'minispiele';

export interface Seite {
  id: SeitenId;
  titel: string;
  /** Name des Piktogramms (siehe komponenten/Piktogramm.svelte). */
  symbol: string;
  /** In der Hauptnavigation anzeigen. */
  inNavigation: boolean;
}

export const SEITEN: readonly Seite[] = [
  { id: 'gestuet', titel: 'Gestüt', symbol: 'gestuet', inNavigation: true },
  { id: 'drache', titel: 'Drache', symbol: 'drache', inNavigation: false },
  { id: 'zucht', titel: 'Zucht', symbol: 'ei', inNavigation: true },
  { id: 'plaene', titel: 'Pläne', symbol: 'futter', inNavigation: true },
  { id: 'wettbewerbe', titel: 'Wettbewerbe', symbol: 'pokal', inNavigation: true },
  { id: 'markt', titel: 'Markt', symbol: 'waage', inNavigation: true },
  { id: 'labor', titel: 'Labor', symbol: 'kolben', inNavigation: true },
  { id: 'einstellungen', titel: 'Einstellungen', symbol: 'regler', inNavigation: true },
  { id: 'minispiele', titel: 'Minispiele (Entwicklung)', symbol: 'wuerfel', inNavigation: false },
];

export interface Route {
  /** Erkannte Seite oder `null`, wenn der Pfad unbekannt ist. */
  seite: SeitenId | null;
  /** Weitere Pfadteile, z. B. die Drachen-Id bei `#/drache/wyvern`. */
  teile: string[];
  /** Abfrageparameter hinter dem Hash. */
  abfrage: Record<string, string>;
  /** Roher Pfad ohne `#/`. */
  pfad: string;
}

const STANDARD: SeitenId = 'gestuet';

export function istSeite(id: string): id is SeitenId {
  return SEITEN.some((s) => s.id === id);
}

/** Zerlegt einen Hash wie `#/drache/wyvern?x=1` (rein, testbar). */
export function zerlegeHash(hash: string): Route {
  const ohne = hash.replace(/^#\/?/, '');
  const [pfadTeil = '', abfrageTeil = ''] = ohne.split('?', 2);
  const teile = pfadTeil.split('/').filter(Boolean).map(decodeURIComponent);
  const abfrage = Object.fromEntries(new URLSearchParams(abfrageTeil));
  const erster = teile.shift() ?? STANDARD;
  return { seite: istSeite(erster) ? erster : null, teile, abfrage, pfad: pfadTeil };
}

/** Link auf eine Seite (für `href`). */
export function link(seite: SeitenId, ...teile: (string | number)[]): string {
  return `#/${[seite, ...teile].map((t) => encodeURIComponent(String(t))).join('/')}`;
}

/** Link mit Abfrageparametern. */
export function linkMitAbfrage(seite: SeitenId, abfrage: Record<string, string | number | boolean>, ...teile: string[]): string {
  const q = new URLSearchParams(Object.entries(abfrage).map(([k, v]) => [k, String(v)]));
  return `${link(seite, ...teile)}?${q.toString()}`;
}

