/**
 * Zeichnet den Kampf (Canvas 2D, logische Größe 960 × 540) als Papiertheater: hinten die Zuschauer auf der Tribüne und
 * die Bande, darüber sinnbildlich der Richter am Pult (`richterpult.ts`, derselbe wie bei der Schau), davor der Sandring mit rein dekorativ
 * wechselnden Requisiten (Kreidekreis, Feuerschalen oder Pfosten mit Bändern – im K.-o.-Kampf ohne Bänder-Pfosten,
 * ADR 0037). Der eigene Drache steht links, der Gegner rechts (gespiegelt). Der Richter hebt nach jedem Gang eine Tafel, auf der steht, wer den Punkt bekommt;
 * abgerissene Bänder fallen an der Figur (Darstellung) und bleiben danach vor dem Drachen im Sand liegen. Die Figuren
 * zeichnet `figur.ts`.
 */
import { BAND_FARBEN, type BandSeite } from '@drachen/darstellung';
import type { Band, RichterTafel } from './texte.ts';

/** Rein dekorative Requisiten am Kampfring (wechseln nach Spieltag/Seed; ohne Regelwirkung, ADR 0037). */
export type RingDeko = 'kreidekreis' | 'feuerschalen' | 'pfosten';
export const RING_DEKO_BAENDER: readonly RingDeko[] = ['kreidekreis', 'feuerschalen', 'pfosten'];
export const RING_DEKO_KO: readonly RingDeko[] = ['kreidekreis', 'feuerschalen'];
import { type Abriss, BAND_FAELLT, type Bewegungswunsch, type FigurenPlatz, type Kampffigur } from './figur.ts';
import { kulissenBild } from '../kulissenbild.ts';
import { HALTEN, PULT_RAND, RICHTER_X, type RichterBild, hochgehalten, papptafel, zeichnePult, zeichneRichterfigur } from '../richterpult.ts';
import { schriftImBild } from '../schrift.ts';
import type { Anlaufring } from './echtzeit/ablauf.ts';
import type { BildId } from '../../raeume/typen.ts';

export const KAMPF_BREITE = 960;
export const KAMPF_HOEHE = 540;

const TUSCHE = 'rgba(62, 40, 18, 0.9)';
const SCHATTEN = { farbe: 'rgba(50, 32, 10, 0.28)', weich: 5, dx: 1.5, dy: 2.5 } as const;

/** Bänderfarben (Grund) aus der Darstellung: der eigene Drache blau, der Gegner violett. */
const BAND_FARBE = { eigen: BAND_FARBEN.eigen.grund, gegner: BAND_FARBEN.gegner.grund } as const satisfies Record<BandSeite, string>;

export type KampfSeite = BandSeite;

const RING = { x: 480, y: 408, rx: 452, ry: 116 } as const;
/** Bodenlinie der Drachen und ihr Abstand, solange keine Figuren da sind (sonst aus `kampfPaar`). */
const BODEN_Y = 462;
export const OHNE_FIGUR_ABSTAND = 460;
/** Seitlicher Rand der Drachen zum Bühnenrand und Raum über ihnen für die Schadensanzeige (logische Pixel). */
const FIGUREN_RAND = { seite: 16, oben: 30 } as const;
/** Platz für das Drachenpaar (`ladeKampfpaar`): fast die ganze Bühnenbreite, über dem Boden bis unter die Schadensanzeige. */
export const FIGUREN_PLATZ: FigurenPlatz = { breite: KAMPF_BREITE - 2 * FIGUREN_RAND.seite, hoehe: BODEN_Y - FIGUREN_RAND.oben };
const BANDE_Y = 262;
/**
 * Tafel des Richters: breiter als in der Schau, weil ein Name daraufsteht. Sie reicht so weit an ihn heran wie dort die
 * größte (`rechts`); der Stab bleibt am selben Platz.
 */
const TAFEL = { breite: 150, hoehe: 90, rechts: 464, innen: 7 } as const;
/** So viel Luft bleibt zwischen Tafel bzw. Pult und den Schadensschildern an den Drachen. */
const LUFT = 10;

