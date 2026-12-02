/**
 * Abenteuer, Teil 3 (design/systeme/abenteuer.md, ADR 0025): Werkbank mit Esse, Rezepte als Einzelstücke, Expeditionen
 * mit Planung, Abwesenheit, Brief von unterwegs und Rückkehr; Erreichbarkeit ohne Sackgasse; Gegenstände bleiben
 * Schlüssel, nie Leistungsboni.
 */
import { describe, expect, it } from 'vitest';
import {
  AUSFLUG_SZENEN, EXPEDITION, EXPEDITIONEN, EXPEDITION_IDS, GEGENSTAENDE, GEGENSTAND_IDS, REZEPTE, REZEPT_IDS, WERKBANK_SZENEN,
  type Ausflugsstand, type ExpeditionDef, type ExpeditionId, type GegenstandId, type RezeptDef, type Spielstand, abenteuerbuch,
  abenteuerbuchSeite, abwesenheitsGrund, ausruestung, baueAus, beginneAusflug, brecheAuf, deserialisiere, eigeneDrachen, expeditionen,
  expeditionsPlanung, fertige, festtagInWoche, gefertigterGegenstand, haltInfo, istUnterwegs, karte, naechsteWoche, pruefeAusbau,
  pruefeAusflug, pruefeExpedition, pruefeFertigen, pruefeRuhestand, pruefeSchwerpunktZiel, pruefeStart, pruefeTechnik,
  pruefeUebungslauf, pruefeVerpaarung, pruefeVermittlung, serialisiere, startaussicht, szeneMoeglich, unterwegs, verkaufeDrache,
  waehleImAusflug, werkbank, weiter, alleErfuellt, GLUECK_IDS, GLUECKSBRINGER, pruefeVerkauf, neuesSpiel,
} from '../../src/index.ts';
import type { AusflugErgebnisDef, AusflugSzeneDef } from '../../src/spiel/daten/ausfluege.ts';
import { vermerkeSzene } from '../../src/spiel/ausflug.ts';
import { aussichtsPunkte } from '../../src/spiel/expedition.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, mitLabor } from './hilfen.ts';

/** Gestüt mit Labor in der Werkstatt-Stufe und gebauter Werkbank, dazu ein erwachsener Drache mit kräftigem Odem. */
function werkstatt(seed = 1, entwicklung = 1): { s: Spielstand; a: string; b: string } {
  let s = mitLabor(reich(leeresGestuet(seed)));
  s = baueAus(baueAus(s, 'labor'), 'werkbank');
  const a = fuegeTierHinzu(s, { art: 'glutdrache', geschlecht: 'weiblich', entwicklung, aenderung: { bindung: 60, rufname: 'Glut' } });
  const b = fuegeTierHinzu(a.stand, { art: 'funkendrache', geschlecht: 'maennlich', entwicklung, aenderung: { bindung: 60, rufname: 'Funke' } });
  return { s: b.stand, a: a.id, b: b.id };
}

function mitGegenstaenden(s: Spielstand, ...g: GegenstandId[]): Spielstand {
  return { ...s, ausfluege: { ...s.ausfluege, gegenstaende: [...new Set([...s.ausfluege.gegenstaende, ...g])] } };
}

function mitErlebt(s: Spielstand, szene: string): Spielstand {
  const def = AUSFLUG_SZENEN.find((x) => x.id === szene)!;
  return { ...s, ausfluege: vermerkeSzene(s.ausfluege, def, 0, 'X', s.woche, true) };
}

/** Bis zur Woche `ziel` (ohne Halte zu beachten). */
function bis(s: Spielstand, ziel: number): Spielstand {
  let x = s;
  while (x.woche < ziel) x = naechsteWoche(x).stand;
  return x;
}

// ---------------------------------------------------------------- Werkbank

