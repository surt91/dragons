/**
 * Gerüchte (Spieltest 2, Nr. 30 und 31): Jede Szene, die ein Gerücht bringt, erzählt es im Ergebnis; einem bekannten
 * Gerücht kann man gezielt nachgehen und kommt sicher in die nächste Szene seiner Kette.
 */
import { describe, expect, it } from 'vitest';
import {
  AUSFLUG_SZENEN, AUSFLUGSZIELE, GERUECHTE, GERUECHT_IDS, type GeruechtId, type Spielstand, SCHATZSUCHEN, SCHATZSUCHE_IDS, SZENEN_KETTEN, Spielfehler,
  abenteuerbuch, abenteuerbuchSeite, besondereTage, beginneAusflug, geheGeruechtNach, geheWerkbankSzeneNach, geruechtBezuege, geruechtSpuren, karte, kettenSzenen,
  laufenderAusflug, pruefeAusflug, pruefeGeruechtNachgehen, pruefeWerkbankSzene, szeneFehlt, szeneMoeglich, waehleImAusflug, werkbankSpuren,
  ABENTEUER_TEXTE, TAG_ARTEN, beendeWoche, geruechtSperre, lageVon, szenenText,
} from '../../src/index.ts';
import { waehleSzene } from '../../src/spiel/ausflug.ts';
import { WARTET_AUF } from '../../src/spiel/daten/abenteuerketten.ts';
import { WEGWEISER_SZENEN } from '../../src/spiel/daten/ausfluege.ts';
import { erzeugeZufall } from '../../src/zufall.ts';
import type { AusflugSzeneDef, AusflugVoraussetzung } from '../../src/spiel/daten/ausfluege.ts';
import { BANNSTUECK_REZEPTE, BESONDERE_FUNDSTUECKE, type FundstueckDef } from '../../src/spiel/daten/trophaeenzimmer.ts';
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
      case 'jahreszeit': case 'mindestPhase': case 'gegendBekannt': case 'nicht': break;
      case 'bannstuecke':
        gefertigt = { ...gefertigt, ...Object.fromEntries(BANNSTUECK_REZEPTE.slice(0, v.mindestens).map((r) => [r, { woche: s.woche }])) };
        break;
      case 'bannstueckGeloest': {
        const rezept = (BESONDERE_FUNDSTUECKE[v.fundstueck] as FundstueckDef).bannstueck?.loesungRezept;
        if (rezept) gefertigt = { ...gefertigt, [rezept]: { woche: s.woche } };
        break;
      }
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
    expect(erzaehlend.length).toBeGreaterThan(0);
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

  // Zwei Wege zu Odilas Geschichte (Auftraggeber 2026-12-28, ADR 0065): Das Gießerzeichen erkennt nur, wer beides kennt.
  const station = (s: Spielstand) => s.zuwendung.ausflug?.szene;
  const fassung = (s: Spielstand, id: string) => szenenText(AUSFLUG_SZENEN.find((x) => x.id === id)!, s.ausfluege);
  const weiter = (s: Spielstand) => beendeWoche(s).stand;

  it('Erst Odila: Sie zeigt nur ihr Zeichen; an der Glocke erkennt man es, und beim nächsten Besuch erzählt sie vom Fahlen', () => {
    const { s: s0, a } = gestuet();
    const einsiedelei = AUSFLUG_SZENEN.find((x) => x.id === 'bergsee-einsiedelei')!;
    let s = waehleImAusflug(inSzene(s0, a, einsiedelei), 1).stand;
    expect(s.ausfluege.geruechte).toEqual(['odila']);
    s = geheGeruechtNach(s, a, 'odila', 'bergsee').stand;
    expect(station(s)).toBe('odila-pfad');
    s = waehleImAusflug(s, 0).stand;
    expect(station(s)).toBe('odila-zeichen');
    expect(fassung(s, 'odila-zeichen')).not.toMatch(/stummen Glocke/);
    s = waehleImAusflug(s, 0).stand;
    // Der Besuch endet: Von Glocke, Fahlem und Gewölbe war noch keine Rede, der Hinweis fragt nach der Glocke.
    expect(station(s)).toBeUndefined();
    expect(s.ausfluege.geruechte).toEqual(['odila']);
    expect(geruechtSperre(s.ausfluege, lageVon(s), 'odila')).toBe(WARTET_AUF['glocke-sichtung'][0].text);

    // Später die Glocke: Das Zeichen ist bekannt.
    s = weiter({ ...s, ausfluege: { ...s.ausfluege, geruechte: [...s.ausfluege.geruechte, 'glocke'] } });
    s = geheGeruechtNach(s, a, 'glocke', 'ruinen').stand;
    expect(fassung(s, 'glocke-kapelle')).toMatch(/aus Odilas Stube/);
    s = waehleImAusflug(waehleImAusflug(s, 0).stand, 0).stand;
    s = geheGeruechtNach(weiter(s), a, 'odila', 'bergsee').stand;
    expect(station(s)).toBe('odila-stube');
    s = waehleImAusflug(s, 0).stand;
    expect(station(s)).toBe('odila-chronik');
    expect(s.ausfluege.geruechte).not.toContain('gewoelbe');
    s = waehleImAusflug(s, 0).stand;
    expect(s.ausfluege.geruechte).toEqual(expect.arrayContaining(['gruft', 'gewoelbe']));
  });

  it('Erst die Glocke: Das Zeichen bleibt eine Vermutung; in Odilas Stube erinnert man sich, und sie erzählt am selben Tag', () => {
    const { s: s0, a } = gestuet();
    let s: Spielstand = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: ['glocke'] } };
    s = geheGeruechtNach(s, a, 'glocke', 'ruinen').stand;
    expect(fassung(s, 'glocke-kapelle')).not.toMatch(/Odila/);
    s = waehleImAusflug(waehleImAusflug(s, 0).stand, 0).stand;
    expect(s.ausfluege.geruechte).toEqual(['glocke']);
    const sperre = geruechtSperre(s.ausfluege, lageVon(s), 'glocke');
    expect(sperre).toMatch(/Dohle über einer Welle/);
    expect(sperre).not.toMatch(/Odila|Bergsee/);

    // Wer der Vermutung folgt, wird beim nächsten Ausflug an den Bergsee sicher fündig, mit jeder Wahl.
    s = weiter(s);
    for (let seed = 1; seed <= 20; seed++) expect(waehleSzene(s, s.drachen[a]!, 'bergsee', erzeugeZufall(seed)).id).toBe('bergsee-dohle');
    const wegweiser = AUSFLUG_SZENEN.find((x) => x.id === 'bergsee-dohle')!;
    for (const i of wegweiser.wahl.keys()) expect(waehleImAusflug(inSzene(s, a, wegweiser), i).stand.ausfluege.geruechte).toContain('odila');
    s = weiter(waehleImAusflug(inSzene(s, a, wegweiser), 0).stand);
    s = waehleImAusflug(geheGeruechtNach(s, a, 'odila', 'bergsee').stand, 0).stand;
    expect(station(s)).toBe('odila-zeichen');
    expect(fassung(s, 'odila-zeichen')).toMatch(/schon einmal gesehen/);
    s = waehleImAusflug(s, 0).stand;
    expect(station(s)).toBe('odila-stube');
    s = waehleImAusflug(s, 0).stand;
    expect(geruechtSperre(s.ausfluege, lageVon(s), 'glocke')).toBeNull();
  });

  it('Wer Odilas Zeichen kennt und in den Ruinen nachsieht, findet die Glocke sicher, mit jeder Wahl', () => {
    const { s: s0, a } = gestuet();
    const erlebt = { anzahl: 1, ersteWoche: 0, ersterDrache: a, gewaehlt: [0], abgeschlossen: 0 };
    const s: Spielstand = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: ['odila'], erlebt: { 'odila-pfad': erlebt, 'odila-zeichen': erlebt } } };
    for (let seed = 1; seed <= 20; seed++) expect(waehleSzene(s, s.drachen[a]!, 'ruinen', erzeugeZufall(seed)).id).toBe('ruinen-glockenstuhl');
    const wegweiser = AUSFLUG_SZENEN.find((x) => x.id === 'ruinen-glockenstuhl')!;
    for (const i of wegweiser.wahl.keys()) expect(waehleImAusflug(inSzene(s, a, wegweiser), i).stand.ausfluege.geruechte).toContain('glocke');
  });

  it('die Wegweiser kommen nur, wenn das andere Ende der Geschichte bekannt ist, und das Abenteuerbuch vermisst sie sonst nicht', () => {
    const { s: s0, a } = gestuet();
    const d = s0.drachen[a]!;
    const ohne: Spielstand = { ...s0, woche: s0.woche + 6 };
    for (let seed = 1; seed <= 40; seed++) {
      for (const { ziel, id } of WEGWEISER_SZENEN) expect(waehleSzene(ohne, d, ziel, erzeugeZufall(seed)).id).not.toBe(id);
    }
    const alles = Object.fromEntries(AUSFLUG_SZENEN.filter((x) => !WEGWEISER_SZENEN.includes(x))
      .map((x) => [x.id, { anzahl: 1, ersteWoche: 0, ersterDrache: a, gewaehlt: [0], abgeschlossen: 0 }]));
    const fertig: Spielstand = { ...ohne, ausfluege: { ...ohne.ausfluege, geruechte: [...GERUECHT_IDS], erlebt: alles } };
    for (const { ziel } of WEGWEISER_SZENEN) expect(abenteuerbuchSeite(fertig, ziel)?.mehrZuEntdecken, ziel).toBe(false);
  });

  it('was eine abgeschlossene Kette ankündigt, kommt auch zum ersten Mal nicht mehr (die Glocke hängt nicht mehr in der Kapelle)', () => {
    const { s: s0, a } = gestuet();
    const kette = SZENEN_KETTEN.find((k) => k.geruecht === 'glocke')!;
    const mit = (n: number): Spielstand => ({
      ...s0, woche: s0.woche + 6,
      ausfluege: {
        ...s0.ausfluege, geruechte: ['glocke', 'odila'],
        erlebt: Object.fromEntries(kette.szenen.slice(0, n).map((x) => [x.id, { anzahl: 1, ersteWoche: 0, ersterDrache: a, gewaehlt: [0], abgeschlossen: 0 }])),
      },
    });
    const gezogen = (s: Spielstand) => new Set(Array.from({ length: 80 }, (_, i) => waehleSzene(s, s.drachen[a]!, 'ruinen', erzeugeZufall(i + 1)).id));
    expect(gezogen(mit(2)).has('ruinen-dohlen')).toBe(true);
    expect(gezogen(mit(kette.szenen.length)).has('ruinen-dohlen')).toBe(false);
  });
});

