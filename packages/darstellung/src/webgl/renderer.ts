/**
 * WebGL2-Renderer für bemalte Teile: führt einen Zeichenplan aus und liefert ein Canvas.
 *
 * Deterministisch: gleiches `Aussehen` → gleicher Plan → gleiches Bild (kein Zufall,
 * keine Zeitabhängigkeit; das Turing-Muster hängt nur an Typ und Seed).
 *
 * Ein Renderer besitzt genau einen WebGL2-Kontext und kann beliebig viele Bilder nacheinander erzeugen:
 * - `zeichne` / `zeichneEi`: in ein Canvas fester Größe einpassen (wie bisher),
 * - `bild` / `eiBild`: Bitmap für Räume mit engem Zuschnitt, Maßstab und Bodenpunkt (siehe bild.ts),
 * - `animation`: Bildfolge einer bewegten Pose als Sprite-Blatt mit gemeinsamer Kamera (nichts springt).
 */
import type { Aussehen, EiAussehen, Pose } from '@drachen/kern';
import { eiMuster } from '../ei/muster.ts';
import { eiPlan } from '../ei/plan.ts';
import { musterBytes, turing } from '../muster/turing.ts';
import { KOPF_NAMEN, KOPF_ZU, TEILE, TEIL_NAMEN, type KopfName, type TeilName, istKopf } from '../teile/manifest.ts';
import type { Rampe } from '../farbe.ts';
import type { BoxtuerVariante } from '../geometrie/haltung.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import { type BildOptionen, type BildRahmen, type RaumBild, bildDaten, bildInhalt, bildRahmen, vereinige, zuschneiden } from './bild.ts';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shader.ts';
import type { Einfaerbung, Material } from './material.ts';
import { type Befehl, type Zeichenplan, zeichenplan } from './plan.ts';

export interface RenderOptionen {
  /** Breite in Pixeln (Standard: Breite des Ziels bzw. 1200). */
  breite?: number;
  /** Höhe in Pixeln (Standard: Höhe des Ziels bzw. 780). */
  hoehe?: number;
  /** 2D-Zielcanvas; ohne Angabe wird ein neues Canvas angelegt. */
  ziel?: HTMLCanvasElement;
  /** Rand in Pixeln beim Einpassen (Standard 24). */
  rand?: number;
  /** Pixel pro Welt-Einheit. Ohne Angabe wird der Drache eingepasst. */
  massstab?: number;
  /** Bodenschatten zeichnen (Standard: true). */
  bodenschatten?: boolean;
  /** Hintergrundfarbe (CSS) im Ziel; Standard transparent. */
  hintergrund?: string | null;
  /** Weltpunkt in der Bildmitte; Standard: Mitte der Grenzen. */
  mitte?: Punkt;
  /** Haltung des Drachen (Standard 'stehend'). */
  pose?: Pose;
  /** Animationsphase 0 … 1 für 'fliegend' und 'laufend'. */
  phase?: number;
  /** Gleitflug ('fliegend'). */
  gleiten?: boolean;
  /** Nur 'boxtuer': Variante (wach, dösen, fressen). */
  variante?: BoxtuerVariante;
  /** Nur 'boxtuer': Höhe der Türkante über dem Boden (Welt-Einheiten). */
  tuerHoehe?: number;
  /** Einfärbung (Standard 'papier', der Stil des Spiels). */
  einfaerbung?: Einfaerbung;
}

export interface AnimationsOptionen extends Omit<BildOptionen, 'phase' | 'ausschnitt' | 'fest'> {
  /** Einzelbilder je Zyklus (Standard 8). */
  bilder?: number;
  /** Zusätzliches Gleitbild am Ende (Standard: bei 'fliegend' mit Flügeln). */
  gleitbild?: boolean;
}

/**
 * Bildfolge einer bewegten Pose als Sprite-Blatt: alle Bilder nebeneinander, gleich groß und mit derselben
 * Kamera gerendert – Anker, Bodenpunkt und Maßstab gelten für jedes Bild.
 */
