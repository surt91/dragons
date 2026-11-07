/**
 * Vite-Konfiguration nur für den Drachen-Export dieses Spikes (drachen/index.html).
 * Die Pakete @drachen/kern und @drachen/darstellung werden über die Workspace-Verknüpfungen in
 * node_modules aufgelöst; fs.allow öffnet dafür das Projektwurzelverzeichnis.
 */
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const pfad = (p: string): string => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: pfad('.'),
  server: { fs: { allow: [pfad('../../../..')] }, strictPort: true },
});
