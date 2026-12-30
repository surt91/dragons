/**
 * Mehrere Gestüte nebeneinander (ADR 0050): Verzeichnis, Wechseln, Anlegen, Umbenennen, Löschen.
 *
 * Regeln, an denen kein Weg vorbeiführen darf:
 * - Alle Stände liegen in der `Ablage` (IndexedDB), das Beiwerk des offenen Gestüts im `Speicher` (`localStorage`). Liegt ein
 *   Stand auch im `Speicher`, gilt dieser; er ist nie älter (`stand-schreiber.ts`, ADR 0070).
 * - Erst schreiben, zurücklesen, dann umschalten, dann aufräumen. Ein Abbruch dazwischen lässt jeden Stand lesbar.
 * - Das Verzeichnis ist nur ein Register. Was als Stand vorliegt, aber nicht darin steht, gehört trotzdem dazu.
 *
 * Ohne Svelte und ohne Kern: auch die Notfallanzeige benutzt diese Funktionen.
 */
import type { Ablage, Buendel, PlatzDaten } from './platz-ablage.ts';
import { ERSTER_PLATZ, PLATZ_DATEN, type PlatzDatum, type PlatzId, platzSchluessel, platzZumStand } from './platz-schluessel.ts';
import type { Speicher } from './speicher.ts';

export const VERZEICHNIS_SCHLUESSEL = 'drachengestuet.plaetze.v1';
/** So viele Gestüte lassen sich anlegen. Rettungsplätze (Stand nicht lesbar) dürfen darüber hinausgehen. */
export const PLAETZE_HOECHSTENS = 8;
export const PLATZ_NAME_HOECHSTENS = 40;

/** Was die Liste über ein Gestüt zeigt, ohne seinen Stand zu laden; bei jedem Speichern erneuert. */
export interface Aufschrift {
  readonly gestuet: string;
  readonly woche: number;
  /** Zuletzt gespielt (ms seit 1970). */
  readonly gespielt: number;
  /** Name des geschafften Szenarios (ADR 0056); fehlt = keines geschafft. */
  readonly stern?: string;
}

export interface Platz {
  readonly id: PlatzId;
  /** Eigener Name; `null`: wie das Gestüt. */
  readonly name: string | null;
  /** `null`: noch nie gespeichert oder Verzeichnis verloren. */
  readonly aufschrift: Aufschrift | null;
}

export interface Verzeichnis {
  /** Dieses Gestüt öffnet der nächste Start. */
  readonly aktiv: PlatzId;
  readonly plaetze: readonly Platz[];
}

export interface Umgebung {
  readonly speicher: Speicher;
  readonly ablage: Ablage;
  /** `false`, sobald ein anderer Tab übernommen hat. */
  readonly darfSchreiben: () => boolean;
}

const VOLL = 'Der Browserspeicher ist voll – bitte den Spielstand als Datei sichern.';
const FREMDER_TAB = 'Das Spiel ist in einem anderen Tab offen.';

/** Schreibt und liest zurück. Bei einem Fehler bleibt der alte Wert; liefert dann die Meldung, sonst `null`. */
export function schreibeGeprueft(speicher: Speicher, schluessel: string, wert: string): string | null {
  try {
    speicher.setItem(schluessel, wert);
    if (speicher.getItem(schluessel) === wert) return null;
  } catch (e) {
    if (e instanceof Error && /quota/i.test(`${e.name} ${e.message}`)) return VOLL;
  }
  return 'Der Spielstand konnte nicht im Browser gespeichert werden.';
}

// ---------------------------------------------------------------- Verzeichnis

function alsAufschrift(roh: unknown): Aufschrift | null {
  const a = roh as Partial<Aufschrift> | null | undefined;
  return a && typeof a.gestuet === 'string' && typeof a.woche === 'number' && typeof a.gespielt === 'number'
    ? { gestuet: a.gestuet, woche: a.woche, gespielt: a.gespielt, ...(typeof a.stern === 'string' ? { stern: a.stern } : {}) }
    : null;
}

/** Das gespeicherte Verzeichnis; `null`, wenn es fehlt oder unbrauchbar ist. */
export function leseVerzeichnis(speicher: Speicher): Verzeichnis | null {
  try {
    const v = JSON.parse(speicher.getItem(VERZEICHNIS_SCHLUESSEL) ?? 'null') as { aktiv?: unknown; plaetze?: unknown } | null;
    if (!v || typeof v.aktiv !== 'string' || !v.aktiv || !Array.isArray(v.plaetze)) return null;
    const plaetze = new Map<PlatzId, Platz>();
    for (const p of v.plaetze as (Partial<Platz> | null)[]) {
      if (typeof p?.id !== 'string' || !p.id) continue;
      plaetze.set(p.id, { id: p.id, name: typeof p.name === 'string' && p.name ? p.name : null, aufschrift: alsAufschrift(p.aufschrift) });
    }
    return { aktiv: v.aktiv, plaetze: [...plaetze.values()] };
  } catch {
    return null;
  }
}

