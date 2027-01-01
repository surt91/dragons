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
 * **Gestalt (`spielstand-form.ts`):** Nach den Migrationen muss der Stand alle Felder des Typs `Spielstand` in der
 * richtigen Art haben. Fehlt etwas, lädt er nicht, und die Meldung nennt die Stelle.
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
import { formMangel } from './spielstand-form.ts';
import { mangelText } from './form.ts';
import { jeDisziplin } from './grundlagen.ts';
import { GEBAEUDE } from './daten/wirtschaft.ts';
import { GEGENSTAENDE, GERUECHTE } from './daten/abenteuer.ts';
import { GLUECKSBRINGER } from './daten/gluecksbringer.ts';
import { HORTSTUECKE } from './daten/hortstuecke.ts';
import { AUSFLUG_SZENEN } from './daten/schatzsuchen.ts';
import { BESONDERE_FUNDSTUECKE } from './daten/trophaeenzimmer.ts';
import { SCHWIERIGKEITEN } from './daten/schwierigkeit.ts';
import { GRUENDUNGSWEG_NAME, WAPPEN_FARBEN, WAPPEN_SYMBOLE } from './daten/gruendung.ts';
import { FOTO_AUGEN, FOTO_FORMATE, FOTO_ORTE, FOTO_POSEN } from './daten/foto.ts';
import { SZENARIEN } from './daten/szenarien.ts';
import { championtitel } from './trophaeen.ts';
import { DISZIPLINEN, type Drache, type DrachenTitel, type Foto, type GebaeudeId, type HortQuelle, SPIELSTAND_VERSION, type Spielstand, Spielfehler } from './typen.ts';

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

/** Ein gelesener Stand und die Version, in der er gespeichert war: Liegt sie unter `SPIELSTAND_VERSION`, wurde er migriert. */
export interface GelesenerSpielstand {
  readonly stand: Spielstand;
  readonly vonVersion: number;
}

export function deserialisiere(text: string, migrationen: Readonly<Record<number, Migration>> = MIGRATIONEN): Spielstand {
  return leseSpielstand(text, migrationen).stand;
}

