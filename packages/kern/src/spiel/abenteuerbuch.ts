/**
 * Abenteuerbuch und Karte im Kontor (design/systeme/abenteuer.md): reine Abfragen über `stand.ausfluege`, dazu das
 * Lesen einer Seite. Das Buch ist der Text, die Karte das Bild derselben Sache; beide stehen auf `zielLage`.
 *
 * - **Seiten je Ausflugsziel**, in der Reihenfolge der Ziele. Eine Seite gibt es, sobald man dort war oder von dort
 *   etwas gehört hat. Unbekanntes ist unsichtbar: Keine Seite nennt Szenen, die noch niemand erlebt hat, und keine
 *   Schatzsuche, von der das Gestüt nichts weiß. Ist am Ziel noch etwas offen, sagt die Seite nur
 *   „Ich denke, hier gibt es noch mehr zu entdecken.“ (`mehrZuEntdecken`). Das Buch spricht mit der Stimme seines
 *   Autors, als Vermutung, nicht als Spielhinweis (Spieltest 2, Nr. 16).
 * - **Einträge** in drei Zuständen (`EintragZustand`): als Gerücht bekannt, erlebt, abgeschlossen. Erlebte Szenen nennen
 *   das erste Mal (Woche und Drache). Eine Schatzsuche nennt ihre Gerüchte, die erlebten Schritte, die gefundenen
 *   Kartenstücke, den nächsten Schritt (bei einer ungeordneten Gruppe, C1, alle offenen) mit den fehlenden
 *   Gegenständen und am Ende den Schatz mit Finder.
 * - **Expeditionen** (Teil 3) stehen auf der Seite ihrer Region, sobald das Gestüt von ihnen weiß: mit fehlender Ausrüstung
 *   (und was davon an der Werkbank entsteht), Versuchen, dem Drachen, der gerade unterwegs ist, und dem Gelingen.
 * - **Abenteuer** (ADR 0032) stehen wie Schatzsuchen: Gerücht, erlebte Stationen, die nächste. Zu Wegen, die ein Drache
 *   öffnet, schreibt der Autor Anmerkungen (`OEFFNER_ANMERKUNG`): weshalb ein gegangener Weg möglich war (`geoeffnet`)
 *   und nach dem Abschluss die Vermutung, dass ein anderer Drache einen anderen Weg gefunden hätte (`andererWeg`).
 * - **Reihenfolge:** Abenteuer (offene zuerst), offene Schatzsuchen, dann abgeschlossene, dann Expeditionen, dann Szenen
 *   nach dem ersten Mal.
 * - **Neu:** Ein Eintrag ist neu, bis der Spieler seine Seite liest (`liesAbenteuerbuchSeite`) und solange sich sein
 *   Stand (`signatur`) seitdem geändert hat. Gemerkt wird das in `stand.ausfluege.gelesen`.
 */
import { ABENTEUER_TEXTE, GEGENSTAENDE, type GegenstandId, GERUECHTE, type GeruechtId } from './daten/abenteuer.ts';
import { ARTEN } from '../daten/arten.ts';
import { EIGENHEITEN } from './daten/drachenleben.ts';
import { AUSFLUGSZIELE, ALLTAGSSZENEN, WEGWEISER_SZENEN, type AusflugSzeneDef, type AusflugszielId, OEFFNER_ANMERKUNG, type WahlOeffner } from './daten/ausfluege.ts';
import type { ExpeditionId } from './daten/expeditionen.ts';
import { ABENTEUER_IDS, type AbenteuerDef, type AbenteuerId, abenteuerDef } from './daten/abenteuerketten.ts';
import { WERKBANK_SZENEN } from './daten/werkbank.ts';
import { angeboteneZiele } from './ausflug.ts';
import { type ExpeditionInfo, type ExpeditionZustand, expeditionen } from './expedition.ts';
import {
  AUSFLUG_SZENEN, SCHATZSUCHEN, SCHATZSUCHE_IDS, SZENEN_KETTEN, type SchatzsucheDef, type SchatzsucheId, kettenSzenen,
} from './daten/schatzsuchen.ts';
import { BESONDERE_FUNDSTUECKE, type FundstueckId, type Seltenheit } from './daten/trophaeenzimmer.ts';
import { zimmerVon } from './fundstuecke.ts';
import { fuelleText } from './grundlagen.ts';
import { SCHATZSUCHE_DES_GERUECHTS, freieSzeneZurueckgestellt, wartetText } from './geruecht-folge.ts';
import { fehlendeGegenstandIds, lageVon, offeneSzenenDerKette, szeneMoeglich } from './voraussetzungen.ts';
import { type Ausflugsstand, type ErlebteSzene, type ExpeditionsGuete, type Spielstand, Spielfehler } from './typen.ts';

/** Ist der Schatz einer Schatzsuche gehoben (die Grabung, ihr letzter Schritt, abgeschlossen)? */
export function schatzsucheAbgeschlossen(id: SchatzsucheId, a: Ausflugsstand): boolean {
  return a.erlebt[SCHATZSUCHEN[id].schritte.at(-1)!.id]?.abgeschlossen !== undefined;
}

