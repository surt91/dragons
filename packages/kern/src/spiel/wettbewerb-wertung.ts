/**
 * Wertung der Wettbewerbe (wettbewerbe.md, ADR 0002): Basiswert je Disziplin, Leistungskorridor mit seinen Einflüssen,
 * das p des Personals und die Gegnerfelder der Rivalen. Reine Rechnungen ohne Ablauf; Nennung und Auswertung stehen
 * in `wettbewerb.ts`, die Anzeige (Startaussicht, Anschlagbrett, Pokale) in `wettbewerb-anzeige.ts`.
 *
 * Basiswert B = Attribute · Tagesform (Erschöpfung, Stimmung) · Erfahrungsfaktor · Altersfaktor · Techniken.
 * Korridor [B · (1 − u), B · (1 + o)] je Disziplin (`KORRIDOR`): Bindungsstufe und Eigenheiten verschieben nur die
 * Obergrenze o.
 *
 * Garantie (ADR 0002): Jedes Ergebnis liegt im Korridor seines Drachen – auch das kleine Rauschen und die verborgene
 * Tagesform der Gegner verschieben nur die Lage innerhalb des Korridors. Liegt die Untergrenze eines Drachen über der
 * Obergrenze eines anderen, ist die Reihenfolge deshalb unabhängig von p, Rauschen und Tagesform.
 */
import { type ArtId } from '../daten/referenz-aussehen.ts';
import { type Phaenotyp } from '../genetik/phaenotyp.ts';
import { type Zufall } from '../zufall.ts';
import { BINDUNG, BINDUNGSSTUFEN, EIGENHEITEN, EIGENHEIT_WIRKUNG } from './daten/drachenleben.ts';
import { COACH } from './daten/wirtschaft.ts';
import {
  DISZIPLIN, type DisziplinDef, ERGEBNIS_RAUSCHEN, GAST_GESTUETE, type RivaleId, KORRIDOR, NPC_ARTWERTE, NPC_FELD,
  NPC_SCHAU_HALTUNG, NPC_TAGESFORM, RENNEN, RENNKLASSEN, RIVALEN, RIVALE_SCHWERPUNKT, type RivaleDef, type Rennwerte, type Renngewichte,
  ZIELBAHNEN, type Zielgewichte, type Zielwerte,
  ASSISTENZ_P, SCHAU, TAGESFORM_JE_ERSCHOEPFUNG, TEILNEHMER, WETTBEWERBSMODUS,
} from './daten/wettbewerb.ts';
import { bindungsstufe, bindungsstufeDef, erfahrungsFaktor, saisonSchluessel, stimmungDef } from './drachenleben.ts';
import { type Veranstaltung, rennart, rennformatVon, schauformatVon, schiessformatVon, zielbahnVon } from './festtage.ts';
import { type Handhabung, type Rennformat, type Schauformat, type Schiessformat } from './daten/minispiele.ts';
import { STELLGROESSEN, type Stellwerte } from './daten/schwierigkeit.ts';
import { gegnerFuehrungHoechstens, gegnerStaerke, stellwerte } from './stellwerte.ts';
import { type Leistungsbezug, pAusLeistung } from './minispiele/fuehrung.ts';
import { type Bezugszeiten, type Fahrwerte, type Strecke, erzeugeGegnerPilot, fahrwerte, gegnerStartY, rennzeit, simuliere } from './minispiele/rennlauf.ts';
import { type Bezugspunkte, erzeugeGegnerSchuetze, erzeugeStand, meisterScheibe, simuliere as simuliereSchiessen } from './minispiele/schiessstand.ts';
import {
  type Kampfaufgabe, type Kampfbezug, type Kampfzustand, type KampfZug, erzeugePilot, kampfZuEnde, kampfbezug, simuliereKampf,
} from './minispiele/kampf.ts';
import { type Echtzeitaufgabe, type Echtzeitzug, type Echtzeitzustand, echtzeitBeiP, echtzeitBezug, echtzeitWertung, spieleNach } from './minispiele/echtzeitkampf.ts';
import {
  type JedeKampfaufgabe, type KampfNpc, type Kampfgegnerdaten, eigeneKampfaufgabe, eigenerGegner, gastkaempfer, npcGegner, kampfBasiswert,
  kampfattributeVon, kampfdauer, kampfreflexe, kampfwerte, ligaFeld,
} from './wettbewerb-kampf.ts';
import { type Ligateam, istGesetztImKampf, ligaMitglieder, ligaPaarungen, mitGeladenen, spieltagIndex } from './kampfliga-plan.ts';
import { gestuetVerweis, kampfwertung, rundeErgebnis } from './wettbewerb-einheit.ts';
import {
  aufgabenSeed, alsLeistung, ergebnisBeiP, pAusErgebnis, pruefePunkte, pruefeRennzeit, rennbezug, rennstrecke, schiessaufgabe, schiessbezug,
} from './wettbewerb-leistung.ts';
import type { Zielschiessaufgabe } from './zielschiessen.ts';
import {
  altersfaktor, aussehenVon, auspraegung, begrenzteMap, festerZufall, glanzAuspraegung, hauptart, kalender, phaenotypVon, symmetrieAuspraegung, zufallsname,
} from './grundlagen.ts';
import { technikWirkung } from './besondere-tage.ts';
import { idealPhaenotyp, standardtreue } from './standard.ts';
import { SPIEL_ART, SPIEL_ARTEN, type SpielArt, VERBREITETE_ARTEN } from './daten/arten.ts';
import {
  type Bindungsstufe, type Disziplin, type Drache, type EigenheitId, type Gegner, type Korridor, type Liga, type Platzierung,
  type Rennklasse, type Spielstand, Spielfehler, type Streckenprofil, type Zielbahn,
} from './typen.ts';

// ---------------------------------------------------------------- Basiswert und Korridor

export interface Basiswert {
  readonly basiswert: number;
  /** Für das Minispiel relevante Werte (Ausprägung, 0–100). */
  readonly werte: Readonly<Record<string, number>>;
  /** Tagesform: Erschöpfung und Stimmung. */
  readonly tagesform: number;
  /** Faktor aus der Erfahrung in der Disziplin (1 bis 1,08). */
  readonly erfahrung: number;
  /** Altersfaktor (1 bis zum 14. Lebensjahr, dann sinkend) – wirkt in jeder Disziplin. */
  readonly alter: number;
  /**
   * Handhabung im Minispiel aus gelernten Meister- und Kampftechniken, die hier wirken (ADR 0022, ADR 0037). Ihr
   * `korridorO` läuft hier nur mit; in der Schau wirkt er über den Einfluss der Technik (`korridorEinfluesse`).
   */
  readonly handhabung: Handhabung;
}

/** Teile, aus denen sich der Schauwert und damit die Erscheinung zusammensetzt (ADR 0021). */
export const SCHAU_TEILE = ['standardtreue', 'glanz', 'symmetrie', 'seltenheit', 'gelassenheit', 'praesentation'] as const;
export type SchauTeil = (typeof SCHAU_TEILE)[number];

type SchauTeilwerte = { readonly standardtreue: number; readonly glanz: number; readonly symmetrie: number; readonly seltenheit: number; readonly gelassenheit: number };

/**
 * Beitrag jedes Teils zum Schauwert: die fünf gewichteten Teilwerte und der Präsentationsbonus auf ihre Summe.
 * Ihre Summe ist der Schauwert.
 */
export function schauBeitraege(werte: SchauTeilwerte, praesentation: number): Record<SchauTeil, number> {
  const roh = {
    standardtreue: SCHAU.standardtreue * werte.standardtreue,
    glanz: SCHAU.glanz * werte.glanz,
    symmetrie: SCHAU.symmetrie * werte.symmetrie,
    seltenheit: SCHAU.seltenheit * werte.seltenheit,
    gelassenheit: SCHAU.gelassenheit * werte.gelassenheit,
  };
  const summe = roh.standardtreue + roh.glanz + roh.symmetrie + roh.seltenheit + roh.gelassenheit;
  return { ...roh, praesentation: summe * SCHAU.praesentationBonus * praesentation };
}

/** Schauwert aus den Teilwerten (ohne Tagesform, Erfahrung und Alter): gewichtete Summe · Präsentationsbonus. */
export function schauwert(werte: SchauTeilwerte, praesentation: number): number {
  const b = schauBeitraege(werte, praesentation);
  return SCHAU_TEILE.reduce((x, t) => x + b[t], 0);
}

/**
 * Die Erscheinung einer Schau (Richterpunkte vor der ersten Runde) aufgeteilt auf ihre Teile: im Verhältnis ihrer
 * Beiträge zum Schauwert, auf Zehntel so gerundet, dass die Summe genau die Erscheinung ist (Tagesform, Erfahrung,
 * Alter und Rauschen wirken auf alle Teile gleich). Liest die Werte der Startvorbereitung (`Basiswert.werte`, die
 * Präsentation 0–100). Teile ohne Beitrag fehlen.
 */
export function schauTeilpunkte(werte: Readonly<Record<string, number>>, erscheinung: number): { readonly teil: SchauTeil; readonly punkte: number }[] {
  const w = (k: string): number => werte[k] ?? 0;
  const b = schauBeitraege({
    standardtreue: w('standardtreue'), glanz: w('glanz'), symmetrie: w('symmetrie'), seltenheit: w('seltenheit'), gelassenheit: w('gelassenheit'),
  }, w('praesentation') / 100);
  const teile = SCHAU_TEILE.filter((t) => b[t] > 0);
  const summe = teile.reduce((x, t) => x + b[t], 0);
  const zehntel = Math.round(erscheinung * 10);
  if (summe <= 0) return [{ teil: 'standardtreue', punkte: zehntel / 10 }];
  // Größter Rest: erst abrunden, die fehlenden Zehntel an die Teile mit dem größten Rest
  const genau = teile.map((t) => (zehntel * b[t]) / summe);
  const ganz = genau.map(Math.floor);
  const reihenfolge = genau.map((g, i) => [g - ganz[i]!, i] as const).sort((x, y) => y[0] - x[0] || x[1] - y[1]);
  const fehlend = zehntel - ganz.reduce((x, y) => x + y, 0);
  for (let k = 0; k < fehlend; k++) {
    const i = reihenfolge[k % reihenfolge.length]![1];
    ganz[i] = ganz[i]! + 1;
  }
  return teile.map((teil, i) => ({ teil, punkte: ganz[i]! / 10 }));
}

