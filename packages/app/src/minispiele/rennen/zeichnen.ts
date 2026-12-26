/**
 * Zeichnet das Rennen (Canvas 2D, logische Größe 960 × 540) als gemalte Seitenansicht:
 * Morgenhimmel, Bergketten mit Parallaxe, Tore aus Wimpelstangen, Thermiksäulen,
 * Schrittmacher mit Windschatten (nur, wenn die Strecke einen hat; Renn-Proben fliegen allein) und der eigene Drache.
 * Das Bodenrennen zeichnet statt Himmel, Thermik und Toren den Geröllhang mit seinem Gelände (`felspfad.ts`, ADR 0044);
 * was wo steht, sagt `ZEICHNER` je Rennklasse (die Klasse trägt der Ebenen-Satz, `EbenenSatz.klasse`).
 */
import { RENNLAUF, RENN_WELT_HOEHE, type Rennklasse, SCHRITTMACHER, rennlauf } from '@drachen/kern';
import type { FlugAnimation } from './flug.ts';
import { type FelsBild, bodenLandschaft, gelaende } from './felspfad.ts';
import { type EbenenSatz, type Linien, type Luftstrich, type SatzJeKlasse, ebenenBilder, kachelEbenen, satzBilder, zeichneStreckenStuecke } from './ebenen.ts';
import { RENN_KULISSE } from './kulisse.ts';
import { kulissenBild, ladeKulisse } from '../kulissenbild.ts';
import type { BildId } from '../../raeume/typen.ts';

export const BREITE = 960;
export const HOEHE = 540;
/** Logische Pixel je Welteinheit. */
const S = HOEHE / RENN_WELT_HOEHE;
/** Anteil der Spritegröße, in dem ein Drache auf der Rennfläche erscheint (vor der Tiefenskala). */
export const DRACHE_ANZEIGE = 0.85 * S;
/** Bildschirmposition des eigenen Drachen (logische Pixel). */
const DRACHE_X = 270;

export interface Sprite {
  /** Ruhendes Bild (bei der Papierfigur ihr Standbild im Rahmen der ganzen Bewegung). */
  bild: CanvasImageSource;
  /** Größe des Bildes bzw. Rahmens in Sprite-Einheiten. */
  breite: number;
  hoehe: number;
  /**
   * Papierfigur (Flugfigur aus `@drachen/darstellung`): Sie wird Bild für Bild in den Rahmen gezeichnet, den auch das
   * Standbild hat – der Anker bleibt fest, nichts springt.
   */
  figur?: {
    /** Anker (Rumpfmitte) als Anteil von Breite und Höhe des Rahmens. */
    anker: readonly [number, number];
    /** Hat eine Gleitstellung (Flügel); flügellose Drachen schlängeln auch beim „Gleiten“ weiter. */
    gleitet: boolean;
    /** Zeichnet die Figur zur Flugphase in den Rahmen (0, 0)–(breite, hoehe) des Kontexts; `zeit` in Sekunden. */
    zeichne(ctx: CanvasRenderingContext2D, flug: FlugAnimation, zeit: number): void;
  };
}

/** Ein Gegner im Feldrennen (C8, ADR 0042): Position, Figur und Tiefenebene (-1 hinten … +1 vorn). */
export interface FeldgegnerBild {
  readonly name: string;
  readonly zustand: rennlauf.RennZustand;
  readonly sprite: Sprite | null;
  readonly flug: FlugAnimation;
  readonly tiefe: number;
}

