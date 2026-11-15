/**
 * Rennen-Minispiel – reine Logik ohne DOM: Strecke, Flugphysik, Piloten und Wertung.
 *
 * Seitenansicht, der Drache fliegt nach rechts durch Tore. Der Spieler steuert die Höhe,
 * teilt seine Ausdauer für Sprints ein und nutzt Thermik (Energie) und den Windschatten
 * des Schrittmachers. Der Schrittmacher fliegt schneller als das eigene Reisetempo und startet
 * mit Vorsprung: Wer ihn per Sprint einholt, wird im Windschatten ohne Energie mitgezogen
 * (Sprint dort halb so teuer). Leert sich die Energie beim Sprint, ist der Drache kurz
 * erschöpft (langsam, kein Windschatten). Verpasste Tore kosten Strafzeit.
 *
 * Die Attribute bestimmen das Fahrverhalten (`ANTRIEB` je Rennklasse):
 * - Geschwindigkeit → Reise- und Sprinttempo (am Boden zur Hälfte Stärke: Kraft schiebt den Leib)
 * - Wendigkeit → Steigrate und Ansprechverhalten
 * - Ausdauer → Energievorrat und Erholung (am Boden zu einem Teil Panzerung: sie schont im Geröll)
 *
 * Das Bodenrennen (ADR 0017) spielt sich gleich: Statt durch die Luft kriecht der Drache einen Geröllhang entlang
 * (oben = hangauf), statt Thermik wärmen Sonnensteine (ohne Auftrieb), statt Windschatten hilft die Spur des
 * Schrittmachers. Nur Kulisse und Benennung wechseln (`kulisse.ts`).
 *
 * Relativ zum eigenen Drachen: Streckenlänge und Torabstände skalieren mit dem Reisetempo,
 * die Wertung vergleicht mit zwei Referenzläufen DESSELBEN Drachen auf derselben Strecke:
 * - „sauber, ohne Taktik“ (alle Tore, nie sprinten) → p = 0,30
 * - „ideal“ (Referenzpilot mit guter Taktik) → p = 1
 * Ein langsamer Drache kann so p = 1 erreichen; schneller als sein Korridor wird er nicht.
 */
import { type AttributId, type Rennklasse, type Zufall, erzeugeZufall } from '@drachen/kern';
import { type Leistungswerte, type Testmodus, auf01, wert } from '../typen.ts';

// ------------------------------------------------------------------ Stellschrauben

export const WELT_HOEHE = 600;

export const RENNEN = {
  decke: 40,
  boden: 560,
  /** Simulationsschritt in s (fest, für Determinismus). */
  dt: 1 / 60,
  /** Streckenlänge in s Reiseflug. */
  dauerReise: 36,
  /** Torabstand in s Reiseflug. */
  torAbstand: [2.1, 2.8] as const,
  torLuecke: 150,
  torSprung: 230,
  thermiken: 5,
  thermikHoehe: 190,
  sprintFaktor: 1.42,
  erschoepftFaktor: 0.72,
  erschoepfungsDauer: 2.5,
  /** Tempo gleicht sich mit dieser Rate (1/s) dem Sollwert an. */
  tempoAnpassung: 3,
  windschattenSprintKosten: 0.5,
  /** Windschatten: Abstand hinter dem Schrittmacher (px) und Höhenabweichung. */
  windschattenDx: [40, 260] as const,
  windschattenDy: 60,
  thermikErholung: 30,
  thermikAuftrieb: 45,
  torStrafe: 1.5,
  /** Schrittmacher: Tempo relativ zum Reisetempo und Vorsprung in s Reiseflug. */
  rivaleFaktor: 1.12,
  rivaleVorsprung: 1.5,
  /** Wertung: p bei „sauber ohne Taktik“. */
  pSauber: 0.3,
  /** Wertung: p = 0 bei dieser Zeit relativ zu „sauber ohne Taktik“. */
  nullFaktor: 1.12,
} as const;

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
}

