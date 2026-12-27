import { describe, expect, it } from 'vitest';
import {
  AUSFLUGSZIELE, BESONDERE_TAGE, EXPEDITIONEN, FEST_STUFE, KRAEMER_ANKAUF, NENNUNGSLIMIT, SCHWIERIGKEITEN, type Schwierigkeit, type Spielstand,
  beendeWoche, beginneAusflug, chronik, deserialisiere, festkosten, gegenstandsAngebot, kraemerAnkauf, kraemerGesuch, preisNachGrad, pruefeAusflugswahl,
  pruefeFundverkauf, serialisiere, stellwerte, verkaufeFunde, waehleImAusflug,
} from '../../src/index.ts';
import type { AusflugszielId } from '../../src/spiel/daten/ausfluege.ts';
import { GEGENSTAND_IDS } from '../../src/spiel/daten/abenteuer.ts';
import { KRAEMER_WAREN, KRAEMER_ZIELE } from '../../src/spiel/daten/kraemer.ts';
import { mitKraemerfund } from '../../src/spiel/kraemer.ts';
import { fuegeTierHinzu, leeresGestuet, tiefFrieren } from './hilfen.ts';

const SEEDS = [1, 2, 3, 7, 42, 99];
const JAHRESZEIT = 6;

function gestuet(seed: number): { s: Spielstand; id: string } {
  const r = fuegeTierHinzu(leeresGestuet(seed), { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { bindung: 30, rufname: 'Asche' } });
  return { s: r.stand, id: r.id };
}

/** Ein ganzer Ausflug mit der ersten möglichen Wahl, samt Folgeszenen; alle Wirkungen. */
function ausflug(s0: Spielstand, id: string, ziel: AusflugszielId): { s: Spielstand; wirkungen: string[] } {
  let s = beginneAusflug(s0, id, ziel).stand;
  const wirkungen: string[] = [];
  while (s.zuwendung.ausflug) {
    const wahl = [0, 1, 2, 3].find((w) => pruefeAusflugswahl(s, w) === null)!;
    const r = waehleImAusflug(s, wahl);
    s = r.stand;
    wirkungen.push(...r.ergebnis.wirkungen);
  }
  return { s, wirkungen };
}

/** Bringt in dieser Jahreszeit alles mit, was Kaspar nimmt. */
function sammle(s: Spielstand): Spielstand {
  return Array.from({ length: 5 }).reduce<Spielstand>((x) => mitKraemerfund(x, kraemerGesuch(x).ziel).stand, s);
}

describe('Gesuch', () => {
  it('nennt nur Ziele, die jeder Drache zu Fuß erreicht', () => {
    for (const z of KRAEMER_ZIELE) expect(AUSFLUGSZIELE[z]).toMatchObject({ reiten: false, amHof: false });
    const namen = Object.values(KRAEMER_WAREN).flatMap((x) => Object.values(x).map((w) => w.name));
    expect(new Set(namen).size).toBe(16);
  });

  it('jedes Jahr kommt jeder Ort dran, vier Jahre lang keine Ware zweimal, und es hängt nur an Weltsamen und Jahreszeit', () => {
    for (const seed of SEEDS) {
      const s = leeresGestuet(seed);
      const alle = Array.from({ length: 16 }, (_, i) => kraemerGesuch({ ...s, woche: i * JAHRESZEIT }));
      expect(new Set(alle.map((g) => g.name)).size).toBe(16);
      for (let j = 0; j < 4; j++) expect(new Set(alle.slice(4 * j, 4 * j + 4).map((g) => g.ziel)).size).toBe(4);
      for (let w = 0; w < JAHRESZEIT; w++) expect(kraemerGesuch({ ...s, woche: w }).name).toBe(alle[0]!.name);
    }
  });
});

describe('Mitbringen', () => {
  it('jeder Ausflug an den gesuchten Ort bringt genau eine Portion bis zur Grenze, andere Orte nichts', () => {
    for (const seed of SEEDS) {
      const { s, id } = gestuet(seed);
      const { ziel, portion } = kraemerGesuch(s);
      let x = s;
      for (let n = 1; n <= BESONDERE_TAGE.jeJahreszeit; n++) {
        const r = ausflug(x, id, ziel);
        x = r.s;
        expect(r.wirkungen.filter((w) => w.includes(portion))).toHaveLength(n <= KRAEMER_ANKAUF.jeJahreszeit ? 1 : 0);
        expect(kraemerGesuch(x).gefunden).toBe(Math.min(n, KRAEMER_ANKAUF.jeJahreszeit));
      }
      expect(ausflug(s, id, KRAEMER_ZIELE.find((z) => z !== ziel)!).s.kraemer).toBeUndefined();
    }
    expect(KRAEMER_ANKAUF.jeJahreszeit).toBeLessThan(BESONDERE_TAGE.jeJahreszeit);
  });

  it('die Ware bleibt eine Jahreszeit lang verkäuflich, die Liste wächst nicht', () => {
    const s = sammle(leeresGestuet(3));
    expect(kraemerAnkauf({ ...s, woche: 2 * JAHRESZEIT - 1 })).toEqual(kraemerAnkauf(s));
    expect(kraemerAnkauf({ ...s, woche: 2 * JAHRESZEIT }).posten).toEqual([]);
    let x = s;
    for (let i = 1; i < 12; i++) {
      x = sammle({ ...x, woche: i * JAHRESZEIT });
      expect(x.kraemer!.length).toBe(2);
      expect(kraemerAnkauf(x).posten).toHaveLength(2);
    }
  });
});