describe('Werkbank', () => {
  it('steht erst ab der Werkstatt im Labor; ohne Werkbank geht nichts', () => {
    const s = mitLabor(reich(leeresGestuet(1)));
    expect(pruefeAusbau(s, 'werkbank')).toMatch(/Werkstatt/);
    expect(pruefeAusbau(baueAus(s, 'labor'), 'werkbank')).toBeNull();
    expect(werkbank(s).gebaut).toBe(false);
    expect(pruefeFertigen(mitGegenstaenden(s, 'glaslinse', 'messingrohr'), 'fernrohr')).toMatch(/keine Werkbank/);
  });

  it('ein Rezept erscheint mit seinem Ausgangsgegenstand, nennt fehlende Zutaten mit Herkunft und verschwindet nach dem Fertigen nicht', () => {
    const { s } = werkstatt();
    expect(werkbank(s).rezepte).toEqual([]);
    const mitLinse = mitGegenstaenden(s, 'glaslinse');
    const r = werkbank(mitLinse).rezepte;
    expect(r.map((x) => x.id)).toEqual(['fernrohr']);
    expect(r[0]!.zutaten).toEqual([
      { id: 'glaslinse', name: 'Kristalllinse', vorhanden: true, woher: 'nur zu finden' },
      { id: 'messingrohr', name: 'Messingrohr', vorhanden: false, woher: 'nur zu finden' },
    ]);
    expect(r[0]!.grund).toMatch(/fehlt: Messingrohr/);
    expect(pruefeFertigen(mitLinse, 'fernrohr')).toMatch(/Messingrohr/);
  });

  it('Rezept ohne Esse: Zutaten weg, direkt gefertigt; jedes Rezept nur einmal; alte inArbeit-Stände laufen weiter', () => {
    const { s } = werkstatt();
    const x = mitGegenstaenden(s, 'glaslinse', 'messingrohr');
    expect(pruefeFertigen(x, 'fernrohr', 'T1')).toMatch(/Esse nicht/);
    const r = fertige(x, 'fernrohr');
    expect(r.stand.ausfluege.gegenstaende).not.toContain('glaslinse');
    expect(r.stand.ausfluege.gegenstaende).toContain('fernrohr');
    expect(werkbank(r.stand).inArbeit).toBeNull();
    expect(werkbank(r.stand).rezepte[0]).toMatchObject({ id: 'fernrohr', zustand: 'gefertigt', gefertigt: { woche: r.stand.woche } });
    expect(pruefeFertigen(mitGegenstaenden(r.stand, 'glaslinse', 'messingrohr'), 'fernrohr')).toMatch(/schon gefertigt/);
    expect(ausruestung(r.stand).find((g) => g.id === 'fernrohr')).toMatchObject({ herkunft: 'werkbank', preis: null });
    // Alte Spielstände mit inArbeit werden im nächsten Wochenwechsel noch sauber abgeschlossen.
    const altInArbeit: Spielstand = { ...s, werkbank: { gefertigt: {}, inArbeit: { rezept: 'fernrohr', fertig: s.woche + 1 } } };
    expect(pruefeFertigen(mitGegenstaenden(altInArbeit, 'bruchschluessel'), 'schluessel', 'T1')).toMatch(/in Arbeit/);
    const danach = naechsteWoche(altInArbeit).stand;
    expect(danach.ausfluege.gegenstaende).toContain('fernrohr');
  });

  it('die Esse heizt jeder Drache mit Odem sofort; der Granatring kommt in die Vitrine, das Gold ist bezahlt', () => {
    const { s, a } = werkstatt(1, 1);
    const schwach = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', entwicklung: 0, aenderung: { rufname: 'Matt' } });
    const x = mitGegenstaenden(schwach.stand, 'rohgranat');
    expect(pruefeFertigen(x, 'ring')).toMatch(/Esse/);
    expect(pruefeFertigen(x, 'ring', schwach.id)).toMatch(/Ohne Odem heizt Matt/);
    const info = werkbank(x).rezepte.find((r) => r.id === 'ring')!;
    expect(info.esseDrachen.find((d) => d.drachenId === a)!.grund).toBeNull();
    expect(info.esseDrachen.find((d) => d.drachenId === schwach.id)!.grund).toMatch(/Odem/);
    const r = fertige(x, 'ring', a);
    expect(r.stand.gestuet.geld).toBe(x.gestuet.geld - 30);
    expect(r.stand.ausfluege.gegenstaende).not.toContain('rohgranat');
    expect(r.stand.trophaeenzimmer?.fundstuecke.map((f) => f.id)).toContain('granatring');
    expect(r.stand.drachen[a]!.lebensbuch.filter((e) => e.art === 'fundstueck').at(-1)!.text).toMatch(/Granatring/);
    expect(r.stand.drachen[a]!.lebensbuch.some((e) => e.art === 'werkbank')).toBe(true);
    expect(werkbank(r.stand).rezepte[0]).toMatchObject({ zustand: 'gefertigt', gefertigt: { drachenId: a, drache: 'Glut' } });
  });

  it('auch schwacher Odem fertigt direkt ohne Wartezeit; Gründer heizen die Esse immer; alte Stände mit gefertigtem Ring erhalten Granatring in der Vitrine', () => {
    const { s, a } = werkstatt();
    const m = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', entwicklung: 0.3, aenderung: { rufname: 'Matt' } });
    const x = mitGegenstaenden(m.stand, 'rohgranat', 'bruchschluessel');
    expect(werkbank(x).rezepte.find((r) => r.id === 'schluessel')!.esseDrachen.find((d) => d.drachenId === m.id)).toMatchObject({ grund: null });
    const r = fertige(x, 'schluessel', m.id);
    expect(werkbank(r.stand).inArbeit).toBeNull();
    expect(r.stand.ausfluege.gegenstaende).toContain('ruinenschluessel');
    const ring = fertige(r.stand, 'ring', m.id).stand;
    expect(ring.trophaeenzimmer?.fundstuecke.map((f) => f.id)).toContain('granatring');
    // Alte Stände, in denen der Ring früher ohne Fundstück gefertigt wurde, bekommen ihn beim Laden nachgetragen.
    const altRing: Spielstand = { ...s, werkbank: { gefertigt: { ring: { woche: 1, drachenId: a } } } };
    expect(deserialisiere(serialisiere(altRing)).trophaeenzimmer?.fundstuecke.map((f) => f.id)).toContain('granatring');
    // Mit den Gründern jedes Seeds lässt sich jedes Rezept mit Esse sofort fertigen.
    for (let seed = 1; seed <= 12; seed++) {
      let g = baueAus(baueAus(mitLabor(reich(neuesSpiel(seed))), 'labor'), 'werkbank');
      g = mitGegenstaenden(g, 'rohgranat', 'bruchschluessel');
      for (const id of ['ring', 'schluessel'] as const) {
        expect(werkbank(g).rezepte.find((r) => r.id === id)!.esseDrachen.some((d) => d.grund === null), `Seed ${seed} ${id}`).toBe(true);
      }
    }
  });

  it('der geschmiedete Schlüssel öffnet die eiserne Truhe in den Ruinen', () => {
    const { s, a } = werkstatt();
    const x = fertige(mitGegenstaenden(s, 'bruchschluessel'), 'schluessel', a).stand;
    const truhe = WERKBANK_SZENEN[0]!;
    expect(szeneMoeglich(truhe, s.ausfluege)).toBe(false);
    expect(szeneMoeglich(truhe, x.ausfluege)).toBe(true);
    const b = beginneAusflug(x, a, 'ruinen');
    expect(b.szene.szeneId).not.toBe('');
  });
});

