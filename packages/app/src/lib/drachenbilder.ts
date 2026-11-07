/**
 * Drachenbilder: ein geteilter WebGL-Renderer für die ganze App, eine Warteschlange und ein Ergebnis-Cache.
 *
 * - Es gibt genau einen WebGL2-Kontext (`standardRenderer()` der Darstellung); Browser erlauben nur wenige.
 * - Aufträge werden nacheinander abgearbeitet, mit kurzer Pause dazwischen, damit die Oberfläche
 *   flüssig bleibt, auch wenn eine Seite viele Drachen zeigt.
 * - Das Rendern ist deterministisch (gleiches Aussehen → gleiches Bild). Deshalb lässt sich das
 *   Ergebnis über einen Schlüssel aus Aussehen und Größe zwischenspeichern.
 */
import type { Aussehen, EiAussehen, Pose } from '@drachen/kern';
import { type Animation, type DrachenRenderer, type RaumBild, standardRenderer } from '@drachen/darstellung';
import type { Alphamaske } from '../raeume/geometrie.ts';
import type { BoxtuerVariante } from '../raeume/typen.ts';

export interface BildOptionen {
  /** Breite in CSS-Pixeln. */
  breite: number;
  /** Höhe in CSS-Pixeln. */
  hoehe: number;
  /** Bodenschatten zeichnen (Standard: ja). */
  bodenschatten?: boolean;
  /** Rand in CSS-Pixeln (Standard: 6 % der kleineren Seite). */
  rand?: number;
  /** Pixeldichte; Standard: Gerätedichte, höchstens 2. */
  dichte?: number;
}

export type Groesse = 'mini' | 'klein' | 'mittel' | 'gross' | 'buehne';

/** Vorgegebene Bildgrößen in CSS-Pixeln (Seitenverhältnis wie in der Darstellungs-Demo). */
export const GROESSEN: Readonly<Record<Groesse, { breite: number; hoehe: number }>> = {
  mini: { breite: 150, hoehe: 96 },
  klein: { breite: 260, hoehe: 168 },
  mittel: { breite: 420, hoehe: 270 },
  gross: { breite: 680, hoehe: 436 },
  buehne: { breite: 940, hoehe: 600 },
};

