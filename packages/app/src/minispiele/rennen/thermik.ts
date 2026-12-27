/**
 * Thermik im Flugrennen: warme Luft, die sich in wenigen dünnen Linien langsam von unten nach oben schlängelt
 * (Auftraggeber 2026-12-27: schlicht, prozedural bewegt). Jede Linie steht an ihrem Platz in der Zone; auf ihr steigen
 * Schwaden auf, und die Windungen wandern mit nach oben, etwas langsamer als die Schwaden. So zeigt die Bewegung die
 * Richtung, nicht nur die Farbe. Unten ist die Luft ruhig, nach oben hin pendelt sie weiter aus.
 *
 * Die Zone wirkt genau in ihrem Rechteck: An beiden Seiten steht eine Linie dicht am Rand, die nie ganz abreißt, und
 * die Linien füllen die ganze Höhe. Nichts ragt hinaus.
 *
 * Alles folgt aus Lage der Zone und Zeit (`linienDer`, `linieBei`), reine Geometrie in px mit Ursprung in der linken
 * oberen Ecke der Zone.
 */

/** Zone auf dem Bildschirm, px. */
export interface Feld {
  readonly x: number;
  readonly y: number;
  readonly b: number;
  readonly h: number;
}

/** Farben der Linien: Tusche, helle Lavierung darunter (hebt sie von dunklem Fels ab) und Schimmer der Zone (`r, g, b`). */
export interface ThermikFarben {
  readonly strich: string;
  readonly lavierung: string;
  readonly schimmer: string;
}

export interface Luftlinie {
  /** Platz der Linie in der Zone, px. */
  readonly x: number;
  /** Halbe Breite an der dicksten Stelle, px. */
  readonly staerke: number;
  /** Anteil der Stärke, der zwischen zwei Schwaden stehen bleibt (am Rand der Zone größer: Er reißt nie ab). */
  readonly grund: number;
  /** Höhe, nach der sich die Schwaden wiederholen, px, und ihr Versatz (0–1). */
  readonly abstand: number;
  readonly phase: number;
  /** Länge der Windungen, px, und ihr Versatz im Bogenmaß; die kleine Windung überlagert die große. */
  readonly welle: number;
  readonly versatz: number;
  readonly kleineWelle: number;
  readonly kleinerVersatz: number;
}

/** Eine Stelle der Linie: Mitte, Normale und halbe Breite, px. */
export interface Linienpunkt {
  readonly x: number;
  readonly y: number;
  readonly nx: number;
  readonly ny: number;
  readonly w: number;
}

/** Tempo der Schwaden und der Windungen nach oben, px/s; der Unterschied lässt die Schwaden sich schlängeln. */
export const STEIGEN = 30;
const WINDEN = 19;
const KLEIN_WINDEN = 26;
/** Die helle Lavierung unter der Tusche ist so viel breiter als sie. */
export const LAVIERUNG = 2.8;
/** Halbe Breite der dicksten Linie, Ausschlag der Windungen unten und oben, Abstand der Linien und der Stützpunkte, px. */
const STAERKE_MAX = 1.35;
const AUSSCHLAG = [4, 9] as const;
const LINIENABSTAND = 42;
const SCHRITT = 6;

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

/** Die Linien einer Zone der Größe `b` × `h`; gleiche Saat, gleiche Linien. */
export function linienDer(b: number, h: number, saat: number): readonly Luftlinie[] {
  const z = folge(saat);
  const zwischen = (von: number, bis: number): number => von + z() * (bis - von);
  const welle = zwischen(72, 88);
  const versatz = z() * 2 * Math.PI;
  const rand = AUSSCHLAG[1] + STAERKE_MAX * LAVIERUNG;
  const luecken = Math.max(2, Math.round((b - 2 * rand) / LINIENABSTAND));
  return Array.from({ length: luecken + 1 }, (_, i): Luftlinie => {
    const aussen = i === 0 || i === luecken;
    const x = rand + ((b - 2 * rand) * i) / luecken + (aussen ? 0 : zwischen(-7, 7));
    return {
      x,
      staerke: aussen ? STAERKE_MAX : zwischen(0.8, 1.15),
      grund: aussen ? 0.6 : 0.12,
      abstand: h * zwischen(0.95, 1.3),
      phase: z(),
      // Nachbarn schwingen fast gleich, damit es wie eine Strömung aussieht
      welle: welle * zwischen(0.94, 1.06),
      versatz: versatz + x * 0.011,
      kleineWelle: welle * zwischen(0.5, 0.62),
      kleinerVersatz: z() * 2 * Math.PI,
    };
  });
}

