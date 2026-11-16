/**
 * Pinnwand im Kontor (ADR 0030), Anzeige: wohin eine Zeile der Übersicht führt und welches Zeichen eine Gruppe trägt.
 * Was an der Pinnwand hängt, rechnet der Kern (`pinnwand`).
 */
import type { PinnwandGruppe, PinnwandZiel } from '@drachen/kern';
import type { FensterAuftrag } from './fenster.ts';

/** Das Fenster zum Ziel einer Zeile (Quelle des Eintrags). */
export function pinnwandFenster(z: PinnwandZiel): FensterAuftrag {
  switch (z.art) {
    case 'abenteuerbuch': return { art: 'abenteuerbuch', ziel: z.ziel };
    case 'steckbrief': return { art: 'steckbrief', drachenId: z.drachenId };
    case 'anschlagbrett': return { art: 'anschlagbrett' };
    case 'lehrauftrag': return { art: 'lehrauftrag', coachId: z.coachId };
    case 'ei': return { art: 'ei', eiId: z.eiId };
    case 'brief': return { art: 'brief', briefId: z.briefId };
    case 'dossier': return { art: 'rivale', rivaleId: z.rivale };
    default: return z satisfies never;
  }
}

/** Handlung einer Zeile in Worten (für Bildschirmleser, nach dem Titel). */
export const ZIEL_HANDLUNG = {
  abenteuerbuch: 'im Abenteuerbuch', steckbrief: 'Steckbrief', anschlagbrett: 'zum Anschlagbrett', lehrauftrag: 'Lehrauftrag',
  ei: 'Ei ansehen', brief: 'Brief lesen', dossier: 'Dossier',
} as const satisfies Readonly<Record<PinnwandZiel['art'], string>>;

/** Piktogramm je Gruppe der Übersicht. */
export const GRUPPE_ZEICHEN = {
  auftraege: 'notizbuch', hinweise: 'karte', unterwegs: 'wind', festtag: 'kalender', laufendes: 'uhr', zeitung: 'buch',
} as const satisfies Readonly<Record<PinnwandGruppe, string>>;
