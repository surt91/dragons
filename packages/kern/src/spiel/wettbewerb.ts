/**
 * Wettbewerbe Schau und Rennen mit Leistungskorridor (wettbewerbe.md, ADR 0002), drei Ligen (ADR 0011),
 * Festtage (ADR 0013) und ein selbst geführter Start je Festtag (ADR 0014).
 *
 * Ablauf für die App:
 *   1. `anschlagbrett(stand)` bzw. `festtagInWoche(stand.woche)` – was steht an, wer ist schon genannt?
 *      `startaussicht(stand, veranstaltungId, drachenId)` – Einschätzung und Gegner vor der Nennung
 *   2. `bereiteStartVor(stand, veranstaltungId, drachenId, { fuehrung })` – Nennung, Startgebühr, alles fürs Minispiel.
 *      Je Festtag führt der Züchter höchstens einen Start selbst, alle übrigen das Personal.
 *   3. `werteStartAus(stand, startId, p)` – p aus dem Minispiel (0–1, nur der selbst geführte Start) oder `'coach'`
 * Nicht ausgewertete Starts löst am Wochenende das Personal auf (der beste Coach, mindestens der Stallbursche).
 *
 * Basiswert B = Attribute · Tagesform (Erschöpfung, Stimmung) · (1 + 0,08 · Erfahrung/100) · Altersfaktor.
 * Korridor [B · (1 − u), B · (1 + o)]: Bindungsstufe und Eigenheiten verschieben nur die Obergrenze o
 * (Scheu −2, Verbunden +2, Seelenband +4 Prozentpunkte).
 *
 * Garantie (ADR 0002): Jedes Ergebnis liegt im Korridor seines Drachen – auch das kleine Rauschen und die verborgene
 * Tagesform der Gegner (± 3 %) verschieben nur die Lage innerhalb des Korridors. Liegt die Untergrenze eines Drachen
 * über der Obergrenze eines anderen, ist die Reihenfolge deshalb unabhängig von p, Rauschen und Tagesform.
 */
import type { Aussehen } from '../aussehen.ts';
import { ARTEN } from '../daten/arten.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import type { Phaenotyp } from '../genetik/phaenotyp.ts';
import type { Zufall } from '../zufall.ts';
import { BINDUNG, BINDUNGSSTUFEN, EIGENHEIT_WIRKUNG, EIGENHEITEN, ERFAHRUNG, ZUWENDUNG } from './daten/drachenleben.ts';
import { COACH, RUF } from './daten/wirtschaft.ts';
import {
  ASSISTENZ_P, AUSSICHT_STUFEN, ERGEBNIS_ARCHIV, ERGEBNIS_RAUSCHEN, KORRIDOR, LIGA_REIHENFOLGE, LIGEN, NENNUNGSLIMIT, NPC_ARTWERTE, NPC_FELD,
  GAST_GESTUETE, NPC_OFFENE_KLASSE, NPC_SCHAU_HALTUNG, NPC_TAGESFORM, RENNEN, RIVALEN, RIVALE_SCHWERPUNKT, type RivaleDef, type Rennwerte,
  NPC_NIVEAU_GRENZEN, RENNKLASSEN, type Renngewichte, SCHAU, SELBST_GEFUEHRT_JE_FESTTAG, TAGESFORM_JE_ERSCHOEPFUNG, TEILNEHMER,
} from './daten/wettbewerb.ts';
import {
  bindungsZuwachs, bindungsstufe, bindungsstufeDef, deckeZufaelligAuf, erfahrungsFaktor, erfahrungsZuwachs, mitBindung,
  mitLebensbuch, saisonSchluessel, stimmungDef,
} from './drachenleben.ts';
import { type Festtag, type Veranstaltung, artklasse, festtag, festtagInWoche, ligaImDativ, mitFesttag, veranstaltung } from './festtage.ts';
import {
  JAHRESZEIT_NAMEN, altersfaktor, aussehenVon, auspraegung, eigenerDrache, festerZufall, glanzAuspraegung, hauptart, kalender,
  lebensphase, rennklasseVon, mitDrache, neueId, phaenotypVon, symmetrieAuspraegung, zufallsname, zufallsstrom,
} from './grundlagen.ts';
import { ABSENDER, schreibeBrief } from './post.ts';
import { technikWirkung, vorbereitungsFaktor } from './besondere-tage.ts';
import { schreibeBindungsmomente } from './bindungsmomente.ts';
import { TECHNIK } from './daten/zuwendung.ts';
import { idealPhaenotyp, standardtreue } from './standard.ts';
import { SPIEL_ART, SPIEL_ARTEN, type SpielArt, VERBREITETE_ARTEN } from './daten/arten.ts';
import {
  type Begegnung, type Bindungsstufe, type Brief, type Disziplin, type Drache, type EigenheitId, type Fuehrung, type Gegner, type Korridor,
  type Liga, type Personal, type Platzierung, type Rennklasse, type Spielstand, Spielfehler, type Start, type StartErgebnis, type Stimmung,
  type Streckenprofil,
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
  /** Altersfaktor (1 bis zum 14. Lebensjahr, dann sinkend) – wirkt in Schau und Rennen. */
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
  if (v.disziplin === 'schau') eigen('angeber', EIGENHEIT_WIRKUNG.angeberO);
  if (v.disziplin === 'rennen') eigen('draufgaenger', EIGENHEIT_WIRKUNG.draufgaengerO);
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
function imKorridor(k: Korridor, p: number): number {
  return k.min + Math.min(1, Math.max(0, p)) * (k.max - k.min);
}

/** Begrenzt einen Wert auf den Korridor – so bleibt die Garantie aus ADR 0002 exakt erhalten. */
function begrenzt(k: Korridor, x: number): number {
  return runde(Math.min(k.max, Math.max(k.min, x)));
}

function ergebnisImKorridor(k: Korridor, p: number, b: number, zufall: Zufall): number {
  return begrenzt(k, imKorridor(k, p) + zufall.gauss() * ERGEBNIS_RAUSCHEN * b);
}

// ---------------------------------------------------------------- Personal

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

/** Bester verfügbarer Coach für eine Disziplin (der Stallbursche kann alle). */
export function besterCoach(stand: Spielstand, disziplin: Disziplin): Personal | null {
  const coaches = stand.personal.filter((p) => p.rolle === 'coach' && (p.disziplin === disziplin || p.disziplin === 'alle'));
  return [...coaches].sort((a, b) => b.stufe - a.stufe)[0] ?? null;
}

/** Wer vom Personal einen Start führen würde (Name, Skill, Erwartungs-p). */
export interface PersonalFuehrung {
  readonly name: string;
  readonly skill: number;
  readonly erwartungP: number;
}

function personalFuer(stand: Spielstand, disziplin: Disziplin): PersonalFuehrung | null {
  const c = besterCoach(stand, disziplin);
  return c ? { name: c.name, skill: c.stufe, erwartungP: erwartungP(c.stufe) } : null;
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
 * Klasse sonst eine der verbreiteten Arten, im Rennen die Arten der Rennklasse nach Liga. Im Bodenrennen laufen nur die
 * Arten der Rennklasse (`RENNKLASSEN[k].lieblingsart`).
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
    default: return v.disziplin satisfies never;
  }
}

