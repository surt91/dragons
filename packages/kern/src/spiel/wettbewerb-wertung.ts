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
  DISZIPLIN, type DisziplinDef, ERGEBNIS_RAUSCHEN, GAST_GESTUETE, KORRIDOR, NPC_ARTWERTE, NPC_FELD, NPC_NIVEAU_GRENZEN, NPC_OFFENE_KLASSE,
  NPC_SCHAU_HALTUNG, NPC_TAGESFORM, RENNEN, RENNKLASSEN, RIVALEN, RIVALE_SCHWERPUNKT, type RivaleDef, type Rennwerte, type Renngewichte,
  ZIELBAHNEN, type Zielgewichte, type Zielwerte,
  SCHAU, TAGESFORM_JE_ERSCHOEPFUNG, TEILNEHMER,
} from './daten/wettbewerb.ts';
import { bindungsstufe, bindungsstufeDef, erfahrungsFaktor, saisonSchluessel, stimmungDef } from './drachenleben.ts';
import { type Veranstaltung } from './festtage.ts';
import {
  altersfaktor, aussehenVon, auspraegung, festerZufall, glanzAuspraegung, phaenotypVon, symmetrieAuspraegung, zufallsname,
} from './grundlagen.ts';
import { technikWirkung, vorbereitungsFaktor } from './besondere-tage.ts';
import { TECHNIK } from './daten/zuwendung.ts';
import { idealPhaenotyp, standardtreue } from './standard.ts';
import { SPIEL_ART, SPIEL_ARTEN, type SpielArt, VERBREITETE_ARTEN } from './daten/arten.ts';
import {
  type Disziplin, type Drache, type EigenheitId, type Gegner, type Korridor, type Rennklasse, type Spielstand, Spielfehler,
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
  /** Faktor aus gelernten Techniken, die hier wirken (+2 % je Technik, ADR 0013). */
  readonly technik: number;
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
  const faktoren = { tagesform, erfahrung: erfahrungsFaktor(d.erfahrung[v.disziplin]), technik: technikWirkung(d, v).faktor, vorbereitung: vorbereitungsFaktor(d, v) };
  switch (v.disziplin) {
    case 'rennen': return rennBasiswert(d, v, woche, phaenotyp, faktoren);
    case 'schau': return schauBasiswert(d, v, woche, phaenotyp, faktoren);
    case 'zielschiessen': return zielBasiswert(d, v, woche, phaenotyp, faktoren);
    default: return v.disziplin satisfies never;
  }
}

type Faktoren = Pick<Basiswert, 'tagesform' | 'erfahrung' | 'technik' | 'vorbereitung'>;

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