// ---------------------------------------------------------------- Schlüssel, nie Leistungsbonus

describe('Gegenstände und Gefertigtes sind Schlüssel, nie Leistungsboni', () => {
  it('Rezepte und Expeditionen haben nur Felder, die nichts an Werten ändern; jedes Ergebnis öffnet etwas', () => {
    const rezeptFelder = new Set(['name', 'text', 'fertigText', 'zutaten', 'gold', 'wochen', 'esse', 'ergebnis']);
    for (const id of REZEPT_IDS) for (const k of Object.keys(REZEPTE[id])) expect(rezeptFelder, `${id}.${k}`).toContain(k);
    const erfolgFelder = new Set(['text', 'bindung', 'gegenstaende', 'geruecht', 'besonderesFundstueck', 'wildfang']);
    for (const id of EXPEDITION_IDS) for (const k of Object.keys(EXPEDITIONEN[id].erfolg)) expect(erfolgFelder, `${id}.${k}`).toContain(k);
    // Jeder gefertigte Gegenstand wird gebraucht: von einer Szene, einer Expedition oder einem Rezept (er ist ein Schlüssel).
    const gebraucht = new Set<string>([
      ...AUSFLUG_SZENEN.flatMap((x) => [...(x.voraussetzungen ?? []), ...x.wahl.flatMap((w) => w.voraussetzungen ?? [])].flatMap((v) => (v.art === 'gegenstand' ? [v.gegenstand] : []))),
      ...EXPEDITION_IDS.flatMap((id) => EXPEDITIONEN[id].braucht),
      ...REZEPT_IDS.flatMap((id) => REZEPTE[id].zutaten),
    ]);
    for (const id of REZEPT_IDS) {
      const g = gefertigterGegenstand(REZEPTE[id].ergebnis);
      if (g) expect(gebraucht, `${id} → ${g}`).toContain(g);
    }
  });

  it('die Aussicht im Wettbewerb ist mit und ohne alle Gegenstände dieselbe', () => {
    const { s, a } = werkstatt();
    let woche = 0;
    while (!festtagInWoche(woche)) woche++;
    const x = { ...s, woche };
    const v = festtagInWoche(woche)!.veranstaltungen[0]!;
    const ohne = startaussicht(x, v.id, a);
    const mit = startaussicht(mitGegenstaenden(x, ...GEGENSTAND_IDS), v.id, a);
    expect(mit).toEqual(ohne);
    // Glücksbringer (Ausnahme nur für Expeditionen): im Hort des Drachen und beim Gestüt – die Aussicht bleibt gleich.
    const mitGlueck = { ...aendereDrache(x, a, { gluecksbringer: [...GLUECK_IDS] }), expeditionen: { unterwegs: [], erlebt: {}, gluecksbringer: [...GLUECK_IDS] } };
    expect(startaussicht(mitGlueck, v.id, a)).toEqual(ohne);
  });
});

// ---------------------------------------------------------------- Expeditionen

/** Gestüt, das die Nordklippen kennt und ausgerüstet ist. */
function vorNordklippen(seed = 1, entwicklung = 1) {
  const w = werkstatt(seed, entwicklung);
  return { ...w, s: mitGegenstaenden(mitErlebt(w.s, 'wrack-ebbe'), 'seil', 'proviant') };
}