export interface RennBild {
  /** Rennzeit in s (negativ: Countdown). */
  zeit: number;
  zustand: rennlauf.RennZustand;
  strecke: rennlauf.Strecke;
  reise: number;
  sprite: Sprite | null;
  rivale: Sprite | null;
  bewegung: boolean;
  /** Banner in der Bildmitte (z. B. „Ziel!“). */
  banner: string | null;
  /** Flügelschlag des eigenen Drachen und des Schrittmachers (nur bei Papierfiguren). */
  flug?: { eigen: FlugAnimation; rivale: FlugAnimation };
  /** Im Feldrennen (C8): alle Gegner mit aktuellem Zustand, Sprite, Flügelschlag und Tiefenebene. */
  feldgegner?: readonly FeldgegnerBild[];
  /**
   * Gemalte Parallax-Ebenen der Strecke (Festtag je Rennklasse und Jahreszeit oder Ort der Renn-Probe, `ebenen.ts`). Ihre `klasse`
   * entscheidet Flug- oder Bodenrennen; der Boden-Satz bringt sein Gelände mit.
   */
  ebenen: EbenenSatz;
  /** Stehende 16:9-Kulisse einer Renn-Probe, deren Ort noch keinen Ebenen-Satz hat (Übergang bis P8b); sonst `null`. */
  kulisseBild?: BildId | null;
}

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

function huegel(x: number, saat: number, hoehe: number): number {
  return (
    Math.sin(x * 0.0021 + saat) * hoehe * 0.5 +
    Math.sin(x * 0.0053 + saat * 2.3) * hoehe * 0.3 +
    Math.sin(x * 0.0131 + saat * 0.7) * hoehe * 0.12
  );
}

/** Gemalte Wimpelpfosten für Flugrennen-Tore je Zustand (I1, Papiertheater-Stil). */
const FLUG_TORE = {
  offen: 'minispiele/flug-tor-offen' as BildId,
  durch: 'minispiele/flug-tor-durch' as BildId,
  verpasst: 'minispiele/flug-tor-verfehlt' as BildId,
} as const;

/** Lädt die Bilder eines Satzes (und nur seine) schon mit der Vorschau, damit sie beim Start stehen. */
export function ladeRennbilder(satz: EbenenSatz): void {
  for (const id of satzBilder(satz)) ladeKulisse(id);
}

/** Farbe und Deckkraft der Luftlinien (Windschatten, darin fliegend, Sprint) je Strich des Satzes. */
const LUFTLINIEN = {
  weiss: { spur: 'rgba(255, 255, 255, 0.5)', drin: 'rgba(255, 255, 255, 0.9)', sprint: 'rgba(255, 250, 238, 0.85)' },
  tusche: { spur: 'rgba(58, 74, 98, 0.4)', drin: 'rgba(58, 74, 98, 0.8)', sprint: 'rgba(58, 74, 98, 0.65)' },
} as const satisfies Readonly<Record<Luftstrich, { readonly spur: string; readonly drin: string; readonly sprint: string }>>;

