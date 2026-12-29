/**
 * Rennen-Minispiel – reine Logik ohne DOM: Strecke, Flugphysik, Piloten und Bezugsläufe (ADR 0021).
 *
 * Seitenansicht, der Drache fliegt nach rechts durch Tore. Der Spieler steuert die Höhe, teilt seine Ausdauer für
 * Sprints ein und nutzt Thermik (Energie) und den Windschatten des Schrittmachers. Der Schrittmacher fliegt schneller
 * als das eigene Reisetempo und startet mit Vorsprung: Wer ihn per Sprint einholt, wird im Windschatten ohne Energie
 * mitgezogen (Sprint dort halb so teuer). Leert sich die Energie beim Sprint, ist der Drache kurz erschöpft (langsam,
 * kein Windschatten). Verpasste Tore kosten Strafzeit.
 *
 * **Die Zeit ist die Wertung** (ADR 0021): Alle Starter einer Veranstaltung fliegen dieselbe Strecke (`erzeugeStrecke`
 * aus dem Seed der Veranstaltung und dem Streckenprofil). Der Drache bestimmt das Tempo:
 * - Grundtempo (Reise- und Sprinttempo) aus dem Rennwert (`fahrwerte`, `RENNLAUF.bezugsTempo`)
 * - Wendigkeit → Steigrate und Ansprechverhalten (zählt bei großen Höhensprüngen, also am Bergpass)
 * - Ausdauer → Energievorrat und Erholung (am Boden zu einem Teil Panzerung: sie schont im Geröll)
 *
 * Das Bodenrennen (ADR 0017, 0044) steuert sich gleich, kennt aber keine Tore: Der Drache läuft einen Geröllhang
 * entlang (oben = hangauf) und wählt seine Linie. Eine brockenfreie Gasse führt durch; Felsbrocken lassen ihn kurz
 * stolpern (Wendigkeit verkürzt es), loses Geröll bremst (Panzerung dämpft es), feste Felsplatten geben Tempo, und
 * statt Thermik wärmen Sonnensteine (ohne Auftrieb). Statt Windschatten hilft die Spur des Schrittmachers. Kulisse und
 * Benennung wechselt die App.
 *
 * Personal und Assistenzmodus fliegen den ganzen Lauf mit einem Piloten ihrer Güte (`erzeugeCoachPilot`, ADR 0067).
 * Gegner fliegen nicht Bild für Bild: Ihre Zeit liegt nach ihrer Führungsgüte zwischen
 * zwei simulierten Bezugsläufen ihres Drachen auf derselben Strecke (`bezugszeiten`): sauber ohne Taktik und
 * bestmöglich.
 *
 * **Ohne Schrittmacher** (`Strecke.schrittmacher`, Renn-Proben in Abenteuern) gibt es keinen Windschatten: Der Drache
 * teilt seine Ausdauer allein ein, und auch die Bezugsläufe fliegen so.
 */
import { erzeugeZufall, type Zufall } from '../../zufall.ts';
import type { AttributId } from '../../genetik/typen.ts';
import {
  BODENLAUF, BODENSTRECKEN, type BodenstreckeDef, COACH_PILOT, FAHRWERTE, GEGNER_PILOT, type Handhabung, KEINE_HANDHABUNG, type PilotArt, type PilotProfil, RENNLAUF, RENN_PILOTEN, RENNSTRECKEN, RENN_WELT_HOEHE, SCHRITTMACHER, STRECKENHILFEN, type Schrittmacher, type Streckenhilfen,
} from '../daten/minispiele.ts';
import type { Rennklasse, Streckenprofil } from '../typen.ts';
import { type Leistungswerte, P_SAUBER, auf01, wert } from './fuehrung.ts';

// ------------------------------------------------------------------ Fahrwerte

export interface Fahrwerte {
  /** Reisetempo in px/s. */
  reise: number;
  sprint: number;
  /** Höchste Steig-/Sinkrate in px/s. */
  steig: number;
  /** Vertikale Beschleunigung in px/s². */
  beschl: number;
  energieMax: number;
  /** Erholung in Energie/s ohne Sprint. */
  erholung: number;
  /** Verbrauch in Energie/s beim Sprint. */
  sprintKosten: number;
  /** Auftrieb in der Thermik (px/s nach oben); am Boden 0. */
  auftrieb: number;
  /**
   * Sog im Windschatten: Faktor auf das Tempo des Schrittmachers, mit dem der Windschatten den Drachen zieht (1 ohne
   * Meistertechnik; darüber rückt er dicht an den Schrittmacher heran).
   */
  sog: number;
  /** Tempo-Faktor im losen Geröll (Bodenrennen; Panzerung dämpft den Verlust). */
  geroell: number;
  /** So lange (s) bremst ein gestreifter Felsbrocken (Bodenrennen; Wendigkeit verkürzt es). */
  stolperDauer: number;
}

/** Was je Rennklasse die Ausdauer trägt (Werte 0–100) und ob die Thermik hebt. */
const ANTRIEB: Readonly<Record<Rennklasse, (werte: Leistungswerte) => { ausdauer: number; auftrieb: number }>> = {
  flug: (w) => ({ ausdauer: wert(w, 'ausdauer'), auftrieb: RENNLAUF.thermikAuftrieb }),
  boden: (w) => ({ ausdauer: FAHRWERTE.bodenAusdauer.ausdauer * wert(w, 'ausdauer') + FAHRWERTE.bodenAusdauer.panzerung * wert(w, 'panzerung'), auftrieb: 0 }),
};

