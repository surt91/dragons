/**
 * WebGL2-Renderer für bemalte Teile: führt einen Zeichenplan aus und liefert ein Canvas.
 *
 * Deterministisch: gleiches `Aussehen` → gleicher Plan → gleiches Bild (kein Zufall,
 * keine Zeitabhängigkeit; das Turing-Muster hängt nur an Typ und Seed).
 *
 * Ein Renderer besitzt genau einen WebGL2-Kontext und kann beliebig viele Bilder nacheinander erzeugen:
 * - `zeichnePlan` / `zeichneEi`: in ein Canvas fester Größe einpassen (Teile der Papierfigur, Eier),
 * - `planBild` / `eiBild`: Bitmap für Räume mit engem Zuschnitt, Maßstab und Bodenpunkt (siehe bild.ts).
 * Drachen zeichnet der Renderer nicht mehr ganz: Alle Drachenbilder kommen aus der Papierfigur (figur/).
 *
 * Verlust des Kontexts (kontext.ts): Der Renderer verwirft dann alle GL-Objekte und legt Programm und Puffer bei der
 * Rückkehr neu an; Texturen der Teile lädt der nächste Auftrag mit `laden` wieder (sie stehen im Cache des Browsers).
 * Ein Bild, während dessen Zeichnens der Kontext fehlt, scheitert mit `GrafikFehler` 'unterbrochen' statt leer zu
 * bleiben; `bereit()` wartet auf die Rückkehr. Fertige Bilder (2D-Leinwände, Bitmaps) sind vom Verlust nicht betroffen.
 */
import type { EiAussehen } from '@drachen/kern';
import { eiMuster } from '../ei/muster.ts';
import { eiPlan } from '../ei/plan.ts';
import { musterBytes, turing } from '../muster/turing.ts';
import { TEILE, TEIL_GRUPPEN, TEIL_NAMEN, type Wiederholung } from '../teile/manifest.ts';
import { SKELETT_TEILE } from '../teile/skelett.ts';
import type { Rampe } from '../farbe.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import { atlasPacken, aufRaster } from './atlas.ts';
import { type BildOptionen, type RaumBild, bildDaten, bildInhalt, bildRahmen, zuschneiden } from './bild.ts';
import { type TeileQuellen, befehlsDateien, texturWahl } from './bedarf.ts';
import { GrafikFehler, type KontextZustand, Kontextwache } from './kontext.ts';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shader.ts';
import type { Material } from './material.ts';
import type { Befehl, Zeichenplan } from './plan.ts';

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
}

export type { TeileQuellen } from './bedarf.ts';

/** Ein Plan für `zeichneAtlas`: Bildgröße in Pixeln, Pixel je Welt-Einheit und Weltpunkt in der Bildmitte. */
export interface AtlasAuftrag {
  readonly plan: Zeichenplan;
  readonly breite: number;
  readonly hoehe: number;
  readonly massstab: number;
  readonly mitte: Punkt;
}

/** Ergebnis von `zeichneAtlas`: Bild der Seite und Platz des Plans darin (Pixel, y nach unten). */
export interface AtlasBild {
  readonly bild: HTMLCanvasElement;
  readonly x: number;
  readonly y: number;
}

/** Weltausschnitt eines Bildes von `breite` × `hoehe` Pixeln um `mitte` bei `massstab` Pixeln je Welt-Einheit. */
function weltAusschnitt(breite: number, hoehe: number, massstab: number, [cx, cy]: Punkt): { minX: number; minY: number; maxX: number; maxY: number } {
  return { minX: cx - breite / (2 * massstab), maxX: cx + breite / (2 * massstab), minY: cy - hoehe / (2 * massstab), maxY: cy + hoehe / (2 * massstab) };
}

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

