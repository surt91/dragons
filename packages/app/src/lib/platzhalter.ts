/**
 * Platzhalterdaten für die Seiten, solange die Spielzustand-API (`@drachen/kern`, spiel/) fehlt.
 *
 * Die Drachen sind die Referenzdrachen der fünf Grundarten. Namen und Werte sind frei
 * erfunden und dienen nur der Anschauung; sie werden durch den Spielzustand ersetzt.
 */
import { type Aussehen, type ArtId, type AttributId, ARTEN, REFERENZ_AUSSEHEN } from '@drachen/kern';

export interface Beispieldrache {
  id: ArtId;
  name: string;
  art: ArtId;
  artName: string;
  latein: string;
  habitat: string;
  geschlecht: 'weiblich' | 'männlich';
  alter: string;
  rolle: string;
  aussehen: Aussehen;
  /** Ausprägung ausgewählter Attribute (0–100). */
  werte: Partial<Record<AttributId, number>>;
}

function drache(
  art: ArtId,
  name: string,
  geschlecht: Beispieldrache['geschlecht'],
  alter: string,
  rolle: string,
  werte: Beispieldrache['werte'],
): Beispieldrache {
  const def = ARTEN[art];
  return {
    id: art, name, art, artName: def.name, latein: def.latein, habitat: def.habitat,
    geschlecht, alter, rolle, aussehen: REFERENZ_AUSSEHEN[art], werte,
  };
}

export const BEISPIELDRACHEN: readonly Beispieldrache[] = [
  drache('glutdrache', 'Glutherz vom Aschenhorst', 'weiblich', '4 Jahre', 'Allrounder', {
    geschwindigkeit: 52, wendigkeit: 46, ausdauer: 58, staerke: 64, masse: 60, gelassenheit: 48, mut: 66, glanz: 55,
  }),
  drache('wyvern', 'Smaragdpfeil', 'männlich', '3 Jahre', 'Renn-Spezialist', {
    geschwindigkeit: 78, wendigkeit: 72, ausdauer: 50, staerke: 40, masse: 34, gelassenheit: 32, mut: 52, glanz: 44,
  }),
  drache('funkendrache', 'Funkelchen', 'weiblich', '2 Jahre', 'Schau-Spezialistin', {
    geschwindigkeit: 42, wendigkeit: 62, ausdauer: 36, staerke: 24, masse: 18, gelassenheit: 74, mut: 40, glanz: 82,
  }),
  drache('lindwurm', 'Erdgrimm', 'männlich', '7 Jahre', 'Kraftpaket', {
    geschwindigkeit: 24, wendigkeit: 22, ausdauer: 72, staerke: 80, masse: 84, gelassenheit: 66, mut: 70, glanz: 38,
  }),
  drache('himmelsdrache', 'Wolkensaum', 'weiblich', '5 Jahre', 'Langstrecke', {
    geschwindigkeit: 64, wendigkeit: 56, ausdauer: 80, staerke: 36, masse: 30, gelassenheit: 60, mut: 48, glanz: 70,
  }),
];

export function beispieldrache(id: string | undefined): Beispieldrache {
  return BEISPIELDRACHEN.find((d) => d.id === id) ?? BEISPIELDRACHEN[0]!;
}

/** Anzeigenamen der Attribute, die die Seiten zeigen. */
export const ATTRIBUT_NAMEN: Partial<Record<AttributId, string>> = {
  geschwindigkeit: 'Geschwindigkeit',
  wendigkeit: 'Wendigkeit',
  ausdauer: 'Ausdauer',
  staerke: 'Stärke',
  masse: 'Masse',
  gelassenheit: 'Gelassenheit',
  mut: 'Mut',
  glanz: 'Glanz',
};