/** Die Werte, die je Rennklasse das Fahrverhalten tragen, neben dem Grundtempo (Anleitung, Entwicklerseite). */
export const RENN_EIGENSCHAFTEN: Readonly<Record<Rennklasse, readonly AttributId[]>> = {
  flug: ['geschwindigkeit', 'wendigkeit', 'ausdauer'],
  boden: ['geschwindigkeit', 'staerke', 'wendigkeit', 'ausdauer', 'panzerung'],
};

/** Reisetempo (px/s) aus dem Rennwert: bezugsTempo · (Rennwert / bezugsWert) ^ exponent. */
export function grundtempo(rennwert: number): number {
  const r = RENNLAUF;
  return r.bezugsTempo * (Math.max(1, rennwert) / r.bezugsWert) ** r.exponent;
}

/**
 * Fahrwerte eines Drachen: das Tempo aus dem Rennwert (`grundtempo`), Steigen aus der Wendigkeit, Energie aus der
 * Ausdauer (am Boden mit Panzerung). Meistertechniken ändern die Handhabung (Sog im Windschatten, Sprintkosten,
 * ADR 0022).
 */
export function fahrwerte(werte: Leistungswerte, rennwert: number, rennklasse: Rennklasse, handhabung: Handhabung = KEINE_HANDHABUNG): Fahrwerte {
  const { ausdauer: a, auftrieb } = ANTRIEB[rennklasse](werte);
  const w = wert(werte, 'wendigkeit');
  const reise = grundtempo(rennwert);
  const f = FAHRWERTE;
  return {
    reise,
    sprint: reise * RENNLAUF.sprintFaktor,
    steig: f.steig.grund + f.steig.je * w,
    beschl: f.beschl.grund + f.beschl.je * w,
    energieMax: f.energieMax.grund + f.energieMax.je * a,
    erholung: f.erholung.grund + f.erholung.je * a,
    sprintKosten: f.sprintKosten * handhabung.sprintKosten,
    auftrieb,
    sog: handhabung.sog,
    geroell: 1 - BODENLAUF.geroellVerlust * (1 - BODENLAUF.panzerDaempfung * auf01(wert(werte, 'panzerung') / 100)),
    stolperDauer: BODENLAUF.stolperDauer[0] + (BODENLAUF.stolperDauer[1] - BODENLAUF.stolperDauer[0]) * auf01(w / 100),
  };
}

// ------------------------------------------------------------------ Strecke

export interface Tor {
  x: number;
  /** Mitte der Lücke (y). */
  mitte: number;
  luecke: number;
}

/** Ein Wegpunkt der Ideallinie: im Flug die Tormitte, am Boden die Mitte der brockenfreien Gasse. */
export interface Wegpunkt {
  x: number;
  mitte: number;
}

/** Ein Felsbrocken am Boden (Mittelpunkt und Halbmesser). */
export interface Brocken {
  x: number;
  y: number;
  r: number;
}

