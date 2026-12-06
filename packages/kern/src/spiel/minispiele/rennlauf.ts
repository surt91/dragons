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
 * Das Bodenrennen (ADR 0017) spielt sich gleich: Statt durch die Luft kriecht der Drache einen Geröllhang entlang
 * (oben = hangauf), statt Thermik wärmen Sonnensteine (ohne Auftrieb), statt Windschatten hilft die Spur des
 * Schrittmachers. Kulisse und Benennung wechselt die App.
 *
 * Gegner, Personal und Assistenzmodus fliegen nicht Bild für Bild: Ihre Zeit liegt nach ihrer Führungsgüte zwischen
 * zwei simulierten Bezugsläufen ihres Drachen auf derselben Strecke (`bezugszeiten`): sauber ohne Taktik und
 * bestmöglich.
 *
 * **Ohne Schrittmacher** (`Strecke.schrittmacher`, Renn-Proben in Abenteuern) gibt es keinen Windschatten: Der Drache
 * teilt seine Ausdauer allein ein, und auch die Bezugsläufe fliegen so.
 */
import { erzeugeZufall, type Zufall } from '../../zufall.ts';
import type { AttributId } from '../../genetik/typen.ts';
import { type Handhabung, KEINE_HANDHABUNG, RENNLAUF, RENNSTRECKEN, RENN_WELT_HOEHE, SCHRITTMACHER, type Schrittmacher } from '../daten/minispiele.ts';
import type { Rennklasse, Streckenprofil } from '../typen.ts';
import { type Leistungswerte, type Spielstaerke, auf01, wert } from './fuehrung.ts';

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
}

/** Was je Rennklasse die Ausdauer trägt (Werte 0–100) und ob die Thermik hebt. */
const ANTRIEB: Readonly<Record<Rennklasse, (werte: Leistungswerte) => { ausdauer: number; auftrieb: number }>> = {
  flug: (w) => ({ ausdauer: wert(w, 'ausdauer'), auftrieb: RENNLAUF.thermikAuftrieb }),
  boden: (w) => ({ ausdauer: 0.7 * wert(w, 'ausdauer') + 0.3 * wert(w, 'panzerung'), auftrieb: 0 }),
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
  return {
    reise,
    sprint: reise * RENNLAUF.sprintFaktor,
    steig: 190 + 3.3 * w,
    beschl: 650 + 16 * w,
    energieMax: 55 + 0.85 * a,
    erholung: 2 + 0.06 * a,
    sprintKosten: 32 * handhabung.sprintKosten,
    auftrieb,
    sog: handhabung.sog,
  };
}

// ------------------------------------------------------------------ Strecke

export interface Tor {
  x: number;
  /** Mitte der Lücke (y). */
  mitte: number;
  luecke: number;
}

export interface Thermik {
  x0: number;
  x1: number;
  mitte: number;
  hoehe: number;
}

export interface Strecke {
  readonly profil: Streckenprofil;
  readonly laenge: number;
  readonly tore: readonly Tor[];
  readonly thermiken: readonly Thermik[];
  readonly startY: number;
  /** Fliegt ein Schrittmacher mit, dessen Windschatten zieht (Wettbewerb), oder fliegt der Drache allein (Probe)? */
  readonly schrittmacher: Schrittmacher;
}

/** Erzeugt die Strecke einer Veranstaltung: für alle Starter gleich, Länge und Tore nach dem Profil. */
export function erzeugeStrecke(seed: number, profil: Streckenprofil, schrittmacher: Schrittmacher): Strecke {
  const z = erzeugeZufall(seed ^ 0x2e11);
  const def = RENNSTRECKEN[profil];
  const v = RENNLAUF.bezugsTempo;
  const laenge = v * def.dauer;
  const startY = RENN_WELT_HOEHE / 2;
  const tore: Tor[] = [];
  let x = v * 3;
  let y = startY;
  while (x < laenge - v * 1.5) {
    const sprung = (z.zahl() * 2 - 1) * def.torSprung;
    // Lücke vollständig zwischen Decke und Boden
    const rand = RENNLAUF.torLuecke / 2 + 15;
    y = Math.max(RENNLAUF.decke + rand, Math.min(RENNLAUF.boden - rand, y + sprung));
    tore.push({ x, mitte: y, luecke: RENNLAUF.torLuecke });
    x += v * zwischen(z, def.torAbstand[0], def.torAbstand[1]);
  }
  const vorlaeufig: Strecke = { profil, laenge, tore, thermiken: [], startY, schrittmacher };
  const thermiken: Thermik[] = [];
  for (let i = 0; i < def.thermiken; i++) {
    // gleichmäßig verteilt, mit etwas Zufall; mal auf der Ideallinie, mal abseits
    const anteil = (i + 0.5 + (z.zahl() - 0.5) * 0.6) / def.thermiken;
    const mitteX = laenge * (0.08 + 0.84 * anteil);
    const breite = v * zwischen(z, 1.0, 1.5);
    const linie = linienHoehe(vorlaeufig, mitteX);
    const mitte = Math.max(130, Math.min(RENN_WELT_HOEHE - 130, linie + (z.zahl() * 2 - 1) * 170));
    thermiken.push({ x0: mitteX - breite / 2, x1: mitteX + breite / 2, mitte, hoehe: RENNLAUF.thermikHoehe });
  }
  return { profil, laenge, tore, thermiken, startY, schrittmacher };
}

