/**
 * Gerüchte (Spieltest 2, Nr. 30 und 31): Jede Szene, die ein Gerücht bringt, erzählt es im Ergebnis; einem bekannten
 * Gerücht kann man gezielt nachgehen und kommt sicher in die nächste Szene seiner Kette.
 */
import { describe, expect, it } from 'vitest';
import {
  AUSFLUG_SZENEN, GERUECHTE, GERUECHT_IDS, type GeruechtId, type Spielstand, SCHATZSUCHEN, SCHATZSUCHE_IDS, SZENEN_KETTEN, Spielfehler,
  geheGeruechtNach, geruechtBezuege, geruechtSpuren, kettenSzenen, laufenderAusflug, pruefeGeruechtNachgehen, szeneFehlt, szeneMoeglich,
  waehleImAusflug, ABENTEUER_TEXTE, geruechtSperre, lageVon,
} from '../../src/index.ts';
import { waehleSzene } from '../../src/spiel/ausflug.ts';
import { erzeugeZufall } from '../../src/zufall.ts';
import type { AusflugSzeneDef, AusflugVoraussetzung } from '../../src/spiel/daten/ausfluege.ts';
import { BANNSTUECK_REZEPTE } from '../../src/spiel/daten/trophaeenzimmer.ts';
import { fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

/** Gestüt mit einem erwachsenen, reitbaren Drachen (Bindung „Verbunden“). */
function gestuet(seed = 1) {
  const s0 = reich(leeresGestuet(seed));
  const a = fuegeTierHinzu(s0, { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { bindung: 60, rufname: 'Asche' } });
  return { s: a.stand, a: a.id };
}

/**
 * Erfüllt Voraussetzungen im Stand der Ausflüge (Gerücht gehört, Gegenstand da, Szene erlebt und abgeschlossen) und
 * an der Werkbank (gelöste Bannstücke); eine Umkehrung bleibt erfüllt, solange man nichts dafür tut.
 */
function mitErfuellt(s: Spielstand, liste: readonly AusflugVoraussetzung[] | undefined, drachenId: string): Spielstand {
  let a = s.ausfluege;
  let gefertigt = s.werkbank.gefertigt;
  for (const v of liste ?? []) {
    switch (v.art) {
      case 'geruecht': a = { ...a, geruechte: [...new Set([...a.geruechte, v.geruecht])] }; break;
      case 'gegenstand': a = { ...a, gegenstaende: [...new Set([...a.gegenstaende, v.gegenstand])] }; break;
      case 'erlebt': case 'abgeschlossen':
        a = { ...a, erlebt: { ...a.erlebt, [v.szene]: { anzahl: 1, ersteWoche: s.woche, ersterDrache: drachenId, gewaehlt: [0], abgeschlossen: s.woche } } };
        break;
      case 'jahreszeit': case 'nicht': break;
      case 'bannstuecke':
        gefertigt = { ...gefertigt, ...Object.fromEntries(BANNSTUECK_REZEPTE.slice(0, v.mindestens).map((r) => [r, { woche: s.woche }])) };
        break;
      default: return v satisfies never;
    }
  }
  return { ...s, ausfluege: a, werkbank: { ...s.werkbank, gefertigt } };
}

/** Das Gerücht, von dem die Szene selbst erzählt (`erzaehlt`), gilt als gehört: So zählt nur das der Wahl. */
function mitErzaehltem(s: Spielstand, def: AusflugSzeneDef, drachenId: string): Spielstand {
  return mitErfuellt(s, def.erzaehlt ? [{ art: 'geruecht', geruecht: def.erzaehlt }] : [], drachenId);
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
      s = mitErzaehltem(s, def, a);
      s = inSzene(s, a, def);
      const neu = waehleImAusflug(s, i).ergebnis;
      expect(neu.geruechte, `${def.id}, Wahl ${i}`).toEqual([GERUECHTE[g].text]);
      const bekannt = waehleImAusflug({ ...s, ausfluege: { ...s.ausfluege, geruechte: [...s.ausfluege.geruechte, g] } }, i).ergebnis;
      expect(bekannt.geruechte).toEqual([]);
    }
  });

  it('die Mosaik-Szene erzählt selbst vom Helm des Drachenreiters', () => {
    const mosaik = AUSFLUG_SZENEN.find((x) => x.id === 'ruinen-mosaik')!;
    for (const w of mosaik.wahl) {
      expect(w.ergebnis.geruecht).toBe('drachenreiter');
      expect(w.ergebnis.text).toMatch(/Helm des letzten Drachenreiters/);
    }
  });

  it('K10: eine Szene, die selbst von einem Gerücht erzählt, bringt es mit jeder Wahl, vor dem Gerücht der Wahl', () => {
    const erzaehlend = AUSFLUG_SZENEN.filter((x) => x.erzaehlt !== undefined);
    expect(erzaehlend.map((x) => x.id)).toContain('odila-stube');
    const { s: s0, a } = gestuet();
    for (const def of erzaehlend) {
      for (const i of def.wahl.keys()) {
        const w = def.wahl[i]!;
        if (w.probe || w.oeffnetDurch) continue;
        const s = inSzene(mitErfuellt(mitErfuellt(s0, def.voraussetzungen, a), w.voraussetzungen, a), a, def);
        const r = waehleImAusflug(s, i);
        const erwartet = [def.erzaehlt!, ...(w.ergebnis.geruecht ? [w.ergebnis.geruecht] : [])];
        expect(r.ergebnis.geruechte, `${def.id}, Wahl ${i}`).toEqual(erwartet.map((g) => GERUECHTE[g].text));
        expect(r.ergebnis.wirkungen.filter((z) => z.startsWith(ABENTEUER_TEXTE.neuesGeruecht))).toHaveLength(erwartet.length);
        for (const g of erwartet) expect(r.stand.ausfluege.geruechte).toContain(g);
      }
    }
  });

  it('K10: Wer Odila über die Einsiedelei zuerst besucht, hört dort von der Glocke und kann ihr nachgehen', () => {
    const { s: s0, a } = gestuet();
    const einsiedelei = AUSFLUG_SZENEN.find((x) => x.id === 'bergsee-einsiedelei')!;
    let s = waehleImAusflug(inSzene(s0, a, einsiedelei), 1).stand;
    expect(s.ausfluege.geruechte).toContain('odila');
    expect(s.ausfluege.geruechte).not.toContain('glocke');
    s = geheGeruechtNach(s, a, 'odila', 'bergsee').stand;
    expect(s.zuwendung.ausflug?.szene).toBe('odila-pfad');
    s = waehleImAusflug(s, 0).stand;
    expect(s.zuwendung.ausflug?.szene).toBe('odila-stube');
    expect(s.ausfluege.geruechte).not.toContain('glocke');
    s = waehleImAusflug(s, 0).stand;
    expect(s.ausfluege.geruechte).toEqual(expect.arrayContaining(['glocke', 'gruft', 'windharfe']));
    expect(geruechtSperre(s.ausfluege, lageVon(s), 'glocke')).toBeNull();
  });
});

