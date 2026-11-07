/**
 * Wettbewerbe Schau und Rennen mit Leistungskorridor (wettbewerbe.md, ADR 0002).
 *
 * Ablauf für die App:
 *   1. `veranstaltungenInWoche(stand)` – was steht diese Woche an?
 *      `startaussicht(stand, veranstaltungId, drachenId)` – Gegnerfeld und Erfolgsaussicht vor der Nennung
 *   2. `bereiteStartVor(stand, veranstaltungId, drachenId)` – Nennung, Startgebühr, alles fürs Minispiel
 *   3. `werteStartAus(stand, startId, p)` – p aus dem Minispiel (0–1) oder `'coach'`
 * Nicht ausgewertete Starts löst am Wochenende der beste Coach (mindestens der Stallbursche) auf.
 *
 * Basiswert B = Attribute · Tagesform (Erschöpfung, Stimmung) · (1 + 0,08 · Erfahrung/100).
 * Korridor [B · (1 − u), B · (1 + o)]: Bindungsstufe und Eigenheiten verschieben nur die Obergrenze o
 * (Scheu −2, Verbunden +2, Seelenband +4 Prozentpunkte). Die Garantie aus ADR 0002 bleibt erhalten:
 * Liegt die Untergrenze eines Drachen über der Obergrenze eines anderen, ist die Reihenfolge fest.
 */
import type { Aussehen } from '../aussehen.ts';
import { ARTEN } from '../daten/arten.ts';
import { REFERENZ_AUSSEHEN, type ArtId } from '../daten/referenz-aussehen.ts';
import type { Phaenotyp } from '../genetik/phaenotyp.ts';
import type { Zufall } from '../zufall.ts';
import { BINDUNG, BINDUNGSSTUFEN, EIGENHEIT_WIRKUNG, EIGENHEITEN, ERFAHRUNG, ZUWENDUNG } from './daten/drachenleben.ts';
import { COACH } from './daten/wirtschaft.ts';
import {
  ASSISTENZ_P, AUSSICHT_STUFEN, ERGEBNIS_RAUSCHEN, KALENDER, KORRIDOR, LIGEN, NENNUNGSLIMIT, NPC_ARTWERTE, NPC_FELD,
  NPC_OFFENE_KLASSE, RENNEN, RIVALEN_GESTUETE, type Rennwerte, SCHAU, SOMMER_PREISFAKTOR, STANDARD_MERKMALE, STRECKENPROFILE,
  TAGESFORM_JE_ERSCHOEPFUNG, TEILNEHMER,
} from './daten/wettbewerb.ts';
import {
  bindungsZuwachs, bindungsstufe, bindungsstufeDef, deckeZufaelligAuf, erfahrungsFaktor, erfahrungsZuwachs, mitBindung,
  mitLebensbuch, saisonSchluessel, stimmungDef,
} from './drachenleben.ts';
import {
  aussehenVon, auspraegung, eigenerDrache, festerZufall, glanzAuspraegung, kalender, lebensphase, mitDrache, neueId,
  phaenotypVon, symmetrieAuspraegung, zufallsname, zufallsstrom,
} from './grundlagen.ts';
import { ABSENDER, schreibeBrief } from './post.ts';
import {
  type Bindungsstufe, type Disziplin, type Drache, type EigenheitId, type Gegner, type Korridor, type Liga, type Personal, type Platzierung,
  type SchauKlasse, type Spielstand, Spielfehler, type Start, type StartErgebnis, type Stimmung, type Streckenprofil,
} from './typen.ts';

/** Arten des Vertical Slice (Schau-Klassen, Händlerangebot). */
export const SLICE_ARTEN: readonly ArtId[] = ['glutdrache', 'wyvern', 'funkendrache'];

export interface Veranstaltung {
  readonly id: string;
  readonly woche: number;
  readonly name: string;
  readonly disziplin: Disziplin;
  readonly liga: Liga;
  readonly klasse?: SchauKlasse;
  readonly strecke?: Streckenprofil;
  readonly startgebuehr: number;
  /** Preisgeld für Platz 1, 2, 3 … */
  readonly preisgeld: readonly number[];
  readonly rufMindestens: number;
}

// ---------------------------------------------------------------- Kalender

