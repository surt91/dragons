import { describe, expect, it } from 'vitest';
import { eckKasten, waehleEcke } from '../src/lib/komponenten/meldungsplatz.ts';

const lage = { breite: 1280, hoehe: 720, rand: 16, randUnten: 88, w: 416, h: 140 };

describe('Platz der Meldungen', () => {
  it('liegt in den Ecken der Sicht, unten über der Leiste', () => {
    expect(eckKasten('unten-rechts', lage)).toEqual({ links: 848, oben: 492, rechts: 1264, unten: 632 });
    expect(eckKasten('oben-links', lage)).toEqual({ links: 16, oben: 16, rechts: 432, unten: 156 });
  });

  it('bleibt unten rechts, solange dort nichts Bedienbares liegt', () => {
    expect(waehleEcke(lage, [{ links: 0, oben: 0, rechts: 100, unten: 100 }], [], 'unten-rechts')).toBe('unten-rechts');
  });

  it('weicht einem Knopf im Fensterfuß aus, bevorzugt eine Ecke außerhalb des Fensters', () => {
    const knopf = { links: 1000, oben: 560, rechts: 1120, unten: 600 };
    const fenster = { links: 40, oben: 20, rechts: 1240, unten: 640 };
    // oben rechts läge das Schließen-Kreuz; unten links ist frei, aber im Fenster wie alle Ecken
    const kreuz = { links: 1200, oben: 10, rechts: 1236, unten: 46 };
    expect(waehleEcke(lage, [knopf, kreuz], [fenster], 'unten-rechts')).toBe('oben-links');
  });

  it('nimmt die Ecke mit der kleinsten verdeckten Fläche, wenn keine frei ist', () => {
    const ueberall = [
      { links: 840, oben: 480, rechts: 1270, unten: 640 },
      { links: 840, oben: 10, rechts: 1270, unten: 160 },
      { links: 10, oben: 10, rechts: 440, unten: 160 },
      { links: 400, oben: 600, rechts: 440, unten: 632 },
    ];
    expect(waehleEcke(lage, ueberall, [], 'unten-rechts')).toBe('unten-links');
  });
});
