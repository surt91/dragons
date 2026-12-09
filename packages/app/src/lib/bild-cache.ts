/**
 * LRU-Cache und kleine Hilfsfunktionen für Drachenbilder und Raum-Bitmaps.
 */
import type { Rechteck } from '@drachen/darstellung';

interface Eintrag<T> {
  versprechen: Promise<T>;
  /** Gesetzt, sobald das Ergebnis vorliegt. */
  wert?: T;
}

/** Einfacher LRU-Cache für asynchrone Ergebnisse; beim Verdrängen wird `freigeben` aufgerufen. */
export class BildCache<T> {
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

/**
 * Reine Datenkopie. Eingaben können Svelte-Proxys aus `$state` sein; die Kopie entkoppelt den
 * Auftrag außerdem von späteren Änderungen. JSON genügt, `Aussehen` besteht nur aus Daten.
 */
export function datenKopie<T>(wert: T): T {
  return JSON.parse(JSON.stringify(wert)) as T;
}

/**
 * PNG des Canvas als Blob-URL. Kodiert sofort (`toDataURL`) statt mit `toBlob`: Chromium kodiert `toBlob` in
 * Leerlaufphasen des Hauptthreads, ein Bildchen im Fenster wartete so hinter den Figuren des Raums (Händler:
 * ≈ 300 ms). Ein PNG ist verlustfrei, die Pixel bleiben gleich.
 */
export function alsBlobUrl(canvas: HTMLCanvasElement): Promise<string> {
  try {
    const text = atob(canvas.toDataURL('image/png').slice('data:image/png;base64,'.length));
    const bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
    return Promise.resolve(URL.createObjectURL(new Blob([bytes], { type: 'image/png' })));
  } catch {
    return Promise.reject(new Error('Bild konnte nicht erzeugt werden'));
  }
}

/** Abbildung Welt → Pixel eines Bildes mit Weltausschnitt `welt` und `massstab` Pixeln je Welt-Einheit. */
export const bildAbbildung = (welt: Pick<Rechteck, 'minX' | 'maxY'>, massstab: number): [number, number, number, number, number, number] =>
  [massstab, 0, 0, -massstab, -welt.minX * massstab, welt.maxY * massstab];
