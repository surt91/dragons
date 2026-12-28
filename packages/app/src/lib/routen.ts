/**
 * Hash-Routen der Räume (`#/hof`, `#/stall`, `#/box/D3`, `#/minispiele?spiel=rennen`) – reine Funktionen.
 *
 * Hash-Routen funktionieren ohne Server-Konfiguration – auch aus einem Unterverzeichnis oder direkt aus dem Build.
 * Abfrageparameter hinter dem Hash dienen Aufnahmen, Tests und der Entwicklerseite der Minispiele
 * (z. B. `#/bruthaus?fenster=ei:D5`). Der reaktive Zustand liegt in navigation.svelte.ts.
 */
import { ENTWICKLERHILFEN } from './entwicklerhilfen.ts';
import { type RaumId, istRaum } from './fenster.ts';

/** Ziele: die Räume und die Entwicklerseite der Minispiele. */
export type Ziel = RaumId | 'minispiele';

export interface Route {
  /** Erkanntes Ziel oder `null`, wenn der Pfad unbekannt ist. */
  ziel: Ziel | null;
  /** Parameter des Raums, z. B. die Drachen-ID bei `#/box/D3`. */
  parameter?: string;
  /** Abfrageparameter hinter dem Hash. */
  abfrage: Record<string, string>;
  /** Roher Pfad ohne `#/`. */
  pfad: string;
}

const START_RAUM: RaumId = 'hof';

/** Raum, den eine Route zeigt: ohne Pfad die Übersicht, die Entwicklerseite zeigt keinen. */
export function raumDerRoute(route: Route): RaumId | null {
  return route.ziel === 'minispiele' ? null : (route.ziel ?? START_RAUM);
}

/** Die Entwicklerseite ist in der veröffentlichten Fassung ein unbekannter Pfad. */
export function istZiel(id: string): id is Ziel {
  return (ENTWICKLERHILFEN && id === 'minispiele') || istRaum(id);
}

/** Zerlegt einen Hash wie `#/box/D3?fenster=steckbrief:D3` (rein, testbar). */
export function zerlegeHash(hash: string): Route {
  const ohne = hash.replace(/^#\/?/, '');
  const [pfadTeil = '', abfrageTeil = ''] = ohne.split('?', 2);
  const teile = pfadTeil.split('/').filter(Boolean).map(decodeURIComponent);
  const abfrage = Object.fromEntries(new URLSearchParams(abfrageTeil));
  const erster = teile.shift() ?? START_RAUM;
  const ziel = istZiel(erster) ? erster : null;
  return { ziel, ...(teile[0] ? { parameter: teile[0] } : {}), abfrage, pfad: pfadTeil };
}

/** Link auf einen Raum (für `href` und `location.hash`). */
export function link(ziel: Ziel, parameter?: string | number): string {
  return `#/${[ziel, ...(parameter === undefined ? [] : [parameter])].map((t) => encodeURIComponent(String(t))).join('/')}`;
}

/** Link mit Abfrageparametern. */
export function linkMitAbfrage(ziel: Ziel, abfrage: Record<string, string | number | boolean>, parameter?: string): string {
  const q = new URLSearchParams(Object.entries(abfrage).map(([k, v]) => [k, String(v)]));
  return `${link(ziel, parameter)}?${q.toString()}`;
}

/**
 * Lädt die Seite im Hof neu, ohne Fenster- und Startangaben aus der Adresse (nach dem Wechsel des Gestüts). Der Vermerk der
 * Navigation bleibt am Eintrag, sonst kennte sie nach dem Laden die Richtung zu den älteren Einträgen nicht.
 */
export function neuLadenImHof(): void {
  const params = new URLSearchParams(location.search);
  for (const p of ['fenster', 'gruenden', 'voreinstellung', 'seed']) params.delete(p);
  const suche = params.toString();
  history.replaceState(history.state, '', `${location.pathname}${suche ? `?${suche}` : ''}#/hof`);
  location.reload();
}
