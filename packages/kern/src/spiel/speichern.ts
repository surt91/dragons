/**
 * Speichern und Laden: Der Spielstand ist reines JSON in einer Hülle mit Format, Version und Genschema; die Genome
 * stehen kompakt als Textzeile nach dem Genschema der Hülle (`speicherform.ts`). Beim Laden wird die Version geprüft
 * und über Migrationen schrittweise auf die aktuelle Version gebracht.
 *
 * **Kompatibilitäts-Schnitt vor 1.0 (ADR 0038):** Bis zur Veröffentlichung von 1.0 bleibt die Version bei 7 und es gibt
 * keine Migrationen; ältere Stände werden mit dem Code `veralteterSpielstand` abgelehnt (die App bietet dann ein neues
 * Spiel an). Mit 1.0 wird der Stand als Anker eingefroren, danach gilt Kern-Regel 5 wieder voll.
 *
 * **Aufzählungen wachsen ohne Migration.** Felder je Disziplin (die Erfahrung eines Drachen) und die Stufe je Gebäude
 * füllt das Laden nach der Migration mit dem heutigen Code auf (`ergaenzeAufzaehlungen`): Eine neue Disziplin oder ein
 * neues Gebäude braucht so keinen Versionssprung.
 *
 * **Unbekanntes beim Laden (ADR 0038):** Unbekannte Genome, Wappen, Schwierigkeitsgrade und Startwege sind ein Fehler
 * (der Stand lädt nicht). IDs, die nur Erinnerung sind (erlebte Szenen, Gerüchte, Gegenstände, Fundstücke), entfernt
 * `ohneUnbekannteIds` still.
 *
 * **Migrationen sind eingefroren** (ab 1.0): Ein Migrationsschritt arbeitet auf rohem JSON mit eigenen Konstanten und
 * ruft keinen heutigen Fachcode auf. Zu jeder Version liegt ein Stand unter `test/spiel/staende/`, der geladen und
 * weitergespielt wird.
 */
import { pruefeGenom } from '../genetik/genom.ts';
import { genschema, leseGenschema, mitAusfuehrlichenGenomen, mitKompaktenGenomen } from './speicherform.ts';
import { jeDisziplin } from './grundlagen.ts';
import { GEBAEUDE } from './daten/wirtschaft.ts';
import { SCHWIERIGKEITEN } from './daten/schwierigkeit.ts';
import { GRUENDUNGSWEG_NAME, WAPPEN_FARBEN, WAPPEN_SYMBOLE } from './daten/gruendung.ts';
import { DISZIPLINEN, type Drache, type GebaeudeId, SPIELSTAND_VERSION, type Spielstand, Spielfehler } from './typen.ts';

const FORMAT = 'drachengestuet-spielstand';

/** Migration von Version `von` auf `von + 1`. Arbeitet auf rohem JSON. */
export type Migration = (roh: Record<string, unknown>) => Record<string, unknown>;

type Roh = Record<string, unknown>;

/** Migrationen je Ausgangsversion (`von` → `von + 1`). */
export const MIGRATIONEN: Readonly<Record<number, Migration>> = {};

/** Älteste Version, die sich noch laden lässt. */
export const AELTESTE_LADBARE_VERSION = 7;

/**
 * Spielstand als JSON-Text: Hülle mit Format, Version und Genschema; im Stand stehen die Genome kompakt
 * (`speicherform.ts`). `deserialisiere(serialisiere(stand))` ergibt denselben Stand.
 */
export function serialisiere(stand: Spielstand): string {
  const schema = genschema();
  return JSON.stringify({ format: FORMAT, version: stand.version, genschema: schema, stand: mitKompaktenGenomen(stand, schema) });
}

/** Bringt einen rohen Spielstand auf die Zielversion. */
export function migriere(
  roh: Record<string, unknown>,
  migrationen: Readonly<Record<number, Migration>> = MIGRATIONEN,
  ziel: number = SPIELSTAND_VERSION,
): Record<string, unknown> {
  let aktuell = roh;
  let version = Number(aktuell.version);
  if (!Number.isInteger(version) || version < 1) throw new Spielfehler('ungueltigerSpielstand', 'Spielstand ohne gültige Version.');
  if (version > ziel) throw new Spielfehler('zuNeu', `Dieser Spielstand ist neuer als dieses Spiel.`);
  while (version < ziel) {
    const m = migrationen[version];
    if (!m) throw new Spielfehler('keineMigration', `Keine Migration von Version ${version}.`);
    aktuell = m(aktuell);
    const neu = Number(aktuell.version);
    if (neu !== version + 1) throw new Spielfehler('fehlerhafteMigration', `Migration ${version} liefert Version ${neu}.`);
    version = neu;
  }
  return aktuell;
}

