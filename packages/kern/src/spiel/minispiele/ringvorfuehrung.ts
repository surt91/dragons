/**
 * Ringvorführung (Schau-Minispiel): Ablauf, Wertung und simulierte Vorführungen, ohne DOM.
 *
 * Ablauf: Erscheinung (der Richter hält je Teil der Erscheinung ein Schild hoch, dann die Summe; `erscheinungsphase`),
 * Vorlauf, dann vier Laufabschnitte im Wechsel mit vier Präsentationsmomenten. Nach jedem Moment hält der
 * Richter das Schild mit den Punkten der Runde hoch (`wertungspause`); ein Countdown zählt bis zum nächsten Takt.
 * - Ringlauf: Der Spieler hält den Takt des Drachen. Wenig Gelassenheit → unruhiger,
 *   ungleichmäßiger Takt (schwerer zu treffen).
 * - Präsentation: In jedem Moment wählt der Spieler eine von drei Stärken. Wertvoll ist,
 *   was der eigene Drache gut kann, was der Richter mag und worauf er gerade schaut.
 *
 * `p` misst die Ausführung relativ zum eigenen Drachen: Jeder Moment wird zwischen der
 * schlechtesten und der besten Wahl DIESES Drachen normiert, der Rhythmus hängt nicht vom
 * Aussehen ab. Ein schlichter Drache kann also p = 1 erreichen – den Basiswert ändert das nicht.
 * Die Schau wertet im Leistungskorridor (ADR 0002, 0021): Die Erscheinung steht vor der ersten Runde fest, nach jeder
 * Runde zeigt der Richter, wie viele Punkte sie gebracht hat (`pNachRunde`).
 */
import { erzeugeZufall, type Zufall } from '../../zufall.ts';
import type { Aussehen } from '../../aussehen.ts';
import { COACH_SCHAU, SCHAUFORMAT, SCHAU_ABLAUF, SCHAU_SPIELER, type Schauformat, type Spielstaerke } from '../daten/minispiele.ts';
import { type Leistungswerte, auf01, wert } from './fuehrung.ts';

// ------------------------------------------------------------------ Merkmale und Richter

export type SchauMerkmal = 'hoerner' | 'fluegel' | 'muster' | 'farbe' | 'schwanz' | 'haltung';

export const SCHAU_MERKMALE: readonly SchauMerkmal[] = ['hoerner', 'fluegel', 'muster', 'farbe', 'schwanz', 'haltung'];

/** Stärke je Merkmal, 0–1. */
export type Staerken = Readonly<Record<SchauMerkmal, number>>;

/** Gemalte Figur hinter dem Richterpult (Manifest-Schlüssel `figuren/<figur>`). */
export type RichterFigur = 'richter' | 'richterin';

export interface Richter {
  name: string;
  figur: RichterFigur;
  /** Vorliebe je Merkmal, 0–1. */
  vorlieben: Readonly<Record<SchauMerkmal, number>>;
  /** Kennt der Spieler die Vorlieben? Dann zeigt das Spiel sie als Hinweis. */
  bekannt: boolean;
}

export interface Moment {
  /** Beginn in s ab Spielstart. */
  beginn: number;
  /** Entscheidungszeit in s. */
  dauer: number;
  /** Worauf der Richter in diesem Moment achtet (Hinweis im Spiel). */
  blick: SchauMerkmal;
  /** Drei Wahlmöglichkeiten. */
  optionen: readonly SchauMerkmal[];
}

interface Abschnitt {
  beginn: number;
  ende: number;
}

export interface Programm {
  /** Taktschläge in s ab Spielstart, aufsteigend. */
  schlaege: readonly number[];
  abschnitte: readonly Abschnitt[];
  momente: readonly Moment[];
  /** Spielende in s. */
  ende: number;
  /** Bewertung der Erscheinung vor dem ersten Takt: `teile` Schilder nacheinander, dann die Summe (bei 0 Teilen leer). */
  erscheinung: { readonly beginn: number; readonly ende: number; readonly teile: number };
  /** Format der Schau (`einzel` oder `meisterschaft`, C10 / ADR 0043). */
  schauformat: Schauformat;
  /** Zahl der Vorrunden vor dem Cut (4 bei Einzel, 2 bei Meisterschaft). */
  vorrunden: number;
  /** Vorsitzender Richter (bei Einzel der einzige Richter). */
  richter: Richter;
  /** Alle Richter am Pult (1 bei Einzel, 3 im Meisterschafts-Gremium). */
  gremium: readonly Richter[];
  /** Unruhe des Drachen, 0 (gelassen) bis 1 (sehr unruhig). */
  unruhe: number;
  staerken: Staerken;
}

