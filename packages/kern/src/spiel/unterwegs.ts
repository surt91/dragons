/**
 * Wer gerade nicht im Gestüt ist (design/systeme/abenteuer.md, Expeditionen): Ein Drache auf Expedition bleibt in
 * seinem Stall gemeldet (Status `stall`, seine Box bleibt frei für ihn), ist aber weg. Alle Prüfungen, die einen
 * anwesenden Drachen verlangen (Start, Verpaarung, Ausflug, Training, Verkauf …), fragen hier, nicht über eigene
 * Vergleiche. Liegt unter den Fachmodulen und kennt nur Daten und Grundlagen.
 */
import { ABENTEUER_TEXTE } from './daten/abenteuer.ts';
import { AUFTRAG_TEXTE, beiGestuet } from './daten/auftraege.ts';
import { BLESSUR_TEXTE } from './daten/drachenleben.ts';
import { EXPEDITIONEN, EXPEDITION_TEXTE, REISE_ANTWORTEN, type ExpeditionId } from './daten/expeditionen.ts';
import { fuelleText, kalender } from './grundlagen.ts';
import type { Deckanfrage, ExpeditionsStand, LaufendeExpedition, Spielstand } from './typen.ts';

/** Expeditionen eines neuen Spiels: niemand unterwegs, nichts versucht. */
export const KEINE_EXPEDITIONEN: ExpeditionsStand = { unterwegs: [], erlebt: {} };

/** Der gespeicherte Stand der Expeditionen. */
export function expeditionenVon(stand: Spielstand): ExpeditionsStand {
  return stand.expeditionen;
}

/** Die laufende Expedition dieses Drachen oder `null`. */
export function expeditionDes(stand: Spielstand, drachenId: string): LaufendeExpedition | null {
  return expeditionenVon(stand).unterwegs.find((u) => u.drachenId === drachenId) ?? null;
}

/** Der laufende Auswärts-Deckdienst dieses Drachen oder `null`. */
export function deckdienstDes(stand: Spielstand, drachenId: string): Deckanfrage | null {
  return stand.auftraege.deckanfragen.find((d) => d.status === 'unterwegs' && d.drachenId === drachenId) ?? null;
}

/** Ist der Drache gerade unterwegs (auf Expedition oder zum Decken auswärts)? */
export function istUnterwegs(stand: Spielstand, drachenId: string): boolean {
  return expeditionDes(stand, drachenId) !== null || deckdienstDes(stand, drachenId) !== null;
}

/** Warum der Drache gerade nicht da ist („Funkel ist auf Expedition.“ / „… ist zum Decken …“), oder `null`, wenn er da ist. */
export function abwesenheitsGrund(stand: Spielstand, drachenId: string): string | null {
  const u = expeditionDes(stand, drachenId);
  if (u) return fuelleText(EXPEDITION_TEXTE.unterwegs, stand.drachen[drachenId] ?? null);
  const deck = deckdienstDes(stand, drachenId);
  if (deck) return fuelleText(AUFTRAG_TEXTE.deckUnterwegs, stand.drachen[drachenId] ?? null, { ort: beiGestuet(deck.gestuet) });
  if (stand.zuwendung.ausflug?.drachenId === drachenId) return fuelleText(ABENTEUER_TEXTE.aufAusflug, stand.drachen[drachenId] ?? null);
  return null;
}

/**
 * Warum der Drache gerade geschont wird („Funkel hat eine Blessur und wird bis Woche 14 geschont.“), oder `null`. Ein
 * geschonter Drache ist da (Pflege, Spiel, Verpaarung, Vermittlung gehen), aber er startet nicht, trainiert nicht und
 * geht nicht auf Expedition; diese Stellen fragen `einsatzGrund`.
 */
export function schonungsGrund(stand: Spielstand, drachenId: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d?.blessur || stand.woche >= d.blessur.bis) return null;
  return fuelleText(BLESSUR_TEXTE.schonung, d, { woche: String(kalender(d.blessur.bis).wocheImJahr) });
}

/**
 * Warum der Drache gerade keinen körperlichen Einsatz leisten kann (Start, Training, Übungslauf, Expedition): weil er
 * unterwegs ist (`abwesenheitsGrund`) oder geschont wird (`schonungsGrund`); sonst `null`.
 */
export function einsatzGrund(stand: Spielstand, drachenId: string): string | null {
  return abwesenheitsGrund(stand, drachenId) ?? schonungsGrund(stand, drachenId);
}

/** Für Anzeigen: wohin der Drache unterwegs ist und wann er zurückkommt. */
export interface Unterwegs {
  readonly art: 'expedition' | 'deckdienst';
  readonly drachenId: string;
  readonly expedition: ExpeditionId | null;
  readonly name: string;
  /** Absolute Woche der Rückkehr. */
  readonly zurueck: number;
  /** „Zurück in Woche 14.“ (Woche im Jahr). */
  readonly zurueckText: string;
  /** Der Brief von unterwegs ist schon gekommen (bei Deckdienst immer `false`). */
  readonly halbzeit: boolean;
}

/** Woche der Rückkehr: geplante Dauer und was die Antwort auf Merles Frage daran ändert. */
export function rueckkehrWoche(u: LaufendeExpedition): number {
  return u.aufbruch + u.wochen + (u.antwort ? REISE_ANTWORTEN[u.antwort].wochen : 0);
}

/** Woche, in der der Brief von unterwegs kommt (Halbzeit der geplanten Dauer, aufgerundet). */
export function halbzeitWoche(u: LaufendeExpedition): number {
  return u.aufbruch + Math.ceil(u.wochen / 2);
}

/** „Zurück in Woche 14.“ (Woche im Jahr der Rückkehr). */
export function zurueckText(woche: number): string {
  return fuelleText(EXPEDITION_TEXTE.zurueck, null, { woche: String(kalender(woche).wocheImJahr) });
}

/** Wer unterwegs ist (Expedition oder Auswärts-Deckdienst; für Stall, Listen, Steckbrief, Pinnwand); leer, wenn alle da sind. */
export function unterwegs(stand: Spielstand): Unterwegs[] {
  const exp = expeditionenVon(stand).unterwegs.flatMap((u): Unterwegs[] => {
    if (!Object.hasOwn(EXPEDITIONEN, u.expedition)) return [];
    const id = u.expedition as ExpeditionId;
    const zurueck = rueckkehrWoche(u);
    return [{ art: 'expedition', drachenId: u.drachenId, expedition: id, name: EXPEDITIONEN[id].name, zurueck, zurueckText: zurueckText(zurueck), halbzeit: stand.woche >= halbzeitWoche(u) }];
  });
  const deck = stand.auftraege.deckanfragen
    .filter((d) => d.status === 'unterwegs' && d.zurueckWoche !== undefined)
    .map((d): Unterwegs => ({
      art: 'deckdienst', drachenId: d.drachenId, expedition: null, name: `Deckdienst (${d.gestuet})`,
      zurueck: d.zurueckWoche!, zurueckText: zurueckText(d.zurueckWoche!), halbzeit: false,
    }));
  return [...exp, ...deck];
}