const IDEALWERTE = new Map<ArtId, number>();

/**
 * Idealwert einer Art: Schau-Basiswert des Idealdrachen (Standardtreue 100, Anlagen des typischen Vertreters),
 * gehalten wie bei den Rivalen (`NPC_SCHAU_HALTUNG`), ohne Erfahrung. Die NPC-Felder sind ein Anteil davon.
 */
export function schauIdealwert(art: ArtId): number {
  const vorhanden = IDEALWERTE.get(art);
  if (vorhanden !== undefined) return vorhanden;
  const p = idealPhaenotyp(art).potenzial;
  const wert = schauwert({
    standardtreue: 100, glanz: p.glanz * NPC_SCHAU_HALTUNG.glanz, symmetrie: p.symmetrie, seltenheit: p.seltenheit, gelassenheit: p.gelassenheit,
  }, NPC_SCHAU_HALTUNG.praesentation);
  IDEALWERTE.set(art, wert);
  return wert;
}

export function basiswert(d: Drache, v: Veranstaltung, woche: number, phaenotyp: Phaenotyp = phaenotypVon(d)): Basiswert {
  const tagesform = Math.round((1 - TAGESFORM_JE_ERSCHOEPFUNG * d.erschoepfung) * stimmungDef(d.stimmung).tagesform * 10000) / 10000;
  const technik = technikWirkung(d, v);
  const faktoren = {
    tagesform, erfahrung: erfahrungsFaktor(d.erfahrung[v.disziplin]), handhabung: technik.handhabung,
  };
  switch (v.disziplin) {
    case 'rennen': return rennBasiswert(d, v, woche, phaenotyp, faktoren);
    case 'schau': return schauBasiswert(d, v, woche, phaenotyp, faktoren);
    case 'zielschiessen': return zielBasiswert(d, v, woche, phaenotyp, faktoren);
    case 'kampf': return kampfBasis(d, woche, phaenotyp, faktoren);
    default: return v.disziplin satisfies never;
  }
}

type Faktoren = Pick<Basiswert, 'tagesform' | 'erfahrung' | 'handhabung'>;

function rennBasiswert(d: Drache, v: Veranstaltung, woche: number, phaenotyp: Phaenotyp, f: Faktoren): Basiswert {
  // Der Altersfaktor steckt hier schon in der Ausprägung der Rennattribute.
  const a = auspraegung(d, woche, phaenotyp);
  const werte = {
    geschwindigkeit: Math.max(0, a.geschwindigkeit - 10 * d.uebergewicht),
    wendigkeit: a.wendigkeit,
    ausdauer: a.ausdauer,
    masse: Math.min(100, a.masse + 10 * d.uebergewicht),
    staerke: a.staerke,
    panzerung: a.panzerung,
  };
  const { strecke, rennklasse } = rennart(v);
  const b = rennwert(werte, strecke, rennklasse);
  return {
    basiswert: runde(Math.max(1, b * f.tagesform * f.erfahrung)), werte, alter: altersfaktor(d, woche, phaenotyp), ...f,
  };
}

function schauBasiswert(d: Drache, _v: Veranstaltung, woche: number, phaenotyp: Phaenotyp, f: Faktoren): Basiswert {
  // Reinrassige gegen ihren eigenen Artstandard, Mischlinge gegen den bestpassenden Artstandard (ADR 0037).
  const ziel = hauptart(d.artanteile) ?? 'offen';
  const werte = {
    standardtreue: standardtreue(aussehenVon(d, woche, phaenotyp), ziel),
    glanz: glanzAuspraegung(d, phaenotyp),
    symmetrie: symmetrieAuspraegung(d, phaenotyp),
    seltenheit: phaenotyp.potenzial.seltenheit,
    gelassenheit: phaenotyp.potenzial.gelassenheit,
    praesentation: Math.round(100 * d.praesentation),
  };
  // Die Schau altert (ADR 0011): Glanz und Kondition lassen nach wie die Rennleistung.
  const alter = altersfaktor(d, woche, phaenotyp);
  return {
    basiswert: runde(Math.max(1, schauwert(werte, d.praesentation) * f.tagesform * f.erfahrung * alter)),
    werte, alter, ...f,
  };
}

/**
 * Zielwerte eines Drachen in einer Woche: Ausprägungen (der Altersfaktor steckt darin) und die Gelassenheit als Wesen
 * (Potenzial, sie altert nicht).
 */
export function zielwerteVon(d: Drache, woche: number, phaenotyp: Phaenotyp = phaenotypVon(d)): Zielwerte {
  const a = auspraegung(d, woche, phaenotyp);
  return {
    praezision: a.praezision, odemReichweite: a.odemReichweite, odemKraft: a.odemKraft, wendigkeit: a.wendigkeit, ausdauer: a.ausdauer,
    gelassenheit: phaenotyp.potenzial.gelassenheit,
  };
}

function zielBasiswert(d: Drache, v: Veranstaltung, woche: number, phaenotyp: Phaenotyp, f: Faktoren): Basiswert {
  const werte = zielwerteVon(d, woche, phaenotyp);
  const b = zielwert(werte, zielbahnVon(v));
  return {
    basiswert: runde(Math.max(1, b * f.tagesform * f.erfahrung)), werte, alter: altersfaktor(d, woche, phaenotyp), ...f,
  };
}

function kampfBasis(d: Drache, woche: number, phaenotyp: Phaenotyp, f: Faktoren): Basiswert {
  // Der Altersfaktor steckt in der Ausprägung; Mut und Aggression sind Wesen.
  const werte = kampfattributeVon(d, woche, phaenotyp);
  const b = kampfBasiswert(kampfwerte(werte));
  return {
    basiswert: runde(Math.max(1, b * f.tagesform * f.erfahrung)), werte, alter: altersfaktor(d, woche, phaenotyp), ...f,
  };
}

/** Gewichte der Attribute in einem Zielschießen (nach der Zielbahn) – für Anschlagbrett und Minispiel. */
export function zielGewichte(v: Pick<Veranstaltung, 'id' | 'zielbahn'>): Zielgewichte {
  return ZIELBAHNEN[zielbahnVon(v)].gewichte;
}

/** Basiswert des Zielschießens aus den Zielwerten: gewichtet nach der Zielbahn. */
export function zielwert(werte: Zielwerte, bahn: Zielbahn): number {
  let b = 0;
  for (const [attribut, w] of Object.entries(ZIELBAHNEN[bahn].gewichte)) b += w * werte[attribut as keyof Zielwerte];
  return b;
}

/** Gewichte der Rennattribute in einem Rennen (Strecke und Rennklasse) – für Anschlagbrett und Minispiel. */
export function rennGewichte(v: Pick<Veranstaltung, 'id' | 'strecke' | 'rennklasse'>): Renngewichte {
  const { strecke, rennklasse } = rennart(v);
  return RENNKLASSEN[rennklasse].gewichte[strecke];
}

/** Renn-Basiswert aus den Rennattributen: gewichtet nach Strecke und Rennklasse, Masse bremst über der Schwelle. */
export function rennwert(werte: Rennwerte, strecke: Streckenprofil, rennklasse: Rennklasse): number {
  const k = RENNKLASSEN[rennklasse];
  let b = 0;
  for (const [attribut, w] of Object.entries(k.gewichte[strecke])) b += w * werte[attribut as keyof Rennwerte];
  return b - RENNEN.masseMalus * Math.max(0, werte.masse - k.masseSchwelle);
}

/**
 * Leistungskorridor der Schau. Die Bindungsstufe verschiebt die Obergrenze (Scheu −2, Verbunden +2, Seelenband +4
 * Prozentpunkte), `zusatzO` kommt aus Eigenheiten. Die Untergrenze bleibt immer B · (1 − u).
 */
export function korridor(b: number, bindung: number, zusatzO = 0): Korridor {
  return korridorMitO(b, bindungsstufeDef(bindung).korridorO + zusatzO);
}

function korridorMitO(b: number, verschiebung: number): Korridor {
  const { u, o } = KORRIDOR.schau;
  return { min: runde(b * (1 - u)), max: runde(b * (1 + Math.max(0, o + verschiebung))) };
}

/**
 * Ein Einfluss auf den Start (für die Anzeige vor dem Start): Bindung und Eigenheiten verschieben die
 * Korridor-Obergrenze (`o`). Meister- und Kampftechniken ändern die Handhabung im Minispiel (`handhabung`); die der
 * Schau verschiebt dazu die Obergrenze.
 */
export interface KorridorEinfluss {
  readonly quelle: 'bindung' | 'eigenheit' | 'technik';
  /** Bei unbekannten Eigenheiten „unbekannte Eigenheit“. */
  readonly text: string;
  /** Verschiebung von o (0,02 = +2 Prozentpunkte). */
  readonly o: number;
  /** Beteiligte Eigenheit (auch wenn sie noch unbekannt ist – nicht anzeigen). */
  readonly eigenheit?: EigenheitId;
  /** Technik: was sie im Minispiel ändert, in Worten (z. B. „Ein Schnellstoß kostet weniger Kraft.“). */
  readonly handhabung?: string;
}

/** Starts eines Drachen in der Saison (Jahr und Jahreszeit) vor der Woche `woche` bzw. in ihr. */
function startsInSaison(stand: Spielstand, drachenId: string, woche: number): number {
  const saison = saisonSchluessel(woche);
  return [...stand.wettbewerb.ergebnisse, ...stand.wettbewerb.offeneStarts]
    .filter((x) => x.drachenId === drachenId && saisonSchluessel(x.woche) === saison).length;
}