/** Wie `deserialisiere`, dazu die gespeicherte Version (die App sichert den alten Text, bevor sie den migrierten Stand speichert). */
export function leseSpielstand(text: string, migrationen: Readonly<Record<number, Migration>> = MIGRATIONEN): GelesenerSpielstand {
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
  const roh = migriere(ausfuehrlich, migrationen);
  const mangel = formMangel(roh);
  if (mangel) throw new Spielfehler('ungueltigerSpielstand', `Der Spielstand ist beschädigt (${mangelText(mangel)}).`);
  let stand = roh as unknown as Spielstand;
  stand = mitHeutigenChampions(ohneUnbekannteIds(ergaenzeAufzaehlungen(stand)));
  // „Schwer“ ist gestrichen (ADR 0031, Nachtrag 2026-12-07): Solche Stände spielen still als Normal weiter.
  if ((stand.schwierigkeit as string) === 'schwer') stand = { ...stand, schwierigkeit: 'ausgewogen' };
  // Ein unbekannter Grad (etwa aus einer neueren Fassung) lädt nicht.
  if (!Object.hasOwn(SCHWIERIGKEITEN, stand.schwierigkeit)) {
    throw new Spielfehler('ungueltigerSpielstand', `Unbekannter Schwierigkeitsgrad „${String(stand.schwierigkeit)}“.`);
  }
  // Ebenso Startweg und Wappen der Gründung (ADR 0031).
  if (!Object.hasOwn(GRUENDUNGSWEG_NAME, stand.gruendung.weg)) {
    throw new Spielfehler('ungueltigerSpielstand', `Unbekannter Startweg „${String(stand.gruendung.weg)}“.`);
  }
  // Ein unbekanntes Szenario hätte weder Ziel noch Frist; fehlt das Feld, ist es ein gewöhnliches Spiel.
  if (stand.szenario && !Object.hasOwn(SZENARIEN, stand.szenario.id)) {
    throw new Spielfehler('ungueltigerSpielstand', `Unbekanntes Szenario „${String(stand.szenario.id)}“.`);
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
  for (const d of Object.values(stand.drachen)) pruefeGenomEintrag(d.id, d.genom);
  for (const e of Object.values(stand.eier)) pruefeGenomEintrag(`Ei ${e.id}`, e.genom);
  for (const a of stand.markt.angebot) pruefeGenomEintrag(`Angebot ${a.drache.id}`, a.drache.genom);
  for (const h of stand.zucht.halterEier) pruefeGenomEintrag(`Ei ${h.ei.id}`, h.ei.genom);
  return { stand, vonVersion: version };
}

/**
 * Füllt Felder auf, die mit einer Aufzählung wachsen (Kern-Regel 5): die Erfahrung je Disziplin (`DISZIPLINEN`) aller
 * Drachen im Stand und im Angebot der Händler; fehlt eine Disziplin, beginnt sie bei 0. Ebenso die Stufe je Gebäude
 * (`GEBAEUDE`): Fehlt ein Gebäude, bekommt es seine Startstufe (`GEBAEUDE[g].start`). Arbeitet auf dem fertig
 * migrierten Stand in heutiger Form, ist also keine Migration. Liefert denselben Stand, wenn nichts fehlt.
 */
function ergaenzeAufzaehlungen(stand: Spielstand): Spielstand {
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

/**
 * Gespeicherte Championtitel nach der Regel vom 2027-01-01 (drei Meisterschaften, ohne Disziplin): Stände von vorher
 * führen „Champion Rennen“ u. Ä. nach drei beliebigen Siegen. Wer die neue Regel erfüllt, behält einen Titel, sonst
 * entfällt er. Entfällt mit 1.0 (bis dahin keine Migrationen, ADR 0038). Liefert denselben Stand, wenn nichts Altes da ist.
 */
function mitHeutigenChampions(stand: Spielstand): Spielstand {
  const alt = (t: DrachenTitel): boolean => t.art === 'champion' && 'disziplin' in t;
  const betrifft = (x: { readonly titel: readonly DrachenTitel[] }): boolean => x.titel.some(alt);
  const galerie = stand.ahnengalerie;
  if (!Object.values(stand.drachen).some(betrifft) && !galerie.some(betrifft)) return stand;
  const champions = new Set(championtitel(stand).map((c) => c.drachenId));
  const neu = <T extends { readonly titel: readonly DrachenTitel[] }>(x: T, id: string): T => (betrifft(x)
    ? { ...x, titel: [...x.titel.filter((t) => t.art !== 'champion'), ...(champions.has(id) ? [{ art: 'champion' } as const] : [])] } : x);
  return {
    ...stand,
    drachen: Object.fromEntries(Object.entries(stand.drachen).map(([id, d]) => [id, neu(d, id)])),
    ahnengalerie: galerie.map((e) => neu(e, e.drachenId)),
  };
}

/**
 * Regel für Unbekanntes beim Laden (ADR 0038), Teil „still weglassen“: IDs, die nur Erinnerung oder Besitz ohne
 * eigene Folgen sind, fallen weg, wenn ihr Katalog sie nicht mehr kennt (etwa eine gestrichene Szene oder ein
 * umbenanntes Andenken). Betroffen: erlebte Szenen, Gerüchte und Gegenstände (`stand.ausfluege`), besondere
 * Fundstücke des Gestüts, Glücksbringer, Fotos mit unbekanntem Ort, Pose oder Format und die Hort-Kennung im Lebensbuch
 * (der Text des Eintrags bleibt). Was den
 * Stand unspielbar machte (Genome, Wappen, Grad, Startweg), ist dagegen ein Fehler (`deserialisiere`). Liefert
 * denselben Stand, wenn nichts unbekannt ist.
 */
function ohneUnbekannteIds(stand: Spielstand): Spielstand {
  const szenen = bekannteSzenen();
  const a = stand.ausfluege;
  const erlebtUnbekannt = Object.keys(a.erlebt).filter((id) => !szenen.has(id));
  const geruechte = a.geruechte.filter((g) => Object.hasOwn(GERUECHTE, g));
  const gegenstaende = a.gegenstaende.filter((g) => Object.hasOwn(GEGENSTAENDE, g));
  const ausfluege = erlebtUnbekannt.length === 0 && geruechte.length === a.geruechte.length && gegenstaende.length === a.gegenstaende.length ? a : {
    ...a, geruechte, gegenstaende,
    erlebt: Object.fromEntries(Object.entries(a.erlebt).filter(([id]) => szenen.has(id))),
  };
  const z = stand.trophaeenzimmer;
  const fundstuecke = z.fundstuecke.filter((f) => Object.hasOwn(BESONDERE_FUNDSTUECKE, f.id));
  const vitrine = z.vitrine.filter((v) => Object.hasOwn(BESONDERE_FUNDSTUECKE, v.stueck));
  const zimmer = fundstuecke.length === z.fundstuecke.length && vitrine.length === z.vitrine.length ? z : { ...z, fundstuecke, vitrine };
  const ex = stand.expeditionen;
  const exGlueck = ex.gluecksbringer?.filter((g) => Object.hasOwn(GLUECKSBRINGER, g));
  const expeditionen = exGlueck === undefined || exGlueck.length === ex.gluecksbringer?.length ? ex : { ...ex, gluecksbringer: exGlueck };
  let drachenGeaendert = false;
  const drachen = Object.fromEntries(Object.entries(stand.drachen).map(([id, d]) => {
    const glueck = d.gluecksbringer?.filter((g) => Object.hasOwn(GLUECKSBRINGER, g));
    const lebensbuch = d.lebensbuch.some((e) => e.hort && !hortBekannt(e.hort))
      ? d.lebensbuch.map((e) => {
        if (!e.hort || hortBekannt(e.hort)) return e;
        const { hort: _weg, ...rest } = e;
        return rest;
      })
      : d.lebensbuch;
    if (lebensbuch === d.lebensbuch && (glueck === undefined || glueck.length === d.gluecksbringer?.length)) return [id, d];
    drachenGeaendert = true;
    return [id, { ...d, lebensbuch, ...(glueck ? { gluecksbringer: glueck } : {}) }];
  }));
  const fotos = stand.fotos?.filter((f) => fotoBekannt(f) && Object.hasOwn(stand.drachen, f.drachenId));
  const album = fotos?.length === stand.fotos?.length ? stand.fotos : fotos;
  if (ausfluege === a && zimmer === z && expeditionen === ex && !drachenGeaendert && album === stand.fotos) return stand;
  return { ...stand, ausfluege, trophaeenzimmer: zimmer, expeditionen, drachen, ...(album ? { fotos: album } : {}) };
}

function fotoBekannt(f: Foto): boolean {
  const e = f.einstellung;
  return Object.hasOwn(FOTO_ORTE, f.ort) && FOTO_POSEN.includes(e.pose) && FOTO_FORMATE.includes(e.format) && FOTO_AUGEN.includes(e.augen);
}

let SZENEN_IDS: ReadonlySet<string> | null = null;

function bekannteSzenen(): ReadonlySet<string> {
  SZENEN_IDS ??= new Set(AUSFLUG_SZENEN.map((x) => x.id));
  return SZENEN_IDS;
}

function hortBekannt(q: HortQuelle): boolean {
  switch (q.art) {
    case 'andenken': return Object.hasOwn(HORTSTUECKE, q.id);
    case 'fundstueck': return Object.hasOwn(BESONDERE_FUNDSTUECKE, q.id);
    case 'gluecksbringer': return Object.hasOwn(GLUECKSBRINGER, q.id);
    default: return q satisfies never;
  }
}