/** Zustand eines Eintrags im Abenteuerbuch. */
export type EintragZustand = 'geruecht' | 'erlebt' | 'abgeschlossen';

/** Das erste Mal: Woche und Drache (Name, solange der Drache im Spielstand steht). */
export interface ErstesMal {
  readonly woche: number;
  readonly drachenId: string;
  readonly drache: string | null;
}

interface EintragBasis {
  /** Stabiler Schlüssel (`szene:<id>`, `schatzsuche:<id>`). */
  readonly schluessel: string;
  /** Stand des Eintrags; ändert er sich, ist der Eintrag wieder neu. */
  readonly signatur: string;
  readonly neu: boolean;
}

export interface SzenenEintrag extends EintragBasis {
  readonly art: 'szene';
  readonly szeneId: string;
  readonly titel: string;
  /**
   * Erlebt oder abgeschlossen; „Gerücht“ heißt hier: noch nicht erlebt, aber bekannt, weil ein gefertigter Schlüssel sie
   * öffnet (`WERKBANK_SZENEN`). Dann ist `anzahl` 0, `erstesMal` `null` und `schluesselId`/`schluesselHinweis` gesetzt.
   */
  readonly zustand: EintragZustand;
  readonly anzahl: number;
  readonly erstesMal: ErstesMal | null;
  /** Gefertigter Schlüssel von der Werkbank, der eine noch unerlebte Szene öffnet, sonst `null`. */
  readonly schluesselId: GegenstandId | null;
  /** Fertige Anmerkung des Buchautors zum passenden Werkbank-Schlüssel (solange noch unerlebt), sonst `null`. */
  readonly schluesselHinweis: string | null;
  /** Anmerkung, wenn die Szene abgeschlossen ist und ein vom Drachen geöffneter Weg ungegangen blieb (ADR 0032), sonst `null`. */
  readonly andererWeg: string | null;
  /** Anmerkung, weshalb ein gegangener, vom Drachen geöffneter Weg möglich war, sonst `null`. */
  readonly geoeffnet: string | null;
}

export interface SchrittEintrag {
  readonly szeneId: string;
  readonly titel: string;
  readonly ziel: AusflugszielId;
  readonly zustand: 'erlebt' | 'abgeschlossen';
  readonly erstesMal: ErstesMal;
}

/** Nächster Schritt einer Schatzsuche oder eines Abenteuers samt fertigen Buchanmerkungen. */
export interface NaechsterSchritt {
  readonly ziel: AusflugszielId;
  readonly titel: string | null;
  /** Ort in Worten: Ziel, dazu der Titel, falls schon erlebt („Küste, Die Kapitänin legt ab“). */
  readonly ort: string;
  readonly fehlt: readonly string[];
  readonly fehltIds: readonly GegenstandId[];
  /** Fertige Anmerkung des Buchautors („Ich vermute, die Spur führt weiter: …“). */
  readonly text: string;
  /** Fertige Anmerkung zu fehlender Ausrüstung („Dafür fehlt mir noch: …“), sonst `null`. */
  readonly fehltText: string | null;
}

export interface SchatzsucheEintrag extends EintragBasis {
  readonly art: 'schatzsuche';
  readonly id: SchatzsucheId;
  readonly name: string;
  readonly zustand: EintragZustand;
  /** Bekannte Gerüchte der Schatzsuche (Texte), die Ankündigung zuerst. */
  readonly geruechte: readonly string[];
  /** Erlebte Schritte in ihrer Reihenfolge. */
  readonly schritte: readonly SchrittEintrag[];
  /** Gefundene Gegenstände der Schatzsuche (Kartenstücke), Namen. */
  readonly funde: readonly string[];
  /**
   * Was als Nächstes kommt, wenn das Gestüt es wissen kann (Gerücht gehört bzw. voriger Schritt abgeschlossen): Ziel,
   * Titel, falls schon erlebt, fehlende Gegenstände und fertige Anmerkungstexte. Leer, wenn nichts offensteht.
   */
  readonly naechste: readonly NaechsterSchritt[];
  /** Fertige Anmerkung zu `naechste` (eine Spur oder mehrere Orte zugleich), sonst `null`. */
  readonly naechsteText: string | null;
  /** Der gehobene Schatz mit Finder, sonst `null`. */
  readonly schatz: {
    readonly id: FundstueckId; readonly name: string; readonly seltenheit: Seltenheit; readonly woche: number;
    readonly drachenId: string; readonly drache: string | null;
  } | null;
  /** Das erste Mal eines Schritts, `null`, solange es nur ein Gerücht ist. */
  readonly erstesMal: ErstesMal | null;
}