/** Veranstaltungen einer Woche – eine reine Funktion des Kalenders. */
export function veranstaltungenInWoche(woche: number): Veranstaltung[] {
  const { jahr, wocheImJahr, jahreszeit } = kalender(woche);
  const liga: Liga = (KALENDER.regionalWochen as readonly number[]).includes(wocheImJahr) ? 'regional' : 'dorf';
  const l = LIGEN[liga];
  const faktor = jahreszeit === 'sommer' ? SOMMER_PREISFAKTOR : 1;
  const preisgeld = l.preisgeld.map((x) => Math.round(x * faktor));
  const ergebnis: Veranstaltung[] = [];
  if ((KALENDER.schauWochen as readonly number[]).includes(wocheImJahr)) {
    const klassen: readonly SchauKlasse[] = ['offen', ...SLICE_ARTEN];
    const klasse = klassen[(jahr + wocheImJahr) % klassen.length]!;
    const ort = jahreszeit === 'winter' ? 'Hallenschau' : liga === 'regional' ? 'Sommerschau' : 'Dorfschau';
    ergebnis.push({
      id: `J${jahr}-W${wocheImJahr}-schau`, woche, disziplin: 'schau', liga, klasse,
      name: `${ort} (${klasse === 'offen' ? 'offene Klasse' : ARTEN[klasse].name})`,
      startgebuehr: l.startgebuehr, preisgeld, rufMindestens: l.rufMindestens,
    });
  }
  if ((KALENDER.rennWochen as readonly number[]).includes(wocheImJahr)) {
    const profile = Object.keys(STRECKENPROFILE) as Streckenprofil[];
    const strecke = profile[(jahr + wocheImJahr) % profile.length]!;
    ergebnis.push({
      id: `J${jahr}-W${wocheImJahr}-rennen`, woche, disziplin: 'rennen', liga, strecke,
      name: `${liga === 'regional' ? 'Sommerrennen' : 'Dorfrennen'} (${STRECKENPROFILE[strecke].name})`,
      startgebuehr: l.startgebuehr, preisgeld, rufMindestens: l.rufMindestens,
    });
  }
  return ergebnis;
}

/** Veranstaltungen der nächsten Wochen (inklusive der aktuellen). */
export function kalenderVorschau(stand: Spielstand, wochen = 6): Veranstaltung[] {
  return Array.from({ length: wochen }, (_, i) => veranstaltungenInWoche(stand.woche + i)).flat();
}

export function veranstaltung(id: string): Veranstaltung {
  const m = /^J(\d+)-W(\d+)-(schau|rennen)$/.exec(id);
  const v = m ? veranstaltungenInWoche((Number(m[1]) - 1) * 24 + Number(m[2]) - 1).find((x) => x.id === id) : undefined;
  if (!v) throw new Spielfehler('unbekannteVeranstaltung', `Veranstaltung ${id} gibt es nicht.`);
  return v;
}

// ---------------------------------------------------------------- Rassestandard

export interface Rassestandard {
  readonly art: ArtId;
  readonly name: string;
  readonly ideal: Aussehen;
}

/** Rassestandard einer Art: abgeleitet aus dem typischen Aussehen (REFERENZ_AUSSEHEN). */
export function rassestandard(art: ArtId): Rassestandard {
  return { art, name: `Standard ${ARTEN[art].name}`, ideal: REFERENZ_AUSSEHEN[art] };
}

/** Standardtreue 0–100: gewichtete Übereinstimmung von Bauplan, Formen, Farbton, Flügeln und Proportionen. */
export function standardtreue(aussehen: Aussehen, klasse: SchauKlasse): number {
  if (klasse === 'offen') return Math.max(...SLICE_ARTEN.map((art) => standardtreue(aussehen, art)));
  const ideal = rassestandard(klasse).ideal;
  const m = STANDARD_MERKMALE;
  let summe = 0;
  let gewichte = 0;
  const merkmal = (gewicht: number, treffer: number) => {
    summe += gewicht * Math.max(0, Math.min(1, treffer));
    gewichte += gewicht;
  };
  merkmal(m.diskret.bauplan, aussehen.bauplan === ideal.bauplan ? 1 : 0);
  merkmal(m.diskret.hornTyp, aussehen.hornTyp === ideal.hornTyp ? 1 : 0);
  merkmal(m.diskret.rueckenTyp, aussehen.rueckenTyp === ideal.rueckenTyp ? 1 : 0);
  merkmal(m.diskret.schwanzSpitze, aussehen.schwanzSpitze === ideal.schwanzSpitze ? 1 : 0);
  merkmal(m.diskret.musterTyp, aussehen.muster.typ === ideal.muster.typ ? 1 : 0);
  const dh = Math.abs(((aussehen.farbe.h - ideal.farbe.h + 540) % 360) - 180);
  merkmal(m.farbton.gewicht, 1 - dh / m.farbton.toleranz);
  merkmal(m.fluegel.gewicht, 1 - Math.abs(aussehen.fluegel - ideal.fluegel) / m.fluegel.toleranz);
  merkmal(m.rumpfLaenge.gewicht, 1 - Math.abs(aussehen.rumpfLaenge / ideal.rumpfLaenge - 1) / m.rumpfLaenge.toleranz);
  merkmal(m.schnauze.gewicht, 1 - Math.abs(aussehen.schnauze - ideal.schnauze) / m.schnauze.toleranz);
  merkmal(m.kontrast.gewicht, 1 - Math.abs(aussehen.muster.kontrast - ideal.muster.kontrast) / m.kontrast.toleranz);
  return Math.round((100 * summe) / gewichte);
}