/** Rückfall, solange die gemalten Parallax-Ebenen noch nachladen: Himmel, Sonne, Wolken und Bergketten. */
function landschaft(ctx: CanvasRenderingContext2D, kameraX: number, zeit: number): void {
  const himmel = ctx.createLinearGradient(0, 0, 0, HOEHE);
  himmel.addColorStop(0, '#b9d6dc');
  himmel.addColorStop(0.55, '#ecdfc4');
  himmel.addColorStop(1, '#f3d2a4');
  ctx.fillStyle = himmel;
  ctx.fillRect(0, 0, BREITE, HOEHE);

  // Sonne
  const sonne = ctx.createRadialGradient(780, 110, 10, 780, 110, 120);
  sonne.addColorStop(0, 'rgba(255, 244, 214, 1)');
  sonne.addColorStop(0.35, 'rgba(255, 230, 180, 0.7)');
  sonne.addColorStop(1, 'rgba(255, 230, 180, 0)');
  ctx.fillStyle = sonne;
  ctx.fillRect(640, 0, 280, 260);

  // Wolken
  ctx.fillStyle = 'rgba(255, 252, 244, 0.8)';
  const wolkenAbstand = 520;
  const wolkenX = kameraX * 0.12 + zeit * 6;
  for (let i = Math.floor(wolkenX / wolkenAbstand) - 1; i < Math.floor(wolkenX / wolkenAbstand) + 3; i++) {
    const x = i * wolkenAbstand - wolkenX + ((i * 137) % 200);
    const y = 60 + ((i * 71) % 90);
    for (const [dx, dy, r] of [[0, 0, 28], [30, -10, 34], [62, 0, 26], [28, 10, 30]] as const) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bergketten (fern → nah)
  // Luftperspektive: ferne Ketten blass und bläulich, nahe Hügel satter
  const ketten: [number, number, number, string][] = [
    [0.12, 340, 80, '#c9cdd6'],
    [0.25, 385, 60, '#b4bea0'],
    [0.45, 430, 45, '#9fb07a'],
    [0.7, 480, 30, '#87a062'],
  ];
  for (const [parallaxe, basis, hoehe, farbe] of ketten) {
    ctx.fillStyle = farbe;
    ctx.beginPath();
    ctx.moveTo(0, HOEHE);
    for (let sx = 0; sx <= BREITE + 8; sx += 8) {
      const wx = kameraX * parallaxe + sx;
      ctx.lineTo(sx, basis - hoehe - huegel(wx, parallaxe * 10, hoehe));
    }
    ctx.lineTo(BREITE, HOEHE);
    ctx.closePath();
    ctx.fill();
  }
}

/** Rückfall des nahen Bodens, solange die gemalten Ebenen noch nachladen. */
function boden(ctx: CanvasRenderingContext2D, kameraX: number): void {
  const y = RENNLAUF.boden * S + 22;
  ctx.fillStyle = '#6f8a4c';
  ctx.fillRect(0, y, BREITE, HOEHE - y);
  ctx.fillStyle = '#5b7540';
  for (let i = Math.floor(kameraX / 40); i < Math.floor(kameraX / 40) + 26; i++) {
    const sx = i * 40 - kameraX;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(sx + 5, y - 7 - (i % 3) * 2);
    ctx.lineTo(sx + 10, y);
    ctx.fill();
  }
}

function thermiken(ctx: CanvasRenderingContext2D, b: RennBild, kameraX: number): void {
  for (const t of b.strecke.thermiken) {
    const x0 = (t.x0 - kameraX) * S;
    const x1 = (t.x1 - kameraX) * S;
    if (x1 < -20 || x0 > BREITE + 20) continue;
    const oben = (t.mitte - t.hoehe / 2) * S;
    const unten = (t.mitte + t.hoehe / 2) * S;
    const saeule = ctx.createLinearGradient(0, oben, 0, HOEHE);
    saeule.addColorStop(0, 'rgba(233, 164, 106, 0.32)');
    saeule.addColorStop(1, 'rgba(233, 164, 106, 0.08)');
    ctx.fillStyle = saeule;
    ctx.beginPath();
    ctx.roundRect(x0, oben, x1 - x0, unten - oben, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(168, 64, 28, 0.35)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
    // aufsteigende Winkel als Zeichen (nicht nur Farbe)
    ctx.strokeStyle = 'rgba(168, 64, 28, 0.55)';
    ctx.lineWidth = 2.5;
    const versatz = b.bewegung ? (b.zeit * 40) % 36 : 0;
    for (let y = unten - 10 - versatz; y > oben + 8; y -= 36) {
      for (let x = x0 + 22; x < x1 - 14; x += 44) {
        ctx.beginPath();
        ctx.moveTo(x - 8, y + 6);
        ctx.lineTo(x, y - 2);
        ctx.lineTo(x + 8, y + 6);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#7d2c10';
    ctx.font = '700 14px "Atkinson Hyperlegible Next Variable", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(RENN_KULISSE.flug.thermik, (x0 + x1) / 2, oben - 4);
  }
}

type TorZustand = 'offen' | 'durch' | 'verpasst';

/** Wimpelstange eines Tors im Flugrennen (`richtung` −1 nach oben, 1 nach unten). */
function wimpel(ctx: CanvasRenderingContext2D, b: RennBild, x: number, y0: number, richtung: -1 | 1, naechstes: boolean, i: number, zustand: TorZustand): void {
  const img = kulissenBild(FLUG_TORE[zustand]);
  // Alle drei Zustandsbilder frühzeitig anstoßen, damit der Wechsel beim Durchflug verzögerungsfrei ist
  if (zustand === 'offen') {
    kulissenBild(FLUG_TORE.durch);
    kulissenBild(FLUG_TORE.verpasst);
  }
  if (img) {
    const h = naechstes ? 86 : 78;
    const w = (h * img.naturalWidth) / img.naturalHeight;
    const stabVersatz = w * 0.09;
    const wehen = b.bewegung ? Math.sin(b.zeit * 5 + i) * 0.025 : 0;
    ctx.save();
    ctx.translate(x, y0);
    if (richtung === 1) ctx.scale(1, -1);
    if (wehen) ctx.rotate(wehen);
    ctx.globalAlpha = zustand === 'verpasst' ? 0.72 : naechstes ? 1 : 0.9;
    ctx.drawImage(img, -stabVersatz, -h + 5, w, h);
    ctx.restore();
    return;
  }

  // Rückfall, solange die gemalten Torpfosten noch nachladen
  const y1 = y0 + richtung * 64;
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.stroke();
  ctx.fillStyle = '#c99a3a';
  ctx.beginPath();
  ctx.arc(x, y0, 6, 0, Math.PI * 2);
  ctx.fill();
  const wehen = b.bewegung ? Math.sin(b.zeit * 6 + i) * 3 : 0;
  ctx.fillStyle = zustand === 'durch' ? '#4a7a2c' : zustand === 'verpasst' ? '#8c3b36' : naechstes ? '#a8401c' : '#b98a5e';
  ctx.beginPath();
  const fy = y1 + (richtung === -1 ? 0 : -22);
  ctx.moveTo(x + 3, fy);
  ctx.lineTo(x + 30 + wehen, fy + 11);
  ctx.lineTo(x + 3, fy + 22);
  ctx.closePath();
  ctx.fill();
  ctx.lineCap = 'butt';
}

/** Was je Rennklasse gezeichnet wird: Hintergrund und was auf der Strecke liegt (Tore bzw. Gelände). */
interface Zeichner<S extends EbenenSatz> {
  hintergrund(ctx: CanvasRenderingContext2D, b: RennBild, satz: S, kameraX: number): void;
  strecke(ctx: CanvasRenderingContext2D, b: RennBild, satz: S, kameraX: number): void;
}

/** Start- und Ziellinie (Strecke von 0 bis `laenge`) und der Drache auf dem Bildschirm, px. */
const linien = (b: RennBild, kameraX: number): Linien => ({ start: -kameraX * S, ziel: (b.strecke.laenge - kameraX) * S, drache: DRACHE_X });

const fels = (b: RennBild): FelsBild => ({ breite: BREITE, hoehe: HOEHE, s: S, zeit: b.zeit, bewegung: b.bewegung });

const ZEICHNER: { readonly [K in Rennklasse]: Zeichner<SatzJeKlasse[K]> } = {
  flug: {
    hintergrund: (ctx, b, satz, kameraX) => {
      const bilder = ebenenBilder(satz, kulissenBild);
      if (!bilder) {
        landschaft(ctx, kameraX * S, b.zeit);
        thermiken(ctx, b, kameraX);
        boden(ctx, kameraX * S);
        return;
      }
      kachelEbenen(ctx, satz, bilder, kameraX * S, b.zeit, BREITE, (e) => !e.vorne);
      zeichneStreckenStuecke(ctx, satz, linien(b, kameraX), BREITE, kulissenBild);
      thermiken(ctx, b, kameraX);
      kachelEbenen(ctx, satz, bilder, kameraX * S, b.zeit, BREITE, (e) => e.vorne === true);
    },
    strecke: (ctx, b, _satz, kameraX) => tore(ctx, b, kameraX),
  },
  boden: {
    hintergrund: (ctx, b, satz, kameraX) => {
      bodenLandschaft(ctx, fels(b), satz, kameraX * S, linien(b, kameraX));
    },
    strecke: (ctx, b, satz, kameraX) => {
      const k = RENN_KULISSE.boden;
      gelaende(ctx, fels(b), b.strecke, b.zustand, kameraX, satz.gelaende, { ...k.hindernis, sonnenstein: k.thermik });
    },
  },
};

/** Der Zeichner zur Klasse des Satzes, mit dem Satz in passender Art (korrelierte Vereinigung über `K`). */
function zeichner<K extends Rennklasse>(satz: SatzJeKlasse[K] & { readonly klasse: K }): { teil: Zeichner<SatzJeKlasse[K]>; satz: SatzJeKlasse[K] } {
  return { teil: ZEICHNER[satz.klasse], satz };
}

function tore(ctx: CanvasRenderingContext2D, b: RennBild, kameraX: number): void {
  const z = b.zustand;
  b.strecke.tore.forEach((tor, i) => {
    const x = (tor.x - kameraX) * S;
    if (x < -40 || x > BREITE + 40) return;
    const oben = (tor.mitte - tor.luecke / 2) * S;
    const unten = (tor.mitte + tor.luecke / 2) * S;
    const naechstes = i === z.naechstesTor;
    const ergebnis = z.tore[i];

    // Torlinie
    ctx.strokeStyle = naechstes ? 'rgba(201, 154, 58, 0.95)' : 'rgba(122, 87, 20, 0.45)';
    ctx.lineWidth = naechstes ? 4 : 2;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(x, oben);
    ctx.lineTo(x, unten);
    ctx.stroke();
    ctx.setLineDash([]);
    if (naechstes) {
      ctx.fillStyle = 'rgba(255, 236, 170, 0.22)';
      ctx.fillRect(x - 16, oben, 32, unten - oben);
    }

    // Wimpelstangen
    const torZustand: TorZustand = ergebnis ?? 'offen';
    wimpel(ctx, b, x, oben, -1, naechstes, i, torZustand);
    wimpel(ctx, b, x, unten, 1, naechstes, i, torZustand);

    // Nummer bzw. Ergebnis als Zeichen
    const beschriftungY = oben - 86;
    ctx.font = '700 15px "Atkinson Hyperlegible Next Variable", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    if (ergebnis === 'durch') {
      ctx.fillStyle = '#2f4419';
      ctx.fillText(`✓ ${i + 1}`, x, beschriftungY);
    } else if (ergebnis === 'verpasst') {
      ctx.fillStyle = '#a1261b';
      ctx.fillText(`✗ ${i + 1}`, x, beschriftungY);
    } else {
      ctx.fillStyle = naechstes ? '#7d2c10' : '#5b4936';
      ctx.fillText(`${RENN_KULISSE.flug.hindernis.tor} ${i + 1}`, x, beschriftungY);
    }
  });
}

function ziel(ctx: CanvasRenderingContext2D, b: RennBild, kameraX: number): void {
  const x = (b.strecke.laenge - kameraX) * S;
  if (x < -30 || x > BREITE + 30) return;
  const feld = 14;
  for (let y = 0; y < RENNLAUF.boden * S + 22; y += feld) {
    for (let k = 0; k < 2; k++) {
      ctx.fillStyle = (Math.floor(y / feld) + k) % 2 === 0 ? '#2a1f16' : '#fbf6ea';
      ctx.fillRect(x + k * feld - feld, y, feld, feld);
    }
  }
  ctx.fillStyle = '#2a1f16';
  ctx.font = '700 18px "Fraunces Variable", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Ziel', x + 20, 16);
}

function drache(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  neigung: number,
  skala: number,
  flattern: number,
  flug: FlugAnimation | undefined,
  bewegung: boolean,
  zeit: number,
): void {
  const b = sprite.breite * DRACHE_ANZEIGE;
  const h = sprite.hoehe * DRACHE_ANZEIGE;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(neigung);
  ctx.scale(skala, skala);
  const f = sprite.figur;
  if (f) {
    // Papierfigur am Anker: Bild für Bild nach der Flugphase, bei reduzierter Bewegung das Standbild (Gleiten)
    ctx.translate(-b * f.anker[0], -h * f.anker[1]);
    if (bewegung && flug) {
      ctx.scale(b / sprite.breite, h / sprite.hoehe);
      f.zeichne(ctx, flug, zeit);
    } else {
      ctx.drawImage(sprite.bild, 0, 0, b, h);
    }
  } else {
    ctx.scale(1, 1 + flattern * 0.03);
    ctx.drawImage(sprite.bild, -b * 0.55, -h * 0.55, b, h);
  }
  ctx.restore();
}

function windschattenSpur(ctx: CanvasRenderingContext2D, b: RennBild, kameraX: number): void {
  const z = b.zustand;
  const rx = (z.rivaleX - kameraX) * S;
  const ry = rennlauf.linienHoehe(b.strecke, z.rivaleX) * S;
  const drin = z.windschatten;
  const von = rx - RENNLAUF.windschattenAbstand[1] * b.reise * S;
  const bis = rx - RENNLAUF.windschattenAbstand[0] * b.reise * S;
  if (bis < -10 || von > BREITE + 10) return;
  const farben = LUFTLINIEN[b.ebenen.luftstrich];
  ctx.strokeStyle = drin ? farben.drin : farben.spur;
  ctx.lineWidth = drin ? 3 : 2;
  const versatz = b.bewegung ? (b.zeit * 160) % 40 : 0;
  for (const dy of [-34, -12, 12, 34]) {
    ctx.setLineDash([22, 18]);
    ctx.lineDashOffset = versatz;
    ctx.beginPath();
    for (let x = von; x <= bis; x += 10) {
      const welle = Math.sin((x + dy * 3) * 0.05) * 3;
      if (x === von) ctx.moveTo(x, ry + dy + welle);
      else ctx.lineTo(x, ry + dy + welle);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
}

function geschwindigkeitsLinien(ctx: CanvasRenderingContext2D, x: number, y: number, zeit: number, farbe: string): void {
  ctx.strokeStyle = farbe;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const versatz = ((zeit * 900 + i * 53) % 90) - 45;
    const yy = y - 30 + i * 15;
    ctx.beginPath();
    ctx.moveTo(x - 90 - versatz, yy);
    ctx.lineTo(x - 140 - versatz, yy);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

function erschoepfung(ctx: CanvasRenderingContext2D, x: number, y: number, zeit: number): void {
  ctx.fillStyle = 'rgba(120, 110, 100, 0.45)';
  for (let i = 0; i < 4; i++) {
    const u = (zeit * 1.2 + i * 0.25) % 1;
    ctx.beginPath();
    ctx.arc(x - 60 - u * 60, y - 20 - u * 30, 6 + u * 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Größe eines Feldgegners je Tiefenbahn: Bahn 0 fliegt in der Höhe des eigenen Drachen (Größe 1), dahinter kleiner,
 * davor größer.
 */
export const feldgegnerSkala = (tiefe: number): number => 1 + tiefe * 0.12;

function zeichneFeldgegner(ctx: CanvasRenderingContext2D, g: FeldgegnerBild, kameraX: number, b: RennBild): void {
  const gx = (g.zustand.x - kameraX) * S;
  const gy = g.zustand.y * S + g.tiefe * 14;
  if (gx < -160 || gx > BREITE + 160) return;
  const skala = feldgegnerSkala(g.tiefe);
  const deckung = g.tiefe < 0 ? 0.88 + g.tiefe * 0.1 : 0.96;
  const neigung = Math.atan2(g.zustand.vy, Math.max(1, g.zustand.tempo)) * 0.8;
  ctx.save();
  ctx.globalAlpha = deckung;
  if (g.sprite) {
    drache(ctx, g.sprite, gx, gy, neigung, skala, b.bewegung ? Math.sin(b.zeit * (g.zustand.sprintet ? 15 : 10) + g.tiefe * 5) : 0, g.flug, b.bewegung, b.zeit);
  } else {
    ctx.fillStyle = '#6c5a48';
    ctx.beginPath();
    ctx.ellipse(gx, gy, 34 * skala, 14 * skala, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Kompaktes Namensfähnchen über dem Gegner
  ctx.font = '600 11px "Atkinson Hyperlegible Next Variable", sans-serif';
  const breite = ctx.measureText(g.name).width + 10;
  const fx = gx - breite / 2;
  const fy = gy - 54 * skala;
  ctx.fillStyle = 'rgba(251, 246, 234, 0.82)';
  ctx.strokeStyle = 'rgba(74, 50, 28, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(fx, fy - 14, breite, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4a321c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(g.name, gx, fy - 6);
  ctx.restore();
}

export function zeichneRennen(ctx: CanvasRenderingContext2D, massstab: number, b: RennBild): void {
  ctx.setTransform(massstab, 0, 0, massstab, 0, 0);
  const z = b.zustand;
  const kameraX = z.x - DRACHE_X / S;
  const gemalt = b.kulisseBild ? kulissenBild(b.kulisseBild) : null;
  if (gemalt) ctx.drawImage(gemalt, 0, 0, BREITE, HOEHE);
  const { teil, satz } = zeichner(b.ebenen);
  if (!gemalt) teil.hintergrund(ctx, b, satz, kameraX);
  ziel(ctx, b, kameraX);
  teil.strecke(ctx, b, satz, kameraX);
  const mitSchrittmacher = SCHRITTMACHER[b.strecke.schrittmacher].windschatten;
  if (mitSchrittmacher) windschattenSpur(ctx, b, kameraX);

  // Schrittmacher (Zeitrennen)
  if (mitSchrittmacher && b.rivale) {
    const rx = (z.rivaleX - kameraX) * S;
    const ry = rennlauf.linienHoehe(b.strecke, z.rivaleX) * S;
    if (rx > -150 && rx < BREITE + 150) {
      drache(ctx, b.rivale, rx, ry, 0, 0.9, b.bewegung ? Math.sin(b.zeit * 9) : 0, b.flug?.rivale, b.bewegung, b.zeit);
      ctx.fillStyle = '#4a321c';
      ctx.font = '600 13px "Atkinson Hyperlegible Next Variable", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Schrittmacher', rx, ry - 52);
    }
  }

  // Feldrennen (C8): hintere Bahnen vor dem eigenen Drachen zeichnen
  const feldgegner = b.feldgegner ?? [];
  for (const g of feldgegner) {
    if (g.tiefe < 0) zeichneFeldgegner(ctx, g, kameraX, b);
  }

  // Eigener Drache
  const px = DRACHE_X;
  const py = z.y * S;
  if (z.sprintet) geschwindigkeitsLinien(ctx, px, py, b.zeit, LUFTLINIEN[b.ebenen.luftstrich].sprint);
  if (z.erschoepft) erschoepfung(ctx, px, py, b.zeit);
  if (b.sprite) {
    const neigung = Math.atan2(z.vy, z.tempo) * 0.8;
    drache(ctx, b.sprite, px, py, neigung, 1, b.bewegung ? Math.sin(b.zeit * (z.sprintet ? 16 : 10)) : 0, b.flug?.eigen, b.bewegung, b.zeit);
  } else {
    ctx.fillStyle = '#a8401c';
    ctx.beginPath();
    ctx.ellipse(px, py, 40, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Feldrennen (C8): vordere Bahnen nach dem eigenen Drachen zeichnen
  for (const g of feldgegner) {
    if (g.tiefe >= 0) zeichneFeldgegner(ctx, g, kameraX, b);
  }
  // Start-/Zielstücke vor dem Drachen (vorderer Torpfeiler, Q9), nur über den gemalten Ebenen
  if (!gemalt && ebenenBilder(b.ebenen, kulissenBild)) zeichneStreckenStuecke(ctx, b.ebenen, linien(b, kameraX), BREITE, kulissenBild, true);

  // Countdown bzw. Banner
  const text = b.zeit < 0 ? String(Math.ceil(-b.zeit)) : b.zeit < 0.8 ? 'Los!' : b.banner;
  if (text) {
    const a = b.zeit >= 0 && b.zeit < 0.8 ? 1 - glatt(b.zeit / 0.8) : 1;
    ctx.globalAlpha = a;
    ctx.font = '700 80px "Fraunces Variable", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(74, 50, 28, 0.85)';
    ctx.fillStyle = '#fbf6ea';
    ctx.strokeText(text, BREITE / 2, HOEHE / 2 - 30);
    ctx.fillText(text, BREITE / 2, HOEHE / 2 - 30);
    ctx.globalAlpha = 1;
  }
}

export { S as WELT_MASSSTAB };
