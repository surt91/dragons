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
  DISZIPLIN, type DisziplinDef, ERGEBNIS_RAUSCHEN, GAST_GESTUETE, KORRIDOR, NPC_ARTWERTE, NPC_FELD, NPC_OFFENE_KLASSE,
  NPC_SCHAU_HALTUNG, NPC_TAGESFORM, RENNEN, RENNKLASSEN, RIVALEN, RIVALE_SCHWERPUNKT, type RivaleDef, type Rennwerte, type Renngewichte,
  ZIELBAHNEN, type Zielgewichte, type Zielwerte,
  SCHAU, TAGESFORM_JE_ERSCHOEPFUNG, TEILNEHMER,
} from './daten/wettbewerb.ts';
import { bindungsstufe, bindungsstufeDef, erfahrungsFaktor, saisonSchluessel, stimmungDef } from './drachenleben.ts';
import { type Veranstaltung, rennart, zielbahnVon } from './festtage.ts';
import type { Handhabung } from './daten/minispiele.ts';
import { STELLGROESSEN, type Stellwerte } from './daten/schwierigkeit.ts';
import { gegnerFuehrungHoechstens, gegnerStaerke } from './stellwerte.ts';
import type { Leistungsbezug } from './minispiele/fuehrung.ts';
import { type Bezugszeiten, type Fahrwerte, type Strecke, fahrwerte } from './minispiele/rennlauf.ts';
import type { Bezugspunkte } from './minispiele/schiessstand.ts';
import { rundeErgebnis } from './wettbewerb-einheit.ts';
import {
  aufgabenSeed, alsLeistung, ergebnisBeiP, pAusErgebnis, pruefePunkte, pruefeRennzeit, rennbezug, rennstrecke, schiessaufgabe, schiessbezug,
} from './wettbewerb-leistung.ts';
import type { Zielschiessaufgabe } from './zielschiessen.ts';
import {
  altersfaktor, aussehenVon, auspraegung, festerZufall, glanzAuspraegung, phaenotypVon, symmetrieAuspraegung, zufallsname,
} from './grundlagen.ts';
import { technikWirkung, vorbereitungsFaktor } from './besondere-tage.ts';
import { TECHNIK } from './daten/zuwendung.ts';
import { idealPhaenotyp, standardtreue } from './standard.ts';
import { SPIEL_ART, SPIEL_ARTEN, type SpielArt, VERBREITETE_ARTEN } from './daten/arten.ts';
import {
  type Bindungsstufe, type Disziplin, type Drache, type EigenheitId, type Gegner, type Korridor, type Rennklasse, type Spielstand, Spielfehler,
  type Streckenprofil, type Zielbahn,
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
  /** Faktor aus gelernten Übungstechniken, die hier wirken (+2 % je Technik, ADR 0013). */
  readonly technik: number;
  /**
   * Handhabung im Minispiel aus gelernten Meistertechniken, die hier wirken (ADR 0022). Ihr `korridorO` läuft hier nur mit;
   * in der Schau wirkt er über den Einfluss der Technik (`korridorEinfluesse`).
   */
  readonly handhabung: Handhabung;
  /** Faktor aus der Schauvorbereitung für diesen Festtag (+2 % je Tag). */
  readonly vorbereitung: number;
}

/** Schauwert aus den Teilwerten (ohne Tagesform, Erfahrung und Alter): gewichtete Summe · Präsentationsbonus. */
export function schauwert(
  werte: { readonly standardtreue: number; readonly glanz: number; readonly symmetrie: number; readonly seltenheit: number; readonly gelassenheit: number },
  praesentation: number,
): number {
  const b = SCHAU.standardtreue * werte.standardtreue + SCHAU.glanz * werte.glanz + SCHAU.symmetrie * werte.symmetrie
    + SCHAU.seltenheit * werte.seltenheit + SCHAU.gelassenheit * werte.gelassenheit;
  return b * (1 + SCHAU.praesentationBonus * praesentation);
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
    tagesform, erfahrung: erfahrungsFaktor(d.erfahrung[v.disziplin]), technik: technik.faktor, handhabung: technik.handhabung,
    vorbereitung: vorbereitungsFaktor(d, v),
  };
  switch (v.disziplin) {
    case 'rennen': return rennBasiswert(d, v, woche, phaenotyp, faktoren);
    case 'schau': return schauBasiswert(d, v, woche, phaenotyp, faktoren);
    case 'zielschiessen': return zielBasiswert(d, v, woche, phaenotyp, faktoren);
    default: return v.disziplin satisfies never;
  }
}

