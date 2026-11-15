/**
 * Zielschießen-Minispiel – reine Logik ohne DOM: Lage der Ziele, Fadenkreuz, Wind, Ladung, Schuss und Wertung.
 *
 * Der Drache steht vorn links am Stand; die Ziele stehen in der Tiefe der Bahn (perspektivisch kleiner, je weiter).
 * Je Ziel ein Schuss: Der Drache schwenkt zum Ziel, der Spieler zielt, hält zum Aufladen und lässt los.
 * - Das **Fadenkreuz wackelt** um den Zielpunkt; Ausschlag und Tempo kommen aus der Führung des Drachen (Präzision,
 *   Gelassenheit). Wer im ruhigen Moment loslässt, trifft die Mitte.
 * - **Wind** versetzt den Odem zur Seite, mit der Entfernung stärker und in Böen schwankend; ein kräftiger Odem
 *   (Abdrift) hält dagegen. Der Spieler hält vor.
 * - Hinter der **Reichweite** fällt der Odem ab; der Spieler zielt höher. Eine halbe Ladung trägt weniger weit.
 * - Die **Ladung** füllt sich in der Aufladezeit, hält dann die Haltezeit (das Fadenkreuz wird dabei unruhiger) und
 *   verpufft danach. Tonkrüge zerspringen nur unter (fast) voller Ladung.
 * - Je Ziel bleibt eine feste Zeit (Zielbahn); der Schwenk zum Ziel zählt mit (Wendigkeit).
 *
 * Relativ zum eigenen Drachen (ADR 0002): Die Wertung vergleicht die Punkte mit zwei Referenzschützen auf derselben
 * Aufgabe und mit DEMSELBEN Drachen: „ideal“ (rechnet Wind und Abfall ein, lässt im ruhigsten Moment los) → p = 1,
 * „sauber“ (hält halb vor, lässt bei voller Ladung los) → p = 0,30, kein Punkt → p = 0. Ein unruhiger Drache kann so
 * p = 1 erreichen; besser als sein Korridor wird er nicht.
 */
import { type Zielbahn, type Zielfuehrung, type Zielschiessaufgabe, type Zielscheibe, type Zielwind, erzeugeZufall } from '@drachen/kern';
import { type Testmodus, auf01 } from '../typen.ts';

// ------------------------------------------------------------------ Stellschrauben

export const BREITE = 960;
export const HOEHE = 540;

export const ZIELSCHIESSEN_SPIEL = {
  /** Simulationsschritt in s (fest, für Determinismus). */
  dt: 1 / 60,
  /** Horizont und Fluchtpunkt der Bahn (logische Pixel). */
  horizont: 200,
  fluchtX: 640,
  /** Seitliche Ausdehnung der Bahn und Höhe des Bodens vorn (bei Maßstab 1). */
  seitenweite: 330,
  bodenTiefe: 420,
  /** Radius des größten Ziels bei Maßstab 1. */
  zielRadius: 78,
  /** Seitenversatz durch Wind in Zielradien je Windstärke 1 und Entfernung 1 (vor der Abdrift). */
  wind: 2.2,
  /** Abfall hinter der Reichweite in Zielradien je Entfernung 0,1. */
  abfall: 0.8,
  /** Eine leere Ladung trägt diesen Anteil der Reichweite, eine volle die ganze. */
  reichweiteLeer: 0.6,
  /** Ausschlag des Fadenkreuzes am Ende der Haltezeit relativ zum Anfang. */
  haltUnruhe: 1.6,
  /** Fadenkreuz beim Laden mit Tasten: Pixel je Sekunde (Umschalt: fein). */
  tempo: 240,
  tempoFein: 70,
  /** Flugzeit des Odems in s: Grundzeit plus Anteil je Entfernung. */
  flug: [0.35, 0.45] as const,
  /** So lange steht der Einschlag, bevor der Drache zum nächsten Ziel schwenkt (s). */
  trefferZeit: 1.1,
  /** Wertung: p bei der Punktzahl des sauberen Referenzschützen; seine Punkte liegen in diesem Anteil der idealen. */
  pSauber: 0.3,
  sauberAnteil: [0.3, 0.75] as const,
} as const;