/** Einflüsse von Bindung und Eigenheiten auf die Korridor-Obergrenze dieses Starts. */
export function korridorEinfluesse(stand: Spielstand, d: Drache, v: Veranstaltung): KorridorEinfluss[] {
  const einfluesse: KorridorEinfluss[] = [];
  const stufe = bindungsstufeDef(d.bindung);
  if (stufe.korridorO !== 0) einfluesse.push({ quelle: 'bindung', text: `Bindung „${stufe.name}“`, o: stufe.korridorO });
  const eigen = (id: EigenheitId, o: number) => {
    const e = d.eigenheiten.find((x) => x.id === id);
    if (e) einfluesse.push({ quelle: 'eigenheit', text: e.aufgedeckt ? EIGENHEITEN[id].name : 'unbekannte Eigenheit', o, eigenheit: id });
  };
  const fach: DisziplinDef['eigenheit'] = DISZIPLIN[v.disziplin].eigenheit;
  if (fach) eigen(fach.id, fach.o);
  if (startsInSaison(stand, d.id, v.woche) < EIGENHEIT_WIRKUNG.lampenfieberStarts) eigen('lampenfieber', EIGENHEIT_WIRKUNG.lampenfieberO);
  if (bindungsstufe(d.bindung) === 'verbunden' || bindungsstufe(d.bindung) === 'seelenband') eigen('eigensinnig', BINDUNG.eigensinnigKorridorO);
  for (const t of technikWirkung(d, v).techniken) {
    const w = t.wirkung;
    const prefix = t.lernweg.weg === 'lehrauftrag' ? 'Meistertechnik' : 'Technik';
    einfluesse.push({ quelle: 'technik', text: `${prefix} „${t.name}“`, o: w.handhabung.korridorO ?? 0, handhabung: w.text });
  }
  return einfluesse;
}

/** Korridor eines eigenen Drachen für eine Schau (Bindung und Eigenheiten eingerechnet). */
export function korridorFuer(stand: Spielstand, d: Drache, v: Veranstaltung, b: number): Korridor {
  return korridorMitO(b, verschiebung(korridorEinfluesse(stand, d, v)));
}

/**
 * Summe der Verschiebungen aus Bindung und Eigenheiten (0,02 = +2 %): In der Schau verschieben sie die
 * Korridor-Obergrenze, in Rennen und Zielschießen Grundtempo bzw. Werte des Drachen (ADR 0021).
 */
export function verschiebung(einfluesse: readonly KorridorEinfluss[]): number {
  return einfluesse.reduce((s, e) => s + e.o, 0);
}

/** Lage im Korridor bei einer Leistung p (ohne Rauschen). */
export function imKorridor(k: Korridor, p: number): number {
  return k.min + Math.min(1, Math.max(0, p)) * (k.max - k.min);
}

/** Begrenzt einen Wert auf den Korridor – so bleibt die Garantie aus ADR 0002 exakt erhalten. */
function begrenzt(k: Korridor, x: number): number {
  return runde(Math.min(k.max, Math.max(k.min, x)));
}

export function ergebnisImKorridor(k: Korridor, p: number, b: number, zufall: Zufall): number {
  return schauErgebnis(k, b, zufall.gauss(), p);
}

/**
 * Ergebnis der Schau bei einer Leistung p mit einem festen Rauschen (Normalverteilung, `Startvorbereitung.rauschen`):
 * So rechnet die App vor der Auswertung die Richterpunkte jeder Runde, und sie summieren sich genau zum Ergebnis.
 */
export function schauErgebnis(k: Korridor, b: number, rauschen: number, p: number): number {
  return begrenzt(k, imKorridor(k, p) + rauschen * ERGEBNIS_RAUSCHEN * b);
}

// ---------------------------------------------------------------- p des Personals

/** p aus der Verteilung eines Coaches mit Skill 0–10 (der Stallbursche hat Skill 0). */
export function coachP(skill: number, zufall: Zufall): number {
  const mittel = erwartungP(skill);
  const streuung = Math.max(COACH.streuungMin, COACH.streuungBasis - COACH.streuungJeSkill * skill);
  return Math.min(1, Math.max(0, mittel + streuung * zufall.gauss()));
}

/** Erwartungswert des p eines Coaches: 0,40 + 0,05 · Skill (Stallbursche 0,40, Skill 10 ergibt 0,90). */
export function erwartungP(skill: number): number {
  return Math.min(1, COACH.pBasis + COACH.pJeSkill * skill);
}

// ---------------------------------------------------------------- NPC-Feld

/** Gewichtete Auswahl (Gewichte ≥ 0, mindestens eines > 0). */
function gewichtet<T extends string>(zufall: Zufall, gewichte: Readonly<Partial<Record<T, number>>>): T {
  const eintraege = (Object.entries(gewichte) as [T, number][]).filter(([, g]) => g > 0);
  let r = zufall.zahl() * eintraege.reduce((summe, [, g]) => summe + g, 0);
  for (const [x, g] of eintraege) {
    r -= g;
    if (r < 0) return x;
  }
  return eintraege[eintraege.length - 1]![0];
}

/**
 * Art eines NPC: Das Gestüt schickt oft seine Lieblingsart, in der Schau sonst eine der verbreiteten Arten, im Rennen
 * die Arten der Rennklasse nach Liga, im Zielschießen die Arten des Zielschießens nach Liga. Im Bodenrennen laufen nur die Arten der Rennklasse (`RENNKLASSEN[k].lieblingsart`).
 */
function npcArt(v: Veranstaltung, rivale: RivaleDef, zufall: Zufall): SpielArt {
  switch (v.disziplin) {
    case 'schau':
      return zufall.chance(RIVALE_SCHWERPUNKT) ? rivale.schwerpunkt : zufall.auswahl(VERBREITETE_ARTEN);
    case 'rennen': {
      const { rennklasse } = rennart(v);
      if (RENNKLASSEN[rennklasse].lieblingsart && zufall.chance(RIVALE_SCHWERPUNKT)) return rivale.schwerpunkt;
      return gewichtet(zufall, NPC_FELD[v.liga].rennArten[rennklasse]);
    }
    case 'zielschiessen':
      return zufall.chance(RIVALE_SCHWERPUNKT) ? rivale.schwerpunkt : gewichtet(zufall, NPC_FELD[v.liga].zielArten);
    case 'kampf':
      return zufall.chance(RIVALE_SCHWERPUNKT) ? rivale.schwerpunkt : gewichtet(zufall, NPC_FELD[v.liga].kampfArten);
    default: return v.disziplin satisfies never;
  }
}

/** Grundwert eines NPC ohne Erfahrung: Schau aus dem Idealwert der Art, Rennen und Zielschießen aus den Werten der Art. */
function npcGrundwert(art: SpielArt, v: Veranstaltung): number {
  switch (v.disziplin) {
    case 'schau': return schauIdealwert(art);
    case 'rennen': {
      const { strecke, rennklasse } = rennart(v);
      return rennwert(NPC_ARTWERTE[art], strecke, rennklasse);
    }
    case 'zielschiessen': return zielwert(NPC_ARTWERTE[art], zielbahnVon(v));
    case 'kampf': return kampfBasiswert(kampfwerte(NPC_ARTWERTE[art]));
    default: return v.disziplin satisfies never;
  }
}

/** Arten, die in einer Veranstaltung antreten können. */
function artenDerKlasse(v: Veranstaltung): readonly SpielArt[] {
  switch (v.disziplin) {
    case 'schau': return VERBREITETE_ARTEN;
    case 'rennen': {
      const { rennklasse } = rennart(v);
      return SPIEL_ARTEN.filter((a) => NPC_FELD[v.liga].rennArten[rennklasse][a] > 0);
    }
    case 'zielschiessen': return SPIEL_ARTEN.filter((a) => NPC_FELD[v.liga].zielArten[a] > 0);
    case 'kampf': return SPIEL_ARTEN.filter((a) => NPC_FELD[v.liga].kampfArten[a] > 0);
    default: return v.disziplin satisfies never;
  }
}

/**
 * Wer das Feld stellt: die Rivalen-Gestüte, in Klassen nur seltener Arten (Bodenrennen) die
 * Gastgestüte aus deren Heimat (`GAST_GESTUETE`, ADR 0017, 0029).
 */
function teilnehmendeGestuete(v: Veranstaltung): { readonly gestuete: readonly RivaleDef[]; readonly gast: boolean } {
  const arten = artenDerKlasse(v);
  const gast = arten.every((a) => SPIEL_ART[a].verbreitung.art === 'selten');
  return { gestuete: gast ? GAST_GESTUETE.filter((g) => arten.includes(g.schwerpunkt)) : RIVALEN, gast };
}

/** Kennung eines Rivalen-Gestüts im Feld; `null` bei Gastgestüten (sie stehen nicht in `RIVALEN`). */
function rivalenKennung(g: RivaleDef): RivaleId | null {
  return RIVALEN.find((r) => r === g)?.id ?? null;
}

/** Mischt eine Liste mit festem Zufall (Fisher-Yates). */
function gemischt<T>(liste: readonly T[], zufall: Zufall): T[] {
  const x = [...liste];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(zufall.zahl() * (i + 1));
    [x[i], x[j]] = [x[j]!, x[i]!];
  }
  return x;
}