export interface ExpeditionEintrag extends EintragBasis {
  readonly art: 'expedition';
  readonly id: ExpeditionId;
  readonly name: string;
  readonly beschreibung: string;
  /** Wildfang-Reise, die immer wieder geht (ADR 0051); sie bleibt auch gelungen `erlebt`. */
  readonly wiederholbar: boolean;
  /** Bekannt (noch nicht versucht), versucht (`erlebt`) oder gelungen (`abgeschlossen`). */
  readonly zustand: EintragZustand;
  readonly versuche: number;
  /** Fehlende Ausrüstung (Namen) und davon, was an der Werkbank entsteht. */
  readonly fehlt: readonly string[];
  readonly ausWerkbank: readonly string[];
  /** Fertige Anmerkung zu fehlender Ausrüstung („Mir fehlt noch: …“), sonst `null`. */
  readonly fehltText: string | null;
  /** Fertige Anmerkung zur Werkbank („An der Werkbank kann ich das fertigen: …“), sonst `null`. */
  readonly werkbankText: string | null;
  /** Name des Drachen, der gerade dorthin unterwegs ist, sonst `null`. */
  readonly unterwegs: string | null;
  readonly erstesMal: ErstesMal | null;
  /** Woche des Gelingens (bei Wildfang-Reisen des letzten), sonst `null`. */
  readonly gelungen: number | null;
  /** Güte des Gelingens, sonst `null`. */
  readonly guete: ExpeditionsGuete | null;
}

/** Ein Abenteuer mit mehreren Stationen (ADR 0032, `ABENTEUER`). */
export interface AbenteuerEintrag extends EintragBasis {
  readonly art: 'abenteuer';
  readonly id: AbenteuerId;
  readonly name: string;
  readonly zustand: EintragZustand;
  /** Das ankündigende Gerücht (Text), sobald bekannt. */
  readonly geruechte: readonly string[];
  /** Erlebte Stationen in ihrer Reihenfolge. */
  readonly schritte: readonly SchrittEintrag[];
  /**
   * Die nächsten Stationen, wenn die Kette sie schon erlaubt (wie bei der Schatzsuche); bei einer ungeordneten Gruppe
   * (C1) alle offenen nebeneinander.
   */
  readonly naechste: readonly NaechsterSchritt[];
  readonly naechsteText: SchatzsucheEintrag['naechsteText'];
  /** Besonderes Fundstück aus diesem Abenteuer mit Finder, sobald abgeschlossen und erhalten, sonst `null`. */
  readonly fund: SchatzsucheEintrag['schatz'];
  /** Anmerkung, wenn das Abenteuer abgeschlossen ist und an einer Station ein geöffneter Weg ungegangen blieb, sonst `null`. */
  readonly andererWeg: string | null;
  /** Anmerkung, weshalb ein gegangener, vom Drachen geöffneter Weg möglich war (der erste), sonst `null`. */
  readonly geoeffnet: string | null;
  readonly erstesMal: ErstesMal | null;
}

export type AbenteuerbuchEintrag = SzenenEintrag | SchatzsucheEintrag | ExpeditionEintrag | AbenteuerEintrag;

export interface AbenteuerbuchSeite {
  readonly ziel: AusflugszielId;
  readonly name: string;
  /** Mindestens eine Szene an diesem Ziel erlebt. */
  readonly besucht: boolean;
  readonly eintraege: readonly AbenteuerbuchEintrag[];
  /** Am Ziel gibt es noch Unerlebtes oder eine offene Schatzsuche (`mehrText`). */
  readonly mehrZuEntdecken: boolean;
  /** Mindestens ein Eintrag ist neu. */
  readonly neu: boolean;
}

export interface Abenteuerbuch {
  /** Sichtbare Seiten in der Reihenfolge der Ziele. */
  readonly seiten: readonly AbenteuerbuchSeite[];
  /** Zahl der neuen Einträge (für ein Zeichen am Buch). */
  readonly neu: number;
  /** Anmerkung für `mehrZuEntdecken` („Ich denke, hier gibt es noch mehr zu entdecken.“). */
  readonly mehrText: string;
}

// ---------------------------------------------------------------- Ableitungen

const ZIELE = Object.keys(AUSFLUGSZIELE) as AusflugszielId[];


/** Gerüchte einer Schatzsuche, die Ankündigung zuerst. */
function geruechteDer(id: SchatzsucheId): GeruechtId[] {
  return [...SCHATZSUCHE_DES_GERUECHTS].filter(([, s]) => s === id).map(([g]) => g)
    .sort((a, b) => Number(b === SCHATZSUCHEN[id].geruecht) - Number(a === SCHATZSUCHEN[id].geruecht));
}

/**
 * Gab es in der Szene einen Weg, den ein Drache öffnet und den das Gestüt nie genommen hat (ADR 0032)? Der erste solche
 * Öffner, sonst `null`. Abgeleitet aus den getroffenen Wahlen, nicht gespeichert; das Buch nennt es erst nach dem
 * Abschluss.
 */
export function andererWeg(def: AusflugSzeneDef, e: ErlebteSzene): WahlOeffner | null {
  return def.wahl.find((w, i) => w.oeffnetDurch !== undefined && !e.gewaehlt.includes(i))?.oeffnetDurch ?? null;
}

/** Der erste vom Drachen geöffnete Weg, den das Gestüt in der Szene gegangen ist, sonst `null`. */
export function geoeffneterWeg(def: AusflugSzeneDef, e: ErlebteSzene): WahlOeffner | null {
  return def.wahl.find((w, i) => w.oeffnetDurch !== undefined && e.gewaehlt.includes(i))?.oeffnetDurch ?? null;
}