describe('Expeditionen', () => {
  it('sind unsichtbar, bis ihre Kette erfüllt ist; nennen fehlende Ausrüstung und was die Werkbank macht', () => {
    const { s } = werkstatt();
    expect(expeditionen(s)).toEqual([]);
    expect(pruefeExpedition(s, 'nordklippen', 'T1', 2)).toMatch(/kennt ihr noch nicht/);
    const bekannt = mitErlebt(s, 'wrack-ebbe');
    expect(expeditionen(bekannt).map((x) => x.id)).toEqual(['nordklippen']);
    expect(expeditionen(bekannt)[0]!.grund).toMatch(/Seil, Proviantbeutel/);
    const gletscher = { ...s, ausfluege: { ...s.ausfluege, geruechte: ['gletscher' as const] } };
    const seite = abenteuerbuchSeite(gletscher, 'wolkenkamm')!;
    expect(seite.eintraege[0]).toMatchObject({ art: 'expedition', id: 'himmelsgletscher', zustand: 'geruecht', ausWerkbank: ['Fernrohr'] });
  });

  it('Planung: Einschätzung je Drache, mehr Zeit hilft; Sperrgründe für Junge, Erschöpfte, Genannte', () => {
    const { s, a } = vorNordklippen();
    const p = expeditionsPlanung(s, 'nordklippen', 2);
    expect(p.werte).toEqual(['Ausdauer', 'Wendigkeit']);
    expect(p.kandidaten.find((k) => k.drachenId === a)).toMatchObject({ grund: null });
    const lang = expeditionsPlanung(s, 'nordklippen', 3).kandidaten.find((k) => k.drachenId === a)!;
    expect(lang.einfluesse.map((x) => x.art)).toContain('dauer');
    const jung = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 10 });
    expect(pruefeExpedition(jung.stand, 'nordklippen', jung.id, 2)).toMatch(/zu jung/);
    expect(pruefeExpedition(aendereDrache(s, a, { erschoepfung: 0.6 }), 'nordklippen', a, 2)).toMatch(/erschöpft/);
    expect(pruefeExpedition(s, 'nordklippen', a, 5)).toMatch(/Dauer/);
    expect(pruefeExpedition({ ...s, gestuet: { ...s.gestuet, geld: 10 } }, 'nordklippen', a, 2)).toMatch(/Geld/);
  });

  it('unterwegs ist der Drache überall abwesend: kein Start, keine Verpaarung, kein Ausflug, kein Training, kein Verkauf', () => {
    const { s, a, b } = vorNordklippen();
    const weg = brecheAuf(s, 'nordklippen', a, 2);
    expect(weg.gestuet.geld).toBe(s.gestuet.geld - EXPEDITIONEN.nordklippen.kosten);
    expect(istUnterwegs(weg, a)).toBe(true);
    expect(unterwegs(weg)).toEqual([expect.objectContaining({ drachenId: a, expedition: 'nordklippen', zurueck: s.woche + 2, halbzeit: false })]);
    const grund = abwesenheitsGrund(weg, a)!;
    expect(grund).toMatch(/Glut ist auf Expedition/);
    let woche = weg.woche;
    while (!festtagInWoche(woche)) woche++;
    const fest = { ...weg, woche };
    for (const v of festtagInWoche(woche)!.veranstaltungen) expect(pruefeStart(fest, v.id, a)).toBe(grund);
    expect(pruefeVerpaarung(weg, a, b)).toBe(grund);
    expect(pruefeAusflug(weg, a, 'wald')).toBe(grund);
    expect(pruefeSchwerpunktZiel(weg, { taetigkeit: 'spielen', ziel: a })).toBe(grund);
    expect(pruefeTechnik(weg, a, 'rammstoss')).toBe(grund);
    expect(pruefeUebungslauf(baueAus(weg, 'flugparcours'), a, { disziplin: 'rennen', strecke: 'sprint' })).toBe(grund);
    expect(pruefeVermittlung(weg, a)).toBe(grund);
    expect(pruefeRuhestand(weg, a)).toBe(grund);
    expect(pruefeFertigen(mitGegenstaenden(weg, 'rohgranat'), 'ring', a)).toBe(grund);
    expect(() => verkaufeDrache(weg, a)).toThrow(grund);
    // Ein zweiter Drache kann nicht zugleich aufbrechen.
    expect(pruefeExpedition(weg, 'nordklippen', b, 2)).toMatch(/schon jemand/);
    // Der andere bleibt da.
    expect(abwesenheitsGrund(weg, b)).toBeNull();
  });

  it('Brief von unterwegs zur Halbzeit, Rückkehr als Halt mit Brief und Ergebnis; Speichern und Laden unterwegs', () => {
    const { s, a } = vorNordklippen(3);
    const weg = brecheAuf(s, 'nordklippen', a, 3);
    expect(deserialisiere(serialisiere(weg))).toEqual(weg);
    const halb = bis(weg, weg.woche + 2);
    expect(halb.post.filter((x) => x.art === 'unterwegs')).toHaveLength(1);
    expect(unterwegs(halb)[0]!.halbzeit).toBe(true);
    const r = naechsteWoche(halb);
    expect(istUnterwegs(r.stand, a)).toBe(false);
    const brief = r.stand.post.find((x) => x.art === 'rueckkehr')!;
    expect(brief.drachenId).toBe(a);
    expect(r.halte.map((h) => h.art)).toContain('rueckkehr');
    expect(haltInfo(r.stand).halte.find((h) => h.art === 'rueckkehr')).toMatchObject({ ort: 'post', briefId: brief.id });
    expect(r.stand.drachen[a]!.lebensbuch.at(-1)!.art).toMatch(/expedition|fundstueck/);
    const e = r.stand.expeditionen!.erlebt.nordklippen!;
    expect(e.versuche).toBe(1);
    if (e.gelungen !== undefined) {
      expect(r.stand.ausfluege.gegenstaende).toEqual(expect.arrayContaining(['bruchschluessel', 'rohgranat']));
      expect(r.stand.ausfluege.geruechte).toContain('kristallhoehlen');
      expect(pruefeExpedition(r.stand, 'nordklippen', a, 2)).toMatch(/schon gelungen/);
      expect(karte(r.stand).kueste.expeditionen[0]).toMatchObject({ zustand: 'abgeschlossen' });
    } else {
      expect(r.stand.drachen[a]!.erschoepfung).toBeGreaterThanOrEqual(EXPEDITION.erschoepfungMisserfolg);
    }
  });

  it('Kundschafterin Merle begleitet Expeditionen fest gegen das Expeditions-Honorar, ohne Anstellung', () => {
    const { s, a } = vorNordklippen(2);
    expect(pruefeExpedition(s, 'nordklippen', a, 2)).toBeNull();
    expect(expeditionsPlanung(s, 'nordklippen').begleitung).toBe(EXPEDITION.absender);
    const weg = brecheAuf(s, 'nordklippen', a, 2);
    const nach = bis(weg, weg.woche + 2);
    expect(nach.post.find((b) => b.art === 'rueckkehr')!.absender).toBe(EXPEDITION.absender);
  });

  it('Erfolg folgt den Werten: starke Drachen schaffen es öfter; Scheitern ist nie endgültig', () => {
    const quote = (entwicklung: number) => {
      let gelungen = 0;
      for (let seed = 1; seed <= 30; seed++) {
        const { s, a } = vorNordklippen(seed, entwicklung);
        const r = bis(brecheAuf(s, 'nordklippen', a, 2), s.woche + 2);
        if (r.expeditionen!.erlebt.nordklippen!.gelungen !== undefined) gelungen++;
      }
      return gelungen / 30;
    };
    const stark = quote(1);
    const schwach = quote(0.2);
    expect(stark).toBeGreaterThan(schwach);
    // Ein passender, trainierter Drache (Funkendrache für Ausdauer/Wendigkeit) schafft es mit genug Zeit in wenigen Versuchen.
    for (let seed = 1; seed <= 8; seed++) {
      let { s, b } = vorNordklippen(seed, 0.75);
      let versuche = 0;
      while (s.expeditionen?.erlebt.nordklippen?.gelungen === undefined && versuche < 12) {
        s = aendereDrache(s, b, { erschoepfung: 0 });
        s = bis(brecheAuf(s, 'nordklippen', b, 3), s.woche + 3);
        versuche++;
      }
      expect(versuche, `Seed ${seed}`).toBeLessThan(12);
    }
  });

  it('zwei Expeditionen zugleich mit zwei Drachen; jede kommt für sich zurück', () => {
    const { s, a, b } = vorNordklippen(6);
    let x = mitGegenstaenden({ ...s, ausfluege: { ...s.ausfluege, geruechte: ['kristallhoehlen'] } }, 'laterne');
    x = brecheAuf(brecheAuf(x, 'nordklippen', a, 2), 'kristallhoehlen', b, 3);
    expect(unterwegs(x).map((u) => u.drachenId).sort()).toEqual([a, b].sort());
    expect(pruefeVerkauf(x, b)).toMatch(/Expedition/);
    x = bis(x, s.woche + 2);
    expect(istUnterwegs(x, a)).toBe(false);
    expect(istUnterwegs(x, b)).toBe(true);
    x = bis(x, s.woche + 3);
    expect(unterwegs(x)).toEqual([]);
    expect(x.post.filter((p) => p.art === 'rueckkehr')).toHaveLength(2);
    expect(x.expeditionen!.erlebt.kristallhoehlen!.versuche).toBe(1);
  });

  it('dieselbe Expedition mit demselben Stand geht gleich aus (eigener Zufallsstrom)', () => {
    const { s, a } = vorNordklippen(5);
    const r1 = bis(brecheAuf(s, 'nordklippen', a, 2), s.woche + 2);
    const r2 = bis(brecheAuf(s, 'nordklippen', a, 2), s.woche + 2);
    expect(r1.expeditionen).toEqual(r2.expeditionen);
  });

  it('der Himmelsgletscher bringt die Eisblume in die Vitrine, nur im Flug', () => {
    const { s, a } = werkstatt(2, 1);
    let x = mitGegenstaenden({ ...s, ausfluege: { ...s.ausfluege, geruechte: ['gletscher'] } }, 'fernrohr', 'proviant', 'seil');
    expect(pruefeExpedition(aendereDrache(x, a, { bindung: 20 }), 'himmelsgletscher', a, 3)).toMatch(/Nur im Flug/);
    let n = 0;
    while (x.expeditionen?.erlebt.himmelsgletscher?.gelungen === undefined && n < 10) {
      x = aendereDrache(x, a, { erschoepfung: 0 });
      x = bis(brecheAuf(x, 'himmelsgletscher', a, 4), x.woche + 4);
      n++;
    }
    expect(x.trophaeenzimmer?.fundstuecke.map((f) => f.id)).toContain('gletscherkristall');
    expect(abenteuerbuch(x).seiten.find((p) => p.ziel === 'wolkenkamm')!.eintraege[0]).toMatchObject({ art: 'expedition', zustand: 'abgeschlossen' });
  });

  it('„Weiter“ hält bei der Rückkehr; der Drache ist danach wieder überall nennbar', () => {
    const { s, a } = vorNordklippen(4);
    let x = brecheAuf(s, 'nordklippen', a, 2);
    let halt = null;
    for (let i = 0; i < 6 && !halt; i++) {
      const r = weiter(x);
      x = r.stand;
      halt = r.halte.find((h) => h.art === 'rueckkehr') ?? null;
    }
    expect(halt).not.toBeNull();
    expect(abwesenheitsGrund(x, a)).toBeNull();
    expect(eigeneDrachen(x).some((d) => d.id === a)).toBe(true);
  });
});

