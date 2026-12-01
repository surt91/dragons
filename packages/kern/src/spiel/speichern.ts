/**
 * Speichern und Laden: Der Spielstand ist reines JSON. Beim Laden wird die Version geprüft und
 * über Migrationen schrittweise auf die aktuelle Version gebracht.
 *
 * Version 2 (ADR 0007) hat das Spiel grundlegend umgebaut; Spielstände der Version 1 werden nicht
 * migriert, sondern mit dem Code `veralteterSpielstand` abgelehnt (die App bietet dann ein neues Spiel an).
 * Version 3 ergänzt die Futter-Prägung (`Praegung.futter`); Version-2-Stände werden migriert.
 * Version 4 bringt Festtage, drei Ligen und den selbst geführten Start und (Block Zucht) Halter, Zuchtbuch,
 * Deckdienste, Kinderstube und Farbschläge und (Block Zeit und Zuwendung) Schwerpunkte, besondere Tage und Halte;
 * Version-3-Stände werden nach bestem Bemühen migriert (siehe `vonVersion3`).
 * Version 5 verdichtet die Datei: Genome stehen kompakt als Textzeile nach dem Genschema der Hülle (`speicherform.ts`),
 * Ranglisten von Ergebnissen, die älter als ein Spieljahr sind, sind gekürzt (`Platzierung.platz`), und Einladungen zu
 * lange vergangenen Festtagen fallen weg. Stände der Version 4 (ausführliche Genome) werden migriert (`vonVersion4`).
 * Version 6 merkt sich die erlebten Ausflugsszenen dauerhaft (`stand.ausfluege`); `vonVersion5` liest sie aus den
 * Lebensbüchern der Drachen.
 *
 * **Aufzählungen wachsen ohne Migration.** Felder je Disziplin (die Erfahrung eines Drachen) füllt das Laden nach der
 * Migration mit dem heutigen Code auf (`ergaenzeAufzaehlungen`): Eine neue Disziplin braucht so keinen Versionssprung,
 * und ältere Stände bekommen für sie den Anfangswert.
 *
 * **Migrationen sind eingefroren.** Ein Migrationsschritt arbeitet auf rohem JSON mit eigenen Konstanten (Präfix `V3_`,
 * `V4_`) und ruft keinen heutigen Fachcode auf; ändert sich das Spiel, bleibt jeder alte Schritt, wie er war. Zu jeder
 * Version liegt ein eingefrorener Stand unter `test/spiel/staende/`, der geladen und weitergespielt wird.
 */
import { pruefeGenom } from '../genetik/genom.ts';
import { genschema, leseGenschema, mitAusfuehrlichenGenomen, mitKompaktenGenomen } from './speicherform.ts';
import { jeDisziplin } from './grundlagen.ts';
import { GEBAEUDE, KUNDSCHAFTERIN_ID } from './daten/wirtschaft.ts';
import { nimmFundstueckAuf } from './fundstuecke.ts';
import { SCHWIERIGKEITEN } from './daten/schwierigkeit.ts';
import { GRUENDUNGSWEG_NAME, WAPPEN_FARBEN, WAPPEN_SYMBOLE } from './daten/gruendung.ts';
import { DISZIPLIN_NAMEN, LIGA_REIHENFOLGE, LIGEN } from './daten/wettbewerb.ts';
import { DISZIPLINEN, type Drache, type GebaeudeId, SPIELSTAND_VERSION, type Spielstand, Spielfehler } from './typen.ts';
import { meistertitel } from './wettbewerb-ruf.ts';
import { normalisiereVeranstaltungId } from './festtage.ts';
import { starteZeit } from './zeit.ts';
import { normalisiereBruttemperatur } from './zucht.ts';

const FORMAT = 'drachengestuet-spielstand';

/** Migration von Version `von` auf `von + 1`. Arbeitet auf rohem JSON. */
export type Migration = (roh: Record<string, unknown>) => Record<string, unknown>;

type Roh = Record<string, unknown>;

// ---------------------------------------------------------------- Eingefroren, nicht ändern
// Werte und Regeln, wie sie zur Zeit der Version 4 galten. Sie spiegeln nicht den heutigen Code und werden nicht
// mit ihm angepasst: Eine Änderung hier änderte nachträglich, wie alte Spielstände geladen werden.

