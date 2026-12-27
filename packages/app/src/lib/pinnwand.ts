/**
 * Pinnwand im Kontor (ADR 0030), Anzeige: wohin eine Zeile der Übersicht führt und welches Zeichen eine Gruppe trägt.
 * Was an der Pinnwand hängt, rechnet der Kern (`pinnwand`).
 */
import type { PinnwandGruppe, PinnwandZiel } from '@drachen/kern';
import type { FensterAuftrag } from './fenster.ts';
import type { InfoSchluessel } from './katalog.ts';

/** Das Fenster zum Ziel einer Zeile (Quelle des Eintrags). */
export function pinnwandFenster(z: PinnwandZiel): FensterAuftrag {
  switch (z.art) {
    case 'abenteuerbuch': return { art: 'abenteuerbuch', ziel: z.ziel };
    case 'steckbrief': return { art: 'steckbrief', drachenId: z.drachenId };
    case 'anschlagbrett': return { art: 'anschlagbrett' };
    case 'lehrauftrag': return { art: 'lehrauftrag', coachId: z.coachId };
    case 'person': return { art: 'person', personalId: z.personalId };
    case 'ei': return { art: 'ei', eiId: z.eiId };
    case 'brief': return { art: 'brief', briefId: z.briefId };
    case 'besuch': return { art: 'besuch' };
    case 'szenario': return { art: 'szenario' };
    case 'dossier': return { art: 'rivale', rivaleId: z.rivale };
    case 'chronik': return { art: 'chronik', jahr: z.jahr };
    case 'farbschlag': return { art: 'farbschlag', artId: z.artId };
    case 'ehrengast': return { art: 'steckbrief', drachenId: z.drachenId, reiter: 'laufbahn' };
    default: return z satisfies never;
  }
}

/** Handlung einer Zeile in Worten (für Bildschirmleser, nach dem Titel). */
export const ZIEL_HANDLUNG = {
  abenteuerbuch: 'im Abenteuerbuch', steckbrief: 'Steckbrief', anschlagbrett: 'zum Anschlagbrett', lehrauftrag: 'Lehrauftrag',
  person: 'Gespräch', ei: 'Ei ansehen', brief: 'Brief lesen', dossier: 'Dossier', besuch: 'Besuch empfangen',
  chronik: 'Seite aufschlagen', szenario: 'Szenario ansehen', farbschlag: 'Farbschläge', ehrengast: 'Laufbahn',
} as const satisfies Readonly<Record<PinnwandZiel['art'], string>>;

/** Piktogramm je Gruppe der Übersicht. */
export const GRUPPE_ZEICHEN = {
  auftraege: 'notizbuch', hinweise: 'karte', unterwegs: 'wind', festtag: 'kalender', laufendes: 'uhr', ziel: 'stern', zeitung: 'buch',
} as const satisfies Readonly<Record<PinnwandGruppe, string>>;

/** Erklärung hinter der Überschrift einer Gruppe (zusätzlich zur Pinnwand selbst an der ersten Gruppe), sonst `null`. */
export const GRUPPE_INFO = {
  auftraege: null, hinweise: null, unterwegs: null, festtag: null, laufendes: null, ziel: null, zeitung: 'dossier',
} as const satisfies Readonly<Record<PinnwandGruppe, InfoSchluessel | null>>;