export interface Animation extends Omit<RaumBild, 'canvas'> {
  /** Sprite-Blatt (Gerätepixel): `anzahl` Bilder nebeneinander. */
  blatt: HTMLCanvasElement;
  pose: Pose;
  /** Bilder im Zyklus (Phase i / bilder). */
  bilder: number;
  /** Alle Bilder im Blatt (Zyklus plus ggf. Gleitbild). */
  anzahl: number;
  /** Index des Gleitbilds oder null. */
  gleitbild: number | null;
  /** Phase je Bild (Gleitbild: null). */
  phasen: (number | null)[];
  /** Größe eines Bildes in Gerätepixeln. */
  bildPixel: { breite: number; hoehe: number };
}

/** Gerätepixel-Rechteck von Bild `i` im Sprite-Blatt (für `drawImage`). */
export function animationsBild(anim: Pick<Animation, 'bildPixel' | 'anzahl'>, i: number): readonly [x: number, y: number, w: number, h: number] {
  const k = Math.max(0, Math.min(anim.anzahl - 1, Math.floor(i)));
  return [k * anim.bildPixel.breite, 0, anim.bildPixel.breite, anim.bildPixel.hoehe];
}

/** Kanvas als PNG-Blob (z. B. für `URL.createObjectURL`). */
export function bildAlsBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((ok, fehler) => {
    canvas.toBlob((blob) => (blob ? ok(blob) : fehler(new Error('Bild konnte nicht erzeugt werden'))), 'image/png');
  });
}

/** Eigene URLs für die Teile (z. B. außerhalb von Vite). */
export type TeileQuellen = Partial<Record<TeilName, string>>;

interface Textur {
  tex: WebGLTexture;
  breite: number;
  hoehe: number;
}

const ATTRIBUTE = ['aPos', 'aUV', 'aQ', 'aS', 'aMu', 'aAl'] as const;
const UNIFORMS = [
  'uSkala', 'uVersatz', 'uTex', 'uMuster', 'uMitTextur', 'uModus', 'uHaut', 'uBauch', 'uMusterF', 'uAugeF',
  'uBauchAb', 'uMusterAn', 'uMusterSkala', 'uMusterKante', 'uHell', 'uDeckung', 'uKontrast',
  'uFadeS', 'uFadeE', 'uFadeQ', 'uFadeKreis', 'uFadeEbene', 'uKante', 'uRundung', 'uSchillern',
  'uAuge', 'uAugeZu', 'uFeld', 'uSchuppenV', 'uSchuppenP', 'uZylinder', 'uZahnBand', 'uPapier', 'uMusterPapier',
] as const;
type UniformName = (typeof UNIFORMS)[number];

function bildLaden(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, fehler) => {
    const b = new Image();
    b.crossOrigin = 'anonymous';
    b.decoding = 'async';
    b.onload = () => ok(b);
    b.onerror = () => fehler(new Error(`Teil konnte nicht geladen werden: ${url}`));
    b.src = url;
  });
}

const rampeArray = (r: Rampe): Float32Array => new Float32Array([...r[0], ...r[1], ...r[2]]);

/** Voreingestellte Stärke der Musterlasur auf Papier (Auflage B: Muster prominenter). */
export const MUSTER_PAPIER = 0.6;

export class DrachenRenderer {
  readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly programm: WebGLProgram;
  private readonly attr: Record<(typeof ATTRIBUTE)[number], number>;
  private readonly uni: Record<UniformName, WebGLUniformLocation | null>;
  private readonly teile: Map<TeilName, Textur>;
  private readonly weiss: WebGLTexture;
  private readonly musterTexturen = new Map<string, WebGLTexture>();
  private readonly vao: WebGLVertexArrayObject;

  /**
   * Papier-Einfärbung: Stärke der zweiten Lasur auf den Turing-Mustern (0 = Musterfarbe nur als Lasur wie die Haut,
   * 1 = kräftig). Grundlasur und blasse Farbschläge bleiben davon unberührt.
   */
  musterPapier = MUSTER_PAPIER;