// ---------------------------------------------------------------- Keine Sackgasse

/** Abstrakter Stand für Teil 3: Gerüchte, Gegenstände, abgeschlossene Szenen und Erledigtes (`expedition:`/`rezept:`). */
function norm(a: Ausflugsstand): Ausflugsstand {
  const erlebt = Object.fromEntries(Object.entries(a.erlebt).filter(([, e]) => e.abgeschlossen !== undefined)
    .map(([id]) => [id, { anzahl: 1, ersteWoche: 0, ersterDrache: 'D', gewaehlt: [], abgeschlossen: 0 }]));
  return { erlebt, geruechte: [...a.geruechte].sort(), gegenstaende: [...a.gegenstaende].sort() };
}
const key = (a: Ausflugsstand) => JSON.stringify([Object.keys(a.erlebt).sort(), a.geruechte, a.gegenstaende]);
const erledigt = (a: Ausflugsstand, k: string): Ausflugsstand => ({ ...a, erlebt: { ...a.erlebt, [k]: { anzahl: 1, ersteWoche: 0, ersterDrache: 'D', gewaehlt: [], abgeschlossen: 0 } } });

function nach(a: Ausflugsstand, def: AusflugSzeneDef, wahl: 0 | 1, e: AusflugErgebnisDef): Ausflugsstand {
  return norm(vermerkeSzene({
    ...a,
    geruechte: e.geruecht && !a.geruechte.includes(e.geruecht) ? [...a.geruechte, e.geruecht] : a.geruechte,
    gegenstaende: e.gegenstand && !a.gegenstaende.includes(e.gegenstand) ? [...a.gegenstaende, e.gegenstand] : a.gegenstaende,
  }, def, wahl, 'D', 0, e.schliesstAb === true));
}