/** Ein Feld am Boden (Ellipse in diesem Rechteck): loses Geröll oder eine feste Felsplatte. */
export interface Feld {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface Thermik {
  x0: number;
  x1: number;
  mitte: number;
  hoehe: number;
}

export interface Strecke {
  readonly profil: Streckenprofil;
  readonly rennklasse: Rennklasse;
  readonly laenge: number;
  /** Tore (nur im Flug). */
  readonly tore: readonly Tor[];
  /** Wegpunkte der Ideallinie (`linienHoehe`): im Flug die Tore, am Boden die Gasse. */
  readonly linie: readonly Wegpunkt[];
  /** Gelände am Boden (im Flug leer); nach x sortiert. */
  readonly brocken: readonly Brocken[];
  readonly geroell: readonly Feld[];
  readonly platten: readonly Feld[];
  /** Thermiken im Flug, Sonnensteine am Boden; leer bei einer Strecke ohne Hilfen (`hilfen`). */
  readonly thermiken: readonly Thermik[];
  /** Hat die Strecke Thermik bzw. Sonnensteine (Wettbewerb, die meisten Proben) oder nicht (Nebelschlucht, Q2)? */
  readonly hilfen: Streckenhilfen;
  readonly startY: number;
  /** Fliegt ein Schrittmacher mit, dessen Windschatten zieht (Wettbewerb), oder fliegt der Drache allein (Probe)? */
  readonly schrittmacher: Schrittmacher;
}

/**
 * Erzeugt die Strecke einer Veranstaltung: für alle Starter gleich, Länge und Wegpunkte nach dem Profil. Im Flug sind
 * die Wegpunkte Tore; am Boden die Mitte der brockenfreien Gasse, um die das Gelände (`BODENSTRECKEN`) liegt.
 */
export function erzeugeStrecke(
  seed: number, profil: Streckenprofil, schrittmacher: Schrittmacher, rennklasse: Rennklasse, hilfen: Streckenhilfen,
): Strecke {
  const z = erzeugeZufall(seed ^ 0x2e11);
  const def = RENNSTRECKEN[profil];
  const v = RENNLAUF.bezugsTempo;
  const laenge = v * def.dauer;
  const startY = RENN_WELT_HOEHE / 2;
  const linie: Wegpunkt[] = [];
  let x = v * 3;
  let y = startY;
  while (x < laenge - v * 1.5) {
    const sprung = (z.zahl() * 2 - 1) * def.torSprung;
    // Lücke vollständig zwischen Decke und Boden
    const rand = RENNLAUF.torLuecke / 2 + 15;
    y = Math.max(RENNLAUF.decke + rand, Math.min(RENNLAUF.boden - rand, y + sprung));
    linie.push({ x, mitte: y });
    x += v * zwischen(z, def.torAbstand[0], def.torAbstand[1]);
  }
  const vorlaeufig = { linie, startY };
  const thermiken: Thermik[] = [];
  const anzahl = STRECKENHILFEN[hilfen].hilfen ? def.thermiken : 0;
  for (let i = 0; i < anzahl; i++) {
    // gleichmäßig verteilt, mit etwas Zufall; mal auf der Ideallinie, mal abseits
    const anteil = (i + 0.5 + (z.zahl() - 0.5) * 0.6) / anzahl;
    const mitteX = laenge * (0.08 + 0.84 * anteil);
    const breite = v * zwischen(z, 1.0, 1.5);
    const hoehe = linienHoehe(vorlaeufig, mitteX);
    const mitte = Math.max(130, Math.min(RENN_WELT_HOEHE - 130, hoehe + (z.zahl() * 2 - 1) * 170));
    thermiken.push({ x0: mitteX - breite / 2, x1: mitteX + breite / 2, mitte, hoehe: RENNLAUF.thermikHoehe });
  }
  const basis = { profil, rennklasse, laenge, linie, thermiken, hilfen, startY, schrittmacher };
  switch (rennklasse) {
    case 'flug':
      return { ...basis, tore: linie.map((p) => ({ x: p.x, mitte: p.mitte, luecke: RENNLAUF.torLuecke })), brocken: [], geroell: [], platten: [] };
    case 'boden':
      return { ...basis, tore: [], ...bodengelaende(erzeugeZufall(seed ^ 0xb0de), BODENSTRECKEN[profil], linie, thermiken, startY, laenge) };
    default: return rennklasse satisfies never;
  }
}

/**
 * Gelände am Boden (ADR 0044): je Abschnitt zwischen zwei Wegpunkten einige Brocken außerhalb der Gasse und abseits
 * der Sonnensteine (samt Weg dorthin), dazu mit einer Chance ein Geröllfeld und eine Felsplatte, auf oder neben der
 * Ideallinie. So bleibt immer eine durchgängige brockenfreie Linie.
 */
function bodengelaende(
  z: Zufall, def: BodenstreckeDef, linie: readonly Wegpunkt[], thermiken: readonly Thermik[], startY: number, laenge: number,
): { brocken: Brocken[]; geroell: Feld[]; platten: Feld[] } {
  const v = RENNLAUF.bezugsTempo;
  const b = BODENLAUF;
  const weg = { linie, startY };
  const brocken: Brocken[] = [];
  const geroell: Feld[] = [];
  const platten: Feld[] = [];
  const frei = (bx: number, by: number, r: number): boolean => {
    if (Math.abs(by - linienHoehe(weg, bx)) < b.gasse + r) return false;
    for (const t of thermiken) {
      // Sonnenstein und der Weg von der Linie dorthin (eine Sekunde davor bis zu seinem Ende)
      if (bx < t.x0 - v - r || bx > t.x1 + r) continue;
      const lo = Math.min(t.mitte - t.hoehe / 2, linienHoehe(weg, bx)) - b.sonnensteinFrei - r;
      const hi = Math.max(t.mitte + t.hoehe / 2, linienHoehe(weg, bx)) + b.sonnensteinFrei + r;
      if (by > lo && by < hi) return false;
    }
    return by - r > RENNLAUF.decke && by + r < RENNLAUF.boden;
  };
  const punkte = [{ x: v * 1.5, mitte: startY }, ...linie, { x: laenge - v * 0.5, mitte: linie.at(-1)?.mitte ?? startY }];
  for (let i = 0; i + 1 < punkte.length; i++) {
    const x0 = punkte[i]!.x;
    const x1 = punkte[i + 1]!.x;
    const n = z.ganzzahl(def.brocken[0], def.brocken[1]);
    for (let k = 0; k < n; k++) {
      for (let versuch = 0; versuch < 12; versuch++) {
        const r = zwischen(z, b.brockenRadius[0], b.brockenRadius[1]);
        const bx = zwischen(z, x0, x1);
        const by = zwischen(z, RENNLAUF.decke, RENNLAUF.boden);
        if (frei(bx, by, r)) { brocken.push({ x: bx, y: by, r }); break; }
      }
    }
    const feld = (laengeS: readonly [number, number], hoehe: number, aufLinie: boolean): Feld => {
      const l = v * zwischen(z, laengeS[0], laengeS[1]);
      const fx0 = zwischen(z, x0, Math.max(x0, x1 - l));
      const mitte = linienHoehe(weg, fx0 + l / 2) + (aufLinie ? 0 : (z.chance(0.5) ? 1 : -1) * (b.gasse + hoehe / 2));
      const m = Math.max(b.feldOben + hoehe / 2, Math.min(RENNLAUF.boden - hoehe / 2, mitte));
      return { x0: fx0, x1: fx0 + l, y0: m - hoehe / 2, y1: m + hoehe / 2 };
    };
    if (z.chance(def.geroell)) geroell.push(feld(def.geroellLaenge, zwischen(z, def.geroellHoehe[0], def.geroellHoehe[1]), z.chance(def.geroellAufLinie)));
    if (z.chance(def.platten)) platten.push(feld(def.plattenLaenge, b.gasse * 1.3, z.chance(def.plattenAufLinie)));
  }
  brocken.sort((p, q) => p.x - q.x);
  return { brocken, geroell, platten };
}

function zwischen(z: Zufall, a: number, b: number): number {
  return a + (b - a) * z.zahl();
}

/** Ideallinie durch die Wegpunkte (Tormitten bzw. Gasse; weich interpoliert). */
export function linienHoehe(strecke: Pick<Strecke, 'linie' | 'startY'>, x: number): number {
  let vorX = 0;
  let vorY = strecke.startY;
  for (const t of strecke.linie) {
    if (x <= t.x) {
      const u = auf01((x - vorX) / Math.max(1, t.x - vorX));
      const glatt = u * u * (3 - 2 * u);
      return vorY + (t.mitte - vorY) * glatt;
    }
    vorX = t.x;
    vorY = t.mitte;
  }
  return vorY;
}

/**
 * Liegt der Punkt in einem der Felder? Ein Feld ist die Ellipse in seinem Rechteck – so, wie Geröll und Felsplatte
 * gemalt sind („was man sieht, wird gewertet“).
 */
export function feldAn(felder: readonly Feld[], x: number, y: number): Feld | null {
  for (const f of felder) {
    const u = (2 * x - f.x0 - f.x1) / Math.max(1e-9, f.x1 - f.x0);
    const v = (2 * y - f.y0 - f.y1) / Math.max(1e-9, f.y1 - f.y0);
    if (u * u + v * v <= 1) return f;
  }
  return null;
}

/** Nächster Wegpunkt der Ideallinie hinter `x` (oder keiner). */
export function naechsterWegpunkt(s: Pick<Strecke, 'linie'>, x: number): Wegpunkt | undefined {
  return s.linie.find((p) => p.x > x);
}

export function thermikAn(strecke: Strecke, x: number, y: number): Thermik | null {
  for (const t of strecke.thermiken) {
    if (x >= t.x0 && x <= t.x1 && Math.abs(y - t.mitte) <= t.hoehe / 2) return t;
  }
  return null;
}

/** Tempo des Schrittmachers: etwas schneller als das eigene Reisetempo. */
export function rivaleTempo(fw: Fahrwerte): number {
  return fw.reise * RENNLAUF.rivaleFaktor;
}

// ------------------------------------------------------------------ Zustand und Physik

export type TorErgebnis = 'durch' | 'verpasst';

export interface RennZustand {
  t: number;
  x: number;
  y: number;
  vy: number;
  tempo: number;
  energie: number;
  erschoepftBis: number;
  rivaleX: number;
  naechstesTor: number;
  tore: readonly TorErgebnis[];
  sprintet: boolean;
  windschatten: boolean;
  thermik: boolean;
  erschoepft: boolean;
  /** Bodenrennen: bis wann ein gestreifter Brocken bremst, welche Brocken gestreift sind (Indizes), Feld unter dem Drachen. */
  stolperBis: number;
  gestreift: readonly number[];
  geroell: boolean;
  platte: boolean;
  /** Aufsummierte Zeiten für die Auswertung. */
  zeitSprint: number;
  zeitWindschatten: number;
  zeitThermik: number;
  zeitGeroell: number;
  zeitPlatte: number;
  fertig: boolean;
  /** Ankunftszeit ohne Strafen (s), sobald fertig. */
  zielzeit: number | null;
}

export interface RennEingabe {
  hoch: boolean;
  runter: boolean;
  sprint: boolean;
  /** Zielhöhe (Maus/Touch); hat Vorrang vor hoch/runter. */
  zielY: number | null;
}

/** Wie schnell der Drache auf eine Zielhöhe einschwenkt: Steigrate je Einheit Abstand. */
const HOEHENREGLER = 5;

/** Zielhöhe, bei der er mit diesem Anteil seiner Steigrate sinkt (+1) oder steigt (−1): für stufenlose Steuerung. */
export const hoehenziel = (z: RennZustand, fw: Fahrwerte, anteil: number): number => z.y + (anteil * fw.steig) / HOEHENREGLER;

export const KEINE_EINGABE: RennEingabe = { hoch: false, runter: false, sprint: false, zielY: null };

/**
 * Starthöhe des i-ten Gegners im Feld (0, 1, 2 …): abwechselnd über und unter der Starthöhe, je Paar um
 * `GEGNER_PILOT.startStaffel` weiter außen, innerhalb von Decke und Boden. Der eigene Drache startet auf `startY`.
 */
export function gegnerStartY(strecke: Pick<Strecke, 'startY'>, i: number): number {
  const versatz = (Math.floor(i / 2) + 1) * GEGNER_PILOT.startStaffel * (i % 2 === 0 ? -1 : 1);
  return begrenze(strecke.startY + versatz, RENNLAUF.decke, RENNLAUF.boden);
}

export function startZustand(strecke: Strecke, fw: Fahrwerte, y: number = strecke.startY): RennZustand {
  return {
    t: 0, x: 0, y, vy: 0, tempo: fw.reise, energie: fw.energieMax, erschoepftBis: 0,
    rivaleX: fw.reise * RENNLAUF.rivaleVorsprung, naechstesTor: 0, tore: [],
    sprintet: false, windschatten: false, thermik: false, erschoepft: false,
    stolperBis: 0, gestreift: [], geroell: false, platte: false,
    zeitSprint: 0, zeitWindschatten: 0, zeitThermik: 0, zeitGeroell: 0, zeitPlatte: 0, fertig: false, zielzeit: null,
  };
}

const begrenze = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

/** Höhe des Schrittmachers (er fliegt die Ideallinie). */
export function rivaleY(s: Strecke, z: RennZustand): number {
  return linienHoehe(s, z.rivaleX);
}

/** Bereich des Windschattens hinter dem Schrittmacher (px), nach dem Reisetempo des Drachen. */
export function windschattenBereich(fw: Fahrwerte): readonly [number, number] {
  const [von, bis] = RENNLAUF.windschattenAbstand;
  return [von * fw.reise, bis * fw.reise];
}

/** Liegt der Drache im Windschatten-Bereich hinter dem Schrittmacher? Ohne Schrittmacher nie. */
export function imWindschatten(s: Strecke, z: RennZustand, fw: Fahrwerte): boolean {
  if (!SCHRITTMACHER[s.schrittmacher].windschatten) return false;
  const dx = z.rivaleX - z.x;
  const [von, bis] = windschattenBereich(fw);
  return dx >= von && dx <= bis && Math.abs(rivaleY(s, z) - z.y) <= RENNLAUF.windschattenDy;
}

/** Index des ersten Brockens mit x ≥ `x` (Brocken sind nach x sortiert). */
function ersterBrockenAb(brocken: readonly Brocken[], x: number): number {
  let lo = 0;
  let hi = brocken.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (brocken[m]!.x < x) lo = m + 1;
    else hi = m;
  }
  return lo;
}