/** Kalender der Version 4: 24 Wochen je Jahr, vier Jahreszeiten zu je sechs Wochen (Woche 0 = Jahr 1, Woche 1). */
const V4_WOCHEN_JE_JAHR = 24;
const V4_JAHRESZEITEN = ['fruehling', 'sommer', 'herbst', 'winter'] as const;
/** Schwerpunkte der Zuwendung je Jahreszeit (Version 4). */
const V4_SCHWERPUNKTE_JE_JAHRESZEIT = 5;
/** Archiv der Version 5: Ranglisten von Ergebnissen ab diesem Alter auf Podest und eigene Drachen gekürzt. */
const V4_ARCHIV_NACH_WOCHEN = 24;
const V4_ARCHIV_PODEST = 3;
/** Einladungen ab diesem Alter gehören zu vergangenen Festtagen (Version 5). */
const V4_EINLADUNG_AUFBEWAHREN_WOCHEN = 24;
/** Lebensbuch-Eintrag eines Ausflugs in Version 5; `bezug` ist die Szenen-ID. */
const V5_LEBENSBUCH_AUSFLUG = 'ausflug';

/** Saison einer Woche, wie `saisonSchluessel` sie zur Zeit der Version 4 bildete („1-fruehling“). */
function v4Saison(woche: number): string {
  const imJahr = ((woche % V4_WOCHEN_JE_JAHR) + V4_WOCHEN_JE_JAHR) % V4_WOCHEN_JE_JAHR;
  return `${Math.floor(woche / V4_WOCHEN_JE_JAHR) + 1}-${V4_JAHRESZEITEN[Math.floor(imJahr / 6)]}`;
}

/** Leerer Zeitraum der Version 4 (Form von `Zeitraum` zu dieser Zeit). */
function v4LeererZeitraum(woche: number, kontostand: number): Roh {
  return {
    von: woche, wochen: 0, ereignisse: [],
    finanzen: { futter: 0, unterhalt: 0, personal: 0, notunterbringung: 0, verbandsgebuehr: 0, ausgaben: 0, kontostand },
  };
}

/** Gekürzte Rangliste (Version 5): Podest und eigene Drachen mit ihrem Platz; unverändert, wenn nichts wegfiele. */
function v4ArchivierteRangliste(rangliste: readonly Roh[]): readonly Roh[] {
  const bleibt = rangliste.map((x, i): Roh => ({ ...x, platz: x.platz ?? i + 1 })).filter((x, i) => i < V4_ARCHIV_PODEST || x.eigen);
  return bleibt.length < rangliste.length ? bleibt : rangliste;
}

/** Drache der Version 2 → 3: leere Futter-Prägung (ältere Jungtiere behalten ihr geerbtes Lieblingsfutter). */
function drachenMitFutterpraegung(d: Roh): Roh {
  const praegung = (d.praegung ?? {}) as Roh;
  return { ...d, praegung: { ...praegung, futter: praegung.futter ?? {} } };
}

/**
 * Version 2 → 3: `Praegung.futter` für alle Drachen und Händlertiere. Die übrigen Neuerungen (angeschriebenes
 * Nenngeld `Start.gestundet`, `StartErgebnis.einbehalten`) sind optional und brauchen keine Daten.
 */
function vonVersion2(roh: Roh): Roh {
  const drachen = Object.fromEntries(Object.entries((roh.drachen ?? {}) as Record<string, Roh>).map(([id, d]) => [id, drachenMitFutterpraegung(d)]));
  const markt = (roh.markt ?? {}) as Roh;
  const angebot = ((markt.angebot ?? []) as Roh[]).map((a) => ({ ...a, drache: drachenMitFutterpraegung(a.drache as Roh) }));
  return { ...roh, version: 3, drachen, markt: { ...markt, angebot } };
}

/** Veranstaltungs-IDs der Version 3: „J1-W8-schau“. Regionalturniere lagen in den Sommerwochen 7–12. */
const V3_VERANSTALTUNG = /^J(\d+)-W(\d+)-(schau|rennen)$/;
const V3_REGIONAL_WOCHEN: ReadonlySet<number> = new Set([7, 8, 9, 10, 11, 12]);
/** Startgebühren der Version 3 (für die Erstattung offener Starts). */
const V3_STARTGEBUEHR = { dorf: 15, regional: 40 } as const;