/** Plätze, deren Stand im `Speicher` liegt. */
export function plaetzeImSpeicher(speicher: Speicher): PlatzId[] {
  if (typeof speicher.length !== 'number' || !speicher.key) {
    return speicher.getItem(platzSchluessel('spielstand', ERSTER_PLATZ)) ? [ERSTER_PLATZ] : [];
  }
  const ids: PlatzId[] = [];
  for (let i = 0; i < speicher.length; i++) {
    const k = speicher.key(i);
    const id = k === null ? null : platzZumStand(k);
    if (id !== null) ids.push(id);
  }
  return ids.sort((a, b) => Number(b === ERSTER_PLATZ) - Number(a === ERSTER_PLATZ));
}

const leererPlatz = (id: PlatzId): Platz => ({ id, name: null, aufschrift: null });

function ergaenzt(v: Verzeichnis, ids: readonly PlatzId[]): Verzeichnis {
  const fehlend = [...new Set(ids)].filter((id) => !v.plaetze.some((p) => p.id === id));
  return fehlend.length === 0 ? v : { ...v, plaetze: [...v.plaetze, ...fehlend.map(leererPlatz)] };
}

/** Verzeichnis samt allem, was im `Speicher` liegt und nicht darin steht. Ohne Verzeichnis entsteht es neu. */
export function verzeichnisJetzt(speicher: Speicher): Verzeichnis {
  const gefunden = plaetzeImSpeicher(speicher);
  const v = leseVerzeichnis(speicher) ?? { aktiv: gefunden[0] ?? ERSTER_PLATZ, plaetze: [] };
  return ergaenzt(v, [v.aktiv, ...gefunden]);
}

/** Wie `verzeichnisJetzt`, dazu die ruhenden Gestüte; ohne Einträge, zu denen es keinen Stand mehr gibt. */
export async function alleGestuete(speicher: Speicher, ablage: Ablage): Promise<Verzeichnis> {
  let ruhend: PlatzId[];
  try {
    ruhend = await ablage.liste();
  } catch (e) {
    console.warn('Ruhende Gestüte nicht lesbar', e);
    return verzeichnisJetzt(speicher);
  }
  const v = ergaenzt(verzeichnisJetzt(speicher), ruhend);
  const vorhanden = new Set([v.aktiv, ...ruhend, ...plaetzeImSpeicher(speicher)]);
  return { ...v, plaetze: v.plaetze.filter((p) => vorhanden.has(p.id)) };
}

function aendereVerzeichnis(speicher: Speicher, aendere: (v: Verzeichnis) => Verzeichnis): string | null {
  return schreibeGeprueft(speicher, VERZEICHNIS_SCHLUESSEL, JSON.stringify(aendere(verzeichnisJetzt(speicher))));
}

function mitPlatz(v: Verzeichnis, id: PlatzId, neu: Partial<Omit<Platz, 'id'>>): Verzeichnis {
  const e = ergaenzt(v, [id]);
  return { ...e, plaetze: e.plaetze.map((p) => (p.id === id ? { ...p, ...neu } : p)) };
}

/** Erneuert die Aufschrift nach dem Speichern. Welches Gestüt der nächste Start öffnet, ändert sich dabei nicht. */
export function vermerkeAufschrift(speicher: Speicher, id: PlatzId, aufschrift: Aufschrift): string | null {
  return aendereVerzeichnis(speicher, (v) => mitPlatz(v, id, { aufschrift }));
}

/** Der nächste Start öffnet diesen Platz, auch wenn dort noch kein Stand liegt (Rettung, `offener-platz.ts`). */
export function schalteUm(speicher: Speicher, id: PlatzId): string | null {
  return aendereVerzeichnis(speicher, (v) => ({ ...ergaenzt(v, [id]), aktiv: id }));
}

/** Gibt einem Gestüt einen eigenen Namen in der Liste; ein leerer Name nimmt ihn zurück. */
export function benenneUm(speicher: Speicher, id: PlatzId, name: string): string | null {
  const sauber = name.trim().slice(0, PLATZ_NAME_HOECHSTENS).trim();
  return aendereVerzeichnis(speicher, (v) => mitPlatz(v, id, { name: sauber || null }));
}

