/**
 * Direkte Wertung von Rennen und Zielschießen (ADR 0021): Das Ergebnis des Minispiels ist die Wertung, in der Einheit
 * der Disziplin (`WERTUNG`). Wer das Minispiel nicht Bild für Bild spielt – Gegner, der simulierte Spieler der
 * Proben, der Erwartungswert der Startaussicht (Personal und Assistenzmodus: `wettbewerb-lauf.ts`) –, bekommt sein Ergebnis aus denselben Regeln: Seine Führungsgüte p legt es zwischen
 * zwei simulierte Bezugsläufe seines Drachen auf derselben Aufgabe (`ergebnisBeiP`). Umgekehrt misst der Kern am selben
 * Bezug, wie gut ein selbst geführter Start war (`pAusErgebnis`).
 *
 * Gleich für alle Starter einer Veranstaltung sind die Strecke (`rennstrecke`) bzw. Ziele und Wind (`schiessaufgabe`);
 * der Drache bestimmt Tempo, Ausdauer und Wendigkeit bzw. wie ruhig er zielt und wie kräftig er speit.
 *
 * Die Bezugsläufe sind kurze Simulationen; sie werden je Aufgabe und Drache zwischengespeichert (reine Funktionen,
 * der Speicher ändert kein Ergebnis).
 */
import { type Handhabung, KEINE_HANDHABUNG, RENNFORMAT, RENNLAUF, SCHUSS_PUNKTE } from './daten/minispiele.ts';
import { WERTUNG, type Zielwerte } from './daten/wettbewerb.ts';
import { type Veranstaltung, rennart, rennformatVon, schiessformatVon, zielbahnVon } from './festtage.ts';
import { festerWert } from './grundlagen.ts';
import { type Leistungsbezug, leistungBeiP, pAusLeistung } from './minispiele/fuehrung.ts';
import { type Bezugszeiten, type Fahrwerte, type Strecke, bezugszeiten, erzeugeStrecke } from './minispiele/rennlauf.ts';
import { type Bezugspunkte, bezugspunkte, erzeugeStand, hoechstpunkte } from './minispiele/schiessstand.ts';
import type { Disziplin } from './typen.ts';
import { rundeErgebnis } from './wettbewerb-einheit.ts';
import { type Zielschiessaufgabe, zielfuehrung, zielscheiben, zielwind } from './zielschiessen.ts';

// ---------------------------------------------------------------- Zwischenspeicher

/** Kleiner Speicher für reine Rechnungen (älteste Einträge fallen heraus). */
function speicher<T>(groesse: number): (schluessel: string, rechne: () => T) => T {
  const m = new Map<string, T>();
  return (schluessel, rechne) => {
    const da = m.get(schluessel);
    if (da !== undefined) return da;
    const neu = rechne();
    if (m.size >= groesse) m.delete(m.keys().next().value!);
    m.set(schluessel, neu);
    return neu;
  };
}

const STRECKEN = speicher<Strecke>(64);
const RENNBEZUG = speicher<Bezugszeiten>(2000);
const SCHIESSBEZUG = speicher<Bezugspunkte>(2000);

// ---------------------------------------------------------------- Aufgaben

/** Seed (32 Bit) zu einem Schlüssel: fest je Spiel. */
export function aufgabenSeed(seed: number, schluessel: string): number {
  return Math.floor(festerWert(seed, schluessel) * 4294967296) >>> 0;
}

/**
 * Strecke eines Rennens: für alle Starter gleich. Flug- und Bodenrennen desselben Festtags und derselben Liga teilen
 * Länge und Ideallinie; am Boden liegt statt der Tore Gelände (ADR 0044).
 */
export function rennstrecke(seed: number, v: Pick<Veranstaltung, 'id' | 'strecke' | 'rennklasse' | 'festtag' | 'liga' | 'rennformat'>): Strecke {
  const { strecke, rennklasse } = rennart(v);
  const format = rennformatVon(v);
  const schluessel = `strecke:${v.festtag}:${v.liga}:${strecke}`;
  return STRECKEN(`${seed}|${schluessel}|${format}|${rennklasse}`, () => erzeugeStrecke(aufgabenSeed(seed, schluessel), strecke, RENNFORMAT[format].schrittmacher, rennklasse, RENNFORMAT[format].hilfen));
}