function v3Veranstaltung(id: string): { liga: 'dorf' | 'regional'; disziplin: 'schau' | 'rennen'; name: string; festtag: string } {
  const m = V3_VERANSTALTUNG.exec(id);
  const jahr = m ? Number(m[1]) : 1;
  const w = m ? Number(m[2]) : 1;
  const disziplin = m?.[3] === 'rennen' ? 'rennen' : 'schau';
  const liga = V3_REGIONAL_WOCHEN.has(w) ? 'regional' : 'dorf';
  const art = liga === 'regional' ? 'Sommer' : 'Dorf';
  return { liga, disziplin, name: `${art}${disziplin} (Jahr ${jahr}, Woche ${w})`, festtag: `J${jahr}-W${w}` };
}

/**
 * Version 3 → 4 (nach bestem Bemühen, alte Stände bleiben ladbar):
 * - Ergebnisse bekommen Name, Liga, Disziplin und Festtag aus ihrer alten ID (Name nur ungefähr, z. B.
 *   „Dorfschau (Jahr 1, Woche 5)“), `meisterschaft: false` und die Führung aus `quelleP`.
 * - Offene Starts gehören zum alten Kalender und entfallen; die bezahlte Startgebühr wird erstattet.
 * - Neu: `wettbewerb.begegnungen` (leer) und `wettbewerb.ehrungen` (leer), `zucht` (leer). Jungtiere bleiben in
 *   ihren Boxen (die Kinderstube füllt sich erst mit dem nächsten Schlüpfling).
 * - Zuwendung (ADR 0013): Die Tagewerke der laufenden Woche (sonst die der Vorwoche) werden zu Schwerpunkten, soweit
 *   sie trainieren, pflegen oder spielen sind (höchstens fünf); `stand.tagewerke` entfällt (siehe `mitZuwendungUndZeit`).
 * Gehälter angestellter Coaches bleiben, wie sie vereinbart wurden.
 */
function vonVersion3(roh: Roh): Roh {
  const wettbewerb = (roh.wettbewerb ?? {}) as Roh;
  const ergebnisse = ((wettbewerb.ergebnisse ?? []) as Roh[]).map((e) => {
    const v = v3Veranstaltung(String(e.veranstaltungId));
    return {
      ...e, veranstaltung: e.veranstaltung ?? v.name, liga: e.liga ?? v.liga, disziplin: e.disziplin ?? v.disziplin,
      festtag: e.festtag ?? v.festtag, meisterschaft: e.meisterschaft ?? false,
      fuehrung: e.fuehrung ?? (e.quelleP === 'coach' ? 'personal' : 'selbst'),
    };
  });
  let erstattung = 0;
  for (const start of (wettbewerb.offeneStarts ?? []) as Roh[]) {
    const v = v3Veranstaltung(String(start.veranstaltungId));
    erstattung += Math.max(0, V3_STARTGEBUEHR[v.liga] - Number(start.gestundet ?? 0));
  }
  const gestuet = (roh.gestuet ?? {}) as Roh;
  return mitZuwendungUndZeit({
    ...roh,
    version: 4,
    gestuet: { ...gestuet, geld: Number(gestuet.geld ?? 0) + erstattung },
    wettbewerb: { ...wettbewerb, offeneStarts: [], ergebnisse, begegnungen: wettbewerb.begegnungen ?? {}, ehrungen: wettbewerb.ehrungen ?? [] },
    zucht: roh.zucht ?? leereZucht(),
  });
}

/**
 * Block Zeit und Zuwendung (ADR 0013): Ohne `zuwendung` und `zeit` (Version 3 und frühe Version-4-Stände) werden
 * die Tagewerke zu Schwerpunkten – die der laufenden Woche, sonst die der Vorwoche; Brutpflege, Technik und Ausflug
 * entfallen (das sind jetzt besondere Tage). Der Zeitraum beginnt in der aktuellen Woche, besondere Tage sind voll.
 */