/** Ein Simulationsschritt (rein: liefert einen neuen Zustand). */
export function schritt(z: RennZustand, e: RennEingabe, s: Strecke, fw: Fahrwerte, dt: number = RENNLAUF.dt): RennZustand {
  if (z.fertig) return z;
  const t = z.t + dt;
  const erschoepft = z.t < z.erschoepftBis;

  // Höhe
  const sollVy =
    e.zielY !== null
      ? begrenze((e.zielY - z.y) * HOEHENREGLER, -fw.steig, fw.steig)
      : ((e.runter ? 1 : 0) - (e.hoch ? 1 : 0)) * fw.steig;
  const maxDv = fw.beschl * dt;
  let vy = z.vy + begrenze(sollVy - z.vy, -maxDv, maxDv);
  const thermik = thermikAn(s, z.x, z.y) !== null;
  let y = z.y + (vy - (thermik ? fw.auftrieb : 0)) * dt;
  if (y < RENNLAUF.decke || y > RENNLAUF.boden) {
    y = begrenze(y, RENNLAUF.decke, RENNLAUF.boden);
    vy = 0;
  }

  // Windschatten hinter dem Schrittmacher (nicht, wenn erschöpft)
  const windschatten = !erschoepft && imWindschatten(s, z, fw);

  // Sprint und Tempo; im Windschatten wird der Drache mitgezogen
  const sprintet = e.sprint && !erschoepft && z.energie > 0;
  let soll = erschoepft ? fw.reise * RENNLAUF.erschoepftFaktor : sprintet ? fw.sprint : fw.reise;
  if (windschatten) soll = Math.max(soll, rivaleTempo(fw) * fw.sog);

  // Gelände am Boden: Geröll bremst, Felsplatten tragen, ein Brocken lässt kurz stolpern (je Brocken einmal)
  const geroell = feldAn(s.geroell, z.x, z.y) !== null;
  const platte = !geroell && feldAn(s.platten, z.x, z.y) !== null;
  if (geroell) soll *= fw.geroell;
  if (platte) soll *= 1 + BODENLAUF.plattenBonus;
  let gestreift = z.gestreift;
  let stolperBis = z.stolperBis;
  let tempoVorher = z.tempo;
  for (let i = ersterBrockenAb(s.brocken, z.x - BODENLAUF.brockenRadius[1] - BODENLAUF.koerper); i < s.brocken.length; i++) {
    const b = s.brocken[i]!;
    if (b.x - b.r - BODENLAUF.koerper > z.x) break;
    if (gestreift.includes(i) || Math.hypot(b.x - z.x, b.y - z.y) > b.r + BODENLAUF.koerper) continue;
    gestreift = [...gestreift, i];
    stolperBis = t + fw.stolperDauer;
    tempoVorher *= BODENLAUF.stolperFaktor;
  }
  if (t < stolperBis) soll = Math.min(soll, fw.reise * BODENLAUF.stolperFaktor);
  const tempo = tempoVorher + (soll - tempoVorher) * Math.min(1, dt * RENNLAUF.tempoAnpassung);

  // Energie
  let energie = z.energie;
  if (sprintet) energie -= fw.sprintKosten * (windschatten ? RENNLAUF.windschattenSprintKosten : 1) * dt;
  else energie += fw.erholung * dt;
  if (thermik) energie += RENNLAUF.thermikErholung * dt;
  energie = begrenze(energie, 0, fw.energieMax);
  const erschoepftBis = sprintet && energie <= 0 ? t + RENNLAUF.erschoepfungsDauer : z.erschoepftBis;

  // Vorwärts, Tore, Ziel
  const x = z.x + tempo * dt;
  let naechstesTor = z.naechstesTor;
  let tore = z.tore;
  while (naechstesTor < s.tore.length && s.tore[naechstesTor]!.x <= x) {
    const tor = s.tore[naechstesTor]!;
    const anteil = (tor.x - z.x) / Math.max(1e-9, x - z.x);
    const yDurch = z.y + (y - z.y) * anteil;
    tore = [...tore, Math.abs(yDurch - tor.mitte) <= tor.luecke / 2 ? 'durch' : 'verpasst'];
    naechstesTor++;
  }
  const fertig = x >= s.laenge;
  const zielzeit = fertig ? z.t + (s.laenge - z.x) / Math.max(1e-9, tempo) : null;

  return {
    t, x, y, vy, tempo, energie, erschoepftBis,
    rivaleX: z.rivaleX + rivaleTempo(fw) * dt,
    naechstesTor, tore, sprintet, windschatten, thermik,
    erschoepft: t < erschoepftBis,
    stolperBis, gestreift, geroell, platte,
    zeitSprint: z.zeitSprint + (sprintet ? dt : 0),
    zeitWindschatten: z.zeitWindschatten + (windschatten ? dt : 0),
    zeitThermik: z.zeitThermik + (thermik ? dt : 0),
    zeitGeroell: z.zeitGeroell + (geroell ? dt : 0),
    zeitPlatte: z.zeitPlatte + (platte ? dt : 0),
    fertig, zielzeit,
  };
}