/** Folgestände: Szenen (beide Ausgänge), Händler, Expeditionen (gelungen oder umgekehrt), Rezepte. */
function schritte(a: Ausflugsstand, szenen: readonly AusflugSzeneDef[]): Ausflugsstand[] {
  const neu: Ausflugsstand[] = [];
  for (const sz of szenen) {
    if (!szeneMoeglich(sz, a)) continue;
    sz.wahl.forEach((w, i) => {
      if (!alleErfuellt(w.voraussetzungen, a)) return;
      neu.push(nach(a, sz, i as 0 | 1, w.ergebnis));
      if (w.misslungen) neu.push(nach(a, sz, i as 0 | 1, w.misslungen));
    });
  }
  for (const g of GEGENSTAND_IDS) {
    if (GEGENSTAENDE[g].herkunft.art === 'haendler' && !a.gegenstaende.includes(g)) neu.push(norm({ ...a, gegenstaende: [...a.gegenstaende, g] }));
  }
  for (const id of EXPEDITION_IDS) {
    const def: ExpeditionDef = EXPEDITIONEN[id];
    if (a.erlebt[`expedition:${id}`] || !alleErfuellt(def.bekannt, a) || !def.braucht.every((g) => a.gegenstaende.includes(g))) continue;
    neu.push(a); // umgekehrt: nichts ändert sich
    neu.push(norm(erledigt({
      ...a, gegenstaende: [...new Set([...a.gegenstaende, ...(def.erfolg.gegenstaende ?? [])])],
      geruechte: [...new Set([...a.geruechte, ...(def.erfolg.geruecht ? [def.erfolg.geruecht] : [])])],
    }, `expedition:${id}`)));
  }
  for (const id of REZEPT_IDS) {
    const r: RezeptDef = REZEPTE[id];
    if (a.erlebt[`rezept:${id}`] || !r.zutaten.every((g) => a.gegenstaende.includes(g))) continue;
    const g = gefertigterGegenstand(r.ergebnis);
    const ohne = a.gegenstaende.filter((x) => !(r.zutaten as readonly GegenstandId[]).includes(x));
    neu.push(norm(erledigt({ ...a, gegenstaende: g ? [...ohne, g] : ohne }, `rezept:${id}`)));
  }
  return neu;
}

