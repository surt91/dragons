/**
 * Gerüchten nachgehen (Spieltest 2, Nr. 31, Entscheidung des Auftraggebers): Beim Planen eines Ausflugs steht bei dem
 * Ziel, an dem ein bekanntes, unerledigtes Gerücht weitergeht, „Gerücht nachgehen“. Der Ausflug führt dann sicher zur
 * nächsten Szene der Kette, die das Gerücht ankündigt (Schritt einer Schatzsuche, Station eines Abenteuers), statt
 * unter den Szenen mit Vorrang zu wählen.
 *
 * - Eine **Spur** gibt es je ankündigendem Gerücht (`SCHATZSUCHEN[…].geruecht`, `ABENTEUER[…].geruecht`), sobald das
 *   Gestüt es gehört hat und die Kette nicht zu Ende ist. Ihr Ziel ist das der nächsten Szene (bei der Krone der
 *   Nebelinseln zuerst der Wolkenkamm). Hinweise für die Karte und Gerüchte zu Expeditionen sind keine Spur.
 * - **Sperrgrund** aus dem Kern: der des Ausflugs (Tag, Drache, Reiten), sonst die fehlende Ausrüstung der Szene.
 * - **Spielstand:** nichts Neues. Der laufende Ausflug merkt sich wie immer nur die Szene.
 */
import { ABENTEUER_TEXTE, GERUECHTE, type GeruechtId } from './daten/abenteuer.ts';
import type { AusflugSzeneDef, AusflugszielId } from './daten/ausfluege.ts';
import { type KettenInfo, SZENEN_KETTEN } from './daten/schatzsuchen.ts';
import { geruechtBezuege } from './abenteuerbuch.ts';
import { type AusflugSzene, brichAuf, pruefeAusflug } from './ausflug.ts';
import { naechsteSzeneDerKette, szeneFehlt } from './voraussetzungen.ts';
import { type Spielstand, Spielfehler } from './typen.ts';

/** Je ankündigendem Gerücht seine Kette (eine Wahrheit aus `SZENEN_KETTEN`). */
const KETTE_DES_GERUECHTS: ReadonlyMap<GeruechtId, KettenInfo> = new Map(SZENEN_KETTEN.map((k) => [k.geruecht, k]));

/** Ein Gerücht, dem man nachgehen kann, mit dem Ziel seiner nächsten Szene. */
export interface GeruechtSpur {
  readonly geruecht: GeruechtId;
  /** Was man gehört hat (`GERUECHTE`). */
  readonly text: string;
  /** Name der Schatzsuche bzw. des Abenteuers (wie im Abenteuerbuch). */
  readonly name: string;
  /** Wo es weitergeht. */
  readonly ziel: AusflugszielId;
  /** Warum dieser Drache ihm gerade nicht nachgehen kann (`pruefeGeruechtNachgehen`), sonst `null`. */
  readonly grund: string | null;
}

/** Wo die Kette eines Gerüchts weitergeht: die nächste Szene, sonst der Grund, warum es dort nichts gibt. */
function naechsteSzene(stand: Spielstand, g: GeruechtId): AusflugSzeneDef | string {
  const kette = KETTE_DES_GERUECHTS.get(g);
  if (!kette) {
    const bezug = geruechtBezuege(g)[0];
    if (!bezug) return ABENTEUER_TEXTE.geruechtUnbekannt;
    switch (bezug.art) {
      case 'schatzsuche': return ABENTEUER_TEXTE.geruechtHinweis;
      case 'expedition': return ABENTEUER_TEXTE.geruechtExpedition;
      // Ein Abenteuer hat nur sein ankündigendes Gerücht, und das steht in der Tabelle der Ketten.
      case 'abenteuer': return ABENTEUER_TEXTE.geruechtUnbekannt;
      default: return bezug satisfies never;
    }
  }
  if (!stand.ausfluege.geruechte.includes(g)) return ABENTEUER_TEXTE.geruechtUnbekannt;
  return naechsteSzeneDerKette(kette.szenen, stand.ausfluege) ?? ABENTEUER_TEXTE.geruechtErledigt;
}

/**
 * Prüft, ob ein Drache einem Gerücht nachgehen kann; Grund oder `null`. Wie ein Ausflug zum Ziel der nächsten Szene
 * (`pruefeAusflug`), dazu: Gerücht bekannt, Kette nicht zu Ende, die Szene möglich (sonst die fehlende Ausrüstung).
 */
export function pruefeGeruechtNachgehen(stand: Spielstand, drachenId: string, geruecht: GeruechtId): string | null {
  if (!Object.hasOwn(GERUECHTE, geruecht)) return ABENTEUER_TEXTE.geruechtUnbekannt;
  const def = naechsteSzene(stand, geruecht);
  if (typeof def === 'string') return def;
  const ausflug = pruefeAusflug(stand, drachenId, def.ziel);
  if (ausflug) return ausflug;
  return szeneFehlt(def, stand.ausfluege, stand.woche);
}

/** Die Gerüchte, denen das Gestüt nachgehen kann, mit Ziel und dem Sperrgrund für diesen Drachen. */
export function geruechtSpuren(stand: Spielstand, drachenId: string): GeruechtSpur[] {
  return [...KETTE_DES_GERUECHTS].flatMap(([geruecht, kette]): GeruechtSpur[] => {
    const def = naechsteSzene(stand, geruecht);
    if (typeof def === 'string') return [];
    return [{ geruecht, text: GERUECHTE[geruecht].text, name: kette.name, ziel: def.ziel, grund: pruefeGeruechtNachgehen(stand, drachenId, geruecht) }];
  });
}

/**
 * Geht einem Gerücht nach: ein Ausflug (verbraucht den besonderen Tag) zum Ziel der nächsten Szene, und zwar genau in
 * diese Szene. Danach geht es weiter wie bei jedem Ausflug (`waehleImAusflug`).
 */
export function geheGeruechtNach(stand: Spielstand, drachenId: string, geruecht: GeruechtId): { stand: Spielstand; szene: AusflugSzene } {
  const grund = pruefeGeruechtNachgehen(stand, drachenId, geruecht);
  if (grund) throw new Spielfehler('ausflugNichtMoeglich', grund);
  const def = naechsteSzene(stand, geruecht);
  if (typeof def === 'string') throw new Spielfehler('ausflugNichtMoeglich', def);
  return brichAuf(stand, drachenId, () => def);
}
