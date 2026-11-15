/**
 * Fenster-Aufträge: welches Fenster über der Bühne geöffnet wird und mit welchen Daten (rein, ohne Svelte).
 *
 * Räume beschreiben ihre Hotspots mit einer `Aktion`; eine Aktion öffnet entweder einen anderen Raum oder ein Fenster.
 * Die Fensterschicht (fenster/FensterSchicht.svelte) wählt zu jedem Auftrag den Inhalt.
 */
import { type GebaeudeId, type GeraetId, type SpielArt, type TagErgebnis, type Taetigkeit, istSpielArt } from '@drachen/kern';

export type RaumId = 'hof' | 'stall' | 'box' | 'bruthaus' | 'labor' | 'kontor' | 'stadt' | 'haendlerhof';

export const RAUM_IDS: readonly RaumId[] = ['hof', 'stall', 'box', 'bruthaus', 'labor', 'kontor', 'stadt', 'haendlerhof'];

export function istRaum(id: string): id is RaumId {
  return (RAUM_IDS as readonly string[]).includes(id);
}

export type SteckbriefReiter = 'steckbrief' | 'lebensbuch' | 'gene' | 'abstammung';

/** Linke Seite des Zuchtbuchs: Stammbaum der Linie oder die zwölf Plätze. */
export type ZuchtbuchReiter = 'stammbaum' | 'eingetragen';

export type FensterAuftrag =
  /** Ein Gebäude im Einzelnen: jetzige und nächste Stufe (Menü, Stall, Labor, aus den Bauplänen). */
  | { art: 'ausbau'; gebaeude: GebaeudeId }
  /** Baupläne am Bautisch im Kontor: alle Gebäude mit nächster Stufe, Kosten, Nutzen. */
  | { art: 'bauplaene' }
  | { art: 'steckbrief'; drachenId: string; reiter?: SteckbriefReiter }
  | { art: 'zuwendung'; zielId: string; taetigkeit?: Taetigkeit }
  | { art: 'name'; drachenId: string }
  | { art: 'futterplan'; drachenId?: string }
  | { art: 'plaene' }
  | { art: 'jahreszeit' }
  | { art: 'halt' }
  | { art: 'weiterFragen'; einzel: boolean }
  | { art: 'ausflug'; drachenId: string }
  | { art: 'technik'; drachenId: string }
  | { art: 'tag'; ergebnis: TagErgebnis }
  | { art: 'bindungsmoment'; briefId: string }
  | { art: 'kinderstube'; drachenId?: string }
  | { art: 'standardtafel'; artId?: SpielArt; drachenId?: string }
  | { art: 'jahreswertung' }
  | { art: 'freieBox' }
  | { art: 'ei'; eiId: string }
  | { art: 'eierkiste' }
  | { art: 'temperatur' }
  | { art: 'paarung'; mutter?: string; vater?: string }
  | { art: 'geraet'; geraet: GeraetId }
  | { art: 'geraete' }
  /** Zuchtbuch (Kontor; früher „Stammbaum“ im Archivregal): die Linie, die zwölf Plätze, ein gewähltes Tier. */
  | { art: 'zuchtbuch'; drachenId?: string; reiter?: ZuchtbuchReiter }
  /** Deckkatalog des Verbands (Verbandshaus, Paarungsbuch), optional für ein Weibchen. */
  | { art: 'deckkatalog'; mutter?: string }
  | { art: 'farbschlag'; artId?: SpielArt }
  | { art: 'verbandshaus' }
  /** Vorbereitete Spielstände für den Spieltest (Menü). */
  | { art: 'spielstaende' }
  | { art: 'person'; personalId: string }
  | { art: 'gesinde' }
  | { art: 'haendler' }
  | { art: 'geraetehaendler' }
  | { art: 'anschlagbrett' }
  | { art: 'minispiel'; startId: string }
  /** Ergebnisse aller Starts eines Festtags; `korridore` (nur mit Messstand) erklärt den selbst geführten Start. */
  | { art: 'ergebnis'; festtagId: string; korridore?: Readonly<Record<string, KorridorAnzeige>> }
  | { art: 'post' }
  | { art: 'brief'; briefId: string }
  | { art: 'kalender' }
  | { art: 'pokale' }
  | { art: 'finanzen' }
  | { art: 'notizbuch'; reiter?: 'notizbuch' | 'ahnen' }
  | { art: 'sonnenwiese' }
  | { art: 'menue' }
  | { art: 'einstieg' }
  /** Handbuch: alle Erklärungen des Katalogs nach Themen, optional bei einem Eintrag aufgeschlagen. */
  | { art: 'handbuch'; eintrag?: string };