function zwischen(z: Zufall, a: number, b: number): number {
  return a + (b - a) * z.zahl();
}

/** Ideallinie durch die Tormitten (weich interpoliert). */
export function linienHoehe(strecke: Pick<Strecke, 'tore' | 'startY'>, x: number): number {
  let vorX = 0;
  let vorY = strecke.startY;
  for (const t of strecke.tore) {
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
  /** Aufsummierte Zeiten für die Auswertung. */
  zeitSprint: number;
  zeitWindschatten: number;
  zeitThermik: number;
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

export const KEINE_EINGABE: RennEingabe = { hoch: false, runter: false, sprint: false, zielY: null };

export function startZustand(strecke: Strecke, fw: Fahrwerte): RennZustand {
  return {
    t: 0, x: 0, y: strecke.startY, vy: 0, tempo: fw.reise, energie: fw.energieMax, erschoepftBis: 0,
    rivaleX: fw.reise * RENNLAUF.rivaleVorsprung, naechstesTor: 0, tore: [],
    sprintet: false, windschatten: false, thermik: false, erschoepft: false,
    zeitSprint: 0, zeitWindschatten: 0, zeitThermik: 0, fertig: false, zielzeit: null,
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

/** Ein Simulationsschritt (rein: liefert einen neuen Zustand). */
export function schritt(z: RennZustand, e: RennEingabe, s: Strecke, fw: Fahrwerte, dt: number = RENNLAUF.dt): RennZustand {
  if (z.fertig) return z;
  const t = z.t + dt;
  const erschoepft = z.t < z.erschoepftBis;

  // Höhe
  const sollVy =
    e.zielY !== null
      ? begrenze((e.zielY - z.y) * 5, -fw.steig, fw.steig)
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
  const tempo = z.tempo + (soll - z.tempo) * Math.min(1, dt * RENNLAUF.tempoAnpassung);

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
    zeitSprint: z.zeitSprint + (sprintet ? dt : 0),
    zeitWindschatten: z.zeitWindschatten + (windschatten ? dt : 0),
    zeitThermik: z.zeitThermik + (thermik ? dt : 0),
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

export type PilotArt = 'ideal' | 'sauber' | Spielstaerke | 'dauersprint';

/**
 * Erzeugt einen simulierten Piloten.
 * - `ideal`: bestmöglicher Lauf – holt den Schrittmacher ein, bleibt im Windschatten (ohne Schrittmacher: sprintet,
 *   solange genug Energie bleibt), nimmt Thermik bei Bedarf, vermeidet Erschöpfung und spurtet am Ende.
 * - `sauber`: alle Tore, nie Sprint.
 * - `gut` / `mittel` / `schwach`: Testmodus mit Ungenauigkeit und schlechterer Taktik.
 * - `dauersprint`: sprintet immer (läuft in die Erschöpfung).
 */
export function erzeugePilot(art: PilotArt, s: Strecke, fw: Fahrwerte, seed = 1): Pilot {
  const z = erzeugeZufall(seed ^ 0x9117);
  const profil = {
    ideal: { vorschau: 0.3, rauschen: 0, thermik: true, taktik: true, sprintAb: 2, sprintBis: 0, endspurt: true },
    gut: { vorschau: 0.26, rauschen: 18, thermik: false, taktik: true, sprintAb: 2, sprintBis: 0, endspurt: false },
    mittel: { vorschau: 0.12, rauschen: 34, thermik: false, taktik: false, sprintAb: 0.85, sprintBis: 0, endspurt: false },
    schwach: { vorschau: 0, rauschen: 64, thermik: false, taktik: false, sprintAb: 2, sprintBis: 0, endspurt: false },
    sauber: { vorschau: 0.3, rauschen: 0, thermik: false, taktik: false, sprintAb: 2, sprintBis: 0, endspurt: false },
    dauersprint: { vorschau: 0.3, rauschen: 0, thermik: false, taktik: false, sprintAb: 0, sprintBis: -1, endspurt: false },
  }[art];
  let sprintModus = false;
  let versatz = 0;

  return (zustand) => {
    // Zielhöhe: Ideallinie etwas voraus; bei Bedarf eine Thermik anfliegen
    let zielY = linienHoehe(s, zustand.x + fw.reise * profil.vorschau);
    if (profil.thermik && zustand.energie < fw.energieMax * 0.6) {
      const th = s.thermiken.find((t) => zustand.x >= t.x0 - fw.reise * 0.9 && zustand.x <= t.x1 - fw.reise * 0.2);
      const tor = s.tore[zustand.naechstesTor];
      // nur, wenn das nächste Tor danach sicher erreichbar ist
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
 * Simulierter Gegner-Pilot für das Feldrennen (C8, ADR 0042): steuert einen Gegner deterministisch aus seiner
 * Führungsgüte `fuehrung` (0–1) und seinem Seed. Höhere Führung fliegt sauberer, nimmt Thermik und teilt Sprints
 * besser ein; niedrige Führung wackelt stärker und verpasst gelegentlich ein Tor. Im Feldrennen gilt ohnehin
 * `schrittmacher: 'ohne'` (kein Windschatten).
 */
export function erzeugeGegnerPilot(s: Strecke, fw: Fahrwerte, fuehrung: number, seed: number): Pilot {
  const p = auf01(fuehrung);
  const z = erzeugeZufall(seed ^ 0x5a3c);
  const vorschau = 0.08 + 0.22 * p;
  const rauschen = (1 - p) * (1 - p) * 58;
  const thermik = p >= 0.6;
  const taktik = p >= 0.5;
  const endspurt = p >= 0.72;
  const sprintPuffer = 0.12 + (1 - p) * 0.25;
  const sprintAb = 0.9 - p * 0.35;
  const sprintBis = 0.15 + (1 - p) * 0.2;
  let sprintModus = false;
  let versatz = 0;

  return (zustand) => {
    let zielY = linienHoehe(s, zustand.x + fw.reise * vorschau);
    if (thermik && zustand.energie < fw.energieMax * 0.6) {
      const th = s.thermiken.find((t) => zustand.x >= t.x0 - fw.reise * 0.9 && zustand.x <= t.x1 - fw.reise * 0.2);
      const tor = s.tore[zustand.naechstesTor];
      if (th && (!tor || (tor.x - th.x1) / fw.reise > Math.abs(th.mitte - tor.mitte) / fw.steig + 0.5)) zielY = th.mitte;
    }
    if (rauschen > 0) {
      versatz = versatz * 0.97 + z.gauss() * rauschen * 0.12;
      zielY += versatz;
    }
    const anteil = zustand.energie / fw.energieMax;
    let sprint: boolean;
    if (taktik) {
      sprint = !zustand.erschoepft && anteil > sprintPuffer;
    } else {
      if (anteil >= sprintAb) sprintModus = true;
      if (anteil <= sprintBis || zustand.erschoepft) sprintModus = false;
      sprint = sprintModus;
    }
    if (endspurt && !zustand.erschoepft) {
      const rest = s.laenge - zustand.x;
      if (zustand.energie >= (rest / fw.sprint) * fw.sprintKosten) sprint = true;
    }
    return { hoch: false, runter: false, sprint, zielY: begrenze(zielY, RENNLAUF.decke, RENNLAUF.boden) };
  };
}

/** Simuliert einen ganzen Lauf mit einem Piloten. */
export function simuliere(s: Strecke, fw: Fahrwerte, pilot: Pilot, maxZeit: number = RENNLAUF.maxZeit): RennZustand {
  let z = startZustand(s, fw);
  while (!z.fertig && z.t < maxZeit) z = schritt(z, pilot(z), s, fw);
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