/** Wie eine Zielbahn spielt (neben Zahl, Entfernung und Größe der Ziele aus dem Kern): Zeit je Ziel und Wertung. */
export interface BahnRegel {
  /** Sekunden je Ziel, der Schwenk zählt mit. */
  readonly zeitJeZiel: number;
  /** Ringe (Scheibe, Weitziel): Wert nach dem Abstand zur Mitte. Krug: zerspringt nur unter voller Ladung. */
  readonly wertung: 'ringe' | 'krug';
  /** Höhe des Ständers über dem Boden (bei Maßstab 1). */
  readonly staender: number;
}

export const BAHN_REGEL: Readonly<Record<Zielbahn, BahnRegel>> = {
  scheiben: { zeitJeZiel: 9, wertung: 'ringe', staender: 70 },
  weite: { zeitJeZiel: 10, wertung: 'ringe', staender: 120 },
  kruege: { zeitJeZiel: 6.5, wertung: 'krug', staender: 40 },
};

/** Ab dieser Ladung und bis zu diesem Abstand von der Mitte (Zielradien) zerspringt ein Krug, sonst bekommt er einen Sprung. */
export const KRUG_LADUNG = 0.9;
export const KRUG_BAUCH = 0.4;

// ------------------------------------------------------------------ Lage der Ziele

export interface ZielLage {
  /** Mitte des Ziels (logische Pixel). */
  x: number;
  y: number;
  /** Radius (logische Pixel). */
  r: number;
  /** Fußpunkt des Ständers am Boden. */
  boden: number;
  /** Maßstab der Tiefe (1 = vorn). */
  massstab: number;
}

/** Maßstab in einer Entfernung (0 = Stand, 1 = weitestes Ziel). */
export function tiefenMassstab(entfernung: number): number {
  return 1.5 / (1 + 2.4 * entfernung);
}

/** Bodenhöhe (logische Pixel) in einer Entfernung. */
export function bodenY(entfernung: number): number {
  const z = ZIELSCHIESSEN_SPIEL;
  return z.horizont + z.bodenTiefe * tiefenMassstab(entfernung) * 0.75;
}

export function zielLage(ziel: Zielscheibe, bahn: Zielbahn): ZielLage {
  const z = ZIELSCHIESSEN_SPIEL;
  const m = tiefenMassstab(ziel.entfernung);
  const r = z.zielRadius * ziel.groesse * m;
  const boden = bodenY(ziel.entfernung);
  return { x: z.fluchtX + ziel.seite * z.seitenweite * m, y: boden - BAHN_REGEL[bahn].staender * m - r, r, boden, massstab: m };
}

// ------------------------------------------------------------------ Wackeln und Wind

/** Phasen des Wackelns je Ziel (aus dem Seed). */
export interface Wackeln {
  readonly phasen: readonly [number, number, number, number];
}

/** Auslenkung des Fadenkreuzes (Einheitskreis, Betrag höchstens etwa 1) zur Zeit t bei Tempo f (1/s). */
export function wackeln(w: Wackeln, f: number, t: number): [number, number] {
  const tau = 2 * Math.PI * f * t;
  const [a, b, c, d] = w.phasen;
  return [
    (0.75 * Math.sin(tau + a) + 0.3 * Math.sin(1.73 * tau + b)) / 1.05,
    (0.7 * Math.sin(0.91 * tau + c) + 0.3 * Math.sin(2.31 * tau + d)) / 1.0,
  ];
}

/** Böenfaktor zur Zeit t (um 1). */
export function boe(wind: Zielwind, phase: number, t: number): number {
  return 1 + wind.boeen * (0.6 * Math.sin((2 * Math.PI * t) / 3.7 + phase) + 0.4 * Math.sin((2 * Math.PI * t) / 1.9 + 2 * phase));
}

/** Seitenversatz des Odems in Pixeln am Ziel (positiv nach rechts). */
export function windVersatz(a: Zielschiessaufgabe, lage: ZielLage, ziel: Zielscheibe, boenFaktor: number): number {
  return a.wind.richtung * a.wind.staerke * boenFaktor * a.fuehrung.abdrift * ZIELSCHIESSEN_SPIEL.wind * ziel.entfernung * lage.r / Math.max(0.2, ziel.groesse);
}

