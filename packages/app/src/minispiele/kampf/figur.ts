/**
 * Die Kampffigur: die schmale Schicht zwischen dem Kampf und der Darstellung. Das Spiel sagt je Zustand, welche Bewegung
 * es braucht (`Bewegungswunsch`: Ansage mit grobem und feinem Zeichen, Ausführung eines Kommandos, getroffen,
 * verbeugen), und die Figur zeichnet sie samt den Bändern, die noch hängen. Nur diese Datei kennt die Darstellung.
 *
 * Platzhalter (Bewegungen der Darstellung folgen im Zweig `kampf-darstellung`): Bis die echten Bewegungen da sind, steht
 * die Figur in den vorhandenen Bewegungen `ruhe` und `feuerspucken` und wird als Ganzes geneigt, gestaucht und verschoben;
 * über dem Drachen steht ein kleines gezeichnetes Haltungszeichen, die feinen Zeichen sind einfache gezeichnete Zeichen an
 * der Stelle des Körpers (Krallenspuren, glühende Nüstern, zuckende Schweifspitze, gesträubte Schuppen), die Bänder
 * einfache Schleifen. `vorlaeufig` sagt es dem Spiel, das es
 * kennzeichnet (Regel 10). Getauscht wird nur diese Datei.
 */
import type { Aussehen, FeinesZeichen, Kommando, Zeichen } from '@drachen/kern';
import { mische } from '@drachen/darstellung';
import { type SpielFigur, drachenSpielFigur } from '../../lib/drachenbilder.ts';
import type { Band } from './texte.ts';

/** Was das Spiel von der Figur gerade sehen will. `t` (beim Zeichnen) zählt ab dem Beginn des Wunschs. */
export type Bewegungswunsch =
  | { readonly art: 'bereit' }
  /** Ansage: Haltung des groben Zeichens; das feine Zeichen erscheint ab `feinAb` Sekunden. */
  | { readonly art: 'ansage'; readonly zeichen: Zeichen; readonly fein: FeinesZeichen | null; readonly feinAb: number }
  | { readonly art: 'ausfuehrung'; readonly kommando: Kommando }
  | { readonly art: 'getroffen' }
  | { readonly art: 'verbeugen' };

export interface Kampffigur {
  /** Größe des Rahmens (logische Pixel); die Figur blickt nach rechts. */
  readonly breite: number;
  readonly hoehe: number;
  /** Bodenpunkt im Rahmen (Mitte zwischen den Füßen). */
  readonly boden: readonly [number, number];
  /** Platzhalter-Bewegungen (bis die Darstellung sie liefert). */
  readonly vorlaeufig: boolean;
  /**
   * Zeichnet die Figur in ihren Rahmen (0, 0)–(breite, hoehe). `t`: Sekunden seit Beginn des Wunschs, `zeit`: laufende
   * Spielzeit (Atmen), `baender`: die noch hängen, `farbe`: Farbe der Bänder.
   */
  zeichne(ctx: CanvasRenderingContext2D, wunsch: Bewegungswunsch, t: number, zeit: number, baender: readonly Band[], farbe: string): void;
  /** Wo ein Band an der Figur sitzt (Ruhelage, im Rahmen): Dort beginnt es zu fallen. */
  bandOrt(band: Band): readonly [number, number];
}

/** In diese Größe wird die Figur gemalt (logische Pixel der Bühne). */
export const KAMPFFIGUR_GROESSE = { breite: 380, hoehe: 230 } as const;

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

/** Umriss der Figur im Standbild: je Spalte die oberste deckende Zeile, dazu die Spitzen vorn und hinten. */
interface Umriss {
  /** Oberste deckende Zeile je Spalte (logische Pixel), `null` ohne Deckung. */
  readonly oben: readonly (number | null)[];
  /** Hinterste deckende Stelle in der unteren Hälfte (Schweifspitze). */
  readonly hinten: readonly [number, number];
  /** Vorderste deckende Stelle (Schnauze). */
  readonly vorn: readonly [number, number];
}