/**
 * Gegnerfeld einer Veranstaltung: fest je Spiel (Seed) und Veranstaltung. Sieben der acht Rivalen-Gestüte
 * schicken je einen Drachen. NPCs haben wie eigene Drachen Erfahrung (bis `ERFAHRUNG.bonus`) und gelegentlich eine Bindungsstufe.
 * - Schau: Die Stärke ist ein Anteil am Idealwert der Art (`NPC_FELD[liga].schau`); das Ergebnis liegt im Korridor.
 * - Rennen und Zielschießen (ADR 0021): Die Werte der Art mal dem Niveau ergeben den Drachen; sein Ergebnis folgt aus
 *   den Bezugsläufen auf der Aufgabe der Veranstaltung und der Führungsgüte des NPC (`ergebnisBeiP`).
 * `erwartet` ist das Ergebnis ohne die verborgene Tagesform; `ergebnis` enthält sie (± 3 %).
 * Niveau und Führungsdeckel folgen dem Grad des Spiels (`w` aus `stellwerte(stand)`); die Zufallszüge nicht.
 * Das Feld wird je Spiel, Veranstaltung und Grad zwischengespeichert (die Bezugsläufe sind Simulationen).
 */
export function gegnerfeld(seed: number, v: Veranstaltung, w: Stellwerte): Gegner[] {
  return FELDER(feldSchluessel(seed, v, w), () => rechneGegnerfeld(seed, v, w));
}

/** Woran ein Gegnerfeld hängt: Spiel (Seed), Veranstaltung und Grad. */
const feldSchluessel = (seed: number, v: Veranstaltung, w: Stellwerte): string => `${seed}|${v.id}|${STELLGROESSEN.map((x) => w[x]).join(',')}`;

const FELDER = (() => {
  const m = new Map<string, Gegner[]>();
  return (schluessel: string, rechne: () => Gegner[]): Gegner[] => {
    const da = m.get(schluessel);
    if (da) return da;
    const neu = rechne();
    if (m.size >= 400) m.delete(m.keys().next().value!);
    m.set(schluessel, neu);
    return neu;
  };
})();

/**
 * Die Zufallszüge eines Starters im Gegnerfeld, in der Reihenfolge, in der `npcZuege` sie zieht. Sie hängen nur an
 * Spiel (Seed) und Veranstaltung, nicht am Grad: Der Grad verstellt erst, was daraus gerechnet wird.
 */
interface NpcZug {
  readonly rivale: RivaleDef;
  /** Starter eines Gastgestüts (`GAST_GESTUETE`)? */
  readonly gast: boolean;
  readonly art: SpielArt;
  readonly niveauZug: number;
  readonly erfahrungZug: number;
  readonly bindung: Bindungsstufe;
  readonly p: number;
  readonly tagesformZug: number;
  readonly name: string;
  readonly rauschen: number;
}

/**
 * Wer im Gegnerfeld einer Veranstaltung steht: je Starter das Gestüt, die Art und der gezogene Name, ohne Ergebnisse
 * (schnell, ohne Bezugsläufe). Dieselben Züge wie `gegnerfeld`; die Rivalen mit Gesichtern (`rivalen.ts`) erkennen
 * daran ihr Aushängeschild.
 */
export interface FeldStarter {
  readonly rivale: RivaleDef;
  readonly gast: boolean;
  readonly art: SpielArt;
  readonly name: string;
}

export function feldBesetzung(seed: number, v: Veranstaltung): readonly FeldStarter[] {
  return npcZuege(seed, v).map((z) => ({ rivale: z.rivale, gast: z.gast, art: z.art, name: z.name }));
}

const ZUEGE = new Map<string, readonly NpcZug[]>();

/** Alle Zufallszüge des Gegnerfelds (fest je Spiel und Veranstaltung, zwischengespeichert); in Liga und Turnier die des Spieltags. */
function npcZuege(seed: number, v: Veranstaltung): readonly NpcZug[] {
  const schluessel = `${seed}|${v.id}`;
  const da = ZUEGE.get(schluessel);
  if (da) return da;
  let neu: readonly NpcZug[];
  switch (v.modus) {
    case 'feld': neu = feldZuege(seed, v); break;
    case 'liga':
    case 'turnier':
      neu = ligaZuege(seed, v);
      break;
    default: return v.modus satisfies never;
  }
  if (ZUEGE.size >= 2000) ZUEGE.delete(ZUEGE.keys().next().value!);
  ZUEGE.set(schluessel, neu);
  return neu;
}

/**
 * Züge eines Felds: sieben Starter aus dem Strom der Veranstaltung – sieben der acht Rivalen, in Klassen nur seltener
 * Arten Gastgestüte, im Rennen dazu einige Gastgestüte der Gastart (`NPC_FELD[liga].rennGaeste`, ADR 0044).
 */
function feldZuege(seed: number, v: Veranstaltung): readonly NpcZug[] {
  const zufall = festerZufall(seed, `gegner:${v.id}`);
  const feld = NPC_FELD[v.liga];
  const [skillMin, skillMax] = feld.skill;
  const { gestuete, gast } = teilnehmendeGestuete(v);
  const rennGaeste = rennGastgestuete(v);
  const gaeste = gemischt(rennGaeste, zufall).slice(0, rennGaesteAnzahl(v));
  const starter = [
    ...gaeste.map((rivale) => ({ rivale, gast: true })),
    ...geladeneZuerst(gemischt(gestuete, zufall), v).slice(0, TEILNEHMER - 1 - gaeste.length).map((rivale) => ({ rivale, gast })),
  ];
  // Nur Felder mit Gästen werden noch einmal gemischt; alle anderen ziehen genau wie bisher.
  return (gaeste.length > 0 ? gemischt(starter, zufall) : starter).map(({ rivale, gast: istGast }): NpcZug => {
    const gezogen = istGast && rennGaeste.includes(rivale) ? rivale.schwerpunkt : npcArt(v, rivale, zufall);
    const art = istGeladen(rivale, v) && artenDerKlasse(v).includes(rivale.schwerpunkt) ? rivale.schwerpunkt : gezogen;
    const niveauZug = zufall.gauss();
    const erfahrungZug = zufall.zahl();
    const bindung = gewichtet(zufall, feld.bindung);
    const p = coachP(skillMin + (skillMax - skillMin) * zufall.zahl(), zufall);
    const tagesformZug = zufall.gauss();
    const name = zufallsname(zufall);
    const rauschen = zufall.gauss();
    return { rivale, gast: istGast, art, niveauZug, erfahrungZug, bindung, p, tagesformZug, name, rauschen };
  });
}

/** Ist dieses Gestüt zum eigenen Hoffest geladen (ADR 0049)? */
function istGeladen(g: RivaleDef, v: Veranstaltung): boolean {
  const id = rivalenKennung(g);
  return id !== null && (v.gaeste?.includes(id) ?? false);
}

/** Geladene Gestüte nach vorn, sonst dieselbe Reihenfolge: So stehen sie sicher im Feld. */
function geladeneZuerst(gestuete: readonly RivaleDef[], v: Veranstaltung): RivaleDef[] {
  return [...gestuete.filter((g) => istGeladen(g, v)), ...gestuete.filter((g) => !istGeladen(g, v))];
}

/** Gastgestüte, die im Rennen mit ihrer Gastart mitlaufen (`RENNKLASSEN[k].gastArt`), sonst keine. */
function rennGastgestuete(v: Veranstaltung): readonly RivaleDef[] {
  if (v.disziplin !== 'rennen') return [];
  const gastArt = RENNKLASSEN[rennart(v).rennklasse].gastArt;
  return gastArt === null ? [] : GAST_GESTUETE.filter((g) => g.schwerpunkt === gastArt);
}

function rennGaesteAnzahl(v: Veranstaltung): number {
  return v.disziplin === 'rennen' ? NPC_FELD[v.liga].rennGaeste[rennart(v).rennklasse] : 0;
}

/** Fester Saisonkämpfer eines Rivalen in dieser Liga und diesem Jahr, mit der Tagesform dieser Veranstaltung. */
function ligaNpcZug(seed: number, jahr: number, liga: Liga, id: RivaleId, veranstaltungId: string): NpcZug {
  const rivale = RIVALEN.find((r) => r.id === id)!;
  const zufall = festerZufall(seed, `kampfliga-kaempfer:${jahr}:${liga}:${id}`);
  const schild = istGesetztImKampf(seed, id, jahr, liga);
  const feld = NPC_FELD[liga];
  const [skillMin, skillMax] = feld.skill;
  const art = schild || zufall.chance(RIVALE_SCHWERPUNKT) ? rivale.schwerpunkt : gewichtet(zufall, feld.kampfArten);
  const niveauZug = zufall.gauss();
  const erfahrungZug = zufall.zahl();
  const bindung = gewichtet(zufall, feld.bindung);
  const p = coachP(skillMin + (skillMax - skillMin) * zufall.zahl(), zufall);
  const name = zufallsname(zufall);
  const tagesformZug = festerZufall(seed, `kampfliga-tagesform:${veranstaltungId}:${id}`).gauss();
  return { rivale, gast: false, art, niveauZug, erfahrungZug, bindung, p, tagesformZug, name, rauschen: 0 };
}

/**
 * Züge eines Spieltags der Kampfliga (ADR 0033): die sieben Rivalen der Liga in der Reihenfolge des Spielplans
 * (`ligaMitglieder`), jeder mit seinem Kämpfer der Saison.
 */
function ligaZuege(seed: number, v: Veranstaltung): NpcZug[] {
  const jahr = kalender(v.woche).jahr;
  return mitGeladenen(ligaMitglieder(seed, jahr, v.liga), v.gaeste ?? []).map((id) => ligaNpcZug(seed, jahr, v.liga, id, v.id));
}

function npcDatenAusZug(v: Veranstaltung, w: Stellwerte, z: NpcZug): Npc {
  const feld = NPC_FELD[v.liga];
  const [erfahrungMin, erfahrungMax] = feld.erfahrung;
  const staerke = gegnerStaerke(w, v.liga, v.disziplin);
  const grenzen = staerke.grenzen;
  const { rivale, art, bindung, p, name, rauschen } = z;
  const niveau = Math.min(grenzen[1], Math.max(grenzen[0], staerke.mittel + staerke.streuung * z.niveauZug))
    * (1 + rivale.staerke);
  const erfahrung = Math.round(erfahrungMin + (erfahrungMax - erfahrungMin) * z.erfahrungZug);
  const b = runde(Math.max(5, npcGrundwert(art, v) * niveau * erfahrungsFaktor(erfahrung)));
  // Für den Korridor bzw. das Tempo zählt nur die Bindungsstufe; ihre Untergrenze steht für die Stufe.
  const bindungO = BINDUNGSSTUFEN.find((x) => x.stufe === bindung)!.korridorO;
  const tagesform = Math.max(-NPC_TAGESFORM.max, Math.min(NPC_TAGESFORM.max, NPC_TAGESFORM.streuung * z.tagesformZug));
  return { art, niveau, erfahrung, b, bindungO, p, tagesform, rauschen, name };
}