/** Anrede je Figur: Die Anrede folgt aus der gemalten Figur, so passen Name und Bild immer zusammen. */
const ANREDE = { richter: 'Richter', richterin: 'Richterin' } as const satisfies Record<RichterFigur, string>;
const RICHTER_FIGUREN = Object.keys(ANREDE) as RichterFigur[];
/** Nachnamen; jeder kann als Richter oder als Richterin auftreten. */
const RICHTER_NAMEN: readonly string[] = ['Ammerland', 'Quendel', 'von Hagedorn', 'Brakenfels', 'Silberfeld', 'Moosbach'];

/** Wer richtet: Anrede und Name passen zur Figur. */
export type RichterPerson = Pick<Richter, 'name' | 'figur'>;

/**
 * Wer eine Veranstaltung richtet, aus ihrer Kennung (einer Zahl, z. B. dem Hash von Festtag und Veranstaltung).
 * Gleiche Kennung → gleiche Person; Richter und Richterin etwa gleich oft. Zieht aus keinem Zufallsstrom, damit
 * die übrigen Züge des Spiels unverändert bleiben.
 */
export function richterDerVeranstaltung(kennung: number): RichterPerson {
  // Bits mischen (murmur3 fmix32): Die Kennung kann in den unteren Bits schwach streuen
  let h = kennung >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  const figur = RICHTER_FIGUREN[h >>> 31]!;
  const name = RICHTER_NAMEN[(h & 0xffff) % RICHTER_NAMEN.length]!;
  return { name: `${ANREDE[figur]} ${name}`, figur };
}

/**
 * Richtergremium einer Veranstaltung (C10, ADR 0043): zieht `anzahl` verschiedene Richter (1 bei Einzel, 3 bei
 * Meisterschaft) deterministisch aus der Kennung. Bei `anzahl === 1` identisch zu `richterDerVeranstaltung`.
 */
function gremiumDerVeranstaltung(kennung: number, anzahl: number): RichterPerson[] {
  const erster = richterDerVeranstaltung(kennung);
  if (anzahl <= 1) return [erster];
  const gewaehlt: RichterPerson[] = [erster];
  const namen = new Set<string>([erster.name.replace(/^Richter(in)? /, '')]);
  let schritt = 1;
  while (gewaehlt.length < anzahl && schritt < 24) {
    const k = richterDerVeranstaltung((kennung + Math.imul(schritt++, 0x9e3779b9)) >>> 0);
    const nachname = k.name.replace(/^Richter(in)? /, '');
    if (namen.has(nachname)) continue;
    namen.add(nachname);
    // Mindestens einmal beide Figuren im Dreier-Gremium für optische Abwechslung
    const figur: RichterFigur = gewaehlt.length === 1
      ? (erster.figur === 'richter' ? 'richterin' : 'richter')
      : k.figur;
    gewaehlt.push({ name: `${ANREDE[figur]} ${nachname}`, figur });
  }
  return gewaehlt;
}

// ------------------------------------------------------------------ Drache → Stärken

/** Unruhe aus Gelassenheit (0–100): ab 80 ganz ruhig, bei 10 und weniger maximal unruhig. */
export function unruheAusGelassenheit(gelassenheit: number): number {
  return auf01((80 - gelassenheit) / 70);
}

/** Merkmale, die der Drache überhaupt zeigen kann (keine Flügel → nichts zu spreizen). */
export function verfuegbareMerkmale(aussehen: Aussehen): SchauMerkmal[] {
  return SCHAU_MERKMALE.filter((m) => {
    if (m === 'fluegel') return aussehen.fluegel >= 0.35;
    if (m === 'hoerner') return aussehen.hornLaenge >= 10;
    return true;
  });
}

