/**
 * WebGL2-Renderer für bemalte Teile: führt einen Zeichenplan aus und liefert ein Canvas.
 *
 * Deterministisch: gleiches `Aussehen` → gleicher Plan → gleiches Bild (kein Zufall,
 * keine Zeitabhängigkeit; das Turing-Muster hängt nur an Typ und Seed).
 */
import type { Aussehen } from '@drachen/kern';
import { musterBytes, turing } from '../muster/turing.ts';
import { TEILE, TEIL_NAMEN, type TeilName } from '../teile/manifest.ts';
import type { Rampe } from '../farbe.ts';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shader.ts';
import type { Material } from './material.ts';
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
  'uBauchAb', 'uMusterAn', 'uMusterSkala', 'uMusterKante', 'uHell', 'uDeckung', 'uKontrast', 'uVerlauf',
  'uFadeS', 'uFadeQ', 'uFadeKreis', 'uFadeEbene', 'uKante', 'uRundung', 'uRandDunkel', 'uSchillern',
  'uAuge', 'uFeld', 'uSchuppenV', 'uSchuppenP', 'uZylinder', 'uZahnBand',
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

  private constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, teile: Map<TeilName, HTMLImageElement>) {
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
    this.weiss = this.textur(gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  }

  /** Legt Kontext und Shader an und lädt alle Teile. */
  static async erzeugen(quellen: TeileQuellen = {}): Promise<DrachenRenderer> {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true, alpha: true });
    if (!gl) throw new Error('WebGL2 ist nicht verfügbar');
    const bilder = await Promise.all(TEIL_NAMEN.map(async (n) => [n, await bildLaden(quellen[n] ?? TEILE[n].url)] as const));
    return new DrachenRenderer(canvas, gl, new Map(bilder));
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
    const schluessel = `${plan.muster.typ}:${plan.muster.seed}`;
    const vorhanden = this.musterTexturen.get(schluessel);
    if (vorhanden) return vorhanden;
    const gl = this.gl;
    const feld = turing(plan.muster.typ, plan.muster.seed);
    const tex = this.textur(gl.REPEAT, gl.REPEAT);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, feld.breite, feld.hoehe, 0, gl.RED, gl.UNSIGNED_BYTE, musterBytes(feld));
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
    return this.zeichnePlan(zeichenplan(aussehen), optionen);
  }

  zeichnePlan(plan: Zeichenplan, optionen: RenderOptionen = {}): HTMLCanvasElement {
    const gl = this.gl;
    const ziel = optionen.ziel ?? document.createElement('canvas');
    const breite = Math.max(1, Math.round(optionen.breite ?? (optionen.ziel ? ziel.width : 1200)));
    const hoehe = Math.max(1, Math.round(optionen.hoehe ?? (optionen.ziel ? ziel.height : 780)));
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

    // Kamera: Welt → Pixel
    const bb = plan.bbox;
    const rand = optionen.rand ?? 24;
    const bw = Math.max(1, bb.maxX - bb.minX), bh = Math.max(1, bb.maxY - bb.minY);
    const s = optionen.massstab ?? Math.max(1e-6, Math.min((breite - 2 * rand) / bw, (hoehe - 2 * rand) / bh));
    const cx = (bb.minX + bb.maxX) / 2, cy = (bb.minY + bb.maxY) / 2;
    gl.uniform2f(this.uni.uSkala, (2 * s) / breite, (2 * s) / hoehe);
    gl.uniform2f(this.uni.uVersatz, (-cx * 2 * s) / breite, (-cy * 2 * s) / hoehe);

    const musterTex = this.musterTextur(plan);
    const zelle = Math.max(1e-6, plan.muster.zelle);
    const bodenschatten = optionen.bodenschatten ?? true;
    for (const b of plan.befehle) {
      if (b.schatten && !bodenschatten) continue;
      this.befehl(b, musterTex, zelle);
    }
    gl.bindVertexArray(null);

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

    const teil = m.textur ? this.teile.get(m.textur) : undefined;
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
    gl.uniform2f(u.uMusterKante, 0.24, 0.56);
    gl.uniform1f(u.uHell, m.hell ?? 1);
    gl.uniform1f(u.uDeckung, m.deckung ?? 1);
    gl.uniform1f(u.uKontrast, m.kontrast ?? 1);
    gl.uniform2fv(u.uVerlauf, m.verlauf ?? [-1, -1]);
    gl.uniform2fv(u.uFadeS, m.fadeS ?? [0, 0]);
    gl.uniform2fv(u.uFadeQ, m.fadeQ ?? [0, 0]);
    gl.uniform4fv(u.uFadeKreis, m.fadeKreis ?? [0, 0, 0, 0]);
    gl.uniform4fv(u.uFadeEbene, m.fadeEbene ?? [0, 0, 0, 0]);
    gl.uniform1f(u.uKante, m.kante ?? 0);
    gl.uniform1f(u.uRundung, m.rundung ?? 0);
    gl.uniform1f(u.uRandDunkel, m.randDunkel ?? 0);
    gl.uniform1f(u.uSchillern, m.schillern ?? 0);
    gl.uniform4fv(u.uAuge, m.auge ? [...m.auge.mitte, ...m.auge.radius] : [0, 0, 0, 0]);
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