interface KampfSeiteBild {
  readonly figur: Kampffigur | null;
  readonly wunsch: Bewegungswunsch;
  /** Sekunden seit Beginn des Wunschs. */
  readonly t: number;
  readonly baender: readonly Band[];
  /** So viele Bänder hat die Seite verloren (sie liegen im Sand, sobald sie gefallen sind). */
  readonly verloren: number;
  /** Ein Band, das gerade abreißt (die Figur zeigt, wie es fällt). */
  readonly abriss: Abriss | null;
  /** Im K.-o.-Kampf (ADR 0036): keine Turnierbänder an der Figur und keine Bänder im Sand. */
  readonly ohneBaender?: boolean;
  /** Schwebende Schadensanzeige über dem getroffenen Drachen (K.-o.-Kampf). */
  readonly schaden?: { readonly wert: number; readonly streif: boolean; readonly t: number; readonly wort?: string } | null;
  /** Echtzeit-Kampf: Ring über dem Angreifer, der bis zum Treffer schrumpft (`rest` 1 bis 0), mit dem Zeichen des Angriffs. */
  readonly anlauf?: Anlaufring | null;
  /** Echtzeit-Kampf: auf eine Finte hereingefallen; ein Schild lädt zum Angriff ein. */
  readonly getaeuscht?: boolean;
  /** Die Kraft reicht für kein starkes Kommando: Er keucht (Dampfwölkchen am Maul). */
  readonly keucht: boolean;
}

export interface KampfBild {
  readonly ringDeko: RingDeko | null;
  readonly zeit: number;
  readonly bewegung: boolean;
  readonly eigen: KampfSeiteBild;
  readonly gegner: KampfSeiteBild;
  /** Richter am Pult (Figur `null`, solange sie lädt); ohne Turnierrichter `null`, dann steht auch kein Pult da (z. B. Abenteuer-Proben am Steinkreis oder in der Gruft). */
  readonly richter: { readonly name: string; readonly bild: RichterBild | null } | null;
  /** Gemalte 16:9-Kulisse (`null`: gezeichneter Kampfring). */
  readonly kulisseBild: BildId | null;
  /** Tafel, die der Richter gerade zeigt, mit Sekunden seit dem Heben und wann er sie wieder senkt. */
  readonly tafel: { readonly inhalt: RichterTafel; readonly t: number; readonly senken: number } | null;
  /** Abstand der Bodenpunkte beider Drachen (logische Pixel, aus `kampfPaar`). */
  readonly abstand: number;
  /** Lage der Mitte zwischen den Bodenpunkten rechts der Mitte des Paars (`Kampfpaar.versatz`): Das Paar steht mittig. */
  readonly versatz: number;
}

/** Waagrechte Lage der Bodenpunkte beider Drachen. */
function standX(b: Pick<KampfBild, 'abstand' | 'versatz'>): Readonly<Record<KampfSeite, number>> {
  const mitte = KAMPF_BREITE / 2 + b.versatz;
  return { eigen: mitte - b.abstand / 2, gegner: mitte + b.abstand / 2 };
}

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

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