/** Was je Rennklasse Tempo und Ausdauer trägt (Werte 0–100) und ob die Thermik hebt. */
const ANTRIEB: Readonly<Record<Rennklasse, (werte: Leistungswerte) => { tempo: number; ausdauer: number; auftrieb: number }>> = {
  flug: (w) => ({ tempo: wert(w, 'geschwindigkeit'), ausdauer: wert(w, 'ausdauer'), auftrieb: RENNEN.thermikAuftrieb }),
  boden: (w) => ({
    tempo: 0.5 * wert(w, 'geschwindigkeit') + 0.5 * wert(w, 'staerke'),
    ausdauer: 0.7 * wert(w, 'ausdauer') + 0.3 * wert(w, 'panzerung'),
    auftrieb: 0,
  }),
};

/** Die Werte, die je Rennklasse das Fahrverhalten tragen (Anleitung des Minispiels, Regler der Entwicklerseite). */
export const RENN_EIGENSCHAFTEN: Readonly<Record<Rennklasse, readonly AttributId[]>> = {
  flug: ['geschwindigkeit', 'wendigkeit', 'ausdauer'],
  boden: ['geschwindigkeit', 'staerke', 'wendigkeit', 'ausdauer', 'panzerung'],
};

export function fahrwerteAus(werte: Leistungswerte, rennklasse: Rennklasse): Fahrwerte {
  const { tempo: g, ausdauer: a, auftrieb } = ANTRIEB[rennklasse](werte);
  const w = wert(werte, 'wendigkeit');
  const reise = 240 + 1.6 * g;
  return {
    reise,
    sprint: reise * RENNEN.sprintFaktor,
    steig: 190 + 3.3 * w,
    beschl: 650 + 16 * w,
    energieMax: 55 + 0.85 * a,
    erholung: 2 + 0.06 * a,
    sprintKosten: 32,
    auftrieb,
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
  laenge: number;
  tore: readonly Tor[];
  thermiken: readonly Thermik[];
  startY: number;
  rivale: { start: number; tempo: number };
}

/** Erzeugt eine Strecke passend zum Reisetempo des Drachen (Dauer ~ gleich für alle Drachen). */
export function erzeugeStrecke(seed: number, fw: Fahrwerte): Strecke {
  const z = erzeugeZufall(seed ^ 0x2e11);
  const laenge = fw.reise * RENNEN.dauerReise;
  const startY = WELT_HOEHE / 2;
  const tore: Tor[] = [];
  let x = fw.reise * 3;
  let y = startY;
  while (x < laenge - fw.reise * 1.5) {
    const sprung = (z.zahl() * 2 - 1) * RENNEN.torSprung;
    // Lücke vollständig zwischen Decke und Boden
    const rand = RENNEN.torLuecke / 2 + 15;
    y = Math.max(RENNEN.decke + rand, Math.min(RENNEN.boden - rand, y + sprung));
    tore.push({ x, mitte: y, luecke: RENNEN.torLuecke });
    x += fw.reise * zwischen(z, RENNEN.torAbstand[0], RENNEN.torAbstand[1]);
  }
  const vorlaeufig: Strecke = { laenge, tore, thermiken: [], startY, rivale: { start: 0, tempo: 0 } };
  const thermiken: Thermik[] = [];
  for (let i = 0; i < RENNEN.thermiken; i++) {
    // gleichmäßig verteilt, mit etwas Zufall; mal auf der Ideallinie, mal abseits
    const anteil = (i + 0.5 + (z.zahl() - 0.5) * 0.6) / RENNEN.thermiken;
    const mitteX = laenge * (0.08 + 0.84 * anteil);
    const breite = fw.reise * zwischen(z, 1.0, 1.5);
    const linie = linienHoehe(vorlaeufig, mitteX);
    const mitte = Math.max(130, Math.min(WELT_HOEHE - 130, linie + (z.zahl() * 2 - 1) * 170));
    thermiken.push({ x0: mitteX - breite / 2, x1: mitteX + breite / 2, mitte, hoehe: RENNEN.thermikHoehe });
  }
  return {
    laenge,
    tore,
    thermiken,
    startY,
    rivale: { start: fw.reise * RENNEN.rivaleVorsprung, tempo: fw.reise * RENNEN.rivaleFaktor },
  };
}

function zwischen(z: Zufall, a: number, b: number): number {
  return a + (b - a) * z.zahl();
}

/** Ideallinie durch die Tormitten (weich interpoliert). */
export function linienHoehe(strecke: Strecke, x: number): number {
  const tore = strecke.tore;
  let vorX = 0;
  let vorY = strecke.startY;
  for (const t of tore) {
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
    rivaleX: strecke.rivale.start, naechstesTor: 0, tore: [],
    sprintet: false, windschatten: false, thermik: false, erschoepft: false,
    zeitSprint: 0, zeitWindschatten: 0, zeitThermik: 0, fertig: false, zielzeit: null,
  };
}

const begrenze = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

/** Höhe des Schrittmachers (er fliegt die Ideallinie). */
export function rivaleY(s: Strecke, z: RennZustand): number {
  return linienHoehe(s, z.rivaleX);
}

/** Liegt der Drache im Windschatten-Bereich hinter dem Schrittmacher? */
export function imWindschatten(s: Strecke, z: RennZustand): boolean {
  const dx = z.rivaleX - z.x;
  return dx >= RENNEN.windschattenDx[0] && dx <= RENNEN.windschattenDx[1] && Math.abs(rivaleY(s, z) - z.y) <= RENNEN.windschattenDy;
}

/** Ein Simulationsschritt (rein: liefert einen neuen Zustand). */
export function schritt(z: RennZustand, e: RennEingabe, s: Strecke, fw: Fahrwerte, dt: number = RENNEN.dt): RennZustand {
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
  if (y < RENNEN.decke || y > RENNEN.boden) {
    y = begrenze(y, RENNEN.decke, RENNEN.boden);
    vy = 0;
  }

  // Windschatten hinter dem Schrittmacher (nicht, wenn erschöpft)
  const windschatten = !erschoepft && imWindschatten(s, z);

  // Sprint und Tempo; im Windschatten wird der Drache mitgezogen
  const sprintet = e.sprint && !erschoepft && z.energie > 0;
  let soll = erschoepft ? fw.reise * RENNEN.erschoepftFaktor : sprintet ? fw.sprint : fw.reise;
  if (windschatten) soll = Math.max(soll, s.rivale.tempo);
  const tempo = z.tempo + (soll - z.tempo) * Math.min(1, dt * RENNEN.tempoAnpassung);

  // Energie
  let energie = z.energie;
  if (sprintet) energie -= fw.sprintKosten * (windschatten ? RENNEN.windschattenSprintKosten : 1) * dt;
  else energie += fw.erholung * dt;
  if (thermik) energie += RENNEN.thermikErholung * dt;
  energie = begrenze(energie, 0, fw.energieMax);
  const erschoepftBis = sprintet && energie <= 0 ? t + RENNEN.erschoepfungsDauer : z.erschoepftBis;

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
    rivaleX: z.rivaleX + s.rivale.tempo * dt,
    naechstesTor, tore, sprintet, windschatten, thermik,
    erschoepft: t < erschoepftBis,
    zeitSprint: z.zeitSprint + (sprintet ? dt : 0),
    zeitWindschatten: z.zeitWindschatten + (windschatten ? dt : 0),
    zeitThermik: z.zeitThermik + (thermik ? dt : 0),
    fertig, zielzeit,
  };
}