describe('Nr. 31: einem Gerücht nachgehen', () => {
  const ankuendigend = new Set<GeruechtId>(SZENEN_KETTEN.map((k) => k.geruecht));

  it('ohne Gerücht keine Spur; mit Gerücht genau eine je ankündigendem Gerücht, am Ziel der nächsten Szene', () => {
    const { s, a } = gestuet();
    expect(geruechtSpuren(s, a)).toEqual([]);
    // `gruft-abstieg` verlangt `gewoelbe-halle` (R1) und die Materialketten verlangen `odila-stube` (R3).
    const ohneGewoelbe = { ...s, ausfluege: { ...s.ausfluege, geruechte: [...GERUECHT_IDS] } };
    expect(geruechtSpuren(ohneGewoelbe, a).some((x) => x.geruecht === 'gruft')).toBe(false);
    const erledigt = { anzahl: 1, ersteWoche: s.woche, ersterDrache: a, gewaehlt: [0], abgeschlossen: s.woche };
    const alle: Spielstand = {
      ...ohneGewoelbe,
      ausfluege: {
        ...ohneGewoelbe.ausfluege,
        erlebt: { 'gewoelbe-halle': erledigt, 'odila-stube': erledigt },
      },
    };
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

  it('freie Szenen mit schon bekanntem Gerücht werden erst zurückgestellt, nachdem sie selbst erlebt wurden (D7, R4)', () => {
    const { s: s0, a } = gestuet();
    const frei = AUSFLUG_SZENEN.filter((x) => !x.vorrang && !x.nurUeberSpur && x.wahl.some((w) => w.ergebnis.geruecht || w.misslungen?.geruecht));
    expect(frei.length).toBeGreaterThanOrEqual(10);
    const alleGeruechte = [...new Set(frei.flatMap((x) => x.wahl.flatMap((w) => [w.ergebnis.geruecht, w.misslungen?.geruecht].filter((g) => g !== undefined))))];
    const erlebtAlle = Object.fromEntries(frei.map((x) => [x.id, { anzahl: 1, ersteWoche: s0.woche, ersterDrache: a, gewaehlt: [0] }]));
    const s: Spielstand = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: alleGeruechte, erlebt: erlebtAlle } };
    const d = s.drachen[a]!;
    const ziele = [...new Set(AUSFLUG_SZENEN.map((x) => x.ziel))].filter((z) => !AUSFLUGSZIELE[z].amHof);
    for (const ziel of ziele) {
      // Jedes Ziel hat mindestens zwei freie Alltagsszenen ohne Gerücht (D7): der Rückfall greift nicht mehr.
      const ohneGeruecht = AUSFLUG_SZENEN.filter((x) => x.ziel === ziel && !x.vorrang && !x.nurUeberSpur && !frei.includes(x) && alleErfuelltFuer(s, x));
      expect(ohneGeruecht.length, `${ziel}: freie Szenen ohne Gerücht`).toBeGreaterThanOrEqual(2);
      for (let seed = 1; seed <= 60; seed++) {
        const gezogen = waehleSzene(s, d, ziel, erzeugeZufall(seed));
        expect(frei.map((x) => x.id), `${ziel}, Seed ${seed}`).not.toContain(gezogen.id);
      }
    }
    // R4: Noch nie erlebte Zweitszenen bleiben trotz bereits bekanntem Gerücht erreichbar.
    const besucht = Object.fromEntries(ziele.map((ziel) => {
      const def = AUSFLUG_SZENEN.find((x) => x.ziel === ziel && !x.voraussetzungen)!;
      return [def.id, { anzahl: 1, ersteWoche: s0.woche, ersterDrache: a, gewaehlt: [0] }];
    }));
    const nurBekannt: Spielstand = { ...s0, woche: s0.woche + 6, ausfluege: { ...s0.ausfluege, geruechte: alleGeruechte, erlebt: besucht } };
    for (const [ziel, szeneId] of [['wolkenkamm', 'wolkenkamm-horst'], ['bergsee', 'bergsee-einsiedelei'], ['ruinen', 'ruinen-dohlen'], ['nebelinseln', 'nebelinseln-lied']] as const) {
      const gezogen = new Set(Array.from({ length: 80 }, (_, i) => waehleSzene(nurBekannt, d, ziel, erzeugeZufall(i + 1)).id));
      expect(gezogen.has(szeneId), `${szeneId} bleibt erreichbar`).toBe(true);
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

describe('R1: Hof-Gespräche (ziel: gestuet) & Werkbank-Spuren', () => {
  it('ziel: gestuet verbraucht keinen besonderen Tag, gibt keine Tages-Grundbindung und erscheint in Buch und Karte', () => {
    const { s: s0, a } = gestuet();
    // Freier Ausflug aufs eigene Gestüt ist nicht möglich.
    expect(pruefeAusflug(s0, a, 'gestuet')).toBe(ABENTEUER_TEXTE.amHofNurSpur);
    // Alle 3 besonderen Tage verbrauchen.
    let s = s0;
    for (let i = 0; i < 3; i++) {
      s = waehleImAusflug(beginneAusflug(s, a, 'wald').stand, 0).stand;
    }
    expect(besondereTage(s).uebrig).toBe(0);

    // Gewölbe-Stationen 1 & 2 erledigt → `gewoelbe-pforte` am Gestüt ist offen.
    const erlebt = { anzahl: 1, ersteWoche: s.woche, ersterDrache: a, gewaehlt: [0], abgeschlossen: s.woche };
    s = {
      ...s,
      ausfluege: {
        ...s.ausfluege,
        geruechte: ['gewoelbe'],
        erlebt: { 'gewoelbe-grundriss': erlebt, 'gewoelbe-schluessel': erlebt },
      },
    };
    expect(abenteuerbuch(s).seiten.some((x) => x.ziel === 'gestuet')).toBe(true);
    expect(abenteuerbuchSeite(s, 'gestuet')?.mehrZuEntdecken).toBe(false);
    expect(karte(s).gestuet).toMatchObject({ zustand: 'unbekannt', offen: true });

    // Trotz 0 besonderer Tage startet `gewoelbe-pforte` am Gestüt.
    expect(pruefeGeruechtNachgehen(s, a, 'gewoelbe', 'gestuet')).toBeNull();
    const bindungVorher = s.drachen[a]!.bindung;
    const pforte = geheGeruechtNach(s, a, 'gewoelbe', 'gestuet');
    expect(pforte.szene.szeneId).toBe('gewoelbe-pforte');
    expect(pforte.szene.ziel.amHof).toBe(true);
    expect(besondereTage(pforte.stand).uebrig).toBe(0);

    // Wahl 0 gibt nur die Szenen-Bindung (2), nicht zusätzlich die Ausflugs-Grundbindung.
    const nachPforte = waehleImAusflug(pforte.stand, 0);
    expect(nachPforte.ergebnis.folge?.szeneId).toBe('gewoelbe-halle');
    const bindungMitGrund = bindungVorher + TAG_ARTEN.ausflug.bindung + 2;
    expect(nachPforte.stand.drachen[a]!.bindung).toBeLessThan(bindungMitGrund);
    expect(nachPforte.stand.drachen[a]!.bindung).toBeGreaterThan(bindungVorher);

    const nachHalle = waehleImAusflug(nachPforte.stand, 0);
    expect(besondereTage(nachHalle.stand).uebrig).toBe(0);
    expect(karte(nachHalle.stand).gestuet).toMatchObject({ zustand: 'abgeschlossen', offen: false });
  });

  it('Werkbank-Szenen (ruinen-truhe, brunnen-magnet) sind gezielt startbar und nennen ihr Werkzeug im Buch', () => {
    const { s: s0, a } = gestuet();
    expect(werkbankSpuren(s0, a)).toEqual([]);
    expect(pruefeWerkbankSzene(s0, a, 'ruinen-truhe')).not.toBeNull();
    expect(pruefeWerkbankSzene(s0, a, 'brunnen-magnet')).not.toBeNull();

    // Alter Schlüssel → ruinen-truhe offen und direkt startbar.
    const mitSchluessel: Spielstand = {
      ...s0,
      ausfluege: { ...s0.ausfluege, gegenstaende: ['ruinenschluessel'] },
    };
    expect(werkbankSpuren(mitSchluessel, a)).toEqual([
      expect.objectContaining({ szeneId: 'ruinen-truhe', ziel: 'ruinen', werkzeug: 'ruinenschluessel', grund: null }),
    ]);
    const truheSeite = abenteuerbuchSeite(mitSchluessel, 'ruinen')?.eintraege.find((e) => e.art === 'szene' && e.szeneId === 'ruinen-truhe');
    expect(truheSeite?.art === 'szene' && truheSeite.schluesselHinweis).toContain('Alter Schlüssel');
    expect(karte(mitSchluessel).ruinen.offen).toBe(true);

    const truheStart = geheWerkbankSzeneNach(mitSchluessel, a, 'ruinen-truhe');
    expect(truheStart.szene.szeneId).toBe('ruinen-truhe');
    expect(besondereTage(truheStart.stand).uebrig).toBe(2);
    const nachTruhe = waehleImAusflug(truheStart.stand, 0).stand;
    expect(werkbankSpuren(nachTruhe, a)).toEqual([]);
    expect(pruefeWerkbankSzene(nachTruhe, a, 'ruinen-truhe')).toBe(ABENTEUER_TEXTE.geruechtErledigt);

    // Magnetangel + abgeschlossener Burgbrunnen → brunnen-magnet offen, Buchtext nennt Magnetangel (nicht „Schlüssel“).
    const mitAngel: Spielstand = {
      ...s0,
      ausfluege: {
        ...s0.ausfluege,
        gegenstaende: ['magnetangel'],
        erlebt: { 'brunnen-schreihals': { anzahl: 1, ersteWoche: s0.woche, ersterDrache: a, gewaehlt: [0], abgeschlossen: s0.woche } },
      },
    };
    expect(werkbankSpuren(mitAngel, a)).toEqual([
      expect.objectContaining({ szeneId: 'brunnen-magnet', ziel: 'ruinen', werkzeug: 'magnetangel', grund: null }),
    ]);
    const brunnenSeite = abenteuerbuchSeite(mitAngel, 'ruinen')?.eintraege.find((e) => e.art === 'szene' && e.szeneId === 'brunnen-magnet');
    expect(brunnenSeite?.art === 'szene' && brunnenSeite.schluesselHinweis).toContain('Magnetangel');
    expect(brunnenSeite?.art === 'szene' && brunnenSeite.schluesselHinweis).not.toContain('Schlüssel');
    const brunnenStart = geheWerkbankSzeneNach(mitAngel, a, 'brunnen-magnet');
    expect(brunnenStart.szene.szeneId).toBe('brunnen-magnet');
  });
});

function alleErfuelltFuer(s: Spielstand, def: AusflugSzeneDef): boolean {
  return szeneMoeglich(def, s.ausfluege, lageVon(s));
}