function umrissAus(sf: SpielFigur): Umriss {
  const c = sf.bild.canvas;
  const b = sf.bild.breite, h = sf.bild.hoehe;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const spalten = Math.max(1, Math.round(b / 2));
  const oben: (number | null)[] = new Array<number | null>(spalten).fill(null);
  let hinten: [number, number] = [b * 0.1, h * 0.7], vorn: [number, number] = [b * 0.9, h * 0.4];
  if (!ctx) return { oben, hinten, vorn };
  const daten = ctx.getImageData(0, 0, c.width, c.height).data;
  const sx = c.width / b, sy = c.height / h;
  const alpha = (x: number, y: number) => daten[(Math.min(c.height - 1, Math.floor(y * sy)) * c.width + Math.min(c.width - 1, Math.floor(x * sx))) * 4 + 3] ?? 0;
  let minX = Infinity, maxX = -Infinity;
  for (let i = 0; i < spalten; i++) {
    const x = (i + 0.5) * (b / spalten);
    for (let y = 0; y < h; y += 2) {
      if (alpha(x, y) > 100) {
        oben[i] = y;
        if (y > h * 0.35 && x < minX) { minX = x; hinten = [x, y + 3]; }
        if (x > maxX) { maxX = x; vorn = [x, y + 3]; }
        break;
      }
    }
  }
  return { oben, hinten, vorn };
}

function obenBei(u: Umriss, breite: number, x: number): number {
  const i = Math.max(0, Math.min(u.oben.length - 1, Math.floor((x / breite) * u.oben.length)));
  for (let d = 0; d < u.oben.length; d++) {
    const a = u.oben[i - d] ?? null, b = u.oben[i + d] ?? null;
    if (a !== null) return a;
    if (b !== null) return b;
  }
  return 0;
}

/** Lage der ganzen Figur: verschoben, gedreht um einen Drehpunkt am Boden, gestaucht. */
interface Lage {
  dx: number;
  dy: number;
  drehung: number;
  /** Drehpunkt (Rahmen). */
  um: readonly [number, number];
  sx: number;
  sy: number;
}