/** Zufall ohne Zustand für die Kulisse (gleiche Zahl → gleiches Bild). */
const streu = (i: number): number => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Zeltwand, Tribüne mit Zuschauern, Wimpelkette. */
function hintergrund(ctx: CanvasRenderingContext2D, b: KampfBild): void {
  const wand = ctx.createLinearGradient(0, 0, 0, BANDE_Y);
  wand.addColorStop(0, '#e9dcc0');
  wand.addColorStop(1, '#d8c39a');
  ctx.fillStyle = wand;
  ctx.fillRect(0, 0, KAMPF_BREITE, BANDE_Y + 4);
  // Zeltbahnen
  ctx.strokeStyle = 'rgba(120, 90, 50, 0.18)';
  ctx.lineWidth = 2;
  for (let x = 40; x < KAMPF_BREITE; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, BANDE_Y);
    ctx.stroke();
  }
  // Tribüne: drei Reihen Zuschauer als Papierköpfe
  const farben = ['#7a5a3a', '#a07a4a', '#5a6a7a', '#8a4a3a', '#6a7a4a', '#9a8a6a'];
  for (let reihe = 0; reihe < 3; reihe++) {
    const y = 120 + reihe * 42;
    const brett = new Path2D();
    brett.rect(0, y + 14, KAMPF_BREITE, 12);
    papier(ctx, brett, '#b08a5a', 0.8);
    for (let i = 0; i < 26; i++) {
      const n = reihe * 31 + i;
      if (streu(n) < 0.22) continue;
      const x = 14 + i * 37 + (reihe % 2) * 18 + (streu(n + 7) - 0.5) * 10;
      if (Math.abs(x - RICHTER_X) < 90 && reihe > 0) continue;
      const wipp = b.bewegung ? Math.sin(b.zeit * 2 + n) * 1.2 : 0;
      const k = new Path2D();
      k.ellipse(x, y + 18 + wipp, 13, 15, 0, Math.PI, 0);
      k.closePath();
      ctx.fillStyle = farben[n % farben.length]!;
      ctx.fill(k);
      const kopf = new Path2D();
      kopf.arc(x, y - 2 + wipp, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#e8c9a0';
      ctx.fill(kopf);
      ctx.strokeStyle = 'rgba(62, 40, 18, 0.5)';
      ctx.lineWidth = 0.8;
      ctx.stroke(kopf);
    }
  }
  wimpelkette(ctx);
}

function wimpelkette(ctx: CanvasRenderingContext2D): void {
  const farben = ['#a8401c', '#e0a030', '#2c4a7a', '#4a5a24'];
  const y = (x: number) => 14 + 22 * Math.sin((Math.PI * x) / KAMPF_BREITE);
  ctx.strokeStyle = TUSCHE;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let x = 0; x <= KAMPF_BREITE; x += 16) ctx.lineTo(x, y(x));
  ctx.stroke();
  for (let i = 0; i < 18; i++) {
    const x = 20 + i * 53;
    const p = new Path2D();
    p.moveTo(x - 13, y(x - 13));
    p.lineTo(x + 13, y(x + 13));
    p.lineTo(x, y(x) + 26);
    p.closePath();
    papier(ctx, p, farben[i % farben.length]!, 1);
  }
}

/** Die Bande: Bretter quer über die Bühne. */
function bande(ctx: CanvasRenderingContext2D): void {
  const p = new Path2D();
  p.rect(-4, BANDE_Y - 30, KAMPF_BREITE + 8, 34);
  papier(ctx, p, '#9a6a3a', 1.2);
  ctx.strokeStyle = 'rgba(62, 40, 18, 0.45)';
  ctx.lineWidth = 1;
  for (let x = 30; x < KAMPF_BREITE; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, BANDE_Y - 30);
    ctx.lineTo(x, BANDE_Y + 4);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, BANDE_Y - 13);
  ctx.lineTo(KAMPF_BREITE, BANDE_Y - 13);
  ctx.stroke();
}

/** Der Richter hinter seinem Pult; nach einem Gang hebt er die Tafel. */
function richterpult(ctx: CanvasRenderingContext2D, b: KampfBild): void {
  if (!b.richter) return;
  if (b.richter.bild) zeichneRichterfigur(ctx, b.richter.bild, RICHTER_X, 'allein');
  if (b.tafel) richtertafel(ctx, b.tafel, b.bewegung);
  zeichnePult(ctx, RICHTER_X, 'allein', b.richter.name);
}

/**
 * Die Tafel nach einem Gang. Für einen Drachen: sein Name und ein Pfeil zu seiner Seite, Pfeil und Rand in seiner
 * Bandfarbe. Für keinen: ein Schild in beiden Farben neben dem Text, der Rand in Holzbraun.
 */