const BESCHAEFTIGUNG_WORTE = {
  spielen: { wer: 'ein verspielter Drache', weil: 'gern spielt' },
  fliegen: { wer: 'ein flugbegeisterter Drache', weil: 'gern fliegt' },
  schwimmen: { wer: 'ein Drache mit Freude am Wasser', weil: 'gern schwimmt' },
  graben: { wer: 'ein Drache mit Freude am Graben', weil: 'gern gräbt' },
  sonnenbaden: { wer: 'ein sonnenhungriger Drache', weil: 'gern in der Sonne liegt' },
} as const;

/** Formt den Satzteil einer Eigenheit („ist ein Sternengucker“, „hat Lampenfieber“) für die Buchautor-Notiz in Vergangenheit. */
function eigenheitWeil(satz: string): string {
  if (satz.startsWith('ist ')) return `${satz.slice(4)} war`;
  if (satz.startsWith('hat ')) return `${satz.slice(4)} hatte`;
  return satz;
}

/** Wer oder was einen Weg öffnet, in den Worten des Buchautors (`OEFFNER_ANMERKUNG`). */
function oeffnerWorte(o: WahlOeffner): { readonly wer: string; readonly weil: string } {
  switch (o.art) {
    case 'wesen': return OEFFNER_ANMERKUNG.wesen[o.zug];
    case 'wert': return OEFFNER_ANMERKUNG.wert[o.attribut];
    case 'art': return { wer: `ein ${ARTEN[o.spielArt].name}`, weil: `ein ${ARTEN[o.spielArt].name} war` };
    case 'eigenheit': {
      const def = EIGENHEITEN[o.eigenheit];
      return { wer: `ein Drache mit der Eigenheit ${def.name}`, weil: eigenheitWeil(def.satz) };
    }
    case 'beschaeftigung': return BESCHAEFTIGUNG_WORTE[o.beschaeftigung];
    default: return o satisfies never;
  }
}

/** Die Anmerkungen des Buchautors zu den geöffneten Wegen mehrerer erlebter Szenen (eine Szene oder die Stationen eines Abenteuers). */
function anmerkungen(erlebt: readonly { readonly def: AusflugSzeneDef; readonly e: ErlebteSzene }[], abgeschlossen: boolean): Pick<SzenenEintrag, 'andererWeg' | 'geoeffnet'> {
  const anders = abgeschlossen ? erlebt.map((x) => andererWeg(x.def, x.e)).find((o) => o !== null) ?? null : null;
  const gegangen = erlebt.map((x) => geoeffneterWeg(x.def, x.e)).find((o) => o !== null) ?? null;
  return {
    andererWeg: anders ? OEFFNER_ANMERKUNG.andererWeg.replace('{wer}', oeffnerWorte(anders).wer) : null,
    geoeffnet: gegangen ? OEFFNER_ANMERKUNG.geoeffnet.replace('{weil}', oeffnerWorte(gegangen).weil) : null,
  };
}

function erstesMal(stand: Spielstand, e: ErlebteSzene): ErstesMal {
  return { woche: e.ersteWoche, drachenId: e.ersterDrache, drache: stand.drachen[e.ersterDrache]?.rufname ?? null };
}

function titelVon(stand: Spielstand, titel: string, e: ErlebteSzene): string {
  return fuelleText(titel, stand.drachen[e.ersterDrache] ?? null);
}

/** Fertigt einen nächsten Schritt einer Kette (Schatzsuche oder Abenteuer) samt fertigen Buchanmerkungen. */
function naechsterSchritt(stand: Spielstand, szene: AusflugSzeneDef): NaechsterSchritt {
  const a = stand.ausfluege;
  const titel = a.erlebt[szene.id] ? titelVon(stand, szene.titel, a.erlebt[szene.id]!) : null;
  const fehltIds = fehlendeGegenstandIds(szene.voraussetzungen, a);
  const fehlt = fehltIds.map((g) => GEGENSTAENDE[g].name);
  const ort = `${AUSFLUGSZIELE[szene.ziel].name}${titel ? `, ${titel}` : ''}`;
  return {
    ziel: szene.ziel, titel, ort, fehlt, fehltIds,
    text: ABENTEUER_TEXTE.spurFuehrt.replaceAll('{ort}', ort),
    fehltText: fehlt.length > 0 ? ABENTEUER_TEXTE.dafuerFehlt.replaceAll('{liste}', fehlt.join(', ')) : null,
  };
}

/** Anmerkung zu den nächsten Schritten: eine Spur, mehrere Orte zugleich (C1), sonst worauf die Kette wartet, oder nichts. */
function naechsteText(naechste: readonly NaechsterSchritt[], wartet: string | null): string | null {
  if (naechste.length === 0) return wartet;
  if (naechste.length === 1) return naechste[0]!.text;
  const orte = naechste.map((n) => AUSFLUGSZIELE[n.ziel].name);
  return ABENTEUER_TEXTE.spurenFuehren.replaceAll('{orte}', `${orte.slice(0, -1).join(', ')} und ${orte.at(-1)!}`);
}

/** Welcher gefertigte Werkbank-Schlüssel eine Szene öffnet, sonst `null`. */
function werkbankSchluessel(szene: AusflugSzeneDef): GegenstandId | null {
  const v = szene.voraussetzungen?.find((x) => x.art === 'gegenstand' && GEGENSTAENDE[x.gegenstand].herkunft.art === 'werkbank');
  return v?.art === 'gegenstand' ? v.gegenstand : null;
}