/** Abfall des Odems in Pixeln am Ziel (positiv nach unten): hinter der Reichweite der Ladung. */
export function abfall(f: Zielfuehrung, lage: ZielLage, ziel: Zielscheibe, ladung: number): number {
  const z = ZIELSCHIESSEN_SPIEL;
  const reichweite = f.reichweite * (z.reichweiteLeer + (1 - z.reichweiteLeer) * auf01(ladung));
  return Math.max(0, ziel.entfernung - reichweite) * 10 * z.abfall * lage.r / Math.max(0.2, ziel.groesse);
}

// ------------------------------------------------------------------ Spiel

/** Alles Feste eines Spiels: die Aufgabe des Kerns und die Lage der Ziele. */
export interface Stand {
  readonly aufgabe: Zielschiessaufgabe;
  readonly lagen: readonly ZielLage[];
  readonly wackeln: readonly Wackeln[];
  /** Phase der Böen. */
  readonly boenPhase: number;
  /** Wo das Fadenkreuz nach dem Schwenk steht, relativ zur Zielmitte in Zielradien. */
  readonly ansatz: readonly (readonly [number, number])[];
  /** Startpunkt des Fadenkreuzes vor dem ersten Schwenk. */
  readonly start: readonly [number, number];
}

export function erzeugeStand(aufgabe: Zielschiessaufgabe, seed: number): Stand {
  const z = erzeugeZufall(seed ^ 0x5c1e);
  const lagen = aufgabe.ziele.map((ziel) => zielLage(ziel, aufgabe.bahn));
  return {
    aufgabe,
    lagen,
    wackeln: aufgabe.ziele.map(() => ({ phasen: [z.zahl() * 6.28, z.zahl() * 6.28, z.zahl() * 6.28, z.zahl() * 6.28] as const })),
    boenPhase: z.zahl() * 6.28,
    ansatz: aufgabe.ziele.map(() => {
      const w = z.zahl() * 6.28;
      const abstand = 2.2 + z.zahl() * 1.4;
      return [Math.cos(w) * abstand, Math.sin(w) * abstand] as const;
    }),
    start: [ZIELSCHIESSEN_SPIEL.fluchtX - 120, ZIELSCHIESSEN_SPIEL.horizont + 60],
  };
}

export type Phase = 'schwenk' | 'zielen' | 'laden' | 'flug' | 'treffer' | 'fertig';

export interface Schuss {
  readonly ziel: number;
  /** Ausgang: getroffen, daneben, Zeit um. */
  readonly art: 'treffer' | 'daneben' | 'zeit';
  /** Wo das Fadenkreuz beim Loslassen stand und wo der Odem einschlug (logische Pixel). */
  readonly abX: number;
  readonly abY: number;
  readonly x: number;
  readonly y: number;
  /** Abstand des Einschlags zur Mitte in Zielradien. */
  readonly abstand: number;
  readonly ladung: number;
  /** Krug zersprungen (nur Tonkrüge). */
  readonly zersprungen: boolean;
  /** Wert des Schusses 0–1. */
  readonly wert: number;
  /** Zeit des Loslassens. */
  readonly t: number;
}

export interface Zustand {
  readonly t: number;
  readonly ziel: number;
  readonly phase: Phase;
  readonly phaseSeit: number;
  /** Beginn des aktuellen Ziels (mit Schwenk). */
  readonly zielSeit: number;
  /** Zielpunkt des Spielers ohne Wackeln (logische Pixel). */
  readonly x: number;
  readonly y: number;
  /** Zielpunkt beim Beginn des Schwenks (für die Bewegung). */
  readonly vonX: number;
  readonly vonY: number;
  readonly ladung: number;
  /** Seit wann die Ladung voll ist. */
  readonly vollSeit: number | null;
  /** Nach dem Verpuffen muss der Spieler erst loslassen, bevor er neu lädt. */
  readonly gesperrt: boolean;
  readonly verpufft: number;
  readonly schuesse: readonly Schuss[];
}