function richtertafel(ctx: CanvasRenderingContext2D, { inhalt, t, senken }: NonNullable<KampfBild['tafel']>, bewegung: boolean): void {
  const { fuer, titel, wert } = inhalt;
  const platz = TAFEL.breite - 2 * TAFEL.innen;
  const tafel = {
    ...hochgehalten(t, 0, senken, bewegung, TAFEL), x: TAFEL.rechts - TAFEL.breite / 2, stabX: HALTEN.x,
    rand: fuer === 'keiner' ? '#4a321c' : BAND_FARBE[fuer],
  };
  papptafel(ctx, tafel, bewegung, t, () => {
    ctx.fillStyle = '#55432f';
    ctx.font = schriftImBild('schild', 16);
    ctx.fillText(titel, 0, -27, platz);
    ctx.fillStyle = '#2a1f16';
    if (fuer === 'keiner') {
      const [erstes = '', ...rest] = wert.split(' ');
      const zeilen = rest.length > 0 ? [erstes, rest.join(' ')] : [erstes];
      const x = -platz / 2 + 40;
      ctx.textAlign = 'left';
      ctx.font = schriftImBild('schild', 16);
      zeilen.forEach((z, i) => ctx.fillText(z, x, 11 + (i - (zeilen.length - 1) / 2) * 20, platz / 2 - x));
      standhaltSchild(ctx, -platz / 2 + 16, 11);
    } else {
      ctx.fillText(einpassen(ctx, wert, platz), 0, -3, platz);
      seitenpfeil(ctx, fuer);
    }
  });
}

/** So viel zu breit darf ein Name in der kleinsten Schrift sein: `fillText` rückt ihn dann etwas zusammen. */
const ZUSAMMENGERUECKT = 1.15;

/** Setzt die Schrift so groß, dass der Name in die Breite passt; reicht auch die kleinste nicht, wird er gekürzt. */
function einpassen(ctx: CanvasRenderingContext2D, name: string, breite: number): string {
  for (let groesse = 22; groesse >= 14; groesse--) {
    ctx.font = schriftImBild('schild', groesse);
    if (ctx.measureText(name).width <= breite) return name;
  }
  if (ctx.measureText(name).width <= breite * ZUSAMMENGERUECKT) return name;
  let kurz = name;
  while (kurz.length > 1 && ctx.measureText(`${kurz}…`).width > breite) kurz = kurz.slice(0, -1).trimEnd();
  return `${kurz}…`;
}

/** Breiter Pfeil auf der Tafel, der auf die Seite des Drachen zeigt. */
function seitenpfeil(ctx: CanvasRenderingContext2D, seite: KampfSeite): void {
  const s = seite === 'eigen' ? -1 : 1;
  const p = new Path2D();
  for (const [x, y] of [[-44, 21], [20, 21], [20, 15], [46, 27], [20, 39], [20, 33], [-44, 33]] as const) p.lineTo(s * x, y);
  p.closePath();
  ctx.fillStyle = BAND_FARBE[seite];
  ctx.fill(p);
  ctx.strokeStyle = TUSCHE;
  ctx.lineWidth = 1.2;
  ctx.lineJoin = 'round';
  ctx.stroke(p);
}

/** Wappenschild, links in der Farbe des eigenen Drachen, rechts in der des Gegners: Beide halten stand. */
function standhaltSchild(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const p = new Path2D();
  p.moveTo(x - 15, y - 18);
  p.lineTo(x + 15, y - 18);
  p.lineTo(x + 15, y);
  p.quadraticCurveTo(x + 14, y + 13, x, y + 20);
  p.quadraticCurveTo(x - 14, y + 13, x - 15, y);
  p.closePath();
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = BAND_FARBE.eigen;
  ctx.fillRect(x - 16, y - 19, 16, 40);
  ctx.fillStyle = BAND_FARBE.gegner;
  ctx.fillRect(x, y - 19, 16, 40);
  ctx.restore();
  ctx.strokeStyle = '#f4efe4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x, y + 20);
  ctx.stroke();
  ctx.strokeStyle = TUSCHE;
  ctx.stroke(p);
}