/** Grundwert eines NPC ohne Erfahrung: Schau aus dem Idealwert der Art, Rennen aus den Rennwerten der Art. */
function npcGrundwert(art: SpielArt, v: Veranstaltung): number {
  switch (v.disziplin) {
    case 'schau': return schauIdealwert(art);
    case 'rennen': {
      const { strecke, rennklasse } = rennart(v);
      return rennwert(NPC_ARTWERTE[art].rennen, strecke, rennklasse);
    }
    default: return v.disziplin satisfies never;
  }
}

/** Arten, die in einer Veranstaltung antreten können (Artklasse: ihre Art; sonst alle mit Gewicht im NPC-Feld). */
function artenDerKlasse(v: Veranstaltung): readonly SpielArt[] {
  if (v.klasse && v.klasse !== 'offen') return [v.klasse];
  if (v.rennklasse) return SPIEL_ARTEN.filter((a) => NPC_FELD[v.liga].rennArten[v.rennklasse!][a] > 0);
  return VERBREITETE_ARTEN;
}

/**
 * Wer das Feld stellt: die Rivalen-Gestüte, in Klassen nur seltener Arten (Artklasse Lindwurm, Bodenrennen) die
 * Gastgestüte aus deren Heimat (`GAST_GESTUETE`, ADR 0017).
 */
function teilnehmendeGestuete(v: Veranstaltung): readonly RivaleDef[] {
  return artenDerKlasse(v).every((a) => SPIEL_ART[a].verbreitung.art === 'selten') ? GAST_GESTUETE : RIVALEN;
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
  return gemischt(teilnehmendeGestuete(v), zufall).slice(0, TEILNEHMER - 1).map((rivale) => {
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
      name, gestuet: rivale.name, art, basiswert: b, erfahrung, bindungsstufe: bindung, korridor: k, erwartet,
      ergebnis: begrenzt(k, imKorridor(k, p) + tagesform * b + zufall.gauss() * ERGEBNIS_RAUSCHEN * b),
    };
  });
}

/** Gegner, wie man sie vor dem Start sieht: Name, Gestüt, Art und die letzte bekannte Begegnung. */
export interface GegnerAnzeige {
  readonly name: string;
  readonly gestuet: string;
  readonly art: ArtId;
  /** Letzte Begegnung mit diesem Gestüt in Liga und Disziplin (oder `null`). */
  readonly bekannt: Begegnung | null;
  /** z. B. „Frühling, Jahr 1: Rotwind auf Platz 2 von 9 mit 71,4, wir auf Platz 3“; `null` ohne Begegnung. */
  readonly bekanntText: string | null;
}

export function begegnungsSchluessel(gestuet: string, liga: Liga, disziplin: Disziplin): string {
  return `${liga}|${disziplin}|${gestuet}`;
}

/** Letzte bekannte Begegnung mit einem Rivalen-Gestüt in einer Liga und Disziplin. */
export function letzteBegegnung(stand: Spielstand, gestuet: string, liga: Liga, disziplin: Disziplin): Begegnung | null {
  return stand.wettbewerb.begegnungen[begegnungsSchluessel(gestuet, liga, disziplin)] ?? null;
}

function zahlText(x: number): string {
  return x.toFixed(1).replace('.', ',');
}

/** Kurztext einer Begegnung für das Anschlagbrett. */
export function begegnungsText(b: Begegnung): string {
  const k = kalender(b.woche);
  return `${JAHRESZEIT_NAMEN[k.jahreszeit]}, Jahr ${k.jahr}: ${b.drache} auf Platz ${b.platz} von ${b.teilnehmer} mit ${zahlText(b.ergebnis)}, wir auf Platz ${b.unserPlatz}`;
}

function gegnerAnzeigen(stand: Spielstand, v: Veranstaltung, gegner: readonly Gegner[]): GegnerAnzeige[] {
  return gegner.map((g) => {
    const bekannt = letzteBegegnung(stand, g.gestuet, v.liga, v.disziplin);
    return { name: g.name, gestuet: g.gestuet, art: g.art, bekannt, bekanntText: bekannt ? begegnungsText(bekannt) : null };
  });
}

// ---------------------------------------------------------------- Nennungen je Festtag

export interface Nennung {
  readonly startId: string;
  readonly drachenId: string;
  readonly veranstaltungId: string;
  readonly fuehrung: Fuehrung;
  readonly gewertet: boolean;
}

export interface Nennungen {
  readonly festtag: string;
  readonly starts: readonly Nennung[];
  /** Noch freie Nennungen an diesem Festtag. */
  readonly frei: number;
  /** Drache, den der Züchter an diesem Festtag selbst führt (oder `null`). */
  readonly selbstGefuehrt: string | null;
}

/** Eigene Starts eines Festtags (offen und gewertet). */
export function nennungen(stand: Spielstand, festtagId: string): Nennungen {
  const starts: Nennung[] = [
    ...stand.wettbewerb.ergebnisse.filter((e) => e.festtag === festtagId)
      .map((e) => ({ startId: e.startId, drachenId: e.drachenId, veranstaltungId: e.veranstaltungId, fuehrung: e.fuehrung, gewertet: true })),
    ...stand.wettbewerb.offeneStarts.filter((s) => s.festtag === festtagId)
      .map((s) => ({ startId: s.id, drachenId: s.drachenId, veranstaltungId: s.veranstaltungId, fuehrung: s.fuehrung, gewertet: false })),
  ];
  return {
    festtag: festtagId, starts, frei: Math.max(0, NENNUNGSLIMIT - starts.length),
    selbstGefuehrt: starts.find((s) => s.fuehrung === 'selbst')?.drachenId ?? null,
  };
}

/**
 * Kann an diesem Festtag (in seiner Woche) noch ein eigener Drache genannt werden? `false`, wenn alle Nennungen
 * vergeben sind oder kein weiterer Drache starten darf (Alter, Art, Ruf, schon genannt, Ruhestand).
 */
export function festtagNennbar(stand: Spielstand, festtagId: string): boolean {
  let f: Festtag;
  try {
    f = festtag(festtagId);
  } catch {
    return false;
  }
  if (f.woche !== stand.woche || nennungen(stand, festtagId).frei <= 0) return false;
  return Object.values(stand.drachen).some((d) => d.status === 'stall' && f.veranstaltungen.some((v) => pruefeStart(stand, v.id, d.id) === null));
}

/** Selbst geführter Start dieses Festtags, der noch auf das Minispiel wartet (Start-ID), sonst `null`. */
export function offenerSelbstStart(stand: Spielstand, festtagId: string): string | null {
  return stand.wettbewerb.offeneStarts.find((x) => x.festtag === festtagId && x.fuehrung === 'selbst')?.id ?? null;
}

/**
 * Ist am Festtag alles entschieden? Ja, wenn kein weiterer eigener Drache mehr nennbar ist (oder alle Nennungen
 * vergeben sind) und kein selbst geführter Start mehr auf das Minispiel wartet. Starts, die das Personal führt, trägt
 * das Spiel am Wochenende selbst aus.
 */
