/**
 * Drachenbilder: ein geteilter WebGL-Renderer für die ganze App, eine Warteschlange und ein Ergebnis-Cache.
 *
 * - Es gibt genau einen WebGL2-Kontext (`standardRenderer()` der Darstellung); Browser erlauben nur wenige.
 * - Aufträge werden nacheinander abgearbeitet, mit kurzer Pause dazwischen, damit die Oberfläche
 *   flüssig bleibt, auch wenn eine Seite viele Drachen zeigt.
 * - Das Rendern ist deterministisch (gleiches Aussehen → gleiches Bild). Deshalb lässt sich das
 *   Ergebnis über einen Schlüssel aus Aussehen und Größe zwischenspeichern.
 */
import type { Aussehen, Pose } from '@drachen/kern';
import { type Animation, type DrachenRenderer, standardRenderer } from '@drachen/darstellung';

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

/** Startet das Laden des Renderers (Teile-Bilder, Shader) vorab. */
export function rendererVorladen(): void {
  void standardRenderer().catch(() => {});
}
