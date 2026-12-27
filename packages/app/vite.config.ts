/**
 * Vite-Konfiguration der Spiel-App. Wurzel ist das Paket selbst, damit sowohl
 * `npm run -w packages/app dev` (aus dem Repo) als auch `npm run dev` (im Paket) funktionieren.
 *
 * `base: './'`: relative Pfade, damit der Build ohne Server-Konfiguration auch in
 * einem Unterverzeichnis läuft. Die Navigation arbeitet deshalb mit Hash-Routen (`#/gestuet`).
 * Die Teile der Darstellung (`assets/teile/`, `new URL(…, import.meta.url)`) übernimmt Vite als Assets.
 *
 * `dateigroessen`: Bytes jeder ausgelieferten Datei als JSON in index.html – der Ladebalken (src/lib/vorladen/)
 * gewichtet damit nach Bytes, ohne dass eine Liste von Hand gepflegt wird. Sprachaufnahmen fehlen darin: Sie laden
 * nie vor, und ihre fast tausend Einträge machten nur die Seite schwer.
 *
 * `assetsInlineLimit`: Raumbilder (`src/raeume/bilder/`) bettet Vite nicht als Daten-URL in den Hauptchunk ein, auch
 * kleine nicht. Sie laden über das Vorladen nach Bedarf; eingebettet lagen sie alle beim Start im Hauptchunk
 * (Leistungsmessung K8, 2026-12-07: 138 Bilder, 316 kB Base64). Ebenso die Sprachaufnahmen (`src/stimmen/`).
 *
 * `VITE_SPIELVERSION`: die Versionsnummer aus package.json, ihrer einzigen Stelle (ADR 0057); das Menü zeigt sie.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { type Plugin, defineConfig } from 'vite';

const pfad = (p: string): string => fileURLToPath(new URL(p, import.meta.url));

const { version } = JSON.parse(readFileSync(pfad('package.json'), 'utf8')) as { version: string };

function dateigroessen(): Plugin {
  return {
    name: 'drachen-dateigroessen',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const groessen: Record<string, number> = {};
        for (const d of Object.values(ctx.bundle)) {
          if (d.fileName.endsWith('.map') || d.fileName.endsWith('.opus')) continue;
          const inhalt = d.type === 'asset' ? d.source : d.code;
          groessen[d.fileName.split('/').pop()!] = typeof inhalt === 'string' ? Buffer.byteLength(inhalt) : inhalt.byteLength;
        }
        return [{ tag: 'script', attrs: { type: 'application/json', id: 'dateigroessen' }, children: JSON.stringify(groessen), injectTo: 'head' }];
      },
    },
  };
}

export default defineConfig({
  root: pfad('.'),
  base: './',
  define: { 'import.meta.env.VITE_SPIELVERSION': JSON.stringify(version) },
  plugins: [svelte(), dateigroessen()],
  build: {
    outDir: pfad('dist'),
    emptyOutDir: true,
    target: 'es2023',
    assetsInlineLimit: (datei) => (datei.includes('/src/raeume/bilder/') || datei.includes('/src/stimmen/') ? false : undefined),
  },
  server: { port: 5180 },
  preview: { port: 4180 },
});