/**
 * Vorläufige Stärken aus dem Aussehen (0–1).
 * TODO(Spielzustand-API): durch die Schaubewertung des Kerns (Rassestandard) ersetzen; die
 * Komponente nimmt dafür `staerken` als Eingabe entgegen.
 */
export function staerkenAusAussehen(aussehen: Aussehen, werte: Leistungswerte = {}): Staerken {
  return {
    hoerner: auf01((aussehen.hornLaenge / 70) * (aussehen.hornTyp === 'stummel' ? 0.6 : 1)),
    fluegel: auf01((aussehen.fluegel - 0.2) / 1.1),
    muster: auf01(aussehen.muster.kontrast / 0.6),
    farbe: auf01(0.2 + aussehen.farbe.s * 0.55 + aussehen.schillern * 1.2),
    schwanz: auf01((aussehen.schwanzSpitze === 'keine' ? 0.15 : 0.45) + (aussehen.schwanzLaenge - 150) / 400),
    haltung: auf01((wert(werte, 'gelassenheit') + wert(werte, 'mut')) / 200),
  };
}

/** Richter mit zufälligen Vorlieben: zwei Lieblingsmerkmale, eine Abneigung. */
function erzeugeRichter(zufall: Zufall, person: RichterPerson, bekannt = true): Richter {
  const reihenfolge = mischen(zufall, SCHAU_MERKMALE);
  const vorlieben = {} as Record<SchauMerkmal, number>;
  reihenfolge.forEach((m, i) => {
    if (i < 2) vorlieben[m] = 0.85 + 0.15 * zufall.zahl();
    else if (i === reihenfolge.length - 1) vorlieben[m] = 0.15 * zufall.zahl();
    else vorlieben[m] = 0.35 + 0.25 * zufall.zahl();
  });
  return { ...person, vorlieben, bekannt };
}