/** Der Sandring mit seinen dekorativen Requisiten. */
function ring(ctx: CanvasRenderingContext2D, b: KampfBild): void {
  const boden = ctx.createLinearGradient(0, BANDE_Y, 0, KAMPF_HOEHE);
  boden.addColorStop(0, '#c9ae7a');
  boden.addColorStop(1, '#b0915c');
  ctx.fillStyle = boden;
  ctx.fillRect(0, BANDE_Y + 2, KAMPF_BREITE, KAMPF_HOEHE - BANDE_Y);
  const sand = new Path2D();
  sand.ellipse(RING.x, RING.y, RING.rx, RING.ry, 0, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(RING.x, RING.y - 20, 40, RING.x, RING.y, RING.rx);
  g.addColorStop(0, '#ecd9a8');
  g.addColorStop(1, '#d9bf86');
  papier(ctx, sand, g, 1.2);
  // Harkenspuren im Sand
  ctx.strokeStyle = 'rgba(150, 120, 70, 0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const y = RING.y - RING.ry * 0.8 + i * RING.ry * 0.2;
    const halb = RING.rx * Math.sqrt(Math.max(0, 1 - ((y - RING.y) / RING.ry) ** 2)) * 0.9;
    ctx.beginPath();
    ctx.moveTo(RING.x - halb, y);
    ctx.lineTo(RING.x + halb, y);
    ctx.stroke();
  }
  if (b.ringDeko !== null) {
    switch (b.ringDeko) {
      case 'kreidekreis': {
        // Dekorativer Kreidekreis im Sandring
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 252, 240, 0.85)';
        ctx.lineWidth = 4;
        ctx.setLineDash([16, 9]);
        ctx.beginPath();
        ctx.ellipse(RING.x, RING.y + 6, RING.rx * 0.78, RING.ry * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'feuerschalen':
        for (const [x, y] of [[90, 340], [870, 340], [40, 470], [920, 470]] as const) feuerschale(ctx, x, y, b);
        break;
      case 'pfosten':
        for (const [x, y, i] of [[70, 330, 0], [890, 330, 1], [30, 480, 2], [930, 480, 3]] as const) pfosten(ctx, x, y, i, b);
        break;
      default:
        b.ringDeko satisfies never;
    }
  }
}

function feuerschale(ctx: CanvasRenderingContext2D, x: number, y: number, b: KampfBild): void {
  ctx.strokeStyle = '#4a3420';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x, y - 34);
  ctx.lineTo(x + 12, y);
  ctx.stroke();
  const flacker = b.bewegung ? Math.sin(b.zeit * 13 + x) * 4 : 0;
  const f = new Path2D();
  f.moveTo(x - 18, y - 40);
  f.quadraticCurveTo(x - 14, y - 70 - flacker, x, y - 84 - flacker);
  f.quadraticCurveTo(x + 14, y - 66 + flacker, x + 18, y - 40);
  f.closePath();
  const g = ctx.createLinearGradient(x, y - 84, x, y - 40);
  g.addColorStop(0, '#ffe08a');
  g.addColorStop(1, '#e0601c');
  ctx.fillStyle = g;
  ctx.fill(f);
  const schale = new Path2D();
  schale.moveTo(x - 24, y - 42);
  schale.lineTo(x + 24, y - 42);
  schale.quadraticCurveTo(x + 20, y - 26, x, y - 26);
  schale.quadraticCurveTo(x - 20, y - 26, x - 24, y - 42);
  papier(ctx, schale, '#6a5a4a', 1.2);
}