export type FensterArt = FensterAuftrag['art'];

/** Basiswert und Korridor eines Starts zum Zeitpunkt der Nennung (für die Erklärung im Ergebnis). */
export interface KorridorAnzeige {
  readonly basiswert: number;
  readonly min: number;
  readonly max: number;
}

/** Was ein Klick auf einen Hotspot tut. */
export type Aktion =
  | { art: 'raum'; raum: RaumId; parameter?: string }
  | { art: 'fenster'; fenster: FensterAuftrag };

export const zumRaum = (raum: RaumId, parameter?: string): Aktion => (parameter ? { art: 'raum', raum, parameter } : { art: 'raum', raum });
export const fenster = (f: FensterAuftrag): Aktion => ({ art: 'fenster', fenster: f });

/**
 * Fenster aus einem Kurztext wie `ei:D5`, `steckbrief:D3`, `zuchtbuch:D7:eingetragen`, `ausbau:stall`, `jahreszeit` oder `post` (Adresszeile, für Aufnahmen und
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
    // „stammbaum“ (alte Adressen) öffnet das Zuchtbuch
    case 'stammbaum': case 'zuchtbuch': {
      const reiter = zusatz === 'eingetragen' || wert === 'eingetragen' ? 'eingetragen' : zusatz === 'stammbaum' ? 'stammbaum' : undefined;
      const id = wert && wert !== 'eingetragen' ? wert : undefined;
      return { art: 'zuchtbuch', ...(id ? { drachenId: id } : {}), ...(reiter ? { reiter } : {}) };
    }
    case 'deckkatalog': return wert ? { art, mutter: wert } : { art };
    case 'farbschlag': return istSpielArt(wert) ? { art, artId: wert } : { art };
    case 'kinderstube': return wert ? { art, drachenId: wert } : { art };
    case 'person': return wert ? { art, personalId: wert } : null;
    case 'minispiel': return wert ? { art, startId: wert } : null;
    case 'brief': return wert ? { art, briefId: wert } : null;
    case 'bindungsmoment': return wert ? { art, briefId: wert } : null;
    case 'ausflug': return wert ? { art, drachenId: wert } : null;
    case 'technik': return wert ? { art, drachenId: wert } : null;
    case 'ergebnis': return wert ? { art, festtagId: wert } : null;
    case 'weiterFragen': return { art, einzel: wert === 'einzel' };
    case 'handbuch': return wert ? { art, eintrag: wert } : { art };
    case 'standardtafel': return { art, ...(istSpielArt(wert) ? { artId: wert } : {}), ...(zusatz ? { drachenId: zusatz } : {}) };
    case 'paarung': return { art, ...(wert ? { mutter: wert } : {}), ...(zusatz ? { vater: zusatz } : {}) };
    case 'notizbuch': return { art, ...(wert === 'ahnen' ? { reiter: 'ahnen' as const } : {}) };
    case 'bauplaene': case 'plaene': case 'jahreszeit': case 'halt': case 'jahreswertung': case 'verbandshaus': case 'spielstaende': case 'freieBox': case 'eierkiste': case 'temperatur': case 'geraete': case 'gesinde':
    case 'haendler': case 'geraetehaendler': case 'anschlagbrett': case 'post': case 'kalender': case 'pokale':
    case 'finanzen': case 'sonnenwiese': case 'menue': case 'einstieg':
      return { art };
    default: return null;
  }
}