function rechneGegnerfeld(seed: number, v: Veranstaltung, w: Stellwerte): Gegner[] {
  const zuege = npcZuege(seed, v);
  const npcs = npcDaten(seed, v, w);
  const ergebnisse = feldErgebnisse(seed, v, npcs, w);
  return zuege.map((z, i) => ({
    name: z.name, gestuet: z.rivale.name, rivale: rivalenKennung(z.rivale), gast: z.gast, art: z.art, basiswert: npcs[i]!.b, erfahrung: npcs[i]!.erfahrung, bindungsstufe: z.bindung,
    p: z.p, ...ergebnisse[i]!,
  }));
}

/** Die Gegner einer Veranstaltung mit Niveau, Erfahrung, Bindung, Führung und Tagesform (ohne Ergebnis). */
function npcDaten(seed: number, v: Veranstaltung, w: Stellwerte): Npc[] {
  return npcZuege(seed, v).map((z) => npcDatenAusZug(v, w, z));
}

/** Saisonkämpfer und Zugdaten eines einzelnen Rivalen für das Kampfturnier (gleicher Kämpfer wie an den Spieltagen). */
export function kampfNpcFuerRivale(
  seed: number, v: Veranstaltung, w: Stellwerte, id: RivaleId,
): { readonly rivale: RivaleDef; readonly art: SpielArt; readonly name: string; readonly npc: KampfNpc } {
  const jahr = kalender(v.woche).jahr;
  const z = ligaNpcZug(seed, jahr, v.liga, id, v.id);
  const n = npcDatenAusZug(v, w, z);
  return { rivale: z.rivale, art: z.art, name: z.name, npc: kampfNpc(v, n) };
}

type NpcErgebnis = { readonly erwartet: number; readonly ergebnis: number; readonly korridor: Korridor | null } & Pick<Gegner, 'ligakampf'>;

/** Ergebnisse aller Gegner: im Feld jeder für sich, in der Kampfliga aus den Paarungen des Spieltags (`ligaFeld`). */
function feldErgebnisse(seed: number, v: Veranstaltung, npcs: readonly Npc[], w: Stellwerte): NpcErgebnis[] {
  switch (v.modus) {
    case 'feld': return npcs.map((n, i) => npcErgebnis(seed, v, n, i, w));
    case 'liga': {
      const plan = spieltagsplan(seed, v);
      const r = ligaFeld(seed, v, plan.mitglieder, plan.paarungen, npcs.map((n) => kampfNpc(v, n)), kampfGast(seed, v, w), gegnerFuehrungHoechstens(w));
      return r.map((x) => ({ ...x, korridor: null }));
    }
    // Im Turnier entstehen Kampfausgänge im K.-o.-Baum, nicht im Spieltag-Pool.
    case 'turnier': return npcs.map(() => ({ erwartet: 0, ergebnis: 0, korridor: null }));
    default: return v.modus satisfies never;
  }
}

/** Mitglieder und Paarungen des Spieltags einer Veranstaltung der Kampfliga. */
function spieltagsplan(seed: number, v: Veranstaltung): { readonly jahr: number; readonly runde: number; readonly mitglieder: readonly RivaleId[]; readonly paarungen: ReturnType<typeof ligaPaarungen> } {
  const k = kalender(v.woche);
  const runde = spieltagIndex(k.wocheImJahr);
  if (runde === null) throw new Spielfehler('keinSpieltag', `${v.id} ist kein Spieltag der Kampfliga.`);
  return { jahr: k.jahr, runde, mitglieder: ligaMitglieder(seed, k.jahr, v.liga), paarungen: ligaPaarungen(seed, k.jahr, v.liga, runde) };
}

/**
 * Die Gegner einer Veranstaltung mit ihrem Ergebnis, wie sie im Spielstand stehen (für Rangliste, Jahreswertung und
 * Bilanz). In der Kampfliga ändert der eigene Start das Ergebnis seines Gegners laut Spielplan: Ist er gewertet, gilt das
 * Ergebnis aus dem Kampf gegen den eigenen Drachen (`StartErgebnis.zweikampf`); wartet der Start noch, fehlt der Gegner
 * (sein Ergebnis entsteht erst mit dem Kampf); sonst gilt sein Kampf gegen den Gastkämpfer.
 */
export function gegnerImFeld(stand: Spielstand, v: Veranstaltung): Platzierung[] {
  const seed = stand.zufall.seed;
  const feld: Platzierung[] = gegnerfeld(seed, v, stellwerte(stand)).map((g) => ({
    name: g.name, ...gestuetVerweis(g), ergebnis: g.ergebnis, eigen: false, art: g.art, ...(g.gast ? { gast: true } : {}),
  }));
  const los = kampfgegnerIndex(seed, v);
  if (los === null) return feld;
  const gewertet = stand.wettbewerb.ergebnisse.find((e) => e.veranstaltungId === v.id && e.zweikampf);
  if (gewertet?.zweikampf) return feld.map((x, i) => (i === los ? { ...x, ergebnis: gewertet.zweikampf!.gegnerErgebnis } : x));
  if (stand.wettbewerb.offeneStarts.some((x) => x.veranstaltungId === v.id)) return feld.filter((_, i) => i !== los);
  return feld;
}

/** Ein Gegner als Kämpfer (Schlüssel aus Veranstaltung und gezogenem Namen). */
function kampfNpc(v: Pick<Veranstaltung, 'id'>, n: Npc): KampfNpc {
  return { art: n.art, niveau: n.niveau, erfahrung: n.erfahrung, bindungO: n.bindungO, p: n.p, tagesform: n.tagesform, schluessel: `${v.id}:${n.name}` };
}

/** Gastkämpfer einer Veranstaltung: durchschnittlich für die Liga, geführt wie von einem mittleren Coach der Liga. */
function kampfGast(seed: number, v: Veranstaltung, w: Stellwerte): KampfNpc {
  const [s0, s1] = NPC_FELD[v.liga].skill;
  return gastkaempfer(seed, v.liga, v.id, gegnerStaerke(w, v.liga, 'kampf').mittel, erwartungP((s0 + s1) / 2));
}

/** Der Gegner eines eigenen Drachen im Ligakampf (laut Spielplan): Index im Gegnerfeld, wer er ist und was er mitbringt. */
export interface Kampfgegner {
  readonly index: number;
  readonly starter: FeldStarter;
  readonly npc: KampfNpc;
}

export function kampfgegner(seed: number, v: Veranstaltung, w: Stellwerte): Kampfgegner {
  const index = kampfgegnerIndex(seed, v);
  if (index === null) throw new Spielfehler('keinKampf', `${v.id} ist kein Kampf.`);
  return { index, starter: feldBesetzung(seed, v)[index]!, npc: kampfNpc(v, npcDaten(seed, v, w)[index]!) };
}

/**
 * Der Gegner, gegen den ein eigener Drache an einem Spieltag der Kampfliga kämpft (Index im Gegnerfeld = in den
 * Mitgliedern der Liga, laut Spielplan). Nur in der Kampfliga; sonst `null`.
 */
export function kampfgegnerIndex(seed: number, v: Veranstaltung): number | null {
  switch (v.modus) {
    case 'feld':
    case 'turnier':
      return null;
    case 'liga': {
      const plan = spieltagsplan(seed, v);
      const eigen = plan.paarungen.find((p) => p.antwortet === EIGEN)!;
      return plan.mitglieder.indexOf(eigen.sagtAn);
    }
    default: return v.modus satisfies never;
  }
}

const EIGEN: Ligateam = 'eigen';

interface Npc {
  readonly art: SpielArt;
  readonly niveau: number;
  readonly erfahrung: number;
  readonly b: number;
  readonly bindungO: number;
  readonly p: number;
  readonly tagesform: number;
  readonly rauschen: number;
  readonly name: string;
}

/** Ein Gegner im Feldrennen (C8, ADR 0042): dieselben Fahrwerte, Führung und Seed wie in der Wertung. */
export interface FeldRenngegner {
  readonly name: string;
  readonly gestuet: string;
  readonly gast: boolean;
  readonly art: SpielArt;
  readonly fahrwerte: Fahrwerte;
  readonly fuehrung: number;
  readonly seed: number;
  /** Starthöhe in der Aufstellung (`gegnerStartY`): Die Starter verteilen sich über die Höhe. */
  readonly startY: number;
}

/** Deterministische Daten für den simulierten Lauf eines Gegners im Feldrennen (eine Wahrheit für Bild und Wertung). */
function feldgegnerDaten(seed: number, v: Veranstaltung, n: Npc, index: number, w: Stellwerte): {
  readonly fahrwerte: Fahrwerte; readonly fuehrung: number; readonly seed: number; readonly startY: number;
} {
  return {
    fahrwerte: npcFahrwerte(v, n, true),
    fuehrung: Math.min(gegnerFuehrungHoechstens(w), n.p),
    seed: aufgabenSeed(seed, `feldrennen:${v.id}:${index}`),
    startY: gegnerStartY(rennstrecke(seed, v), index),
  };
}