export function verpassteTore(z: Pick<RennZustand, 'tore'>): number {
  return z.tore.filter((t) => t === 'verpasst').length;
}

/** Rennzeit: Ankunft plus Strafzeit für verpasste Tore, auf Hundertstel gerundet – genau sie steht in der Rangliste. */
export function rennzeit(z: Pick<RennZustand, 'zielzeit' | 't' | 'tore'>): number {
  return Math.round(((z.zielzeit ?? z.t) + RENNLAUF.torStrafe * verpassteTore(z)) * 100) / 100;
}

// ------------------------------------------------------------------ Piloten (Bezugsläufe, Testmodus)

export type Pilot = (z: RennZustand) => RennEingabe;

export type { PilotArt };

/**
 * Erzeugt einen simulierten Piloten.
 * - `ideal`: bestmöglicher Lauf – holt den Schrittmacher ein, bleibt im Windschatten (ohne Schrittmacher: sprintet,
 *   solange genug Energie bleibt), nimmt Thermik bei Bedarf, vermeidet Erschöpfung und spurtet am Ende.
 * - `sauber`: alle Tore, nie Sprint.
 * - `gut` / `mittel` / `schwach`: Testmodus mit Ungenauigkeit und schlechterer Taktik.
 * - `dauersprint`: sprintet immer (läuft in die Erschöpfung).
 */
