/**
 * Fenster-Aufträge: welches Fenster über der Bühne geöffnet wird und mit welchen Daten (rein, ohne Svelte).
 *
 * Räume beschreiben ihre Hotspots mit einer `Aktion`; eine Aktion öffnet entweder einen anderen Raum oder ein Fenster.
 * Die Fensterschicht (fenster/FensterSchicht.svelte) wählt zu jedem Auftrag den Inhalt.
 */
import type { GebaeudeId, GeraetId, StartErgebnis, Startvorbereitung, Taetigkeit } from '@drachen/kern';

export type RaumId = 'hof' | 'stall' | 'box' | 'bruthaus' | 'labor' | 'kontor' | 'stadt' | 'haendlerhof';

export const RAUM_IDS: readonly RaumId[] = ['hof', 'stall', 'box', 'bruthaus', 'labor', 'kontor', 'stadt', 'haendlerhof'];

export function istRaum(id: string): id is RaumId {
  return (RAUM_IDS as readonly string[]).includes(id);
}

export type SteckbriefReiter = 'steckbrief' | 'lebensbuch' | 'gene' | 'abstammung';

export type FensterAuftrag =
  | { art: 'ausbau'; gebaeude: GebaeudeId }
  | { art: 'bauplatz'; name: string; text: string }
  | { art: 'steckbrief'; drachenId: string; reiter?: SteckbriefReiter }
  | { art: 'zuwendung'; zielId: string; taetigkeit?: Taetigkeit }
  | { art: 'name'; drachenId: string }
  | { art: 'futterplan'; drachenId?: string }
  | { art: 'wochenprogramm' }
  | { art: 'freieBox' }
  | { art: 'ei'; eiId: string }
  | { art: 'eierkiste' }
  | { art: 'temperatur' }
  | { art: 'paarung'; mutter?: string; vater?: string }
  | { art: 'geraet'; geraet: GeraetId }
  | { art: 'geraete' }
  | { art: 'stammbaum'; drachenId?: string }
  | { art: 'person'; personalId: string }
  | { art: 'gesinde' }
  | { art: 'haendler' }
  | { art: 'geraetehaendler' }
  | { art: 'anschlagbrett' }
  | { art: 'minispiel'; startId: string }
  | { art: 'ergebnis'; ergebnis: StartErgebnis; vorbereitung: Startvorbereitung }
  | { art: 'post' }
  | { art: 'brief'; briefId: string }
  | { art: 'kalender' }
  | { art: 'pokale' }
  | { art: 'finanzen' }
  | { art: 'notizbuch'; reiter?: 'notizbuch' | 'ahnen' }
  | { art: 'sonnenwiese' }
  | { art: 'menue' }
  | { art: 'einstieg' };

export type FensterArt = FensterAuftrag['art'];

/** Was ein Klick auf einen Hotspot tut. */
export type Aktion =
  | { art: 'raum'; raum: RaumId; parameter?: string }
  | { art: 'fenster'; fenster: FensterAuftrag };

export const zumRaum = (raum: RaumId, parameter?: string): Aktion => (parameter ? { art: 'raum', raum, parameter } : { art: 'raum', raum });
export const fenster = (f: FensterAuftrag): Aktion => ({ art: 'fenster', fenster: f });

/**
 * Fenster aus einem Kurztext wie `ei:D5`, `steckbrief:D3`, `ausbau:stall` oder `post` (Adresszeile, für Aufnahmen und
 * Tests). Unbekanntes liefert `null`.
 */
export function fensterAusText(text: string): FensterAuftrag | null {
  const [art = '', wert = '', zusatz] = text.split(':');
  switch (art) {
    case 'ausbau': return wert ? { art, gebaeude: wert as GebaeudeId } : null;
    case 'steckbrief': return wert ? { art, drachenId: wert, ...(zusatz ? { reiter: zusatz as SteckbriefReiter } : {}) } : null;
    case 'zuwendung': return wert ? { art, zielId: wert } : null;
    case 'name': return wert ? { art, drachenId: wert } : null;
    case 'futterplan': return wert ? { art, drachenId: wert } : { art };
    case 'ei': return wert ? { art, eiId: wert } : null;
    case 'geraet': return wert ? { art, geraet: wert as GeraetId } : null;
    case 'stammbaum': return wert ? { art, drachenId: wert } : { art };
    case 'person': return wert ? { art, personalId: wert } : null;
    case 'minispiel': return wert ? { art, startId: wert } : null;
    case 'brief': return wert ? { art, briefId: wert } : null;
    case 'paarung': return { art, ...(wert ? { mutter: wert } : {}), ...(zusatz ? { vater: zusatz } : {}) };
    case 'notizbuch': return { art, ...(wert === 'ahnen' ? { reiter: 'ahnen' as const } : {}) };
    case 'wochenprogramm': case 'freieBox': case 'eierkiste': case 'temperatur': case 'geraete': case 'gesinde':
    case 'haendler': case 'geraetehaendler': case 'anschlagbrett': case 'post': case 'kalender': case 'pokale':
    case 'finanzen': case 'sonnenwiese': case 'menue': case 'einstieg':
      return { art };
    default: return null;
  }
}