/** Ein Gegner in der Schaumeisterschaft (C10, ADR 0043): Vorrundenstand für den Cut und Endpunktzahl für den Finalring. */
export interface SchauGegner {
  readonly name: string;
  readonly gestuet: string;
  readonly gast: boolean;
  readonly art: SpielArt;
  /** Punkte nach den zwei Vorrunden (Cut auf die Top 3). */
  readonly vorrunde: number;
  /** Endpunktzahl nach Vorrunde und Finalkür (exakt die gewertete Punktzahl der Rangliste). */
  readonly ergebnis: number;
}

/** Alle Gegner einer Schaumeisterschaft für das Minispiel (C10, ADR 0043). */
export function schauMeisterschaftsGegner(seed: number, v: Veranstaltung, w: Stellwerte): readonly SchauGegner[] {
  const zuege = npcZuege(seed, v);
  const npcs = zuege.map((z) => npcDatenAusZug(v, w, z));
  return zuege.map((z, i) => {
    const n = npcs[i]!;
    const e = npcErgebnis(seed, v, n, i, w);
    const k = e.korridor!;
    const vorrunde = rundeErgebnis('schau', k.min + (e.ergebnis - k.min) * 0.5);
    return { name: z.name, gestuet: z.rivale.name, gast: z.gast, art: z.art, vorrunde, ergebnis: e.ergebnis };
  });
}

/** Ein einzelner simulierter Gegnerschuss im Finalduell der Zielschieß-Meisterschaft (C10, ADR 0043). */
export interface GegnerSchuss {
  readonly x: number;
  readonly y: number;
  readonly wert: number;
  readonly abstand: number;
  readonly art: 'treffer' | 'daneben';
}

/** Ein Gegner in der Zielschieß-Meisterschaft (C10, ADR 0043): Etappenpunkte und echte Finalschüsse. */
export interface SchiessGegner {
  readonly name: string;
  readonly gestuet: string;
  readonly art: SpielArt;
  /** Punkte nach Etappe 1 (2 Weitziele, Cut 8 → 5). */
  readonly etappe1: number;
  /** Punkte nach Etappe 1 + 2 (2 Weitziele + 2 Tonkrüge, Cut 5 → 2). */
  readonly etappe2: number;
  /** Die 3 Finalschüsse auf die große Meisterschaftsscheibe (exakte Einschlag-Koordinaten). */
  readonly finaleSchuesse: readonly GegnerSchuss[];
  /** Deterministischer Stechschuss bei Gleichstand im Finalduell. */
  readonly stechen: GegnerSchuss;
  /** Endpunktzahl in der Rangliste. */
  readonly ergebnis: number;
}

/**
 * Alle 7 Gegner der Zielschieß-Meisterschaft, deterministisch über alle 3 Etappen + Stechen (C10, ADR 0043). Die
 * Wertung fragt je Gegner nach dem ganzen Feld (Cut und Finale hängen an allen), darum zwischengespeichert.
 */
export function schiessMeisterschaftsGegner(seed: number, v: Veranstaltung, w: Stellwerte): readonly SchiessGegner[] {
  return SCHIESSMEISTERSCHAFTEN.hole(feldSchluessel(seed, v, w), () => simuliereSchiessMeisterschaft(seed, v, w));
}

const SCHIESSMEISTERSCHAFTEN = begrenzteMap<string, readonly SchiessGegner[]>(16);

function simuliereSchiessMeisterschaft(seed: number, v: Veranstaltung, w: Stellwerte): readonly SchiessGegner[] {
  const zuege = npcZuege(seed, v);
  const npcs = zuege.map((z) => npcDatenAusZug(v, w, z));
  const roh = zuege.map((z, i) => {
    const n = npcs[i]!;
    const basisAufgabe = schiessaufgabe(seed, v, npcZielwerte(n));
    // 8. Ziel als Stechschuss auf dieselbe große Meisterschaftsscheibe anhängen
    const mitStechen: Zielschiessaufgabe = {
      ...basisAufgabe,
      ziele: [...basisAufgabe.ziele, meisterScheibe()],
    };
    const gSeed = aufgabenSeed(seed, `schiessmeisterschaft:${v.id}:${i}`);
    const stand = erzeugeStand(mitStechen, gSeed);
    const fuehrung = Math.min(gegnerFuehrungHoechstens(w), Math.max(0.05, n.p * (1 + n.tagesform)));
    const lauf = simuliereSchiessen(stand, erzeugeGegnerSchuetze(fuehrung, stand, gSeed));
    const alsSchuss = (idx: number): GegnerSchuss => {
      const s = lauf.schuesse[idx];
      const l = stand.lagen[idx]!;
      if (!s || s.art === 'zeit') return { x: l.x + l.r * 1.3, y: l.y, wert: 0, abstand: 1.3, art: 'daneben' };
      return { x: s.x, y: s.y, wert: s.wert, abstand: s.abstand, art: s.art };
    };
    const etappe1 = (lauf.schuesse[0]?.wert ?? 0) + (lauf.schuesse[1]?.wert ?? 0);
    const etappe2 = etappe1 + (lauf.schuesse[2]?.wert ?? 0) + (lauf.schuesse[3]?.wert ?? 0);
    const finaleSchuesse = [alsSchuss(4), alsSchuss(5), alsSchuss(6)] as const;
    const stechen = alsSchuss(7);
    return { name: z.name, gestuet: z.rivale.name, art: z.art, etappe1, etappe2, finaleSchuesse, stechen };
  });
  // Rangfolge nach Etappe 1 (3 Schwächste scheiden aus) und Etappe 2 (Bester zieht ins Finale: 40 + Finalsumme)
  const nachE1 = roh.map((g, i) => ({ i, p: g.etappe1 })).sort((a, b) => b.p - a.p || a.i - b.i);
  const rausE1 = new Set(nachE1.slice(4).map((x) => x.i));
  const weiterE2 = roh.map((g, i) => ({ i, p: g.etappe2 })).filter((x) => !rausE1.has(x.i)).sort((a, b) => b.p - a.p || a.i - b.i);
  const finalist = weiterE2[0]?.i ?? 0;
  return roh.map((g, i) => {
    const finaleSumme = g.finaleSchuesse.reduce((a, s) => a + s.wert, 0);
    const ergebnis = i === finalist ? 40 + finaleSumme : rausE1.has(i) ? g.etappe1 : g.etappe2;
    return { ...g, ergebnis };
  });
}

/** Alle Gegner eines Feldrennens für das Minispiel (C8, ADR 0042): fliegen im Bild genau ihre gewertete Zeit. */
function feldRenngegner(seed: number, v: Veranstaltung, w: Stellwerte): readonly FeldRenngegner[] {
  const zuege = npcZuege(seed, v);
  const npcs = zuege.map((z) => npcDatenAusZug(v, w, z));
  return zuege.map((z, i) => {
    const n = npcs[i]!;
    return { name: z.name, gestuet: z.rivale.name, gast: z.gast, art: z.art, ...feldgegnerDaten(seed, v, n, i, w) };
  });
}

/** Ergebnis eines NPC je Disziplin im Feld: ohne (`erwartet`) und mit Tagesform (`ergebnis`). */
function npcErgebnis(seed: number, v: Veranstaltung, n: Npc, index: number, w: Stellwerte): NpcErgebnis {
  switch (v.disziplin) {
    case 'schau': {
      const k = korridorMitO(n.b, n.bindungO);
      return {
        korridor: k, erwartet: runde(imKorridor(k, n.p)),
        ergebnis: begrenzt(k, imKorridor(k, n.p) + n.tagesform * n.b + n.rauschen * ERGEBNIS_RAUSCHEN * n.b),
      };
    }
    case 'rennen': {
      const format = rennformatVon(v);
      const p = Math.min(gegnerFuehrungHoechstens(w), n.p);
      const bezug = alsLeistung('rennen', rennbezug(seed, v, npcFahrwerte(v, n, false)));
      const erwartet = ergebnisBeiP('rennen', bezug, p);
      switch (format) {
        case 'zeit':
          // Tagesform: so viel schneller bzw. langsamer
          return { korridor: null, erwartet, ergebnis: rundeErgebnis('rennen', erwartet / (1 + n.tagesform)) };
        case 'feld': {
          // Echter simulierter Flug ohne Windschatten (C8, ADR 0042): im Bild und in der Wertung dieselbe Zeit.
          const strecke = rennstrecke(seed, v);
          const d = feldgegnerDaten(seed, v, n, index, w);
          const fwOhne = npcFahrwerte(v, n, false);
          const laufOhne = simuliere(strecke, fwOhne, erzeugeGegnerPilot(strecke, fwOhne, d.fuehrung, d.seed, d.startY), d.startY);
          const laufMit = simuliere(strecke, d.fahrwerte, erzeugeGegnerPilot(strecke, d.fahrwerte, d.fuehrung, d.seed, d.startY), d.startY);
          return { korridor: null, erwartet: rundeErgebnis('rennen', rennzeit(laufOhne)), ergebnis: rundeErgebnis('rennen', rennzeit(laufMit)) };
        }
        default: return format satisfies never;
      }
    }
    case 'zielschiessen': {
      const format = schiessformatVon(v);
      const aufgabe = schiessaufgabe(seed, v, npcZielwerte(n));
      const roh = schiessbezug(aufgabe, aufgabenSeed(seed, `schuetze:${v.id}:${n.name}`));
      const bezug = alsLeistung('zielschiessen', roh);
      const p = Math.min(gegnerFuehrungHoechstens(w), n.p);
      const erwartet = ergebnisBeiP('zielschiessen', bezug, p);
      switch (format) {
        case 'einzelbahn':
          // Tagesform: ein paar Punkte mehr oder weniger, nie über den besten Schützen dieses Drachen
          return { korridor: null, erwartet, ergebnis: rundeErgebnis('zielschiessen', Math.min(roh.ideal, erwartet * (1 + n.tagesform))) };
        case 'meisterschaft': {
          const gegner = schiessMeisterschaftsGegner(seed, v, w)[index]!;
          return { korridor: null, erwartet, ergebnis: gegner.ergebnis };
        }
        default: return format satisfies never;
      }
    }
    case 'kampf': throw new Spielfehler('falscheWertung', 'Im Kampf entsteht das Ergebnis aus der Paarung.');
    default: return v.disziplin satisfies never;
  }
}

