/**
 * WebGL2-Renderer für bemalte Teile: führt einen Zeichenplan aus und liefert ein Canvas.
 *
 * Deterministisch: gleiches `Aussehen` → gleicher Plan → gleiches Bild (kein Zufall,
 * keine Zeitabhängigkeit; das Turing-Muster hängt nur an Typ und Seed).
 *
 * Ein Renderer besitzt genau einen WebGL2-Kontext und kann beliebig viele Bilder nacheinander erzeugen:
 * - `zeichne` / `zeichneEi`: in ein Canvas fester Größe einpassen (wie bisher),
 * - `bild` / `eiBild`: Bitmap für Räume mit engem Zuschnitt, Maßstab und Bodenpunkt (siehe bild.ts).
 */
import type { Aussehen, EiAussehen, Pose } from '@drachen/kern';
import { eiMuster } from '../ei/muster.ts';
import { eiPlan } from '../ei/plan.ts';
import { musterBytes, turing } from '../muster/turing.ts';
import {
  KIEFER_BILDER, KOPF_NAMEN, KOPF_ZU, TEILE, TEIL_NAMEN, type KieferBilder, type KopfName, type TeilName, istKopf,
} from '../teile/manifest.ts';
import type { Rampe } from '../farbe.ts';
import type { BoxtuerVariante } from '../geometrie/haltung.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import { type BildOptionen, type RaumBild, bildDaten, bildInhalt, bildRahmen, zuschneiden } from './bild.ts';
import { STUECKE } from './kiefer.ts';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shader.ts';
import type { Material } from './material.ts';
import { type Befehl, type PlanOptionen, type Zeichenplan, zeichenplan } from './plan.ts';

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
  /** Kiefer geöffnet (rad), siehe `PlanOptionen.kieferWinkel`. */
  kieferWinkel?: number;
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
  'uAuge', 'uAugeZu', 'uFeld', 'uSchuppenV', 'uSchuppenP', 'uZylinder', 'uZahnBand', 'uMusterPapier', 'uTeilung', 'uTeilungKanal',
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