export function erzeugePilot(art: PilotArt, s: Strecke, fw: Fahrwerte, seed = 1): Pilot {
  return pilotAusProfil(RENN_PILOTEN[art], s, fw, erzeugeZufall(seed ^ 0x9117));
}

function pilotAusProfil(profil: PilotProfil, s: Strecke, fw: Fahrwerte, z: Zufall): Pilot {
  let sprintModus = false;
  let versatz = 0;

  return (zustand) => {
    // Zielhöhe: Ideallinie etwas voraus; bei Bedarf eine Thermik anfliegen
    let zielY = linienHoehe(s, zustand.x + fw.reise * profil.vorschau);
    if (profil.thermik && zustand.energie < fw.energieMax * 0.6) {
      const th = s.thermiken.find((t) => zustand.x >= t.x0 - fw.reise * 0.9 && zustand.x <= t.x1 - fw.reise * 0.2);
      const tor = naechsterWegpunkt(s, zustand.x);
      // nur, wenn der nächste Wegpunkt danach sicher erreichbar ist
      if (th && (!tor || (tor.x - th.x1) / fw.reise > Math.abs(th.mitte - tor.mitte) / fw.steig + 0.5)) zielY = th.mitte;
    }
    if (profil.rauschen > 0) {
      versatz = versatz * 0.97 + z.gauss() * profil.rauschen * 0.12;
      zielY += versatz;
    }

    const anteil = zustand.energie / fw.energieMax;
    let sprint: boolean;
    if (profil.taktik) {
      // Schrittmacher einholen, im Windschatten bleiben, Erschöpfung vermeiden; allein: die Ausdauer stetig in
      // Sprints umsetzen, ohne je erschöpft zu sein (volle Energie erholt sich nicht weiter)
      const aufholen = SCHRITTMACHER[s.schrittmacher].windschatten ? zustand.rivaleX - zustand.x > windschattenBereich(fw)[1] - 20 : true;
      sprint = !zustand.erschoepft && aufholen && anteil > 0.12;
    } else {
      // einfache Hysterese
      if (anteil >= profil.sprintAb) sprintModus = true;
      if (anteil <= profil.sprintBis || zustand.erschoepft) sprintModus = false;
      sprint = sprintModus;
    }
    if (profil.endspurt && !zustand.erschoepft) {
      const rest = s.laenge - zustand.x;
      if (zustand.energie >= (rest / fw.sprint) * fw.sprintKosten) sprint = true;
    }
    return { hoch: false, runter: false, sprint, zielY: begrenze(zielY, RENNLAUF.decke, RENNLAUF.boden) };
  };
}