/** Fahrwerte eines NPC: Werte der Art mal Niveau, Tempo aus seinem Basiswert und seiner Bindung (optional Tagesform). */
function npcFahrwerte(v: Veranstaltung, n: Npc, mitTagesform = false): Fahrwerte {
  const a = NPC_ARTWERTE[n.art];
  const w = (x: number) => Math.min(100, x * n.niveau);
  const werte = { wendigkeit: w(a.wendigkeit), ausdauer: w(a.ausdauer), panzerung: w(a.panzerung), staerke: w(a.staerke) };
  const tagesfaktor = mitTagesform ? 1 + n.tagesform : 1;
  return fahrwerte(werte, n.b * (1 + n.bindungO) * tagesfaktor, rennart(v).rennklasse);
}

/** Zielwerte eines NPC: Werte der Art mal Niveau, Erfahrung und Bindung (höchstens 100). */
function npcZielwerte(n: Npc): Zielwerte {
  const a = NPC_ARTWERTE[n.art];
  const f = n.niveau * erfahrungsFaktor(n.erfahrung) * (1 + n.bindungO);
  const w = (x: number) => Math.min(100, Math.round(x * f * 10) / 10);
  return {
    praezision: w(a.praezision), odemReichweite: w(a.odemReichweite), odemKraft: w(a.odemKraft), wendigkeit: w(a.wendigkeit),
    ausdauer: w(a.ausdauer), gelassenheit: w(a.gelassenheit),
  };
}

// ---------------------------------------------------------------- Startbedingungen eigener Drachen

/** Was das Minispiel eines Starts braucht (ADR 0021): je Disziplin die Aufgabe und der Bezug des Drachen. */
export type Minispielaufgabe =
  | {
    readonly disziplin: 'schau'; readonly schauformat: Schauformat;
    /** Seed des Ablaufs (Takt, Präsentationen) und Kennung, aus der folgt, wer richtet. */
    readonly seed: number;
    readonly richterKennung: number;
    /** In der Schaumeisterschaft (C10): alle Gegner mit Vorrunden- und Endpunktzahl für Cut und Finalring. */
    readonly gegnerFeld?: readonly SchauGegner[];
  }
  | {
    readonly disziplin: 'rennen'; readonly strecke: Strecke; readonly fahrwerte: Fahrwerte; readonly bezug: Bezugszeiten;
    readonly rennformat: Rennformat;
    /** Im Feldrennen (C8): alle Gegner mit Fahrwerten, Führung und Seed für den Live-Flug im Bild. */
    readonly gegnerFeld?: readonly FeldRenngegner[];
  }
  | {
    readonly disziplin: 'zielschiessen'; readonly aufgabe: Zielschiessaufgabe; readonly bezug: Bezugspunkte;
    /** Seed des Schießstands (Wackeln der Hand); das Minispiel muss ihn nehmen, damit der Bezug zu ihm passt. */
    readonly seed: number;
    readonly schiessformat: Schiessformat;
    /** In der Zielschieß-Meisterschaft (C10): alle Gegner mit Etappenpunkten und simulierten Finalschüssen. */
    readonly gegnerFeld?: readonly SchiessGegner[];
  }
  | {
    readonly disziplin: 'kampf'; readonly aufgabe: JedeKampfaufgabe; readonly bezug: Kampfbezug;
    /** Der Gegner (Gestüt, Art, gezogener Name); Name und Aussehen eines Aushängeschilds liefert die Startvorbereitung. */
    readonly gegner: { readonly name: string; readonly gestuet: string; readonly art: SpielArt };
  };

/**
 * Bedingungen eines eigenen Drachen in einer Veranstaltung: Basiswert, Korridor (nur Schau) und die Aufgabe des
 * Minispiels mit dem Bezug. `einfluesse` sind Bindung und Eigenheiten dieses Starts (`korridorEinfluesse` ohne den
 * Start selbst). `schuetze` legt das Wackeln der Hand im Zielschießen und den Ablauf der Schau fest (Veranstaltung und Drache, damit Startaussicht,
 * Minispiel und Auswertung denselben Bezug haben). Gleich für Minispiel, Auswertung und Startaussicht.
 */
export function startbedingungen(
  seed: number, d: Drache, v: Veranstaltung, woche: number, einfluesse: readonly KorridorEinfluss[], schuetze: string, w: Stellwerte,
  kampf: Kampfgegnerwahl = { art: 'los', mitTagesform: true },
): { readonly basis: Basiswert; readonly korridor: Korridor | null; readonly aufgabe: Minispielaufgabe } {
  const ph = phaenotypVon(d);
  const basis = basiswert(d, v, woche, ph);
  const o = verschiebung(einfluesse);
  switch (v.disziplin) {
    case 'schau': {
      const schauformat = schauformatVon(v);
      return {
        basis, korridor: korridorMitO(basis.basiswert, o),
        aufgabe: {
          disziplin: 'schau', schauformat, seed: aufgabenSeed(seed, `schau:${schuetze}`), richterKennung: aufgabenSeed(seed, `richter:${v.id}`),
          ...(schauformat === 'meisterschaft' ? { gegnerFeld: schauMeisterschaftsGegner(seed, v, w) } : {}),
        },
      };
    }
    case 'rennen': {
      const fw = startFahrwerte(basis, v, o);
      const rennformat = rennformatVon(v);
      return {
        basis, korridor: null,
        aufgabe: {
          disziplin: 'rennen', strecke: rennstrecke(seed, v), fahrwerte: fw, bezug: rennbezug(seed, v, fw), rennformat,
          ...(rennformat === 'feld' ? { gegnerFeld: feldRenngegner(seed, v, w) } : {}),
        },
      };
    }
    case 'zielschiessen': {
      const aufgabe = schiessaufgabe(seed, v, startZielwerte(basis, d, woche, o, ph), basis.handhabung);
      const standSeed = aufgabenSeed(seed, `schuetze:${schuetze}`);
      const schiessformat = schiessformatVon(v);
      return {
        basis, korridor: null,
        aufgabe: {
          disziplin: 'zielschiessen', aufgabe, bezug: schiessbezug(aufgabe, standSeed), seed: standSeed, schiessformat,
          ...(schiessformat === 'meisterschaft' ? { gegnerFeld: schiessMeisterschaftsGegner(seed, v, w) } : {}),
        },
      };
    }
    case 'kampf': {
      const werte = startKampfwerte(basis, d, woche, o, ph);
      const g = kampfwahl(seed, v, woche, w, kampf);
      const art = v.kampfart ?? (WETTBEWERBSMODUS[v.modus].ko ? 'ko' : 'baender');
      const aufgabe = eigeneKampfaufgabe(seed, schuetze, { werte, handhabung: basis.handhabung, reflexe: kampfreflexe(kampfwesen(d, woche, ph)) }, g.daten, art);
      return { basis, korridor: null, aufgabe: { disziplin: 'kampf', aufgabe, bezug: bezugDesKampfs(aufgabe), gegner: g.gegner } };
    }
    default: return v.disziplin satisfies never;
  }
}

/**
 * Gegen wen ein Kampf geht: den Losgegner der Veranstaltung (`los`, mit oder ohne seine verborgene Tagesform – die
 * Startaussicht rechnet ohne), einen bestimmten Kämpfer (`npc`, etwa ein Gegner im Turnierbaum) oder einen anderen
 * eigenen Drachen (Übungskampf am Kampfring, Spieltest 2, Nr. 29).
 */
export type Kampfgegnerwahl =
  | { readonly art: 'los'; readonly mitTagesform: boolean }
  | {
    readonly art: 'npc'; readonly npc: KampfNpc; readonly name: string; readonly gestuet: string; readonly artId: SpielArt;
    readonly mitTagesform: boolean;
  }
  | {
    readonly art: 'eigen'; readonly drache: Drache; readonly einfluesse: readonly KorridorEinfluss[]; readonly gestuet: string;
    readonly anzeigeArt: SpielArt;
  };

/** Was außer der Wucht zählt: Aggression und Gelassenheit (Wesen) und die Wendigkeit für die Reflexe. */
function kampfwesen(d: Drache, woche: number, ph: Phaenotyp): { readonly aggression: number; readonly gelassenheit: number; readonly wendigkeit: number } {
  return { aggression: ph.potenzial.aggression, gelassenheit: ph.potenzial.gelassenheit, wendigkeit: kampfattributeVon(d, woche, ph).wendigkeit };
}

function bezugDesKampfs(a: JedeKampfaufgabe): Kampfbezug {
  switch (a.art) {
    case 'baender': return kampfbezug(a);
    case 'ko': return echtzeitBezug(a);
    default: return a satisfies never;
  }
}

/** Der Gegner eines Kampfs und wie er heißt. */
function kampfwahl(
  seed: number, v: Veranstaltung, woche: number, w: Stellwerte, wahl: Kampfgegnerwahl,
): { readonly daten: Kampfgegnerdaten; readonly gegner: { readonly name: string; readonly gestuet: string; readonly art: SpielArt } } {
  switch (wahl.art) {
    case 'los': {
      const g = kampfgegner(seed, v, w);
      return {
        daten: npcGegner(seed, g.npc, gegnerFuehrungHoechstens(w), wahl.mitTagesform),
        gegner: { name: g.starter.name, gestuet: g.starter.rivale.name, art: g.starter.art },
      };
    }
    case 'npc':
      return {
        daten: npcGegner(seed, wahl.npc, gegnerFuehrungHoechstens(w), wahl.mitTagesform),
        gegner: { name: wahl.name, gestuet: wahl.gestuet, art: wahl.artId },
      };
    case 'eigen': {
      const d = wahl.drache;
      const ph = phaenotypVon(d);
      const basis = basiswert(d, v, woche, ph);
      const werte = startKampfwerte(basis, d, woche, verschiebung(wahl.einfluesse), ph);
      // Geführt wie der Gastkämpfer der Liga (ein mittlerer Coach), nicht besser, als der Grad Gegner führen lässt
      const fuehrung = Math.min(gegnerFuehrungHoechstens(w), kampfGast(seed, v, w).p);
      return {
        daten: eigenerGegner(seed, `${v.id}:${d.id}`, werte, basis.handhabung, kampfwesen(d, woche, ph), fuehrung),
        gegner: { name: d.rufname, gestuet: wahl.gestuet, art: wahl.anzeigeArt },
      };
    }
    default: return wahl satisfies never;
  }
}