/** Warum sich kein weiteres Gestüt anlegen lässt; `null`: es geht. */
export function neuesGestuetGrund(v: Verzeichnis): string | null {
  return v.plaetze.length >= PLAETZE_HOECHSTENS ? `Mehr als ${PLAETZE_HOECHSTENS} Gestüte gehen nicht. Lösche zuerst eines.` : null;
}

// ---------------------------------------------------------------- Daten eines Platzes

type Teildaten = Partial<Record<PlatzDatum, string>>;

function datenImSpeicher(speicher: Speicher, id: PlatzId): Teildaten {
  const daten: Teildaten = {};
  for (const was of PLATZ_DATEN) {
    const wert = speicher.getItem(platzSchluessel(was, id));
    if (wert !== null) daten[was] = wert;
  }
  return daten;
}

/** Was außer dem Stand zu einem Gestüt im `Speicher` liegt. */
export function beiwerkIm(speicher: Speicher, id: PlatzId): Omit<Teildaten, 'spielstand'> {
  const { spielstand: _stand, ...beiwerk } = datenImSpeicher(speicher, id);
  return beiwerk;
}

const gleicheDaten = (a: Teildaten | undefined, b: Teildaten | undefined): boolean => PLATZ_DATEN.every((was) => a?.[was] === b?.[was]);

/** Was im `Speicher` liegt, ist nie älter; was dort fehlt, kommt aus der Ablage. Ohne Stand `null`. */
function zusammen(dort: Teildaten | undefined, hier: Teildaten): PlatzDaten | null {
  const spielstand = hier.spielstand ?? dort?.spielstand;
  return spielstand ? { ...dort, ...hier, spielstand } : null;
}

/** Alles zu einem Gestüt, wo immer es liegt. */
export async function datenVon(speicher: Speicher, ablage: Ablage, id: PlatzId): Promise<PlatzDaten | null> {
  const hier = datenImSpeicher(speicher, id);
  try {
    return zusammen((await ablage.hole(id))?.daten, hier);
  } catch (e) {
    if (!hier.spielstand) throw e;
    return zusammen(undefined, hier);
  }
}

/** Entfernt die Daten eines Platzes aus dem `Speicher`; der Stand geht zuletzt. */
function raeumeSpeicher(speicher: Speicher, id: PlatzId): void {
  for (const was of PLATZ_DATEN) speicher.removeItem(platzSchluessel(was, id));
}

/** Der Platz hat danach genau diese Daten im `Speicher`, der Stand zuletzt; bei einem Fehler ist alles wieder wie vorher. */
function schreibeDaten(speicher: Speicher, id: PlatzId, daten: Teildaten): { fehler: string | null; zurueck: () => void } {
  const vorher = PLATZ_DATEN.map((was) => [platzSchluessel(was, id), speicher.getItem(platzSchluessel(was, id))] as const);
  const zurueck = (): void => {
    // Erst alles weg, dann das Alte: So ist für die alten Werte sicher wieder Platz
    for (const [k] of vorher) speicher.removeItem(k);
    for (const [k, wert] of vorher) if (wert !== null) speicher.setItem(k, wert);
  };
  for (const was of PLATZ_DATEN) {
    const wert = daten[was];
    const k = platzSchluessel(was, id);
    if (wert === undefined) speicher.removeItem(k);
    else if (speicher.getItem(k) !== wert) {
      const fehler = schreibeGeprueft(speicher, k, wert);
      if (fehler) {
        zurueck();
        return { fehler, zurueck };
      }
    }
  }
  return { fehler: null, zurueck };
}

// ---------------------------------------------------------------- Wechseln, Anlegen, Löschen

/** Legt ein Gestüt in die Ablage und liest es zurück. `false`: Es steht dort nicht. */
async function legeGeprueft({ ablage, darfSchreiben }: Umgebung, id: PlatzId, daten: PlatzDaten): Promise<boolean> {
  try {
    if (gleicheDaten((await ablage.hole(id))?.daten, daten)) return true;
    await ablage.lege({ id, daten }, darfSchreiben);
    return gleicheDaten((await ablage.hole(id))?.daten, daten);
  } catch (e) {
    console.warn('Gestüt bleibt im Browserspeicher', e);
    return false;
  }
}

/** Plätze, zu denen irgendetwas im `Speicher` liegt. */
function plaetzeMitDaten(speicher: Speicher): PlatzId[] {
  const ids = verzeichnisJetzt(speicher).plaetze.map((p) => p.id);
  return ids.filter((id) => PLATZ_DATEN.some((was) => speicher.getItem(platzSchluessel(was, id)) !== null));
}