export function verpassteTore(z: RennZustand): number {
  return z.tore.filter((t) => t === 'verpasst').length;
}

/** Wertungszeit: Ankunft plus Strafzeit für verpasste Tore. */
export function gesamtzeit(z: RennZustand): number {
  return (z.zielzeit ?? z.t) + RENNEN.torStrafe * verpassteTore(z);
}

// ------------------------------------------------------------------ Piloten (Referenz, Testmodus)

export type Pilot = (z: RennZustand) => RennEingabe;

export type PilotArt = 'ideal' | 'sauber' | Testmodus | 'dauersprint';

/**
 * Erzeugt einen simulierten Piloten.
 * - `ideal`: Referenz für p = 1 – holt den Schrittmacher ein, bleibt im Windschatten,
 *   nimmt Thermik bei Bedarf, vermeidet Erschöpfung und spurtet am Ende.
 * - `sauber`: Referenz für p = 0,30 – alle Tore, nie Sprint.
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
      // Schrittmacher einholen, im Windschatten bleiben, Erschöpfung vermeiden
      const dx = zustand.rivaleX - zustand.x;
      sprint = !zustand.erschoepft && dx > RENNEN.windschattenDx[1] - 20 && anteil > 0.12;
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
    return { hoch: false, runter: false, sprint, zielY: begrenze(zielY, RENNEN.decke, RENNEN.boden) };
  };
}

/** Simuliert einen ganzen Lauf mit einem Piloten. */
export function simuliere(s: Strecke, fw: Fahrwerte, pilot: Pilot, maxZeit = 240): RennZustand {
  let z = startZustand(s, fw);
  while (!z.fertig && z.t < maxZeit) z = schritt(z, pilot(z), s, fw);
  return z;
}