function mitZuwendungUndZeit(roh: Roh): Roh {
  if (roh.zuwendung && roh.zeit) return roh;
  const { tagewerke, ...rest } = roh;
  const tw = (tagewerke ?? {}) as { geplant?: Roh[]; vorwoche?: Roh[] };
  const quelle = (tw.geplant && tw.geplant.length > 0 ? tw.geplant : tw.vorwoche) ?? [];
  const schwerpunkte: (Roh | null)[] = quelle
    .filter((t) => t.taetigkeit === 'trainieren' || t.taetigkeit === 'pflegen' || t.taetigkeit === 'spielen')
    .slice(0, V4_SCHWERPUNKTE_JE_JAHRESZEIT)
    .map((t) => (t.taetigkeit === 'trainieren' ? { taetigkeit: t.taetigkeit, ziel: t.ziel, disziplin: t.disziplin } : { taetigkeit: t.taetigkeit, ziel: t.ziel }));
  while (schwerpunkte.length < V4_SCHWERPUNKTE_JE_JAHRESZEIT) schwerpunkte.push(null);
  const woche = Number(roh.woche ?? 0);
  const geld = Number(((roh.gestuet ?? {}) as Roh).geld ?? 0);
  return {
    ...rest,
    zuwendung: roh.zuwendung ?? {
      schwerpunkte, bestaetigt: null, frei: [], tage: { saison: v4Saison(woche), genutzt: [] }, ausflug: null, szenen: [], stimmung: {},
    },
    zeit: roh.zeit ?? { gesehen: {}, halte: [], zeitraum: v4LeererZeitraum(woche, geld) },
  };
}

/** Leerer Zucht-Bereich (ADR 0012): keine Eier bei Haltern, leeres Zuchtbuch, keine Deckakte, keine Farbschläge. */
function leereZucht(): Roh {
  return { halterEier: [], zuchtbuch: [], deckakte: [], farbschlaege: [] };
}

/**
 * Artklassen (Version 4, unveröffentlicht): Früher hatte ein Artklassen-Festtag eine einzige Schau je Liga, deren
 * Art jahrweise wechselte (Funkendrache, Glutdrache, Wyvern); ihre ID war `J1-W2-dorf-schau`. Heute hat jede Art ihre
 * eigene Schau (`J1-W2-dorf-schau-funkendrache`). Ergebnisse, offene Starts und Begegnungen alter Stände bekommen die
 * ID der damaligen Artklasse.
 */
const ALTE_ARTKLASSEN_FOLGE = ['funkendrache', 'glutdrache', 'wyvern'] as const;
const ALTE_ARTKLASSEN_WOCHEN = [2, 8, 14, 20] as const;

function neueArtklassenId(id: unknown): unknown {
  if (typeof id !== 'string') return id;
  const m = /^J(\d+)-W(\d+)-(dorf|regional|koeniglich)-schau$/.exec(id);
  if (!m) return id;
  const i = (ALTE_ARTKLASSEN_WOCHEN as readonly number[]).indexOf(Number(m[2]));
  if (i < 0) return id;
  const k = (Number(m[1]) - 1) * ALTE_ARTKLASSEN_WOCHEN.length + i;
  return `${id}-${ALTE_ARTKLASSEN_FOLGE[k % ALTE_ARTKLASSEN_FOLGE.length]}`;
}

function mitArtklassenIds(roh: Roh): Roh {
  const w = roh.wettbewerb as Roh | undefined;
  if (!w) return roh;
  const umbenannt = (x: Roh) => ({ ...x, veranstaltungId: neueArtklassenId(x.veranstaltungId) });
  return {
    ...roh,
    wettbewerb: {
      ...w,
      ergebnisse: ((w.ergebnisse ?? []) as Roh[]).map(umbenannt),
      offeneStarts: ((w.offeneStarts ?? []) as Roh[]).map(umbenannt),
      begegnungen: Object.fromEntries(Object.entries((w.begegnungen ?? {}) as Record<string, Roh>).map(([k, b]) => [k, umbenannt(b)])),
    },
  };
}

/**
 * Version 4 → 5: Die kompakte Speicherform der Genome betrifft nur die Datei (die Hülle liest beide Formen).
 * - Stände aus früheren Blöcken der Version 4 (unveröffentlicht) bekommen, was ihnen fehlt: die Artklassen-IDs
 *   (`mitArtklassenIds`), den Zucht-Bereich (`leereZucht`) und Zuwendung und Zeit (`mitZuwendungUndZeit`).
 * - Die Migration archiviert, was der Wochenablauf von nun an archiviert: alte Ranglisten (Podest und eigene Drachen
 *   bleiben, mit Platz) und alte Einladungen. Stände aus früheren Blöcken ohne Wettbewerb oder Post bleiben, wie sie sind.
 */