describe('Erreichbarkeit in Teil 3: keine Sackgasse, kein Kreis', () => {
  it('aus jedem erreichbaren Stand lassen sich noch alle Expeditionen und Rezepte erledigen', () => {
    // Nur, was Teil 3 betrifft: das Wrack (es kündigt die erste Expedition an) und die Szenen hinter der Werkbank.
    const angekuendigt = new Set<string>(EXPEDITION_IDS.flatMap((id) => EXPEDITIONEN[id].bekannt.flatMap((v) => (v.art === 'geruecht' ? [v.geruecht] : []))));
    const szenen = AUSFLUG_SZENEN.filter((x) => x.id.startsWith('wrack-') || WERKBANK_SZENEN.some((w) => w.id === x.id)
      || x.wahl.some((w) => w.ergebnis.geruecht === 'wrack' || (w.ergebnis.geruecht !== undefined && angekuendigt.has(w.ergebnis.geruecht))));
    const teil3Rezepte = REZEPT_IDS.filter((id) => REZEPTE[id].ergebnis.art !== 'bannstueck' && id !== 'magnetangel');
    const ziel = [...EXPEDITION_IDS.map((id: ExpeditionId) => `expedition:${id}`), ...teil3Rezepte.map((id) => `rezept:${id}`)];
    const start = norm({ erlebt: {}, geruechte: [], gegenstaende: [] });
    const staende = new Map([[key(start), start]]);
    const kanten = new Map<string, string[]>();
    const offen = [start];
    while (offen.length > 0) {
      const a = offen.pop()!;
      const nachher = schritte(a, szenen);
      kanten.set(key(a), nachher.map(key));
      for (const b of nachher) {
        if (staende.has(key(b))) continue;
        staende.set(key(b), b);
        offen.push(b);
      }
    }
    const fertig = new Set([...staende].filter(([, a]) => ziel.every((k) => a.erlebt[k])).map(([k]) => k));
    expect(fertig.size).toBeGreaterThan(0);
    let gewachsen = true;
    while (gewachsen) {
      gewachsen = false;
      for (const [k, n] of kanten) {
        if (!fertig.has(k) && n.some((x) => fertig.has(x))) {
          fertig.add(k);
          gewachsen = true;
        }
      }
    }
    expect([...staende.keys()].filter((k) => !fertig.has(k))).toEqual([]);
  });
});

// ---------------------------------------------------------------- Qualität und Ausgang (2026-11-17)

/** Rang einer Einschätzung, um Richtungen zu vergleichen. */
const RANG = { schwer: 0, machbar: 1, leicht: 2 } as const;
const kandidat = (s: Spielstand, id: ExpeditionId, d: string, w?: number) => expeditionsPlanung(s, id, w).kandidaten.find((k) => k.drachenId === d)!;
const summe = (s: Spielstand, id: ExpeditionId, d: string, w?: number) => aussichtsPunkte(s, id, d, w).summe;