export interface Eingabe {
  /** Zeigerposition (logische Pixel); hat Vorrang vor den Tasten. */
  readonly zeigerX: number | null;
  readonly zeigerY: number | null;
  /** Tasten: Richtung −1, 0, 1. */
  readonly dx: number;
  readonly dy: number;
  readonly fein: boolean;
  /** Ladetaste gehalten. */
  readonly laden: boolean;
}

export const KEINE_EINGABE: Eingabe = { zeigerX: null, zeigerY: null, dx: 0, dy: 0, fein: false, laden: false };

export function startZustand(s: Stand): Zustand {
  return {
    t: 0, ziel: 0, phase: 'schwenk', phaseSeit: 0, zielSeit: 0, x: s.start[0], y: s.start[1], vonX: s.start[0], vonY: s.start[1],
    ladung: 0, vollSeit: null, gesperrt: false, verpufft: 0, schuesse: [],
  };
}

/** Ansatzpunkt des Fadenkreuzes nach dem Schwenk zu Ziel i. */
function ansatzpunkt(s: Stand, i: number): [number, number] {
  const l = s.lagen[i]!;
  const [ax, ay] = s.ansatz[i]!;
  // in Zielradien, aber nicht weiter als ein Stück neben dem Ziel (große Krüge)
  const r = Math.min(Math.max(l.r, 14), 34);
  return [l.x + ax * r, l.y + ay * r];
}

/** Unruhe der Hand: 1 beim Zielen und Laden, wächst über die Haltezeit. */
export function unruhe(s: Stand, z: Zustand): number {
  if (z.phase !== 'laden' || z.vollSeit === null) return 1;
  const u = auf01((z.t - z.vollSeit) / Math.max(0.05, s.aufgabe.fuehrung.haltezeit));
  return 1 + (ZIELSCHIESSEN_SPIEL.haltUnruhe - 1) * u;
}

/** Wo das Fadenkreuz gerade steht (mit Wackeln). */
export function fadenkreuz(s: Stand, z: Zustand): [number, number] {
  const i = Math.min(z.ziel, s.lagen.length - 1);
  const l = s.lagen[i]!;
  const f = s.aufgabe.fuehrung;
  const amp = f.zittern * l.r * unruhe(s, z);
  const [wx, wy] = wackeln(s.wackeln[i]!, f.zitterTempo, z.t);
  return [z.x + wx * amp, z.y + wy * amp];
}

/** Verbleibende Zeit für das aktuelle Ziel (s). */
export function restzeit(s: Stand, z: Zustand): number {
  return Math.max(0, z.zielSeit + BAHN_REGEL[s.aufgabe.bahn].zeitJeZiel - z.t);
}

/** Flugzeit des Odems zum Ziel i. */
export function flugzeit(s: Stand, i: number): number {
  return ZIELSCHIESSEN_SPIEL.flug[0] + ZIELSCHIESSEN_SPIEL.flug[1] * s.aufgabe.ziele[i]!.entfernung;
}

/** Der Schuss beim Loslassen: Einschlag aus Fadenkreuz, Wind und Abfall; Wert nach der Zielbahn. */
export function schiesse(s: Stand, z: Zustand): Schuss {
  const i = z.ziel;
  const ziel = s.aufgabe.ziele[i]!;
  const l = s.lagen[i]!;
  const [abX, abY] = fadenkreuz(s, z);
  const x = abX + windVersatz(s.aufgabe, l, ziel, boe(s.aufgabe.wind, s.boenPhase, z.t));
  const y = abY + abfall(s.aufgabe.fuehrung, l, ziel, z.ladung);
  const abstand = Math.hypot(x - l.x, y - l.y) / l.r;
  const treffer = abstand <= 1;
  let wert = 0;
  let zersprungen = false;
  if (treffer) {
    switch (BAHN_REGEL[s.aufgabe.bahn].wertung) {
      case 'ringe':
        wert = 1 - 0.9 * abstand;
        break;
      case 'krug':
        // zerspringen lässt ihn nur ein kräftiger Odem in den Bauch; sonst bekommt er einen Sprung
        zersprungen = z.ladung >= KRUG_LADUNG && abstand <= KRUG_BAUCH;
        wert = zersprungen ? 1 - 0.2 * abstand : 0.4 * (1 - abstand);
        break;
    }
  }
  return { ziel: i, art: treffer ? 'treffer' : 'daneben', abX, abY, x, y, abstand, ladung: z.ladung, zersprungen, wert, t: z.t };
}