/**
 * Pilot der Führungsgüte `p` (Personal, Assistenzmodus; ADR 0067): deterministisch aus Güte und Seed. Je besser
 * geführt, desto mehr von der Sprintzeit des besten Laufs nutzt er (`COACH_PILOT`).
 */
export function erzeugeCoachPilot(p: number, s: Strecke, fw: Fahrwerte, seed: number): Pilot {
  const c = COACH_PILOT;
  const taktik = auf01((p - P_SAUBER) / (1 - P_SAUBER));
  const schwaeche = auf01((P_SAUBER - p) / P_SAUBER);
  const profil: PilotProfil = {
    ...RENN_PILOTEN.ideal, vorschau: c.vorschau * (1 - schwaeche), rauschen: c.rauschen * (1 - taktik) + c.schwach * schwaeche,
    thermik: taktik >= c.thermikAb,
  };
  const steuern = pilotAusProfil(profil, s, fw, erzeugeZufall(seed ^ 0xc0ac));
  if (taktik >= 1) return steuern;
  const { vorlauf, sprint } = c.einteilung[s.schrittmacher];
  const sprintzeit = taktik > 0 ? taktik ** sprint * simuliere(s, fw, erzeugePilot('ideal', s, fw)).zeitSprint : 0;
  return (z) => {
    const e = steuern(z);
    const frei = z.zeitSprint < sprintzeit * Math.min(1, z.x / s.laenge + vorlauf);
    return frei ? e : { ...e, sprint: false };
  };
}

/**
 * Breite des Feldes um die Ideallinie an der Stelle `x` (px, Abstand der äußersten Bahn): eng an den Wegpunkten,
 * dazwischen und nach dem letzten weit.
 */
function feldbreite(s: Pick<Strecke, 'linie'>, x: number): number {
  const { eng, weit } = GEGNER_PILOT.abstand;
  let vorX = 0;
  for (const p of s.linie) {
    if (x <= p.x) return eng + (weit - eng) * Math.sin(Math.PI * auf01((x - vorX) / Math.max(1, p.x - vorX))) ** 2;
    vorX = p.x;
  }
  return eng + (weit - eng) * auf01((x - vorX) / RENNLAUF.bezugsTempo);
}

/**
 * Ist der Hang von `x` bis `bisX` frei von Brocken und Geröll? Geprüft wird an jedem Hindernis die Spanne der Höhen,
 * die `spanne` dort nennt (samt Körper des Drachen).
 */
function hangFrei(s: Strecke, x: number, bisX: number, spanne: (x: number) => readonly [number, number]): boolean {
  const trifft = (mitteX: number, y0: number, y1: number): boolean => {
    const [a, b] = spanne(mitteX);
    return y1 > Math.min(a, b) - BODENLAUF.koerper && y0 < Math.max(a, b) + BODENLAUF.koerper;
  };
  for (let i = ersterBrockenAb(s.brocken, x - BODENLAUF.brockenRadius[1] - BODENLAUF.koerper); i < s.brocken.length; i++) {
    const b = s.brocken[i]!;
    if (b.x - b.r - BODENLAUF.koerper > bisX) break;
    if (b.x + b.r + BODENLAUF.koerper > x && trifft(b.x, b.y - b.r, b.y + b.r)) return false;
  }
  return !s.geroell.some((f) => f.x1 > x && f.x0 < bisX && trifft((f.x0 + f.x1) / 2, f.y0, f.y1));
}

/**
 * Simulierter Gegner-Pilot für das Feldrennen (C8, ADR 0042): steuert einen Gegner deterministisch aus seiner
 * Führungsgüte `fuehrung` (0–1), seinem Seed und seiner Starthöhe `startY` (`gegnerStartY`). Höhere Führung hat mehr
 * Sprintzeit. Damit das Feld nicht übereinander liegt, hält jeder eine eigene Bahn neben der Ideallinie (nach der
 * Starthöhe, leicht pendelnd) und teilt seine Kraft anders ein (`GEGNER_PILOT`). Tore und die brockenfreie Gasse gehen
 * vor. Im Feldrennen gilt ohnehin `schrittmacher: 'ohne'` (kein Windschatten).
 */
