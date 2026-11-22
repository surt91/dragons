import { describe, expect, it, vi } from 'vitest';
import type { AbenteuerDef } from '../../src/spiel/daten/abenteuerketten.ts';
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

  it('spielt Abenteuer mit Folgeszenen (amSelbenTag), kauft fehlende Ausrüstung nach ID und wählt abschließende Wahl aus den Daten', async () => {
    const testAbenteuer: Record<string, AbenteuerDef> = {
      folgetest: {
        name: 'Der Folgetest', ziel: 'wald', geruecht: 'gletscher',
        stationen: [
          {
            id: 'ft-1', ziel: 'wald', titel: 'Erste Station', text: '{name} bricht auf.', braucht: ['laterne'],
            wahl: [
              { text: 'Rasten', ergebnis: { text: 'Gerastet.', bindung: 1 } },
              { text: 'Weitergehen', ergebnis: { text: 'Weiter.', bindung: 1, schliesstAb: true } },
              { text: 'Zurückschauen', ergebnis: { text: 'Geschaut.', stimmung: 1 } },
            ],
          },
          {
            id: 'ft-2', ziel: 'wald', titel: 'Zweite Station', text: '{name} folgt der Spur.', amSelbenTag: true,
            wahl: [
              { text: 'Zögern', ergebnis: { text: 'Gezögert.', bindung: 0.5 } },
              { text: 'Abwarten', ergebnis: { text: 'Abgewartet.', stimmung: 1 } },
              { text: 'Durchgehen', ergebnis: { text: 'Durch.', bindung: 1, schliesstAb: true } },
            ],
          },
          {
            id: 'ft-3', ziel: 'wald', titel: 'Dritte Station', text: '{name} erreicht das Ziel.', amSelbenTag: true,
            wahl: [
              { text: 'Umkehren', ergebnis: { text: 'Umgekehrt.', stimmung: 1 } },
              { text: 'Abschließen', ergebnis: { text: 'Geschafft.', bindung: 2, gold: 15, schliesstAb: true } },
            ],
          },
        ],
      },
    };
    vi.resetModules();
    vi.doMock('../../src/spiel/daten/abenteuerketten.ts', async (original) => {
      const echt = await original<typeof import('../../src/spiel/daten/abenteuerketten.ts')>();
      return { ...echt, ABENTEUER: testAbenteuer, ABENTEUER_IDS: Object.keys(testAbenteuer), abenteuerDef: (id: string) => testAbenteuer[id] };
    });
    try {
      const kern = await import('../../src/index.ts');
      const { erzeugeSpieler } = await import('../../werkzeuge/spieler.ts');
      const basis = kern.neuesSpiel(3);
      // Letzte Woche der Jahreszeit (kein Festtag), genug Geld für die Laterne, Gerücht des Abenteuers bekannt.
      const s = {
        ...basis,
        woche: 5,
        gestuet: { ...basis.gestuet, geld: 2000 },
        ausfluege: { ...basis.ausfluege, geruechte: ['gletscher' as const] },
      };
      const spieler = erzeugeSpieler({ haltung: 'bindung', p: 0.55 }, 3);
      const z = spieler.zug(s, []);
      expect(z.stand.ausfluege.gegenstaende).toContain('laterne');
      expect(kern.laufenderAusflug(z.stand)).toBeNull();
      for (const id of ['ft-1', 'ft-2', 'ft-3']) {
        expect(z.stand.ausfluege.erlebt[id]?.abgeschlossen, id).toBeDefined();
      }
      expect(kern.weiter(z.stand).stand.woche).toBeGreaterThan(z.stand.woche);
    } finally {
      vi.doUnmock('../../src/spiel/daten/abenteuerketten.ts');
      vi.resetModules();
    }
  });
});