function vonVersion4(roh: Roh): Roh {
  const ergaenzt = mitZuwendungUndZeit(mitArtklassenIds(roh.zucht ? roh : { ...roh, zucht: leereZucht() }));
  const woche = ergaenzt.woche as number;
  let stand: Roh = { ...ergaenzt, version: 5 };
  const wettbewerb = stand.wettbewerb as Roh | undefined;
  if (Array.isArray(wettbewerb?.ergebnisse)) {
    const ergebnisse = (wettbewerb.ergebnisse as Roh[]).map((e) => {
      if (woche - (e.woche as number) < V4_ARCHIV_NACH_WOCHEN || !Array.isArray(e.rangliste)) return e;
      const rangliste = v4ArchivierteRangliste(e.rangliste as Roh[]);
      return rangliste === e.rangliste ? e : { ...e, rangliste };
    });
    stand = { ...stand, wettbewerb: { ...wettbewerb, ergebnisse } };
  }
  if (Array.isArray(stand.post)) {
    const alt = (b: Roh) => b.art === 'einladung' && woche - (b.woche as number) >= V4_EINLADUNG_AUFBEWAHREN_WOCHEN;
    stand = { ...stand, post: (stand.post as Roh[]).filter((b) => !alt(b)) };
  }
  return stand;
}

/**
 * Version 5 → 6: Erlebte Ausflugsszenen stehen in Version 5 nur im Lebensbuch jedes Drachen (Eintrag `ausflug` mit der
 * Szene als Bezug). Daraus entstehen Anzahl, erste Woche und erster Drache; welche Wahl getroffen wurde, ist unbekannt
 * (leere Liste). Gerüchte und Gegenstände gab es noch nicht.
 */
function vonVersion5(roh: Roh): Roh {
  const erlebt: Record<string, { anzahl: number; ersteWoche: number; ersterDrache: string; gewaehlt: number[] }> = {};
  for (const [id, d] of Object.entries((roh.drachen ?? {}) as Record<string, Roh>)) {
    for (const e of (Array.isArray(d.lebensbuch) ? d.lebensbuch : []) as Roh[]) {
      if (e.art !== V5_LEBENSBUCH_AUSFLUG || typeof e.bezug !== 'string' || typeof e.woche !== 'number') continue;
      const alt = erlebt[e.bezug];
      if (!alt) erlebt[e.bezug] = { anzahl: 1, ersteWoche: e.woche, ersterDrache: id, gewaehlt: [] };
      else {
        alt.anzahl += 1;
        if (e.woche < alt.ersteWoche) Object.assign(alt, { ersteWoche: e.woche, ersterDrache: id });
      }
    }
  }
  return { ...roh, version: 6, ausfluege: { erlebt, geruechte: [], gegenstaende: [] } };
}

/** Migrationen je Ausgangsversion (`von` → `von + 1`). */
export const MIGRATIONEN: Readonly<Record<number, Migration>> = {
  2: vonVersion2,
  3: vonVersion3,
  4: vonVersion4,
  5: vonVersion5,
};