// ---------------------------------------------------------------- Basiswert und Korridor

export interface Basiswert {
  readonly basiswert: number;
  /** Für das Minispiel relevante Werte (Ausprägung, 0–100). */
  readonly werte: Readonly<Record<string, number>>;
  /** Tagesform: Erschöpfung und Stimmung. */
  readonly tagesform: number;
  /** Faktor aus der Erfahrung in der Disziplin (1 bis 1,08). */
  readonly erfahrung: number;
}

export function basiswert(d: Drache, v: Veranstaltung, woche: number, phaenotyp: Phaenotyp = phaenotypVon(d)): Basiswert {
  const tagesform = Math.round((1 - TAGESFORM_JE_ERSCHOEPFUNG * d.erschoepfung) * stimmungDef(d.stimmung).tagesform * 10000) / 10000;
  const erfahrung = erfahrungsFaktor(d.erfahrung[v.disziplin]);
  if (v.disziplin === 'rennen') {
    const a = auspraegung(d, woche, phaenotyp);
    const werte = {
      geschwindigkeit: Math.max(0, a.geschwindigkeit - 10 * d.uebergewicht),
      wendigkeit: a.wendigkeit,
      ausdauer: a.ausdauer,
      masse: Math.min(100, a.masse + 10 * d.uebergewicht),
    };
    let b = rennwert(werte, v.strecke ?? 'sprint');
    const aussehen = phaenotyp.aussehen;
    const flugfaehig = aussehen.bauplan === 'himmel' || aussehen.fluegel >= RENNEN.flugMindestFluegel;
    if (!flugfaehig) b *= RENNEN.flugunfaehigFaktor;
    return { basiswert: runde(Math.max(1, b * tagesform * erfahrung)), werte, tagesform, erfahrung };
  }
  const werte = {
    standardtreue: standardtreue(aussehenVon(d, woche, phaenotyp), v.klasse ?? 'offen'),
    glanz: glanzAuspraegung(d, phaenotyp),
    symmetrie: symmetrieAuspraegung(d, phaenotyp),
    seltenheit: phaenotyp.potenzial.seltenheit,
    gelassenheit: phaenotyp.potenzial.gelassenheit,
    praesentation: Math.round(100 * d.praesentation),
  };
  const b = SCHAU.standardtreue * werte.standardtreue + SCHAU.glanz * werte.glanz + SCHAU.symmetrie * werte.symmetrie
    + SCHAU.seltenheit * werte.seltenheit + SCHAU.gelassenheit * werte.gelassenheit;
  return {
    basiswert: runde(Math.max(1, b * tagesform * erfahrung * (1 + SCHAU.praesentationBonus * d.praesentation))),
    werte, tagesform, erfahrung,
  };
}

/** Renn-Basiswert aus den Rennattributen: gewichtet nach Streckenprofil, Masse bremst über der Schwelle. */
export function rennwert(werte: Rennwerte, strecke: Streckenprofil): number {
  let b = 0;
  for (const [attribut, w] of Object.entries(STRECKENPROFILE[strecke].gewichte)) b += w * (werte[attribut as keyof Rennwerte] ?? 0);
  return b - RENNEN.masseMalus * Math.max(0, werte.masse - RENNEN.masseSchwelle);
}

/**
 * Leistungskorridor. Die Bindungsstufe verschiebt die Obergrenze (Scheu −2, Verbunden +2, Seelenband +4
 * Prozentpunkte), `zusatzO` kommt aus Eigenheiten. Die Untergrenze bleibt immer B · (1 − u).
 */
