/**
 * Gerüchte (Spieltest 2, Nr. 30 und 31): Jede Szene, die ein Gerücht bringt, erzählt es im Ergebnis; einem bekannten
 * Gerücht kann man gezielt nachgehen und kommt sicher in die nächste Szene seiner Kette.
 */
import { describe, expect, it } from 'vitest';
import {
  AUSFLUG_SZENEN, GERUECHTE, GERUECHT_IDS, type GeruechtId, type Spielstand, SCHATZSUCHEN, SCHATZSUCHE_IDS, SZENEN_KETTEN, Spielfehler,
  geheGeruechtNach, geruechtBezuege, geruechtSpuren, kettenSzenen, laufenderAusflug, pruefeGeruechtNachgehen, szeneFehlt, szeneMoeglich,
  waehleImAusflug,
} from '../../src/index.ts';
import type { AusflugSzeneDef, AusflugVoraussetzung } from '../../src/spiel/daten/ausfluege.ts';
import { fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

/** Gestüt mit einem erwachsenen, reitbaren Drachen (Bindung „Verbunden“). */
function gestuet(seed = 1) {
  const s0 = reich(leeresGestuet(seed));
  const a = fuegeTierHinzu(s0, { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { bindung: 60, rufname: 'Asche' } });
  return { s: a.stand, a: a.id };
}

/** Erfüllt Voraussetzungen im Stand der Ausflüge (Gerücht gehört, Gegenstand da, Szene erlebt und abgeschlossen). */
function mitErfuellt(s: Spielstand, liste: readonly AusflugVoraussetzung[] | undefined, drachenId: string): Spielstand {
  let a = s.ausfluege;
  for (const v of liste ?? []) {
    switch (v.art) {
      case 'geruecht': a = { ...a, geruechte: [...new Set([...a.geruechte, v.geruecht])] }; break;
      case 'gegenstand': a = { ...a, gegenstaende: [...new Set([...a.gegenstaende, v.gegenstand])] }; break;
      case 'erlebt': case 'abgeschlossen':
        a = { ...a, erlebt: { ...a.erlebt, [v.szene]: { anzahl: 1, ersteWoche: s.woche, ersterDrache: drachenId, gewaehlt: [0], abgeschlossen: s.woche } } };
        break;
      default: return v satisfies never;
    }
  }
  return { ...s, ausfluege: a };
}

function inSzene(s: Spielstand, drachenId: string, def: AusflugSzeneDef): Spielstand {
  return { ...s, zuwendung: { ...s.zuwendung, ausflug: { drachenId, ziel: def.ziel, szene: def.id, woche: s.woche } } };
}

describe('Nr. 30: Wer ein Gerücht hört, liest es im Ergebnis', () => {
  const mitGeruecht = AUSFLUG_SZENEN.flatMap((def) => def.wahl.flatMap((w, i) => (w.ergebnis.geruecht && !w.probe && !w.oeffnetDurch ? [{ def, i, g: w.ergebnis.geruecht }] : [])));

  it('jedes Gerücht aus einer Szene kommt dort mit seinem Text im Ergebnis; schon bekannt, steht es nicht noch einmal da', () => {
    expect(mitGeruecht.length).toBeGreaterThanOrEqual(10);
    const { s: s0, a } = gestuet();
    for (const { def, i, g } of mitGeruecht) {
      let s = mitErfuellt(s0, def.voraussetzungen, a);
      s = mitErfuellt(s, def.wahl[i]!.voraussetzungen, a);
      s = inSzene(s, a, def);
      const neu = waehleImAusflug(s, i).ergebnis;
      expect(neu.geruecht, `${def.id}, Wahl ${i}`).toBe(GERUECHTE[g].text);
      const bekannt = waehleImAusflug({ ...s, ausfluege: { ...s.ausfluege, geruechte: [...s.ausfluege.geruechte, g] } }, i).ergebnis;
      expect(bekannt.geruecht).toBeNull();
    }
  });

  it('die Mosaik-Szene erzählt selbst vom Helm des Drachenreiters', () => {
    const mosaik = AUSFLUG_SZENEN.find((x) => x.id === 'ruinen-mosaik')!;
    for (const w of mosaik.wahl) {
      expect(w.ergebnis.geruecht).toBe('drachenreiter');
      expect(w.ergebnis.text).toMatch(/Helm des letzten Drachenreiters/);
    }
  });
});

describe('Nr. 31: einem Gerücht nachgehen', () => {
  const ankuendigend = new Set<GeruechtId>(SCHATZSUCHE_IDS.map((id) => SCHATZSUCHEN[id].geruecht));

  it('ohne Gerücht keine Spur; mit Gerücht genau eine je ankündigendem Gerücht, am Ziel der nächsten Szene', () => {
    const { s, a } = gestuet();
    expect(geruechtSpuren(s, a)).toEqual([]);
    const alle = { ...s, ausfluege: { ...s.ausfluege, geruechte: [...GERUECHT_IDS] } };
    const spuren = geruechtSpuren(alle, a);
    expect(new Set(spuren.map((x) => x.geruecht))).toEqual(ankuendigend);
    for (const sp of spuren) {
      const erster = SCHATZSUCHE_IDS.map((id) => SCHATZSUCHEN[id]).find((d) => d.geruecht === sp.geruecht)!.schritte[0]!;
      expect(sp.ziel).toBe(erster.ziel);
      expect(sp.text).toBe(GERUECHTE[sp.geruecht].text);
    }
    // Die Krone der Nebelinseln geht zuerst am Wolkenkamm weiter.
    expect(spuren.find((x) => x.geruecht === 'steinkreis')?.ziel).toBe('wolkenkamm');
  });

  it('Hinweise der Karte und Gerüchte zu Expeditionen sind keine Spur, mit Grund', () => {
    const { s, a } = gestuet();
    const alle = { ...s, ausfluege: { ...s.ausfluege, geruechte: [...GERUECHT_IDS] } };
    for (const g of GERUECHT_IDS.filter((x) => !ankuendigend.has(x))) {
      expect(pruefeGeruechtNachgehen(alle, a, g), g).not.toBeNull();
      expect(geruechtBezuege(g)).toHaveLength(1);
    }
  });

  it('führt sicher in die nächste Szene, auch wenn am Ziel eine andere Szene Vorrang hat (über viele Seeds)', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { s: s0, a } = gestuet(seed);
      // In den Ruinen warten der Burgkeller (Helm) und die eiserne Truhe (Schlüssel von der Werkbank).
      const s = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: ['drachenreiter' as const], gegenstaende: ['laterne' as const, 'ruinenschluessel' as const] } };
      expect(pruefeGeruechtNachgehen(s, a, 'drachenreiter')).toBeNull();
      const r = geheGeruechtNach(s, a, 'drachenreiter');
      expect(r.szene.szeneId).toBe('reiter-keller');
      expect(laufenderAusflug(r.stand)?.szeneId).toBe('reiter-keller');
      // Verbraucht den Tag wie ein Ausflug.
      expect(() => geheGeruechtNach(r.stand, a, 'drachenreiter')).toThrow(Spielfehler);
    }
  });

  it('nennt fehlende Ausrüstung, und nach dem letzten Schritt ist das Gerücht erledigt', () => {
    const { s: s0, a } = gestuet();
    const s = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: ['drachenreiter' as const] } };
    expect(pruefeGeruechtNachgehen(s, a, 'drachenreiter')).toBe('Dafür fehlt euch: Laterne.');
    expect(geruechtSpuren(s, a).find((x) => x.geruecht === 'drachenreiter')?.grund).toBe('Dafür fehlt euch: Laterne.');
    expect(() => geheGeruechtNach(s, a, 'drachenreiter')).toThrow(Spielfehler);
    const fertig = mitErfuellt(s, SCHATZSUCHEN.drachenreiter.schritte.map((x) => ({ art: 'abgeschlossen', szene: x.id })), a);
    expect(geruechtSpuren(fertig, a).some((x) => x.geruecht === 'drachenreiter')).toBe(false);
    expect(pruefeGeruechtNachgehen(fertig, a, 'drachenreiter')).not.toBeNull();
  });

  it('ein Ziel nur im Flug: der Grund des Ausflugs', () => {
    const { s: s0, a } = gestuet();
    const jung = { ...s0, drachen: { ...s0.drachen, [a]: { ...s0.drachen[a]!, bindung: 0 } } };
    const s = { ...jung, ausfluege: { ...jung.ausfluege, geruechte: ['steinkreis' as const], gegenstaende: ['proviant' as const] } };
    expect(pruefeGeruechtNachgehen(s, a, 'steinkreis')).toMatch(/^Nur im Flug/);
  });

  it('szeneFehlt ist die genaue Umkehrung von szeneMoeglich und wirft alternative Wahlen nicht zusammen', () => {
    const basis = AUSFLUG_SZENEN[0]!;
    const [w0, w1] = basis.wahl;
    // Szene verlangt Seil; Wahl 0 verlangt Laterne, Wahl 1 nichts → es fehlt nur das Seil, nicht die Laterne.
    const szeneMitFreierWahl: AusflugSzeneDef = {
      ...basis, id: 'test-szene-seil',
      voraussetzungen: [{ art: 'gegenstand', gegenstand: 'seil' }],
      wahl: [{ ...w0, voraussetzungen: [{ art: 'gegenstand', gegenstand: 'laterne' }] }, w1],
    };
    const leer = { erlebt: {}, geruechte: [], gegenstaende: [] };
    expect(szeneMoeglich(szeneMitFreierWahl, leer)).toBe(false);
    expect(szeneFehlt(szeneMitFreierWahl, leer)).toBe('Dafür fehlt euch: Seil.');
    const mitSeil = { ...leer, gegenstaende: ['seil' as const] };
    expect(szeneMoeglich(szeneMitFreierWahl, mitSeil)).toBe(true);
    expect(szeneFehlt(szeneMitFreierWahl, mitSeil)).toBeNull();
    // Zwei alternative Wahlen mit unterschiedlicher Ausrüstung → nennt nur die knappere Wahl, nicht beide zusammen.
    const alternativ: AusflugSzeneDef = {
      ...basis, id: 'test-alternativ', voraussetzungen: undefined,
      wahl: [
        { ...w0, voraussetzungen: [{ art: 'gegenstand', gegenstand: 'laterne' }, { art: 'gegenstand', gegenstand: 'spaten' }] },
        { ...w1, voraussetzungen: [{ art: 'gegenstand', gegenstand: 'seil' }] },
      ],
    };
    expect(szeneFehlt(alternativ, leer)).toBe('Dafür fehlt euch: Seil.');
    expect(szeneFehlt(alternativ, mitSeil)).toBeNull();
    // Abgeschlossene Szene: nicht möglich und nicht null.
    const fertig = { ...mitSeil, erlebt: { 'test-alternativ': { anzahl: 1, ersteWoche: 0, ersterDrache: 'D1', gewaehlt: [1], abgeschlossen: 0 } } };
    expect(szeneMoeglich(alternativ, fertig)).toBe(false);
    expect(szeneFehlt(alternativ, fertig)).not.toBeNull();
    // Gemeinsame Ketten-Daten liefern alle Schritte in Reihenfolge.
    for (const id of SCHATZSUCHE_IDS) {
      expect(kettenSzenen({ art: 'schatzsuche', id }).map((x) => x.id)).toEqual(SCHATZSUCHEN[id].schritte.map((x) => x.id));
    }
    expect(SZENEN_KETTEN.filter((k) => k.art === 'schatzsuche')).toHaveLength(SCHATZSUCHE_IDS.length);
  });
});
