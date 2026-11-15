import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/*/test/**/*.test.ts'],
    // Die statistischen Tests des Kerns rechnen einige Sekunden. Läuft daneben eine Browser-Prüfung, reichte die
    // Voreinstellung von 5 s nicht: Sie schlugen an der Uhr fehl, nicht am Ergebnis.
    testTimeout: 30_000,
  },
});