export function festtagErledigt(stand: Spielstand, festtagId: string): boolean {
  return !festtagNennbar(stand, festtagId) && offenerSelbstStart(stand, festtagId) === null;
}

/** Kann der Züchter an diesem Festtag (noch) einen Start selbst führen? Grund oder `null`. `ausser`: Start-ID, die nicht zählt. */
export function pruefeSelbstFuehren(stand: Spielstand, festtagId: string, ausser?: string): string | null {
  const selbst = nennungen(stand, festtagId).starts.filter((s) => s.fuehrung === 'selbst' && s.startId !== ausser);
  if (selbst.length < SELBST_GEFUEHRT_JE_FESTTAG) return null;
  const name = stand.drachen[selbst[0]!.drachenId]?.rufname ?? selbst[0]!.drachenId;
  return `Du führst heute schon ${name} selbst.`;
}

// ---------------------------------------------------------------- Starts

export interface Startvorbereitung {
  readonly start: Start;
  readonly veranstaltung: Veranstaltung;
  readonly drache: {
    readonly id: string; readonly name: string; readonly aussehen: Aussehen; readonly bindung: number;
    readonly bindungsstufe: Bindungsstufe; readonly stimmung: Stimmung; readonly erfahrung: number;
  };
  /** Für das Minispiel relevante Werte (z. B. Geschwindigkeit, Wendigkeit, Gelassenheit). */
  readonly werte: Readonly<Record<string, number>>;
  readonly basiswert: number;
  readonly korridor: Korridor;
  /** Was die Korridor-Obergrenze verschiebt (Bindung, Eigenheiten). */
  readonly einfluesse: readonly KorridorEinfluss[];
  /** Die Gegner, wie man sie sieht (keine Zahlen außer aus früheren Begegnungen). */
  readonly gegner: readonly GegnerAnzeige[];
  /** Wer den Start führt: der Züchter selbst (Minispiel) oder das Personal. */
  readonly fuehrung: Fuehrung;
  /** Wer vom Personal führt bzw. führen würde (bester Coach der Disziplin, sonst der Stallbursche). */
  readonly personal: PersonalFuehrung | null;
  /** Nur beim selbst geführten Start: Statt des Minispiels gilt p = 0,5. */
  readonly assistenzmodus: boolean;
  /** Ob Basiswert und Korridor angezeigt werden dürfen (Messstand oder Talentspäher-Experte, ADR 0001). */
  readonly gemessen: boolean;
}

/**
 * Ob der Spieler die eigenen Zahlen (Basiswert, Korridor, Plätze je Spielstärke) sieht: mit Messstand oder einem
 * Talentspäher der Stufe 3 (ADR 0001, 0014).
 */
export function startzahlenSichtbar(stand: Spielstand): boolean {
  return stand.geraete.includes('messstand')
    || stand.personal.some((p) => p.rolle === 'wissenschaftler' && p.fach === 'talentspaeher' && p.stufe >= 3);
}

/** Prüft, ob ein Drache bei einer Veranstaltung starten darf; liefert den Grund oder `null`. */
export function pruefeStart(stand: Spielstand, veranstaltungId: string, drachenId: string): string | null {
  let v: Veranstaltung;
  try {
    v = veranstaltung(veranstaltungId);
  } catch (e) {
    return (e as Error).message;
  }
  const d = stand.drachen[drachenId];
  if (!d || (d.status !== 'stall' && d.status !== 'ruhestand')) return 'Der Drache gehört nicht zum Gestüt.';
  if (d.status === 'ruhestand') return `${d.rufname} genießt den Ruhestand.`;
  if (v.woche !== stand.woche) return 'Dieser Wettbewerb ist nicht in dieser Woche.';
  const phase = lebensphase(d, stand.woche);
  if (phase !== 'halbstarker' && phase !== 'adult' && phase !== 'alt') return `${d.rufname} ist noch zu jung zum Starten.`;
  if (stand.gestuet.ruf < v.rufMindestens) return zugangsGrund(v);
  const klasse = klassenGrund(d, v);
  if (klasse) return klasse;
  const n = nennungen(stand, v.festtag);
  if (n.starts.some((s) => s.drachenId === drachenId)) return `${d.rufname} ist heute schon genannt.`;
  if (n.frei <= 0) return `Alle ${NENNUNGSLIMIT} Nennungen sind vergeben.`;
  if (stand.gestuet.geld < v.startgebuehr && !LIGEN[v.liga].nenngeldStunden) return 'Nicht genug Geld für die Startgebühr.';
  return null;
}

/**
 * Passt der Drache in die Klasse der Veranstaltung? Artklasse der Schau: seine Art; Rennklasse (ADR 0017): ob er
 * fliegt, aus seinem Aussehen. Liefert den Grund oder `null` (offene Klasse: immer `null`).
 */
export function klassenGrund(d: Drache, v: Veranstaltung, ph: Phaenotyp = phaenotypVon(d)): string | null {
  if (v.klasse && v.klasse !== 'offen') {
    const art = hauptart(d.artanteile);
    if (!art) return 'Heute gibt es keine offene Klasse für Mischlinge.';
    if (art !== v.klasse) {
      const eigene = artklasse(festtag(v.festtag), v.liga, art);
      return eigene
        ? `${d.rufname} startet in der Artklasse ${ARTEN[art].name}.`
        : `Diese Klasse ist nur für die Art ${ARTEN[v.klasse].name}.`;
    }
  }
  if (v.rennklasse) {
    const eigene = rennklasseVon(ph);
    if (eigene !== v.rennklasse) return `${d.rufname} startet im ${RENNKLASSEN[eigene].name}.`;
  }
  return null;
}

/** Startgebühr, die angeschrieben wird (Dorfliga, wenn das Geld fehlt), sonst 0. */
export function gestundeteGebuehr(stand: Spielstand, v: Veranstaltung): number {
  return stand.gestuet.geld < v.startgebuehr && LIGEN[v.liga].nenngeldStunden ? v.startgebuehr : 0;
}

function vorbereitungsDrache(d: Drache, woche: number, disziplin: Disziplin, ph: Phaenotyp): Startvorbereitung['drache'] {
  return {
    id: d.id, name: d.name, aussehen: aussehenVon(d, woche, ph), bindung: d.bindung,
    bindungsstufe: bindungsstufe(d.bindung), stimmung: d.stimmung, erfahrung: d.erfahrung[disziplin],
  };
}

export interface NennungsOptionen {
  /**
   * Wer führt: `'selbst'` (höchstens ein Start je Festtag) oder `'personal'`. Standard: selbst, solange an diesem
   * Festtag noch kein Start selbst geführt wird, sonst das Personal.
   */
  readonly fuehrung?: Fuehrung;
}