/**
 * Räumt alle Gestüte außer dem offenen aus dem `Speicher`. Weggeräumt wird erst, was nachweislich in der Ablage steht.
 * Gelingt das nicht, bleibt das Gestüt, wo es ist.
 */
export async function lagereAus(u: Umgebung): Promise<void> {
  const { speicher, ablage, darfSchreiben } = u;
  for (const id of plaetzeMitDaten(speicher)) {
    try {
      const hier = datenImSpeicher(speicher, id);
      if (id === verzeichnisJetzt(speicher).aktiv) continue;
      const daten = await datenVon(speicher, ablage, id);
      if (!daten || !(await legeGeprueft(u, id, daten))) continue;
      const unveraendert = gleicheDaten(hier, datenImSpeicher(speicher, id));
      if (unveraendert && darfSchreiben() && id !== verzeichnisJetzt(speicher).aktiv) raeumeSpeicher(speicher, id);
    } catch (e) {
      console.warn('Gestüt bleibt im Browserspeicher', e);
    }
  }
}

async function oeffne(u: Umgebung, id: PlatzId, daten: PlatzDaten, neu: Partial<Omit<Platz, 'id'>>): Promise<string | null> {
  const { speicher, darfSchreiben } = u;
  if (!darfSchreiben()) return FREMDER_TAB;
  const { spielstand, ...beiwerk } = daten;
  // Ohne Ablage kommt auch der Stand in den `Speicher`
  const abgelegt = await legeGeprueft(u, id, daten);
  if (!darfSchreiben()) return FREMDER_TAB;
  const { fehler, zurueck } = schreibeDaten(speicher, id, abgelegt ? beiwerk : { ...beiwerk, spielstand });
  if (fehler) return fehler;
  const umschalten = aendereVerzeichnis(speicher, (v) => ({ ...mitPlatz(v, id, neu), aktiv: id }));
  if (umschalten) {
    zurueck();
    return umschalten;
  }
  await lagereAus(u);
  return null;
}

/**
 * Der nächste Start öffnet dieses Gestüt. `pruefe` darf den Stand ablehnen (Meldung), bevor etwas geschrieben ist.
 * Liefert eine Meldung oder `null`; bei einer Meldung ist alles wie vorher.
 */
export async function oeffneGestuet(u: Umgebung, id: PlatzId, pruefe: (stand: string) => string | null = () => null): Promise<string | null> {
  const daten = await datenVon(u.speicher, u.ablage, id);
  if (!daten) return 'Zu diesem Gestüt gibt es keinen Spielstand mehr.';
  return pruefe(daten.spielstand) ?? oeffne(u, id, daten, {});
}

/** Legt ein weiteres Gestüt an und öffnet es beim nächsten Start. */
export async function legeGestuetAn(u: Umgebung, id: PlatzId, daten: PlatzDaten, aufschrift: Aufschrift): Promise<string | null> {
  const v = await alleGestuete(u.speicher, u.ablage);
  if (v.plaetze.some((p) => p.id === id)) throw new Error(`Platz ${id} ist schon vergeben`);
  const grund = neuesGestuetGrund(v);
  if (grund) return grund;
  const fehler = await oeffne(u, id, daten, { aufschrift });
  // Nicht angelegt: Dann darf es auch nicht in der Liste auftauchen
  if (fehler) await u.ablage.loesche(id).catch(() => undefined);
  return fehler;
}

/** Löscht ein ruhendes Gestüt endgültig. Das offene bleibt. */
export async function loescheGestuet({ speicher, ablage, darfSchreiben }: Umgebung, id: PlatzId): Promise<string | null> {
  if (!darfSchreiben()) return FREMDER_TAB;
  if (id === verzeichnisJetzt(speicher).aktiv) return 'Das offene Gestüt lässt sich nicht löschen.';
  try {
    await ablage.loesche(id);
  } catch (e) {
    // Ohne IndexedDB liegt dort auch nichts; der Stand im Speicher lässt sich trotzdem löschen
    if (!datenImSpeicher(speicher, id).spielstand) throw e;
  }
  // Während des Wartens kann ein anderer Tab übernommen und genau dieses Gestüt geöffnet haben
  if (!darfSchreiben()) return FREMDER_TAB;
  raeumeSpeicher(speicher, id);
  return aendereVerzeichnis(speicher, (v) => ({ ...v, plaetze: v.plaetze.filter((p) => p.id !== id) }));
}
