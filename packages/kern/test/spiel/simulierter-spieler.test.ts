import { describe, expect, it } from 'vitest';
import { deserialisiere, eigeneDrachen, serialisiere, weiter } from '../../src/index.ts';
import { type Handlung, spiele } from '../../werkzeuge/spieler.ts';

/**
 * Der simulierte Spieler der Langzeit-Probe und der vorbereiteten Spielstände (werkzeuge/spieler.ts) spielt ein Jahr
 * mit der öffentlichen API, ohne dass eine Aktion scheitert; der Stand lässt sich speichern, laden und fortsetzen.
 */
describe('Simulierter Spieler (Werkzeuge)', () => {
  for (const haltung of ['bindung', 'zucht'] as const) {
    it(`${haltung}sorientiert: ein Jahr mit Starts, Zucht und besonderen Tagen; Stand lädt und „Weiter“ geht`, () => {
      const handlungen: Handlung[] = [];
      const s = spiele(2, { haltung, p: 0.55 }, { jahre: 1, schritt: (x) => void handlungen.push(...x.handlungen) });
      expect(s.woche).toBe(24);
      const arten = new Set(handlungen.map((h) => h.art));
      for (const a of ['start', 'tag', 'verpaarung', 'name', 'plan'] as const) expect(arten).toContain(a);
      expect(handlungen.filter((h) => h.start?.selbst).length).toBeGreaterThanOrEqual(6);
      expect(eigeneDrachen(s).every((d) => d.benannt)).toBe(true);
      const geladen = deserialisiere(serialisiere(s));
      expect(geladen).toEqual(s);
      expect(weiter(geladen).stand.woche).toBeGreaterThan(s.woche);
    }, 30000);
  }
});
