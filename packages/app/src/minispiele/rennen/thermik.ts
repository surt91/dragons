/**
 * Thermik im Flugrennen: warme, aufsteigende Luftschlieren. Jede Schliere ist eine feste, geschwungene Bahn, die unten
 * ausläuft und sich oben einrollt; auf ihr wandern Pinselstriche nach oben (dicker Kopf, langer dünner Schweif). So
 * zeigt die Form die Richtung, nicht nur die Farbe.
 *
 * Die Zone wirkt genau in ihrem Rechteck, und das sieht man: An beiden Seiten stehen kräftige Schlieren dicht am Rand,
 * die nie ganz abreißen, und am oberen Rand rollen sich die Kringel ein. Nichts ragt hinaus.
 *
 * Die Form hängt nur von der Lage der Zone ab (`schlierenDer`), der Rest ist reine Geometrie in px mit Ursprung in der
 * linken oberen Ecke der Zone.
 */

/** Zone auf dem Bildschirm, px. */
export interface Feld {
  readonly x: number;
  readonly y: number;
  readonly b: number;
  readonly h: number;
}

/** Farben der Schlieren: Tusche, helle Lavierung darunter (hebt sie von dunklem Fels ab) und Schimmer der Zone (`r, g, b`). */
export interface ThermikFarben {
  readonly strich: string;
  readonly lavierung: string;
  readonly schimmer: string;
}

/** Ein Punkt der Bahn mit seiner Normalen und der Bahnlänge bis hierher, px. */
interface Bahnpunkt {
  readonly x: number;
  readonly y: number;
  readonly nx: number;
  readonly ny: number;
  readonly s: number;
}

export interface Schliere {
  readonly bahn: readonly Bahnpunkt[];
  readonly laenge: number;
  /** Halbe Breite des Strichs an seiner dicksten Stelle, px. */
  readonly staerke: number;
  /** Anteil der Stärke, der zwischen zwei Strichen stehen bleibt (am Rand der Zone größer: Er reißt nie ab). */
  readonly grund: number;
  /** Abstand zweier Striche auf der Bahn, px, und ihr Versatz (0–1). */
  readonly abstand: number;
  readonly phase: number;
}

/** Tempo der Striche auf ihrer Bahn, px/s. */
export const STEIGEN = 46;
/** Die helle Lavierung unter der Tusche ist so viel breiter als sie. */
export const LAVIERUNG = 3;
/** Halbe Breite des dicksten Strichs, px. */
const STAERKE_MAX = 1.8;
/** So weit bleibt die Bahnmitte vom Rand der Zone weg, damit Strich und Lavierung innen bleiben, px. */
const RAND = STAERKE_MAX * LAVIERUNG;

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