/**
 * Lädt ein Teil und dekodiert es außerhalb des Hauptthreads (`createImageBitmap` aus den Bytes). Ein `Image` in
 * `texImage2D` dekodierte dort synchron – beim Start der größte Posten des Hauptthreads. Ohne Farbraumwandlung, aber
 * vormultipliziert: Unter den durchsichtigen Pixeln der Teile liegt Grau oder Schwarz, das die Mip-Stufen sonst in den
 * Rand mitteln (dunkler Saum in kleinen Bildern); der Shader teilt das Alpha wieder heraus. Für ein `ImageBitmap`
 * gelten die `UNPACK_*`-Schalter nicht, daher hier.
 */
async function bildLaden(url: string, leise: boolean): Promise<ImageBitmap> {
  const antwort = await fetch(url, { priority: leise ? 'low' : 'auto' }).catch(() => null);
  if (!antwort?.ok) throw new Error(`Teil konnte nicht geladen werden: ${url}`);
  return createImageBitmap(await antwort.blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
}

const rampeArray = (r: Rampe): Float32Array => new Float32Array([...r[0], ...r[1], ...r[2]]);

/** Was an einem Kontext hängt und nach seinem Verlust neu angelegt wird (außer den Texturen der Teile und Muster). */
interface Ressourcen {
  programm: WebGLProgram;
  attr: Record<(typeof ATTRIBUTE)[number], number>;
  uni: Record<UniformName, WebGLUniformLocation | null>;
  vao: WebGLVertexArrayObject;
  aniso: EXT_texture_filter_anisotropic | null;
  /** Anisotrope Filterung der Teile (höchstens 8): einmal je Kontext gelesen, `getParameter` wartet auf die Grafik. */
  anisoStufe: number;
  /** Weiße 1×1-Textur für Befehle ohne Teil oder Maske. */
  weiss: WebGLTexture;
}

/**
 * Neue Kantenlänge der wachsenden Zeichenleinwand für `noetig` Pixel: mindestens das 1,5-Fache der bisherigen, auf
 * 256 aufgerundet, damit sie nur wenige Male neu angelegt wird; über `LEINWAND_GROB` nur so viel wie nötig.
 */
function leinwandStufe(noetig: number, bisher: number): number {
  const grob = Math.ceil(Math.max(noetig, bisher * 1.5) / 256) * 256;
  return Math.max(noetig, Math.min(grob, LEINWAND_GROB));
}
/** Bis zu dieser Kantenlänge wächst die Zeichenleinwand in groben Stufen. */
const LEINWAND_GROB = 4096;
/**
 * Nach so vielen Millisekunden ohne Auftrag schrumpft eine größere Zeichenleinwand auf `LEINWAND_RUHE_KANTE`: Ihre
 * Zeichenpuffer (geglättet, Box 3072 × 2816 ≈ 350 MB) blieben sonst liegen, und jedes `readPixels` löste die ganze
 * Fläche auf (Bruthaus nach der Box), in Firefox auch jedes `drawImage` aus ihr. Innerhalb einer Folge von Aufträgen
 * (ein Raum) wechselt die Größe so nicht hin und her; die Kante fasst die kleinen Bilder (Porträt, Eier) ohne Wachsen.
 */
const LEINWAND_RUHE_MS = 500;
const LEINWAND_RUHE_KANTE = 1024;

function neueTextur(gl: WebGL2RenderingContext, wrapS: number, wrapT: number): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) throw new Error('Textur konnte nicht angelegt werden');
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT);
  return tex;
}

/** Shader, Programm, Vertex-Array und Grundeinstellungen eines (frischen oder zurückgekehrten) Kontexts. */
function ressourcenAnlegen(gl: WebGL2RenderingContext): Ressourcen {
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
  gl.useProgram(p);
  const attr = Object.fromEntries(ATTRIBUTE.map((n) => [n, gl.getAttribLocation(p, n)])) as Ressourcen['attr'];
  const uni = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(p, n)])) as Ressourcen['uni'];
  const vao = gl.createVertexArray();
  if (!vao) throw new Error('VAO konnte nicht angelegt werden');

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  // Erweiterungen gelten nach der Rückkehr eines Kontexts nur, wenn sie neu angefordert werden
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const anisoStufe = aniso ? Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number) : 1;
  const weiss = neueTextur(gl, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  return { programm: p, attr, uni, vao, aniso, anisoStufe, weiss };
}