/** Besonderes Fundstück samt Finder aus dem Trophäenzimmer, sonst `null`. */
function fundAnzeige(stand: Spielstand, id: FundstueckId): SchatzsucheEintrag['schatz'] {
  const fund = zimmerVon(stand).fundstuecke.find((f) => f.id === id);
  if (!fund) return null;
  return {
    id, name: BESONDERE_FUNDSTUECKE[id].name, seltenheit: BESONDERE_FUNDSTUECKE[id].seltenheit, woche: fund.woche,
    drachenId: fund.drachenId, drache: stand.drachen[fund.drachenId]?.rufname ?? null,
  };
}

/** Stand einer Schatzsuche (ohne Rücksicht darauf, ob sie sichtbar ist). */
function schatzsucheEintrag(stand: Spielstand, id: SchatzsucheId): Omit<SchatzsucheEintrag, 'neu'> | null {
  const def: SchatzsucheDef = SCHATZSUCHEN[id];
  const a = stand.ausfluege;
  const geruechte = geruechteDer(id).filter((g) => a.geruechte.includes(g));
  const schritte: SchrittEintrag[] = def.schritte.flatMap((s) => {
    const e = a.erlebt[s.id];
    return e ? [{ szeneId: s.id, titel: titelVon(stand, s.titel, e), ziel: s.ziel, zustand: e.abgeschlossen === undefined ? 'erlebt' as const : 'abgeschlossen' as const, erstesMal: erstesMal(stand, e) }] : [];
  });
  if (geruechte.length === 0 && schritte.length === 0) return null;
  const abgeschlossen = schatzsucheAbgeschlossen(id, a);
  const zustand: EintragZustand = abgeschlossen ? 'abgeschlossen' : schritte.length > 0 ? 'erlebt' : 'geruecht';
  const szenen = kettenSzenen({ art: 'schatzsuche', id });
  const funde = [...new Set(def.schritte.flatMap((s) => s.wahl.flatMap((w) => (w.ergebnis.gegenstand ? [w.ergebnis.gegenstand] : []))))]
    .filter((g) => a.gegenstaende.includes(g)).map((g) => GEGENSTAENDE[g].name);
  // Nächster Schritt: der erste nicht abgeschlossene, wenn die Kette ihn schon erlaubt.
  const naechste = abgeschlossen ? [] : offeneSzenenDerKette(szenen, a).map((x) => naechsterSchritt(stand, x));
  const schatz = abgeschlossen ? fundAnzeige(stand, def.fund) : null;
  const ersteSchritte = [...schritte].sort((x, y) => x.erstesMal.woche - y.erstesMal.woche);
  return {
    art: 'schatzsuche', schluessel: `schatzsuche:${id}`,
    signatur: [zustand, schritte.length, schritte.filter((s) => s.zustand === 'abgeschlossen').length, geruechte.length, funde.length].join('|'),
    id, name: def.name, zustand, geruechte: geruechte.map((g) => GERUECHTE[g].text), schritte, funde, naechste,
    naechsteText: naechsteText(naechste, null), schatz,
    erstesMal: ersteSchritte[0]?.erstesMal ?? null,
  };
}

/** Ist das Abenteuer abgeschlossen (seine letzte Station abgeschlossen)? */
export function abenteuerAbgeschlossen(id: AbenteuerId, a: Ausflugsstand): boolean {
  const letzte = abenteuerDef(id).stationen.at(-1);
  return letzte !== undefined && a.erlebt[letzte.id]?.abgeschlossen !== undefined;
}

/** Stand eines Abenteuers (ohne Rücksicht darauf, ob es sichtbar ist); `null`, solange das Gestüt nichts davon weiß. */
function abenteuerEintrag(stand: Spielstand, id: AbenteuerId): Omit<AbenteuerEintrag, 'neu'> | null {
  const def: AbenteuerDef = abenteuerDef(id);
  const a = stand.ausfluege;
  const bekannt = a.geruechte.includes(def.geruecht);
  const szenen = kettenSzenen({ art: 'abenteuer', id });
  const schritte: SchrittEintrag[] = def.stationen.flatMap((st) => {
    const e = a.erlebt[st.id];
    return e ? [{ szeneId: st.id, titel: titelVon(stand, st.titel, e), ziel: st.ziel, zustand: e.abgeschlossen === undefined ? 'erlebt' as const : 'abgeschlossen' as const, erstesMal: erstesMal(stand, e) }] : [];
  });
  if (!bekannt && schritte.length === 0) return null;
  const abgeschlossen = abenteuerAbgeschlossen(id, a);
  const zustand: EintragZustand = abgeschlossen ? 'abgeschlossen' : schritte.length > 0 ? 'erlebt' : 'geruecht';
  const naechste = abgeschlossen ? [] : offeneSzenenDerKette(szenen, a).map((x) => naechsterSchritt(stand, x));
  const fund = abgeschlossen
    ? def.stationen.flatMap((st) => st.wahl)
      .map((w) => w.ergebnis.besonderesFundstueck)
      .filter((f): f is FundstueckId => f !== undefined)
      .map((f) => fundAnzeige(stand, f))
      .find((x) => x !== null) ?? null
    : null;
  const notizen = anmerkungen(szenen.flatMap((x) => (a.erlebt[x.id] ? [{ def: x, e: a.erlebt[x.id]! }] : [])), abgeschlossen);
  const ersteSchritte = [...schritte].sort((x, y) => x.erstesMal.woche - y.erstesMal.woche);
  return {
    art: 'abenteuer', schluessel: `abenteuer:${id}`,
    signatur: [zustand, schritte.length, schritte.filter((x) => x.zustand === 'abgeschlossen').length].join('|'),
    id, name: def.name, zustand, geruechte: bekannt ? [GERUECHTE[def.geruecht].text] : [], schritte, naechste, naechsteText: naechsteText(naechste, bekannt && !abgeschlossen ? wartetText(szenen, a) : null), fund, ...notizen,
    erstesMal: ersteSchritte[0]?.erstesMal ?? null,
  };
}