function pfosten(ctx: CanvasRenderingContext2D, x: number, y: number, i: number, b: KampfBild): void {
  const p = new Path2D();
  p.rect(x - 5, y - 96, 10, 96);
  papier(ctx, p, '#8a5a2a', 1.2);
  const farben = ['#a8401c', '#e0a030', '#2c4a7a', '#4a5a24'];
  for (let k = 0; k < 3; k++) {
    const wehen = b.bewegung ? Math.sin(b.zeit * 4 + k + i) * 6 : 0;
    const s = x < KAMPF_BREITE / 2 ? 1 : -1;
    const by = y - 90 + k * 10;
    const band = new Path2D();
    band.moveTo(x, by);
    band.quadraticCurveTo(x + s * 18, by + 4 + wehen, x + s * 34, by + 12 + wehen);
    band.lineTo(x + s * 30, by + 18 + wehen);
    band.quadraticCurveTo(x + s * 14, by + 10 + wehen, x, by + 6);
    band.closePath();
    papier(ctx, band, farben[(i + k) % farben.length]!, 0.8);
  }
}

/** Ein Band, das im Sand liegt. */
function bandImSand(ctx: CanvasRenderingContext2D, x: number, y: number, farbe: string, drehung: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(drehung);
  const p = new Path2D();
  p.moveTo(-16, 0);
  p.quadraticCurveTo(-4, -6, 6, -1);
  p.quadraticCurveTo(12, 3, 18, -2);
  p.lineTo(17, 3);
  p.quadraticCurveTo(10, 8, 4, 4);
  p.quadraticCurveTo(-6, 0, -15, 5);
  p.closePath();
  papier(ctx, p, farbe, 1);
  ctx.restore();
}

/** Wo die verlorenen Bänder einer Seite im Sand liegen (vor dem Drachen, eines neben dem anderen). */
function sandOrt(b: KampfBild, seite: KampfSeite, i: number): readonly [number, number, number] {
  const x = standX(b)[seite];
  const richtung = seite === 'eigen' ? 1 : -1;
  return [x + richtung * (40 + i * 34), BODEN_Y + 22 + (i % 2) * 8, (i - 1) * 0.4 * richtung];
}