/** Nennung: prüft, zahlt die Startgebühr und liefert alles, was Minispiel oder Personal brauchen. */
export function bereiteStartVor(
  stand: Spielstand, veranstaltungId: string, drachenId: string, optionen: NennungsOptionen = {},
): { stand: Spielstand; vorbereitung: Startvorbereitung } {
  const grund = pruefeStart(stand, veranstaltungId, drachenId);
  if (grund) throw new Spielfehler('startNichtMoeglich', grund);
  const v = veranstaltung(veranstaltungId);
  const selbstGrund = pruefeSelbstFuehren(stand, v.festtag);
  const fuehrung: Fuehrung = optionen.fuehrung ?? (selbstGrund ? 'personal' : 'selbst');
  if (fuehrung === 'selbst' && selbstGrund) throw new Spielfehler('selbstGefuehrtVergeben', selbstGrund);
  const d = eigenerDrache(stand, drachenId);
  const ph = phaenotypVon(d);
  const b = basiswert(d, v, stand.woche, ph);
  const einfluesse = korridorEinfluesse(stand, d, v);
  const k = korridorFuer(stand, d, v, b.basiswert);
  const neu = neueId(stand, 'S');
  const gestundet = gestundeteGebuehr(stand, v);
  const start: Start = {
    id: neu.id, veranstaltungId: v.id, drachenId, woche: stand.woche, basiswert: b.basiswert, korridor: k, fuehrung, festtag: v.festtag,
    ...(gestundet > 0 ? { gestundet } : {}),
  };
  const naechster: Spielstand = {
    ...neu.stand,
    gestuet: { ...neu.stand.gestuet, geld: neu.stand.gestuet.geld - v.startgebuehr + gestundet },
    wettbewerb: { ...neu.stand.wettbewerb, offeneStarts: [...neu.stand.wettbewerb.offeneStarts, start] },
  };
  return {
    stand: naechster,
    vorbereitung: {
      start, veranstaltung: v, drache: vorbereitungsDrache(d, stand.woche, v.disziplin, ph), werte: b.werte,
      basiswert: b.basiswert, korridor: k, einfluesse, gegner: gegnerAnzeigen(stand, v, gegnerfeld(stand.zufall.seed, v)),
      fuehrung, personal: personalFuer(stand, v.disziplin),
      assistenzmodus: fuehrung === 'selbst' && stand.einstellungen.assistenzmodus, gemessen: startzahlenSichtbar(stand),
    },
  };
}

/** Prüft, ob ein offener Start auf `fuehrung` umgestellt werden kann; Grund oder `null`. */
export function pruefeFuehrung(stand: Spielstand, startId: string, fuehrung: Fuehrung): string | null {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) return 'Dieser Start ist nicht mehr offen.';
  if (fuehrung === 'selbst') return pruefeSelbstFuehren(stand, start.festtag, startId);
  return null;
}

/** Stellt um, wer einen offenen Start führt (z. B. einen anderen Drachen selbst führen). */
export function setzeFuehrung(stand: Spielstand, startId: string, fuehrung: Fuehrung): Spielstand {
  const grund = pruefeFuehrung(stand, startId, fuehrung);
  if (grund) throw new Spielfehler('fuehrungNichtMoeglich', grund);
  return {
    ...stand,
    wettbewerb: { ...stand.wettbewerb, offeneStarts: stand.wettbewerb.offeneStarts.map((s) => (s.id === startId ? { ...s, fuehrung } : s)) },
  };
}

/**
 * Vorbereitung eines offenen Starts erneut abrufen – z. B. wenn die App neu geladen wurde und das
 * Minispiel erst später gespielt wird. Basiswert und Korridor stammen aus der Nennung.
 * (Abfrage für die App; ändert den Spielstand nicht.)
 */
export function startvorbereitung(stand: Spielstand, startId: string): Startvorbereitung {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) throw new Spielfehler('unbekannterStart', `Start ${startId} ist nicht offen.`);
  const v = veranstaltung(start.veranstaltungId);
  const d = eigenerDrache(stand, start.drachenId);
  const ph = phaenotypVon(d);
  const andere: Spielstand = {
    ...stand,
    wettbewerb: { ...stand.wettbewerb, offeneStarts: stand.wettbewerb.offeneStarts.filter((x) => x.id !== startId) },
  };
  return {
    start, veranstaltung: v, drache: vorbereitungsDrache(d, start.woche, v.disziplin, ph), werte: basiswert(d, v, start.woche, ph).werte,
    basiswert: start.basiswert, korridor: start.korridor, einfluesse: korridorEinfluesse(andere, d, v),
    gegner: gegnerAnzeigen(stand, v, gegnerfeld(stand.zufall.seed, v)), fuehrung: start.fuehrung, personal: personalFuer(stand, v.disziplin),
    assistenzmodus: start.fuehrung === 'selbst' && stand.einstellungen.assistenzmodus, gemessen: startzahlenSichtbar(stand),
  };
}

// ---------------------------------------------------------------- Startaussicht

/** Platz und Preisgeld bei einer bestimmten Spielerleistung. */
export interface Aussichtsstufe {
  readonly p: number;
  /** „schwach“, „durchschnittlich“, „geübt“ bzw. der Name aus dem Personal. */
  readonly name: string;
  readonly platz: number;
  readonly preisgeld: number;
}

/**
 * Einschätzung vor der Nennung: `favorit` (Platz 1 schon bei durchschnittlichem Spiel), `podium` (Platz 1–3 bei
 * durchschnittlichem Spiel), `aussenseiter` (aufs Podest nur mit gutem Spiel), `chancenlos` (selbst mit p = 1
 * kein Preisgeld).
 */
export type Einschaetzung = 'favorit' | 'podium' | 'aussenseiter' | 'chancenlos';

export const EINSCHAETZUNG_NAMEN: Readonly<Record<Einschaetzung, string>> = {
  favorit: 'Favorit', podium: 'Podestkandidat', aussenseiter: 'Außenseiter', chancenlos: 'chancenlos',
};

/** Die eigenen Zahlen – nur mit Messstand (ADR 0001). */
export interface AussichtZahlen {
  readonly basiswert: number;
  readonly korridor: Korridor;
  /** Platz bei p = 1 bzw. p = 0 (ohne Rauschen und ohne die Tagesform der Gegner). */
  readonly bestenfalls: number;
  readonly schlechtestenfalls: number;
  /** Platz und Preisgeld bei schwachem (p = 0,3), durchschnittlichem (0,5) und geübtem Spiel (0,8). */
  readonly stufen: readonly Aussichtsstufe[];
  /** Wenn das Personal führt (Erwartungswert seines p). */
  readonly personal: Aussichtsstufe | null;
}

export interface Startaussicht {
  readonly veranstaltung: Veranstaltung;
  readonly drachenId: string;
  /** Grund, warum die Nennung nicht möglich ist (wie `pruefeStart`), sonst `null`. */
  readonly grund: string | null;
  /** `true` mit Messstand bzw. Talentspäher-Expertin: Dann gibt es `zahlen`. */
  readonly gemessen: boolean;
  readonly zahlen: AussichtZahlen | null;
  /** Bindung und Eigenheiten (sichtbar, Texte; unbekannte Eigenheiten heißen „unbekannte Eigenheit“). */
  readonly einfluesse: readonly KorridorEinfluss[];
  /** Die Gegner: Gestüt, Art, Name und die letzte Begegnung mit diesem Gestüt in Liga und Disziplin. */
  readonly gegner: readonly GegnerAnzeige[];
  /** Teilnehmer der Rangliste: NPCs, bereits gewertete eigene Starts und dieser Drache. */
  readonly teilnehmer: number;
  readonly startgebuehr: number;
  /** Teil der Startgebühr, der angeschrieben würde (Dorfliga bei leerer Truhe). */
  readonly gestundet: number;
  /** Ob dieser Start selbst geführt werden könnte (an diesem Festtag ist noch keiner selbst geführt). */
  readonly selbstMoeglich: boolean;
  /** Nur für den selbst geführten Start. */
  readonly assistenzmodus: boolean;
  readonly einschaetzung: Einschaetzung;
  /** Ein Satz für die Anzeige, z. B. „Podestkandidat.“ bzw. mit Messstand „Podestkandidat: je nach Spiel Platz 1 bis 5 von 9.“ */
  readonly text: string;
}

