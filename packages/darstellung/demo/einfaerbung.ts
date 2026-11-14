/**
 * Einfärbung der Demo: `?einfaerbung=papier` (Voreinstellung, wie das Spiel, ADR 0015) oder `?einfaerbung=gemalt`
 * (bisheriger Farbverlauf über der Malerei, als Darstellungsoption erhalten). Der Renderer selbst bleibt bei seiner
 * Voreinstellung; die Demo gibt die Einfärbung jedem Aufruf mit, sofern er keine eigene nennt.
 */
import type { DrachenRenderer, Einfaerbung } from '../src/index.ts';

const roh = new URLSearchParams(location.search).get('einfaerbung');
export const EINFAERBUNG: Einfaerbung = roh === 'gemalt' ? 'gemalt' : 'papier';

const METHODEN = ['zeichne', 'zeichneEi', 'zeichnePlan', 'planBild', 'bild', 'eiBild', 'animation'] as const;

export function mitEinfaerbung(r: DrachenRenderer): DrachenRenderer {
  const tafel = r as unknown as Record<string, (a: unknown, o?: object) => unknown>;
  for (const m of METHODEN) {
    const ursprung = tafel[m]!.bind(r);
    tafel[m] = (a: unknown, o: object = {}) => ursprung(a, { einfaerbung: EINFAERBUNG, ...o });
  }
  return r;
}
