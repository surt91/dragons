/**
 * Vite-Konfiguration des Spikes. Wurzel ist dieser Ordner; gelesen wird aus packages/darstellung und packages/kern.
 * Der Zwischenspeicher liegt außerhalb des Projekts, damit der Spike keine Dateien anderer Pakete berührt.
 */
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from 'vite';

const pfad = (p: string): string => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: pfad('.'),
  base: './',
  cacheDir: join(tmpdir(), 'vite-papierdrache'),
  server: { fs: { allow: [pfad('../../..')] } },
});