/** Zustand einer Expedition im Buch: bekannt wie ein Gerücht, versucht wie erlebt, gelungen abgeschlossen. */
const BUCH_ZUSTAND = {
  bekannt: 'geruecht', versucht: 'erlebt', gelungen: 'abgeschlossen',
} as const satisfies Readonly<Record<ExpeditionZustand, EintragZustand>>;

/** Stand einer Expedition im Buch. */
function expeditionEintrag(stand: Spielstand, x: ExpeditionInfo): Omit<ExpeditionEintrag, 'neu'> {
  const zustand = BUCH_ZUSTAND[x.zustand];
  const fehlend = x.braucht.filter((b) => !b.vorhanden);
  const fehlt = fehlend.map((b) => b.name);
  const ausWerkbank = fehlend.filter((b) => b.werkbank).map((b) => b.name);
  const e = x.erlebt;
  return {
    art: 'expedition', schluessel: `expedition:${x.id}`, signatur: [zustand, x.versuche, fehlt.length, x.unterwegs ?? ''].join('|'),
    id: x.id, name: x.name, beschreibung: x.beschreibung, wiederholbar: x.wiederholbar, zustand, versuche: x.versuche,
    fehlt, ausWerkbank,
    fehltText: fehlt.length > 0 ? ABENTEUER_TEXTE.mirFehlt.replaceAll('{liste}', fehlt.join(', ')) : null,
    werkbankText: ausWerkbank.length > 0 ? ABENTEUER_TEXTE.werkbankLiesse.replaceAll('{liste}', ausWerkbank.join(', ')) : null,
    unterwegs: x.unterwegs ? stand.drachen[x.unterwegs]?.rufname ?? null : null,
    erstesMal: e ? { woche: e.ersteWoche, drachenId: e.ersterDrache, drache: stand.drachen[e.ersterDrache]?.rufname ?? null } : null,
    gelungen: e?.gelungen ?? null,
    guete: e?.gelungen !== undefined ? e.guete ?? 'gelungen' : null,
  };
}

/** Szenen, die im Buch einzeln stehen: die alltäglichen, die Wegweiser und die, die ein Stück der Werkbank öffnet. */
const EINZELSZENEN = [...ALLTAGSSZENEN, ...WEGWEISER_SZENEN, ...WERKBANK_SZENEN];
const WEGWEISER_IDS: ReadonlySet<string> = new Set(WEGWEISER_SZENEN.map((x) => x.id));
const WERKBANK_SZENE_IDS: ReadonlySet<string> = new Set(WERKBANK_SZENEN.map((x) => x.id));

interface ZielLage {
  readonly besucht: boolean;
  /** Sichtbare Schatzsuchen, deren Schatz an diesem Ziel liegt. */
  readonly schatzsuchen: readonly Omit<SchatzsucheEintrag, 'neu'>[];
  /** Bekannte Expeditionen, die hier beginnen. */
  readonly expeditionen: readonly Omit<ExpeditionEintrag, 'neu'>[];
  /** Bekannte Abenteuer mit ihrer Seite an diesem Ziel. */
  readonly abenteuer: readonly Omit<AbenteuerEintrag, 'neu'>[];
  readonly szenen: readonly Omit<SzenenEintrag, 'neu'>[];
  readonly mehrZuEntdecken: boolean;
}

