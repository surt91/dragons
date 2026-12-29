/**
 * Zeichnet das Zielschießen (Canvas 2D, logische Größe 960 × 540) als Papiertheater: Prospekt mit Himmel und Hügeln,
 * die Bahn als flacher Bogen in die Tiefe, vorn die Brüstung des Stands mit dem Drachen als Papierfigur. Es steht immer
 * nur das Ziel, das dran ist; es klappt hoch wie ein Papierteil (`schiessstand.aufgestellt` im Kern).
 *
 * Was man sieht, ist, was gewertet wird: Das Fadenkreuz steht am Einschlag (`schiessstand.einschlag`), die Vorschau und der
 * Feuerball folgen derselben Bahn (`schiessstand.flugpunkt`), ein Treffer brennt einen Fleck ins Ziel, ein Fehlschuss rußt daneben.
 * In der Ranken-Probe hängen statt der Ziele der Bahn Dornenranken, alle von Anfang an; ein Treffer verbrennt sie (`ranken.ts`).
 * In der Laternen-Probe hängen ebenso kalte Laternen; ein Treffer entzündet sie (`laternen.ts`, K10). In der Firn-Probe
 * liegen Eisstücke auf dem Boden; ein Treffer bricht sie (`eis.ts`, ADR 0045).
 * Wimpel, Windwimpel und Brüstung zeichnet nur, wessen Kulisse sie hat (`ZielAusstattung`).
 * Den Ausgang aller Schüsse zeigt das Schussbrett unten rechts. Was je Zielbahn anders aussieht, steht in `kulisse.ts`.
 */
import {
  BAHN_REGEL, KRUG_BAUCH, SCHIESSSTAND, SCHIESSSTAND_BREITE, SCHIESSSTAND_HOEHE, type ZielForm, type Zielbahn, schiessstand,
} from '@drachen/kern';
import { STAND_AUSSTATTUNG, ZIEL_KULISSE, type ZielAusstattung, type ZielGestalt } from './kulisse.ts';
import { eisRiss, zeichneEis } from './eis.ts';
import { zeichneLaterne } from './laternen.ts';
import { zeichneRanke } from './ranken.ts';
import { AUFTAKT, brettZeichen } from './texte.ts';
import { kulissenBild } from '../kulissenbild.ts';
import { lesbareGroesse, schriftImBild } from '../schrift.ts';
import type { BildId } from '../../raeume/typen.ts';

const TUSCHE = 'rgba(62, 40, 18, 0.9)';
const SCHATTEN = { farbe: 'rgba(50, 32, 10, 0.28)', weich: 5, dx: 1.5, dy: 2.5 } as const;

/** Der Drache als Papierfigur: zeichnet sich in seinen Rahmen; `flamme` sagt, wo der Odem ansetzt. */
export interface Schuetzenfigur {
  readonly breite: number;
  readonly hoehe: number;
  /** Zeichnet die Figur in der Phase des Spiels in den Rahmen (0, 0)–(breite, hoehe). */
  zeichne(ctx: CanvasRenderingContext2D, z: schiessstand.Zustand, zeit: number): void;
  /** Wurzel der Flamme am Maul im Rahmen (für den Start des Odems), falls bekannt. */
  readonly mund: readonly [number, number] | null;
}

/** Banner in der Bildmitte: Ausgang und, falls nötig, ein Satz, warum. */
export interface Meldung {
  readonly titel: string;
  readonly grund: string | null;
}

/** Zustand des großen Finalduells auf die gemeinsame Meisterschaftsscheibe (C10, ADR 0043). */
export interface DuellBild {
  readonly gegnerFigur: Schuetzenfigur | null;
  readonly gegnerName: string;
  /** Alle bisherigen Einschläge auf der Finalscheibe (eigene & gegnerische). */
  readonly spuren: readonly { readonly x: number; readonly y: number; readonly eigen: boolean; readonly art: 'treffer' | 'daneben'; readonly wert: number }[];
  /** Laufender Feuerball des Gegners von rechts (`u` von 0 bis 1), sonst `null`. */
  readonly gegnerFlug: { readonly zielX: number; readonly zielY: number; readonly u: number; readonly art: 'treffer' | 'daneben' } | null;
}

export interface ZielBild {
  stand: schiessstand.Stand;
  zustand: schiessstand.Zustand;
  /** Spielzeit in s (Countdown negativ). */
  zeit: number;
  figur: Schuetzenfigur | null;
  bewegung: boolean;
  /** Gezielt wird mit dem Finger: Der Hinweis nennt den Knopf. */
  finger: boolean;
  /** Das Personal führt, der Spieler schaut zu: Hinweise zur Bedienung entfallen. */
  zuschauen: boolean;
  meldung: Meldung | null;
  /** Optionale gemalte 16:9-Kulisse (z. B. Ranken-Probe). */
  kulisseBild?: BildId | null;
  /** Was vom Schießstand zu sehen ist (Wimpel, Brüstung); ohne Angabe alles (`STAND_AUSSTATTUNG`). */
  ausstattung?: ZielAusstattung;
  /** Wie die Ziele aussehen: wie die Zielbahn (Standard) oder als Dornenranken. */
  gestalt?: ZielGestalt;
  /** Aktives Finalduell der Zielschieß-Meisterschaft (Gegner rechts, gemeinsame Scheibe). */
  duell?: DuellBild | null;
}

/** Wo der Rahmen des Drachen steht (logische Pixel): vorn links auf dem Stand. Die Figur füllt seine Höhe (`figurLage`). */
export const FIGUR_RAHMEN = { x: 6, unten: 528, breite: 330, hoehe: 250 } as const;

/** In diese Größe wird die Figur gemalt: so hoch wie der Rahmen und breit genug, dass auch lange Drachen die Höhe füllen. */
export const FIGUR_MALGROESSE = { breite: FIGUR_RAHMEN.hoehe * 4, hoehe: FIGUR_RAHMEN.hoehe } as const;