function mischen<T>(zufall: Zufall, liste: readonly T[]): T[] {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(zufall.zahl() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// ------------------------------------------------------------------ Programm

export interface ProgrammOptionen {
  aussehen: Aussehen;
  werte: Leistungswerte;
  seed: number;
  richter?: Richter;
  /** Kennung der Veranstaltung: bestimmt, wer richtet (`richterDerVeranstaltung`); ohne Angabe der Seed. */
  richterKennung?: number;
  /** Format der Schau (`einzel` oder `meisterschaft`, C10 / ADR 0043); ohne Angabe `einzel`. */
  schauformat?: Schauformat;
  staerken?: Staerken;
  /** Zahl der Teile der Erscheinung, die der Richter einzeln zeigt (`schauTeilpunkte` des Kerns); ohne Angabe keine. */
  erscheinungTeile?: number;
}

/** Erzeugt den vollständigen, deterministischen Ablauf einer Vorführung. */
export function erzeugeProgramm(o: ProgrammOptionen): Programm {
  const zufall = erzeugeZufall(o.seed ^ 0x5c4a);
  const schauformat: Schauformat = o.schauformat ?? 'einzel';
  const formatDef = SCHAUFORMAT[schauformat];
  const kennung = o.richterKennung ?? o.seed;
  const richterZufall = zufall.abzweigen();
  const gremium: Richter[] = o.richter
    ? [o.richter]
    : gremiumDerVeranstaltung(kennung, formatDef.richter).map((p) => erzeugeRichter(richterZufall, p));
  const richter = gremium[0]!;
  const staerken = o.staerken ?? staerkenAusAussehen(o.aussehen, o.werte);
  const unruhe = unruheAusGelassenheit(wert(o.werte, 'gelassenheit'));
  const merkmale = verfuegbareMerkmale(o.aussehen);
  const taktZufall = zufall.abzweigen();
  const momentZufall = zufall.abzweigen();

  const schlaege: number[] = [];
  const abschnitte: Abschnitt[] = [];
  const momente: Moment[] = [];
  const teile = o.erscheinungTeile ?? 0;
  const erscheinung = teile > 0
    ? { beginn: SCHAU_ABLAUF.erscheinungVorlauf, ende: SCHAU_ABLAUF.erscheinungVorlauf + teile * SCHAU_ABLAUF.erscheinungJeTeil + SCHAU_ABLAUF.erscheinungSumme, teile }
    : { beginn: 0, ende: 0, teile: 0 };
  let t = erscheinung.ende + SCHAU_ABLAUF.vorlauf;
  let faktor = 1;

  for (let a = 0; a < SCHAU_ABLAUF.abschnitte; a++) {
    const beginn = t;
    for (let s = 0; s < SCHAU_ABLAUF.schlaegeJeAbschnitt; s++) {
      schlaege.push(t);
      // Tempo-Drift: Zufallsweg mit Rückstellkraft, Ausschlag wächst mit der Unruhe
      faktor = 1 + (faktor - 1) * 0.8 + taktZufall.gauss() * 0.07 * unruhe;
      faktor = Math.max(1 - 0.3 * unruhe, Math.min(1 + 0.3 * unruhe, faktor));
      let abstand = SCHAU_ABLAUF.grundtakt * faktor;
      // Unruhige Drachen tänzeln: einzelne Schritte kommen deutlich früher oder später
      if (taktZufall.chance(0.12 * unruhe)) abstand *= taktZufall.chance(0.5) ? 0.68 : 1.4;
      t += Math.max(SCHAU_ABLAUF.kuerzesterTakt, abstand);
    }
    abschnitte.push({ beginn, ende: t });
    const blick = momentZufall.auswahl(merkmale);
    const andere = mischen(momentZufall, merkmale.filter((m) => m !== blick));
    // Meist steht das Merkmal im Blick des Richters zur Wahl, aber nicht immer
    const optionen = momentZufall.chance(0.75) ? [blick, ...andere.slice(0, 2)] : andere.slice(0, 3);
    momente.push({ beginn: t, dauer: SCHAU_ABLAUF.momentDauer, blick, optionen: mischen(momentZufall, optionen) });
    t += SCHAU_ABLAUF.momentDauer + SCHAU_ABLAUF.momentPause + SCHAU_ABLAUF.wertungPause;
  }

  return { schlaege, abschnitte, momente, ende: t, erscheinung, schauformat, vorrunden: formatDef.vorrunden, richter, gremium, unruhe, staerken };
}

// ------------------------------------------------------------------ Rhythmus

export interface Treffer {
  /** Index des Schritts. */
  schlag: number;
  /** Abweichung in s (negativ = zu früh). */
  abweichung: number;
  punkte: number;
  name: string;
}

export interface RhythmusAuswertung {
  treffer: Treffer[];
  /** Drücke ohne passenden Schritt. */
  fehltritte: number;
  /** Punkte je Schritt (0 = verpasst). */
  punkte: number[];
  qualitaet: number;
}

/** Trefferstufe zu einer Abweichung in s; `null`, wenn außerhalb des Fensters. */
export function trefferStufe(abweichung: number): { punkte: number; name: string } | null {
  const a = Math.abs(abweichung);
  for (const s of SCHAU_ABLAUF.stufen) if (a <= s.bis) return { punkte: s.punkte, name: s.name };
  return null;
}

/**
 * Ordnet Tastendrücke den Schritten zu (jeder Schritt höchstens einmal, nächster freier
 * Schritt im Fenster) und bewertet den Rhythmus.
 */
export function werteRhythmusAus(schlaege: readonly number[], druecke: readonly number[]): RhythmusAuswertung {
  const vergeben = new Array<boolean>(schlaege.length).fill(false);
  const punkte = new Array<number>(schlaege.length).fill(0);
  const treffer: Treffer[] = [];
  let fehltritte = 0;
  for (const d of [...druecke].sort((a, b) => a - b)) {
    let bester = -1;
    let besteAbw = Infinity;
    for (let i = 0; i < schlaege.length; i++) {
      if (vergeben[i]) continue;
      const abw = d - schlaege[i]!;
      if (Math.abs(abw) <= SCHAU_ABLAUF.fenster && Math.abs(abw) < Math.abs(besteAbw)) {
        bester = i;
        besteAbw = abw;
      }
    }
    const stufe = bester >= 0 ? trefferStufe(besteAbw) : null;
    if (bester < 0 || !stufe) {
      fehltritte++;
      continue;
    }
    vergeben[bester] = true;
    punkte[bester] = stufe.punkte;
    treffer.push({ schlag: bester, abweichung: besteAbw, ...stufe });
  }
  const summe = punkte.reduce((a, b) => a + b, 0);
  const qualitaet = schlaege.length ? auf01((summe - SCHAU_ABLAUF.fehltrittAbzug * fehltritte) / schlaege.length) : 0;
  return { treffer, fehltritte, punkte, qualitaet };
}

// ------------------------------------------------------------------ Präsentation

/** Wert einer Wahl im Moment für diesen Drachen und diesen Richter. */
function wahlWert(merkmal: SchauMerkmal, moment: Moment, richter: Richter, staerken: Staerken): number {
  const bonus = merkmal === moment.blick ? SCHAU_ABLAUF.blickBonus : 0;
  return staerken[merkmal] * (SCHAU_ABLAUF.wahlGrund + richter.vorlieben[merkmal] + bonus);
}

/** Beste Wahl im Moment (für Tests, Testmodus und Auswertung). */
export function besteWahl(moment: Moment, richter: Richter, staerken: Staerken): SchauMerkmal {
  let beste = moment.optionen[0]!;
  for (const m of moment.optionen) if (wahlWert(m, moment, richter, staerken) > wahlWert(beste, moment, richter, staerken)) beste = m;
  return beste;
}

/**
 * Qualität einer Wahl, normiert zwischen schlechtester (0) und bester (1) Option DIESES Drachen.
 * Keine Wahl → 0. Sind alle Optionen gleich viel wert, zählt jede Wahl voll.
 */
export function momentQualitaet(moment: Moment, wahl: SchauMerkmal | null, richter: Richter, staerken: Staerken): number {
  if (wahl === null || !moment.optionen.includes(wahl)) return 0;
  const werte = moment.optionen.map((m) => wahlWert(m, moment, richter, staerken));
  const min = Math.min(...werte);
  const max = Math.max(...werte);
  if (max - min < 1e-9) return 1;
  return auf01((wahlWert(wahl, moment, richter, staerken) - min) / (max - min));
}

/** Beste Wahl im Moment für ein Gremium (Mittelwert der Einzelqualitäten; bei einem Richter identisch zu `besteWahl`). */
function besteGremiumWahl(moment: Moment, gremium: readonly Richter[], staerken: Staerken): SchauMerkmal {
  if (gremium.length <= 1) return besteWahl(moment, gremium[0]!, staerken);
  let beste = moment.optionen[0]!;
  let besterWert = -1;
  for (const m of moment.optionen) {
    const q = gremiumMomentQualitaet(moment, m, gremium, staerken);
    if (q > besterWert) {
      besterWert = q;
      beste = m;
    }
  }
  return beste;
}

/** Einzelqualitäten jedes Richters im Gremium für eine Wahl (je 0–1). */
export function richterQualitaeten(moment: Moment, wahl: SchauMerkmal | null, gremium: readonly Richter[], staerken: Staerken): number[] {
  return gremium.map((r) => momentQualitaet(moment, wahl, r, staerken));
}

/** Qualität einer Wahl im Gremium: Mittelwert der Einzelqualitäten aller Richter (bei einem Richter = `momentQualitaet`). */
export function gremiumMomentQualitaet(moment: Moment, wahl: SchauMerkmal | null, gremium: readonly Richter[], staerken: Staerken): number {
  if (gremium.length === 0) return 0;
  const qs = richterQualitaeten(moment, wahl, gremium, staerken);
  return qs.reduce((a, b) => a + b, 0) / qs.length;
}

/**
 * Einzel-Punktetafeln der Richter für eine Runde (C10, ADR 0043): jeder Richter weicht je nach seiner Einzelqualität
 * leicht nach oben oder unten ab, der Mittelwert aller Tafeln entspricht genau dem Runden-Zuwachs `zuwachs`.
 */
export function richterTafelPunkte(zuwachs: number, qualitaeten: readonly number[]): number[] {
  if (qualitaeten.length <= 1) return [zuwachs];
  const mittel = qualitaeten.reduce((a, b) => a + b, 0) / qualitaeten.length;
  const spanne = Math.max(0.4, Math.abs(zuwachs) * 0.35);
  return qualitaeten.map((q) => Math.round((zuwachs + (q - mittel) * spanne) * 10) / 10);
}

function praesentationsQualitaet(programm: Programm, wahlen: readonly (SchauMerkmal | null)[]): number {
  const { momente, gremium, staerken } = programm;
  if (momente.length === 0) return 0;
  const summe = momente.reduce((s, m, i) => s + gremiumMomentQualitaet(m, wahlen[i] ?? null, gremium, staerken), 0);
  return summe / momente.length;
}

// ------------------------------------------------------------------ Gesamtwertung

/** Gesamtwertung aus Rhythmus- und Präsentationsqualität (je 0–1), mit Kalibrierkurve. */
export function schauP(rhythmus: number, praesentation: number): number {
  const q = SCHAU_ABLAUF.gewichtRhythmus * auf01(rhythmus) + (1 - SCHAU_ABLAUF.gewichtRhythmus) * auf01(praesentation);
  return auf01(q) ** SCHAU_ABLAUF.kalibrierung;
}

export interface SchauAuswertung {
  p: number;
  rhythmus: RhythmusAuswertung;
  praesentation: number;
}

export function werteSchauAus(programm: Programm, druecke: readonly number[], wahlen: readonly (SchauMerkmal | null)[]): SchauAuswertung {
  const rhythmus = werteRhythmusAus(programm.schlaege, druecke);
  const praesentation = praesentationsQualitaet(programm, wahlen);
  return { p: schauP(rhythmus.qualitaet, praesentation), rhythmus, praesentation };
}

// ------------------------------------------------------------------ Runden und Richterpunkte (ADR 0021)

/**
 * Wo die Bewertung der Erscheinung zur Zeit t steht: beim Teil `teil` (0-basiert) bzw. bei der Summe, mit der Zeit
 * `seit` dem Beginn dieses Schritts. Davor und danach `null`.
 */
export function erscheinungsphase(programm: Programm, t: number): { readonly schritt: { readonly art: 'teil'; readonly teil: number } | { readonly art: 'summe' }; readonly seit: number } | null {
  const e = programm.erscheinung;
  if (e.teile === 0 || t < e.beginn || t >= e.ende) return null;
  const i = Math.floor((t - e.beginn) / SCHAU_ABLAUF.erscheinungJeTeil);
  if (i < e.teile) return { schritt: { art: 'teil', teil: i }, seit: t - e.beginn - i * SCHAU_ABLAUF.erscheinungJeTeil };
  return { schritt: { art: 'summe' }, seit: t - e.beginn - e.teile * SCHAU_ABLAUF.erscheinungJeTeil };
}

/** Zahl der Runden: je ein Laufabschnitt mit seiner Präsentation. */
export function rundenZahl(programm: Programm): number {
  return programm.momente.length;
}

/** Ende der Runde r (nach der Präsentation und der Reaktion des Richters). */
export function rundenEnde(programm: Programm, r: number): number {
  const m = programm.momente[r];
  return m ? m.beginn + m.dauer + SCHAU_ABLAUF.momentPause : programm.ende;
}

/**
 * Die Pause nach Runde r, in der der Richter das Schild hochhält: von `rundenEnde` bis zum nächsten Laufabschnitt
 * (bzw. dem Spielende). `rest` sind die Sekunden bis zum nächsten Takt, `naechsterTakt` fehlt nach der letzten Runde.
 * Außerhalb einer Pause `null`.
 */
export function wertungspause(programm: Programm, t: number): { readonly runde: number; readonly rest: number; readonly naechsterTakt: boolean } | null {
  for (let r = 0; r < rundenZahl(programm); r++) {
    const von = rundenEnde(programm, r);
    const bis = programm.abschnitte[r + 1]?.beginn ?? programm.ende;
    if (t >= von && t < bis) return { runde: r, rest: bis - t, naechsterTakt: r + 1 < programm.abschnitte.length };
  }
  return null;
}

/**
 * p nach Runde r (0-basiert): Was bis zum Ende der Runde getanzt und gezeigt wurde, zählt; spätere Schritte und
 * Präsentationen zählen noch nichts. Nach der letzten Runde ist es genau das p von `werteSchauAus`. Die Richterpunkte
 * einer Runde sind der Zuwachs des Ergebnisses von Runde zu Runde (`schauErgebnis` des Kerns), so summieren sie sich
 * mit der Erscheinung genau zum Ergebnis in der Rangliste.
 */
export function pNachRunde(programm: Programm, druecke: readonly number[], wahlen: readonly (SchauMerkmal | null)[], r: number): number {
  if (r >= rundenZahl(programm) - 1) return werteSchauAus(programm, druecke, wahlen).p;
  const ende = rundenEnde(programm, r);
  const rhythmus = werteRhythmusAus(programm.schlaege, druecke.filter((d) => d <= ende));
  const praesentation = praesentationsQualitaet(programm, wahlen.map((w, i) => (i <= r ? w : null)));
  return schauP(rhythmus.qualitaet, praesentation);
}

// ------------------------------------------------------------------ Simulierter Spieler

export interface SimulierteEingaben {
  druecke: number[];
  wahlen: (SchauMerkmal | null)[];
  /** Zeitpunkt der Wahl je Moment (s). */
  wahlZeiten: number[];
}

/**
 * Simulierte Eingaben für Testmodus und Kalibrierung. Unruhige Drachen machen auch den
 * simulierten Spieler ungenauer.
 */
export function simuliereEingaben(programm: Programm, modus: Spielstaerke, seed: number): SimulierteEingaben {
  const z = erzeugeZufall(seed ^ 0x7e57);
  const profil = SCHAU_SPIELER[modus];
  const streuung = profil.streuung * (1 + 0.6 * programm.unruhe);
  const druecke: number[] = [];
  programm.schlaege.forEach((s, i) => {
    if (!z.chance(profil.auslassen)) druecke.push(s + z.gauss() * streuung);
    // gelegentlich ein überzähliger Druck zwischen zwei Schritten
    const naechster = programm.schlaege[i + 1] ?? s + 0.8;
    if (z.chance(profil.extra)) druecke.push((s + naechster) / 2);
  });
  const wahlen: (SchauMerkmal | null)[] = [];
  const wahlZeiten: number[] = [];
  for (const m of programm.momente) {
    const richtig = z.chance(profil.richtig);
    wahlen.push(richtig ? besteGremiumWahl(m, programm.gremium, programm.staerken) : z.auswahl(m.optionen));
    wahlZeiten.push(m.beginn + 0.8 + z.zahl() * 1.5);
  }
  return { druecke, wahlen, wahlZeiten };
}

/** Liegt die Zeit t in einem Laufabschnitt? Nur dort zählt ein Druck. */
export function imLaufabschnitt(programm: Pick<Programm, 'abschnitte'>, t: number): boolean {
  return programm.abschnitte.some((a) => t >= a.beginn - SCHAU_ABLAUF.fenster && t <= a.ende + SCHAU_ABLAUF.fenster);
}

/**
 * Eingaben einer Vorführung mit der Führungsgüte `p` (Personal, Assistenzmodus; ADR 0067): deterministisch aus Güte und
 * Seed. Der Takt streut nach `COACH_SCHAU`; in jeder Präsentation wählt er, was seinem Können am nächsten kommt.
 */
export function coachEingaben(programm: Programm, p: number, seed: number): SimulierteEingaben {
  const z = erzeugeZufall(seed ^ 0xc05c);
  const c = COACH_SCHAU;
  const ziel = auf01(p) ** (1 / SCHAU_ABLAUF.kalibrierung);
  const streuung = c.streuung.grund + c.streuung.je * ziel;
  const auslassen = Math.max(0, c.auslassen.grund + c.auslassen.je * ziel);
  const druecke = programm.schlaege
    .flatMap((s) => (z.chance(auslassen) ? [] : [s + z.gauss() * streuung]))
    .filter((d) => imLaufabschnitt(programm, d))
    .sort((a, b) => a - b);
  let summe = 0;
  const wahlen = programm.momente.map((m, i) => {
    const soll = ziel * (i + 1) - summe;
    const abstand = (w: SchauMerkmal): number => Math.abs(gremiumMomentQualitaet(m, w, programm.gremium, programm.staerken) - soll);
    const wahl = m.optionen.reduce((a, b) => (abstand(b) < abstand(a) ? b : a));
    summe += gremiumMomentQualitaet(m, wahl, programm.gremium, programm.staerken);
    return wahl;
  });
  return { druecke, wahlen, wahlZeiten: programm.momente.map((m) => m.beginn + zwischen(z, c.bedenkzeit)) };
}

const zwischen = (z: Zufall, [von, bis]: readonly [number, number]): number => von + (bis - von) * z.zahl();