/** Was das Gestüt über ein Ziel weiß: Grundlage für Seite und Karte. */
function zielLage(stand: Spielstand, ziel: AusflugszielId): ZielLage {
  const a = stand.ausfluege;
  const amZiel = AUSFLUG_SZENEN.filter((x) => x.ziel === ziel);
  const besucht = amZiel.some((x) => a.erlebt[x.id] !== undefined);
  const schatzsuchen = SCHATZSUCHE_IDS.filter((id) => SCHATZSUCHEN[id].ziel === ziel)
    .flatMap((id) => schatzsucheEintrag(stand, id) ?? []);
  const szenen = EINZELSZENEN.filter((x) => x.ziel === ziel).flatMap((x): Omit<SzenenEintrag, 'neu'>[] => {
    const e = a.erlebt[x.id];
    // Was ein gefertigter Gegenstand der Werkbank öffnet, ist bekannt, sobald er da ist (das Buch nennt ihn passend).
    if (!e && WERKBANK_SZENE_IDS.has(x.id) && szeneMoeglich(x, a, lageVon(stand))) {
      const werkzeug = werkbankSchluessel(x);
      return [{
        art: 'szene', schluessel: `szene:${x.id}`, signatur: 'geruecht', szeneId: x.id, titel: fuelleText(x.titel, null), zustand: 'geruecht',
        anzahl: 0, erstesMal: null, schluesselId: werkzeug,
        schluesselHinweis: werkzeug ? ABENTEUER_TEXTE.schluesselPasst.replaceAll('{gegenstand}', GEGENSTAENDE[werkzeug].name) : null,
        andererWeg: null, geoeffnet: null,
      }];
    }
    if (!e) return [];
    const zustand = e.abgeschlossen === undefined ? 'erlebt' as const : 'abgeschlossen' as const;
    return [{
      art: 'szene', schluessel: `szene:${x.id}`, signatur: zustand, szeneId: x.id, titel: titelVon(stand, x.titel, e), zustand,
      anzahl: e.anzahl, erstesMal: erstesMal(stand, e), schluesselId: null, schluesselHinweis: null, ...anmerkungen([{ def: x, e }], zustand === 'abgeschlossen'),
    }];
  });
  const abenteuer = ABENTEUER_IDS.filter((id) => abenteuerDef(id).ziel === ziel).flatMap((id) => abenteuerEintrag(stand, id) ?? []);
  const offeneSchatzsuche = SCHATZSUCHE_IDS.some((id) => SCHATZSUCHEN[id].ziel === ziel && !schatzsucheAbgeschlossen(id, a));
  // Expeditionen und Spur-Abenteuer (`nurUeberSpur`) zählen nicht zu „mehr zu entdecken“ bei normalen Ausflügen:
  // Sie stehen selbst im Buch; ihre Gerücht-Szenen sind gewöhnliche Szenen und halten die Anmerkung bis zur Entdeckung aktiv.
  const hier = expeditionen(stand).filter((x) => x.region === ziel).map((x) => expeditionEintrag(stand, x));
  return {
    besucht, schatzsuchen, expeditionen: hier, abenteuer, szenen,
    mehrZuEntdecken: !AUSFLUGSZIELE[ziel].amHof && (
      offeneSchatzsuche || amZiel.some((x) => !x.nurUeberSpur && !WEGWEISER_IDS.has(x.id) && a.erlebt[x.id] === undefined && !freieSzeneZurueckgestellt(x, a))
    ),
  };
}

const RANG: Readonly<Record<EintragZustand, number>> = { geruecht: 0, erlebt: 0, abgeschlossen: 1 };

function seite(stand: Spielstand, ziel: AusflugszielId): AbenteuerbuchSeite | null {
  const l = zielLage(stand, ziel);
  if (!l.besucht && l.schatzsuchen.length === 0 && l.expeditionen.length === 0 && l.abenteuer.length === 0 && l.szenen.length === 0) return null;
  const gelesen = stand.ausfluege.gelesen ?? {};
  const mitNeu = <T extends { schluessel: string; signatur: string }>(e: T): T & { neu: boolean } => ({ ...e, neu: gelesen[e.schluessel] !== e.signatur });
  const schatzsuchen = [...l.schatzsuchen].sort((x, y) => RANG[x.zustand] - RANG[y.zustand]).map(mitNeu);
  const szenen = [...l.szenen].sort((x, y) => (x.erstesMal?.woche ?? -1) - (y.erstesMal?.woche ?? -1)).map(mitNeu);
  const expeditionenHier = [...l.expeditionen].sort((x, y) => RANG[x.zustand] - RANG[y.zustand]).map(mitNeu);
  const abenteuer = [...l.abenteuer].sort((x, y) => RANG[x.zustand] - RANG[y.zustand]).map(mitNeu);
  const eintraege: AbenteuerbuchEintrag[] = [...abenteuer, ...schatzsuchen, ...expeditionenHier, ...szenen];
  return {
    ziel, name: AUSFLUGSZIELE[ziel].name, besucht: l.besucht, eintraege, mehrZuEntdecken: l.mehrZuEntdecken, neu: eintraege.some((e) => e.neu),
  };
}

// ---------------------------------------------------------------- Abfragen

/** Das Abenteuerbuch: sichtbare Seiten und die Zahl neuer Einträge. */
export function abenteuerbuch(stand: Spielstand): Abenteuerbuch {
  const seiten = ZIELE.flatMap((z) => seite(stand, z) ?? []);
  return { seiten, neu: seiten.reduce((n, s) => n + s.eintraege.filter((e) => e.neu).length, 0), mehrText: ABENTEUER_TEXTE.mehrZuEntdecken };
}

/** Eine Seite des Buchs, oder `null`, wenn es sie (noch) nicht gibt. */
export function abenteuerbuchSeite(stand: Spielstand, ziel: string): AbenteuerbuchSeite | null {
  return Object.hasOwn(AUSFLUGSZIELE, ziel) ? seite(stand, ziel as AusflugszielId) : null;
}

