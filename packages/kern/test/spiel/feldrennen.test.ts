import { describe, expect, it } from 'vitest';
import { rennlauf } from '../../src/spiel/index.ts';

const KLASSEN = ['flug', 'boden'] as const;
const PROFILE = ['sprint', 'langstrecke', 'bergpass'] as const;
const SEEDS = [77, 154, 231, 308, 385, 462];
const WERTE = { wendigkeit: 40, ausdauer: 40, panzerung: 40 };

/** Sieben gleich starke Gegner: Was sie unterscheidet, kommt allein aus Startplatz und Seed. */
function feld(seed: number, profil: (typeof PROFILE)[number], klasse: (typeof KLASSEN)[number]) {
  const strecke = rennlauf.erzeugeStrecke(seed, profil, 'ohne', klasse, 'mit');
  const fw = rennlauf.fahrwerte(WERTE, 40, klasse);
  const pilot = (i: number, fuehrung: number) => rennlauf.erzeugeGegnerPilot(strecke, fw, fuehrung, seed * 13 + i * 7919, rennlauf.gegnerStartY(strecke, i));
  return { strecke, fw, pilot };
}

describe.each(KLASSEN)('Gegner im Feldrennen (%s)', (klasse) => {
  it('gleich starke Gegner liegen nach dem Start selten übereinander', () => {
    let nah = 0;
    let paare = 0;
    for (const profil of PROFILE) for (const seed of SEEDS) {
      const { strecke, fw, pilot } = feld(seed, profil, klasse);
      const laeufe = Array.from({ length: 7 }, (_, i) => ({ pilot: pilot(i, 0.5), z: rennlauf.startZustand(strecke, fw, rennlauf.gegnerStartY(strecke, i)) }));
      while (laeufe.every((l) => !l.z.fertig)) {
        for (const l of laeufe) l.z = rennlauf.schritt(l.z, l.pilot(l.z), strecke, fw);
        if (laeufe[0]!.z.t < 3) continue;
        for (let a = 0; a < 7; a++) for (let b = 0; b < a; b++) {
          paare++;
          if (Math.hypot(laeufe[a]!.z.x - laeufe[b]!.z.x, laeufe[a]!.z.y - laeufe[b]!.z.y) < 40) nah++;
        }
      }
    }
    expect(nah / paare).toBeLessThan(0.25);
  });

  it('die eigene Bahn kostet kaum Tore oder Stolperer, und die Zeiten bleiben eng beieinander', () => {
    let fehler = 0;
    let laeufe = 0;
    for (const profil of PROFILE) for (const seed of SEEDS) {
      const { strecke, fw, pilot } = feld(seed, profil, klasse);
      const zeiten = Array.from({ length: 7 }, (_, i) => {
        const z = rennlauf.simuliere(strecke, fw, pilot(i, 0.5), rennlauf.gegnerStartY(strecke, i));
        fehler += rennlauf.verpassteTore(z) + z.gestreift.length;
        laeufe++;
        return rennlauf.rennzeit(z);
      });
      expect(Math.max(...zeiten) / Math.min(...zeiten)).toBeLessThan(1.12);
    }
    expect(fehler / laeufe).toBeLessThan(0.1);
  });

  it('bessere Führung macht einen Gegner deutlich schneller', () => {
    for (const profil of PROFILE) for (const seed of SEEDS) {
      const { strecke, fw, pilot } = feld(seed, profil, klasse);
      const zeit = (p: number) => rennlauf.rennzeit(rennlauf.simuliere(strecke, fw, pilot(3, p), rennlauf.gegnerStartY(strecke, 3)));
      expect(zeit(0.6)).toBeLessThan(zeit(0.1));
    }
  });
});
