/**
 * Dateiliste und Ablage für das Spiel ohne Netz (ADR 0069). Ohne Browser-Zugriff: Der Build (`werkzeuge/offline-plugin.ts`),
 * die App (`dienst.ts`, `herunterladen.svelte.ts`) und die Tests benutzen dieselben Namen.
 */

/** Dateien mit Hash im Namen, über alle Fassungen hinweg. Der Vorsatz gehört dem Spiel: Auf GitHub Pages teilen sich mehrere Seiten die Ablage. */
export const DATEIEN_ABLAGE = 'drachen-dateien';
/** Je Fassung eine Ablage für das, was keinen Hash im Namen trägt (index.html, Manifest, Symbole, Dateiliste). */
export const SEITE_VORSATZ = 'drachen-seite-';
export const DATEILISTE = 'dateien.json';
export const DIENST = 'sw.js';

/** Was der Spieler herunterladen kann; das Übrige (Skripte, Stile, Schriften) legt der Service Worker von selbst ab. */
export const PAKETE = ['bilder', 'stimmen', 'musik'] as const;
export type Paket = (typeof PAKETE)[number];

/** Datei und ihre Größe in Bytes. */
export type DateiMitGroesse = readonly [name: string, bytes: number];
export type Dateiliste = Readonly<Record<'start' | Paket, readonly DateiMitGroesse[]>>;

/** Zu welchem Teil eine Datei des Builds gehört; `null`: ohne Hash im Namen oder nicht für unterwegs. Unbekanntes ist ein Fehler. */
export function teilVon(name: string): keyof Dateiliste | null {
  if (!name.startsWith('assets/')) return null;
  if (/\.(js|css|woff2)$/.test(name)) return 'start';
  // Sourcemaps gibt es nur im Messbuild (werkzeuge/leistung/bauen.sh)
  if (name.endsWith('.map')) return null;
  if (/\.(webp|png)$/.test(name)) return 'bilder';
  if (name.startsWith('assets/musik-') && name.endsWith('.opus')) return 'musik';
  if (name.endsWith('.opus')) return 'stimmen';
  throw new Error(`Offline-Liste: ${name} hat eine unbekannte Dateiart (src/lib/offline/ablage.ts, teilVon).`);
}

export function dateiliste(dateien: Iterable<DateiMitGroesse>): Dateiliste {
  const liste: Record<keyof Dateiliste, DateiMitGroesse[]> = { start: [], bilder: [], stimmen: [], musik: [] };
  for (const d of dateien) {
    const teil = teilVon(d[0]);
    if (teil) liste[teil].push(d);
  }
  return liste;
}

export interface Paketstand {
  readonly fehlt: readonly DateiMitGroesse[];
  readonly fehltBytes: number;
}

export function paketstand(paket: readonly DateiMitGroesse[], vorhanden: ReadonlySet<string>): Paketstand {
  const fehlt = paket.filter(([name]) => !vorhanden.has(name));
  return { fehlt, fehltBytes: fehlt.reduce((s, [, bytes]) => s + bytes, 0) };
}
