/**
 * Vite-Konfiguration der Spiel-App. Wurzel ist das Paket selbst, damit sowohl
 * `npm run -w packages/app dev` (aus dem Repo) als auch `npm run dev` (im Paket) funktionieren.
 *
 * `base: './'`: relative Pfade, damit der Build ohne Server-Konfiguration auch in
 * einem Unterverzeichnis läuft. Die Navigation arbeitet deshalb mit Hash-Routen (`#/gestuet`).
 * Die Teile der Darstellung (`assets/teile/`, `new URL(…, import.meta.url)`) übernimmt Vite als Assets.
 */
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

const pfad = (p: string): string => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: pfad('.'),
  base: './',
  plugins: [svelte()],
  build: {
    outDir: pfad('dist'),
    emptyOutDir: true,
    target: 'es2023',
  },
  server: { port: 5180 },
  preview: { port: 4180 },
});
