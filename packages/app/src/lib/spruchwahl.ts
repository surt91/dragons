/**
 * Welchen ihrer Sprüche (`sprueche.ts`) eine Figur gerade sagt: bei jedem Öffnen ihres Fensters einen zufälligen, nie
 * zweimal hintereinander denselben. Kehrt man aus einem anderen Fenster zurück, steht noch derselbe da.
 */
import { type Personal, aufnahmeId } from '@drachen/kern';
import { oberflaeche } from './oberflaeche.svelte.ts';
import { FORTBILDUNG, type Figurensprueche, PERSONAL_SPRUECHE, ROLLEN_SPRUECHE, STADT_SPRUECHE, type Stadtfigur } from './sprueche.ts';

/** Ein Satz fürs Fenster und seine Aufnahme (leer: keine). */
export interface Spruch {
  readonly text: string;
  readonly aufnahmen: readonly string[];
}

/** Was eine Figur in dieser Sitzung zuletzt gesagt hat. */
const zuletzt = new Map<Figurensprueche, string>();
/** Der Satz je geöffnetem Fenster (nach seinem Auftrag). */
const steht = new WeakMap<object, Spruch>();

/** Ein zufälliger Satz, aber nicht der vorige; `zufall` liegt in [0, 1). */
export function andererSatz(saetze: Figurensprueche['saetze'], voriger: string | undefined, zufall: number): string {
  const zurWahl = saetze.filter((satz) => satz !== voriger);
  return zurWahl[Math.floor(zufall * zurWahl.length)] ?? saetze[0];
}

function naechster(f: Figurensprueche): Spruch {
  const oeffnung = oberflaeche.oben;
  const schon = oeffnung && steht.get(oeffnung);
  if (schon) return schon;
  const text = andererSatz(f.saetze, zuletzt.get(f), Math.random());
  zuletzt.set(f, text);
  const spruch = { text, aufnahmen: [aufnahmeId({ stimme: f.stimme, text })] };
  if (oeffnung) steht.set(oeffnung, spruch);
  return spruch;
}

/** Was eine Figur mit eigenem Anliegen je geöffnetem Fenster sagt (nach ihrem Spruch, der ebenso lange steht). */
const gewaehlt = new WeakMap<Spruch, readonly string[]>();

/** Hat eine Figur neben ihrem Spruch ein Anliegen, sagt sie zufällig nur eines von beiden; zu lesen ist beides. */
export function spruchOderAnliegen(spruch: Spruch, anliegen: readonly string[]): readonly string[] {
  const wahl = gewaehlt.get(spruch) ?? (Math.random() < 0.5 ? spruch.aufnahmen : anliegen);
  gewaehlt.set(spruch, wahl);
  return wahl;
}

/** Beim Aufbau des Fensters aufrufen, nicht in einem `$derived`: Es zählt das Fenster, das dann oben liegt. */
export const stadtspruch = (figur: Stadtfigur): Spruch => naechster(STADT_SPRUECHE[figur]);

/** Wie `stadtspruch` für Angestellte. */
export function personalspruch(p: Pick<Personal, 'id' | 'rolle'>): Spruch {
  const f = PERSONAL_SPRUECHE[p.id];
  return f ? naechster(f) : { text: ROLLEN_SPRUECHE[p.rolle], aufnahmen: [] };
}

/** Während der Fortbildung nennt das Fenster die Woche im Jahr, ab der jemand zurück ist; die Aufnahme sagt nur „bald“. */
export function fortbildungsspruch(p: Pick<Personal, 'id'>, zurueckAb: number): Spruch {
  const f = PERSONAL_SPRUECHE[p.id];
  return { text: `Ich bin auf Fortbildung, ab Woche ${zurueckAb} wieder da.`, aufnahmen: f ? [aufnahmeId({ stimme: f.stimme, text: FORTBILDUNG })] : [] };
}