describe('Expeditionen: Einflüsse, Güte, Glücksbringer, Wildfang', () => {
  it('jeder Einfluss der gestrafften Formel wirkt in die richtige Richtung: Werte, Wesen, Dauer, Versuche; Glücksbringer sind reine Andenken', () => {
    const { s, a } = vorNordklippen(1, 0.5);
    const basis = summe(s, 'nordklippen', a);
    // Glücksbringer verändern die Aussicht nicht mehr (ADR 0037: reine Hort-/Gestüts-Andenken).
    const klee = aendereDrache(s, a, { gluecksbringer: ['kleeblatt'] });
    expect(summe(klee, 'nordklippen', a)).toBe(basis);
    // Mehr Zeit hebt die Aussicht.
    expect(summe(s, 'nordklippen', a, 3) - basis).toBe(EXPEDITION.jeWocheMehr);
    expect(RANG[kandidat(s, 'nordklippen', a, 3).einschaetzung!]).toBeGreaterThanOrEqual(RANG[kandidat(s, 'nordklippen', a).einschaetzung!]);
    // Frühere Versuche heben die Aussicht einmalig gedeckelt (kein unbegrenztes Stapeln).
    const versucht1: Spielstand = {
      ...s,
      expeditionen: { unterwegs: [], erlebt: { nordklippen: { versuche: 1, ersteWoche: 0, ersterDrache: a } } },
    };
    const versucht5: Spielstand = {
      ...s,
      expeditionen: { unterwegs: [], erlebt: { nordklippen: { versuche: 5, ersteWoche: 0, ersterDrache: a } } },
    };
    expect(summe(versucht1, 'nordklippen', a) - basis).toBe(EXPEDITION.jeVersuch);
    expect(summe(versucht5, 'nordklippen', a) - basis).toBe(EXPEDITION.maxVersuchsBonus);
  });

  it('das Kleeblatt findet ein Drache bei den Pilzen im Wald; es liegt in seinem Hort', () => {
    const { s, a } = werkstatt();
    const def = AUSFLUG_SZENEN.find((x) => x.id === 'wald-pilze')!;
    const imWald = { ...s, zuwendung: { ...s.zuwendung, ausflug: { drachenId: a, ziel: def.ziel, szene: def.id, woche: s.woche } } };
    const r = waehleImAusflug(imWald, 0);
    expect(r.stand.drachen[a]!.gluecksbringer).toEqual(['kleeblatt']);
    expect(r.ergebnis.wirkungen.join(' ')).toMatch(/Kleeblatt/);
    // ein zweites Mal ändert nichts
    const nochmal = waehleImAusflug({ ...r.stand, zuwendung: { ...r.stand.zuwendung, ausflug: { drachenId: a, ziel: def.ziel, szene: def.id, woche: s.woche } } }, 0);
    expect(nochmal.stand.drachen[a]!.gluecksbringer).toEqual(['kleeblatt']);
  });

  it('Güte: über viele Seeds kommen knapp, gelungen und glänzend vor; glänzend bringt die Zugabe, knapp mehr Erschöpfung', () => {
    const gueten = new Map<string, number>();
    for (let seed = 1; seed <= 40; seed++) {
      const { s, a } = vorNordklippen(seed, 1);
      const r = bis(brecheAuf(s, 'nordklippen', a, 3), s.woche + 3);
      const e = r.expeditionen!.erlebt.nordklippen!;
      const g = e.guete ?? 'umgekehrt';
      gueten.set(g, (gueten.get(g) ?? 0) + 1);
      const brief = r.post.find((b) => b.art === 'rueckkehr')!;
      if (g === 'glaenzend') {
        expect(r.expeditionen!.gluecksbringer, `Seed ${seed}`).toEqual(['sturmglas']);
        expect(brief.folgen!.join(' ')).toMatch(/Sturmglas/);
      }
      if (g !== 'umgekehrt') expect(brief.folgen!.some((f) => f.startsWith('Ausgang:'))).toBe(true);
      expect(brief.folgen!.some((f) => /^(Geholfen hat|Es fehlte an)/.test(f)), `Seed ${seed}`).toBe(true);
    }
    for (const g of ['knapp', 'gelungen', 'glaenzend']) expect(gueten.get(g) ?? 0, `${g}: ${JSON.stringify([...gueten])}`).toBeGreaterThan(0);
  });

  it('Wildfang: braucht eine freie Box; gelungen kommt ein scheues, junges Wildtier in den Stall, einmalig', () => {
    let { s, a } = werkstatt(3, 1);
    s = mitGegenstaenden({ ...s, ausfluege: { ...s.ausfluege, geruechte: ['wildweiden'] } }, 'seil', 'proviant');
    const voll = { ...s, gebaeude: { ...s.gebaeude, stall: 1 } };
    const fueller = fuegeTierHinzu(voll, { geschlecht: 'maennlich' });
    expect(pruefeExpedition(fueller.stand, 'wildweiden', a, 3)).toMatch(/freie Box/);
    const vorher = eigeneDrachen(s).length;
    let n = 0;
    while (s.expeditionen?.erlebt.wildweiden?.gelungen === undefined && n < 10) {
      s = aendereDrache(s, a, { erschoepfung: 0 });
      s = bis(brecheAuf(s, 'wildweiden', a, 4), s.woche + 4);
      n++;
    }
    const neu = eigeneDrachen(s).filter((d) => d.kennzeichen.startsWith('WF-'));
    expect(eigeneDrachen(s).length).toBe(vorher + 1);
    expect(neu).toHaveLength(1);
    expect(neu[0]!.bindung).toBeLessThan(20);
    expect(neu[0]!.lebensbuch[0]!.text).toMatch(/Wildfang/);
    expect(pruefeExpedition(s, 'wildweiden', a, 3)).toMatch(/schon gelungen/);
    expect(deserialisiere(serialisiere(s))).toEqual(s);
  });

  it('alte Stände ohne Güte und Glücksbringer laden und rechnen weiter', () => {
    const { s, a } = vorNordklippen(2);
    const alt = { ...s, ausfluege: { ...s.ausfluege, geruechte: [...s.ausfluege.geruechte, 'kristallhoehlen' as const], gegenstaende: [...s.ausfluege.gegenstaende, 'laterne' as const] }, expeditionen: { unterwegs: [], erlebt: { nordklippen: { versuche: 1, ersteWoche: 0, ersterDrache: a, gelungen: 3 } } } };
    const geladen = deserialisiere(serialisiere(alt));
    expect(expeditionen(geladen).find((x) => x.id === 'nordklippen')!.zustand).toBe('gelungen');
    expect(kandidat(geladen, 'kristallhoehlen', a).einfluesse.length).toBeGreaterThan(0);
  });
});