  /** Köpfe mit geschlossenem Auge (nur für Köpfe aus dem Paket; mit eigenen Quellen bleibt das Lid des Shaders). */
  private readonly kopfZu = new Map<KopfName, Textur>();

  private constructor(
    canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, teile: Map<TeilName, HTMLImageElement>, kopfZu: Map<KopfName, HTMLImageElement> = new Map(),
  ) {
    this.canvas = canvas;
    this.gl = gl;
    const shader = (typ: number, quelle: string): WebGLShader => {
      const s = gl.createShader(typ);
      if (!s) throw new Error('Shader konnte nicht angelegt werden');
      gl.shaderSource(s, quelle);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`Shader-Fehler: ${gl.getShaderInfoLog(s) ?? ''}`);
      return s;
    };
    const p = gl.createProgram();
    if (!p) throw new Error('Programm konnte nicht angelegt werden');
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VERTEX_SHADER));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Link-Fehler: ${gl.getProgramInfoLog(p) ?? ''}`);
    this.programm = p;
    gl.useProgram(p);
    this.attr = Object.fromEntries(ATTRIBUTE.map((n) => [n, gl.getAttribLocation(p, n)])) as DrachenRenderer['attr'];
    this.uni = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(p, n)])) as DrachenRenderer['uni'];
    const vao = gl.createVertexArray();
    if (!vao) throw new Error('VAO konnte nicht angelegt werden');
    this.vao = vao;

    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    this.teile = new Map();
    for (const [name, bild] of teile) {
      const wdh = TEILE[name].wiederholung;
      const tex = this.textur(wdh === 'keine' ? gl.CLAMP_TO_EDGE : gl.REPEAT, wdh === 'uv' ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));
      this.teile.set(name, { tex, breite: bild.width, hoehe: bild.height });
    }
    for (const [name, bild] of kopfZu) {
      const tex = this.textur(gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));
      this.kopfZu.set(name, { tex, breite: bild.width, hoehe: bild.height });
    }
    this.weiss = this.textur(gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  }

  /** Legt Kontext und Shader an und lädt alle Teile. */
  static async erzeugen(quellen: TeileQuellen = {}): Promise<DrachenRenderer> {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true, alpha: true });
    if (!gl) throw new Error('WebGL2 ist nicht verfügbar');
    const bilder = await Promise.all(TEIL_NAMEN.map(async (n) => [n, await bildLaden(quellen[n] ?? TEILE[n].url)] as const));
    // geschlossene Augen nur zu den Köpfen des Pakets (deckungsgleich mit ihnen)
    const zu = await Promise.all(KOPF_NAMEN.filter((n) => !quellen[n]).map(async (n) => [n, await bildLaden(KOPF_ZU[n])] as const));
    return new DrachenRenderer(canvas, gl, new Map(bilder), new Map(zu));
  }

  private textur(wrapS: number, wrapT: number): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture();
    if (!tex) throw new Error('Textur konnte nicht angelegt werden');
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT);
    return tex;
  }

  private musterTextur(plan: Zeichenplan): WebGLTexture {
    const m = plan.muster;
    const schluessel = m.art === 'ei' ? `ei:${m.typ}:${m.seed}:${m.form.toFixed(3)}` : `${m.typ}:${m.seed}`;
    const vorhanden = this.musterTexturen.get(schluessel);
    if (vorhanden) return vorhanden;
    const gl = this.gl;
    let feld: { breite: number; hoehe: number; bytes: Uint8Array };
    let tex: WebGLTexture;
    if (m.art === 'ei') {
      const f = eiMuster(m.typ, m.seed, m.form, { breitesteStelle: TEILE.ei.meta.breitesteStelle });
      feld = { breite: f.breite, hoehe: f.hoehe, bytes: f.daten };
      tex = this.textur(gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
    } else {
      const f = turing(m.typ, m.seed);
      feld = { breite: f.breite, hoehe: f.hoehe, bytes: musterBytes(f) };
      tex = this.textur(gl.REPEAT, gl.REPEAT);
    }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, feld.breite, feld.hoehe, 0, gl.RED, gl.UNSIGNED_BYTE, feld.bytes);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.musterTexturen.set(schluessel, tex);
    if (this.musterTexturen.size > 32) {
      const [alt, t] = this.musterTexturen.entries().next().value!;
      gl.deleteTexture(t);
      this.musterTexturen.delete(alt);
    }
    return tex;
  }

  /** Zeichnet einen Drachen (synchron; die Teile sind bereits geladen). */
  zeichne(aussehen: Aussehen, optionen: RenderOptionen = {}): HTMLCanvasElement {
    return this.zeichnePlan(zeichenplan(aussehen, { pose: optionen.pose, phase: optionen.phase, gleiten: optionen.gleiten, variante: optionen.variante, tuerHoehe: optionen.tuerHoehe }), optionen);
  }

  /** Zeichnet ein Ei, eingepasst wie `zeichne`. */
  zeichneEi(ei: EiAussehen, optionen: RenderOptionen = {}): HTMLCanvasElement {
    return this.zeichnePlan(eiPlan(ei), optionen);
  }

  /**
   * Führt einen Plan im GL-Kanvas aus: Bildgröße in Gerätepixeln, Kamera aus dem Weltausschnitt.
   */
  private rendern(
    plan: Zeichenplan, welt: { minX: number; minY: number; maxX: number; maxY: number }, pxB: number, pxH: number, bodenschatten: boolean,
    einfaerbung: Einfaerbung = 'papier',
  ): void {
    const gl = this.gl;
    const breite = Math.max(1, Math.round(pxB)), hoehe = Math.max(1, Math.round(pxH));
    if (this.canvas.width !== breite || this.canvas.height !== hoehe) {
      this.canvas.width = breite;
      this.canvas.height = hoehe;
    }
    gl.viewport(0, 0, breite, hoehe);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.programm);
    gl.bindVertexArray(this.vao);

    // Kamera: Welt → Pixel (Weltausschnitt füllt das Bild)
    const sx = breite / Math.max(1e-9, welt.maxX - welt.minX), sy = hoehe / Math.max(1e-9, welt.maxY - welt.minY);
    const cx = (welt.minX + welt.maxX) / 2, cy = (welt.minY + welt.maxY) / 2;
    gl.uniform2f(this.uni.uSkala, (2 * sx) / breite, (2 * sy) / hoehe);
    gl.uniform2f(this.uni.uVersatz, (-cx * 2 * sx) / breite, (-cy * 2 * sy) / hoehe);
    gl.uniform1f(this.uni.uPapier, einfaerbung === 'papier' ? 1 : 0);
    gl.uniform1f(this.uni.uMusterPapier, this.musterPapier);

    const musterTex = this.musterTextur(plan);
    const zelle = plan.muster.art === 'turing' ? Math.max(1e-6, plan.muster.zelle) : 1;
    for (const b of plan.befehle) {
      if (b.schatten && !bodenschatten) continue;
      this.befehl(b, musterTex, zelle);
    }
    gl.bindVertexArray(null);
  }

  /** Engster Bereich deckender Pixel im GL-Kanvas (Gerätepixel, y nach unten) oder null. */
  private deckenderBereich(): [x0: number, y0: number, x1: number, y1: number] | null {
    const gl = this.gl;
    const b = this.canvas.width, h = this.canvas.height;
    const px = new Uint8Array(b * h * 4);
    gl.readPixels(0, 0, b, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let x0 = b, x1 = -1, y0 = h, y1 = -1;
    for (let y = 0; y < h; y++) {
      const zeile = y * b * 4;
      let erste = -1, letzte = -1;
      for (let x = 0; x < b; x++) {
        if (px[zeile + x * 4 + 3]! > 2) {
          if (erste < 0) erste = x;
          letzte = x;
        }
      }
      if (erste < 0) continue;
      // readPixels liefert von unten nach oben
      const yo = h - 1 - y;
      if (erste < x0) x0 = erste;
      if (letzte > x1) x1 = letzte;
      if (yo < y0) y0 = yo;
      if (yo > y1) y1 = yo;
    }
    return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
  }

  zeichnePlan(plan: Zeichenplan, optionen: RenderOptionen = {}): HTMLCanvasElement {
    const ziel = optionen.ziel ?? document.createElement('canvas');
    const breite = Math.max(1, Math.round(optionen.breite ?? (optionen.ziel ? ziel.width : 1200)));
    const hoehe = Math.max(1, Math.round(optionen.hoehe ?? (optionen.ziel ? ziel.height : 780)));
    // Kamera: Welt → Pixel
    const bb = plan.bbox;
    const rand = optionen.rand ?? 24;
    const bw = Math.max(1, bb.maxX - bb.minX), bh = Math.max(1, bb.maxY - bb.minY);
    const s = optionen.massstab ?? Math.max(1e-6, Math.min((breite - 2 * rand) / bw, (hoehe - 2 * rand) / bh));
    const [cx, cy] = optionen.mitte ?? [(bb.minX + bb.maxX) / 2, (bb.minY + bb.maxY) / 2];
    const welt = { minX: cx - breite / (2 * s), maxX: cx + breite / (2 * s), minY: cy - hoehe / (2 * s), maxY: cy + hoehe / (2 * s) };
    this.rendern(plan, welt, breite, hoehe, optionen.bodenschatten ?? true, optionen.einfaerbung);

    const ctx = ziel.getContext('2d');
    if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
    if (ziel.width !== breite || ziel.height !== hoehe) {
      ziel.width = breite;
      ziel.height = hoehe;
    }
    ctx.clearRect(0, 0, breite, hoehe);
    if (optionen.hintergrund) {
      ctx.fillStyle = optionen.hintergrund;
      ctx.fillRect(0, 0, breite, hoehe);
    }
    ctx.drawImage(this.canvas, 0, 0);
    return ziel;
  }

  /**
   * Bitmap eines Plans für Räume: transparent, eng zugeschnitten (bzw. fest auf `passend`), mit Maßstab,
   * Bodenpunkt, Anker und Auge in CSS-Pixeln.
   */
  planBild(plan: Zeichenplan, optionen: BildOptionen = {}): RaumBild {
    let rahmen = bildRahmen(bildInhalt(plan, optionen), optionen);
    const d = rahmen.dichte;
    this.rendern(plan, rahmen.welt, rahmen.breite * d, rahmen.hoehe * d, optionen.bodenschatten ?? false, optionen.einfaerbung);
    let quelle: [number, number, number, number] = [0, 0, this.canvas.width, this.canvas.height];
    if (!optionen.fest) {
      const bereich = this.deckenderBereich();
      if (bereich) {
        const rand = Math.round(Math.max(0, optionen.rand ?? 2) * d);
        const x0 = Math.max(0, bereich[0] - rand), y0 = Math.max(0, bereich[1] - rand);
        const x1 = Math.min(this.canvas.width, bereich[2] + rand), y1 = Math.min(this.canvas.height, bereich[3] + rand);
        quelle = [x0, y0, x1 - x0, y1 - y0];
        rahmen = zuschneiden(rahmen, x0 / d, y0 / d, x1 / d, y1 / d);
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = quelle[2];
    canvas.height = quelle[3];
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
    ctx.drawImage(this.canvas, quelle[0], quelle[1], quelle[2], quelle[3], 0, 0, quelle[2], quelle[3]);
    return { canvas, ...bildDaten(plan, rahmen) };
  }

  /** Drache als Bitmap für Räume (Pose, Ausschnitt, Maßstab bzw. Zielgröße), siehe `BildOptionen`. */
  bild(aussehen: Aussehen, optionen: BildOptionen = {}): RaumBild {
    return this.planBild(zeichenplan(aussehen, { pose: optionen.pose, phase: optionen.phase, gleiten: optionen.gleiten, variante: optionen.variante, tuerHoehe: optionen.tuerHoehe }), optionen);
  }

  /** Ei als Bitmap für Räume; Bodenpunkt = Fußpunkt des Eis. */
  eiBild(ei: EiAussehen, optionen: BildOptionen = {}): RaumBild {
    return this.planBild(eiPlan(ei), optionen);
  }

  /**
   * Bildfolge einer bewegten Pose ('fliegend', 'laufend') als Sprite-Blatt. Alle Bilder teilen Kamera und
   * Zuschnitt, deshalb bleiben Anker und Bodenpunkt fest – nichts springt beim Abspielen.
   */
  animation(aussehen: Aussehen, optionen: AnimationsOptionen = {}): Animation {
    const pose = optionen.pose ?? 'fliegend';
    const n = Math.max(1, Math.min(64, Math.round(optionen.bilder ?? 8)));
    const phasen: (number | null)[] = [];
    const plaene: Zeichenplan[] = [];
    for (let i = 0; i < n; i++) {
      phasen.push(i / n);
      plaene.push(zeichenplan(aussehen, { pose, phase: i / n }));
    }
    const mitGleitbild = optionen.gleitbild ?? (pose === 'fliegend' && aussehen.fluegel > 0.05);
    if (mitGleitbild) {
      phasen.push(null);
      plaene.push(zeichenplan(aussehen, { pose, gleiten: true }));
    }
    const inhalt = plaene.map((p) => bildInhalt(p, optionen)).reduce((x, y) => vereinige(x, y));
    let rahmen: BildRahmen = bildRahmen(inhalt, optionen);
    const d = rahmen.dichte;
    const pxB = Math.max(1, Math.round(rahmen.breite * d)), pxH = Math.max(1, Math.round(rahmen.hoehe * d));
    // erst alle Bilder voll rendern, dann gemeinsam zuschneiden
    const roh = document.createElement('canvas');
    roh.width = pxB * plaene.length;
    roh.height = pxH;
    const rohCtx = roh.getContext('2d');
    if (!rohCtx) throw new Error('2D-Kontext nicht verfügbar');
    let bereich: [number, number, number, number] | null = null;
    for (let i = 0; i < plaene.length; i++) {
      this.rendern(plaene[i]!, rahmen.welt, pxB, pxH, optionen.bodenschatten ?? false, optionen.einfaerbung);
      const b = this.deckenderBereich();
      if (b) bereich = bereich ? [Math.min(bereich[0], b[0]), Math.min(bereich[1], b[1]), Math.max(bereich[2], b[2]), Math.max(bereich[3], b[3])] : b;
      rohCtx.drawImage(this.canvas, i * pxB, 0);
    }
    let quelle: [number, number, number, number] = [0, 0, pxB, pxH];
    if (bereich) {
      const [bx0, by0, bx1, by1] = bereich;
      const rand = Math.round(Math.max(0, optionen.rand ?? 2) * d);
      const x0 = Math.max(0, bx0 - rand), y0 = Math.max(0, by0 - rand);
      const x1 = Math.min(pxB, bx1 + rand), y1 = Math.min(pxH, by1 + rand);
      quelle = [x0, y0, x1 - x0, y1 - y0];
      rahmen = zuschneiden(rahmen, x0 / d, y0 / d, x1 / d, y1 / d);
    }
    const blatt = document.createElement('canvas');
    blatt.width = quelle[2] * plaene.length;
    blatt.height = quelle[3];
    const ctx = blatt.getContext('2d');
    if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
    plaene.forEach((_, i) => ctx.drawImage(roh, i * pxB + quelle[0], quelle[1], quelle[2], quelle[3], i * quelle[2], 0, quelle[2], quelle[3]));
    return {
      ...bildDaten(plaene[0]!, rahmen),
      blatt,
      pose,
      bilder: n,
      anzahl: plaene.length,
      gleitbild: mitGleitbild ? n : null,
      phasen,
      bildPixel: { breite: quelle[2], hoehe: quelle[3] },
    };
  }

  private befehl(b: Befehl, musterTex: WebGLTexture, zelle: number): void {
    const gl = this.gl, u = this.uni, m: Material = b.material, n = b.netz;
    const puffer: WebGLBuffer[] = [];
    const attribut = (name: (typeof ATTRIBUTE)[number], daten: number[], groesse: number): void => {
      const ort = this.attr[name];
      if (ort < 0) return;
      const buf = gl.createBuffer();
      if (!buf) return;
      puffer.push(buf);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(daten), gl.STREAM_DRAW);
      gl.enableVertexAttribArray(ort);
      gl.vertexAttribPointer(ort, groesse, gl.FLOAT, false, 0, 0);
    };
    attribut('aPos', n.pos, 2);
    attribut('aUV', n.uv, 2);
    attribut('aQ', n.q, 1);
    attribut('aS', n.s, 1);
    attribut('aMu', n.mu, 2);
    attribut('aAl', n.al, 1);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(n.idx), gl.STREAM_DRAW);

    // Schlaf: eigener Kopf mit geschlossenem Auge statt des Lids als Auflage
    const zu = m.auge?.zu && istKopf(m.textur) ? this.kopfZu.get(m.textur) : undefined;
    const teil = zu ?? (m.textur ? this.teile.get(m.textur) : undefined);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, teil?.tex ?? this.weiss);
    gl.uniform1i(u.uTex, 0);
    gl.uniform1i(u.uMitTextur, teil ? 1 : 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, musterTex);
    gl.uniform1i(u.uMuster, 1);

    gl.uniform1i(u.uModus, { normal: 0, schuppen: 1, feld: 2, glied: 3 }[m.modus ?? 'normal']);
    gl.uniform3fv(u.uHaut, rampeArray(m.haut));
    gl.uniform3fv(u.uBauch, rampeArray(m.bauch ?? m.haut));
    gl.uniform3fv(u.uMusterF, rampeArray(m.musterRampe ?? m.haut));
    gl.uniform3fv(u.uAugeF, rampeArray(m.auge?.rampe ?? m.haut));
    gl.uniform1f(u.uBauchAb, m.bauch ? (m.bauchAb ?? -1) : -1);
    gl.uniform1f(u.uMusterAn, m.musterRampe ? (m.muster ?? 0) : 0);
    const [sx, sy] = m.musterStreckung ?? [1, 1];
    gl.uniform2f(u.uMusterSkala, sx / (128 * zelle), sy / (96 * zelle));
    gl.uniform2f(u.uMusterKante, ...(m.musterKante ?? [0.24, 0.56]));
    gl.uniform1f(u.uHell, m.hell ?? 1);
    gl.uniform1f(u.uDeckung, m.deckung ?? 1);
    gl.uniform1f(u.uKontrast, m.kontrast ?? 1);
    gl.uniform2fv(u.uFadeS, m.fadeS ?? [0, 0]);
    gl.uniform2fv(u.uFadeQ, m.fadeQ ?? [0, 0]);
    gl.uniform2fv(u.uFadeE, m.fadeEnde ?? [0, 0]);
    gl.uniform4fv(u.uFadeKreis, m.fadeKreis ?? [0, 0, 0, 0]);
    gl.uniform4fv(u.uFadeEbene, m.fadeEbene ?? [0, 0, 0, 0]);
    gl.uniform1f(u.uKante, m.kante ?? 0);
    gl.uniform1f(u.uRundung, m.rundung ?? 0);
    gl.uniform1f(u.uSchillern, m.schillern ?? 0);
    gl.uniform4fv(u.uAuge, m.auge && !zu ? [...m.auge.mitte, ...m.auge.radius] : [0, 0, 0, 0]);
    gl.uniform1f(u.uAugeZu, m.auge?.zu ? 1 : 0);
    gl.uniform1f(u.uFeld, m.feld ?? 0);
    gl.uniform4fv(u.uZahnBand, m.zahnMaske ?? [0, 0, 0, 0]);
    const sch = m.schuppen;
    gl.uniform4fv(u.uSchuppenV, sch ? [sch.vStart, sch.v0, sch.v1, sch.vEnde] : [0, 0, 1, 1]);
    gl.uniform4fv(u.uSchuppenP, sch ? [sch.perioden, sch.versatz, sch.ueberblendung, sch.bauchQ] : [0, 0, 0, 1]);
    gl.uniform1f(u.uZylinder, sch ? sch.zylinder : 0);

    if (m.mischung === 'multiplizieren') gl.blendFunc(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawElements(gl.TRIANGLES, n.idx.length, gl.UNSIGNED_INT, 0);
    if (m.mischung === 'multiplizieren') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    for (const name of ATTRIBUTE) if (this.attr[name] >= 0) gl.disableVertexAttribArray(this.attr[name]);
    for (const buf of puffer) gl.deleteBuffer(buf);
    gl.deleteBuffer(ib);
  }

  /** Gibt GL-Ressourcen frei. */
  freigeben(): void {
    const gl = this.gl;
    for (const t of this.teile.values()) gl.deleteTexture(t.tex);
    for (const t of this.musterTexturen.values()) gl.deleteTexture(t);
    gl.deleteTexture(this.weiss);
    gl.deleteProgram(this.programm);
    gl.deleteVertexArray(this.vao);
    this.musterTexturen.clear();
  }
}

let standard: Promise<DrachenRenderer> | null = null;

/** Gemeinsamer Renderer (lazy), damit nicht jedes Bild einen eigenen WebGL-Kontext braucht. */
export function standardRenderer(): Promise<DrachenRenderer> {
  standard ??= DrachenRenderer.erzeugen().catch((f: unknown) => {
    standard = null;
    throw f;
  });
  return standard;
}

/**
 * Rendert einen Drachen. Zweites Argument: Ziel-Canvas oder Optionen.
 * Liefert das (2D-)Canvas mit dem fertigen Bild.
 */
export async function rendere(aussehen: Aussehen, ziel?: HTMLCanvasElement | RenderOptionen): Promise<HTMLCanvasElement> {
  const optionen: RenderOptionen = ziel instanceof HTMLCanvasElement ? { ziel } : (ziel ?? {});
  const r = await standardRenderer();
  return r.zeichne(aussehen, optionen);
}

/** Rendert ein Ei (eingepasst in ein Canvas), mit dem gemeinsamen Renderer. */
export async function rendereEi(ei: EiAussehen, ziel?: HTMLCanvasElement | RenderOptionen): Promise<HTMLCanvasElement> {
  const optionen: RenderOptionen = ziel instanceof HTMLCanvasElement ? { ziel } : (ziel ?? {});
  return (await standardRenderer()).zeichneEi(ei, optionen);
}

/** Drache als Bitmap für Räume (gemeinsamer Renderer), siehe `DrachenRenderer.bild`. */
export async function rendereBild(aussehen: Aussehen, optionen: BildOptionen = {}): Promise<RaumBild> {
  return (await standardRenderer()).bild(aussehen, optionen);
}

/** Ei als Bitmap für Räume (gemeinsamer Renderer). */
export async function rendereEiBild(ei: EiAussehen, optionen: BildOptionen = {}): Promise<RaumBild> {
  return (await standardRenderer()).eiBild(ei, optionen);
}

/** Bildfolge einer bewegten Pose als Sprite-Blatt (gemeinsamer Renderer), siehe `DrachenRenderer.animation`. */
export async function rendereAnimation(aussehen: Aussehen, optionen: AnimationsOptionen = {}): Promise<Animation> {
  return (await standardRenderer()).animation(aussehen, optionen);
}