/**
 * Erfolgsaussicht eines Drachen vor der Nennung (Abfrage, ändert nichts), nach ADR 0001 und 0014:
 * Ohne Messstand nur die Einschätzung in Worten und die Gegner (Gestüt, Art, letzte Begegnung); mit Messstand
 * zusätzlich Basiswert, Korridor und Plätze je Spielstärke. Gerechnet wird wie in `werteStartAus`, aber ohne das
 * kleine Rauschen und ohne die verborgene Tagesform der Gegner; bereits gewertete eigene Starts zählen mit.
 * Auch wenn die Nennung nicht möglich ist, gibt es eine Aussicht (`grund` ≠ `null`).
 */
export function startaussicht(stand: Spielstand, veranstaltungId: string, drachenId: string): Startaussicht {
  const v = veranstaltung(veranstaltungId);
  const d = eigenerDrache(stand, drachenId);
  const b = basiswert(d, v, stand.woche).basiswert;
  const k = korridorFuer(stand, d, v, b);
  const gegner = gegnerfeld(stand.zufall.seed, v);
  const andere = [
    ...gegner.map((g) => g.erwartet),
    ...stand.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id).map((e) => e.ergebnis),
  ];
  const platzBei = (p: number) => 1 + andere.filter((x) => x > imKorridor(k, p)).length;
  const stufe = (p: number, name: string): Aussichtsstufe => {
    const platz = platzBei(p);
    return { p, name, platz, preisgeld: v.preisgeld[platz - 1] ?? 0 };
  };
  const stufen = AUSSICHT_STUFEN.map((x) => stufe(x.p, x.name));
  const personal = personalFuer(stand, v.disziplin);
  const teilnehmer = andere.length + 1;
  const bestenfalls = platzBei(1);
  const mittel = platzBei(ASSISTENZ_P);
  const einschaetzung: Einschaetzung = bestenfalls > v.preisgeld.length ? 'chancenlos'
    : mittel === 1 ? 'favorit' : mittel <= v.preisgeld.length ? 'podium' : 'aussenseiter';
  const gemessen = startzahlenSichtbar(stand);
  let text: string;
  if (!gemessen) {
    text = einschaetzung === 'chancenlos' ? 'Chancenlos: Für einen Preis reicht es wohl nicht.' : `${EINSCHAETZUNG_NAMEN[einschaetzung]}.`;
  } else {
    const plaetze = stufen.map((x) => x.platz);
    const besterPlatz = Math.min(...plaetze);
    const schlechtesterPlatz = Math.max(...plaetze);
    text = einschaetzung === 'chancenlos'
      ? `Chancenlos: bestenfalls Platz ${bestenfalls} von ${teilnehmer}.`
      : besterPlatz === schlechtesterPlatz
        ? `${EINSCHAETZUNG_NAMEN[einschaetzung]}: Platz ${besterPlatz} von ${teilnehmer}, fast unabhängig vom Spiel.`
        : `${EINSCHAETZUNG_NAMEN[einschaetzung]}: je nach Spiel Platz ${besterPlatz} bis ${schlechtesterPlatz} von ${teilnehmer}.`;
  }
  return {
    veranstaltung: v, drachenId, grund: pruefeStart(stand, veranstaltungId, drachenId), gemessen,
    zahlen: gemessen ? {
      basiswert: b, korridor: k, bestenfalls, schlechtestenfalls: platzBei(0), stufen,
      personal: personal ? stufe(personal.erwartungP, personal.name) : null,
    } : null,
    einfluesse: korridorEinfluesse(stand, d, v), gegner: gegnerAnzeigen(stand, v, gegner), teilnehmer,
    startgebuehr: v.startgebuehr, gestundet: gestundeteGebuehr(stand, v), selbstMoeglich: pruefeSelbstFuehren(stand, v.festtag) === null,
    assistenzmodus: stand.einstellungen.assistenzmodus, einschaetzung, text,
  };
}

// ---------------------------------------------------------------- Ruf aus den Ligen

/**
 * Ruf aus Platzierungen und Jahres-Ehrungen einer Liga (`punkte` laut Tabelle): nur solange der Ruf unter dem Deckel
 * der Liga liegt (`LIGEN[liga].rufBis`: Dorf 25, Regional 60, Königlich 100), und höchstens bis zum Deckel. Bei
 * Platzierungen zählt zudem je Festtag nur der beste eigene Platz (`werteStartAus`, `RUF_JE_FESTTAG_TEXT`).
 * `gedeckelt`: Es hätte Ruf gegeben, der Deckel hat ihn ganz oder teilweise geschluckt.
 */
export function ligaRuf(ruf: number, liga: Liga, punkte: number): { readonly ruf: number; readonly gedeckelt: boolean } {
  if (punkte <= 0) return { ruf: 0, gedeckelt: false };
  const zuwachs = Math.max(0, Math.min(punkte, LIGEN[liga].rufBis - ruf));
  return { ruf: zuwachs, gedeckelt: zuwachs < punkte };
}

/**
 * Zustand, wenn es am Festtag schon Ruf gab (je Festtag nur für den besten eigenen Platz; die Regel erklärt die App).
 */
export const RUF_JE_FESTTAG_TEXT = 'Ruf gab es heute schon.';

/**
 * Zustand, wenn eine Liga bei diesem Ruf keinen Ruf mehr bringt (für Anschlagbrett, Ergebnis und Urkunde), sonst
 * `null`: „Die Dorfliga bringt dir keinen Ruf mehr.“ Die Grenze selbst erklärt die App (Begriff „Ruf“).
 */
export function rufDeckelText(ruf: number, liga: Liga): string | null {
  const l = LIGEN[liga];
  if (ruf < l.rufBis) return null;
  return `Die ${l.bezeichnung} bringt dir keinen Ruf mehr.`;
}

/** Folge-Zeile für Briefe, wenn die Liga keinen Ruf mehr bringt: „Kein Ruf mehr aus der Dorfliga“. */
export function rufDeckelFolge(liga: Liga): string {
  return `Kein Ruf mehr aus der ${ligaImDativ(liga)}`;
}

/** Grund, wenn der Ruf für eine Liga fehlt: „Für die Regionalliga brauchst du Ruf 25.“ */
function zugangsGrund(v: Veranstaltung): string {
  return `Für die ${LIGEN[v.liga].bezeichnung} brauchst du Ruf ${v.rufMindestens}.`;
}

