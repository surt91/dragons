/**
 * Gerüchten nachgehen (Spieltest 2, Nr. 31, Entscheidung des Auftraggebers): Beim Planen eines Ausflugs steht bei dem
 * Ziel, an dem ein bekanntes, unerledigtes Gerücht weitergeht, „Gerücht nachgehen“. Der Ausflug führt dann sicher zur
 * nächsten Szene der Kette, die das Gerücht ankündigt (Schritt einer Schatzsuche, Station eines Abenteuers), statt
 * unter den Szenen mit Vorrang zu wählen.
 *
 * - Eine **Spur** gibt es je ankündigendem Gerücht (`SCHATZSUCHEN[…].geruecht`, `ABENTEUER[…].geruecht`), sobald das
 *   Gestüt es gehört hat und die Kette nicht zu Ende ist, und zwar je offener Szene: Ihr Ziel ist das der Szene (bei der
 *   Krone der Nebelinseln zuerst der Wolkenkamm; bei einer ungeordneten Gruppe, C1, mehrere Ziele). Hinweise für die
 *   Karte und Gerüchte zu Expeditionen sind keine Spur.
 * - **Sperrgrund** aus dem Kern: der des Ausflugs (Tag, Drache, Reiten), sonst die fehlende Ausrüstung der Szene.
 * - **Spielstand:** nichts Neues. Der laufende Ausflug merkt sich wie immer nur die Szene.
 */
import { ABENTEUER_TEXTE, GERUECHTE, type GeruechtId } from './daten/abenteuer.ts';
import type { AusflugSzeneDef, AusflugszielId } from './daten/ausfluege.ts';
import { KETTE_DES_GERUECHTS, offeneSzenenDesGeruechts } from './geruecht-folge.ts';
import { type AusflugSzene, brichAuf, pruefeAusflug } from './ausflug.ts';
import { lageVon, szeneFehlt } from './voraussetzungen.ts';
import { type Spielstand, Spielfehler } from './typen.ts';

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

/**
 * Die Szene, in die ein Gerücht am Ziel weiterführt, sonst der Grund (`geruecht-folge.ts`). Die offenen Szenen einer
 * Kette liegen an verschiedenen Zielen (Test), das Ziel bestimmt die Szene also eindeutig.
 */
function szeneAmZiel(stand: Spielstand, g: GeruechtId, ziel: string): AusflugSzeneDef | string {
  const offen = offeneSzenenDesGeruechts(stand.ausfluege, g);
  if (typeof offen === 'string') return offen;
  return offen.find((x) => x.ziel === ziel) ?? ABENTEUER_TEXTE.geruechtAnderswo;
}

/**
 * Prüft, ob ein Drache einem Gerücht am Ziel nachgehen kann; Grund oder `null`. Wie ein Ausflug zum Ziel
 * (`pruefeAusflug`), dazu: Gerücht bekannt, Kette nicht zu Ende, eine offene Szene an diesem Ziel und sie möglich
 * (sonst die fehlende Ausrüstung).
 */
export function pruefeGeruechtNachgehen(stand: Spielstand, drachenId: string, geruecht: GeruechtId, ziel: string): string | null {
  if (!Object.hasOwn(GERUECHTE, geruecht)) return ABENTEUER_TEXTE.geruechtUnbekannt;
  const def = szeneAmZiel(stand, geruecht, ziel);
  if (typeof def === 'string') return def;
  const ausflug = pruefeAusflug(stand, drachenId, def.ziel);
  if (ausflug) return ausflug;
  return szeneFehlt(def, stand.ausfluege, lageVon(stand));
}

/**
 * Die Gerüchte, denen das Gestüt nachgehen kann, je offener Szene ihrer Kette (bei einer ungeordneten Gruppe mehrere,
 * C1) mit Ziel und dem Sperrgrund für diesen Drachen.
 */
export function geruechtSpuren(stand: Spielstand, drachenId: string): GeruechtSpur[] {
  return [...KETTE_DES_GERUECHTS].flatMap(([geruecht, kette]): GeruechtSpur[] => {
    const offen = offeneSzenenDesGeruechts(stand.ausfluege, geruecht);
    if (typeof offen === 'string') return [];
    return offen.map((def) => ({
      geruecht, text: GERUECHTE[geruecht].text, name: kette.name, ziel: def.ziel, grund: pruefeGeruechtNachgehen(stand, drachenId, geruecht, def.ziel),
    }));
  });
}

/**
 * Geht einem Gerücht am Ziel nach: ein Ausflug (verbraucht den besonderen Tag) genau in die offene Szene der Kette an
 * diesem Ziel. Danach geht es weiter wie bei jedem Ausflug (`waehleImAusflug`).
 */
export function geheGeruechtNach(stand: Spielstand, drachenId: string, geruecht: GeruechtId, ziel: string): { stand: Spielstand; szene: AusflugSzene } {
  const grund = pruefeGeruechtNachgehen(stand, drachenId, geruecht, ziel);
  if (grund) throw new Spielfehler('ausflugNichtMoeglich', grund);
  const def = szeneAmZiel(stand, geruecht, ziel);
  if (typeof def === 'string') throw new Spielfehler('ausflugNichtMoeglich', def);
  return brichAuf(stand, drachenId, () => def);
}