/** Prüft, ob eine Seite gelesen werden kann; Grund oder `null`. */
export function pruefeAbenteuerbuchSeite(stand: Spielstand, ziel: string): string | null {
  if (!Object.hasOwn(AUSFLUGSZIELE, ziel)) return ABENTEUER_TEXTE.zielUnbekannt;
  if (!abenteuerbuchSeite(stand, ziel)) return ABENTEUER_TEXTE.seiteLeer;
  return null;
}

/** Liest eine Seite: Ihre Einträge sind danach nicht mehr neu (bis sich ihr Stand ändert). */
export function liesAbenteuerbuchSeite(stand: Spielstand, ziel: string): Spielstand {
  const grund = pruefeAbenteuerbuchSeite(stand, ziel);
  if (grund) throw new Spielfehler('abenteuerbuch', grund);
  const s = abenteuerbuchSeite(stand, ziel)!;
  if (!s.neu) return stand;
  const gelesen = { ...(stand.ausfluege.gelesen ?? {}), ...Object.fromEntries(s.eintraege.map((e) => [e.schluessel, e.signatur])) };
  return { ...stand, ausfluege: { ...stand.ausfluege, gelesen } };
}

// ---------------------------------------------------------------- Karte im Kontor

/** Zustand eines Ausflugsziels auf der Karte im Kontor (design/systeme/abenteuer.md, „Karte im Kontor“). */
export type KartenZustand = 'unbekannt' | 'besucht' | 'abgeschlossen';

export interface KartenOrt {
  /** Unbekannt (noch nie dort), besucht, abgeschlossen (ein Schatz gehoben, ein Abenteuer abgeschlossen oder eine Expedition gelungen). */
  readonly zustand: KartenZustand;
  /** Die Reisekarte bietet das Ziel als Ausflug an (`angeboteneZiele`): Es steht auch vor dem ersten Besuch mit Namen auf der Karte. */
  readonly angeboten: boolean;
  /** Schatzsuchen, deren Schatz hier gehoben ist (je eine gemalte Einzelheit, etwa ein Kreuz). */
  readonly gehoben: readonly SchatzsucheId[];
  /** Eine bekannte Schatzsuche oder ein bekanntes Abenteuer ist hier noch offen (das Buch nennt sie schon). */
  readonly offen: boolean;
  /**
   * Bekannte Expeditionen, die hier beginnen: Zustand im Buch, ob gerade ein Drache dorthin unterwegs ist und ob sie noch
   * zu unternehmen ist (`offen`: weder gelungen noch unterwegs; was für den Aufbruch noch fehlt, sagt die Planung).
   */
  readonly expeditionen: readonly {
    readonly id: ExpeditionId; readonly name: string; readonly zustand: EintragZustand; readonly unterwegs: boolean; readonly offen: boolean;
  }[];
}

/** Hat eine bekannte Kette (Schatzsuche oder Abenteuer) gerade eine offene Station an diesem Ziel? */
function offeneSpurAmZiel(stand: Spielstand, ziel: AusflugszielId): boolean {
  const a = stand.ausfluege;
  return SZENEN_KETTEN.some((k) => a.geruechte.includes(k.geruecht) && offeneSzenenDerKette(k.szenen, a).some((x) => x.ziel === ziel));
}

/**
 * Die Karte im Kontor füllt sich mit dem Erlebten: je Ausflugsziel derselbe Stand wie im Abenteuerbuch, nichts
 * gespeichert. Sie verrät nicht mehr als das Buch und die Reisekarte, deren Ziele der Spieler ohnehin kennt.
 */
export function karte(stand: Spielstand): Readonly<Record<AusflugszielId, KartenOrt>> {
  const angebot = new Set(angeboteneZiele().map((z) => z.id));
  const ort = (ziel: AusflugszielId): KartenOrt => {
    const l = zielLage(stand, ziel);
    const gehoben = l.schatzsuchen.filter((s) => s.zustand === 'abgeschlossen').map((s) => s.id);
    const abenteuerFertig = l.abenteuer.some((x) => x.zustand === 'abgeschlossen');
    const gelungen = l.expeditionen.some((x) => x.zustand === 'abgeschlossen');
    const zustand: KartenZustand = gehoben.length > 0 || abenteuerFertig || gelungen ? 'abgeschlossen' : l.besucht ? 'besucht' : 'unbekannt';
    return {
      zustand, angeboten: angebot.has(ziel), gehoben,
      offen: l.schatzsuchen.some((s) => s.zustand !== 'abgeschlossen')
        || l.abenteuer.some((x) => x.zustand !== 'abgeschlossen')
        || l.szenen.some((s) => s.zustand === 'geruecht')
        || offeneSpurAmZiel(stand, ziel),
      expeditionen: l.expeditionen.map((x) => {
        const unterwegs = x.unterwegs !== null;
        return { id: x.id, name: x.name, zustand: x.zustand, unterwegs, offen: !unterwegs && x.zustand !== 'abgeschlossen' };
      }),
    };
  };
  return Object.fromEntries(ZIELE.map((z) => [z, ort(z)])) as Record<AusflugszielId, KartenOrt>;
}