/** Zielbahn eines Zielschießens (wirft bei anderen Disziplinen). */
export function zielbahnVon(v: Pick<Veranstaltung, 'id' | 'zielbahn'>): Zielbahn {
  if (!v.zielbahn) throw new Spielfehler('keinZielschiessen', `${v.id} ist kein Zielschießen.`);
  return v.zielbahn;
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

/** Strecke und Rennklasse eines Rennens (wirft bei einer Schau). */
export function rennart(v: Pick<Veranstaltung, 'id' | 'strecke' | 'rennklasse'>): { readonly strecke: Streckenprofil; readonly rennklasse: Rennklasse } {
  if (!v.strecke || !v.rennklasse) throw new Spielfehler('keinRennen', `${v.id} ist kein Rennen.`);
  return { strecke: v.strecke, rennklasse: v.rennklasse };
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
 * Leistungskorridor. Die Bindungsstufe verschiebt die Obergrenze (Scheu −2, Verbunden +2, Seelenband +4
 * Prozentpunkte), `zusatzO` kommt aus Eigenheiten. Die Untergrenze bleibt immer B · (1 − u).
 */
export function korridor(disziplin: Disziplin, b: number, bindung: number, zusatzO = 0): Korridor {
  const { u, o } = KORRIDOR[disziplin];
  return { min: runde(b * (1 - u)), max: runde(b * (1 + Math.max(0, o + bindungsstufeDef(bindung).korridorO + zusatzO))) };
}

/**
 * Ein Einfluss auf den Start (für die Anzeige vor dem Start): Bindung und Eigenheiten verschieben die
 * Korridor-Obergrenze (`o`), Techniken und Schauvorbereitung heben den Basiswert (`basis`, `o` = 0).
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
  for (const t of technikWirkung(d, v).techniken) einfluesse.push({ quelle: 'technik', text: `Technik „${t.name}“`, o: 0, basis: TECHNIK.bonus });
  const vorbereitung = vorbereitungsFaktor(d, v) - 1;
  if (vorbereitung > 0) {
    einfluesse.push({ quelle: 'vorbereitung', text: `Schauvorbereitung, ${d.schauvorbereitung!.tage} ${d.schauvorbereitung!.tage === 1 ? 'Tag' : 'Tage'}`, o: 0, basis: Math.round(vorbereitung * 1000) / 1000 });
  }
  return einfluesse;
}

/** Korridor eines eigenen Drachen für eine Veranstaltung (Bindung und Eigenheiten eingerechnet). */
export function korridorFuer(stand: Spielstand, d: Drache, v: Veranstaltung, b: number): Korridor {
  const zusatz = korridorEinfluesse(stand, d, v).filter((e) => e.quelle === 'eigenheit').reduce((s, e) => s + e.o, 0);
  return korridor(v.disziplin, b, d.bindung, zusatz);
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
  return begrenzt(k, imKorridor(k, p) + zufall.gauss() * ERGEBNIS_RAUSCHEN * b);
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
 * Wer das Feld stellt: die Rivalen-Gestüte, in Klassen nur seltener Arten (Artklasse Lindwurm, Bodenrennen) die
 * Gastgestüte aus deren Heimat (`GAST_GESTUETE`, ADR 0017).
 */
function teilnehmendeGestuete(v: Veranstaltung): { readonly gestuete: readonly RivaleDef[]; readonly gast: boolean } {
  const gast = artenDerKlasse(v).every((a) => SPIEL_ART[a].verbreitung.art === 'selten');
  return { gestuete: gast ? GAST_GESTUETE : RIVALEN, gast };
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
 * schicken je einen Drachen. Die Schau-Stärke ist ein Anteil am Idealwert der Art (`NPC_FELD[liga].schau`), die
 * Renn-Stärke ein Faktor auf die Rennwerte der Art. Wie eigene Drachen haben NPCs Erfahrung (bis +8 %) und
 * gelegentlich eine Bindungsstufe, die die Korridor-Obergrenze verschiebt. `erwartet` ist ihr Ergebnis ohne
 * Tagesform; `ergebnis` enthält die verborgene Tagesform (± 3 %) und bleibt im Korridor.
 */
export function gegnerfeld(seed: number, v: Veranstaltung): Gegner[] {
  const zufall = festerZufall(seed, `gegner:${v.id}`);
  const feld = NPC_FELD[v.liga];
  const [skillMin, skillMax] = feld.skill;
  const [erfahrungMin, erfahrungMax] = feld.erfahrung;
  const offen = v.klasse === 'offen';
  const staerke = feld[v.disziplin];
  const grenzen = NPC_NIVEAU_GRENZEN[v.disziplin];
  const { gestuete, gast } = teilnehmendeGestuete(v);
  return gemischt(gestuete, zufall).slice(0, TEILNEHMER - 1).map((rivale) => {
    const art = npcArt(v, rivale, zufall);
    const niveau = Math.min(grenzen[1]!, Math.max(grenzen[0]!, staerke.mittel + staerke.streuung * zufall.gauss()))
      * (1 + rivale.staerke) * (offen ? 1 + NPC_OFFENE_KLASSE : 1);
    const erfahrung = Math.round(erfahrungMin + (erfahrungMax - erfahrungMin) * zufall.zahl());
    const b = runde(Math.max(5, npcGrundwert(art, v) * niveau * erfahrungsFaktor(erfahrung)));
    // Für den Korridor zählt nur die Bindungsstufe; ihre Untergrenze steht für die Stufe.
    const bindung = gewichtet(zufall, feld.bindung);
    const k = korridor(v.disziplin, b, BINDUNGSSTUFEN.find((x) => x.stufe === bindung)!.ab);
    const p = coachP(skillMin + (skillMax - skillMin) * zufall.zahl(), zufall);
    const tagesform = Math.max(-NPC_TAGESFORM.max, Math.min(NPC_TAGESFORM.max, NPC_TAGESFORM.streuung * zufall.gauss()));
    const name = zufallsname(zufall);
    const erwartet = runde(imKorridor(k, p));
    return {
      name, gestuet: rivale.name, gast, art, basiswert: b, erfahrung, bindungsstufe: bindung, korridor: k, erwartet,
      ergebnis: begrenzt(k, imKorridor(k, p) + tagesform * b + zufall.gauss() * ERGEBNIS_RAUSCHEN * b),
    };
  });
}

export function runde(x: number): number {
  return Math.round(x * 10) / 10;
}