const begrenze = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

/** Ein Simulationsschritt (rein: liefert einen neuen Zustand). */
export function schritt(s: Stand, z: Zustand, e: Eingabe, dt: number = ZIELSCHIESSEN_SPIEL.dt): Zustand {
  if (z.phase === 'fertig') return z;
  const t = z.t + dt;
  const f = s.aufgabe.fuehrung;
  const n = s.aufgabe.ziele.length;
  const neu = (teil: Partial<Zustand>): Zustand => ({ ...z, t, ...teil });
  const naechstes = (schuesse: readonly Schuss[]): Zustand => {
    const ziel = z.ziel + 1;
    if (ziel >= n) return neu({ phase: 'fertig', phaseSeit: t, schuesse, ladung: 0, vollSeit: null });
    return neu({ ziel, phase: 'schwenk', phaseSeit: t, zielSeit: t, schuesse, vonX: z.x, vonY: z.y, ladung: 0, vollSeit: null, gesperrt: e.laden });
  };

  switch (z.phase) {
    case 'schwenk': {
      const u = auf01((t - z.phaseSeit) / Math.max(0.05, f.schwenkzeit));
      const [zx, zy] = ansatzpunkt(s, z.ziel);
      const g = u * u * (3 - 2 * u);
      const x = z.vonX + (zx - z.vonX) * g, y = z.vonY + (zy - z.vonY) * g;
      return u >= 1 ? neu({ x, y, phase: 'zielen', phaseSeit: t, gesperrt: z.gesperrt && e.laden }) : neu({ x, y, gesperrt: z.gesperrt && e.laden });
    }
    case 'zielen':
    case 'laden': {
      // Zielen: Zeiger setzt den Zielpunkt, Tasten schieben ihn
      let x = z.x, y = z.y;
      if (e.zeigerX !== null && e.zeigerY !== null) {
        x = e.zeigerX;
        y = e.zeigerY;
      } else {
        const v = e.fein ? ZIELSCHIESSEN_SPIEL.tempoFein : ZIELSCHIESSEN_SPIEL.tempo;
        x += e.dx * v * dt;
        y += e.dy * v * dt;
      }
      x = begrenze(x, 0, BREITE);
      y = begrenze(y, 0, HOEHE);
      if (restzeit(s, { ...z, t }) <= 0) {
        const verfehlt: Schuss = { ziel: z.ziel, art: 'zeit', abX: x, abY: y, x, y, abstand: Infinity, ladung: 0, zersprungen: false, wert: 0, t };
        return naechstes([...z.schuesse, verfehlt]);
      }
      const gesperrt = z.gesperrt && e.laden;
      if (z.phase === 'zielen') {
        if (e.laden && !gesperrt) return neu({ x, y, gesperrt, phase: 'laden', phaseSeit: t, ladung: 0, vollSeit: null });
        return neu({ x, y, gesperrt });
      }
      // Laden: loslassen schießt
      if (!e.laden) {
        const schuss = schiesse(s, { ...z, t, x, y });
        return neu({ x, y, phase: 'flug', phaseSeit: t, schuesse: [...z.schuesse, schuss], ladung: 0, vollSeit: null });
      }
      const ladung = Math.min(1, z.ladung + dt / Math.max(0.05, f.aufladezeit));
      const vollSeit = z.vollSeit ?? (ladung >= 1 ? t : null);
      if (vollSeit !== null && t - vollSeit > f.haltezeit) {
        // verpufft: die Ladung ist weg, erst loslassen, dann neu laden
        return neu({ x, y, phase: 'zielen', phaseSeit: t, ladung: 0, vollSeit: null, gesperrt: true, verpufft: z.verpufft + 1 });
      }
      return neu({ x, y, ladung, vollSeit });
    }
    case 'flug':
      return t - z.phaseSeit >= flugzeit(s, z.ziel) ? neu({ phase: 'treffer', phaseSeit: t }) : neu({});
    case 'treffer':
      return t - z.phaseSeit >= ZIELSCHIESSEN_SPIEL.trefferZeit ? naechstes(z.schuesse) : neu({});
    default:
      return z.phase satisfies 'fertig';
  }
}