/**
 * Aufgabe des Zielschießens für einen Drachen: Ziele und Wind der Veranstaltung, die Führung aus seinen Werten und der
 * Handhabung seiner Meistertechnik.
 */
export function schiessaufgabe(
  seed: number, v: Pick<Veranstaltung, 'id' | 'zielbahn' | 'woche' | 'schiessformat'>, werte: Zielwerte, handhabung: Handhabung = KEINE_HANDHABUNG,
): Zielschiessaufgabe {
  const format = schiessformatVon(v);
  return {
    bahn: zielbahnVon(v), schiessformat: format, aufstellung: 'nacheinander', ziele: zielscheiben(seed, v), wind: zielwind(seed, v),
    fuehrung: zielfuehrung(werte, handhabung),
  };
}

// ---------------------------------------------------------------- Bezugsläufe

/** Bezugszeiten eines Drachen (Fahrwerte) auf der Strecke einer Veranstaltung. */
export function rennbezug(seed: number, v: Veranstaltung, fw: Fahrwerte): Bezugszeiten {
  const s = rennstrecke(seed, v);
  return RENNBEZUG(`${seed}|${v.festtag}|${v.liga}|${s.profil}|${JSON.stringify(fw)}`, () => bezugszeiten(s, fw));
}

/** Bezugspunkte eines Drachen auf einer Aufgabe; `standSeed` legt das Wackeln seiner Hand fest. */
export function schiessbezug(aufgabe: Zielschiessaufgabe, standSeed: number): Bezugspunkte {
  return SCHIESSBEZUG(`${standSeed}|${JSON.stringify(aufgabe)}`, () => bezugspunkte(erzeugeStand(aufgabe, standSeed)));
}

/** Bezug als Leistung (größer = besser): Rennzeiten mit umgekehrtem Vorzeichen, Punkte wie sie sind. */
export function alsLeistung(disziplin: Disziplin, bezug: Bezugszeiten | Bezugspunkte): Leistungsbezug {
  const r = WERTUNG[disziplin].richtung;
  return { null: r * bezug.null, sauber: r * bezug.sauber, ideal: r * bezug.ideal };
}

/** Ergebnis bei einer Führungsgüte p, in der Einheit der Disziplin und auf ihre Stellen gerundet. */
export function ergebnisBeiP(disziplin: Disziplin, bezug: Leistungsbezug, p: number): number {
  return rundeErgebnis(disziplin, WERTUNG[disziplin].richtung * leistungBeiP(p, bezug));
}

/** Führungsgüte p eines Ergebnisses, gemessen am Bezug desselben Drachen. */
export function pAusErgebnis(disziplin: Disziplin, bezug: Leistungsbezug, ergebnis: number): number {
  return pAusLeistung(WERTUNG[disziplin].richtung * ergebnis, bezug);
}

// ---------------------------------------------------------------- Gültigkeit

/** Grund, warum eine Rennzeit aus dem Minispiel nicht stimmen kann, sonst `null`. */
export function pruefeRennzeit(zeit: number, bezug: Bezugszeiten): string | null {
  if (!Number.isFinite(zeit) || zeit <= 0) return 'Die Rennzeit fehlt.';
  // Schneller als der beste Lauf geht nur knapp; deutlich schneller ist kein Lauf dieses Drachen.
  if (zeit < bezug.ideal * RENNLAUF.zuSchnell) return 'Diese Rennzeit ist zu schnell für diesen Drachen.';
  return null;
}

/** Grund, warum Punkte aus dem Minispiel nicht stimmen können, sonst `null`. */
export function pruefePunkte(punkte: number, aufgabe: Zielschiessaufgabe): string | null {
  if (!Number.isInteger(punkte) || punkte < 0) return 'Die Punkte müssen eine ganze Zahl ab 0 sein.';
  // In der Meisterschaft kann ein Stechschuss im Finalduell bis zu einen Ring-Volltreffer zusätzlich bringen.
  const max = hoechstpunkte(aufgabe) + (aufgabe.schiessformat === 'meisterschaft' ? SCHUSS_PUNKTE.ringe : 0);
  if (punkte > max) return 'Mehr Punkte, als die Ziele hergeben.';
  return null;
}