function papier(ctx: CanvasRenderingContext2D, pfad: Path2D, farbe: string | CanvasGradient, linie = 1.4): void {
  ctx.save();
  ctx.shadowColor = SCHATTEN.farbe;
  ctx.shadowBlur = SCHATTEN.weich;
  ctx.shadowOffsetX = SCHATTEN.dx;
  ctx.shadowOffsetY = SCHATTEN.dy;
  ctx.fillStyle = farbe;
  ctx.fill(pfad);
  ctx.restore();
  ctx.strokeStyle = TUSCHE;
  ctx.lineWidth = linie;
  ctx.lineJoin = 'round';
  ctx.stroke(pfad);
}

function huegel(x: number, saat: number, h: number): number {
  return Math.sin(x * 0.006 + saat) * h * 0.5 + Math.sin(x * 0.017 + saat * 2.1) * h * 0.25;
}

function prospekt(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const k = ZIEL_KULISSE[b.stand.aufgabe.bahn];
  const z = SCHIESSSTAND;
  const himmel = ctx.createLinearGradient(0, 0, 0, z.horizont);
  himmel.addColorStop(0, k.himmel[0]);
  himmel.addColorStop(1, k.himmel[1]);
  ctx.fillStyle = himmel;
  ctx.fillRect(0, 0, SCHIESSSTAND_BREITE, z.horizont + 2);
  // Wolken ziehen mit dem Wind (Richtung und Stärke)
  const w = b.stand.aufgabe.wind;
  const zug = b.bewegung ? b.zeit * (6 + 40 * w.staerke) * w.richtung : 0;
  for (let i = 0; i < 4; i++) {
    const x = ((((i * 290 + zug) % 1160) + 1160) % 1160) - 100;
    const y = 50 + ((i * 53) % 70);
    const p = new Path2D();
    for (const [dx, dy, r] of [[0, 0, 24], [26, -9, 30], [56, 0, 22], [24, 8, 26]] as const) {
      p.moveTo(x + dx + r, y + dy);
      p.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = 'rgba(255, 251, 240, 0.85)';
    ctx.fill(p);
  }
  // Hügelbögen hintereinander, jeder ein flaches Papierteil
  const ketten: [number, number, string][] = [[z.horizont - 28, 26, '#c3c8c0'], [z.horizont - 10, 18, '#aab590'], [z.horizont + 2, 10, k.wiese[0]]];
  ketten.forEach(([basis, h, farbe], i) => {
    const p = new Path2D();
    p.moveTo(0, z.horizont + 4);
    for (let x = 0; x <= SCHIESSSTAND_BREITE; x += 12) p.lineTo(x, basis - h - huegel(x, i * 3.1, h));
    p.lineTo(SCHIESSSTAND_BREITE, z.horizont + 4);
    p.closePath();
    papier(ctx, p, farbe, 0.8);
  });
}

function bahn(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const k = ZIEL_KULISSE[b.stand.aufgabe.bahn];
  const z = SCHIESSSTAND;
  const wiese = ctx.createLinearGradient(0, z.horizont, 0, SCHIESSSTAND_HOEHE);
  wiese.addColorStop(0, k.wiese[0]);
  wiese.addColorStop(1, k.wiese[1]);
  ctx.fillStyle = wiese;
  ctx.fillRect(0, z.horizont + 2, SCHIESSSTAND_BREITE, SCHIESSSTAND_HOEHE - z.horizont);
  // Bahnränder und Entfernungslinien laufen auf den Fluchtpunkt zu
  ctx.strokeStyle = 'rgba(70, 60, 30, 0.35)';
  ctx.lineWidth = 1.2;
  for (const seite of [-1.25, 1.25]) {
    ctx.beginPath();
    ctx.moveTo(z.fluchtX + seite * z.seitenweite * schiessstand.tiefenMassstab(1.15), schiessstand.bodenY(1.15));
    ctx.lineTo(z.fluchtX + seite * z.seitenweite * schiessstand.tiefenMassstab(0.12), schiessstand.bodenY(0.12));
    ctx.stroke();
  }
  ctx.setLineDash([3, 7]);
  for (const e of [0.25, 0.5, 0.75, 1]) {
    const y = schiessstand.bodenY(e), m = schiessstand.tiefenMassstab(e);
    ctx.beginPath();
    ctx.moveTo(z.fluchtX - 1.25 * z.seitenweite * m, y);
    ctx.lineTo(z.fluchtX + 1.25 * z.seitenweite * m, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

/** Windwimpel an einem Mast: Richtung und Länge nach Wind und Böe. */
function wimpel(ctx: CanvasRenderingContext2D, b: ZielBild, entfernung: number, seite: number): void {
  const z = SCHIESSSTAND;
  const w = b.stand.aufgabe.wind;
  const m = schiessstand.tiefenMassstab(entfernung);
  const x = z.fluchtX + seite * z.seitenweite * m, fuss = schiessstand.bodenY(entfernung), kopf = fuss - 170 * m;
  ctx.strokeStyle = '#5a3e22';
  ctx.lineWidth = Math.max(1.5, 5 * m);
  ctx.beginPath();
  ctx.moveTo(x, fuss);
  ctx.lineTo(x, kopf);
  ctx.stroke();
  const t = b.bewegung ? b.zeit : 0;
  const staerke = w.staerke * schiessstand.boe(w, b.stand.boenPhase, t);
  // still: hängt herab; Sturm: steht waagrecht
  const winkel = (Math.PI / 2) * (1 - Math.min(1, staerke * 1.4));
  const laenge = 70 * m;
  const flattern = b.bewegung ? Math.sin(t * (4 + 8 * staerke)) * 0.08 : 0;
  const dx = Math.cos(winkel + flattern) * laenge * w.richtung, dy = Math.sin(winkel + flattern) * laenge;
  const breit = 18 * m;
  const p = new Path2D();
  p.moveTo(x, kopf);
  p.lineTo(x + dx, kopf + dy + breit * 0.15);
  p.lineTo(x, kopf + breit);
  p.closePath();
  papier(ctx, p, '#c8441c', 1);
}

/** Umriss des Ziels als Pfad: nach derselben Wertung der Bahn wie `imZiel`. */
function umriss(bahnId: Zielbahn, l: schiessstand.ZielLage): Path2D {
  const p = new Path2D();
  const wertung = schiessstand.wertungVon(bahnId);
  switch (wertung) {
    case 'ringe':
      p.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      break;
    case 'krug':
      schiessstand.KRUG_UMRISS.forEach(([x, y], i) => (i === 0 ? p.moveTo(l.x + x * l.r, l.y + y * l.r) : p.lineTo(l.x + x * l.r, l.y + y * l.r)));
      p.closePath();
      break;
    default:
      wertung satisfies never;
  }
  return p;
}

/** Ständer unter dem Ziel. */
function staender(ctx: CanvasRenderingContext2D, form: ZielForm, l: schiessstand.ZielLage): void {
  const m = l.massstab;
  ctx.strokeStyle = '#5a3e22';
  ctx.lineCap = 'round';
  switch (form) {
    case 'scheibe': {
      ctx.lineWidth = Math.max(1.5, 6 * m);
      ctx.beginPath();
      ctx.moveTo(l.x - l.r * 0.7, l.boden);
      ctx.lineTo(l.x, l.y);
      ctx.lineTo(l.x + l.r * 0.7, l.boden);
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.x, l.boden + 2);
      ctx.stroke();
      break;
    }
    case 'mast': {
      ctx.lineWidth = Math.max(1.5, 7 * m);
      ctx.beginPath();
      ctx.moveTo(l.x, l.boden);
      ctx.lineTo(l.x, l.y - l.r - 16 * m);
      ctx.stroke();
      const f = new Path2D();
      f.moveTo(l.x, l.y - l.r - 16 * m);
      f.lineTo(l.x + 26 * m, l.y - l.r - 10 * m);
      f.lineTo(l.x, l.y - l.r - 4 * m);
      f.closePath();
      papier(ctx, f, '#2c4a7a', 0.8);
      break;
    }
    case 'krug': {
      // Bank aus einem Brett auf zwei Beinen
      const brett = l.y + l.r * 0.9;
      ctx.lineWidth = Math.max(1.5, 5 * m);
      ctx.beginPath();
      ctx.moveTo(l.x - l.r * 0.7, brett);
      ctx.lineTo(l.x - l.r * 0.8, l.boden);
      ctx.moveTo(l.x + l.r * 0.7, brett);
      ctx.lineTo(l.x + l.r * 0.8, l.boden);
      ctx.stroke();
      const p = new Path2D();
      p.rect(l.x - l.r * 1.05, brett, l.r * 2.1, Math.max(3, 9 * m));
      papier(ctx, p, '#8a6238', 1);
      break;
    }
    default:
      form satisfies never;
  }
}

/** Brandfleck: ein ausgefranster dunkler Fleck mit glühendem Rand. */
/** Spur eines zu schwachen Treffers je Gestalt: angesengt, beim Eis ein Schmelzfleck mit Rissen. */
function schwacheSpur(gestalt: ZielGestalt): (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => void {
  switch (gestalt) {
    case 'bahn': case 'ranke': case 'eichenranke': case 'laterne': return brandfleck;
    case 'eis': return eisRiss;
    default: return gestalt satisfies never;
  }
}

function brandfleck(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const p = new Path2D();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, rr = r * (i % 2 ? 0.7 : 1) * (1 + 0.15 * Math.sin(i * 2.7));
    if (i === 0) p.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else p.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  p.closePath();
  ctx.fillStyle = 'rgba(32, 18, 8, 0.88)';
  ctx.fill(p);
  ctx.strokeStyle = 'rgba(236, 120, 40, 0.9)';
  ctx.lineWidth = Math.max(1, r * 0.22);
  ctx.stroke(p);
}

/** Das Ziel, das dran ist (oder gerade weg- bzw. hochklappt), mit dem Einschlag seines Schusses. */
function ziel(ctx: CanvasRenderingContext2D, bahnId: Zielbahn, l: schiessstand.ZielLage, hoehe: number, schuss: schiessstand.Schuss | undefined): void {
  if (hoehe <= 0.01) return;
  const form = BAHN_REGEL[bahnId].form;
  ctx.save();
  // hochklappen: von der Bodenlinie aus gestaucht
  ctx.translate(0, l.boden);
  ctx.scale(1, hoehe);
  ctx.translate(0, -l.boden);
  staender(ctx, form, l);
  const zersprungen = schuss?.zersprungen === true;
  const pfad = umriss(bahnId, l);
  switch (form) {
    case 'scheibe':
    case 'mast': {
      papier(ctx, pfad, '#f4ecd8', 1.2);
      // gleich breite Ringe wie in der Wertung (`ring`): außen hell, innen die rote Mitte
      for (let k = 1; k < schiessstand.RINGE; k++) {
        const p = new Path2D();
        p.arc(l.x, l.y, l.r * (1 - k / schiessstand.RINGE), 0, Math.PI * 2);
        ctx.fillStyle = k === schiessstand.RINGE - 1 ? '#b0283c' : k % 2 ? '#2b2a28' : '#f4ecd8';
        ctx.fill(p);
      }
      break;
    }
    case 'krug': {
      if (zersprungen) {
        // Scherben auf dem Brett
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const p = new Path2D();
          const sx = l.x + Math.cos(a) * l.r * 0.9, sy = l.y + l.r * 0.75 + Math.sin(a) * l.r * 0.15;
          p.moveTo(sx, sy);
          p.lineTo(sx + l.r * 0.25, sy - l.r * 0.12);
          p.lineTo(sx + l.r * 0.12, sy + l.r * 0.1);
          p.closePath();
          papier(ctx, p, '#b06a3a', 0.8);
        }
        break;
      }
      // Henkel hinter dem Krug
      ctx.strokeStyle = TUSCHE;
      ctx.lineWidth = Math.max(2, l.r * 0.16);
      ctx.beginPath();
      ctx.moveTo(l.x + l.r * 0.32, l.y - l.r * 0.72);
      ctx.bezierCurveTo(l.x + l.r * 1.05, l.y - l.r * 0.85, l.x + l.r * 1.05, l.y - l.r * 0.1, l.x + l.r * 0.62, l.y - l.r * 0.05);
      ctx.stroke();
      ctx.strokeStyle = '#a8602e';
      ctx.lineWidth = Math.max(1, l.r * 0.1);
      ctx.stroke();
      papier(ctx, pfad, '#c47a44', 1.2);
      const rand = new Path2D();
      rand.ellipse(l.x, l.y - l.r * 0.9, l.r * 0.36, l.r * 0.09, 0, 0, Math.PI * 2);
      papier(ctx, rand, '#a8602e', 1);
      ctx.strokeStyle = 'rgba(255, 236, 200, 0.55)';
      ctx.lineWidth = Math.max(1, l.r * 0.08);
      ctx.beginPath();
      ctx.arc(l.x - l.r * 0.1, l.y + l.r * 0.1, l.r * 0.55, Math.PI * 1.05, Math.PI * 1.35);
      ctx.stroke();
      // Bauch: dorthin muss der Odem, damit der Krug zerspringt
      ctx.strokeStyle = 'rgba(90, 40, 16, 0.6)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r * KRUG_BAUCH, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (schuss?.art === 'treffer') {
        // Sprung im Ton
        ctx.strokeStyle = TUSCHE;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(schuss.x, schuss.y);
        ctx.lineTo(schuss.x + l.r * 0.2, schuss.y - l.r * 0.3);
        ctx.lineTo(schuss.x + l.r * 0.05, schuss.y - l.r * 0.5);
        ctx.moveTo(schuss.x, schuss.y);
        ctx.lineTo(schuss.x - l.r * 0.25, schuss.y + l.r * 0.2);
        ctx.stroke();
      }
      break;
    }
    default:
      form satisfies never;
  }
  if (schuss?.art === 'treffer' && !zersprungen) brandfleck(ctx, schuss.x, schuss.y, Math.max(3.5, l.r * 0.13));
  ctx.restore();
}

/** Fehlschuss: grauer Rußfleck, wo der Odem neben dem Ziel verpuffte (nie orange, damit er nicht nach Treffer aussieht). */
function russ(ctx: CanvasRenderingContext2D, s: schiessstand.Schuss, l: schiessstand.ZielLage): void {
  const x = Math.max(6, Math.min(SCHIESSSTAND_BREITE - 6, s.x)), y = Math.max(6, Math.min(SCHIESSSTAND_HOEHE - 6, s.y));
  const r = Math.max(5, l.r * 0.22);
  ctx.fillStyle = 'rgba(70, 64, 58, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.3, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40, 32, 26, 0.9)';
  ctx.lineWidth = 2;
  const k = r * 0.55;
  ctx.beginPath();
  ctx.moveTo(x - k, y - k);
  ctx.lineTo(x + k, y + k);
  ctx.moveTo(x + k, y - k);
  ctx.lineTo(x - k, y + k);
  ctx.stroke();
}

/**
 * Gemalte Brüstung des Stands vorn (das vorderste Papierteil, `werkzeuge/raeume/einzelbilder.py`): links läuft sie aus der
 * Bühne, rechts endet sie mit dem Pfosten. Die Höhe folgt dem Bild; was unter die Bühne reicht, ist nicht zu sehen.
 */
const BRUESTUNG = { bild: 'minispiele/schiessstand', links: -14, rechts: 426, oben: 468 } as const satisfies { bild: BildId; links: number; rechts: number; oben: number };
function bruestung(ctx: CanvasRenderingContext2D): void {
  const bild = kulissenBild(BRUESTUNG.bild);
  if (!bild) return;
  const b = BRUESTUNG.rechts - BRUESTUNG.links;
  ctx.drawImage(bild, BRUESTUNG.links, BRUESTUNG.oben, b, (b * bild.naturalHeight) / bild.naturalWidth);
}

/** Der Odem im Flug: ein Feuerball auf der Flugbahn (`schiessstand.flugpunkt`) vom Maul zum Einschlag, mit der Tiefe kleiner. */
function odem(ctx: CanvasRenderingContext2D, b: ZielBild, start: readonly [number, number]): void {
  const z = b.zustand;
  if (z.phase !== 'flug') return;
  const s = z.schuesse.at(-1);
  if (!s) return;
  const u = Math.min(1, (z.t - z.phaseSeit) / schiessstand.flugzeit(b.stand, s.ziel));
  const h = schiessstand.bogenhoehe(b.stand, s.ziel);
  const punkt = (v: number) => schiessstand.flugpunkt(start, [s.abX, s.abY], [s.x, s.y], h, v);
  const r = (16 - 10 * u) * (0.6 + 0.4 * s.ladung);
  for (let i = 4; i >= 1; i--) {
    const [tx, ty] = punkt(Math.max(0, u - i * 0.035));
    ctx.fillStyle = `rgba(236, 138, 42, ${0.18 * (5 - i)})`;
    ctx.beginPath();
    ctx.arc(tx, ty, r * (1 - i * 0.15), 0, Math.PI * 2);
    ctx.fill();
  }
  const [x, y] = punkt(u);
  const kugel = new Path2D();
  kugel.arc(x, y, r, 0, Math.PI * 2);
  papier(ctx, kugel, '#ec8a2a', 1);
  ctx.fillStyle = '#f8d46a';
  ctx.beginPath();
  ctx.arc(x - r * 0.15, y - r * 0.15, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Vorschau beim Zielen: dünne Punktlinie der Flugbahn bis zum Fadenkreuz, bei der Ladung und dem Wind von jetzt. Beim
 * ersten Ziel ganz, danach nur das letzte Stück: Sie erklärt, warum das Kreuz neben der Hand steht; zielen muss man
 * mit dem Kreuz.
 */
function vorschau(ctx: CanvasRenderingContext2D, b: ZielBild, start: readonly [number, number]): void {
  const z = b.zustand;
  if (z.phase !== 'zielen' && z.phase !== 'laden') return;
  const hand = schiessstand.handpunkt(b.stand, z), ende = schiessstand.einschlag(b.stand, z);
  const h = schiessstand.bogenhoehe(b.stand, z.ziel);
  ctx.fillStyle = 'rgba(255, 248, 230, 0.9)';
  for (let k = schiessstand.istAuftakt(b.stand, z) ? 3 : 21; k < 30; k++) {
    const [x, y] = schiessstand.flugpunkt(start, hand, ende, h, k / 30);
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (k / 30) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Kurz nach dem Einschlag: Treffer flammen im Ziel auf (nicht darüber hinaus), Fehlschüsse qualmen grau. */
function einschlagWolke(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const z = b.zustand;
  if (z.phase !== 'treffer') return;
  const s = z.schuesse.at(-1);
  if (!s || s.art === 'zeit') return;
  const u = Math.min(1, (z.t - z.phaseSeit) / 0.7);
  if (u >= 1) return;
  const l = b.stand.lagen[s.ziel]!;
  ctx.save();
  if (s.art === 'treffer') {
    if (!s.zersprungen) {
      ctx.clip(umriss(schiessstand.bahnVonZiel(b.stand.aufgabe, s.ziel), l));
    }
    const r = (0.25 + 0.7 * u) * l.r * (s.zersprungen ? 1.5 : 1);
    ctx.fillStyle = `rgba(236, 120, 40, ${0.8 * (1 - u)})`;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.55 : r;
      ctx.lineTo(s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    const r = (0.2 + 0.5 * u) * Math.max(14, l.r);
    ctx.fillStyle = `rgba(110, 104, 96, ${0.6 * (1 - u)})`;
    for (const [dx, dy] of [[0, 0], [0.6, -0.5], [-0.5, -0.7]] as const) {
      ctx.beginPath();
      ctx.arc(s.x + dx * r, s.y + dy * r - u * 14, r * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Fadenkreuz am Einschlag, mit der Ladung als Ring: Er füllt sich beim Laden; voll glüht er rot, und eine dunkle
 * Lunte zeigt, wie lange die Ladung noch hält. Bei Krügen markiert ein Strich, ab wann ein Krug zerspringen kann.
 */
function kreuz(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const z = b.zustand;
  if (z.phase === 'fertig' || z.phase === 'flug' || z.phase === 'treffer') return;
  const [x, y] = schiessstand.einschlag(b.stand, z);
  const voll = z.phase === 'laden' && z.vollSeit !== null;
  const farbe = z.phase === 'schwenk' ? 'rgba(40, 28, 16, 0.45)' : voll ? '#a8201c' : '#2a1c10';
  ctx.save();
  // heller Hof, damit das Kreuz auf jedem Grund lesbar bleibt
  ctx.strokeStyle = 'rgba(255, 248, 230, 0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.moveTo(x - 22, y); ctx.lineTo(x - 6, y); ctx.moveTo(x + 6, y); ctx.lineTo(x + 22, y);
  ctx.moveTo(x, y - 22); ctx.lineTo(x, y - 6); ctx.moveTo(x, y + 6); ctx.lineTo(x, y + 22);
  ctx.stroke();
  ctx.strokeStyle = farbe;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = farbe;
  ctx.beginPath();
  ctx.arc(x, y, 1.8, 0, Math.PI * 2);
  ctx.fill();
  if (z.phase === 'zielen' || z.phase === 'laden') {
    const R = 32, oben = -Math.PI / 2;
    // Spur des Ladungsrings: dünn und durchscheinend, damit das Ziel darunter sichtbar bleibt
    ctx.strokeStyle = 'rgba(255, 248, 230, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(62, 40, 18, 0.25)';
    ctx.lineWidth = 4;
    ctx.stroke();
    if (z.phase === 'laden') {
      ctx.strokeStyle = voll ? 'rgba(200, 36, 28, 0.9)' : 'rgba(236, 138, 42, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, R, oben, oben + Math.PI * 2 * z.ladung);
      ctx.stroke();
      if (voll) {
        // Lunte: Rest der Haltezeit, schrumpft gegen den Uhrzeigersinn
        const rest = Math.max(0, 1 - (z.t - z.vollSeit!) / Math.max(0.05, b.stand.aufgabe.fuehrung.haltezeit));
        ctx.strokeStyle = '#2a1c10';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, R + 6, oben, oben + Math.PI * 2 * rest);
        ctx.stroke();
      }
    }
    const ab = schiessstand.zerspringtAb(schiessstand.bahnVonZiel(b.stand.aufgabe, z.ziel));
    if (ab !== null) {
      const a = oben + Math.PI * 2 * ab;
      ctx.strokeStyle = '#2a1c10';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (R - 5), y + Math.sin(a) * (R - 5));
      ctx.lineTo(x + Math.cos(a) * (R + 5), y + Math.sin(a) * (R + 5));
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Hinweis beim ruhigen Auftakt (erstes Ziel), als Zettel neben dem Fadenkreuz; nur für den, der selbst schießt. */
function auftakt(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const z = b.zustand;
  if (b.zuschauen) return;
  if (!schiessstand.istAuftakt(b.stand, z) || (z.phase !== 'zielen' && z.phase !== 'laden')) return;
  const text = z.phase === 'zielen' ? (b.finger ? AUFTAKT.zielenFinger : AUFTAKT.zielen) : z.vollSeit !== null ? AUFTAKT.voll : AUFTAKT.laden;
  const [x, y] = schiessstand.einschlag(b.stand, z);
  ctx.font = schriftImBild('schild', 16);
  const w = ctx.measureText(text).width + 20;
  // über dem Kreuz: Gegen den Abfall hält die Hand über das Ziel, darunter läge der Zettel auf der Scheibe
  const px = Math.max(8, Math.min(SCHIESSSTAND_BREITE - 8 - w, x - w / 2));
  const oben = y - 44 - 30, unten = y + 44;
  const py = oben < 8 ? unten : oben;
  const p = new Path2D();
  p.rect(px, py, w, 30);
  papier(ctx, p, '#f8f0da', 1.2);
  ctx.fillStyle = '#4a2410';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px + 10, py + 15);
}

/**
 * Schussbrett unten rechts: je Schuss ein Plättchen – offen, dran, getroffen (mit Ring), Sprung bzw. zu schwach, daneben.
 * Nacheinander ist das ein Schuss je Ziel; stehend so viele, wie die Aufgabe hat (Proben „alle Ziele“: die übrigen
 * Versuche sind die leeren Plättchen, ADR 0045).
 */
function schussbrett(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const s = b.stand, z = b.zustand;
  const n = schiessstand.schussZahl(s.aufgabe);
  const abstand = 34, r = 13;
  const breite = n * abstand + 12;
  const x0 = SCHIESSSTAND_BREITE - breite - 10, y = SCHIESSSTAND_HOEHE - 26;
  const brett = new Path2D();
  brett.rect(x0, y - 20, breite, 40);
  papier(ctx, brett, '#9a7246', 1.2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = schriftImBild('anzeige', 14);
  for (let i = 0; i < n; i++) {
    const x = x0 + 6 + abstand / 2 + i * abstand;
    const { schuss, dran } = schiessstand.brettPlatz(s, z, i);
    const imFlug = z.phase === 'flug' && schuss === z.schuesse.at(-1);
    const p = new Path2D();
    p.arc(x, y, r, 0, Math.PI * 2);
    if (!schuss || imFlug) {
      ctx.fillStyle = dran ? '#f4ead0' : 'rgba(244, 234, 208, 0.45)';
      ctx.fill(p);
      ctx.strokeStyle = dran ? '#e0a030' : TUSCHE;
      ctx.lineWidth = dran ? 3 : 1;
      ctx.stroke(p);
      continue;
    }
    if (schuss.art === 'treffer') {
      papier(ctx, p, schuss.grund === null && !schiessstand.zuSchwach(s.aufgabe, schuss) ? '#b0283c' : '#d08a4a', 1);
      ctx.fillStyle = '#fff8e8';
      const zeichen = brettZeichen(schuss);
      ctx.fillText(zeichen, x, y + 1);
    } else {
      papier(ctx, p, '#8a847a', 1);
      ctx.strokeStyle = '#fff8e8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5); ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5);
      ctx.stroke();
    }
  }
}

function banner(ctx: CanvasRenderingContext2D, m: Meldung): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = schriftImBild('titel', 30);
  const wTitel = ctx.measureText(m.titel).width;
  ctx.font = schriftImBild('schild', 18);
  const wGrund = m.grund ? ctx.measureText(m.grund).width : 0;
  const w = Math.max(wTitel, wGrund) + 44, h = m.grund ? 80 : 50;
  const mitte = SCHIESSSTAND_BREITE / 2 + 60;
  const p = new Path2D();
  p.rect(mitte - w / 2, 60, w, h);
  papier(ctx, p, '#f4ead0', 1.4);
  ctx.fillStyle = '#4a2410';
  ctx.font = schriftImBild('titel', 30);
  ctx.fillText(m.titel, mitte, 86);
  if (m.grund) {
    ctx.font = schriftImBild('schild', 18);
    ctx.fillText(m.grund, mitte, 120);
  }
}

/**
 * Höchstens dieser Anteil der Figurenbreite ragt links aus der Spielfläche. Reicht das nicht, um die Rahmenhöhe zu
 * füllen (Lindwurm, Himmelsdrache: sehr lang), wird die Figur kleiner, damit nicht nur noch Kopf und Hals zu sehen sind.
 */
export const FIGUR_HOECHSTENS_ANGESCHNITTEN = 0.4;

/** Wurzel der Flamme am Maul im Rahmen der Figur; ohne bekannte Flamme rechts oben an der Figur. */
function maul(figur: Pick<Schuetzenfigur, 'breite' | 'hoehe' | 'mund'>): readonly [number, number] {
  return figur.mund ?? [figur.breite * 0.62, figur.hoehe * 0.3];
}

/**
 * Wo die Figur steht (logische Pixel): links oben `x`, `y` und ein Maßstab für beide Richtungen – nie auf den Rahmen
 * gezogen, sonst wirkt der Drache gestaucht (Befund des Auftraggebers 2026-11-16). Die Figur füllt die Höhe des Rahmens
 * und steht unten auf dem Stand; das Maul bleibt, wo es im Rahmen stand (Anteil der Breite wie früher), was links zu
 * lang ist, ragt aus dem Bild und wird abgeschnitten (Wunsch des Auftraggebers 2026-11-17). Höchstens
 * `FIGUR_HOECHSTENS_ANGESCHNITTEN` der Breite, sonst kleiner.
 */
export function figurLage(figur: Pick<Schuetzenfigur, 'breite' | 'hoehe' | 'mund'>): { x: number; y: number; skala: number } {
  const r = FIGUR_RAHMEN;
  const [mx] = maul(figur);
  const maulX = r.x + (mx / figur.breite) * r.breite;
  // abgeschnitten = (mx · s − maulX) / (breite · s) ≤ Grenze  ⇔  s ≤ maulX / (mx − Grenze · breite)
  const ueber = mx - FIGUR_HOECHSTENS_ANGESCHNITTEN * figur.breite;
  const skala = Math.min(r.hoehe / figur.hoehe, ueber > 0 ? maulX / ueber : Infinity);
  return { x: maulX - mx * skala, y: r.unten - figur.hoehe * skala, skala };
}

/** Anteil der Figurenbreite, der links aus der Spielfläche ragt. */
export function angeschnitten(figur: Pick<Schuetzenfigur, 'breite' | 'hoehe' | 'mund'>): number {
  const l = figurLage(figur);
  return Math.max(0, -l.x) / (figur.breite * l.skala);
}

/** Startpunkt des Odems (logische Pixel): am Maul der Figur bzw. ohne Figur am Rahmen. */
export function odemStart(figur: Schuetzenfigur | null): [number, number] {
  if (!figur) {
    const r = FIGUR_RAHMEN;
    return [r.x + r.breite * 0.62, r.unten - r.hoehe * 0.7];
  }
  const l = figurLage(figur);
  const [mx, my] = maul(figur);
  return [l.x + mx * l.skala, l.y + my * l.skala];
}

/** Wimpelkette quer über den oberen Rand: die Soffitte des Papiertheaters, die den Festtag ansagt. */
function wimpelkette(ctx: CanvasRenderingContext2D): void {
  const farben = ['#a8401c', '#e0a030', '#2c4a7a', '#4a5a24'];
  const y = (x: number) => 14 + 26 * Math.sin((Math.PI * x) / SCHIESSSTAND_BREITE);
  ctx.strokeStyle = TUSCHE;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let x = 0; x <= SCHIESSSTAND_BREITE; x += 16) ctx.lineTo(x, y(x));
  ctx.stroke();
  for (let i = 0; i < 18; i++) {
    const x = 20 + i * 53;
    const p = new Path2D();
    p.moveTo(x - 13, y(x - 13));
    p.lineTo(x + 13, y(x + 13));
    p.lineTo(x, y(x) + 26);
    p.closePath();
    papier(ctx, p, farben[i % farben.length]!, 0.9);
  }
}

export function zeichneZielschiessen(ctx: CanvasRenderingContext2D, skala: number, b: ZielBild): void {
  ctx.setTransform(skala, 0, 0, skala, 0, 0);
  const gemalt = b.kulisseBild ? kulissenBild(b.kulisseBild) : null;
  if (gemalt) {
    ctx.drawImage(gemalt, 0, 0, SCHIESSSTAND_BREITE, SCHIESSSTAND_HOEHE);
  } else {
    prospekt(ctx, b);
    bahn(ctx, b);
  }
  const ausstattung = b.ausstattung ?? STAND_AUSSTATTUNG;
  if (ausstattung.wimpel) {
    wimpel(ctx, b, 0.95, -1.05);
    wimpel(ctx, b, 0.35, 1.15);
  }
  const s = b.stand;
  const z = b.zustand;
  const start = odemStart(b.figur);
  const imFlug = (x: schiessstand.Schuss): boolean => z.phase === 'flug' && x === z.schuesse.at(-1);
  // Im Finalduell steht die große Scheibe die ganze Zeit, auch während der Gegner schießt und das eigene Ziel noch schwenkt.
  const stehend = b.duell ? [{ ziel: Math.min(z.ziel, s.lagen.length - 1), hoehe: 1 }] : schiessstand.aufgestellt(s, z);
  for (const { ziel: i, hoehe } of stehend) {
    // Ein Ziel kann mehrere Schüsse abbekommen (stehend: Fehlschüsse und zu schwache Treffer lassen es stehen);
    // gezeichnet wird der Treffer, der es fällt.
    const aufZiel = z.schuesse.filter((x) => x.ziel === i);
    const schuss = aufZiel.find((x) => schiessstand.faellt(s.aufgabe, x)) ?? aufZiel.at(-1);
    const faellt = schuss !== undefined && schiessstand.faellt(s.aufgabe, schuss);
    const gestalt = b.gestalt ?? 'bahn';
    const zielBahn = schiessstand.bahnVonZiel(s.aufgabe, i);
    switch (gestalt) {
      case 'bahn':
        ziel(ctx, zielBahn, s.lagen[i]!, hoehe, schuss && imFlug(schuss) ? undefined : schuss);
        break;
      case 'ranke': case 'eichenranke': {
        // Der Brand beginnt mit dem Einschlag des Odems; die Spielzeit läuft auch nach dem letzten Schuss weiter.
        const brandSeit = faellt ? b.zeit - (schuss.t + schiessstand.flugzeit(s, i)) : null;
        const brennt = brandSeit !== null && brandSeit >= 0;
        const dran = i === z.ziel && (z.phase === 'zielen' || z.phase === 'laden' || z.phase === 'schwenk');
        zeichneRanke(ctx, gestalt, s.lagen[i]!, i, { dran, brandSeit: brennt ? brandSeit : null, einschlag: brennt && schuss ? [schuss.x, schuss.y] : null, bewegung: b.bewegung }, b.zeit);
        break;
      }
      case 'laterne': {
        // Der Docht fängt mit dem Einschlag des Odems Feuer und brennt danach weiter.
        const lichtSeit = faellt ? b.zeit - (schuss.t + schiessstand.flugzeit(s, i)) : null;
        const dran = i === z.ziel && (z.phase === 'zielen' || z.phase === 'laden' || z.phase === 'schwenk');
        zeichneLaterne(ctx, s.lagen[i]!, { dran, lichtSeit: lichtSeit !== null && lichtSeit >= 0 ? lichtSeit : null, bewegung: b.bewegung }, b.zeit);
        break;
      }
      case 'eis': {
        // Das Eisstück birst mit dem Einschlag des Odems; Pfütze und Dampf bleiben.
        const bruchSeit = faellt ? b.zeit - (schuss.t + schiessstand.flugzeit(s, i)) : null;
        const dran = i === z.ziel && (z.phase === 'zielen' || z.phase === 'laden' || z.phase === 'schwenk');
        zeichneEis(ctx, s.lagen[i]!, i, { dran, bruchSeit: bruchSeit !== null && bruchSeit >= 0 ? bruchSeit : null, bewegung: b.bewegung }, b.zeit);
        break;
      }
      default:
        gestalt satisfies never;
    }
    // Ruß bleibt von Fehlschüssen; ein zu schwacher Treffer hinterlässt an einem noch stehenden Ziel nur eine Spur
    if (hoehe >= 1) {
      for (const x of aufZiel) {
        if (imFlug(x)) continue;
        if (x.art === 'daneben') russ(ctx, x, s.lagen[i]!);
        else if (!faellt && schiessstand.zuSchwach(s.aufgabe, x)) schwacheSpur(gestalt)(ctx, x.x, x.y, Math.max(4, s.lagen[i]!.r * 0.18));
      }
    }
  }
  // Im Finalduell: alle bisherigen Einschläge beider Drachen auf der großen Scheibe markieren
  if (b.duell && b.duell.spuren.length > 0) {
    for (const sp of b.duell.spuren) {
      ctx.save();
      ctx.fillStyle = sp.eigen ? 'rgba(210, 72, 24, 0.85)' : 'rgba(42, 92, 168, 0.88)';
      ctx.strokeStyle = '#fbf6ea';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.art === 'treffer' ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  if (ausstattung.bruestung) bruestung(ctx);
  if (b.duell) {
    // Gespiegelte rechte Brüstung und Gegner-Drache für das Finalduell (C10, ADR 0043)
    ctx.save();
    ctx.translate(SCHIESSSTAND_BREITE, 0);
    ctx.scale(-1, 1);
    bruestung(ctx);
    if (b.duell.gegnerFigur) {
      const gl = figurLage(b.duell.gegnerFigur);
      const gZustand: schiessstand.Zustand = b.duell.gegnerFlug
        ? { ...z, phase: b.duell.gegnerFlug.u < 0.25 ? 'laden' : 'flug', ladung: Math.min(1, b.duell.gegnerFlug.u * 4), phaseSeit: z.t - 0.1 }
        : { ...z, phase: 'zielen' };
      ctx.save();
      ctx.translate(gl.x, gl.y);
      ctx.scale(gl.skala, gl.skala);
      b.duell.gegnerFigur.zeichne(ctx, gZustand, b.zeit + 0.9);
      ctx.restore();
    }
    ctx.restore();
    // Namensschild über dem Gegner rechts
    ctx.save();
    ctx.font = schriftImBild('schild', lesbareGroesse(13));
    const tw = Math.min(180, ctx.measureText(b.duell.gegnerName).width + 20);
    ctx.fillStyle = 'rgba(251, 246, 234, 0.92)';
    ctx.strokeStyle = '#2a5ca8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(SCHIESSSTAND_BREITE - tw - 16, 496, tw, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1f365c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.duell.gegnerName, SCHIESSSTAND_BREITE - tw / 2 - 16, 508, tw - 12);
    ctx.restore();
  }
  if (!b.duell) schussbrett(ctx, b);
  if (b.figur) {
    const l = figurLage(b.figur);
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.scale(l.skala, l.skala);
    b.figur.zeichne(ctx, z, b.zeit);
    ctx.restore();
  }
  if (!b.duell?.gegnerFlug) {
    vorschau(ctx, b, start);
    odem(ctx, b, start);
  }
  // Feuerball des Gegners von rechts im Finalduell
  if (b.duell?.gegnerFlug && b.duell.gegnerFlug.u >= 0.25) {
    const gf = b.duell.gegnerFlug;
    const u = Math.min(1, (gf.u - 0.25) / 0.75);
    const [lx, ly] = odemStart(b.duell.gegnerFigur);
    const gStart: readonly [number, number] = [SCHIESSSTAND_BREITE - lx, ly];
    const h = 85;
    const punkt = (v: number) => schiessstand.flugpunkt(gStart, [gf.zielX, gf.zielY], [gf.zielX, gf.zielY], h, v);
    const r = 15 - 9 * u;
    for (let i = 4; i >= 1; i--) {
      const [tx, ty] = punkt(Math.max(0, u - i * 0.035));
      ctx.fillStyle = `rgba(72, 138, 224, ${0.18 * (5 - i)})`;
      ctx.beginPath();
      ctx.arc(tx, ty, r * (1 - i * 0.15), 0, Math.PI * 2);
      ctx.fill();
    }
    const [gx, gy] = punkt(u);
    const kugel = new Path2D();
    kugel.arc(gx, gy, r, 0, Math.PI * 2);
    papier(ctx, kugel, '#3a78d8', 1);
    ctx.fillStyle = '#d6ebff';
    ctx.beginPath();
    ctx.arc(gx + r * 0.15, gy - r * 0.15, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  einschlagWolke(ctx, b);
  if (ausstattung.wimpel) wimpelkette(ctx);
  if (!b.duell?.gegnerFlug) kreuz(ctx, b);
  auftakt(ctx, b);
  if (b.meldung) banner(ctx, b.meldung);
}