describe('Nr. 31: einem Gerücht nachgehen', () => {
  const ankuendigend = new Set<GeruechtId>(SZENEN_KETTEN.map((k) => k.geruecht));

  it('ohne Gerücht keine Spur; mit Gerücht genau eine je ankündigendem Gerücht, am Ziel der nächsten Szene', () => {
    const { s, a } = gestuet();
    expect(geruechtSpuren(s, a)).toEqual([]);
    const alle = { ...s, ausfluege: { ...s.ausfluege, geruechte: [...GERUECHT_IDS] } };
    const spuren = geruechtSpuren(alle, a);
    expect(new Set(spuren.map((x) => x.geruecht))).toEqual(ankuendigend);
    for (const sp of spuren) {
      // Die Szenen, die nur das Gerücht verlangen (eine, bei einer ungeordneten Gruppe mehrere, C1).
      const ersteZiele = SZENEN_KETTEN.find((k) => k.geruecht === sp.geruecht)!.szenen
        .filter((x) => x.voraussetzungen?.some((v) => v.art === 'geruecht' && v.geruecht === sp.geruecht)).map((x) => x.ziel);
      expect(ersteZiele).toContain(sp.ziel);
      expect(sp.text).toBe(GERUECHTE[sp.geruecht].text);
    }
    expect(spuren.filter((x) => x.geruecht === 'drachenpost').map((x) => x.ziel)).toEqual(['wald', 'bergsee', 'kueste']);
    // Die Krone der Nebelinseln geht zuerst am Wolkenkamm weiter.
    expect(spuren.find((x) => x.geruecht === 'steinkreis')?.ziel).toBe('wolkenkamm');
  });

  it('Hinweise der Karte und Gerüchte zu Expeditionen sind keine Spur, mit Grund', () => {
    const { s, a } = gestuet();
    const alle = { ...s, ausfluege: { ...s.ausfluege, geruechte: [...GERUECHT_IDS] } };
    for (const g of GERUECHT_IDS.filter((x) => !ankuendigend.has(x))) {
      expect(pruefeGeruechtNachgehen(alle, a, g, 'wald'), g).not.toBeNull();
      expect(geruechtBezuege(g)).toHaveLength(1);
    }
  });

  it('führt sicher in die nächste Szene, auch wenn am Ziel eine andere Szene Vorrang hat (über viele Seeds)', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { s: s0, a } = gestuet(seed);
      // In den Ruinen warten der Burgkeller (Helm) und die eiserne Truhe (Schlüssel von der Werkbank).
      const s = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: ['drachenreiter' as const], gegenstaende: ['laterne' as const, 'ruinenschluessel' as const] } };
      expect(pruefeGeruechtNachgehen(s, a, 'drachenreiter', 'ruinen')).toBeNull();
      const r = geheGeruechtNach(s, a, 'drachenreiter', 'ruinen');
      expect(r.szene.szeneId).toBe('reiter-keller');
      expect(laufenderAusflug(r.stand)?.szeneId).toBe('reiter-keller');
      // Verbraucht den Tag wie ein Ausflug.
      expect(() => geheGeruechtNach(r.stand, a, 'drachenreiter', 'ruinen')).toThrow(Spielfehler);
    }
  });

  it('nennt fehlende Ausrüstung, und nach dem letzten Schritt ist das Gerücht erledigt', () => {
    const { s: s0, a } = gestuet();
    const s = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: ['drachenreiter' as const] } };
    expect(pruefeGeruechtNachgehen(s, a, 'drachenreiter', 'ruinen')).toBe('Dafür fehlt euch: Laterne.');
    expect(geruechtSpuren(s, a).find((x) => x.geruecht === 'drachenreiter')?.grund).toBe('Dafür fehlt euch: Laterne.');
    expect(() => geheGeruechtNach(s, a, 'drachenreiter', 'ruinen')).toThrow(Spielfehler);
    const fertig = mitErfuellt(s, SCHATZSUCHEN.drachenreiter.schritte.map((x) => ({ art: 'abgeschlossen', szene: x.id })), a);
    expect(geruechtSpuren(fertig, a).some((x) => x.geruecht === 'drachenreiter')).toBe(false);
    expect(pruefeGeruechtNachgehen(fertig, a, 'drachenreiter', 'ruinen')).not.toBeNull();
  });

  it('ein Ziel nur im Flug: der Grund des Ausflugs', () => {
    const { s: s0, a } = gestuet();
    const jung = { ...s0, drachen: { ...s0.drachen, [a]: { ...s0.drachen[a]!, bindung: 0 } } };
    const s = { ...jung, ausfluege: { ...jung.ausfluege, geruechte: ['steinkreis' as const], gegenstaende: ['proviant' as const] } };
    expect(pruefeGeruechtNachgehen(s, a, 'steinkreis', 'wolkenkamm')).toMatch(/^Nur im Flug/);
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

describe('Spieltest 10, Nr. 18: Gerüchte nur einmal und mit Grund', () => {
  const mitGeruecht = AUSFLUG_SZENEN.flatMap((def) => def.wahl.flatMap((w, i) => (w.ergebnis.geruecht && !w.probe && !w.oeffnetDurch ? [{ def, i, g: w.ergebnis.geruecht }] : [])));
  const istGeruechtZeile = (z: string) => z.startsWith(ABENTEUER_TEXTE.neuesGeruecht);

  it('die Meldung kommt nur mit einem neuen Gerücht: „nachgehen“, wenn die Spur offen ist, sonst mit dem Grund', () => {
    const { s: s0, a } = gestuet();
    const arten = new Set<string>();
    for (const { def, i, g } of mitGeruecht) {
      let s = mitErfuellt(s0, def.voraussetzungen, a);
      s = mitErfuellt(s, def.wahl[i]!.voraussetzungen, a);
      s = mitErzaehltem(s, def, a);
      s = inSzene(s, a, def);
      const r = waehleImAusflug(s, i);
      const zeilen = r.ergebnis.wirkungen.filter(istGeruechtZeile);
      expect(zeilen, `${def.id}, Wahl ${i}`).toHaveLength(1);
      const grund = geruechtSperre(r.stand.ausfluege, lageVon(r.stand), g);
      expect(zeilen[0]).toBe(grund === null ? ABENTEUER_TEXTE.neuesGeruechtSpur : `${ABENTEUER_TEXTE.neuesGeruecht}. ${grund}`);
      // „schon zu Ende“ ist nie der Grund für ein eben gehörtes Gerücht
      expect(grund).not.toBe(ABENTEUER_TEXTE.geruechtErledigt);
      arten.add(grund === null ? 'spur' : grund);
      const bekannt = waehleImAusflug({ ...s, ausfluege: { ...s.ausfluege, geruechte: [...s.ausfluege.geruechte, g] } }, i);
      expect(bekannt.ergebnis.wirkungen.filter(istGeruechtZeile)).toHaveLength(0);
    }
    // Spuren, Hinweise der Karte und Expeditionen kommen vor
    expect(arten).toContain('spur');
    expect(arten).toContain(ABENTEUER_TEXTE.geruechtHinweis);
    expect(arten).toContain(ABENTEUER_TEXTE.geruechtExpedition);
  });

  it('freie Szenen mit einem schon bekannten Gerücht kommen an keinem Ziel mehr (über viele Seeds, D7)', () => {
    const { s: s0, a } = gestuet();
    const frei = AUSFLUG_SZENEN.filter((x) => !x.vorrang && !x.nurUeberSpur && x.wahl.some((w) => w.ergebnis.geruecht || w.misslungen?.geruecht));
    expect(frei.length).toBeGreaterThanOrEqual(10);
    const alleGeruechte = [...new Set(frei.flatMap((x) => x.wahl.flatMap((w) => [w.ergebnis.geruecht, w.misslungen?.geruecht].filter((g) => g !== undefined))))];
    const s: Spielstand = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: alleGeruechte } };
    const d = s.drachen[a]!;
    const ziele = [...new Set(AUSFLUG_SZENEN.map((x) => x.ziel))];
    for (const ziel of ziele) {
      // Jedes Ziel hat mindestens zwei freie Alltagsszenen ohne Gerücht (D7): der Rückfall greift nicht mehr.
      const ohneGeruecht = AUSFLUG_SZENEN.filter((x) => x.ziel === ziel && !x.vorrang && !x.nurUeberSpur && !frei.includes(x) && alleErfuelltFuer(s, x));
      expect(ohneGeruecht.length, `${ziel}: freie Szenen ohne Gerücht`).toBeGreaterThanOrEqual(2);
      for (let seed = 1; seed <= 60; seed++) {
        const gezogen = waehleSzene(s, d, ziel, erzeugeZufall(seed));
        expect(frei.map((x) => x.id), `${ziel}, Seed ${seed}`).not.toContain(gezogen.id);
      }
    }
    // Solange das Gerücht neu ist, sind sie möglich
    expect(frei.filter((x) => alleErfuelltFuer(s0, x)).length).toBeGreaterThan(0);
  });

  it('keine Station kündigt ihre eigene Kette an (das Gerücht kommt immer von außen)', () => {
    for (const k of SZENEN_KETTEN) {
      for (const sz of k.szenen) {
        for (const w of sz.wahl) expect(w.ergebnis.geruecht, `${sz.id} kündigt die eigene Kette an`).not.toBe(k.geruecht);
      }
    }
  });
});

function alleErfuelltFuer(s: Spielstand, def: AusflugSzeneDef): boolean {
  return szeneMoeglich(def, s.ausfluege, lageVon(s));
}
