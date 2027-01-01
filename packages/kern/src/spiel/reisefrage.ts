/**
 * Merles Frage von unterwegs (ADR 0071): Zur Halbzeit einer Expedition fragt sie, wie es weitergehen soll. Zwei
 * Antworten (`REISE_ANTWORTEN`): eine Woche mehr oder ein Wagnis. Ohne Antwort bleibt die Reise beim Plan.
 *
 * Die Frage steht nicht im Brief und nicht im Stand: Sie gehört zum Brief von unterwegs, solange die Reise läuft.
 * Gespeichert ist nur die Antwort (`LaufendeExpedition.antwort`); `expedition.ts` rechnet sie bei der Rückkehr ein.
 */
import { EXPEDITIONEN, EXPEDITION_TEXTE, type ExpeditionDef, type ExpeditionId, REISE_ANTWORTEN, REISE_ANTWORT_IDS } from './daten/expeditionen.ts';
import { fuelleText } from './grundlagen.ts';
import { type Brief, type LaufendeExpedition, type ReiseAntwort, Spielfehler, type Spielstand } from './typen.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichReisefrage } from './sprechtexte.ts';
import { expeditionDes, expeditionenVon, halbzeitWoche, rueckkehrWoche, zurueckText } from './unterwegs.ts';

export interface Reisefrage {
  readonly briefId: string;
  readonly drachenId: string;
  /** Anlass für „Weiter“: „Merle fragt, wie es mit Funkel weitergehen soll.“ */
  readonly anlass: string;
  readonly frage: string;
  /** Aufnahme der Frage, zu hören nach dem Brief. */
  readonly aufnahmen: readonly string[];
  /** Die Knöpfe: Worte der Reise und die Folge. */
  readonly antworten: readonly { readonly id: ReiseAntwort; readonly text: string; readonly folge: string }[];
  /** Was der Spieler geantwortet hat, oder `null`. */
  readonly gewaehlt: ReiseAntwort | null;
  /** Absolute Woche der Rückkehr. */
  readonly zurueck: number;
}

function frageZu(stand: Spielstand, brief: Brief): { u: LaufendeExpedition; frage: Reisefrage } | null {
  if (brief.art !== 'unterwegs' || !brief.drachenId) return null;
  const u = expeditionDes(stand, brief.drachenId);
  if (!u || brief.woche !== halbzeitWoche(u) || !Object.hasOwn(EXPEDITIONEN, u.expedition)) return null;
  const { frage }: ExpeditionDef = EXPEDITIONEN[u.expedition as ExpeditionId];
  return {
    u,
    frage: {
      briefId: brief.id, drachenId: u.drachenId, anlass: fuelleText(EXPEDITION_TEXTE.frage, stand.drachen[u.drachenId] ?? null),
      frage: frage.text, aufnahmen: aufnahmen(sprichReisefrage(frage.text)),
      antworten: REISE_ANTWORT_IDS.map((id) => ({ id, text: frage.antworten[id], folge: REISE_ANTWORTEN[id].folge })),
      gewaehlt: u.antwort ?? null, zurueck: rueckkehrWoche(u),
    },
  };
}

/** Die Frage zu einem Brief von unterwegs, oder `null` (anderer Brief, oder der Drache ist längst zurück). */
export function reisefrage(stand: Spielstand, briefId: string): Reisefrage | null {
  const brief = stand.post.find((b) => b.id === briefId);
  return brief ? (frageZu(stand, brief)?.frage ?? null) : null;
}

/** Alle Fragen, auf die Merle noch eine Antwort bekommt. */
export function offeneReisefragen(stand: Spielstand): Reisefrage[] {
  if (expeditionenVon(stand).unterwegs.length === 0) return [];
  return stand.post.flatMap((b) => {
    const f = frageZu(stand, b)?.frage;
    return f && f.gewaehlt === null ? [f] : [];
  });
}

/** Warum sich diese Frage nicht (mehr) beantworten lässt, oder `null`. */
export function pruefeReiseantwort(stand: Spielstand, briefId: string): string | null {
  const f = reisefrage(stand, briefId);
  if (!f) return EXPEDITION_TEXTE.frageVorbei;
  return f.gewaehlt === null ? null : EXPEDITION_TEXTE.schonBeantwortet;
}

/** Beantwortet Merles Frage; der Brief nennt danach die neue Woche der Rückkehr. */
export function beantworteReisefrage(stand: Spielstand, briefId: string, antwort: ReiseAntwort): Spielstand {
  const grund = pruefeReiseantwort(stand, briefId);
  if (grund) throw new Spielfehler('reiseantwortNichtMoeglich', grund);
  const { u } = frageZu(stand, stand.post.find((b) => b.id === briefId)!)!;
  const neu: LaufendeExpedition = { ...u, antwort };
  const e = expeditionenVon(stand);
  return {
    ...stand,
    expeditionen: { ...e, unterwegs: e.unterwegs.map((x) => (x === u ? neu : x)) },
    post: stand.post.map((b) => (b.id === briefId ? { ...b, folgen: [zurueckText(rueckkehrWoche(neu))] } : b)),
  };
}