/** Voreingestellte Stärke der Musterlasur auf Papier (Auflage B: Muster prominenter). */
export const MUSTER_PAPIER = 0.6;

export class DrachenRenderer {
  readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  /** GL-Objekte des Kontexts; null, solange er verloren ist. */
  private res: Ressourcen | null;
  private readonly wache = new Kontextwache({ beiWechsel: (z) => this.beiWechsel?.(z) });
  /** Meldet Verlust, Rückkehr und Aufgeben des Kontexts. */
  beiWechsel: ((z: KontextZustand) => void) | null = null;
  /** Erweiterung zum Auslösen eines Verlusts (nur Prüfungen); nach dem Verlust nicht mehr zu bekommen, daher gleich geholt. */
  private readonly verlustProbe: WEBGL_lose_context | null;
  /** Geladene Texturen der Teile, nach URL (Teile, Köpfe mit geschlossenem Auge, Kiefergelenk). */
  private readonly texturen = new Map<string, Textur>();
  /** Dateien, deren Textur ein Verlust des Kontexts verworfen hat: Fehlen sie beim Zeichnen, ist der Auftrag unterbrochen. */
  private readonly verworfen = new Set<string>();
  /** Dateien, die gerade laden (jede nur einmal, auch bei gleichzeitigen Anfragen). */
  private readonly ladend = new Map<string, Promise<void>>();
  /** Kachelung je URL; was hier fehlt, wird nicht gekachelt. */
  private readonly wiederholung: ReadonlyMap<string, Wiederholung>;
  private readonly eigene: TeileQuellen;
  private frei = false;
  private readonly musterTexturen = new Map<string, WebGLTexture>();
  /** Wo das zuletzt gezeichnete Bild im GL-Kanvas liegt (Pixel, y nach unten); der Kanvas ist mindestens so groß. */
  private bereich = { x: 0, y: 0, breite: 1, hoehe: 1 };
  private ruheUhr: ReturnType<typeof setTimeout> | null = null;

  /**
   * Stärke der zweiten Lasur auf den Turing-Mustern (0 = Musterfarbe nur als Lasur wie die Haut,
   * 1 = kräftig). Grundlasur und blasse Farbschläge bleiben davon unberührt.
   */
  musterPapier = MUSTER_PAPIER;