/** Ein Drache mit Schatten; der Gegner gespiegelt (blickt nach links). */
function drache(ctx: CanvasRenderingContext2D, b: KampfBild, seite: KampfSeite, s: KampfSeiteBild): void {
  const st = { x: standX(b)[seite], y: BODEN_Y };
  const f = s.figur;
  // Schatten unter dem Rumpf, so breit wie die Figur (ohne Figur: wie der Umriss)
  const richtung = seite === 'eigen' ? 1 : -1;
  const schattenX = f ? st.x + richtung * (f.rahmen.x + f.rahmen.breite / 2) : st.x;
  const schattenB = f ? 0.36 * f.rahmen.breite : 120;
  const schatten = new Path2D();
  schatten.ellipse(schattenX, st.y + 4, schattenB, Math.max(10, schattenB * 0.13), 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(80, 56, 24, 0.22)';
  ctx.fill(schatten);
  if (!f) {
    // ohne Figur (keine Grafik): ein schlichter Umriss, damit der Kampf spielbar bleibt
    const p = new Path2D();
    p.ellipse(st.x, st.y - 50, 100, 50, 0, 0, Math.PI * 2);
    papier(ctx, p, seite === 'eigen' ? '#c8b89a' : '#b8a08a', 1.2);
    return;
  }
  ctx.save();
  ctx.translate(st.x, st.y);
  if (seite === 'gegner') ctx.scale(-1, 1);
  f.zeichne(ctx, s.wunsch, s.t, s.ohneBaender ? [] : s.baender, s.ohneBaender ? null : seite, s.ohneBaender ? null : s.abriss);
  ctx.restore();
}

/** Schwebende Schadensanzeige (K.-o.-Kampf) über dem getroffenen Drachen in der Trefferphase. */
function schadensAnzeige(ctx: CanvasRenderingContext2D, b: KampfBild, seite: KampfSeite, s: KampfSeiteBild): void {
  const sch = s.schaden;
  if (!sch || sch.wert <= 0) return;
  const u = glatt(sch.t / 1.1);
  const deckkraft = sch.t < 0.9 ? 1 : Math.max(0, 1 - (sch.t - 0.9) / 0.45);
  if (deckkraft <= 0.01) return;
  const richtung = seite === 'eigen' ? 1 : -1;
  const mitte = standX(b)[seite] + (s.figur ? richtung * (s.figur.rahmen.x + s.figur.rahmen.breite / 2) : 0);
  // über dem Scheitel der Figur (ohne Figur: über dem Umriss), nie über den oberen Bühnenrand hinaus
  const scheitel = BODEN_Y + (s.figur ? s.figur.rahmen.y : -100);
  const y = Math.max(28, scheitel - 26 - (b.bewegung ? 34 * u : 16));
  const text = sch.wort ? `${sch.wort} −${sch.wert}` : `−${sch.wert}`;
  ctx.save();
  ctx.globalAlpha = deckkraft;
  ctx.font = schriftImBild('anzeige', sch.streif ? 22 : 30);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const breite = Math.max(sch.streif ? 54 : 68, ctx.measureText(text).width + 22);
  const hoehe = sch.streif ? 30 : 38;
  // neben der Tafel bzw. dem Pult des Richters, nie davor
  const x = !b.richter ? mitte : seite === 'eigen'
    ? Math.min(mitte, TAFEL.rechts - TAFEL.breite - LUFT - breite / 2)
    : Math.max(mitte, PULT_RAND.rechts + LUFT + breite / 2);
  const schild = new Path2D();
  schild.roundRect(x - breite / 2, y - hoehe / 2, breite, hoehe, 8);
  papier(ctx, schild, sch.streif ? '#f2e0b4' : '#f7e9cf', 1.6);
  ctx.fillStyle = sch.streif ? '#7a4d16' : '#9c2419';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

/** Kleines Schild mit einem Wort, mittig um (0, `y`). */
function wortschild(ctx: CanvasRenderingContext2D, wort: string, y: number): void {
  ctx.setLineDash([]);
  ctx.font = schriftImBild('schild', 18);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const breite = ctx.measureText(wort).width + 18;
  const schild = new Path2D();
  schild.roundRect(-breite / 2, y - 14, breite, 26, 6);
  papier(ctx, schild, '#f7e9cf', 1.4);
  ctx.fillStyle = '#9c2419';
  ctx.fillText(wort, 0, y);
}

/** Ring des Anlaufs vor dem Maul des Angreifers: Er läuft ab, bis der Angriff trifft. Pfeil: Vorstoß, Flamme: Odem. */
function anlaufRing(ctx: CanvasRenderingContext2D, b: KampfBild, seite: KampfSeite, s: KampfSeiteBild): void {
  if (!s.anlauf && !s.getaeuscht) return;
  const richtung = seite === 'eigen' ? 1 : -1;
  const maul = s.figur?.maul ?? [60, -90];
  // etwas hinter dem Maul, damit sich zwei Ringe nicht berühren
  const x = standX(b)[seite] + richtung * (maul[0] - 34), y = Math.max(84, BODEN_Y + maul[1] - 92);
  ctx.save();
  ctx.translate(x, y);
  if (!s.anlauf) {
    wortschild(ctx, 'Reingefallen!', 0);
    ctx.restore();
    return;
  }
  const scheibe = new Path2D();
  scheibe.arc(0, 0, 25, 0, Math.PI * 2);
  papier(ctx, scheibe, '#f7e9cf', 1.4);
  ctx.strokeStyle = '#9c2419';
  ctx.lineWidth = 7;
  // Vom Ruhigen Auge erkannte Finte: gestrichelt, dazu das Wort
  ctx.setLineDash(s.anlauf.finte === 'erkannt' ? [7, 7] : []);
  if (s.anlauf.finte === 'zersprungen') {
    // Der Ring springt in Stücken auseinander und verblasst
    const weg = 1 - s.anlauf.rest;
    ctx.save();
    ctx.globalAlpha *= 1 - weg * weg;
    for (let i = 0; i < 6; i++) {
      const mitte = (i + 0.5) * Math.PI / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(mitte) * 22 * weg, Math.sin(mitte) * 22 * weg, 30, mitte - 0.34, mitte + 0.34);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, s.anlauf.rest));
    ctx.stroke();
  }
  const z = new Path2D();
  switch (s.anlauf.kommando) {
    case 'vorstoss':
      for (const [px, py] of [[-15, -5], [1, -5], [1, -13], [16, 0], [1, 13], [1, 5], [-15, 5]] as const) z.lineTo(richtung * px, py);
      break;
    case 'odem':
      z.moveTo(0, -17);
      z.bezierCurveTo(4, -8, 13, -3, 11, 7);
      z.bezierCurveTo(9, 17, -9, 17, -11, 7);
      z.bezierCurveTo(-12, 0, -6, -2, -5, -8);
      z.bezierCurveTo(-1, -6, 1, -11, 0, -17);
      break;
    default: s.anlauf.kommando satisfies never;
  }
  z.closePath();
  // Das Zeichen einer geplatzten Finte ist grau: Hier kommt nichts mehr
  ctx.fillStyle = s.anlauf.finte === 'zersprungen' ? '#a89a84' : s.anlauf.kommando === 'odem' ? '#d2601c' : '#2a1f16';
  ctx.fill(z);
  if (s.anlauf.finte) wortschild(ctx, s.anlauf.finte === 'erkannt' ? 'Finte' : 'Finte!', -50);
  ctx.restore();
}