// ------------------------------------------------------------------ Wertung

export interface Referenzzeiten {
  /** Bestzeit des Referenzpiloten (p = 1). */
  ideal: number;
  /** Sauber, ohne Taktik (p = 0,30). */
  sauber: number;
  /** p = 0. */
  null: number;
}

export function referenzzeiten(s: Strecke, fw: Fahrwerte): Referenzzeiten {
  const sauber = gesamtzeit(simuliere(s, fw, erzeugePilot('sauber', s, fw)));
  const idealRoh = gesamtzeit(simuliere(s, fw, erzeugePilot('ideal', s, fw)));
  // Sicherheitsabstand, falls der Referenzpilot (theoretisch) kaum Vorteil hätte
  const ideal = Math.min(idealRoh, sauber - 0.5);
  return { ideal, sauber, null: sauber * RENNEN.nullFaktor };
}

/**
 * p aus der Wertungszeit, stückweise linear und monoton:
 * null → 0, sauber → 0,30, ideal (und schneller) → 1.
 */
export function rennP(zeit: number, ref: Referenzzeiten): number {
  if (!Number.isFinite(zeit)) return 0;
  if (zeit <= ref.sauber) {
    return auf01(RENNEN.pSauber + (1 - RENNEN.pSauber) * ((ref.sauber - zeit) / (ref.sauber - ref.ideal)));
  }
  return auf01(RENNEN.pSauber * ((ref.null - zeit) / (ref.null - ref.sauber)));
}

export interface RennAuswertung {
  p: number;
  zeit: number;
  ref: Referenzzeiten;
  teilwerte: Record<string, number>;
}

export function werteRennenAus(z: RennZustand, ref: Referenzzeiten, s: Strecke): RennAuswertung {
  const zeit = gesamtzeit(z);
  const durch = z.tore.filter((t) => t === 'durch').length;
  return {
    p: rennP(zeit, ref),
    zeit,
    ref,
    teilwerte: {
      zeit,
      tore: s.tore.length ? durch / s.tore.length : 1,
      strafzeit: RENNEN.torStrafe * verpassteTore(z),
      sprint: z.zeitSprint,
      windschatten: z.zeitWindschatten,
      thermik: z.zeitThermik,
    },
  };
}