export function deserialisiere(text: string, migrationen: Readonly<Record<number, Migration>> = MIGRATIONEN): Spielstand {
  let daten: unknown;
  try {
    daten = JSON.parse(text);
  } catch {
    throw new Spielfehler('ungueltigerSpielstand', 'Der Spielstand ist kein gültiges JSON.');
  }
  const huelle = daten as { format?: unknown; stand?: unknown; genschema?: unknown } | null;
  if (!huelle || huelle.format !== FORMAT || typeof huelle.stand !== 'object' || huelle.stand === null) {
    throw new Spielfehler('ungueltigerSpielstand', 'Das ist kein Spielstand des Drachengestüts.');
  }
  const version = Number((huelle.stand as Record<string, unknown>).version);
  if (Number.isInteger(version) && version >= 1 && version < AELTESTE_LADBARE_VERSION) {
    throw new Spielfehler(
      'veralteterSpielstand',
      `Dieser Spielstand ist aus einer früheren Spielversion. Bitte beginne ein neues Spiel.`,
    );
  }
  if (huelle.genschema === undefined) throw new Spielfehler('ungueltigerSpielstand', 'Dem Spielstand fehlt das Genschema.');
  const ausfuehrlich = mitAusfuehrlichenGenomen(huelle.stand, leseGenschema(huelle.genschema)) as Roh;
  let stand = migriere(ausfuehrlich, migrationen) as unknown as Spielstand;
  stand = ergaenzeAufzaehlungen(stand);
  // Ein unbekannter Grad (etwa aus einer neueren Fassung) lädt nicht.
  if (!Object.hasOwn(SCHWIERIGKEITEN, stand.schwierigkeit)) {
    throw new Spielfehler('ungueltigerSpielstand', `Unbekannter Schwierigkeitsgrad „${String(stand.schwierigkeit)}“.`);
  }
  // Ebenso Startweg und Wappen der Gründung (ADR 0031): Fehlen sie, gelten die Vorgaben; Unbekanntes lädt nicht.
  if (!Object.hasOwn(GRUENDUNGSWEG_NAME, stand.gruendung.weg)) {
    throw new Spielfehler('ungueltigerSpielstand', `Unbekannter Startweg „${String(stand.gruendung.weg)}“.`);
  }
  const wappen = stand.gestuet.wappen;
  if (!(Object.hasOwn(WAPPEN_FARBEN, wappen.feld) && Object.hasOwn(WAPPEN_FARBEN, wappen.figur) && Object.hasOwn(WAPPEN_SYMBOLE, wappen.symbol))) {
    throw new Spielfehler('ungueltigerSpielstand', 'Unbekanntes Wappen.');
  }
  const pruefeGenomEintrag = (label: string, genom: unknown): void => {
    if (!genom || typeof genom !== 'object' || !Array.isArray((genom as Drache['genom']).autosomen) || !Array.isArray((genom as Drache['genom']).gonosomen)) {
      throw new Spielfehler('ungueltigerSpielstand', `Genom von ${label} fehlt oder ist unlesbar.`);
    }
    const fehler = pruefeGenom(genom as Drache['genom']);
    if (fehler.length > 0) throw new Spielfehler('ungueltigerSpielstand', `Genom von ${label} fehlerhaft: ${fehler[0]}`);
  };
  for (const d of Object.values(stand.drachen ?? {})) pruefeGenomEintrag(d.id, d.genom);
  for (const e of Object.values(stand.eier ?? {})) pruefeGenomEintrag(`Ei ${e.id}`, e.genom);
  for (const a of stand.markt?.angebot ?? []) pruefeGenomEintrag(`Angebot ${a.drache.id}`, a.drache.genom);
  return stand;
}

/**
 * Füllt Felder auf, die mit einer Aufzählung wachsen (Kern-Regel 5): die Erfahrung je Disziplin (`DISZIPLINEN`) aller
 * Drachen im Stand und im Angebot der Händler; fehlt eine Disziplin, beginnt sie bei 0. Ebenso die Stufe je Gebäude
 * (`GEBAEUDE`): Fehlt ein Gebäude, bekommt es seine Startstufe (`GEBAEUDE[g].start`). Arbeitet auf dem fertig
 * migrierten Stand in heutiger Form, ist also keine Migration. Liefert denselben Stand, wenn nichts fehlt.
 */
export function ergaenzeAufzaehlungen(stand: Spielstand): Spielstand {
  const voll = (d: Drache): Drache => {
    const erfahrung: Partial<Drache['erfahrung']> = d.erfahrung;
    return DISZIPLINEN.every((x) => typeof erfahrung[x] === 'number') ? d : { ...d, erfahrung: jeDisziplin((x) => erfahrung[x] ?? 0) };
  };
  let geaendert = false;
  const drachen = Object.fromEntries(Object.entries(stand.drachen).map(([id, d]) => {
    const neu = voll(d);
    geaendert ||= neu !== d;
    return [id, neu];
  }));
  const angebot = stand.markt.angebot.map((a) => {
    const neu = voll(a.drache);
    geaendert ||= neu !== a.drache;
    return neu === a.drache ? a : { ...a, drache: neu };
  });
  const gebaeude: Partial<Record<GebaeudeId, number>> = stand.gebaeude;
  const fehlend = (Object.keys(GEBAEUDE) as GebaeudeId[]).filter((g) => typeof gebaeude[g] !== 'number');
  if (!geaendert && fehlend.length === 0) return stand;
  const mitGebaeuden = fehlend.length === 0 ? stand.gebaeude
    : { ...stand.gebaeude, ...Object.fromEntries(fehlend.map((g) => [g, GEBAEUDE[g].start])) } as Record<GebaeudeId, number>;
  return { ...stand, drachen, markt: { ...stand.markt, angebot }, gebaeude: mitGebaeuden };
}