  private constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, eigene: TeileQuellen) {
    this.canvas = canvas;
    this.gl = gl;
    this.eigene = eigene;
    this.wiederholung = new Map<string, Wiederholung>([
      ...TEIL_NAMEN.map((n): [string, Wiederholung] => [eigene[n] ?? TEILE[n].url, TEILE[n].wiederholung]),
      ...Object.values(SKELETT_TEILE).map((t): [string, Wiederholung] => [t.url, t.wiederholung]),
    ]);
    this.res = ressourcenAnlegen(gl);
    this.verlustProbe = gl.getExtension('WEBGL_lose_context');
    canvas.addEventListener('webglcontextlost', (e) => {
      // ohne preventDefault gibt der Browser den Kontext nie zurück
      e.preventDefault();
      this.kontextVerloren();
    });
    canvas.addEventListener('webglcontextrestored', () => this.kontextZurueck());
  }

  /** Verlust: Alle GL-Objekte sind ungültig. Die Texturen der Teile merkt sich der Renderer als verworfen. */
  private kontextVerloren(): void {
    if (this.frei || this.wache.zustand !== 'bereit') return;
    this.res = null;
    for (const url of this.texturen.keys()) this.verworfen.add(url);
    this.texturen.clear();
    this.musterTexturen.clear();
    this.wache.verloren();
  }

  /** Rückkehr: Programm und Puffer neu anlegen; Teile lädt der nächste Auftrag. Scheitert das, gilt die Grafik als fehlend. */
  private kontextZurueck(): void {
    if (this.frei || this.wache.zustand !== 'verloren') return;
    try {
      this.res = ressourcenAnlegen(this.gl);
      this.wache.wiederhergestellt();
    } catch (f) {
      console.error('Renderer nach Rückkehr des WebGL-Kontexts nicht aufgebaut:', f);
      this.wache.aufgeben(f instanceof Error ? f.message : String(f));
    }
  }

  /** GL-Objekte des lebenden Kontexts; fehlt er (auch bevor der Browser den Verlust meldet), ist der Auftrag unterbrochen. */
  private lebend(): Ressourcen {
    if (this.res && !this.gl.isContextLost()) return this.res;
    this.kontextVerloren();
    throw new GrafikFehler('unterbrochen', 'WebGL-Kontext verloren');
  }

  /**
   * Erfüllt sich mit dem Renderer, sobald sein Kontext da ist (sofort, wenn er nicht verloren ist); scheitert mit
   * `GrafikFehler` 'fehlt', wenn der Kontext nicht in der Frist zurückkommt.
   */
  bereit(): Promise<this> {
    return this.wache.bereit().then(() => this);
  }

  /**
   * Nur für Prüfungen und Entwicklung: Verlust (`loseContext`) und Rückkehr (`restoreContext`) des Kontexts auslösen,
   * über die Erweiterung `WEBGL_lose_context`; null, wenn der Browser sie nicht anbietet.
   */
  kontextProbe(): { verlieren(): void; zurueckgeben(): void } | null {
    const p = this.verlustProbe;
    return p ? { verlieren: () => p.loseContext(), zurueckgeben: () => p.restoreContext() } : null;
  }

  /**
   * Legt Kontext und Shader an und lädt `vorab` (Standard: alle Teile; `[]`: keine, dann lädt `laden` nach Bedarf).
   * Eigene Quellen ersetzen Teile des Pakets; ein eigener Kopf kommt ohne geschlossenes Auge und Kiefergelenk.
   */
  static async erzeugen(quellen: TeileQuellen = {}, vorab: readonly string[] | 'alle' = 'alle'): Promise<DrachenRenderer> {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true, alpha: true });
    if (!gl || gl.isContextLost()) throw new GrafikFehler('fehlt', 'WebGL2 ist nicht verfügbar');
    const r = new DrachenRenderer(canvas, gl, quellen);
    await r.laden(vorab === 'alle' ? r.alleDateien() : vorab);
    return r;
  }

  /** Alle Dateien, die dieser Renderer zeichnen kann (eigene Quellen statt der Ladegruppe des Pakets). */
  private alleDateien(): string[] {
    return [...new Set(TEIL_NAMEN.flatMap((n) => this.eigene[n] ?? TEIL_GRUPPEN[n]))];
  }

  /**
   * Lädt Dateien der Teile (`teilDateienFuer`, `teilDateienFuerEi`) als Texturen, jede nur einmal; schon geladene
   * kosten nichts. Erst danach zeichnet der Renderer Bilder, die sie brauchen. `leise`: mit niedriger Priorität laden
   * (Vorladen im Hintergrund). Scheitert eine Datei, lässt sie sich später erneut anfordern.
   */
  laden(dateien: Iterable<string>, optionen: { leise?: boolean } = {}): Promise<void> {
    const offen: Promise<void>[] = [];
    for (const url of new Set(dateien)) {
      if (this.texturen.has(url)) continue;
      let laeuft = this.ladend.get(url);
      if (!laeuft) {
        laeuft = bildLaden(url, optionen.leise ?? false)
          .then((bild) => this.hochladen(url, bild))
          .finally(() => this.ladend.delete(url));
        this.ladend.set(url, laeuft);
      }
      offen.push(laeuft);
    }
    return Promise.all(offen).then(() => undefined);
  }

  private hochladen(url: string, bild: ImageBitmap): void {
    if (this.frei) {
      bild.close();
      return;
    }
    const gl = this.gl, res = this.res, wdh = this.wiederholung.get(url) ?? 'keine';
    // Ohne Kontext keine Textur: Wer damit zeichnen will, ist unterbrochen und lädt nach der Rückkehr neu
    if (!res || gl.isContextLost()) {
      this.verworfen.add(url);
      bild.close();
      return;
    }
    const tex = neueTextur(gl, wdh === 'keine' ? gl.CLAMP_TO_EDGE : gl.REPEAT, wdh === 'uv' ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild);
    gl.generateMipmap(gl.TEXTURE_2D);
    const aniso = res.aniso;
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, res.anisoStufe);
    this.texturen.set(url, { tex, breite: bild.width, hoehe: bild.height });
    this.verworfen.delete(url);
    // Die Pixel liegen jetzt in der Textur; das dekodierte Bild wird nicht mehr gebraucht
    bild.close();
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
      tex = neueTextur(gl, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
    } else {
      const f = turing(m.typ, m.seed);
      feld = { breite: f.breite, hoehe: f.hoehe, bytes: musterBytes(f) };
      tex = neueTextur(gl, gl.REPEAT, gl.REPEAT);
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

  /** Zeichnet ein Ei, eingepasst wie `zeichnePlan`. */
  zeichneEi(ei: EiAussehen, optionen: RenderOptionen = {}): HTMLCanvasElement {
    return this.zeichnePlan(eiPlan(ei), optionen);
  }

  /**
   * Führt einen Plan im GL-Kanvas aus: Bildgröße in Gerätepixeln, Kamera aus dem Weltausschnitt.
   */
  private rendern(
    plan: Zeichenplan, welt: { minX: number; minY: number; maxX: number; maxY: number }, pxB: number, pxH: number, bodenschatten: boolean,
  ): void {
    const breite = Math.max(1, Math.round(pxB)), hoehe = Math.max(1, Math.round(pxH));
    this.leinwandMindestens(breite, hoehe);
    this.bereich = { x: 0, y: this.canvas.height - hoehe, breite, hoehe };
    this.leeren(breite, hoehe);
    this.planInBereich(plan, welt, 0, 0, breite, hoehe, bodenschatten);
  }

  /**
   * Leert den Bereich ab dem Ursprung (GL-Pixel) – einmal je Bild bzw. Atlasseite, nie je Fach: Kleine beschnittene
   * Löschungen der geglätteten Leinwand nach einer großen verdarben auf der Grafik (AMD/RADV, ANGLE-Vulkan) zufällig
   * ganze 2×2-Blöcke darin gezeichneter kleiner Teile (Stacheln), zwei Läufe unterschieden sich (Regel 4).
   */
  private leeren(breite: number, hoehe: number): void {
    const gl = this.gl;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, breite, hoehe);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /**
   * Die Leinwand wächst während der Aufträge nur, und in groben Stufen (`leinwandStufe`), geschrumpft wird erst in Ruhe
   * (`inRuheVerkleinern`): Jede Größenänderung legt die Zeichenpuffer neu an
   * und wartet auf die Grafik (pixelgenau wachsend kostete das im Zuchtbuch ≈ 160 ms). Bilder liegen unten links
   * (Ursprung von WebGL).
   */
  private leinwandMindestens(breite: number, hoehe: number): void {
    if (this.canvas.width < breite) this.canvas.width = leinwandStufe(breite, this.canvas.width);
    if (this.canvas.height < hoehe) this.canvas.height = leinwandStufe(hoehe, this.canvas.height);
    this.inRuheVerkleinern();
  }

  /** Plant das Schrumpfen nach `LEINWAND_RUHE_MS` ohne weiteren Auftrag (jeder Auftrag schiebt es hinaus). */
  private inRuheVerkleinern(): void {
    if (this.ruheUhr !== null) clearTimeout(this.ruheUhr);
    this.ruheUhr = null;
    if (this.canvas.width <= LEINWAND_RUHE_KANTE && this.canvas.height <= LEINWAND_RUHE_KANTE) return;
    this.ruheUhr = setTimeout(() => {
      this.ruheUhr = null;
      if (this.frei) return;
      this.canvas.width = Math.min(this.canvas.width, LEINWAND_RUHE_KANTE);
      this.canvas.height = Math.min(this.canvas.height, LEINWAND_RUHE_KANTE);
      // gleich benutzen: Browser, die Zeichenpuffer erst bei Gebrauch neu anlegen, tun das so jetzt in Ruhe
      if (!this.gl.isContextLost()) this.leeren(1, 1);
    }, LEINWAND_RUHE_MS);
  }

  /**
   * Zeichnet einen Plan in den Bereich ab (x, y) (GL-Pixel, y nach oben) der Leinwand, beschnitten auf ihn; geleert ist
   * er schon (`leeren`).
   */
  private planInBereich(
    plan: Zeichenplan, welt: { minX: number; minY: number; maxX: number; maxY: number }, x: number, y: number, breite: number, hoehe: number,
    bodenschatten: boolean,
  ): void {
    const res = this.lebend();
    const fehlt = [...befehlsDateien(plan.befehle, this.eigene)].filter((url) => !this.texturen.has(url));
    if (fehlt.some((url) => this.verworfen.has(url))) throw new GrafikFehler('unterbrochen', 'Teile nach Verlust des WebGL-Kontexts neu zu laden');
    if (fehlt.length > 0) throw new Error(`Teile nicht geladen (vorher DrachenRenderer.laden): ${fehlt.join(', ')}`);
    const gl = this.gl;
    gl.viewport(x, y, breite, hoehe);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x, y, breite, hoehe);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(res.programm);
    gl.bindVertexArray(res.vao);

    // Kamera: Welt → Pixel (Weltausschnitt füllt das Bild)
    const sx = breite / Math.max(1e-9, welt.maxX - welt.minX), sy = hoehe / Math.max(1e-9, welt.maxY - welt.minY);
    const cx = (welt.minX + welt.maxX) / 2, cy = (welt.minY + welt.maxY) / 2;
    gl.uniform2f(res.uni.uSkala, (2 * sx) / breite, (2 * sy) / hoehe);
    gl.uniform2f(res.uni.uVersatz, (-cx * 2 * sx) / breite, (-cy * 2 * sy) / hoehe);
    gl.uniform1f(res.uni.uMusterPapier, this.musterPapier);

    const musterTex = this.musterTextur(plan);
    const zelle = plan.muster.art === 'turing' ? Math.max(1e-6, plan.muster.zelle) : 1;
    for (const b of plan.befehle) {
      if (b.schatten && !bodenschatten) continue;
      this.befehl(res, b, musterTex, zelle);
    }
    gl.bindVertexArray(null);
  }

  /**
   * Zeichnet mehrere Pläne (ohne Bodenschatten) auf Atlasseiten (`atlasPacken`): ein Durchgang und eine Kopie in ein
   * 2D-Canvas je Seite statt je Plan. Jeder Plan wird mit Maßstab und Mitte wie bei `zeichnePlan` eingepasst und
   * liegt pixelgleich an seinem Platz (Pixel, y nach unten) im Bild seiner Seite.
   */
  zeichneAtlas(auftraege: readonly AtlasAuftrag[]): AtlasBild[] {
    const { plaetze, seiten } = atlasPacken(auftraege, LEINWAND_GROB);
    const bilder = seiten.map((seite, k) => {
      this.leinwandMindestens(seite.breite, seite.hoehe);
      this.bereich = { x: 0, y: this.canvas.height - seite.hoehe, ...seite };
      // die ganze Seite auf einmal leeren; die Fächer überlappen nicht (`atlasPacken`)
      this.leeren(seite.breite, seite.hoehe);
      auftraege.forEach((a, i) => {
        const p = plaetze[i]!;
        if (p.seite !== k) return;
        const welt = weltAusschnitt(a.breite, a.hoehe, a.massstab, a.mitte);
        this.planInBereich(a.plan, welt, p.x, seite.hoehe - p.y - aufRaster(a.hoehe), a.breite, a.hoehe, false);
      });
      const ziel = document.createElement('canvas');
      ziel.width = seite.breite;
      ziel.height = seite.hoehe;
      const ctx = ziel.getContext('2d');
      if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
      ctx.drawImage(this.canvas, 0, this.bereich.y, seite.breite, seite.hoehe, 0, 0, seite.breite, seite.hoehe);
      this.lebend();
      return ziel;
    });
    return plaetze.map((p, i) => ({ bild: bilder[p.seite]!, x: p.x, y: p.y + aufRaster(auftraege[i]!.hoehe) - auftraege[i]!.hoehe }));
  }

  /** Engster Bereich deckender Pixel im zuletzt gezeichneten Bild (Gerätepixel, y nach unten) oder null. */
  private deckenderBereich(): [x0: number, y0: number, x1: number, y1: number] | null {
    const gl = this.gl;
    const b = this.bereich.breite, h = this.bereich.hoehe;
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
    this.rendern(plan, weltAusschnitt(breite, hoehe, s, [cx, cy]), breite, hoehe, optionen.bodenschatten ?? true);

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
    const q = this.bereich;
    ctx.drawImage(this.canvas, q.x, q.y, q.breite, q.hoehe, 0, 0, q.breite, q.hoehe);
    // ging der Kontext beim Zeichnen verloren, ist das Bild leer: lieber kein Ergebnis als ein leeres
    this.lebend();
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
    const q = this.bereich;
    let quelle: [number, number, number, number] = [0, 0, q.breite, q.hoehe];
    if (!optionen.fest) {
      const bereich = this.deckenderBereich();
      if (bereich) {
        const rand = Math.round(Math.max(0, optionen.rand ?? 2) * d);
        const x0 = Math.max(0, bereich[0] - rand), y0 = Math.max(0, bereich[1] - rand);
        const x1 = Math.min(q.breite, bereich[2] + rand), y1 = Math.min(q.hoehe, bereich[3] + rand);
        quelle = [x0, y0, x1 - x0, y1 - y0];
        rahmen = zuschneiden(rahmen, x0 / d, y0 / d, x1 / d, y1 / d);
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = quelle[2];
    canvas.height = quelle[3];
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
    ctx.drawImage(this.canvas, q.x + quelle[0], q.y + quelle[1], quelle[2], quelle[3], 0, 0, quelle[2], quelle[3]);
    this.lebend();
    return { canvas, ...bildDaten(plan, rahmen) };
  }

  /** Ei als Bitmap für Räume; Bodenpunkt = Fußpunkt des Eis. */
  eiBild(ei: EiAussehen, optionen: BildOptionen = {}): RaumBild {
    return this.planBild(eiPlan(ei), optionen);
  }

  private befehl(res: Ressourcen, b: Befehl, musterTex: WebGLTexture, zelle: number): void {
    const gl = this.gl, u = res.uni, m: Material = b.material, n = b.netz;
    const wahl = texturWahl(m, this.eigene);
    if (!wahl) return;
    const teil = wahl.teil ? this.texturen.get(wahl.teil) : undefined, maske = wahl.maske ? this.texturen.get(wahl.maske) : undefined;
    const puffer: WebGLBuffer[] = [];
    const attribut = (name: (typeof ATTRIBUTE)[number], daten: number[], groesse: number): void => {
      const ort = res.attr[name];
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

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, teil?.tex ?? res.weiss);
    gl.uniform1i(u.uTex, 0);
    gl.uniform1i(u.uMitTextur, teil ? 1 : 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, musterTex);
    gl.uniform1i(u.uMuster, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, maske?.tex ?? res.weiss);
    gl.uniform1i(u.uTeilung, 2);
    gl.uniform3fv(u.uTeilungKanal, wahl.kanal);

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
    gl.uniform4fv(u.uAuge, m.auge && !wahl.zu ? [...m.auge.mitte, ...m.auge.radius] : [0, 0, 0, 0]);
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

    for (const name of ATTRIBUTE) if (res.attr[name] >= 0) gl.disableVertexAttribArray(res.attr[name]);
    for (const buf of puffer) gl.deleteBuffer(buf);
    gl.deleteBuffer(ib);
  }

  /** Gibt GL-Ressourcen frei. */
  freigeben(): void {
    const gl = this.gl, res = this.res;
    this.frei = true;
    this.res = null;
    if (this.ruheUhr !== null) clearTimeout(this.ruheUhr);
    for (const t of this.texturen.values()) gl.deleteTexture(t.tex);
    this.texturen.clear();
    for (const t of this.musterTexturen.values()) gl.deleteTexture(t);
    this.musterTexturen.clear();
    if (res) {
      gl.deleteTexture(res.weiss);
      gl.deleteProgram(res.programm);
      gl.deleteVertexArray(res.vao);
    }
    // ein freigegebener Renderer meldet nichts mehr (sonst hieße „Erneut versuchen“ wieder „keine Grafik“)
    this.beiWechsel = null;
    this.wache.aufgeben('Renderer freigegeben');
  }
}

let standard: Promise<DrachenRenderer> | null = null;
const grafikHoerer = new Set<(z: KontextZustand) => void>();

/** Meldet Verlust, Rückkehr und Aufgeben des Kontexts am gemeinsamen Renderer (auch wenn gerade nichts gezeichnet wird). */
export function beobachteGrafik(f: (z: KontextZustand) => void): () => void {
  grafikHoerer.add(f);
  return () => grafikHoerer.delete(f);
}
/** Der gemeinsame Renderer hat keine Grafik (kein WebGL2 oder Kontext nicht zurückgekommen). */
let ohneGrafik = false;

const merkeOhneGrafik = (f: unknown): never => {
  ohneGrafik = true;
  throw f;
};

/**
 * Gemeinsamer Renderer (lazy), damit nicht jedes Bild einen eigenen WebGL-Kontext braucht. Er lädt keine Teile vorab:
 * Wer mit ihm zeichnet, lädt vorher mit `laden`, was das Bild braucht (`teilDateienFuer`).
 *
 * Ist sein Kontext verloren, wartet das Versprechen auf die Rückkehr. Gibt es keine Grafik, scheitert es mit
 * `GrafikFehler` 'fehlt' – ohne neuen Versuch, bis `grafikNeuVersuchen()` gerufen wird (sonst legte jedes Bild einen
 * neuen Kontext an).
 */
export function standardRenderer(): Promise<DrachenRenderer> {
  standard ??= DrachenRenderer.erzeugen({}, []).then((r) => {
    r.beiWechsel = (z) => {
      for (const h of grafikHoerer) h(z);
    };
    return r;
  }, merkeOhneGrafik);
  return standard.then((r) => r.bereit().catch(merkeOhneGrafik));
}

/** Nach „keine Grafik“: den gemeinsamen Renderer verwerfen; der nächste Auftrag legt einen neuen Kontext an. */
export function grafikNeuVersuchen(): void {
  if (!ohneGrafik || !standard) return;
  standard.then((r) => r.freigeben(), () => {});
  standard = null;
  ohneGrafik = false;
}