/** Optionen des Zeichenplans aus den Bild- bzw. Renderoptionen. */
const planOptionen = (o: RenderOptionen | BildOptionen): PlanOptionen => ({
  pose: o.pose, phase: o.phase, gleiten: o.gleiten, variante: o.variante, tuerHoehe: o.tuerHoehe, kieferWinkel: o.kieferWinkel,
});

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
   * Stärke der zweiten Lasur auf den Turing-Mustern (0 = Musterfarbe nur als Lasur wie die Haut,
   * 1 = kräftig). Grundlasur und blasse Farbschläge bleiben davon unberührt.
   */
  musterPapier = MUSTER_PAPIER;

  /** Köpfe mit geschlossenem Auge (nur für Köpfe aus dem Paket; mit eigenen Quellen bleibt das Lid des Shaders). */
  private readonly kopfZu = new Map<KopfName, Textur>();
  /** Kiefergelenk: Teilungsmaske und Maulinneres je Kopf (Schlüssel `<kopf>/<bild>`; nur für Köpfe aus dem Paket). */
  private readonly kiefer = new Map<string, Textur>();

  private constructor(
    canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, teile: Map<TeilName, HTMLImageElement>, kopfZu: Map<KopfName, HTMLImageElement> = new Map(),
    kiefer: Map<string, HTMLImageElement> = new Map(),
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
    const randlos = (bild: HTMLImageElement): Textur => {
      const tex = this.textur(gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));
      return { tex, breite: bild.width, hoehe: bild.height };
    };
    for (const [name, bild] of kopfZu) this.kopfZu.set(name, randlos(bild));
    for (const [name, bild] of kiefer) this.kiefer.set(name, randlos(bild));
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
    const paket = KOPF_NAMEN.filter((n) => !quellen[n]);
    const zu = await Promise.all(paket.map(async (n) => [n, await bildLaden(KOPF_ZU[n])] as const));
    const kiefer = await Promise.all(paket.flatMap((n) => (Object.entries(KIEFER_BILDER[n]) as [keyof KieferBilder, string | undefined][])
      .flatMap(([b, url]) => (url ? [(async () => [`${n}/${b}`, await bildLaden(url)] as const)()] : []))));
    return new DrachenRenderer(canvas, gl, new Map(bilder), new Map(zu), new Map(kiefer));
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
    return this.zeichnePlan(zeichenplan(aussehen, planOptionen(optionen)), optionen);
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
    this.rendern(plan, welt, breite, hoehe, optionen.bodenschatten ?? true);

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
    this.rendern(plan, rahmen.welt, rahmen.breite * d, rahmen.hoehe * d, optionen.bodenschatten ?? false);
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
    return this.planBild(zeichenplan(aussehen, planOptionen(optionen)), optionen);
  }

  /** Ei als Bitmap für Räume; Bodenpunkt = Fußpunkt des Eis. */
  eiBild(ei: EiAussehen, optionen: BildOptionen = {}): RaumBild {
    return this.planBild(eiPlan(ei), optionen);
  }

  /**
   * Textur eines Befehls und Kanal der Teilungsmaske. Stücke des Kopfes (Kiefergelenk) gibt es nur für Köpfe aus dem
   * Paket; bei eigenen Kopfbildern bleibt der Oberkopf das ganze Bild und die übrigen Stücke fallen weg (null).
   */
  private texturFuer(m: Material): { teil: Textur | undefined; zu: boolean; maske: Textur | undefined; kanal: readonly [number, number, number] } | null {
    const kopf = istKopf(m.textur) ? m.textur : null;
    const quelle = kopf && m.stueck ? STUECKE[m.stueck].quelle : undefined;
    if (kopf && quelle && 'bild' in quelle) {
      const teil = this.kiefer.get(`${kopf}/${quelle.bild}${m.zahnlos ? '-zahnlos' : ''}`);
      return teil ? { teil, zu: false, maske: undefined, kanal: [0, 0, 0] } : null;
    }
    // Retuschiertes Bild des Stücks (Unterkiefer ohne Barthaar), wo der Kopf eines hat; es enthält kein Auge
    const retusche = kopf && quelle && 'retusche' in quelle && quelle.retusche ? this.kiefer.get(`${kopf}/${quelle.retusche}`) : undefined;
    // Schlaf: eigener Kopf mit geschlossenem Auge statt des Lids als Auflage
    const zu = !retusche && kopf && m.auge?.zu ? this.kopfZu.get(kopf) : undefined;
    const teil = retusche ?? zu ?? (m.textur ? this.teile.get(m.textur) : undefined);
    const kanal = quelle && 'kanal' in quelle ? quelle.kanal : undefined;
    const maske = kopf && kanal ? this.kiefer.get(`${kopf}/teilung`) : undefined;
    if (kanal && !maske) return m.stueck === 'oberkopf' ? { teil, zu: !!zu, maske: undefined, kanal: [0, 0, 0] } : null;
    return { teil, zu: !!zu, maske, kanal: maske && kanal ? kanal : [0, 0, 0] };
  }

  private befehl(b: Befehl, musterTex: WebGLTexture, zelle: number): void {
    const gl = this.gl, u = this.uni, m: Material = b.material, n = b.netz;
    const quelle = this.texturFuer(m);
    if (!quelle) return;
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

    const { teil, zu } = quelle;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, teil?.tex ?? this.weiss);
    gl.uniform1i(u.uTex, 0);
    gl.uniform1i(u.uMitTextur, teil ? 1 : 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, musterTex);
    gl.uniform1i(u.uMuster, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, quelle.maske?.tex ?? this.weiss);
    gl.uniform1i(u.uTeilung, 2);
    gl.uniform3fv(u.uTeilungKanal, quelle.kanal);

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
    for (const t of [...this.teile.values(), ...this.kopfZu.values(), ...this.kiefer.values()]) gl.deleteTexture(t.tex);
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