/** Zahlenfolge 0–1 aus einer Saat (mulberry32), nur für die Form des Bildes. */
function folge(saat: number): () => number {
  let a = saat | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Bahnform {
  readonly x: number;
  readonly unten: number;
  readonly oben: number;
  /** Halbmesser des Kringels am oberen Ende, seine Drehrichtung (1 nach rechts) und wie weit er sich einrollt (Bogenmaß; 0: gar nicht). */
  readonly kringel: number;
  readonly richtung: 1 | -1;
  readonly drehung: number;
}

/** Schwung der Luft: für alle Schlieren einer Zone derselbe, damit sie wie eine Strömung nebeneinander herziehen. */
interface Schwung {
  readonly ausschlag: number;
  readonly laenge: number;
  readonly versatz: number;
}

/** Bahn einer Schliere: im Schwung der Luft nach oben, am Ende eingerollt. */
function bahn(f: Bahnform, schwung: Schwung): readonly Bahnpunkt[] {
  const punkte: [number, number][] = [];
  const ansatz = f.oben + f.kringel;
  const schritte = Math.max(6, Math.ceil((f.unten - ansatz) / 7));
  for (let i = 0; i <= schritte; i++) {
    const y = ansatz + (f.unten - ansatz) * (1 - i / schritte);
    // Zum Kringel hin läuft der Schwung aus: Die Bahn setzt dort senkrecht an, ohne Knick
    const ruhe = f.drehung > 0 ? glatt((y - ansatz) / 40) : 1;
    punkte.push([f.x + schwung.ausschlag * ruhe * Math.sin((y / schwung.laenge) * 2 * Math.PI + schwung.versatz + f.x * 0.012), y]);
  }
  for (let w = 0.3; w <= f.drehung; w += 0.3) {
    const r = f.kringel * (1 - 0.1 * w);
    punkte.push([f.x + f.richtung * (f.kringel - r * Math.cos(w)), ansatz - r * Math.sin(w)]);
  }
  let s = 0;
  return punkte.map(([x, y], i) => {
    const [vx, vy] = punkte[Math.max(0, i - 1)]!;
    const [wx, wy] = punkte[Math.min(punkte.length - 1, i + 1)]!;
    const l = Math.hypot(wx - vx, wy - vy) || 1;
    if (i > 0) s += Math.hypot(x - vx, y - vy);
    return { x, y, nx: -(wy - vy) / l, ny: (wx - vx) / l, s };
  });
}

/** Die Schlieren einer Zone der Größe `b` × `h`; gleiche Saat, gleiche Form. */
export function schlierenDer(b: number, h: number, saat: number): readonly Schliere[] {
  const z = folge(saat);
  const zwischen = (von: number, bis: number): number => von + z() * (bis - von);
  const schwung: Schwung = { ausschlag: 7, laenge: zwischen(115, 145), versatz: z() * 2 * Math.PI };
  const schlieren: Schliere[] = [];
  const setze = (form: Bahnform, staerke: number, grund: number): void => {
    const punkte = bahn(form, schwung);
    schlieren.push({ bahn: punkte, laenge: punkte.at(-1)!.s, staerke, grund, abstand: zwischen(75, 130), phase: z() });
  };
  /** Bündel gleichlaufender Schlieren, deren Kringel ineinanderliegen: außen die längste, nach innen kürzer und dünner. */
  const buendel = (x: number, unten: number, oben: number, kringel: number, richtung: 1 | -1, abstaende: readonly number[], staerke: number, grund: number): void => {
    abstaende.forEach((d, i) => {
      setze({
        x: x + richtung * d, unten: unten - (i === 0 ? 0 : zwischen(4, 40)), oben: oben + d, kringel: kringel - d, richtung,
        drehung: i === 0 ? 2.1 * Math.PI : zwischen(0.5, 1.1) * Math.PI,
      }, staerke * (1 - 0.18 * i), grund * (1 - 0.2 * i));
    });
  };
  const unten = h - RAND;

  // Ränder: dichte, kräftige Bündel über die ganze Höhe, nach innen eingerollt
  const seite = RAND + schwung.ausschlag;
  buendel(seite, unten, RAND, 20, 1, [0, 5, 10.5], STAERKE_MAX, 0.55);
  buendel(b - seite, unten, RAND, 20, -1, [0, 5, 10.5], STAERKE_MAX, 0.55);

  // Dazwischen lockerer: Kringel am oberen Rand im Wechsel mit niedrigeren, dazu freie Striche in halber Höhe
  const innen = seite + 46;
  const frei = b - 2 * innen;
  const anzahl = Math.max(1, Math.round(frei / 40));
  for (let i = 0; i < anzahl; i++) {
    const x = innen + (frei * (i + 0.5)) / anzahl + zwischen(-5, 5);
    const richtung = z() < 0.5 ? 1 : -1;
    if (i % 2 === 0) buendel(x, unten - zwischen(0, 16), RAND, zwischen(12, 17), richtung, [0, 5], 1.6, 0.25);
    else buendel(x, unten - zwischen(0, 30), zwischen(36, 58), zwischen(8, 11), richtung, [0], 1.4, 0.2);
    // Freie Striche liegen auf der Rückseite des Kringels, dort ist Platz
    for (const d of [zwischen(8, 11), zwischen(16, 20)]) {
      const oben = zwischen(14, 85);
      setze({ x: x - richtung * d, unten: Math.min(unten, oben + zwischen(55, 105)), oben, kringel: 0, richtung, drehung: 0 }, zwischen(0.9, 1.5), 0.15);
    }
  }
  return schlieren;
}

/** Halbe Breite einer Schliere an der Bahnlänge `s`: läuft an beiden Enden aus, dazwischen wandern die Striche hinauf. */
export function breiteBei(l: Schliere, s: number, zeit: number): number {
  const u = (s - zeit * STEIGEN) / l.abstand + l.phase;
  const strich = Math.sin(Math.PI * (u - Math.floor(u)) ** 1.8) ** 2;
  return l.staerke * glatt(s / 40) * glatt((l.laenge - s) / 45) * (l.grund + (1 - l.grund) * strich);
}

/**
 * Legt alle Schlieren als Bänder in einen Pfad (ein Füllen für alle, das hält die Zeichenzeit klein). `breiten` sind die
 * halben Breiten je Schliere und Bahnpunkt, `faktor` macht sie breiter (Lavierung).
 */
function baender(ctx: CanvasRenderingContext2D, schlieren: readonly Schliere[], breiten: readonly (readonly number[])[], faktor: number): void {
  ctx.beginPath();
  schlieren.forEach((l, k) => {
    const breite = breiten[k]!;
    l.bahn.forEach((p, i) => {
      const w = breite[i]! * faktor;
      if (i === 0) ctx.moveTo(p.x + p.nx * w, p.y + p.ny * w);
      else ctx.lineTo(p.x + p.nx * w, p.y + p.ny * w);
    });
    for (let i = l.bahn.length - 1; i >= 0; i--) {
      const p = l.bahn[i]!;
      const w = breite[i]! * faktor;
      ctx.lineTo(p.x - p.nx * w, p.y - p.ny * w);
    }
    ctx.closePath();
  });
}

/** Zeichnet die Schlieren einer Zone; bei „Weniger Bewegung“ ist `zeit` fest. */
export function zeichneThermik(
  ctx: CanvasRenderingContext2D, feld: Feld, schlieren: readonly Schliere[], farben: ThermikFarben, zeit: number,
): void {
  ctx.save();
  ctx.translate(feld.x, feld.y);

  // Schimmer: ein weicher Fleck, der vor dem Rand der Zone ausläuft (kein Kasten)
  ctx.save();
  ctx.translate(feld.b / 2, feld.h / 2);
  ctx.scale(feld.b / 2, feld.h / 2);
  const schimmer = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  schimmer.addColorStop(0, `rgba(${farben.schimmer}, 0.36)`);
  schimmer.addColorStop(0.6, `rgba(${farben.schimmer}, 0.24)`);
  schimmer.addColorStop(1, `rgba(${farben.schimmer}, 0)`);
  ctx.fillStyle = schimmer;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();

  const breiten = schlieren.map((l) => l.bahn.map((p) => breiteBei(l, p.s, zeit)));
  baender(ctx, schlieren, breiten, LAVIERUNG);
  ctx.fillStyle = farben.lavierung;
  ctx.fill();
  baender(ctx, schlieren, breiten, 1);
  ctx.fillStyle = farben.strich;
  ctx.fill();
  ctx.restore();
}
