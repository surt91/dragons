/**
 * Vite-Konfiguration für die Demo. Wurzel ist das Paket selbst, damit sowohl
 * `npx vite packages/darstellung` (aus dem Repo) als auch `npm run dev` (im Paket) funktionieren.
 * Die Demo liegt unter /demo/; die Startseite leitet dorthin weiter.
 */
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const pfad = (p: string): string => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: pfad('.'),
  base: './',
  build: {
    outDir: pfad('dist'),
    emptyOutDir: true,
    rolldownOptions: {
      input: {
        start: pfad('index.html'),
        demo: pfad('demo/index.html'),
        kiefer: pfad('demo/kiefer.html'),
        kampf: pfad('demo/kampf.html'),
        einheit: pfad('demo/einheit.html'),
      },
    },
  },
});