function zeichneBand(ctx: CanvasRenderingContext2D, x: number, y: number, farbe: string, zeit: number, groesse: number): void {
  const w = Math.sin(zeit * 5 + x * 0.05) * 0.25;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = farbe;
  ctx.strokeStyle = 'rgba(40, 24, 10, 0.85)';
  ctx.lineWidth = 1.2;
  // zwei flatternde Enden …
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * groesse * 0.5, groesse * (0.9 + w * s), s * groesse * (0.25 + w), groesse * 1.7);
    ctx.lineTo(s * groesse * (0.65 + w), groesse * 1.5);
    ctx.quadraticCurveTo(s * groesse * 0.8, groesse * 0.7, 0, 0);
    ctx.fill();
    ctx.stroke();
  }
  // … und die Schleife
  ctx.beginPath();
  ctx.ellipse(-groesse * 0.42, -groesse * 0.1, groesse * 0.45, groesse * 0.3, -0.3, 0, Math.PI * 2);
  ctx.ellipse(groesse * 0.42, -groesse * 0.1, groesse * 0.45, groesse * 0.3, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, groesse * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Platzhalter der feinen Zeichen: gezeichnet an der Stelle des Körpers, an der die Darstellung sie zeigen wird. */
function zeichneFein(
  ctx: CanvasRenderingContext2D, fein: FeinesZeichen, orte: Record<'fuss' | 'nase' | 'spitze', readonly [number, number]>,
  ruecken: readonly (readonly [number, number])[], t: number, g: number,
): void {
  const a = glatt(t / 0.3);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  const bei = (o: readonly [number, number]) => {
    ctx.translate(o[0], o[1]);
    ctx.scale(g, g);
  };
  switch (fein) {
    case 'krallen': {
      // Krallenspuren und aufgewirbelter Sand am Vorderfuß
      bei(orte.fuss);
      ctx.strokeStyle = 'rgba(60, 36, 14, 0.95)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(6 + i * 7, -4);
        ctx.lineTo(-6 + i * 7, 6);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(150, 112, 60, 0.9)';
      for (let i = 0; i < 8; i++) {
        const k = (t * 1.7 + i / 8) % 1;
        ctx.beginPath();
        ctx.arc(-10 - k * 30 + i * 3, -2 - Math.sin(k * Math.PI) * 18, 2.6 * (1 - k) + 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'nuestern': {
      // glühende Nüstern mit einem Hauch Rauch
      bei(orte.nase);
      const puls = 0.8 + 0.2 * Math.sin(t * 9);
      const r = 15 * puls;
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      gr.addColorStop(0, 'rgba(255, 240, 150, 1)');
      gr.addColorStop(0.45, 'rgba(255, 130, 30, 0.85)');
      gr.addColorStop(1, 'rgba(255, 90, 20, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(110, 100, 90, 0.4)';
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.8 + i / 3) % 1;
        ctx.beginPath();
        ctx.arc(6 + k * 18, -6 - k * 26, 3 + k * 6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'schweifspitze': {
      // die Schweifspitze zuckt: Zuckstriche um die Spitze
      bei(orte.spitze);
      const zuck = Math.sin(t * 22) * 4;
      ctx.strokeStyle = 'rgba(60, 36, 14, 0.95)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (const [dx, dy, l] of [[-10, -12, 10], [-14, 0, 10], [-10, 12, 10]] as const) {
        ctx.beginPath();
        ctx.moveTo(dx + zuck * 0.3, dy);
        ctx.lineTo(dx - l + zuck * 0.3, dy + Math.sign(dy) * 4);
        ctx.stroke();
      }
      break;
    }
    case 'schuppen': {
      // gesträubte Schuppen: Zacken entlang des Rückens
      ctx.fillStyle = 'rgba(80, 52, 24, 0.9)';
      const hoch = (9 + 3 * Math.sin(t * 12)) * g;
      for (const [x, y] of ruecken) {
        ctx.beginPath();
        ctx.moveTo(x - 5 * g, y + 2);
        ctx.lineTo(x + 1, y - hoch);
        ctx.lineTo(x + 6 * g, y + 2);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    default:
      fein satisfies never;
  }
  ctx.restore();
}

/**
 * Platzhalter des groben Zeichens: ein kleines gezeichnetes Haltungszeichen über dem Drachen (Pfeil nach unten fürs
 * Ducken, Pfeil zurück fürs Zurückweichen, Bogen am Schweif fürs Schweifheben, Luftstrom ins Maul fürs Luftholen).
 * Es sagt nicht, was der Gegner vorhat, sondern macht die Haltung deutlich, bis die Bewegungen der Darstellung kommen.
 */
function zeichneHaltung(ctx: CanvasRenderingContext2D, zeichen: Zeichen, ueber: readonly [number, number], t: number, g: number): void {
  const a = glatt(t / 0.35);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.9 * a;
  ctx.strokeStyle = 'rgba(62, 40, 18, 0.95)';
  ctx.fillStyle = 'rgba(255, 250, 236, 0.92)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const scheibe = (x: number, y: number) => {
    ctx.beginPath();
    ctx.arc(x, y, 19 * g, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.lineWidth = 3;
  };
  switch (zeichen) {
    case 'ducken': {
      const [x, y] = ueber;
      scheibe(x, y);
      for (const d of [-6, 3]) {
        ctx.beginPath();
        ctx.moveTo(x - 9 * g, y + d * g);
        ctx.lineTo(x, y + (d + 8) * g);
        ctx.lineTo(x + 9 * g, y + d * g);
        ctx.stroke();
      }
      break;
    }
    case 'zurueckweichen': {
      const [x, y] = ueber;
      scheibe(x, y);
      ctx.beginPath();
      ctx.moveTo(x + 10 * g, y);
      ctx.lineTo(x - 10 * g, y);
      ctx.moveTo(x - 3 * g, y - 7 * g);
      ctx.lineTo(x - 10 * g, y);
      ctx.lineTo(x - 3 * g, y + 7 * g);
      ctx.stroke();
      break;
    }
    case 'schweifHeben': {
      const [x, y] = ueber;
      scheibe(x, y);
      ctx.beginPath();
      ctx.arc(x + 4 * g, y + 8 * g, 11 * g, Math.PI * 1.05, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 9 * g, y - 8 * g);
      ctx.lineTo(x + 13 * g, y - 1 * g);
      ctx.lineTo(x + 5 * g, y - 1 * g);
      ctx.stroke();
      break;
    }
    case 'luftholen': {
      const [x, y] = ueber;
      scheibe(x, y);
      for (const d of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.moveTo(x + 10 * g, y + d * g - 2);
        ctx.quadraticCurveTo(x, y + d * g - 5, x - 9 * g, y + d * 0.5 * g);
        ctx.stroke();
      }
      break;
    }
    default:
      zeichen satisfies never;
  }
  ctx.restore();
}

/** Platzhalter der Abwehr: ein Schild aus Schuppen und Flügel vor der Brust. */
function zeichneSchild(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, a: number): void {
  ctx.save();
  ctx.globalAlpha = 0.55 * a;
  ctx.fillStyle = '#8a9aa8';
  ctx.strokeStyle = 'rgba(40, 50, 60, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, h * 0.16, h * 0.42, 0, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Lage der Figur je Wunsch (Platzhalter für die Bewegungen der Darstellung). */
function lageFuer(w: Bewegungswunsch, t: number, b: { boden: readonly [number, number]; vorn: number; breite: number }): Lage {
  const ruhig: Lage = { dx: 0, dy: 0, drehung: 0, um: b.boden, sx: 1, sy: 1 };
  const u = glatt(t / 0.35);
  switch (w.art) {
    case 'bereit': return ruhig;
    case 'ansage':
      switch (w.zeichen) {
        case 'ducken': return { ...ruhig, dy: 10 * u, sy: 1 - 0.15 * u, drehung: 0.13 * u };
        case 'zurueckweichen': return { ...ruhig, dx: -64 * u, drehung: -0.08 * u };
        case 'schweifHeben': return { ...ruhig, drehung: -0.15 * u, um: [b.vorn, b.boden[1]] };
        case 'luftholen': return { ...ruhig, sx: 1 + 0.05 * u, sy: 1 + 0.07 * u, drehung: -0.07 * u };
        default: return w.zeichen satisfies never;
      }
    case 'ausfuehrung': {
      const s = Math.sin(Math.PI * Math.min(1, t / 0.9));
      switch (w.kommando) {
        case 'vorstoss': return { ...ruhig, dx: 0.32 * b.breite * s, drehung: 0.07 * s, sy: 1 - 0.05 * s };
        case 'abwehr': return { ...ruhig, dy: 6 * u, sy: 1 - 0.07 * u };
        case 'ausweichen': return { ...ruhig, dx: -60 * s, dy: -46 * Math.sin(Math.PI * Math.min(1, t / 0.6)), drehung: -0.12 * s };
        case 'odem': return { ...ruhig, drehung: -0.02 * u };
        default: return w.kommando satisfies never;
      }
    }
    case 'getroffen': {
      const d = Math.exp(-3 * t);
      return { ...ruhig, dx: -18 * Math.sin(t * 28) * d - 10 * glatt(t / 0.2), drehung: -0.06 * d };
    }
    case 'verbeugen': return { ...ruhig, dy: 6 * u, drehung: 0.14 * u };
    default: return w satisfies never;
  }
}

/** Stellung der Glieder je Wunsch (aus den vorhandenen Bewegungen). */
function stellungFuer(sf: SpielFigur, w: Bewegungswunsch, t: number, zeit: number): ReturnType<SpielFigur['stellung']> {
  const ruhe = sf.stellung('ruhe', zeit);
  switch (w.art) {
    case 'ansage':
      // Luftholen: der Anfang des Feuerspuckens (Einatmen bis 1,2 s)
      return w.zeichen === 'luftholen' ? mische(ruhe, sf.stellung('feuerspucken', 1.15), glatt(t / 0.5)) : ruhe;
    case 'ausfuehrung':
      return w.kommando === 'odem' ? sf.stellung('feuerspucken', Math.min(2.2, 1.0 + t * 1.6)) : ruhe;
    case 'bereit':
    case 'getroffen':
    case 'verbeugen':
      return ruhe;
    default: return w satisfies never;
  }
}

function alsKampffigur(sf: SpielFigur): Kampffigur {
  const { breite, hoehe } = sf.bild;
  const boden: readonly [number, number] = [sf.bild.boden[0], sf.bild.boden[1]];
  const anker: readonly [number, number] = [sf.bild.anker[0], sf.bild.anker[1]];
  const u = umrissAus(sf);
  const auge = sf.bild.auge ? [sf.bild.auge[0], sf.bild.auge[1]] as const : [u.vorn[0] - 14, u.vorn[1]] as const;
  const nase: readonly [number, number] = [Math.min(u.vorn[0] - 4, auge[0] + 0.45 * (u.vorn[0] - auge[0]) + 6), auge[1] + 6];
  const fuss: readonly [number, number] = [sf.bild.auflage[1] - 4, boden[1] - 2];
  const spitze: readonly [number, number] = [u.hinten[0] + 6, u.hinten[1]];
  const baender: Record<Band, readonly [number, number]> = {
    hals: [anker[0] + 0.55 * (auge[0] - anker[0]), obenBei(u, breite, anker[0] + 0.55 * (auge[0] - anker[0])) + 8],
    flanke: [anker[0], obenBei(u, breite, anker[0]) + 6],
    schweif: [anker[0] + 0.5 * (spitze[0] - anker[0]), obenBei(u, breite, anker[0] + 0.5 * (spitze[0] - anker[0])) + 4],
  };
  const ruecken = [0.25, 0.1, -0.05, -0.2].map((f) => {
    const x = anker[0] + f * breite * 0.5;
    return [x, obenBei(u, breite, x) + 2] as const;
  });
  const bandGroesse = Math.max(10, Math.min(18, hoehe * 0.065));
  /** Größe der gezeichneten Zeichen (bei kleinen Figuren nicht kleiner). */
  const g = Math.max(1, hoehe / 170);
  const oberkante = Math.min(...u.oben.filter((x): x is number => x !== null), anker[1]);
  const ueber: readonly [number, number] = [anker[0], Math.max(24 * g, oberkante - 26 * g)];
  return {
    breite, hoehe, boden, vorlaeufig: true,
    bandOrt: (b) => baender[b],
    zeichne(ctx, w, t, zeit, haengen, farbe) {
      const l = lageFuer(w, t, { boden, vorn: u.vorn[0] * 0.7 + boden[0] * 0.3, breite });
      ctx.save();
      ctx.translate(l.dx + l.um[0], l.dy + l.um[1]);
      ctx.rotate(l.drehung);
      ctx.scale(l.sx, l.sy);
      ctx.translate(-l.um[0], -l.um[1]);
      sf.zeichne(ctx, stellungFuer(sf, w, t, zeit));
      for (const b of haengen) zeichneBand(ctx, baender[b][0], baender[b][1], farbe, zeit, bandGroesse);
      if (w.art === 'ansage') zeichneHaltung(ctx, w.zeichen, ueber, t, g);
      if (w.art === 'ansage' && w.fein && t >= w.feinAb) zeichneFein(ctx, w.fein, { fuss, nase, spitze }, ruecken, t - w.feinAb, g);
      if (w.art === 'ausfuehrung' && w.kommando === 'abwehr') zeichneSchild(ctx, u.vorn[0] + 6, (anker[1] + boden[1]) / 2 - 10, hoehe * 0.8, glatt(t / 0.3));
      ctx.restore();
    },
  };
}

/** Lädt die Kampffigur eines Drachen (Papierfigur der Darstellung in den Bewegungen, die der Kampf braucht). */
export function ladeKampffigur(aussehen: Aussehen): Promise<Kampffigur> {
  return drachenSpielFigur(aussehen, { bewegungen: ['ruhe', 'feuerspucken'], stand: { bewegung: 'ruhe', t: 0 }, passend: KAMPFFIGUR_GROESSE, dichte: 2 })
    .then(alsKampffigur);
}