/**
 * Deckel für Ruf aus Zucht und Handel (Halterbriefe, Vermittlung, Verkäufe, Farbschlag): der Ruf-Deckel der höchsten
 * Liga, in der das Gestüt schon auf dem Podest stand – ohne Podest der Deckel der Dorfliga (25) –, höchstens
 * `RUF.zuchtHoechstens` (60; darüber zählt nur die Königliche Liga). So bringt die Zucht zwar Ruf, hebt ein Gestüt
 * aber nicht an der Leiter der Ligen vorbei.
 */
export function zuchtRufDeckel(stand: Spielstand): number {
  let deckel = LIGEN[LIGA_REIHENFOLGE[0]!].rufBis;
  for (const e of stand.wettbewerb.ergebnisse) if (e.platz <= 3) deckel = Math.max(deckel, LIGEN[e.liga].rufBis);
  return Math.min(deckel, RUF.zuchtHoechstens);
}

/**
 * Ruf aus Zucht und Handel (`punkte` > 0) unter dem Deckel `zuchtRufDeckel`; Rufverlust (`punkte` < 0) gilt immer.
 * `gedeckelt`: Der Deckel hat Ruf ganz oder teilweise geschluckt.
 */
export function zuchtRuf(stand: Spielstand, punkte: number): { readonly ruf: number; readonly gedeckelt: boolean } {
  if (punkte <= 0) return { ruf: Math.max(punkte, -stand.gestuet.ruf), gedeckelt: false };
  const zuwachs = Math.max(0, Math.min(punkte, zuchtRufDeckel(stand) - stand.gestuet.ruf, 100 - stand.gestuet.ruf));
  return { ruf: zuwachs, gedeckelt: zuwachs < punkte && stand.gestuet.ruf < 100 };
}

/**
 * Zustand, wenn Ruf aus Zucht und Handel ausbleibt (z. B. nach einer Vermittlung): was für mehr Ruf fehlt. Die Grenze
 * selbst erklärt die App (Begriff „Ruf“).
 */
export function zuchtRufText(stand: Spielstand): string {
  const deckel = zuchtRufDeckel(stand);
  if (deckel >= RUF.zuchtHoechstens) return 'Mehr Ruf bringt dir jetzt nur die Königliche Liga.';
  const naechste = LIGA_REIHENFOLGE.find((l) => LIGEN[l].rufBis > deckel)!;
  return `Für mehr Ruf aus der Zucht fehlt ein Podestplatz in der ${ligaImDativ(naechste)}.`;
}

// ---------------------------------------------------------------- Auswertung

/** Siege in einer Disziplin, ab denen ein Drache den Titel „Champion“ trägt. */
export const CHAMPION_SIEGE = 3;

/** Meistertitel einer Liga und Disziplin, z. B. „Dorfmeister Schau“. */
export function meistertitel(liga: Liga, disziplin: Disziplin): string {
  return `${LIGEN[liga].meister} ${disziplin === 'schau' ? 'Schau' : 'Rennen'}`;
}

/**
 * Wertet einen vorbereiteten Start aus. `p` (0–1) kommt aus dem Minispiel und ist nur beim selbst geführten
 * Start erlaubt; mit `'coach'` führt das Personal (der beste Coach der Disziplin, sonst der Stallbursche).
 * Im Assistenzmodus gilt beim selbst geführten Start p = 0,5. Nur der selbst geführte Start stärkt die Bindung.
 */