type Faktoren = Pick<Basiswert, 'tagesform' | 'erfahrung' | 'technik' | 'handhabung' | 'vorbereitung'>;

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
    basiswert: runde(Math.max(1, b * f.tagesform * f.erfahrung * f.technik)), werte, alter: altersfaktor(d, woche, phaenotyp), ...f,
  };
}

function schauBasiswert(d: Drache, v: Veranstaltung, woche: number, phaenotyp: Phaenotyp, f: Faktoren): Basiswert {
  const werte = {
    standardtreue: standardtreue(aussehenVon(d, woche, phaenotyp), v.klasse ?? 'offen'),
    glanz: glanzAuspraegung(d, phaenotyp),
    symmetrie: symmetrieAuspraegung(d, phaenotyp),
    seltenheit: phaenotyp.potenzial.seltenheit,
    gelassenheit: phaenotyp.potenzial.gelassenheit,
    praesentation: Math.round(100 * d.praesentation),
  };
  // Die Schau altert (ADR 0011): Glanz und Kondition lassen nach wie die Rennleistung.
  const alter = altersfaktor(d, woche, phaenotyp);
  return {
    basiswert: runde(Math.max(1, schauwert(werte, d.praesentation) * f.tagesform * f.erfahrung * alter * f.technik * f.vorbereitung)),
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
    basiswert: runde(Math.max(1, b * f.tagesform * f.erfahrung * f.technik)), werte, alter: altersfaktor(d, woche, phaenotyp), ...f,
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
 * Korridor-Obergrenze (`o`), Übungstechniken und Schauvorbereitung heben den Basiswert (`basis`, `o` = 0).
 * Meistertechniken ändern die Handhabung im Minispiel (`handhabung`); die der Schau verschiebt dazu die Obergrenze.
 */
export interface KorridorEinfluss {
  readonly quelle: 'bindung' | 'eigenheit' | 'technik' | 'vorbereitung';
  /** Bei unbekannten Eigenheiten „unbekannte Eigenheit“. */
  readonly text: string;
  /** Verschiebung von o (0,02 = +2 Prozentpunkte). */
  readonly o: number;
  /** Anteil auf den Basiswert (0,02 = +2 %) – nur Techniken und Schauvorbereitung (schon im Basiswert enthalten). */
  readonly basis?: number;
  /** Beteiligte Eigenheit (auch wenn sie noch unbekannt ist – nicht anzeigen). */
  readonly eigenheit?: EigenheitId;
  /** Meistertechnik: was sie im Minispiel ändert, in Worten (z. B. „Ein Schnellstoß kostet weniger Kraft.“). */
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
    switch (w.art) {
      case 'basiswert':
        einfluesse.push({ quelle: 'technik', text: `Technik „${t.name}“`, o: 0, basis: TECHNIK.bonus });
        break;
      case 'handhabung':
        einfluesse.push({ quelle: 'technik', text: `Meistertechnik „${t.name}“`, o: w.handhabung.korridorO ?? 0, handhabung: w.text });
        break;
      default:
        w satisfies never;
    }
  }
  const vorbereitung = vorbereitungsFaktor(d, v) - 1;
  if (vorbereitung > 0) {
    einfluesse.push({ quelle: 'vorbereitung', text: `Schauvorbereitung, ${d.schauvorbereitung!.tage} ${d.schauvorbereitung!.tage === 1 ? 'Tag' : 'Tage'}`, o: 0, basis: Math.round(vorbereitung * 1000) / 1000 });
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
 * Art eines NPC: in einer Artklasse die Art der Klasse; sonst schickt das Gestüt oft seine Lieblingsart, in der offenen
 * Klasse sonst eine der verbreiteten Arten, im Rennen die Arten der Rennklasse nach Liga, im Zielschießen die Arten
 * des Zielschießens nach Liga. Im Bodenrennen laufen nur die Arten der Rennklasse (`RENNKLASSEN[k].lieblingsart`).
 */
function npcArt(v: Veranstaltung, rivale: RivaleDef, zufall: Zufall): SpielArt {
  switch (v.disziplin) {
    case 'schau':
      if (v.klasse && v.klasse !== 'offen') return v.klasse;
      return zufall.chance(RIVALE_SCHWERPUNKT) ? rivale.schwerpunkt : zufall.auswahl(VERBREITETE_ARTEN);
    case 'rennen': {
      const { rennklasse } = rennart(v);
      if (RENNKLASSEN[rennklasse].lieblingsart && zufall.chance(RIVALE_SCHWERPUNKT)) return rivale.schwerpunkt;
      return gewichtet(zufall, NPC_FELD[v.liga].rennArten[rennklasse]);
    }
    case 'zielschiessen':
      return zufall.chance(RIVALE_SCHWERPUNKT) ? rivale.schwerpunkt : gewichtet(zufall, NPC_FELD[v.liga].zielArten);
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
    default: return v.disziplin satisfies never;
  }
}

/** Arten, die in einer Veranstaltung antreten können (Artklasse: ihre Art; sonst alle mit Gewicht im NPC-Feld). */
function artenDerKlasse(v: Veranstaltung): readonly SpielArt[] {
  switch (v.disziplin) {
    case 'schau': return v.klasse && v.klasse !== 'offen' ? [v.klasse] : VERBREITETE_ARTEN;
    case 'rennen': {
      const { rennklasse } = rennart(v);
      return SPIEL_ARTEN.filter((a) => NPC_FELD[v.liga].rennArten[rennklasse][a] > 0);
    }
    case 'zielschiessen': return SPIEL_ARTEN.filter((a) => NPC_FELD[v.liga].zielArten[a] > 0);
    default: return v.disziplin satisfies never;
  }
}

/**
 * Wer das Feld stellt: die Rivalen-Gestüte, in Klassen nur seltener Arten (Artklassen Lindwurm und Himmelsdrache,
 * Bodenrennen) die Gastgestüte aus deren Heimat (`GAST_GESTUETE`, ADR 0017, 0029).
 */
function teilnehmendeGestuete(v: Veranstaltung): { readonly gestuete: readonly RivaleDef[]; readonly gast: boolean } {
  const arten = artenDerKlasse(v);
  const gast = arten.every((a) => SPIEL_ART[a].verbreitung.art === 'selten');
  return { gestuete: gast ? GAST_GESTUETE.filter((g) => arten.includes(g.schwerpunkt)) : RIVALEN, gast };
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
 * schicken je einen Drachen. NPCs haben wie eigene Drachen Erfahrung (bis +8 %) und gelegentlich eine Bindungsstufe.
 * - Schau: Die Stärke ist ein Anteil am Idealwert der Art (`NPC_FELD[liga].schau`); das Ergebnis liegt im Korridor.
 * - Rennen und Zielschießen (ADR 0021): Die Werte der Art mal dem Niveau ergeben den Drachen; sein Ergebnis folgt aus
 *   den Bezugsläufen auf der Aufgabe der Veranstaltung und der Führungsgüte des NPC (`ergebnisBeiP`).
 * `erwartet` ist das Ergebnis ohne die verborgene Tagesform; `ergebnis` enthält sie (± 3 %).
 * Niveau und Führungsdeckel folgen dem Grad des Spiels (`w` aus `stellwerte(stand)`); die Zufallszüge nicht.
 * Das Feld wird je Spiel, Veranstaltung und Grad zwischengespeichert (die Bezugsläufe sind Simulationen).
 */
export function gegnerfeld(seed: number, v: Veranstaltung, w: Stellwerte): Gegner[] {
  return FELDER(`${seed}|${v.id}|${STELLGROESSEN.map((x) => w[x]).join(',')}`, () => rechneGegnerfeld(seed, v, w));
}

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
  const { zuege, gast } = npcZuege(seed, v);
  return zuege.map((z) => ({ rivale: z.rivale, gast, art: z.art, name: z.name }));
}

const ZUEGE = new Map<string, { readonly zuege: readonly NpcZug[]; readonly gast: boolean }>();

/** Alle Zufallszüge des Gegnerfelds (fest je Spiel und Veranstaltung, zwischengespeichert). */
function npcZuege(seed: number, v: Veranstaltung): { readonly zuege: readonly NpcZug[]; readonly gast: boolean } {
  const schluessel = `${seed}|${v.id}`;
  const da = ZUEGE.get(schluessel);
  if (da) return da;
  const zufall = festerZufall(seed, `gegner:${v.id}`);
  const feld = NPC_FELD[v.liga];
  const [skillMin, skillMax] = feld.skill;
  const { gestuete, gast } = teilnehmendeGestuete(v);
  const zuege = gemischt(gestuete, zufall).slice(0, TEILNEHMER - 1).map((rivale): NpcZug => {
    const art = npcArt(v, rivale, zufall);
    const niveauZug = zufall.gauss();
    const erfahrungZug = zufall.zahl();
    const bindung = gewichtet(zufall, feld.bindung);
    const p = coachP(skillMin + (skillMax - skillMin) * zufall.zahl(), zufall);
    const tagesformZug = zufall.gauss();
    const name = zufallsname(zufall);
    const rauschen = zufall.gauss();
    return { rivale, art, niveauZug, erfahrungZug, bindung, p, tagesformZug, name, rauschen };
  });
  const neu = { zuege, gast };
  if (ZUEGE.size >= 2000) ZUEGE.delete(ZUEGE.keys().next().value!);
  ZUEGE.set(schluessel, neu);
  return neu;
}

function rechneGegnerfeld(seed: number, v: Veranstaltung, w: Stellwerte): Gegner[] {
  const feld = NPC_FELD[v.liga];
  const [erfahrungMin, erfahrungMax] = feld.erfahrung;
  const offen = v.klasse === 'offen';
  const staerke = gegnerStaerke(w, v.liga, v.disziplin);
  const grenzen = staerke.grenzen;
  const { zuege, gast } = npcZuege(seed, v);
  return zuege.map((z) => {
    const { rivale, art, bindung, p, name, rauschen } = z;
    const niveau = Math.min(grenzen[1], Math.max(grenzen[0], staerke.mittel + staerke.streuung * z.niveauZug))
      * (1 + rivale.staerke) * (offen ? 1 + NPC_OFFENE_KLASSE : 1);
    const erfahrung = Math.round(erfahrungMin + (erfahrungMax - erfahrungMin) * z.erfahrungZug);
    const b = runde(Math.max(5, npcGrundwert(art, v) * niveau * erfahrungsFaktor(erfahrung)));
    // Für den Korridor bzw. das Tempo zählt nur die Bindungsstufe; ihre Untergrenze steht für die Stufe.
    const bindungO = BINDUNGSSTUFEN.find((x) => x.stufe === bindung)!.korridorO;
    const tagesform = Math.max(-NPC_TAGESFORM.max, Math.min(NPC_TAGESFORM.max, NPC_TAGESFORM.streuung * z.tagesformZug));
    const npc = { art, niveau, erfahrung, b, bindungO, p, tagesform, rauschen, name };
    return {
      name, gestuet: rivale.name, gast, art, basiswert: b, erfahrung, bindungsstufe: bindung, p, ...npcErgebnis(seed, v, npc, w),
    };
  });
}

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

/** Ergebnis eines NPC je Disziplin: ohne (`erwartet`) und mit Tagesform (`ergebnis`). */
function npcErgebnis(seed: number, v: Veranstaltung, n: Npc, w: Stellwerte): { readonly erwartet: number; readonly ergebnis: number; readonly korridor: Korridor | null } {
  switch (v.disziplin) {
    case 'schau': {
      const k = korridorMitO(n.b, n.bindungO);
      return {
        korridor: k, erwartet: runde(imKorridor(k, n.p)),
        ergebnis: begrenzt(k, imKorridor(k, n.p) + n.tagesform * n.b + n.rauschen * ERGEBNIS_RAUSCHEN * n.b),
      };
    }
    case 'rennen': {
      const bezug = alsLeistung('rennen', rennbezug(seed, v, npcFahrwerte(v, n)));
      const p = Math.min(gegnerFuehrungHoechstens(w), n.p);
      const erwartet = ergebnisBeiP('rennen', bezug, p);
      // Tagesform: so viel schneller bzw. langsamer
      return { korridor: null, erwartet, ergebnis: rundeErgebnis('rennen', erwartet / (1 + n.tagesform)) };
    }
    case 'zielschiessen': {
      const aufgabe = schiessaufgabe(seed, v, npcZielwerte(n));
      const roh = schiessbezug(aufgabe, aufgabenSeed(seed, `schuetze:${v.id}:${n.name}`));
      const bezug = alsLeistung('zielschiessen', roh);
      const p = Math.min(gegnerFuehrungHoechstens(w), n.p);
      const erwartet = ergebnisBeiP('zielschiessen', bezug, p);
      // Tagesform: ein paar Punkte mehr oder weniger, nie über den besten Schützen dieses Drachen
      return { korridor: null, erwartet, ergebnis: rundeErgebnis('zielschiessen', Math.min(roh.ideal, erwartet * (1 + n.tagesform))) };
    }
    default: return v.disziplin satisfies never;
  }
}

/** Fahrwerte eines NPC: Werte der Art mal Niveau, Tempo aus seinem Basiswert und seiner Bindung. */
function npcFahrwerte(v: Veranstaltung, n: Npc): Fahrwerte {
  const a = NPC_ARTWERTE[n.art];
  const w = (x: number) => Math.min(100, x * n.niveau);
  const werte = { wendigkeit: w(a.wendigkeit), ausdauer: w(a.ausdauer), panzerung: w(a.panzerung), staerke: w(a.staerke) };
  return fahrwerte(werte, n.b * (1 + n.bindungO), rennart(v).rennklasse);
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
  | { readonly disziplin: 'schau' }
  | { readonly disziplin: 'rennen'; readonly strecke: Strecke; readonly fahrwerte: Fahrwerte; readonly bezug: Bezugszeiten }
  | {
    readonly disziplin: 'zielschiessen'; readonly aufgabe: Zielschiessaufgabe; readonly bezug: Bezugspunkte;
    /** Seed des Schießstands (Wackeln der Hand); das Minispiel muss ihn nehmen, damit der Bezug zu ihm passt. */
    readonly seed: number;
  };

/**
 * Bedingungen eines eigenen Drachen in einer Veranstaltung: Basiswert, Korridor (nur Schau) und die Aufgabe des
 * Minispiels mit dem Bezug. `einfluesse` sind Bindung und Eigenheiten dieses Starts (`korridorEinfluesse` ohne den
 * Start selbst). `schuetze` legt das Wackeln der Hand im Zielschießen fest (Veranstaltung und Drache, damit Startaussicht,
 * Minispiel und Auswertung denselben Bezug haben). Gleich für Minispiel, Auswertung und Startaussicht.
 */
export function startbedingungen(
  seed: number, d: Drache, v: Veranstaltung, woche: number, einfluesse: readonly KorridorEinfluss[], schuetze: string,
): { readonly basis: Basiswert; readonly korridor: Korridor | null; readonly aufgabe: Minispielaufgabe } {
  const ph = phaenotypVon(d);
  const basis = basiswert(d, v, woche, ph);
  const o = verschiebung(einfluesse);
  switch (v.disziplin) {
    case 'schau': return { basis, korridor: korridorMitO(basis.basiswert, o), aufgabe: { disziplin: 'schau' } };
    case 'rennen': {
      const fw = startFahrwerte(basis, v, o);
      return { basis, korridor: null, aufgabe: { disziplin: 'rennen', strecke: rennstrecke(seed, v), fahrwerte: fw, bezug: rennbezug(seed, v, fw) } };
    }
    case 'zielschiessen': {
      const aufgabe = schiessaufgabe(seed, v, startZielwerte(basis, d, woche, o, ph), basis.handhabung);
      const standSeed = aufgabenSeed(seed, `schuetze:${schuetze}`);
      return { basis, korridor: null, aufgabe: { disziplin: 'zielschiessen', aufgabe, bezug: schiessbezug(aufgabe, standSeed), seed: standSeed } };
    }
    default: return v.disziplin satisfies never;
  }
}

/** Fahrwerte eines eigenen Drachen im Rennen: Tempo aus Basiswert und Verschiebung o (Bindung, Eigenheiten), Handhabung. */
export function startFahrwerte(basis: Basiswert, v: Pick<Veranstaltung, 'id' | 'strecke' | 'rennklasse'>, o: number): Fahrwerte {
  return fahrwerte(basis.werte, basis.basiswert * (1 + o), rennart(v).rennklasse, basis.handhabung);
}

/** Zielwerte eines eigenen Drachen im Zielschießen: mit Tagesform, Erfahrung, Techniken und Verschiebung o, höchstens 100. */
export function startZielwerte(basis: Basiswert, d: Drache, woche: number, o: number, ph: Phaenotyp = phaenotypVon(d)): Zielwerte {
  const f = basis.tagesform * basis.erfahrung * basis.technik * (1 + o);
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
export function direktesErgebnis(a: Minispielaufgabe, ausfuehrung: unknown): { readonly ergebnis: number; readonly p: number } {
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
    default: return a satisfies never;
  }
}

/** Bezug einer Aufgabe als Leistung (größer = besser); `null` in der Schau. */
export function leistungsbezug(a: Minispielaufgabe): Leistungsbezug | null {
  switch (a.disziplin) {
    case 'schau': return null;
    case 'rennen': return alsLeistung('rennen', a.bezug);
    case 'zielschiessen': return alsLeistung('zielschiessen', a.bezug);
    default: return a satisfies never;
  }
}

export function runde(x: number): number {
  return Math.round(x * 10) / 10;
}