/** Kampfwerte eines eigenen Drachen: Wucht mit Tagesform, Erfahrung und Verschiebung o (Bindung, Eigenheiten). */
export function startKampfwerte(basis: Basiswert, d: Drache, woche: number, o: number, ph: Phaenotyp = phaenotypVon(d)) {
  return kampfwerte(kampfattributeVon(d, woche, ph), basis.tagesform * basis.erfahrung * (1 + o));
}

/** Fahrwerte eines eigenen Drachen im Rennen: Tempo aus Basiswert und Verschiebung o (Bindung, Eigenheiten), Handhabung. */
export function startFahrwerte(basis: Basiswert, v: Pick<Veranstaltung, 'id' | 'strecke' | 'rennklasse'>, o: number): Fahrwerte {
  return fahrwerte(basis.werte, basis.basiswert * (1 + o), rennart(v).rennklasse, basis.handhabung);
}

/** Zielwerte eines eigenen Drachen im Zielschießen: mit Tagesform, Erfahrung und Verschiebung o, höchstens 100. */
export function startZielwerte(basis: Basiswert, d: Drache, woche: number, o: number, ph: Phaenotyp = phaenotypVon(d)): Zielwerte {
  const f = basis.tagesform * basis.erfahrung * (1 + o);
  const w = (x: number) => Math.max(0, Math.min(100, Math.round(x * f * 10) / 10));
  const z = zielwerteVon(d, woche, ph);
  return {
    praezision: w(z.praezision), odemReichweite: w(z.odemReichweite), odemKraft: w(z.odemKraft), wendigkeit: w(z.wendigkeit),
    ausdauer: w(z.ausdauer), gelassenheit: w(z.gelassenheit),
  };
}

/**
 * Ergebnis eines selbst gespielten Minispiels in Rennen und Zielschießen (ADR 0021): die Rennzeit `{ zeit }` bzw. die
 * Punkte `{ punkte }`, geprüft und auf die Stellen der Wertung gerundet, dazu die Führungsgüte p am Bezug des Drachen.
 * Gleich für Start (`werteStartAus`) und Übungslauf (`uebungsErgebnis`). Die Schau wertet p, nicht hier.
 */
export function direktesErgebnis(
  a: Minispielaufgabe, ausfuehrung: unknown,
): { readonly ergebnis: number; readonly p: number } {
  const objekt = typeof ausfuehrung === 'object' && ausfuehrung !== null ? ausfuehrung : {};
  switch (a.disziplin) {
    case 'schau': throw new Spielfehler('falscheWertung', 'Die Schau wertet die Vorführung, keine Zeit und keine Punkte.');
    case 'rennen': {
      if (!('zeit' in objekt) || typeof objekt.zeit !== 'number') throw new Spielfehler('falscheWertung', 'Im Rennen zählt die Zeit.');
      const grund = pruefeRennzeit(objekt.zeit, a.bezug);
      if (grund) throw new Spielfehler('ungueltigeWertung', grund);
      const zeit = rundeErgebnis('rennen', objekt.zeit);
      return { ergebnis: zeit, p: pAusErgebnis('rennen', alsLeistung('rennen', a.bezug), zeit) };
    }
    case 'zielschiessen': {
      if (!('punkte' in objekt) || typeof objekt.punkte !== 'number') throw new Spielfehler('falscheWertung', 'Im Zielschießen zählen die Punkte.');
      const grund = pruefePunkte(objekt.punkte, a.aufgabe);
      if (grund) throw new Spielfehler('ungueltigeWertung', grund);
      return { ergebnis: objekt.punkte, p: pAusErgebnis('zielschiessen', alsLeistung('zielschiessen', a.bezug), objekt.punkte) };
    }
    case 'kampf': {
      const k = kampfAusEingaben(a, ausfuehrung);
      return { ergebnis: k.eigen, p: k.p };
    }
    default: return a satisfies never;
  }
}

/**
 * Ergebnis eines Kampfs aus den Eingaben des Spielers (`{ zuege }` im Bänderkampf, `{ eingaben }` im K.-o.-Kampf),
 * geprüft, mit der Führungsgüte p. p misst die Kampfpunkte ohne den Sieg am Bezug desselben Kampfs, damit nicht allein
 * der Ausgang zählt.
 */
export function kampfAusEingaben(a: Kampfminispiel, ausfuehrung: unknown): Kampfausgang & { readonly p: number } {
  const objekt = typeof ausfuehrung === 'object' && ausfuehrung !== null ? ausfuehrung : {};
  const k = ((): Kampfausgang => {
    switch (a.aufgabe.art) {
      case 'baender':
        if (!('zuege' in objekt)) throw new Spielfehler('falscheWertung', 'Im Kampf zählen die Kommandos.');
        return kampfMitZuegen(a.aufgabe, objekt.zuege as readonly KampfZug[]);
      case 'ko':
        if (!('eingaben' in objekt)) throw new Spielfehler('falscheWertung', 'Im Kampf zählen die Kommandos.');
        return echtzeitausgang(a.aufgabe, spieleNach(a.aufgabe, objekt.eingaben as readonly Echtzeitzug[]));
      default: return a.aufgabe satisfies never;
    }
  })();
  return { ...k, p: kampfFuehrung(a.bezug, k.eigen) };
}

/** Führungsgüte eines Kampfs: Punkte ohne Sieg, gemessen an den Punkten der Bezugspiloten im selben Kampf. */
function kampfFuehrung(bezug: Kampfbezug, wertung: number): number {
  const punkte = (x: number) => kampfwertung(x).punkte;
  const b = { null: punkte(bezug.null), sauber: punkte(bezug.sauber), ideal: punkte(bezug.ideal) };
  return pAusLeistung(punkte(wertung), { null: Math.min(b.null, b.sauber), sauber: b.sauber, ideal: Math.max(b.sauber, b.ideal) });
}

type Kampfminispiel = Extract<Minispielaufgabe, { disziplin: 'kampf' }>;

/**
 * Spielt einen Bänderkampf mit den Kommandos des Spielers nach. Fehlen Gänge (die App wurde geschlossen, der Spieler hat
 * aufgegeben), führt der Assistenzmodus sie zu Ende (`ASSISTENZ_P`); so gibt es immer ein Ergebnis.
 */
function kampfMitZuegen(a: Kampfaufgabe, zuege: readonly KampfZug[]): Kampfausgang {
  return baenderausgang(kampfZuEnde(a, zuege, erzeugePilot(ASSISTENZ_P, a.seed)));
}

/** Kampf mit einem simulierten Piloten der Führungsgüte p (Personal, Assistenzmodus, Startaussicht). */
export function kampfBeiP(a: Kampfminispiel, p: number, seed = a.aufgabe.seed): Kampfausgang {
  switch (a.aufgabe.art) {
    case 'baender': return baenderausgang(simuliereKampf(a.aufgabe, erzeugePilot(p, seed)));
    case 'ko': return echtzeitausgang(a.aufgabe, echtzeitBeiP(a.aufgabe, p, seed));
    default: return a.aufgabe satisfies never;
  }
}

/** Womit ein Kampf endete: Bänder, die beide noch tragen, oder Lebenspunkte und Dauer (s). */
export type Kampfende =
  | { readonly art: 'baender'; readonly baender: { readonly eigen: number; readonly gegner: number } }
  | {
    readonly art: 'ko'; readonly dauer: number;
    readonly lp: { readonly eigen: number; readonly gegner: number; readonly eigenMax: number; readonly gegnerMax: number };
  };

/** Ausgang eines Kampfs für die Wertung: beide Wertungen, der Sieger und das Ende. */
export interface Kampfausgang {
  readonly eigen: number;
  readonly gegner: number;
  readonly sieger: 'eigen' | 'gegner' | 'keiner';
  readonly ende: Kampfende;
}

function baenderausgang(z: Kampfzustand): Kampfausgang {
  const e = z.ergebnis!;
  return {
    eigen: rundeErgebnis('kampf', e.wertung.eigen), gegner: rundeErgebnis('kampf', e.wertung.gegner), sieger: e.sieger,
    ende: { art: 'baender', baender: { eigen: z.eigen.baender, gegner: z.gegner.baender } },
  };
}

function echtzeitausgang(a: Echtzeitaufgabe, z: Echtzeitzustand): Kampfausgang {
  const w = echtzeitWertung(a, z);
  return {
    eigen: rundeErgebnis('kampf', w.eigen), gegner: rundeErgebnis('kampf', w.gegner), sieger: z.sieger!,
    ende: {
      art: 'ko', dauer: kampfdauer(z.schritt),
      lp: { eigen: z.eigen.lp, gegner: z.gegner.lp, eigenMax: a.eigen.werte.lp, gegnerMax: a.gegner.werte.lp },
    },
  };
}

/** Bezug einer Aufgabe als Leistung (größer = besser); `null` in der Schau. */
export function leistungsbezug(a: Minispielaufgabe): Leistungsbezug | null {
  switch (a.disziplin) {
    case 'schau': return null;
    case 'rennen': return alsLeistung('rennen', a.bezug);
    case 'zielschiessen': return alsLeistung('zielschiessen', a.bezug);
    case 'kampf': return alsLeistung('kampf', a.bezug);
    default: return a satisfies never;
  }
}

export function runde(x: number): number {
  return Math.round(x * 10) / 10;
}