/** Summe der Werte aller Schüsse. */
export function punkte(z: Pick<Zustand, 'schuesse'>): number {
  return z.schuesse.reduce((a, x) => a + x.wert, 0);
}

// ------------------------------------------------------------------ Schützen (Referenz, Testmodus)

export type Schuetze = (z: Zustand) => Eingabe;
export type SchuetzenArt = 'ideal' | 'sauber' | Testmodus;

interface Profil {
  /** Anteil von Wind und Abfall, den der Schütze einrechnet. */
  readonly vorhalt: number;
  /** Fester Zielfehler je Ziel in Zielradien (Streuung). */
  readonly fehler: number;
  /** Loslassen: im ruhigsten Moment (vorausschauend), wenn das Fadenkreuz nah genug ist, oder sofort bei voller Ladung. */
  readonly loslassen: 'bester' | 'ruhig' | 'sofort';
  /** Schwelle für „ruhig“: Ausschlag als Anteil des größten. */
  readonly schwelle: number;
  /** Verzögerung nach der vollen Ladung bzw. dem ruhigen Moment (s). */
  readonly verzoegerung: number;
  /** So lange zielt er nach dem Schwenk, bevor er lädt (s). */
  readonly bedenkzeit: number;
}

const PROFILE: Readonly<Record<SchuetzenArt, Profil>> = {
  ideal: { vorhalt: 1, fehler: 0.05, loslassen: 'bester', schwelle: 0, verzoegerung: 0, bedenkzeit: 0.3 },
  gut: { vorhalt: 0.9, fehler: 0.12, loslassen: 'ruhig', schwelle: 0.3, verzoegerung: 0.05, bedenkzeit: 0.9 },
  mittel: { vorhalt: 0.75, fehler: 0.2, loslassen: 'ruhig', schwelle: 0.45, verzoegerung: 0.1, bedenkzeit: 1.4 },
  sauber: { vorhalt: 0.5, fehler: 0.1, loslassen: 'sofort', schwelle: 1, verzoegerung: 0.1, bedenkzeit: 0.8 },
  schwach: { vorhalt: 0.25, fehler: 0.45, loslassen: 'sofort', schwelle: 1, verzoegerung: 0.3, bedenkzeit: 2 },
};

/** Ausschlag des Wackelns (Betrag) zur Zeit t für Ziel i, ohne Haltunruhe, als Anteil des größten. */
function ausschlag(s: Stand, i: number, t: number): number {
  const [wx, wy] = wackeln(s.wackeln[i]!, s.aufgabe.fuehrung.zitterTempo, t);
  return Math.hypot(wx, wy) / 1.45;
}

/**
 * Erzeugt einen simulierten Schützen.
 * - `ideal`: Referenz für p = 1 – rechnet Wind und Abfall ganz ein und sucht in der Haltezeit den ruhigsten Moment.
 * - `sauber`: Referenz für p = 0,30 – hält halb vor, lässt bei voller Ladung los.
 * - `gut` / `mittel` / `schwach`: Testmodus mit Zielfehler, weniger Vorhalt und schlechterem Moment.
 */