export function werteStartAus(
  stand: Spielstand, startId: string, p: number | 'coach',
): { stand: Spielstand; ergebnis: StartErgebnis; bindungsmomente: Brief[] } {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) throw new Spielfehler('unbekannterStart', `Start ${startId} ist nicht offen.`);
  const v = veranstaltung(start.veranstaltungId);
  if (p !== 'coach' && start.fuehrung !== 'selbst') {
    const name = stand.drachen[start.drachenId]?.rufname ?? start.drachenId;
    throw new Spielfehler('personalFuehrt', `${name} wird vom Personal geführt.`);
  }
  const strom = zufallsstrom(stand);
  let s = strom.stand;
  const zufall = strom.zufall;

  let pWert: number;
  let quelleP: StartErgebnis['quelleP'];
  if (p === 'coach') {
    const coach = besterCoach(s, v.disziplin);
    if (!coach) throw new Spielfehler('keinCoach', 'Für diese Disziplin ist niemand angestellt.');
    pWert = coachP(coach.stufe, zufall);
    quelleP = 'coach';
  } else if (s.einstellungen.assistenzmodus) {
    pWert = ASSISTENZ_P;
    quelleP = 'assistenz';
  } else {
    if (!(p >= 0 && p <= 1)) throw new Spielfehler('ungueltigesP', 'p muss zwischen 0 und 1 liegen.');
    pWert = p;
    quelleP = 'spieler';
  }
  const fuehrung: Fuehrung = quelleP === 'coach' ? 'personal' : 'selbst';

  const d = s.drachen[start.drachenId]!;
  const wert = ergebnisImKorridor(start.korridor, pWert, start.basiswert, zufall);
  const eigeneFrueher = s.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id);
  const art = (x: Drache) => hauptart(x.artanteile) ?? undefined;
  const feld: Platzierung[] = [
    ...gegnerfeld(s.zufall.seed, v).map((g) => ({ name: g.name, gestuet: g.gestuet, ergebnis: g.ergebnis, eigen: false, art: g.art })),
    ...eigeneFrueher.map((e) => {
      const x = s.drachen[e.drachenId];
      return { name: x?.name ?? e.drachenId, gestuet: s.gestuet.name, ergebnis: e.ergebnis, eigen: true, drachenId: e.drachenId, ...(x && art(x) ? { art: art(x) } : {}) };
    }),
    { name: d.name, gestuet: s.gestuet.name, ergebnis: wert, eigen: true, drachenId: d.id, ...(art(d) ? { art: art(d) } : {}) },
  ].sort((a, b) => b.ergebnis - a.ergebnis);
  const platz = 1 + feld.filter((x) => x.ergebnis > wert).length;
  const preisgeld = v.preisgeld[platz - 1] ?? 0;
  const einbehalten = start.gestundet ?? 0;
  // Ruf: unter dem Deckel der Liga, und je Festtag nur für den besten eigenen Platz (was dort schon vergeben ist, zählt).
  const ligaZuwachs = ligaRuf(s.gestuet.ruf, v.liga, LIGEN[v.liga].ruf[platz - 1] ?? 0);
  const amFesttag = s.wettbewerb.ergebnisse.filter((e) => e.festtag === v.festtag).reduce((x, e) => x + e.rufAenderung, 0);
  const rufAenderung = Math.max(0, ligaZuwachs.ruf - amFesttag);
  const rufSchonVergeben = ligaZuwachs.ruf > 0 && rufAenderung < ligaZuwachs.ruf;

  // Erfahrung, Bindung (nur selbst geführt), Lebensbuch, Titel.
  const vorher = d.erfahrung[v.disziplin];
  const platzBonus = ERFAHRUNG.platzBonus[platz - 1] ?? (platz <= feld.length / 2 ? ERFAHRUNG.obereHaelfte : 0);
  const erfahrung = erfahrungsZuwachs(vorher, ERFAHRUNG.jeStart + platzBonus);
  const ergebnis: StartErgebnis = {
    startId, veranstaltungId: v.id, veranstaltung: v.name, liga: v.liga, disziplin: v.disziplin, festtag: v.festtag,
    meisterschaft: v.meisterschaft, fuehrung, drachenId: d.id, woche: start.woche, p: pWert, quelleP, ergebnis: wert,
    platz, teilnehmer: feld.length, rangliste: feld, preisgeld, rufAenderung, erfahrung,
    ...(einbehalten > 0 ? { einbehalten } : {}), ...(ligaZuwachs.gedeckelt ? { rufGedeckelt: true } : {}),
    ...(rufSchonVergeben ? { rufAmFesttagVergeben: true } : {}),
  };
  const jahr = kalender(v.woche).jahr;
  let x: Drache = { ...d, erfahrung: { ...d.erfahrung, [v.disziplin]: Math.min(ERFAHRUNG.max, vorher + erfahrung) } };
  const bisher = s.wettbewerb.ergebnisse.filter((e) => e.drachenId === d.id);
  if (bisher.length === 0) x = mitLebensbuch(x, { woche: s.woche, art: 'ersterStart', text: `Erster Start: ${v.name}, Platz ${platz} von ${feld.length}.`, bezug: v.id });
  const meister = v.meisterschaft && platz === 1 ? `${meistertitel(v.liga, v.disziplin)}, Jahr ${jahr}` : null;
  if (platz === 1) {
    x = mitLebensbuch({ ...x, titel: [...x.titel, `Sieger ${v.name}, Jahr ${jahr}`] }, { woche: s.woche, art: 'sieg', text: `Sieg: ${v.name}.`, bezug: v.id });
    if (meister) x = mitLebensbuch({ ...x, titel: [...x.titel, meister] }, { woche: s.woche, art: 'titel', text: `Titel: ${meister}.`, bezug: v.id });
    const siege = bisher.filter((e) => e.platz === 1 && e.disziplin === v.disziplin).length + 1;
    const champion = `Champion ${v.disziplin === 'schau' ? 'Schau' : 'Rennen'}`;
    if (siege >= CHAMPION_SIEGE && !x.titel.includes(champion)) {
      x = mitLebensbuch({ ...x, titel: [...x.titel, champion] }, { woche: s.woche, art: 'titel', text: `Titel: ${champion} nach ${siege} Siegen.` });
    }
  }
  if (quelleP !== 'coach') x = mitBindung(x, x.bindung + bindungsZuwachs(x, lebensphase(x, s.woche), BINDUNG.startSelbst), s.woche).drache;
  // Beim Start zeigt sich manchmal eine beteiligte, noch unbekannte Eigenheit (z. B. Lampenfieber).
  const ohneDiesen: Spielstand = { ...s, wettbewerb: { ...s.wettbewerb, offeneStarts: s.wettbewerb.offeneStarts.filter((o) => o.id !== startId) } };
  const beteiligt = new Set(korridorEinfluesse(ohneDiesen, d, v).map((e) => e.eigenheit).filter((e) => e !== undefined));
  x = deckeZufaelligAuf(x, zufall, ZUWENDUNG.wettbewerbBeobachtung, s.woche, 'beobachtung', (w) => w.art === 'eigenheit' && beteiligt.has(w.id)).drache;
  s = mitDrache(s, x);
  // Ein selbst geführter Start kann einen Bindungsmoment auslösen (Brief; die App zeigt ihn als Fenster).
  const momente = schreibeBindungsmomente(s);
  s = momente.stand;
  s = {
    ...s,
    gestuet: {
      ...s.gestuet,
      geld: s.gestuet.geld + preisgeld - einbehalten,
      ruf: Math.min(100, Math.max(0, s.gestuet.ruf + rufAenderung)),
    },
    wettbewerb: {
      ...s.wettbewerb,
      offeneStarts: s.wettbewerb.offeneStarts.filter((o) => o.id !== startId),
      ergebnisse: [...s.wettbewerb.ergebnisse, ergebnis],
      begegnungen: merkeBegegnungen(s.wettbewerb.begegnungen, v, feld, start.woche),
    },
  };
  if (platz === 1) {
    const fest = festtag(v.festtag).name;
    const folgen = [
      ...(preisgeld > 0 ? [`Preisgeld ${preisgeld} Gold`] : []),
      ...(einbehalten > 0 ? [`Davon ${einbehalten} Gold für das angeschriebene Nenngeld`] : []),
      ...(rufAenderung > 0 ? [`Ruf +${rufAenderung}`] : ligaZuwachs.gedeckelt ? [rufDeckelFolge(v.liga)] : rufSchonVergeben ? [RUF_JE_FESTTAG_TEXT] : []),
    ];
    s = schreibeBrief(s, {
      art: 'urkunde', absender: `${ABSENDER.festkomitee} ${v.name}`, betreff: `Siegerurkunde für ${d.rufname}`,
      drachenId: d.id, veranstaltungId: v.id,
      text: `Hiermit wird beurkundet: ${d.name} gewinnt ${v.disziplin === 'schau' ? 'die' : 'das'} ${LIGEN[v.liga][v.disziplin]} `
        + `${mitFesttag('bei', fest)}, Jahr ${jahr}.`
        + (feld.length > 2 ? ` ${feld.length - 1} Drachen hatten das Nachsehen.` : feld.length === 2 ? ' Ein Drache hatte das Nachsehen.' : '')
        + (meister ? ` ${d.rufname} trägt fortan den Titel „${meister}“.` : '')
        + '\n\nDas Festkomitee gratuliert Ihnen herzlich.',
      ...(folgen.length > 0 ? { folgen } : {}),
    });
  }
  return { stand: s, ergebnis, bindungsmomente: momente.briefe };
}

/** Merkt sich je Rivalen-Gestüt die Begegnung bei dieser Veranstaltung (Platz in der vollständigen Rangliste). */
function merkeBegegnungen(
  vorher: Readonly<Record<string, Begegnung>>, v: Veranstaltung, feld: readonly Platzierung[], woche: number,
): Record<string, Begegnung> {
  const neu: Record<string, Begegnung> = { ...vorher };
  const unserPlatz = 1 + feld.findIndex((x) => x.eigen);
  feld.forEach((x, i) => {
    if (x.eigen || !x.art) return;
    neu[begegnungsSchluessel(x.gestuet, v.liga, v.disziplin)] = {
      gestuet: x.gestuet, liga: v.liga, disziplin: v.disziplin, woche, veranstaltungId: v.id, veranstaltung: v.name,
      drache: x.name, art: x.art, platz: i + 1, teilnehmer: feld.length, ergebnis: x.ergebnis, unserPlatz,
    };
  });
  return neu;
}

// ---------------------------------------------------------------- Anschlagbrett

export interface AnschlagEintrag {
  readonly veranstaltung: Veranstaltung;
  /** Grund, warum das Gestüt hier nicht starten kann (Ruf), sonst `null`. */
  readonly zugang: string | null;
  /** Bringt die Liga beim jetzigen Ruf keinen Ruf mehr, der Hinweis (`rufDeckelText`), sonst `null`. */
  readonly rufHinweis: string | null;
  /** Eigene Nennungen bei dieser Veranstaltung. */
  readonly genannt: readonly Nennung[];
}