describe('Verkauf', () => {
  it('ohne Ware geht nichts; danach ist alles verkauft, und mehr nimmt Kaspar in dieser Jahreszeit nicht', () => {
    const leer = leeresGestuet(5);
    expect(pruefeFundverkauf(leer)).toMatch(/nichts für Kaspar/);
    expect(() => verkaufeFunde(leer)).toThrow();
    const s = tiefFrieren(sammle(leer));
    const danach = verkaufeFunde(s);
    expect(danach.gestuet.geld - s.gestuet.geld).toBe(KRAEMER_ANKAUF.preis * KRAEMER_ANKAUF.jeJahreszeit);
    expect(pruefeFundverkauf(danach)).not.toBeNull();
    expect(sammle(danach)).toEqual(danach);
    // Zwischendurch verkauft: Die Grenze zählt weiter.
    const eine = verkaufeFunde(mitKraemerfund(leer, kraemerGesuch(leer).ziel).stand);
    expect(kraemerAnkauf(sammle(eine)).erloes).toBe(KRAEMER_ANKAUF.preis * (KRAEMER_ANKAUF.jeJahreszeit - 1));
  });

  it('ändert nur Gold und die Ware: Gegenstände, Fundstücke, Hort, Werkbank, Expeditionen und Chronik bleiben', () => {
    for (const seed of SEEDS) {
      const { s: s0, id } = gestuet(seed);
      const erlebt = ausflug(s0, id, kraemerGesuch(s0).ziel).s;
      // Mit jedem Schlüssel für Szenen, Rezepte und Expeditionen im Besitz: Keiner davon geht mit dem Verkauf weg.
      const s = { ...erlebt, woche: 4 * JAHRESZEIT + 1, ausfluege: { ...erlebt.ausfluege, gegenstaende: GEGENSTAND_IDS } };
      const x = sammle(s);
      const danach = verkaufeFunde(x);
      expect({ ...danach, gestuet: { ...danach.gestuet, geld: 0 }, kraemer: [] }).toEqual({ ...x, gestuet: { ...x.gestuet, geld: 0 }, kraemer: [] });
      expect(chronik(danach, 1)).toEqual(chronik(x, 1));
    }
  });

  it('Kaspar kauft nichts an, was er verkauft: kein Gewinn durch Kaufen und Verkaufen auf jedem Grad', () => {
    const waren = new Set<string>(Object.values(KRAEMER_WAREN).flatMap((x) => Object.values(x).map((w) => w.name)));
    for (const schwierigkeit of Object.keys(SCHWIERIGKEITEN) as Schwierigkeit[]) {
      const s = { ...leeresGestuet(1), schwierigkeit };
      for (const g of gegenstandsAngebot(s)) expect(waren.has(g.name)).toBe(false);
      expect(kraemerGesuch(s).preis).toBe(KRAEMER_ANKAUF.preis);
    }
  });

  it('der Erlös eines Spieljahrs bleibt klein gegenüber Hoffest und Wildfang-Reisen', () => {
    // Bestes Jahr: Die Funde des letzten Winters liegen noch bereit, dann wird jede Jahreszeit voll verkauft.
    let s = sammle({ ...leeresGestuet(2), woche: 3 * JAHRESZEIT });
    const vorher = s.gestuet.geld;
    for (let i = 4; i < 8; i++) s = verkaufeFunde(sammle({ ...s, woche: i * JAHRESZEIT }));
    const jahr = s.gestuet.geld - vorher;
    expect(jahr).toBe(5 * KRAEMER_ANKAUF.jeJahreszeit * KRAEMER_ANKAUF.preis);
    const reise = Math.min(...Object.values(EXPEDITIONEN).filter((e) => 'wiederholbar' in e && e.wiederholbar).map((e) => e.kosten));
    for (const schwierigkeit of Object.keys(SCHWIERIGKEITEN) as Schwierigkeit[]) {
      const fest = festkosten({ schwierigkeit }, 'klein', 1).gesamt - NENNUNGSLIMIT * Math.max(...FEST_STUFE.klein.preisgeld);
      expect(jahr, schwierigkeit).toBeLessThan(fest);
      expect(jahr, schwierigkeit).toBeLessThanOrEqual(preisNachGrad(stellwerte({ schwierigkeit }), reise) / 4);
    }
  });
});

it('ein Stand ohne das Feld lädt und spielt weiter; mit ihm kommt er unverändert zurück', () => {
  const alt = deserialisiere(serialisiere(leeresGestuet(4)));
  expect(alt.kraemer).toBeUndefined();
  expect(kraemerGesuch(alt).gefunden).toBe(0);
  expect(beendeWoche(alt).stand.kraemer).toBeUndefined();
  const neu = verkaufeFunde(sammle(alt));
  expect(deserialisiere(serialisiere(neu))).toEqual(neu);
});
