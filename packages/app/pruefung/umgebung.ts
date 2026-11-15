/**
 * Einstellungen der Browser-Prüfungen aus der Umgebung – an einer Stelle, damit Konfiguration, Einrichtung, Tests und
 * Bericht dasselbe lesen.
 *
 * - `BROWSER`: `chromium` (Standard) oder `firefox` (Kontrolle am Ende einer Roadmap-Phase). WebKit gibt es nicht.
 * - `GRAFIK` (nur Chromium): `auto` (Standard: Grafikkarte, wenn der Browser damit WebGL bekommt, sonst SwiftShader mit
 *   deutlicher Meldung), `gpu` (Grafikkarte über Vulkan/ANGLE, sonst Abbruch: Rechenserver) oder `swiftshader` (WebGL
 *   in Software, CI). Die Einrichtung (`einrichtung.ts`) entscheidet `auto` einmal und reicht das Ergebnis über
 *   `GRAFIK_GEWAEHLT` an die Worker weiter.
 * - `AUSGABE`: gebaute App (sonst baut der Lauf selbst nach `packages/app/dist`). `PORT`: Vorschau-Server.
 * - `ERGEBNIS`: Ordner für Bilder und Prüfberichte (Standard `packages/app/screenshots`, nicht im Repo).
 * - `AUFNAHMEN=1`: Der Durchspieltest macht Fotos zum Ansehen (nur auf Wunsch, App-Regel 11).
 * - `KURZ=1`: gekürzter Durchspieltest (CI mit Software-Rendering): das Spieljahr endet nach dem Sommer.
 * - `BROWSER_PROTOKOLL=1`: Chromium schreibt ein ausführliches Protokoll (`--enable-logging=stderr --v=1`); mit
 *   `DEBUG=pw:browser` landet es in der Ausgabe von Playwright. Nur zur Fehlersuche.
 */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Browser = 'chromium' | 'firefox';
export type Grafik = 'gpu' | 'swiftshader';

export const APP = fileURLToPath(new URL('..', import.meta.url));

function browserAusUmgebung(): Browser {
  const b = process.env['BROWSER'] ?? 'chromium';
  if (b === 'chromium' || b === 'firefox') return b;
  throw new Error(`BROWSER=${b} unbekannt (chromium oder firefox; WebKit wird nicht geprüft)`);
}

export const BROWSER: Browser = browserAusUmgebung();
export const PORT = Number(process.env['PORT'] ?? 4300);
export const BASIS = `http://127.0.0.1:${PORT}`;
export const ERGEBNIS = process.env['ERGEBNIS'] ?? join(APP, 'screenshots');
export const AUFNAHMEN = process.env['AUFNAHMEN'] === '1';
export const KURZ = process.env['KURZ'] === '1';

/** Verlangte Grafik (`auto`, `gpu`, `swiftshader`). */
export function grafikVerlangt(): Grafik | 'auto' {
  const g = process.env['GRAFIK'] || 'auto';
  if (g === 'auto' || g === 'gpu' || g === 'swiftshader') return g;
  throw new Error(`GRAFIK=${g} unbekannt (auto, gpu oder swiftshader)`);
}

/** Grafik, mit der die Worker starten: nach der Einrichtung entschieden, sonst die verlangte (auto → gpu). */
export function grafik(): Grafik {
  const g = process.env['GRAFIK_GEWAEHLT'] ?? grafikVerlangt();
  return g === 'swiftshader' ? 'swiftshader' : 'gpu';
}

/** Schalter für Chromium je Grafik: neuer Headless-Modus (Kanal `chromium`) und Vulkan über ANGLE. */
export const CHROMIUM_SCHALTER: Record<Grafik, string[]> = {
  gpu: ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'],
  swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
};

/** WebGL-Renderer, der auf Software-Rendering hinweist. */
export const SOFTWARE = /SwiftShader|llvmpipe|softpipe|Software/i;

/**
 * Faktor für Zeitgrenzen: Mit Software-Rendering malt die App Drachen und Räume viel langsamer. Die Grenzen sind nur
 * Notbremsen; gewartet wird auf Zustände, nicht auf Zeiten.
 */
export function langsam(): number {
  return BROWSER === 'chromium' && grafik() === 'swiftshader' ? 5 : 1;
}