export function erzeugeGegnerPilot(s: Strecke, fw: Fahrwerte, fuehrung: number, seed: number, startY: number): Pilot {
  const { bahn, abstand, einteilung } = GEGNER_PILOT;
  const zufall = erzeugeZufall(seed ^ 0x6e61);
  const startVersatz = startY - s.startY;
  // Auch schnelle Drachen sind am ersten Wegpunkt in ihrer Bahn
  const aufloesung = Math.min(fw.reise * GEGNER_PILOT.startAufloesung, s.linie[0]?.x ?? Infinity);
  const mitte = begrenze(startVersatz / bahn.aussen, -1, 1) * (1 - bahn.pendeln);
  const phase = zufall.zahl() * 2 * Math.PI;
  const welle = (2 * Math.PI) / (RENNLAUF.bezugsTempo * zwischen(zufall, bahn.pendelDauer[0], bahn.pendelDauer[1]));
  // Sprintzeit nur aus der Führung: Bei gleichem Seed sinkt die Rennzeit mit der Führungsgüte (`gegnerFuehrung`).
  const sprintBudget = auf01(fuehrung) * GEGNER_PILOT.sprintBudget;
  const ersterBis = zwischen(zufall, einteilung.ersterBis[0], einteilung.ersterBis[1]);
  const zweiterAb = s.laenge * zwischen(zufall, einteilung.zweiterAb[0], einteilung.zweiterAb[1]);
  let darfSprinten = true;

  /** Höhe der eigenen Bahn `lage` (−1 … 1) an der Stelle `x`, wenn das Feld dort `breite` hat; bleibt im Bild. */
  const bahnHoehe = (x: number, lage: number, breite: number): number => {
    const linie = linienHoehe(s, x);
    const platz = lage < 0 ? linie - RENNLAUF.decke : RENNLAUF.boden - linie;
    return linie + lage * Math.min(breite, platz);
  };

  return (zustand) => {
    const x = zustand.x + fw.reise * GEGNER_PILOT.vorschau;
    const lage = mitte + bahn.pendeln * Math.sin(phase + x * welle);
    // Am Boden darf zwischen Gasse und äußerster Lage (weite Bahn bzw. Startplatz) nichts liegen, sonst geht er in die Gasse
    const start = Math.max(0, 1 - zustand.x / aufloesung);
    const aussen = Math.max(abstand.weit, start > 0 ? bahn.aussen : 0);
    const frei = hangFrei(s, zustand.x, zustand.x + fw.reise * abstand.umsicht, (hx) => [bahnHoehe(hx, lage, abstand.eng), bahnHoehe(hx, lage, aussen)]);
    let zielY = bahnHoehe(x, lage, frei ? feldbreite(s, x) : abstand.eng);
    const tor = naechsterWegpunkt(s, zustand.x);
    if (zustand.energie < fw.energieMax * 0.6) {
      const th = s.thermiken.find((t) => zustand.x >= t.x0 - fw.reise * 0.9 && zustand.x <= t.x1 - fw.reise * 0.2);
      if (th && (!tor || (tor.x - th.x1) / fw.reise > Math.abs(th.mitte - tor.mitte) / fw.steig + 0.5)) zielY = th.mitte + lage * abstand.thermik;
    }
    // Vom Startplatz allmählich in die eigene Bahn
    if (frei) zielY += (s.startY + startVersatz - zielY) * start;
    // Das nächste Tor geht vor: rechtzeitig aus der weiten Bahn zurück
    const naechstes = s.tore[zustand.naechstesTor];
    if (naechstes) {
      const durchY = naechstes.mitte + lage * abstand.eng;
      const weg = durchY - zustand.y;
      const umsteuern = Math.abs(Math.sign(weg) * fw.steig - zustand.vy) / fw.beschl;
      if ((naechstes.x - zustand.x) / fw.sprint < Math.abs(weg) / fw.steig + umsteuern + abstand.reserve) zielY = durchY;
    }
    // Erst bis zur eigenen Reserve sprinten, im zweiten Teil der Strecke mit dem Rest der Kraft
    const anteil = zustand.energie / fw.energieMax;
    if (anteil <= ersterBis) darfSprinten = false;
    if (zustand.x >= zweiterAb || anteil >= 1) darfSprinten = true;
    const untergrenze = zustand.x >= zweiterAb ? GEGNER_PILOT.sprintAb : ersterBis;
    const sprint = !zustand.erschoepft && darfSprinten && zustand.zeitSprint < sprintBudget && anteil > untergrenze;
    return { hoch: false, runter: false, sprint, zielY: begrenze(zielY, RENNLAUF.decke, RENNLAUF.boden) };
  };
}

/** Simuliert einen ganzen Lauf mit einem Piloten, gestartet auf der Höhe `startY` (im Feld: `gegnerStartY`). */
export function simuliere(s: Strecke, fw: Fahrwerte, pilot: Pilot, startY: number = s.startY): RennZustand {
  let z = startZustand(s, fw, startY);
  while (!z.fertig && z.t < RENNLAUF.maxZeit) z = schritt(z, pilot(z), s, fw);
  return z;
}

// ------------------------------------------------------------------ Bezugsläufe

/** Bezugszeiten eines Drachen auf einer Strecke (s): Güte 0, sauber ohne Taktik, bestmöglich. */
export interface Bezugszeiten {
  readonly null: number;
  readonly sauber: number;
  readonly ideal: number;
}

export function bezugszeiten(s: Strecke, fw: Fahrwerte): Bezugszeiten {
  const sauber = rennzeit(simuliere(s, fw, erzeugePilot('sauber', s, fw)));
  const idealRoh = rennzeit(simuliere(s, fw, erzeugePilot('ideal', s, fw)));
  // Sicherheitsabstand, falls der beste Lauf (theoretisch) kaum Vorteil hätte
  const ideal = Math.min(idealRoh, sauber - RENNLAUF.idealVorsprung);
  return { ideal, sauber, null: sauber * RENNLAUF.nullFaktor };
}
