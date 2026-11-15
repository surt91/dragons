/**
 * Navigation: reaktiver Routen-Zustand (Svelte 5) auf Basis der Hash-Routen aus routen.ts.
 */
import { type Route, type Ziel, istZiel, link, zerlegeHash } from './routen.ts';

export { START_RAUM, link, raumDerRoute, linkMitAbfrage, zerlegeHash, type Route, type Ziel } from './routen.ts';

/**
 * Leitet Pfad-Aufrufe wie `/minispiele` auf die Hash-Route um (Bequemlichkeit für Entwickler;
 * Vite liefert für unbekannte Pfade die index.html aus).
 */
export function pfadZuHashUmleiten(): void {
  if (location.hash) return;
  const segmente = location.pathname.split('/').filter(Boolean);
  const letzter = segmente.at(-1);
  if (!letzter || !istZiel(letzter)) return;
  const basis = location.pathname.slice(0, location.pathname.lastIndexOf(letzter));
  const abfrage = location.search ? `?${location.search.slice(1)}` : '';
  history.replaceState(null, '', `${basis}#/${letzter}${abfrage}`);
  navigation.route = zerlegeHash(location.hash);
}

class Navigation {
  route = $state<Route>(zerlegeHash(location.hash));

  constructor() {
    window.addEventListener('hashchange', () => {
      this.route = zerlegeHash(location.hash);
    });
  }

  gehe(ziel: string): void {
    location.hash = ziel.replace(/^#/, '');
  }

  /** Raum betreten (ohne Abfrageparameter). */
  betrete(ziel: Ziel, parameter?: string): void {
    this.gehe(link(ziel, parameter));
  }
}

export const navigation = new Navigation();