/** Leere Kraft: Dampfwölkchen steigen am Maul auf (gezeichnet, keine eigene Bewegung der Figur). */
function keuchen(ctx: CanvasRenderingContext2D, b: KampfBild, seite: KampfSeite, s: KampfSeiteBild): void {
  if (!s.keucht || !s.figur) return;
  const richtung = seite === 'eigen' ? 1 : -1;
  const x0 = standX(b)[seite] + richtung * s.figur.maul[0], y0 = BODEN_Y + s.figur.maul[1];
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const k = ((b.bewegung ? b.zeit : 0) * 0.9 + i / 3) % 1;
    ctx.globalAlpha = 0.55 * (1 - k);
    ctx.fillStyle = '#f4efe4';
    ctx.strokeStyle = 'rgba(90, 80, 70, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x0 + richtung * (6 + k * 26), y0 - 4 - k * 22, 4 + k * 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Zeichnet ein Bild des Kampfs. */
export function zeichneKampf(ctx: CanvasRenderingContext2D, massstab: number, b: KampfBild): void {
  // Ganze Leinwand leeren: Ist sie höher als KAMPF_HOEHE × Maßstab, bliebe sonst die unterste Pixelzeile stehen.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(massstab, 0, 0, massstab, 0, 0);
  const gemalt = b.kulisseBild ? kulissenBild(b.kulisseBild) : null;
  if (gemalt) {
    ctx.drawImage(gemalt, 0, 0, KAMPF_BREITE, KAMPF_HOEHE);
    richterpult(ctx, b);
  } else {
    hintergrund(ctx, b);
    richterpult(ctx, b);
    bande(ctx);
    ring(ctx, b);
  }
  // Bänder, die schon im Sand liegen (nur im Bänderkampf; das fallende erst, wenn es an der Figur zu Ende gefallen ist)
  for (const seite of ['eigen', 'gegner'] as const) {
    const s = seite === 'eigen' ? b.eigen : b.gegner;
    if (s.ohneBaender) continue;
    const liegen = s.abriss && s.abriss.seit < BAND_FAELLT ? s.verloren - 1 : s.verloren;
    for (let i = 0; i < liegen; i++) {
      const [x, y, d] = sandOrt(b, seite, i);
      bandImSand(ctx, x, y, BAND_FARBE[seite], d);
    }
  }
  drache(ctx, b, 'eigen', b.eigen);
  drache(ctx, b, 'gegner', b.gegner);
  keuchen(ctx, b, 'eigen', b.eigen);
  keuchen(ctx, b, 'gegner', b.gegner);
  anlaufRing(ctx, b, 'eigen', b.eigen);
  anlaufRing(ctx, b, 'gegner', b.gegner);
  schadensAnzeige(ctx, b, 'eigen', b.eigen);
  schadensAnzeige(ctx, b, 'gegner', b.gegner);
}