export function erzeugeSchuetze(art: SchuetzenArt, s: Stand, seed = 1): Schuetze {
  const pr = PROFILE[art];
  const zufall = erzeugeZufall(seed ^ 0x7a11);
  const fehler = s.aufgabe.ziele.map(() => [zufall.gauss() * pr.fehler, zufall.gauss() * pr.fehler] as const);
  const f = s.aufgabe.fuehrung;
  /** Beim besten Schützen: geplanter Zeitpunkt des Loslassens je Ziel. */
  const plan = new Map<number, number>();

  return (z) => {
    if (z.phase !== 'zielen' && z.phase !== 'laden') return KEINE_EINGABE;
    const i = z.ziel;
    const ziel = s.aufgabe.ziele[i]!;
    const l = s.lagen[i]!;
    // Zielpunkt: Mitte, gegen Wind und Abfall vorgehalten (bei voller Ladung), dazu der eigene Fehler
    const wind = windVersatz(s.aufgabe, l, ziel, boe(s.aufgabe.wind, s.boenPhase, z.t));
    const fall = abfall(f, l, ziel, 1);
    const zx = l.x - pr.vorhalt * wind + fehler[i]![0] * l.r;
    const zy = l.y - pr.vorhalt * fall + fehler[i]![1] * l.r;
    const zielen = { zeigerX: zx, zeigerY: zy, dx: 0, dy: 0, fein: false };
    if (z.phase === 'zielen') {
      const bereit = z.t - z.zielSeit >= f.schwenkzeit + pr.bedenkzeit && !z.gesperrt;
      return { ...zielen, laden: bereit };
    }
    // Laden
    if (z.vollSeit === null) return { ...zielen, laden: true };
    const seitVoll = z.t - z.vollSeit;
    const spaetestens = Math.max(0, f.haltezeit - 0.1);
    switch (pr.loslassen) {
      case 'sofort':
        return { ...zielen, laden: seitVoll < Math.min(pr.verzoegerung, spaetestens) };
      case 'ruhig': {
        const ruhig = ausschlag(s, i, z.t - pr.verzoegerung) <= pr.schwelle;
        return { ...zielen, laden: !(ruhig || seitVoll >= spaetestens) };
      }
      case 'bester': {
        if (!plan.has(i)) {
          // vorausschauend: der ruhigste Zeitpunkt in der Haltezeit (Unruhe wächst mit der Zeit)
          let bester = z.t, wert = Infinity;
          for (let u = 0; u <= spaetestens; u += ZIELSCHIESSEN_SPIEL.dt) {
            const w = ausschlag(s, i, z.t + u) * (1 + (ZIELSCHIESSEN_SPIEL.haltUnruhe - 1) * (u / Math.max(0.05, f.haltezeit)));
            if (w < wert) {
              wert = w;
              bester = z.t + u;
            }
          }
          plan.set(i, bester);
        }
        return { ...zielen, laden: z.t < plan.get(i)! - 1e-9 };
      }
    }
  };
}

/** Simuliert ein ganzes Schießen mit einem Schützen. */
export function simuliere(s: Stand, schuetze: Schuetze, maxZeit = 300): Zustand {
  let z = startZustand(s);
  while (z.phase !== 'fertig' && z.t < maxZeit) z = schritt(s, z, schuetze(z));
  return z;
}

// ------------------------------------------------------------------ Wertung

export interface Referenz {
  /** Punkte des idealen Schützen (p = 1). */
  ideal: number;
  /** Punkte des sauberen Schützen (p = 0,30). */
  sauber: number;
}

export function referenz(s: Stand): Referenz {
  const ideal = Math.max(0.5, punkte(simuliere(s, erzeugeSchuetze('ideal', s))));
  const roh = punkte(simuliere(s, erzeugeSchuetze('sauber', s)));
  const [min, max] = ZIELSCHIESSEN_SPIEL.sauberAnteil;
  return { ideal, sauber: begrenze(roh, min * ideal, max * ideal) };
}

/** p aus den Punkten, stückweise linear und monoton: 0 → 0, sauber → 0,30, ideal (und mehr) → 1. */
export function zielP(pkt: number, ref: Referenz): number {
  if (!Number.isFinite(pkt) || pkt <= 0) return 0;
  const ps = ZIELSCHIESSEN_SPIEL.pSauber;
  if (pkt <= ref.sauber) return auf01(ps * (pkt / ref.sauber));
  return auf01(ps + (1 - ps) * ((pkt - ref.sauber) / Math.max(1e-6, ref.ideal - ref.sauber)));
}

export interface Auswertung {
  p: number;
  teilwerte: Record<string, number>;
}

export function werteAus(s: Stand, z: Zustand, ref: Referenz): Auswertung {
  const pkt = punkte(z);
  const treffer = z.schuesse.filter((x) => x.art === 'treffer').length;
  return {
    p: zielP(pkt, ref),
    teilwerte: {
      punkte: pkt,
      treffer,
      ziele: s.aufgabe.ziele.length,
      zersprungen: z.schuesse.filter((x) => x.zersprungen).length,
      verpufft: z.verpufft,
      ideal: ref.ideal,
      sauber: ref.sauber,
      zeit: z.t,
    },
  };
}