export function korridor(disziplin: Disziplin, b: number, bindung: number, zusatzO = 0): Korridor {
  const { u, o } = KORRIDOR[disziplin];
  return { min: runde(b * (1 - u)), max: runde(b * (1 + Math.max(0, o + bindungsstufeDef(bindung).korridorO + zusatzO))) };
}

/** Ein Einfluss auf die Korridor-Obergrenze (für die Anzeige vor dem Start). */
export interface KorridorEinfluss {
  readonly quelle: 'bindung' | 'eigenheit';
  /** Bei unbekannten Eigenheiten „unbekannte Eigenheit“. */
  readonly text: string;
  /** Verschiebung von o (0,02 = +2 Prozentpunkte). */
  readonly o: number;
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
  return einfluesse;
}

/** Korridor eines eigenen Drachen für eine Veranstaltung (Bindung und Eigenheiten eingerechnet). */
export function korridorFuer(stand: Spielstand, d: Drache, v: Veranstaltung, b: number): Korridor {
  const zusatz = korridorEinfluesse(stand, d, v).filter((e) => e.quelle === 'eigenheit').reduce((s, e) => s + e.o, 0);
  return korridor(v.disziplin, b, d.bindung, zusatz);
}

function ergebnisImKorridor(k: Korridor, p: number, b: number, zufall: Zufall): number {
  return runde(k.min + Math.min(1, Math.max(0, p)) * (k.max - k.min) + zufall.gauss() * ERGEBNIS_RAUSCHEN * b);
}

/** p aus der Verteilung eines Coaches mit Skill 0–10. */
export function coachP(skill: number, zufall: Zufall): number {
  const mittel = COACH.pBasis + COACH.pJeSkill * skill;
  const streuung = Math.max(COACH.streuungMin, COACH.streuungBasis - COACH.streuungJeSkill * skill);
  return Math.min(1, Math.max(0, mittel + streuung * zufall.gauss()));
}