/** Älteste Version, die sich noch laden lässt. */
export const AELTESTE_LADBARE_VERSION = 2;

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
  // Kompakte Genome (ab Version 5) nach dem Schema der Hülle lesen; ältere Stände haben nur ausführliche.
  const ausfuehrlich = huelle.genschema === undefined
    ? pruefeOhneSchema(huelle.stand as Roh)
    : mitAusfuehrlichenGenomen(huelle.stand, leseGenschema(huelle.genschema)) as Roh;
  const ohneZeit = !ausfuehrlich.zeit;
  let stand = migriere(ausfuehrlich, migrationen) as unknown as Spielstand;
  // Stände ohne Zeit (Version 3 und frühe Version 4) haben noch keine gemerkten Halte. Das holt der heutige Code nach;
  // er arbeitet auf dem fertig migrierten Stand in heutiger Form, ist also keine Migration.
  if (ohneZeit) stand = starteZeit(stand);
  stand = ergaenzeAufzaehlungen(stand);
  // Fehlt der Grad, gilt „Ausgewogen“; ein unbekannter (etwa aus einer neueren Fassung) lädt nicht.
  if (stand.schwierigkeit !== undefined && !Object.hasOwn(SCHWIERIGKEITEN, stand.schwierigkeit)) {
    throw new Spielfehler('ungueltigerSpielstand', `Unbekannter Schwierigkeitsgrad „${String(stand.schwierigkeit)}“.`);
  }
  // Ebenso Startweg und Wappen der Gründung (ADR 0031): Fehlen sie, gelten die Vorgaben; Unbekanntes lädt nicht.
  if (stand.gruendung !== undefined && !Object.hasOwn(GRUENDUNGSWEG_NAME, stand.gruendung.weg)) {
    throw new Spielfehler('ungueltigerSpielstand', `Unbekannter Startweg „${String(stand.gruendung.weg)}“.`);
  }
  const wappen = stand.gestuet.wappen;
  if (wappen !== undefined && !(Object.hasOwn(WAPPEN_FARBEN, wappen.feld) && Object.hasOwn(WAPPEN_FARBEN, wappen.figur) && Object.hasOwn(WAPPEN_SYMBOLE, wappen.symbol))) {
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

/** Alte Meistertitel mit Jahreszahl („Dorfmeister Schau, Jahr 1“) → heutige Form ohne Jahr („Dorfmeister in der Schau“). */
const ALTER_MEISTERTITEL_RE = /^(.+), Jahr \d+$/;
const ALTE_MEISTERTITEL: ReadonlyMap<string, string> = new Map(
  LIGA_REIHENFOLGE.flatMap((l) => DISZIPLINEN.map((d) => [`${LIGEN[l].meister} ${DISZIPLIN_NAMEN[d]}`, meistertitel(l, d)] as const)),
);

function bereinigeTitel(titel: readonly string[]): readonly string[] {
  let geaendert = false;
  const neu: string[] = [];
  for (const t of titel) {
    const m = ALTER_MEISTERTITEL_RE.exec(t);
    const ersetzt = m ? (ALTE_MEISTERTITEL.get(m[1]!) ?? t) : t;
    if (ersetzt !== t) geaendert = true;
    if (!neu.includes(ersetzt)) neu.push(ersetzt);
    else geaendert = true;
  }
  return geaendert ? neu : titel;
}

/**
 * Füllt Felder auf, die mit einer Aufzählung wachsen (Kern-Regel 5): die Erfahrung je Disziplin (`DISZIPLINEN`) aller
 * Drachen im Stand und im Angebot der Händler; fehlt eine Disziplin, beginnt sie bei 0. Ebenso die Stufe je Gebäude
 * (`GEBAEUDE`): Fehlt ein Gebäude in einem älteren Stand, bekommt es seine Startstufe (`GEBAEUDE[g].start`). Alte
 * Meistertitel mit Jahreszahl („Dorfmeister Schau, Jahr 1“, Spieltest 2, Nr. 20) werden in die heutige Form ohne Jahr
 * umgeschrieben. Arbeitet auf dem fertig migrierten Stand in heutiger Form, ist also keine Migration. Liefert denselben
 * Stand, wenn nichts fehlt.
 */
export function ergaenzeAufzaehlungen(stand: Spielstand): Spielstand {
  const voll = (d: Drache): Drache => {
    const erfahrung: Partial<Drache['erfahrung']> = d.erfahrung ?? {};
    const mitErfahrung = DISZIPLINEN.every((x) => typeof erfahrung[x] === 'number')
      ? d
      : { ...d, erfahrung: jeDisziplin((x) => erfahrung[x] ?? 0) };
    const titel = bereinigeTitel(mitErfahrung.titel);
    return titel === mitErfahrung.titel ? mitErfahrung : { ...mitErfahrung, titel };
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
  const ahnengalerie = stand.ahnengalerie.map((a) => {
    const titel = bereinigeTitel(a.titel);
    geaendert ||= titel !== a.titel;
    return titel === a.titel ? a : { ...a, titel };
  });
  const gebaeude: Partial<Record<GebaeudeId, number>> = stand.gebaeude ?? {};
  const fehlend = (Object.keys(GEBAEUDE) as GebaeudeId[]).filter((g) => typeof gebaeude[g] !== 'number');
  const mitGebaeuden = fehlend.length === 0 ? stand.gebaeude
    : { ...stand.gebaeude, ...Object.fromEntries(fehlend.map((g) => [g, GEBAEUDE[g].start])) } as Record<GebaeudeId, number>;
  const bruthausTemp = normalisiereBruttemperatur(stand.bruthaus.temperatur);
  const bruthaus = bruthausTemp === stand.bruthaus.temperatur ? stand.bruthaus : { ...stand.bruthaus, temperatur: bruthausTemp };
  // ADR 0037: alte Schau-Artklassen-IDs auf die einheitliche Schau-ID normalisieren und alte „trainieren“-Schwerpunkte freigeben.
  let wettGeaendert = false;
  const ergebnisse = stand.wettbewerb.ergebnisse.map((e) => {
    const id = normalisiereVeranstaltungId(e.veranstaltungId);
    if (id === e.veranstaltungId) return e;
    wettGeaendert = true;
    return { ...e, veranstaltungId: id };
  });
  const offeneStarts = stand.wettbewerb.offeneStarts.map((o) => {
    const id = normalisiereVeranstaltungId(o.veranstaltungId);
    if (id === o.veranstaltungId) return o;
    wettGeaendert = true;
    return { ...o, veranstaltungId: id };
  });
  const begegnungen = stand.wettbewerb.begegnungen
    ? Object.fromEntries(Object.entries(stand.wettbewerb.begegnungen).map(([k, b]) => {
      const id = normalisiereVeranstaltungId(b.veranstaltungId);
      if (id === b.veranstaltungId) return [k, b];
      wettGeaendert = true;
      return [k, { ...b, veranstaltungId: id }];
    }))
    : undefined;
  const wettbewerb = wettGeaendert
    ? { ...stand.wettbewerb, ergebnisse, offeneStarts, ...(begegnungen ? { begegnungen } : {}) }
    : stand.wettbewerb;
  let zuwGeaendert = false;
  const schwerpunkte = stand.zuwendung.schwerpunkte.map((sp) => {
    if (!sp || (sp.taetigkeit as string) !== 'trainieren') return sp;
    zuwGeaendert = true;
    return null;
  });
  const frei = stand.zuwendung.frei.filter((f) => {
    if ((f.vorher.taetigkeit as string) !== 'trainieren') return true;
    zuwGeaendert = true;
    return false;
  });
  const zuwendung = zuwGeaendert ? { ...stand.zuwendung, schwerpunkte, frei } : stand.zuwendung;
  // ADR 0037 Paket E: Kundschafterin Merle ist keine Dauerangestellte mehr; bereits gefertigter Granatring kommt in die Vitrine.
  const personal = stand.personal.filter((p) => (p.rolle as string) !== 'kundschafter' && p.id !== KUNDSCHAFTERIN_ID);
  const personalGeaendert = personal.length !== stand.personal.length;
  let ergebnis: Spielstand = (!geaendert && mitGebaeuden === stand.gebaeude && bruthaus === stand.bruthaus && !wettGeaendert && !zuwGeaendert && !personalGeaendert)
    ? stand
    : { ...stand, drachen, markt: { ...stand.markt, angebot }, ahnengalerie, gebaeude: mitGebaeuden, bruthaus, wettbewerb, zuwendung, personal };
  const ringGefertigt = ergebnis.werkbank?.gefertigt.ring;
  if (ringGefertigt && !(ergebnis.trophaeenzimmer?.fundstuecke ?? []).some((f) => f.id === 'granatring')) {
    ergebnis = nimmFundstueckAuf(ergebnis, 'granatring', ringGefertigt.drachenId ?? '').stand;
  }
  return ergebnis;
}

/** Ohne Genschema darf kein Genom kompakt stehen. */
function pruefeOhneSchema(stand: Roh): Roh {
  for (const d of Object.values((stand.drachen ?? {}) as Record<string, Roh>)) {
    if (typeof d?.genom === 'string') throw new Spielfehler('ungueltigerSpielstand', 'Kompakte Genome ohne Genschema in der Hülle.');
  }
  return stand;
}