export interface Anschlagbrett {
  readonly festtag: Festtag;
  /** `true`, wenn der Festtag in dieser Woche ist (dann kann man nennen). */
  readonly heute: boolean;
  readonly eintraege: readonly AnschlagEintrag[];
  readonly nennungen: Nennungen;
}

/**
 * Veranstaltung, in der ein Drache an einem Festtag in Liga und Disziplin starten würde: das Rennen seiner Rennklasse
 * (Flug- oder Bodenrennen), die Schau der offenen Klasse bzw. an Artklassen-Festtagen die Schau der Artklasse seiner
 * Art. `null` für Mischlinge an Artklassen-Festtagen (sie starten nur in der offenen Klasse) und für unbekannte
 * Drachen oder Festtage. Ob der Start erlaubt ist, sagt `pruefeStart`.
 */
export function veranstaltungFuer(stand: Spielstand, festtagId: string, liga: Liga, disziplin: Disziplin, drachenId: string): Veranstaltung | null {
  let f: Festtag;
  try {
    f = festtag(festtagId);
  } catch {
    return null;
  }
  const d = stand.drachen[drachenId];
  if (!d) return null;
  const ph = phaenotypVon(d);
  return f.veranstaltungen.find((v) => v.liga === liga && v.disziplin === disziplin && klassenGrund(d, v, ph) === null) ?? null;
}

/**
 * Anschlagbrett: der Festtag dieser Woche bzw. der nächste, mit allen Veranstaltungen (je Liga das Rennen und die
 * Schau der offenen Klasse bzw. je Art eine Schau der Artklasse), Zugang nach Ruf, Hinweis auf den Ruf-Deckel und den
 * eigenen Nennungen. Die Aussicht je Drache liefert `startaussicht`, die passende Artklasse `veranstaltungFuer`.
 */
export function anschlagbrett(stand: Spielstand): Anschlagbrett {
  const heute = festtagInWoche(stand.woche);
  let f = heute;
  for (let w = stand.woche + 1; !f; w++) f = festtagInWoche(w);
  const n = nennungen(stand, f.id);
  return {
    festtag: f, heute: heute !== null, nennungen: n,
    eintraege: f.veranstaltungen.map((v) => ({
      veranstaltung: v,
      zugang: stand.gestuet.ruf < v.rufMindestens ? zugangsGrund(v) : null,
      rufHinweis: rufDeckelText(stand.gestuet.ruf, v.liga),
      genannt: n.starts.filter((x) => x.veranstaltungId === v.id),
    })),
  };
}


// ---------------------------------------------------------------- Pokale

export interface Pokal {
  readonly veranstaltungId: string;
  readonly veranstaltung: string;
  readonly disziplin: Disziplin;
  readonly liga: Liga;
  readonly meisterschaft: boolean;
  readonly drachenId: string;
  readonly drache: string;
  readonly platz: 1 | 2 | 3;
  readonly woche: number;
  /** Pokal (1. Platz) bzw. Rosette (2. und 3. Platz). */
  readonly art: 'gold' | 'silber' | 'bronze';
}

/**
 * Pokale und Rosetten (Plätze 1–3) für Pokalschrank und Boxtür, abgeleitet aus den Ergebnissen.
 * Mit `drachenId` nur die eines Drachen.
 */
export function pokale(stand: Spielstand, drachenId?: string): Pokal[] {
  return stand.wettbewerb.ergebnisse
    .filter((e) => e.platz <= 3 && (drachenId === undefined || e.drachenId === drachenId))
    .map((e) => {
      const platz = e.platz as 1 | 2 | 3;
      return {
        veranstaltungId: e.veranstaltungId, veranstaltung: e.veranstaltung, disziplin: e.disziplin, liga: e.liga,
        meisterschaft: e.meisterschaft, drachenId: e.drachenId, drache: stand.drachen[e.drachenId]?.name ?? e.drachenId, platz, woche: e.woche,
        art: platz === 1 ? 'gold' as const : platz === 2 ? 'silber' as const : 'bronze' as const,
      };
    });
}

// ---------------------------------------------------------------- Archiv der Ergebnisse

/** Gekürzte Rangliste: Podest und eigene Drachen mit ihrem Platz; unverändert, wenn nichts wegfiele. */
export function archivierteRangliste(rangliste: readonly Platzierung[]): readonly Platzierung[] {
  const bleibt = rangliste.map((x, i) => ({ ...x, platz: x.platz ?? i + 1 })).filter((x, i) => i < ERGEBNIS_ARCHIV.podest || x.eigen);
  return bleibt.length < rangliste.length ? bleibt : rangliste;
}

/**
 * Archiviert die Ranglisten aller Ergebnisse, die mindestens `ERGEBNIS_ARCHIV.nachWochen` alt sind (im Wochenablauf,
 * deterministisch). Liefert dieselbe Liste, wenn nichts zu tun ist.
 */
export function archiviereErgebnisse(ergebnisse: readonly StartErgebnis[], woche: number): readonly StartErgebnis[] {
  let geaendert = false;
  const neu = ergebnisse.map((e) => {
    if (woche - e.woche < ERGEBNIS_ARCHIV.nachWochen || !Array.isArray(e.rangliste)) return e;
    const rangliste = archivierteRangliste(e.rangliste);
    if (rangliste === e.rangliste) return e;
    geaendert = true;
    return { ...e, rangliste };
  });
  return geaendert ? neu : ergebnisse;
}

/** Wochenablauf: alte Ranglisten archivieren (`archiviereErgebnisse`). */
export function archiviereWettbewerb(stand: Spielstand): Spielstand {
  const ergebnisse = archiviereErgebnisse(stand.wettbewerb.ergebnisse, stand.woche);
  return ergebnisse === stand.wettbewerb.ergebnisse ? stand : { ...stand, wettbewerb: { ...stand.wettbewerb, ergebnisse } };
}

export interface RanglistenZeile {
  readonly platz: number;
  readonly eintrag: Platzierung;
  /** Davor fehlen Plätze (archivierte Rangliste). */
  readonly lueckeDavor: boolean;
}

/**
 * Rangliste eines Ergebnisses zum Anzeigen: je Eintrag der Platz; bei archivierten Ranglisten Lücken davor bzw.
 * dahinter (`lueckeDanach`, wenn die letzten Plätze fehlen). `gekuerzt`, wenn nicht alle Teilnehmer dabei sind.
 */
export function ranglistenZeilen(e: Pick<StartErgebnis, 'rangliste' | 'teilnehmer'>): {
  readonly zeilen: readonly RanglistenZeile[]; readonly gekuerzt: boolean; readonly lueckeDanach: boolean;
} {
  let vorher = 0;
  const zeilen = e.rangliste.map((eintrag, i) => {
    const platz = eintrag.platz ?? i + 1;
    const zeile = { platz, eintrag, lueckeDavor: platz > vorher + 1 };
    vorher = platz;
    return zeile;
  });
  return { zeilen, gekuerzt: e.rangliste.length < e.teilnehmer, lueckeDanach: vorher < e.teilnehmer };
}

function runde(x: number): number {
  return Math.round(x * 10) / 10;
}