/** Bester verfügbarer Coach für eine Disziplin (der Stallbursche kann alle). */
export function besterCoach(stand: Spielstand, disziplin: Disziplin): Personal | null {
  const coaches = stand.personal.filter((p) => p.rolle === 'coach' && (p.disziplin === disziplin || p.disziplin === 'alle'));
  return coaches.sort((a, b) => b.stufe - a.stufe)[0] ?? null;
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

/** Art eines NPC: in einer Artklasse die Art der Klasse, in der offenen Schauklasse jede, im Rennen nach Liga. */
function npcArt(v: Veranstaltung, zufall: Zufall): ArtId {
  if (v.disziplin === 'schau') return v.klasse && v.klasse !== 'offen' ? v.klasse : zufall.auswahl(SLICE_ARTEN);
  return gewichtet(zufall, NPC_FELD[v.liga].rennArten);
}

/** Typischer Basiswert eines gut gehaltenen Vertreters der Art (ohne Erfahrung) für eine Veranstaltung. */
function artGrundwert(art: ArtId, v: Veranstaltung): number {
  const werte = NPC_ARTWERTE[art] ?? NPC_ARTWERTE.funkendrache!;
  return v.disziplin === 'schau' ? werte.schau : rennwert(werte.rennen, v.strecke ?? 'sprint');
}

/**
 * Gegnerfeld einer Veranstaltung: fest je Spiel (Seed) und Veranstaltung. Die NPCs sind an ihre Art gekoppelt
 * (`NPC_ARTWERTE`): In einer Schau-Artklasse treten nur Vertreter dieser Art an, in der offenen Klasse
 * Schau-Spezialisten aller Arten, im Rennen ein Artenmix nach Liga. Wie eigene Drachen haben sie Erfahrung
 * (Basiswert bis +8 %) und gelegentlich eine Bindungsstufe, die die Korridor-Obergrenze verschiebt.
 */
export function gegnerfeld(seed: number, v: Veranstaltung): Gegner[] {
  const zufall = festerZufall(seed, `gegner:${v.id}`);
  const feld = NPC_FELD[v.liga];
  const [skillMin, skillMax] = feld.skill;
  const [erfahrungMin, erfahrungMax] = feld.erfahrung;
  const offen = v.disziplin === 'schau' && (v.klasse ?? 'offen') === 'offen';
  return Array.from({ length: TEILNEHMER - 1 }, () => {
    const art = npcArt(v, zufall);
    const niveau = Math.min(1.3, Math.max(0.7, feld.niveau.mittel + feld.niveau.streuung * zufall.gauss())) * (offen ? 1 + NPC_OFFENE_KLASSE : 1);
    const erfahrung = Math.round(erfahrungMin + (erfahrungMax - erfahrungMin) * zufall.zahl());
    const b = runde(Math.max(5, artGrundwert(art, v) * niveau * erfahrungsFaktor(erfahrung)));
    // Für den Korridor zählt nur die Bindungsstufe; ihre Untergrenze steht für die Stufe.
    const bindung = gewichtet(zufall, feld.bindung);
    const k = korridor(v.disziplin, b, BINDUNGSSTUFEN.find((x) => x.stufe === bindung)!.ab);
    const p = coachP(skillMin + (skillMax - skillMin) * zufall.zahl(), zufall);
    return {
      name: zufallsname(zufall),
      gestuet: zufall.auswahl(RIVALEN_GESTUETE),
      art,
      basiswert: b,
      erfahrung,
      bindungsstufe: bindung,
      korridor: k,
      ergebnis: ergebnisImKorridor(k, p, b, zufall),
    };
  });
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
  readonly gegner: readonly Gegner[];
  readonly coach: { readonly name: string; readonly skill: number; readonly erwartungP: number } | null;
  /** Bei aktivem Assistenzmodus wird jedes Spieler-p durch 0,5 ersetzt. */
  readonly assistenzmodus: boolean;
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
  if (d.status === 'ruhestand') return `${d.name} genießt den Ruhestand.`;
  if (v.woche !== stand.woche) return 'Die Veranstaltung findet nicht in dieser Woche statt.';
  const phase = lebensphase(d, stand.woche);
  if (phase !== 'halbstarker' && phase !== 'adult' && phase !== 'alt') return `${d.name} ist noch zu jung für Wettbewerbe.`;
  if (stand.gestuet.ruf < v.rufMindestens) return `Für die Liga „${LIGEN[v.liga].name}“ ist ein Ruf von ${v.rufMindestens} nötig.`;
  const eigene = [...stand.wettbewerb.offeneStarts, ...stand.wettbewerb.ergebnisse].filter((s) => s.veranstaltungId === v.id);
  if (eigene.some((s) => s.drachenId === drachenId)) return `${d.name} ist bereits genannt.`;
  if (eigene.length >= NENNUNGSLIMIT) return `Höchstens ${NENNUNGSLIMIT} Starts je Veranstaltung.`;
  if (stand.gestuet.geld < v.startgebuehr && !LIGEN[v.liga].nenngeldStunden) return 'Nicht genug Geld für die Startgebühr.';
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

/** Nennung: prüft, zahlt die Startgebühr und liefert alles, was Minispiel oder Coach brauchen. */
export function bereiteStartVor(stand: Spielstand, veranstaltungId: string, drachenId: string): { stand: Spielstand; vorbereitung: Startvorbereitung } {
  const grund = pruefeStart(stand, veranstaltungId, drachenId);
  if (grund) throw new Spielfehler('startNichtMoeglich', grund);
  const v = veranstaltung(veranstaltungId);
  const d = eigenerDrache(stand, drachenId);
  const ph = phaenotypVon(d);
  const b = basiswert(d, v, stand.woche, ph);
  const einfluesse = korridorEinfluesse(stand, d, v);
  const k = korridorFuer(stand, d, v, b.basiswert);
  const neu = neueId(stand, 'S');
  const gestundet = gestundeteGebuehr(stand, v);
  const start: Start = {
    id: neu.id, veranstaltungId: v.id, drachenId, woche: stand.woche, basiswert: b.basiswert, korridor: k,
    ...(gestundet > 0 ? { gestundet } : {}),
  };
  const naechster: Spielstand = {
    ...neu.stand,
    gestuet: { ...neu.stand.gestuet, geld: neu.stand.gestuet.geld - v.startgebuehr + gestundet },
    wettbewerb: { ...neu.stand.wettbewerb, offeneStarts: [...neu.stand.wettbewerb.offeneStarts, start] },
  };
  const coach = besterCoach(stand, v.disziplin);
  return {
    stand: naechster,
    vorbereitung: {
      start,
      veranstaltung: v,
      drache: vorbereitungsDrache(d, stand.woche, v.disziplin, ph),
      werte: b.werte,
      basiswert: b.basiswert,
      korridor: k,
      einfluesse,
      gegner: gegnerfeld(stand.zufall.seed, v),
      coach: coach ? { name: coach.name, skill: coach.stufe, erwartungP: COACH.pBasis + COACH.pJeSkill * coach.stufe } : null,
      assistenzmodus: stand.einstellungen.assistenzmodus,
    },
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
  const coach = besterCoach(stand, v.disziplin);
  const andere: Spielstand = {
    ...stand,
    wettbewerb: { ...stand.wettbewerb, offeneStarts: stand.wettbewerb.offeneStarts.filter((x) => x.id !== startId) },
  };
  return {
    start,
    veranstaltung: v,
    drache: vorbereitungsDrache(d, start.woche, v.disziplin, ph),
    werte: basiswert(d, v, start.woche, ph).werte,
    basiswert: start.basiswert,
    korridor: start.korridor,
    einfluesse: korridorEinfluesse(andere, d, v),
    gegner: gegnerfeld(stand.zufall.seed, v),
    coach: coach ? { name: coach.name, skill: coach.stufe, erwartungP: COACH.pBasis + COACH.pJeSkill * coach.stufe } : null,
    assistenzmodus: stand.einstellungen.assistenzmodus,
  };
}

// ---------------------------------------------------------------- Startaussicht

/** Platz und Preisgeld bei einer bestimmten Spielerleistung. */
export interface Aussichtsstufe {
  readonly p: number;
  /** „schwach“, „durchschnittlich“, „geübt“ bzw. der Name des Coaches. */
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

export interface Startaussicht {
  readonly veranstaltung: Veranstaltung;
  readonly drachenId: string;
  /** Grund, warum die Nennung nicht möglich ist (wie `pruefeStart`), sonst `null`. */
  readonly grund: string | null;
  readonly basiswert: number;
  readonly korridor: Korridor;
  readonly einfluesse: readonly KorridorEinfluss[];
  /** Das feste NPC-Feld der Veranstaltung – dieselben Gegner wie nach der Nennung. */
  readonly gegner: readonly Gegner[];
  /** Teilnehmer der Rangliste: NPCs, bereits gewertete eigene Starts und dieser Drache. */
  readonly teilnehmer: number;
  /** Platz bei p = 1 bzw. p = 0 (ohne das kleine Rauschen). */
  readonly bestenfalls: number;
  readonly schlechtestenfalls: number;
  /** Platz und Preisgeld bei schwachem (p = 0,3), durchschnittlichem (0,5) und geübtem Spiel (0,8). */
  readonly stufen: readonly Aussichtsstufe[];
  /** Mit dem besten Coach (Erwartungswert seines p), falls einer angestellt ist. */
  readonly coach: Aussichtsstufe | null;
  readonly startgebuehr: number;
  /** Teil der Startgebühr, der angeschrieben würde (Dorfliga bei leerer Truhe). */
  readonly gestundet: number;
  readonly assistenzmodus: boolean;
  readonly einschaetzung: Einschaetzung;
  /** Ein Satz für die Anzeige, z. B. „Podestkandidat: bei schwachem Spiel Platz 5, … von 8.“ */
  readonly text: string;
}

/**
 * Erfolgsaussicht eines Drachen vor der Nennung (Abfrage, ändert nichts): Basiswert, Korridor, das feste
 * Gegnerfeld und der Platz, auf dem er bei schwachem, durchschnittlichem und geübtem Spiel landen würde.
 * Gerechnet wird wie in `werteStartAus`, nur ohne das kleine Rauschen; bereits gewertete eigene Starts dieser
 * Veranstaltung zählen mit. Auch wenn die Nennung nicht möglich ist, gibt es eine Aussicht (`grund` ≠ `null`).
 */
export function startaussicht(stand: Spielstand, veranstaltungId: string, drachenId: string): Startaussicht {
  const v = veranstaltung(veranstaltungId);
  const d = eigenerDrache(stand, drachenId);
  const b = basiswert(d, v, stand.woche).basiswert;
  const k = korridorFuer(stand, d, v, b);
  const gegner = gegnerfeld(stand.zufall.seed, v);
  const andere = [
    ...gegner.map((g) => g.ergebnis),
    ...stand.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id).map((e) => e.ergebnis),
  ];
  const platzBei = (p: number) => 1 + andere.filter((x) => x > k.min + p * (k.max - k.min)).length;
  const stufe = (p: number, name: string): Aussichtsstufe => {
    const platz = platzBei(p);
    return { p, name, platz, preisgeld: v.preisgeld[platz - 1] ?? 0 };
  };
  const stufen = AUSSICHT_STUFEN.map((x) => stufe(x.p, x.name));
  const c = besterCoach(stand, v.disziplin);
  const teilnehmer = andere.length + 1;
  const bestenfalls = platzBei(1);
  const mittel = stufe(ASSISTENZ_P, 'durchschnittlich').platz;
  const einschaetzung: Einschaetzung = bestenfalls > v.preisgeld.length ? 'chancenlos'
    : mittel === 1 ? 'favorit' : mittel <= v.preisgeld.length ? 'podium' : 'aussenseiter';
  const plaetze = stufen.every((x) => x.platz === stufen[0]!.platz)
    ? `Platz ${stufen[0]!.platz} von ${teilnehmer}, fast unabhängig vom Spiel`
    : `${stufen.map((x) => `bei ${x.name}em Spiel Platz ${x.platz}`).join(', ')} von ${teilnehmer}`;
  const text = einschaetzung === 'chancenlos'
    ? `Chancenlos: selbst mit perfektem Spiel nur Platz ${bestenfalls} von ${teilnehmer} – kein Preisgeld.`
    : `${EINSCHAETZUNG_NAMEN[einschaetzung]}: ${plaetze}.`;
  return {
    veranstaltung: v, drachenId, grund: pruefeStart(stand, veranstaltungId, drachenId), basiswert: b, korridor: k,
    einfluesse: korridorEinfluesse(stand, d, v), gegner, teilnehmer, bestenfalls, schlechtestenfalls: platzBei(0), stufen,
    coach: c ? stufe(COACH.pBasis + COACH.pJeSkill * c.stufe, c.name) : null,
    startgebuehr: v.startgebuehr, gestundet: gestundeteGebuehr(stand, v), assistenzmodus: stand.einstellungen.assistenzmodus,
    einschaetzung, text,
  };
}

/**
 * Wertet einen vorbereiteten Start aus. `p` (0–1) kommt aus dem Minispiel; mit `'coach'` übernimmt
 * der beste Coach. Im Assistenzmodus gilt für Spieler-p immer 0,5.
 */
export function werteStartAus(stand: Spielstand, startId: string, p: number | 'coach'): { stand: Spielstand; ergebnis: StartErgebnis } {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) throw new Spielfehler('unbekannterStart', `Start ${startId} ist nicht offen.`);
  const v = veranstaltung(start.veranstaltungId);
  const strom = zufallsstrom(stand);
  let s = strom.stand;
  const zufall = strom.zufall;

  let pWert: number;
  let quelleP: StartErgebnis['quelleP'];
  if (p === 'coach') {
    const coach = besterCoach(s, v.disziplin);
    if (!coach) throw new Spielfehler('keinCoach', 'Kein Coach für diese Disziplin angestellt.');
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

  const d = s.drachen[start.drachenId]!;
  const wert = ergebnisImKorridor(start.korridor, pWert, start.basiswert, zufall);
  const eigeneFrueher = s.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id);
  const feld: Platzierung[] = [
    ...gegnerfeld(s.zufall.seed, v).map((g) => ({ name: g.name, gestuet: g.gestuet, ergebnis: g.ergebnis, eigen: false })),
    ...eigeneFrueher.map((e) => ({ name: s.drachen[e.drachenId]?.name ?? e.drachenId, gestuet: s.gestuet.name, ergebnis: e.ergebnis, eigen: true })),
    { name: d.name, gestuet: s.gestuet.name, ergebnis: wert, eigen: true },
  ].sort((a, b) => b.ergebnis - a.ergebnis);
  const platz = 1 + feld.filter((x) => x.ergebnis > wert).length;
  const preisgeld = v.preisgeld[platz - 1] ?? 0;
  const einbehalten = start.gestundet ?? 0;
  const rufAenderung = LIGEN[v.liga].ruf[platz - 1] ?? 0;

  // Erfahrung, Bindung (nur selbst gespielt), Lebensbuch, Titel.
  const vorher = d.erfahrung[v.disziplin];
  const platzBonus = ERFAHRUNG.platzBonus[platz - 1] ?? (platz <= feld.length / 2 ? ERFAHRUNG.obereHaelfte : 0);
  const erfahrung = erfahrungsZuwachs(vorher, ERFAHRUNG.jeStart + platzBonus);
  const ergebnis: StartErgebnis = {
    startId, veranstaltungId: v.id, drachenId: d.id, woche: start.woche, p: pWert, quelleP, ergebnis: wert,
    platz, teilnehmer: feld.length, rangliste: feld, preisgeld, rufAenderung, erfahrung,
    ...(einbehalten > 0 ? { einbehalten } : {}),
  };
  const jahr = kalender(v.woche).jahr;
  let x: Drache = { ...d, erfahrung: { ...d.erfahrung, [v.disziplin]: Math.min(ERFAHRUNG.max, vorher + erfahrung) } };
  const bisher = s.wettbewerb.ergebnisse.filter((e) => e.drachenId === d.id);
  if (bisher.length === 0) x = mitLebensbuch(x, { woche: s.woche, art: 'ersterStart', text: `Erster Start: ${v.name}, Platz ${platz} von ${feld.length}.`, bezug: v.id });
  if (platz === 1) {
    x = mitLebensbuch({ ...x, titel: [...x.titel, `Sieger ${v.name}, Jahr ${jahr}`] }, { woche: s.woche, art: 'sieg', text: `Sieg: ${v.name}.`, bezug: v.id });
    const siege = bisher.filter((e) => e.platz === 1 && veranstaltung(e.veranstaltungId).disziplin === v.disziplin).length + 1;
    const champion = `Champion ${v.disziplin === 'schau' ? 'Schau' : 'Rennen'}`;
    if (siege >= CHAMPION_SIEGE && !x.titel.includes(champion)) {
      x = mitLebensbuch({ ...x, titel: [...x.titel, champion] }, { woche: s.woche, art: 'titel', text: `Titel: ${champion} (${siege} Siege).` });
    }
  }
  if (quelleP !== 'coach') x = mitBindung(x, x.bindung + bindungsZuwachs(x, lebensphase(x, s.woche), BINDUNG.startSelbst), s.woche).drache;
  // Beim Start zeigt sich manchmal eine beteiligte, noch unbekannte Eigenheit (z. B. Lampenfieber).
  const ohneDiesen: Spielstand = { ...s, wettbewerb: { ...s.wettbewerb, offeneStarts: s.wettbewerb.offeneStarts.filter((o) => o.id !== startId) } };
  const beteiligt = new Set(korridorEinfluesse(ohneDiesen, d, v).map((e) => e.eigenheit).filter((e) => e !== undefined));
  x = deckeZufaelligAuf(x, zufall, ZUWENDUNG.wettbewerbBeobachtung, s.woche, 'beobachtung', (w) => w.art === 'eigenheit' && beteiligt.has(w.id)).drache;
  s = mitDrache(s, x);
  s = {
    ...s,
    gestuet: {
      ...s.gestuet,
      geld: s.gestuet.geld + preisgeld - einbehalten,
      ruf: Math.min(100, Math.max(0, s.gestuet.ruf + rufAenderung)),
    },
    wettbewerb: {
      offeneStarts: s.wettbewerb.offeneStarts.filter((o) => o.id !== startId),
      ergebnisse: [...s.wettbewerb.ergebnisse, ergebnis],
    },
  };
  if (platz === 1) {
    s = schreibeBrief(s, {
      art: 'urkunde', absender: `${ABSENDER.festkomitee} ${v.name}`, betreff: `Urkunde: ${d.rufname} gewinnt`,
      drachenId: d.id, veranstaltungId: v.id,
      text: `Hiermit wird beurkundet, dass ${d.name} bei „${v.name}“ (Jahr ${jahr}) den ersten Platz unter ${feld.length} Teilnehmern errungen hat.`
        + (preisgeld > 0 ? `\n\nDas Preisgeld von ${preisgeld} Gold ist angewiesen${einbehalten > 0 ? ` (abzüglich ${einbehalten} Gold angeschriebenes Nenngeld)` : ''}.` : ''),
    });
  }
  return { stand: s, ergebnis };
}

// ---------------------------------------------------------------- Pokale

/** Siege in einer Disziplin, ab denen ein Drache den Titel „Champion“ trägt. */
export const CHAMPION_SIEGE = 3;

export interface Pokal {
  readonly veranstaltungId: string;
  readonly veranstaltung: string;
  readonly disziplin: Disziplin;
  readonly liga: Liga;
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
      const v = veranstaltung(e.veranstaltungId);
      const platz = e.platz as 1 | 2 | 3;
      return {
        veranstaltungId: v.id, veranstaltung: v.name, disziplin: v.disziplin, liga: v.liga, drachenId: e.drachenId,
        drache: stand.drachen[e.drachenId]?.name ?? e.drachenId, platz, woche: e.woche,
        art: platz === 1 ? 'gold' as const : platz === 2 ? 'silber' as const : 'bronze' as const,
      };
    });
}

function runde(x: number): number {
  return Math.round(x * 10) / 10;
}