/** Stabile Zeichenkette aus einem Wert (Schlüssel sortiert), als Cache-Schlüssel. */
export function stabilerSchluessel(wert: unknown): string {
  if (wert === null || typeof wert !== 'object') return JSON.stringify(wert) ?? 'undefined';
  if (Array.isArray(wert)) return `[${wert.map(stabilerSchluessel).join(',')}]`;
  const o = wert as Record<string, unknown>;
  return `{${Object.keys(o)
    .filter((k) => o[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stabilerSchluessel(o[k])}`)
    .join(',')}}`;
}

function aufgeloest(o: BildOptionen): Required<BildOptionen> {
  const dichte = o.dichte ?? Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  return {
    breite: Math.round(o.breite),
    hoehe: Math.round(o.hoehe),
    bodenschatten: o.bodenschatten ?? true,
    rand: o.rand ?? Math.round(Math.min(o.breite, o.hoehe) * 0.06),
    dichte,
  };
}

// ------------------------------------------------------------------ Warteschlange

let kette: Promise<unknown> = Promise.resolve();

/** Führt Render-Aufträge nacheinander aus; zwischen zwei Aufträgen bekommt der Browser Luft. */
function einreihen<T>(auftrag: (r: DrachenRenderer) => T): Promise<T> {
  const ergebnis = kette.then(async () => {
    const r = await standardRenderer();
    return auftrag(r);
  });
  kette = ergebnis.catch(() => undefined).then(() => new Promise<void>((ok) => setTimeout(ok, 0)));
  return ergebnis;
}

function zeichne(r: DrachenRenderer, aussehen: Aussehen, o: Required<BildOptionen>): HTMLCanvasElement {
  return r.zeichne(aussehen, {
    breite: o.breite * o.dichte,
    hoehe: o.hoehe * o.dichte,
    rand: o.rand * o.dichte,
    bodenschatten: o.bodenschatten,
  });
}

// ------------------------------------------------------------------ Cache

interface Eintrag<T> {
  versprechen: Promise<T>;
  /** Gesetzt, sobald das Ergebnis vorliegt. */
  wert?: T;
}

/** Einfacher LRU-Cache für asynchrone Ergebnisse; beim Verdrängen wird `freigeben` aufgerufen. */
class Cache<T> {
  private readonly eintraege = new Map<string, Eintrag<T>>();
  private readonly grenze: number;
  private readonly freigeben: (wert: T) => void;

  constructor(grenze: number, freigeben: (wert: T) => void = () => {}) {
    this.grenze = grenze;
    this.freigeben = freigeben;
  }

  holen(schluessel: string, erzeugen: () => Promise<T>): Promise<T> {
    const vorhanden = this.eintraege.get(schluessel);
    if (vorhanden) {
      // als zuletzt benutzt markieren
      this.eintraege.delete(schluessel);
      this.eintraege.set(schluessel, vorhanden);
      return vorhanden.versprechen;
    }
    const eintrag: Eintrag<T> = { versprechen: erzeugen() };
    eintrag.versprechen.then(
      (wert) => (eintrag.wert = wert),
      () => this.eintraege.delete(schluessel),
    );
    this.eintraege.set(schluessel, eintrag);
    while (this.eintraege.size > this.grenze) {
      const [alt, verdraengt] = this.eintraege.entries().next().value!;
      this.eintraege.delete(alt);
      verdraengt.versprechen.then(this.freigeben, () => {});
    }
    return eintrag.versprechen;
  }

  /** Bereits fertiges Ergebnis oder `undefined`. */
  sofort(schluessel: string): T | undefined {
    return this.eintraege.get(schluessel)?.wert;
  }
}

const bilder = new Cache<string>(120, (url) => URL.revokeObjectURL(url));
const sprites = new Cache<HTMLCanvasElement>(24);

function schluessel(aussehen: Aussehen, o: Required<BildOptionen>): string {
  return `${o.breite}x${o.hoehe}@${o.dichte}|${o.rand}|${o.bodenschatten ? 1 : 0}|${stabilerSchluessel(aussehen)}`;
}

/**
 * Reine Datenkopie. Eingaben können Svelte-Proxys aus `$state` sein; die Kopie entkoppelt den
 * Auftrag außerdem von späteren Änderungen. JSON genügt, `Aussehen` besteht nur aus Daten.
 */
function datenKopie<T>(wert: T): T {
  return JSON.parse(JSON.stringify(wert)) as T;
}

function alsBlobUrl(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((ok, fehler) => {
    canvas.toBlob((blob) => (blob ? ok(URL.createObjectURL(blob)) : fehler(new Error('Bild konnte nicht erzeugt werden'))), 'image/png');
  });
}

/**
 * Liefert eine Bild-URL (Blob) des gerenderten Drachens. Gleiches Aussehen und gleiche Größe
 * werden nur einmal gerendert.
 */
export function drachenBildUrl(aussehen: Aussehen, optionen: BildOptionen): Promise<string> {
  const o = aufgeloest(optionen);
  const kopie = datenKopie(aussehen);
  return bilder.holen(schluessel(kopie, o), async () => alsBlobUrl(await einreihen((r) => zeichne(r, kopie, o))));
}

/** Bereits fertiges Bild ohne Warten (verhindert Flackern beim erneuten Anzeigen). */
export function drachenBildSofort(aussehen: Aussehen, optionen: BildOptionen): string | undefined {
  return bilder.sofort(schluessel(aussehen, aufgeloest(optionen)));
}

/**
 * Sprite für Canvas-Spiele: ein Canvas mit transparentem Hintergrund, ohne Bodenschatten.
 * Das Ergebnis wird geteilt und darf nicht verändert werden.
 */
export function drachenSprite(aussehen: Aussehen, optionen: BildOptionen): Promise<HTMLCanvasElement> {
  const o = aufgeloest({ bodenschatten: false, rand: 4, ...optionen });
  const kopie = datenKopie(aussehen);
  return sprites.holen(schluessel(kopie, o), () => einreihen((r) => zeichne(r, kopie, o)));
}

export interface AnimationsBildOptionen {
  /** Breite eines Einzelbilds in CSS-Pixeln; der Drache wird über alle Bilder hinweg darin eingepasst. */
  breite: number;
  /** Höchsthöhe eines Einzelbilds (Standard: doppelte Breite, also praktisch nur durch die Breite begrenzt). */
  hoehe?: number;
  /** Pose der Bildfolge (Standard 'fliegend'). */
  pose?: Pose;
  /** Bilder je Zyklus (Standard 8). */
  bilder?: number;
  /** Pixeldichte; Standard: Gerätedichte, höchstens 2. */
  dichte?: number;
}

const animationen = new Cache<Animation>(16);

/**
 * Bildfolge einer bewegten Pose (Flügelschlag, Gangzyklus) als Sprite-Blatt mit festem Anker, für Minispiele.
 * Wird je Drache einmal gerendert und geteilt; das Ergebnis darf nicht verändert werden.
 */
export function drachenAnimation(aussehen: Aussehen, optionen: AnimationsBildOptionen): Promise<Animation> {
  const dichte = optionen.dichte ?? Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  const pose = optionen.pose ?? 'fliegend';
  const bilder = Math.max(1, Math.round(optionen.bilder ?? 8));
  const breite = Math.round(optionen.breite), hoehe = Math.round(optionen.hoehe ?? optionen.breite * 2);
  const kopie = datenKopie(aussehen);
  const s = `${pose}|${bilder}|${breite}x${hoehe}@${dichte}|${stabilerSchluessel(kopie)}`;
  return animationen.holen(s, () => einreihen((r) => r.animation(kopie, { pose, bilder, dichte, rand: 2, passend: { breite, hoehe } })));
}

// ------------------------------------------------------------------ Bitmaps für Raumansichten

/** Drache oder Ei für die Bühne: Bild-URL, Größe und Bodenpunkt in Bühnenpixeln, Alphamaske für den Treffertest. */
export interface RaumBitmap {
  readonly url: string;
  readonly breite: number;
  readonly hoehe: number;
  /** Bodenpunkt (Auflage) im Bild. */
  readonly boden: readonly [number, number];
  /** Waagrechter Bereich, in dem der Drache den Boden berührt. */
  readonly auflage: readonly [number, number];
  /** Schwerpunkt der Silhouette (waagrecht) im Bild. */
  readonly mitteX: number;
  /** Augenmitte im Bild (Drachen), bei Eiern `null`. */
  readonly auge: readonly [number, number] | null;
  readonly maske: Alphamaske;
  /** Boxtür-Pose: Punkt, an dem der Hals die Türkante kreuzt (Bildpixel), sonst `null`. */
  readonly tuerkante: readonly [number, number] | null;
  /** Boxtür-Pose: Breite des Halses an der Türkante (Bildpixel); `null` beim Platzhalter (verdeckt die ganze Tür). */
  readonly halsBreite: number | null;
}

export interface RaumBildOptionen {
  /** Bühnenpixel je Welteinheit. */
  massstab: number;
  pose?: Pose;
  /** Pixeldichte der Bitmap (Bühnenskala · Gerätedichte, gerundet). */
  dichte: number;
  /** Porträt-Ausschnitt in fester Größe (Bühnenpixel). */
  portraet?: { breite: number; hoehe: number };
  /** Boxtür-Pose (Stall von vorn) in dieser Variante; hat Vorrang vor `pose`. */
  boxtuer?: BoxtuerVariante;
  /** Boxtür-Pose: Höhe der Türkante über dem Boden (Welt-Einheiten); Standard der Darstellung, wenn leer. */
  tuerHoehe?: number;
}

/** Alphamaske in etwa einem Drittel der Auflösung und Schwerpunkt der Silhouette. */
function maskeAus(canvas: HTMLCanvasElement, breite: number): { maske: Alphamaske; mitteX: number } {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = Math.max(1, Math.round(canvas.width / 3)), h = Math.max(1, Math.round(canvas.height / 3));
  const a = new Uint8Array(w * h);
  if (!ctx) return { maske: { w, h, a: a.fill(255) }, mitteX: breite / 2 };
  const daten = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let summe = 0, gewichtet = 0;
  for (let y = 0; y < h; y++) {
    const sy = Math.min(canvas.height - 1, Math.floor((y + 0.5) * 3));
    for (let x = 0; x < w; x++) {
      const sx = Math.min(canvas.width - 1, Math.floor((x + 0.5) * 3));
      const alpha = daten[(sy * canvas.width + sx) * 4 + 3] ?? 0;
      a[y * w + x] = alpha;
      summe += alpha;
      gewichtet += alpha * (x + 0.5);
    }
  }
  return { maske: { w, h, a }, mitteX: summe > 0 ? (gewichtet / summe / w) * breite : breite / 2 };
}

/**
 * Platzhalter für die Boxtür-Pose (falls die Darstellung für ein Aussehen keine Türkante liefert): Waagrechte Mitte und
 * Breite des Halses in der untersten Zeile des Porträt-Ausschnitts (Kopf und oberer Hals). Gewählt wird der deckende
 * Abschnitt, der dem Auge am nächsten liegt (unten können auch Flügel oder Rücken ins Bild ragen).
 */
export function halsAmUnterrand(maske: Alphamaske, breite: number, augeX: number | null): { x: number; breite: number } | null {
  const zeile = maske.h - 1;
  const abschnitte: [number, number][] = [];
  let start = -1;
  for (let x = 0; x <= maske.w; x++) {
    const deckend = x < maske.w && (maske.a[zeile * maske.w + x] ?? 0) > 128;
    if (deckend && start < 0) start = x;
    if (!deckend && start >= 0) {
      abschnitte.push([start, x]);
      start = -1;
    }
  }
  if (!abschnitte.length) return null;
  const skala = breite / maske.w;
  const ziel = augeX ?? breite / 2;
  const [a, b] = abschnitte.reduce((best, s) => (Math.abs(((s[0] + s[1]) / 2) * skala - ziel) < Math.abs(((best[0] + best[1]) / 2) * skala - ziel) ? s : best));
  return { x: ((a + b) / 2) * skala, breite: (b - a) * skala };
}

async function alsRaumBitmap(bild: RaumBild, boxtuer = false): Promise<RaumBitmap> {
  const { maske, mitteX } = maskeAus(bild.canvas, bild.breite);
  const url = await alsBlobUrl(bild.canvas);
  let tuerkante: readonly [number, number] | null = null, halsBreite: number | null = null;
  if (boxtuer && bild.tuerkante) {
    tuerkante = [bild.tuerkante[0], bild.tuerkante[1]];
    halsBreite = bild.halsBreite ?? null;
  } else if (boxtuer) {
    const hals = halsAmUnterrand(maske, bild.breite, bild.auge?.[0] ?? null);
    tuerkante = [hals?.x ?? mitteX, bild.hoehe];
  }
  return {
    url, breite: bild.breite, hoehe: bild.hoehe, boden: [bild.boden[0], bild.boden[1]], auflage: [bild.auflage[0], bild.auflage[1]],
    mitteX, maske, auge: bild.auge ? [bild.auge[0], bild.auge[1]] : null, tuerkante, halsBreite,
  };
}

/**
 * Drache in der Boxtür-Pose der Darstellung: Hals und Kopf über der Halbtür, unten an der Türkante abgeschnitten
 * (`tuerkante`, `halsBreite`). Liefert sie keine Türkante, gilt der Porträt-Ausschnitt als Platzhalter.
 */
function boxtuerBild(r: DrachenRenderer, aussehen: Aussehen, o: RaumBildOptionen): RaumBild {
  const echt = r.bild(aussehen, {
    pose: 'boxtuer', variante: o.boxtuer, massstab: o.massstab, dichte: o.dichte, rand: 2,
    ...(o.tuerHoehe !== undefined ? { tuerHoehe: o.tuerHoehe } : {}),
  });
  if (echt.tuerkante) return echt;
  return r.bild(aussehen, { ausschnitt: 'portraet', pose: 'stehend', massstab: o.massstab, dichte: o.dichte, rand: 0 });
}

const raumBilder = new Cache<RaumBitmap>(160, (b) => URL.revokeObjectURL(b.url));

function raumSchluessel(art: string, daten: unknown, o: RaumBildOptionen): string {
  const p = o.portraet ? `${Math.round(o.portraet.breite)}x${Math.round(o.portraet.hoehe)}` : '';
  const pose = o.boxtuer ? `boxtuer-${o.boxtuer}${o.tuerHoehe !== undefined ? `-${o.tuerHoehe.toFixed(1)}` : ''}` : (o.pose ?? 'stehend');
  return `${art}|${pose}|${o.massstab.toFixed(4)}|${o.dichte}|${p}|${stabilerSchluessel(daten)}`;
}

/** Drache als Bitmap für einen Raum (Pose, Maßstab bzw. Porträt); gleiche Eingaben werden nur einmal gerendert. */
export function drachenRaumBild(aussehen: Aussehen, o: RaumBildOptionen): Promise<RaumBitmap> {
  const kopie = datenKopie(aussehen);
  return raumBilder.holen(raumSchluessel('drache', kopie, o), async () => alsRaumBitmap(await einreihen((r) => (o.portraet
    ? r.bild(kopie, { ausschnitt: 'portraet', passend: o.portraet, fest: true, dichte: o.dichte, rand: 0 })
    : o.boxtuer
      ? boxtuerBild(r, kopie, o)
      : r.bild(kopie, { pose: o.pose ?? 'stehend', massstab: o.massstab, dichte: o.dichte, rand: 2 }))), o.boxtuer !== undefined));
}

export function drachenRaumBildSofort(aussehen: Aussehen, o: RaumBildOptionen): RaumBitmap | undefined {
  return raumBilder.sofort(raumSchluessel('drache', aussehen, o));
}

/** Ei als Bitmap für einen Raum. */
export function eiRaumBild(ei: EiAussehen, o: Omit<RaumBildOptionen, 'pose' | 'portraet'>): Promise<RaumBitmap> {
  const kopie = datenKopie(ei);
  return raumBilder.holen(raumSchluessel('ei', kopie, o), async () => alsRaumBitmap(await einreihen((r) => r.eiBild(kopie, { massstab: o.massstab, dichte: o.dichte, rand: 2 }))));
}

export function eiRaumBildSofort(ei: EiAussehen, o: Omit<RaumBildOptionen, 'pose' | 'portraet'>): RaumBitmap | undefined {
  return raumBilder.sofort(raumSchluessel('ei', ei, o));
}

/** Ei-Bild als URL für Fenster (fest eingepasst). */
export function eiBildUrl(ei: EiAussehen, hoehe: number): Promise<string> {
  return eiRaumBild(ei, { massstab: hoehe / Math.max(20, ei.groesse * 1.25), dichte: Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1)) }).then((b) => b.url);
}

/** Startet das Laden des Renderers (Teile-Bilder, Shader) vorab. */
export function rendererVorladen(): void {
  void standardRenderer().catch(() => {});
}