/** Mitte einer Linie auf der Höhe `y`: Die Windungen wandern nach oben und schlagen dort weiter aus. */
export function mitteBei(l: Luftlinie, h: number, y: number, zeit: number): number {
  const ausschlag = AUSSCHLAG[1] + (AUSSCHLAG[0] - AUSSCHLAG[1]) * glatt(y / h);
  const gross = Math.sin((2 * Math.PI * (y + zeit * WINDEN)) / l.welle + l.versatz);
  const klein = Math.sin((2 * Math.PI * (y + zeit * KLEIN_WINDEN)) / l.kleineWelle + l.kleinerVersatz);
  return l.x + ausschlag * (0.75 * gross + 0.25 * klein);
}

/** Halbe Breite einer Linie auf der Höhe `y`: Schwaden steigen auf, an beiden Enden der Zone läuft sie aus. */
export function breiteBei(l: Luftlinie, h: number, y: number, zeit: number): number {
  const u = (y + zeit * STEIGEN) / l.abstand + l.phase;
  const schwade = Math.sin(Math.PI * (u - Math.floor(u))) ** 1.5;
  return l.staerke * glatt(y / 45) * glatt((h - y) / 35) * (l.grund + (1 - l.grund) * schwade);
}

/** Die Linie zum Zeitpunkt `zeit`, von oben nach unten. */
export function linieBei(l: Luftlinie, h: number, zeit: number): readonly Linienpunkt[] {
  const n = Math.ceil(h / SCHRITT);
  return Array.from({ length: n + 1 }, (_, i): Linienpunkt => {
    const y = (h * i) / n;
    const neigung = (mitteBei(l, h, y + 1, zeit) - mitteBei(l, h, y - 1, zeit)) / 2;
    const laenge = Math.hypot(neigung, 1);
    return { x: mitteBei(l, h, y, zeit), y, nx: 1 / laenge, ny: -neigung / laenge, w: breiteBei(l, h, y, zeit) };
  });
}

/** Füllt alle Linien als Bänder in einem Zug (hält die Zeichenzeit klein); `faktor` macht sie breiter (Lavierung). */
function baender(ctx: CanvasRenderingContext2D, linien: readonly (readonly Linienpunkt[])[], faktor: number, farbe: string): void {
  ctx.beginPath();
  for (const punkte of linien) {
    punkte.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x + p.nx * p.w * faktor, p.y + p.ny * p.w * faktor);
    });
    for (let i = punkte.length - 1; i > 0; i--) {
      const p = punkte[i]!;
      ctx.lineTo(p.x - p.nx * p.w * faktor, p.y - p.ny * p.w * faktor);
    }
    ctx.closePath();
  }
  ctx.fillStyle = farbe;
  ctx.fill();
}

/** Zeichnet die Thermik einer Zone; bei „Weniger Bewegung“ ist `zeit` fest. */
export function zeichneThermik(
  ctx: CanvasRenderingContext2D, feld: Feld, linien: readonly Luftlinie[], farben: ThermikFarben, zeit: number,
): void {
  ctx.save();
  ctx.translate(feld.x, feld.y);

  // Schimmer: ein weicher Fleck, der vor dem Rand der Zone ausläuft (kein Kasten)
  ctx.save();
  ctx.translate(feld.b / 2, feld.h / 2);
  ctx.scale(feld.b / 2, feld.h / 2);
  const schimmer = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  schimmer.addColorStop(0, `rgba(${farben.schimmer}, 0.34)`);
  schimmer.addColorStop(0.5, `rgba(${farben.schimmer}, 0.25)`);
  schimmer.addColorStop(0.8, `rgba(${farben.schimmer}, 0.09)`);
  schimmer.addColorStop(1, `rgba(${farben.schimmer}, 0)`);
  ctx.fillStyle = schimmer;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();

  const jetzt = linien.map((l) => linieBei(l, feld.h, zeit));
  baender(ctx, jetzt, LAVIERUNG, farben.lavierung);
  baender(ctx, jetzt, 1, farben.strich);
  ctx.restore();
}
