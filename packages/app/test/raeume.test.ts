import { describe, expect, it } from 'vitest';
import {
  DISZIPLINEN, GEBAEUDE, type GebaeudeId, type GeraetId, PERSONAL_KANDIDATEN, type Spielstand, baueAus, beendeWoche, gebaeudeInfo, kalender, kapazitaet, kaufeGeraet, kinderstubenPlaetze, neuesSpiel, stallDrachen,
  stellePersonalEin, PINNWAND, pinnwand, pruefeTechnikUeben, sehePinnwandAn, ungelesenePost,
} from '@drachen/kern';
import { BILDER, bild, erstesBild, gibtBild, istPlatzhalter, hintergrundBilder, kachelLagen, spriteGroesse } from '../src/raeume/bilder.ts';
import { NAVIGATION, RAEUME, raumSichtbar, sichtbareNavigation, szeneFuer, zurueckAus } from '../src/raeume/index.ts';
import type { Objekt, Szene, Variante } from '../src/raeume/typen.ts';
import { BUEHNE } from '../src/raeume/typen.ts';
import { STALL_MASSE, STALL_VARIANTEN } from '../src/raeume/daten/stall.ts';
import { BRUTHAUS_VARIANTEN } from '../src/raeume/daten/bruthaus.ts';
import { BOX_NEST, BOX_STALL } from '../src/raeume/daten/box.ts';
import { LABOR_VARIANTEN } from '../src/raeume/daten/labor.ts';
import { HOF } from '../src/raeume/daten/hof.ts';
import { HOF_GEBAEUDE } from '../src/raeume/hof.ts';
import { LABOR_GERAETE } from '../src/raeume/labor.ts';
import { ueberlappungen } from '../src/raeume/ebenen.ts';
import { type Rechteck, objektRahmen, polygonRahmen } from '../src/raeume/geometrie.ts';
import { ankerReihe, bilderrahmen, personalFigur } from '../src/raeume/hilfen.ts';
import { gebaeudeBild } from '../src/lib/trainingsplatz.ts';
import { boxtuerZustand, jungtierTuerHoehe } from '../src/raeume/stall.ts';
import { tuerHoehe } from '@drachen/darstellung';
import { NADEL_NEU, PLAN_BILD, postHoehe } from '../src/raeume/kontor.ts';
import { pruefeBildteil, pruefeEingemalt } from './herkunft.ts';
import { ARBEITSWAND, KONTOR_BREITE, KONTOR_VARIANTEN, NADEL_NEU_HOEHE, ZETTEL } from '../src/raeume/daten/kontor.ts';
import { AUSHANG } from '../src/raeume/stadt.ts';
import { weltBreite } from '../src/lib/komponenten/buehnenpassung.ts';
import { FEUER_JE_MODUS } from '../src/raeume/bruthaus.ts';
import { imGehege } from '../src/raeume/haendlerhof.ts';
import { HAENDLERHOF } from '../src/raeume/daten/haendlerhof.ts';
import { drachenMassstab, referenzDarstellung } from '../src/raeume/drachenmassstab.ts';
import { type BrutModus, aussehenVon, reineArt } from '@drachen/kern';
import { RAUM_IDS, type RaumId, fensterAusText } from '../src/lib/fenster.ts';
import { DEMOS } from '../src/lib/demo.ts';

const reich = (s: Spielstand, geld = 99999): Spielstand => ({ ...s, gestuet: { ...s.gestuet, geld } });
const alleVarianten = (): Variante[] => Object.values(RAEUME).flatMap((r) => [...r.varianten]);
const objekteArt = <A extends Objekt['art']>(sz: Szene, art: A) => sz.objekte.filter((o): o is Extract<Objekt, { art: A }> => o.art === art);
const ids = (sz: Szene) => sz.objekte.map((o) => o.id);

/** Spielstand für die Kurzformen der Fenster-Adressen. */
const stand0 = neuesSpiel(1);
/** Kontor mit voller Pinnwand und Aktenschrank (ADR 0030). */
const mitPinnwand = DEMOS.kontor().stand;

describe('Raumdaten', () => {
  it('jede Variante nennt nur Bilder aus dem Manifest, auch für alle Jahreszeiten', () => {
    for (const v of alleVarianten()) {
      for (const h of Object.values(v.hintergrund)) {
        for (const b of hintergrundBilder(h!)) expect(gibtBild(b), `${v.id}: ${b}`).toBe(true);
      }
    }
  });

  it('Kacheln füllen die Weltbreite lückenlos', () => {
    for (const v of alleVarianten()) {
      const lagen = kachelLagen(v.hintergrund.standard);
      const rechts = Math.max(...lagen.map((l) => l.x + l.breite));
      expect(Math.abs(rechts - weltBreite(v.breite, v.seitenreserve)), v.id).toBeLessThan(2);
      expect(lagen[0]!.x).toBe(0);
    }
  });

  it('Anker, Masken und Flächen liegen auf der Bühne', () => {
    for (const v of alleVarianten()) {
      for (const [id, a] of Object.entries(v.anker)) {
        expect(a.x, `${v.id}/${id}`).toBeGreaterThanOrEqual(0);
        expect(a.x, `${v.id}/${id}`).toBeLessThanOrEqual(v.breite);
        expect(a.y, `${v.id}/${id}`).toBeGreaterThanOrEqual(0);
        expect(a.y, `${v.id}/${id}`).toBeLessThanOrEqual(BUEHNE.hoehe);
      }
      for (const p of [...v.masken, ...Object.values(v.flaechen)]) {
        expect(p.length).toBeGreaterThanOrEqual(3);
        for (const [x, y] of p) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(v.breite);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(BUEHNE.hoehe);
        }
      }
      expect(v.weltmassstab).toBeGreaterThan(0);
    }
  });

  it('jede Stall-Stufe hat genau so viele Boxen wie der Kern (3, 5, 8), je mit Tür, Trog, Schild, Rosetten und Fressplatz', () => {
    let s = reich(neuesSpiel(1));
    for (const [i, v] of STALL_VARIANTEN.entries()) {
      if (i > 0) s = baueAus(s, 'stall');
      const tueren = ankerReihe(v, 'tuer');
      expect(tueren.length).toBe(kapazitaet(s, 'stall'));
      for (let n = 1; n <= tueren.length; n++) {
        for (const p of ['trog', 'schild', 'fressen', 'rosette']) expect(v.anker[`${p}-${n}`], `${v.id} ${p}-${n}`).toBeDefined();
        expect(v.flaechen[`tuer-${n}`], `${v.id} Fläche tuer-${n}`).toBeDefined();
      }
    }
  });

  it('Stall: Beim ersten Betreten ist die erste Box ganz im Bild', () => {
    for (const v of STALL_VARIANTEN) {
      const links = v.blickStart! - 800;
      expect(links, v.id).toBe(0);
      for (const [x] of v.flaechen['tuer-1']!) {
        expect(x, v.id).toBeGreaterThanOrEqual(links);
        expect(x, v.id).toBeLessThanOrEqual(links + 1600);
      }
    }
  });

  it('Stall von vorn in Drachenmaß: etwa vier Boxen je Bildschirm, Menschen ≈ 230 px, Trog und Rosetten an der Tür', () => {
    for (const v of STALL_VARIANTEN) {
      expect(v.drachen, v.id).toBe('nah');
      expect(v.masken, v.id).toHaveLength(0);
      const tueren = ankerReihe(v, 'tuer');
      // ≈ 4 Boxen je Bühnenbreite: Raster (Tür + Pfosten) 370–430 px
      for (let n = 1; n < tueren.length; n++) {
        const raster = tueren[n]!.x - tueren[n - 1]!.x;
        expect(raster, `${v.id} Raster ${n}`).toBeGreaterThan(370);
        expect(raster, `${v.id} Raster ${n}`).toBeLessThan(430);
      }
      for (const p of ankerReihe(v, 'person')) {
        expect(p.h).toBeGreaterThanOrEqual(220);
        expect(p.h).toBeLessThanOrEqual(250);
      }
      for (const [i, tuer] of tueren.entries()) {
        const n = i + 1, id = `${v.id} Tür ${n}`;
        const halb = tuer.b! / 2;
        const trog = v.anker[`trog-${n}`]!, fressen = v.anker[`fressen-${n}`]!, schild = v.anker[`schild-${n}`]!;
        const rosette = v.anker[`rosette-${n}`]!;
        // Türöffnung in Drachenmaß: Türkante ≈ 1,5 m über dem Gang, Öffnung darüber ≥ 2,5 m (Mensch 1,8 m ≈ 232 px)
        const [, oben] = v.flaechen[`tuer-${n}`]![0]!, [, unten] = v.flaechen[`tuer-${n}`]![2]!;
        expect(unten - tuer.y, id).toBeGreaterThan(170);
        expect(tuer.y - oben, id).toBeGreaterThan(320);
        // Trog hängt rechts an der Halbtür, Rosetten links, beides innerhalb der Tür; der Fressplatz liegt auf der Kante
        expect(trog.x, id).toBeGreaterThan(tuer.x);
        expect(trog.x + trog.b! / 2, id).toBeLessThanOrEqual(tuer.x + halb);
        expect(trog.y, id).toBeGreaterThan(tuer.y);
        // Schnauzenspitze im Trog: knapp unter der Türkante, über dem Fuß des Trogs
        expect(fressen.y, id).toBeGreaterThan(tuer.y);
        expect(fressen.y, id).toBeLessThan(tuer.y + 15);
        expect(fressen.y, id).toBeLessThan(trog.y);
        expect(Math.abs(fressen.x - trog.x), id).toBeLessThan(trog.b! / 2);
        expect(rosette.x, id).toBeGreaterThan(tuer.x - halb);
        expect(rosette.x + 2 * STALL_MASSE.rosettenAbstand + 18, id).toBeLessThan(trog.x - trog.b! / 2);
        // Namensschild am Sturz, unterhalb des Raumtitels
        expect(Math.abs(schild.x - tuer.x), id).toBeLessThan(2);
        expect(schild.y, id).toBeGreaterThanOrEqual(130);
        expect(schild.y, id).toBeLessThan(tuer.y - 300);
      }
    }
  });

  it('jede Bruthaus-Stufe hat so viele Nester wie der Kern (2, 4, 6)', () => {
    let s = reich(neuesSpiel(1));
    for (const [i, v] of BRUTHAUS_VARIANTEN.entries()) {
      if (i > 0) s = baueAus(s, 'bruthaus');
      expect(ankerReihe(v, 'nest').length).toBe(kapazitaet(s, 'bruthaus'));
    }
  });

  it('Kinderstube: so viele Plätze wie der Kern (1, 1, 2); die Jungtiere stehen frei von Nestern, Feuer, Thermometer und Schild', () => {
    let s = reich(neuesSpiel(1));
    const rahmen = (a: { x: number; y: number; b?: number; h?: number }): Rechteck => ({ x0: a.x - (a.b ?? 0) / 2, y0: a.y - (a.h ?? 0), x1: a.x + (a.b ?? 0) / 2, y1: a.y });
    for (const [i, v] of BRUTHAUS_VARIANTEN.entries()) {
      if (i > 0) s = baueAus(s, 'bruthaus');
      const plaetze = ankerReihe(v, 'kinderstube');
      expect(plaetze.length, v.id).toBe(kinderstubenPlaetze(s));
      const schild = v.anker['kinderstube']!;
      const hindernisse = [
        ...ankerReihe(v, 'nest').map((a, k) => ({ id: `nest-${k + 1}`, umfang: rahmen(a) })),
        { id: 'feuer', umfang: rahmen(v.anker['feuer']!) },
        { id: 'thermometer', umfang: rahmen(v.anker['thermometer']!) },
        // das Schild sitzt mit seiner Mitte auf dem Anker
        { id: 'schild', umfang: { x0: schild.x - (schild.b ?? 0) / 2, y0: schild.y - (schild.h ?? 0) / 2, x1: schild.x + (schild.b ?? 0) / 2, y1: schild.y + (schild.h ?? 0) / 2 } },
      ];
      // Jungtier an der Wand (Raumklasse `brut`, mit Tiefe): etwa 340 × 200 px mal Tiefe
      const tiere = plaetze.map((a, k) => {
        const t = a.tiefe ?? 1;
        return { id: `kinderstube-${k + 1}`, umfang: { x0: a.x - 170 * t, y0: a.y - 200 * t, x1: a.x + 170 * t, y1: a.y } };
      });
      for (const tier of tiere) expect(ueberlappungen([tier, ...hindernisse]).filter((u) => u.a === tier.id), `${v.id}/${tier.id}`).toEqual([]);
      expect(ueberlappungen(tiere), v.id).toEqual([]);
    }
  });

  it('Sprites im Manifest haben Fußpunkt und Standfläche', () => {
    for (const [id, e] of Object.entries(BILDER)) {
      if (e.art !== 'sprite') continue;
      expect(e.fuss, id).toHaveLength(2);
      expect(e.stand, id).toHaveLength(2);
    }
  });
});

describe('Szenen aus dem Spielstand', () => {
  const start = neuesSpiel(4711);

  it('Übersicht: Kontor, Stall und Bruthaus in Stufe 1, kein Labor, keine Bauschilder, keine Bauplätze, Tor zur Stadt', () => {
    const sz = szeneFuer('hof', start);
    const gebaeude = objekteArt(sz, 'bild').filter((o) => o.id.startsWith('gebaeude-'));
    // je Jahreszeit ein eigenes Bild (Bodenkontakt), der Start ist im Frühling
    expect(gebaeude.map((g) => g.bild.replace(/-(fruehling|herbst|winter)$/, '')).sort()).toEqual(['hof/bruthaus-1', 'hof/kontor-1', 'hof/stall-1']);
    expect(ids(sz).filter((i) => i.startsWith('ausbau-'))).toHaveLength(0);
    expect(ids(sz).filter((i) => i.startsWith('bauplatz-'))).toHaveLength(0);
    expect(sz.flaechen.find((f) => f.id === 'tor')?.hotspot.aktion).toEqual({ art: 'raum', raum: 'stadt' });
  });

  it('Übersicht ohne Briefkasten; Ortsschilder nur mit Taste H, mit den Namen der Leiste (Spieltest 2, Nr. 9; U2)', () => {
    const sz = szeneFuer('hof', start);
    expect(ungelesenePost(start)).toBeGreaterThan(0);
    expect(ids(sz)).not.toContain('briefkasten');
    expect(sz.schilder.map((x) => x.text)).toEqual(['Stall', 'Bruthaus', 'Kontor', 'Sonnenwiese', 'Stadt']);
    expect(sz.schilder.every((x) => x.nurMitHotspots && !x.hotspot)).toBe(true);
    // Der Kern nennt die Gebäude, die Raumdefinition die Orte der Leiste: gleiche Namen
    for (const g of HOF_GEBAEUDE) expect(gebaeudeInfo(start, g.id).name).toBe(RAEUME[g.raum].name);
  });

  it('Stall: Stallbursche und Coaches stehen im Gang vor dem Wandfuß, keiner vor einer Tür (Spieltest 2, Nr. 8)', () => {
    const halb = STALL_MASSE.person * 0.42 / 2;
    for (const v of STALL_VARIANTEN) {
      const tueren = ankerReihe(v, 'tuer');
      for (const p of ankerReihe(v, 'person')) {
        expect(p.y, v.id).toBeGreaterThan(tueren[0]!.y + 200);
        for (const t of tueren) expect(Math.abs(p.x - t.x), `${v.id}: Person bei ${p.x}`).toBeGreaterThan(t.b! / 2 + halb);
      }
    }
  });

  it('Labor erst nach dem Bau: nicht auf der Übersicht, nicht in der Leiste, nicht im Menü', () => {
    expect(sichtbareNavigation(start).map((n) => n.raum)).not.toContain('labor');
    expect(raumSichtbar(start, 'labor')).toBe(false);
    const gebaut = baueAus(start, 'labor');
    expect(sichtbareNavigation(gebaut).map((n) => n.raum)).toContain('labor');
    expect(ids(szeneFuer('hof', gebaut))).toContain('gebaeude-labor');
  });

  it('Übersicht im Winter: Winterbild und Winter-Sprites, fehlende per Filter', () => {
    let s = start;
    while (kalender(s.woche).jahreszeit !== 'winter') s = { ...s, woche: s.woche + 1 };
    const sz = szeneFuer('hof', s);
    expect(sz.hintergrund).toBe('hof/hof-winter');
    expect(sz.winter).toBe(true);
    const stall = objekteArt(sz, 'bild').find((o) => o.id === 'gebaeude-stall')!;
    expect(stall.bild).toBe('hof/stall-1-winter');
  });

  it('Übersicht: kein Gebäude ragt über den Bühnenrand oder unter den Raumtitel, in jeder Stufe und Jahreszeit', () => {
    // Raumtitel oben (Etikett „Gestüt Aschenhorst“, 282 × 57 Bühnenpixel, Mitte `HOF.titelMitte`); Abnahme 2026-11-14:
    // Labor und Bruthaus waren oben angeschnitten. Geprüft wird das Rechteck des Bilds (Fußpunkt laut Manifest, Breite
    // bzw. Höhe am Anker).
    const RAND = 24;
    const TITEL = { x0: HOF.titelMitte! - 141, x1: HOF.titelMitte! + 141, unten: 75 };
    let s = reich(start);
    for (let stufe = 1; stufe <= 3; stufe++) {
      if (stufe > 1) for (const g of ['stall', 'labor', 'bruthaus', 'kontor'] as const) s = baueAus(s, g);
      for (let w = 0; w < 24; w += 6) {
        const sz = szeneFuer('hof', { ...s, woche: s.woche + w });
        for (const o of objekteArt(sz, 'bild').filter((b) => b.id.startsWith('gebaeude-'))) {
          const e = bild(o.bild);
          const { b, h } = spriteGroesse(o.bild, o.b !== undefined ? { b: o.b } : { h: o.h! });
          const [u, v] = e.fuss ?? [0.5, 1];
          const x0 = o.x - u * b, y0 = o.y - v * h;
          const id = `Stufe ${stufe}, Woche ${s.woche + w}: ${o.bild}`;
          expect(y0, id).toBeGreaterThanOrEqual(RAND);
          expect(y0 + h, id).toBeLessThanOrEqual(BUEHNE.hoehe - RAND);
          if (x0 < TITEL.x1 && x0 + b > TITEL.x0) expect(y0, `${id} unter dem Raumtitel`).toBeGreaterThanOrEqual(TITEL.unten);
        }
      }
    }
  });

  it('Übersicht: der Raumtitel bleibt auch bei langem Gestütsnamen frei von den Gebäuden', () => {
    // Der Name darf 30 Zeichen haben (MenueFenster); „Gestüt …“ wäre dann in einer Zeile ≈ 560 Bühnenpixel breit und
    // läge über Labor und Bruthaus (gemessen 2026-11-14). Der Titel bricht deshalb ab `titelBreite` um (Buehne.svelte).
    // Geprüft: Der Streifen um `titelMitte` in dieser Breite ist frei, bis vier Zeilen Titel (26 px Schrift,
    // Zeilenhöhe 1,1, Etikett 2 × 14 px) und 6 px Abstand.
    const breite = HOF.titelBreite!;
    expect(breite).toBeGreaterThanOrEqual(240);
    const mitte = HOF.titelMitte ?? 800;
    const streifen = { x0: mitte - breite / 2 - 6, x1: mitte + breite / 2 + 6, unten: 10 + 4 * 26 * 1.1 + 28 + 6 };
    let s = reich(start);
    for (let stufe = 1; stufe <= 3; stufe++) {
      if (stufe > 1) for (const g of ['stall', 'labor', 'bruthaus', 'kontor'] as const) s = baueAus(s, g);
      for (let w = 0; w < 24; w += 6) {
        const sz = szeneFuer('hof', { ...s, woche: s.woche + w });
        expect(sz.variante.titelBreite).toBe(breite);
        for (const o of objekteArt(sz, 'bild').filter((b) => b.id.startsWith('gebaeude-'))) {
          const e = bild(o.bild);
          const { b, h } = spriteGroesse(o.bild, o.b !== undefined ? { b: o.b } : { h: o.h! });
          const [u, v] = e.fuss ?? [0.5, 1];
          const x0 = o.x - u * b, y0 = o.y - v * h;
          const frei = x0 + b <= streifen.x0 || x0 >= streifen.x1 || y0 >= streifen.unten;
          expect(frei, `Stufe ${stufe}, Woche ${s.woche + w}: ${o.bild} (x ${Math.round(x0)}–${Math.round(x0 + b)}, oben ${Math.round(y0)})`).toBe(true);
        }
      }
    }
  });

  it('Ruheständler liegen auf der Sonnenwiese, ein Drache mit Seelenband streift über das Gelände', () => {
    const [a, b] = stallDrachen(start);
    const s: Spielstand = {
      ...start,
      drachen: { ...start.drachen, [a!.id]: { ...a!, status: 'ruhestand' }, [b!.id]: { ...b!, bindung: 90 } },
    };
    const sz = szeneFuer('hof', s);
    expect(ids(sz)).toContain(`wiese-${a!.id}`);
    expect(ids(sz)).toContain(`liebling-${b!.id}`);
    expect(['liegend', 'schlafend']).toContain(objekteArt(sz, 'drache').find((d) => d.id === `wiese-${a!.id}`)!.pose);
  });

  it('fehlende Ausbaustufen zeigen die höchste vorhandene als Platzhalter', () => {
    // alle Gebäudestufen sind inzwischen gemalt: Stufe 2 zeigt ihr eigenes Bild …
    const s = baueAus(reich(start), 'bruthaus');
    const b = objekteArt(szeneFuer('hof', s), 'bild').find((o) => o.id === 'gebaeude-bruthaus')!;
    expect(b.bild.replace(/-(fruehling|herbst|winter)$/, '')).toBe('hof/bruthaus-2');
    expect(b.platzhalter).toBeFalsy();
    // … und der Ersatz greift weiterhin, wenn ein Bild fehlt
    expect(erstesBild('hof/bruthaus-9', 'hof/bruthaus-1')).toEqual({ bild: 'hof/bruthaus-1', ersatz: true });
  });

  it('Stall: genau die beiden Gründer an ihren Türen, eine freie Box ohne Schild und Trog', () => {
    const sz = szeneFuer('stall', start);
    const drachen = objekteArt(sz, 'drache');
    expect(drachen.map((d) => d.drachenId).sort()).toEqual(stallDrachen(start).map((d) => d.id).sort());
    const troege = objekteArt(sz, 'bild').filter((o) => o.id.startsWith('trog-'));
    expect(troege).toHaveLength(2);
    // Trog an der Tür zeigt das Futter des Plans (gemalte Varianten)
    for (const t of troege) {
      expect(gibtBild(t.bild)).toBe(true);
      expect(t.bild).toMatch(/^stall\/tuertrog-/);
    }
    // gemaltes Namensschild mit Gravur je belegter Box, keine HTML-Schilder
    const schilder = objekteArt(sz, 'bild').filter((o) => o.id.startsWith('schild-'));
    expect(schilder).toHaveLength(2);
    for (const s of schilder) expect(s.beschriftung?.schrift).toBe('gravur');
    expect(sz.schilder).toHaveLength(0);
    // Türen: zwei führen in die Boxansicht, eine freie Box
    const tueren = sz.flaechen.filter((f) => f.id.startsWith('tuer-'));
    expect(tueren).toHaveLength(3);
    expect(tueren.filter((f) => f.hotspot.aktion.art === 'raum')).toHaveLength(2);
    expect(tueren.filter((f) => f.hotspot.aktion.art === 'fenster')).toHaveLength(1);
  });

  it('Stall: Drachen in der Boxtür-Pose im zentralen Darstellungsmaßstab; gemalte Schiefertafel', () => {
    const sz = szeneFuer('stall', start);
    for (const d of objekteArt(sz, 'drache')) {
      expect(d.massstab).toBeCloseTo(drachenMassstab('nah', start.drachen[d.drachenId]!.artanteile));
      expect(d.boxtuer).toBeDefined();
      const tuer = sz.variante.anker[`tuer-${d.anker!.split('-')[1]}`]!;
      expect(d.y).toBe(tuer.y);
      expect(d.boxtuer!.kante).toBe(tuer.y);
      expect(d.hotspot?.aktion).toEqual({ art: 'raum', raum: 'box', parameter: d.drachenId });
    }
    const tafel = sz.objekte.find((o) => o.id === 'tafel')!;
    expect(tafel.art).toBe('bild');
    if (tafel.art === 'bild') expect(tafel.beschriftung?.schrift).toBe('kreide');
  });

  it('Stall, Futterpose: Trog in zwei Ebenen um den Kopf, die Schnauze liegt am Anker im Trog', () => {
    expect(gibtBild('stall/tuertrog-rand')).toBe(true);
    let fressende = 0;
    for (let w = 1; w <= 40; w++) {
      const sz = szeneFuer('stall', { ...start, woche: w });
      const v = sz.variante;
      const bilder = objekteArt(sz, 'bild');
      for (const d of objekteArt(sz, 'drache')) {
        const n = d.anker!.split('-')[1];
        const tuer = v.anker[`tuer-${n}`]!;
        const hinten = bilder.find((o) => o.id === `trog-${n}`)!, vorn = bilder.find((o) => o.id === `trogrand-${n}`)!;
        // Der Trog hängt vor dem Drachen (Futter vor dem Hals); beim Fressen liegt der Kopf in eigener Ebene zwischen Trog
        // und vorderem Rand. Beide Trogebenen deckungsgleich am Anker trog-n
        expect(hinten.z ?? hinten.y).toBeGreaterThan(tuer.y);
        expect(vorn.z ?? vorn.y).toBeGreaterThan(hinten.z ?? hinten.y);
        if (d.boxtuer?.variante === 'fressen') {
          expect(d.boxtuer.kopfZ, `${w} ${n}`).toBeGreaterThan(hinten.z ?? hinten.y);
          expect(d.boxtuer.kopfZ, `${w} ${n}`).toBeLessThan(vorn.z ?? vorn.y);
          // Unter dem Trog schaut keine Schnauze hervor
          expect(d.boxtuer.sichtbarBis, `${w} ${n}`).toBeLessThan(objektRahmen(vorn)!.y1);
        } else expect(d.boxtuer?.kopfZ).toBeUndefined();
        expect([vorn.x, vorn.y, vorn.b]).toEqual([hinten.x, hinten.y, hinten.b]);
        expect(vorn.bild).toBe('stall/tuertrog-rand');
        if (d.boxtuer?.variante === 'fressen') {
          fressende++;
          const f = v.anker[`fressen-${n}`]!;
          expect(d.boxtuer.schnauze).toEqual([f.x, f.y]);
        } else expect(d.boxtuer?.schnauze).toBeUndefined();
      }
    }
    expect(fressende).toBeGreaterThan(0);
  });

  it('Boxtür-Zustand: dösend, fressend oder wach mit Blick nach links bzw. rechts – deterministisch je Woche', () => {
    const [a] = stallDrachen(start);
    const varianten = new Set<string>(), blicke = new Set<boolean>();
    for (let w = 1; w <= 60; w++) {
      const z = boxtuerZustand(a!, w, true);
      expect(boxtuerZustand(a!, w, true)).toEqual(z);
      varianten.add(z.variante);
      if (z.variante === 'wach') blicke.add(z.links);
      if (z.variante === 'fressen') expect(z.links).toBe(false);
      if (z.variante === 'doesen') expect(z.links).toBe(true);
    }
    expect(varianten).toContain('fressen');
    expect(varianten).toContain('wach');
    expect(blicke.size).toBe(2);
    // erschöpft → döst; ohne Futter im Trog frisst er nicht
    expect(boxtuerZustand({ ...a!, erschoepfung: 0.9 }, 5, true)).toEqual({ variante: 'doesen', links: true });
    for (let w = 1; w <= 30; w++) expect(boxtuerZustand(a!, w, false).variante).not.toBe('fressen');
  });

  it('Jungtiere schauen gerade so über die Tür: Türhöhe des ausgewachsenen Tiers, Erwachsene ohne Vorgabe', () => {
    const [a] = stallDrachen(start);
    expect(jungtierTuerHoehe(a!, start.woche)).toBeUndefined();
    const jung = { ...a!, geschluepft: start.woche - 3 };
    const hoehe = jungtierTuerHoehe(jung, start.woche);
    expect(hoehe).toBeGreaterThan(0);
    expect(hoehe).toBeCloseTo(tuerHoehe(aussehenVon(a!, start.woche)), 6);
    const sz = szeneFuer('stall', { ...start, drachen: { ...start.drachen, [a!.id]: jung } });
    const d = objekteArt(sz, 'drache').find((o) => o.drachenId === a!.id)!;
    expect(d.boxtuer?.tuerHoehe).toBeCloseTo(hoehe!, 1);
  });

  it('Stall Stufe 3 ist ein Panorama mit acht Boxen', () => {
    const s = baueAus(baueAus(reich(start), 'stall'), 'stall');
    const sz = szeneFuer('stall', s);
    expect(sz.breite).toBeGreaterThan(BUEHNE.breite);
    expect(sz.flaechen.filter((x) => x.id.startsWith('tuer-'))).toHaveLength(8);
  });

  it('Notunterbringung wird sichtbar, wenn mehr Drachen als Boxen da sind', () => {
    const [a] = stallDrachen(start);
    const kopien = Object.fromEntries([1, 2].map((n) => [`X${n}`, { ...a!, id: `X${n}`, rufname: `Kopie${n}`, name: `Kopie${n}` }]));
    const s: Spielstand = { ...start, drachen: { ...start.drachen, ...kopien } };
    const sz = szeneFuer('stall', s);
    expect(objekteArt(sz, 'drache')).toHaveLength(4);
    const warnschild = objekteArt(sz, 'bild').find((o) => o.id === 'warnschild');
    expect(warnschild?.beschriftung?.zeilen.map((z) => z.text)).toEqual(['1 Tier', 'ohne Box']);
    expect(warnschild?.hotspot?.text).toBe('Notunterbringung: 1 Tier ohne Box – Stall ausbauen');
    expect(warnschild?.hotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'ausbau', gebaeude: 'stall' } });
    expect(ids(sz).filter((i) => i.startsWith('stroh-'))).toHaveLength(1);
    expect(sz.titel).toContain('1 in Notunterbringung');
    expect(ids(szeneFuer('stall', start))).not.toContain('warnschild');
  });

  it('Bruthaus: das erste Ei liegt im Nest; ohne Schierlampe ein freier Platz auf dem Bord', () => {
    const sz = szeneFuer('bruthaus', start);
    expect(objekteArt(sz, 'ei')).toHaveLength(1);
    expect(sz.flaechen.some((f) => f.id === 'schierlampe-frei')).toBe(true);
    expect(ids(sz)).not.toContain('schierlampe');
    const s = kaufeGeraet(reich(start), 'schierlampe');
    expect(ids(szeneFuer('bruthaus', s))).toContain('schierlampe');
  });

  it('Bruthaus: nach dem Schlupf liegt ein unbenannter Schlüpfling im Nest', () => {
    let s = start;
    for (let i = 0; i < 2; i++) s = beendeWoche(s).stand;
    const sz = szeneFuer('bruthaus', s);
    const schluepfling = objekteArt(sz, 'drache');
    expect(schluepfling).toHaveLength(1);
    expect(schluepfling[0]!.hotspot?.aktion).toMatchObject({ art: 'fenster', fenster: { art: 'name' } });
  });

  it('Titelschild: führt in Räumen mit Ausbau zu ihrem Gebäude, auch auf der höchsten Stufe; sonst ist es kein Hotspot', () => {
    const gebaeude = Object.fromEntries(RAUM_IDS.flatMap((r) => (RAEUME[r].ausbau ? [[r, RAEUME[r].ausbau]] : [])));
    expect(gebaeude).toEqual({ stall: 'stall', bruthaus: 'bruthaus', labor: 'labor', kontor: 'kontor' });
    for (const [raum, g] of Object.entries(gebaeude)) {
      expect(szeneFuer(raum as RaumId, start).titelHotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'ausbau', gebaeude: g } });
    }
    expect(szeneFuer('hof', start).titelHotspot).toBeUndefined();
    const voll = baueAus(baueAus(reich(start), 'stall'), 'stall');
    expect(szeneFuer('stall', voll).titelHotspot?.text).toBe('Steinstall – Ausbau ansehen');
  });

  it('Labor: genau die gekauften Geräte und angestellten Wissenschaftler', () => {
    const leer = szeneFuer('labor', start);
    expect(ids(leer).filter((i) => i.startsWith('geraet-'))).toHaveLength(0);
    expect(leer.flaechen.filter((f) => f.id.startsWith('frei-'))).toHaveLength(Object.keys(LABOR_GERAETE).length);
    let s = baueAus(reich(start), 'labor');
    s = kaufeGeraet(kaufeGeraet(s, 'messstand'), 'pigmentprisma');
    s = stellePersonalEin(s, 'tieraerztin-hella');
    const sz = szeneFuer('labor', s);
    expect(ids(sz).filter((i) => i.startsWith('geraet-')).sort()).toEqual(['geraet-messstand', 'geraet-pigmentprisma']);
    expect(ids(sz)).toContain('person-tieraerztin-hella');
    expect(sz.flaechen.filter((f) => f.id.startsWith('frei-'))).toHaveLength(Object.keys(LABOR_GERAETE).length - 2);
    // keine gezeichnete Tafel mehr: Die Belegung steht im Raumtitel, die Übersicht öffnet ein gemalter Gegenstand
    expect(ids(sz)).not.toContain('tafel');
    expect(sz.titel).toMatch(/von \d+ Stellplätzen/);
    expect(sz.flaechen.find((f) => f.id === 'geraete')?.hotspot.aktion).toEqual({ art: 'fenster', fenster: { art: 'geraete' } });
  });

  it('Labor: alle Geräte jeder Stufe stehen frei – kein Gerät über einem anderen, der Anatomietafel oder den Fenstern, keines vor einer Person', () => {
    // Wichtige Bildelemente, aus den Hintergründen abgelesen (Fenster mit Sims, Anatomietafel mit Rahmen)
    const wichtig: Readonly<Record<string, readonly { id: string; umfang: Rechteck }[]>> = {
      'labor-1': [
        { id: 'fenster-links', umfang: { x0: 355, y0: 40, x1: 570, y1: 388 } },
        { id: 'fenster-rechts', umfang: { x0: 1030, y0: 40, x1: 1245, y1: 388 } },
      ],
      'labor-2': [
        { id: 'fenster-links', umfang: { x0: 355, y0: 40, x1: 570, y1: 388 } },
        { id: 'anatomietafel', umfang: { x0: 605, y0: 145, x1: 985, y1: 428 } },
        { id: 'fenster-rechts', umfang: { x0: 1025, y0: 40, x1: 1240, y1: 388 } },
      ],
      'labor-3': [
        { id: 'fenster-links', umfang: { x0: 425, y0: 345, x1: 590, y1: 552 } },
        { id: 'anatomietafel', umfang: { x0: 645, y0: 345, x1: 962, y1: 580 } },
        { id: 'fenster-rechts', umfang: { x0: 1010, y0: 345, x1: 1200, y1: 557 } },
      ],
    };
    let s = stellePersonalEin(stellePersonalEin(reich(start), 'tieraerztin-hella'), 'talentspaeher-rudi');
    s = { ...s, geraete: Object.keys(LABOR_GERAETE) as GeraetId[] };
    for (const [i, v] of LABOR_VARIANTEN.entries()) {
      const sz = szeneFuer('labor', { ...s, gebaeude: { ...s.gebaeude, labor: i + 1 } });
      const geraete = sz.objekte.filter((o) => o.id.startsWith('geraet-'));
      expect(geraete.map((o) => o.id).sort(), v.id).toEqual(Object.keys(LABOR_GERAETE).map((g) => `geraet-${g}`).sort());
      for (const o of geraete) expect(o.hotspot?.aktion, `${v.id}/${o.id}`).toEqual({ art: 'fenster', fenster: { art: 'geraet', geraet: o.id.slice('geraet-'.length) } });
      const lagen = geraete.map((o) => ({ id: o.id, umfang: objektRahmen(o)!, insitu: o.anker?.endsWith('-insitu') === true }));
      expect(ueberlappungen(lagen), v.id).toEqual([]);
      // in situ gemalte Ausschnitte liegen, wo das Bild sie gemalt hat
      for (const g of lagen.filter((x) => !x.insitu)) {
        expect(ueberlappungen([g, ...(wichtig[v.id] ?? [])]).filter((u) => u.a === g.id), `${v.id}/${g.id}`).toEqual([]);
      }
      // Personen stehen vorn: Jedes Gerät steht weiter hinten als jede Person
      const personen = sz.objekte.filter((o) => o.id.startsWith('person-'));
      expect(personen.length, v.id).toBe(2);
      for (const g of geraete) for (const p of personen) expect(g.y, `${v.id}: ${g.id} vor ${p.id}`).toBeLessThan(p.y);
    }
    // Freie Stellplätze der neuen Geräte: eigene Klickflächen, ohne andere Stellplätze zu überdecken
    for (const [i, v] of LABOR_VARIANTEN.entries()) {
      const sz = szeneFuer('labor', { ...start, gebaeude: { ...start.gebaeude, labor: i + 1 } });
      const frei = sz.flaechen.filter((f) => f.id.startsWith('frei-')).map((f) => ({ id: f.id, umfang: polygonRahmen(f.punkte) }));
      const neu = ['frei-knochenleuchte', 'frei-musterlinse', 'frei-skelettspiegel'];
      expect(ueberlappungen(frei).filter((u) => neu.includes(u.a) || neu.includes(u.b)), v.id).toEqual([]);
    }
  });

  it('Labor: Das rechte Bücherregal öffnet in jeder Stufe den Codex, frei von Zuchtbuch und Labortafel', () => {
    for (const [i, v] of LABOR_VARIANTEN.entries()) {
      const sz = szeneFuer('labor', { ...start, gebaeude: { ...start.gebaeude, labor: i + 1 } });
      const regale = sz.flaechen.filter((f) => ['codex', 'regal', 'geraete'].includes(f.id)).map((f) => ({ id: f.id, umfang: polygonRahmen(f.punkte) }));
      expect(regale, v.id).toHaveLength(3);
      expect(ueberlappungen(regale), v.id).toEqual([]);
      expect(sz.flaechen.find((f) => f.id === 'codex')?.hotspot.aktion, v.id).toEqual({ art: 'fenster', fenster: { art: 'codex' } });
    }
  });

  it('Kontor: gemalter Poststapel in der Höhe der ungelesenen Briefe, gemalter Kalender, keine Trophäen', () => {
    const sz = szeneFuer('kontor', start);
    const ungelesen = start.post.filter((b) => !b.gelesen).length;
    const stapel = objekteArt(sz, 'bild').find((o) => o.id === 'poststapel')!;
    expect(stapel.bild).toBe(`kontor/post-${postHoehe(ungelesen)}`);
    expect([postHoehe(0), postHoehe(1), postHoehe(4), postHoehe(9)]).toEqual([null, 'wenig', 'mittel', 'viel']);
    const ohnePost = szeneFuer('kontor', { ...start, post: start.post.map((b) => ({ ...b, gelesen: true })) });
    expect(ids(ohnePost)).not.toContain('poststapel');
    const kalenderblatt = objekteArt(sz, 'bild').find((o) => o.id === 'kalenderblatt')!;
    expect(kalenderblatt.beschriftung?.zeilen.map((z) => z.text)).toContain(String(kalender(start.woche).wocheImJahr));
    expect(objekteArt(sz, 'requisit').filter((o) => !o.platzhalter)).toHaveLength(0);
    expect(ids(sz).filter((i) => i.startsWith('pokal-'))).toHaveLength(0);
  });

  it('Kontor: Bautisch öffnet die Baupläne; der Plan mit Band liegt nur bereit, wenn ein Ausbau bezahlbar ist', () => {
    // der Tisch ist ins Raumbild gemalt, nur der aufgerollte Plan ist ein Bildteil
    const sz = (s: Spielstand) => szeneFuer('kontor', s);
    const arm = sz({ ...start, gestuet: { ...start.gestuet, geld: 0 } });
    expect(arm.flaechen.find((f) => f.id === 'bautisch')?.hotspot.aktion).toEqual({ art: 'fenster', fenster: { art: 'bauplaene' } });
    expect(ids(arm)).not.toContain('bautisch-plan');
    const voll = sz(reich(start));
    expect(voll.flaechen.find((f) => f.id === 'bautisch')?.hotspot.text).toMatch(/bezahlbar/);
    expect(objekteArt(voll, 'bild').find((o) => o.id === 'bautisch-plan')?.bild).toBe(PLAN_BILD);
    expect(fensterAusText('bauplaene', stand0)).toEqual({ art: 'bauplaene' });
    // der Plan liegt, wo er herausgelöst wurde (Bild mit 344 px Seitenreserve)
    for (const v of KONTOR_VARIANTEN) pruefeBildteil(PLAN_BILD, v.anker['bautisch-plan']!, 344);
  });

  it('Kontor: Panorama mit dem Bautisch im Bauwinkel rechts', () => {
    for (const v of KONTOR_VARIANTEN) {
      expect(v.breite, v.id).toBe(KONTOR_BREITE);
      expect(v.seitenreserve, v.id).toEqual({ links: 344, rechts: 0 });
      // Tisch und Tür stehen, wo sie eingemalt wurden, ganz außerhalb des alten Raums
      pruefeEingemalt(v, 'kontor/bautisch', 'bautisch');
      expect(Math.min(...v.flaechen['bautisch']!.map((p) => p[0])), v.id).toBeGreaterThan(1600);
      // Beim Betreten steht der alte Raum im Ausschnitt
      expect(v.blickStart, v.id).toBe(800);
    }
  });

  it('Kontor: Arbeitswand statt Schrank – die dringendsten Zettel an der gemalten Pinnwand, Aktenschrank; keine Trophäen (ADR 0030)', () => {
    for (const s of [start, mitPinnwand]) {
      const sz = szeneFuer('kontor', s);
      expect(ids(sz).filter((i) => i.startsWith('pokal-') || i.startsWith('plakette-'))).toHaveLength(0);
      expect(sz.flaechen.find((f) => f.id === 'pokalschrank')).toBeUndefined();
      expect(sz.flaechen.find((f) => f.id === 'pinnwand')?.hotspot.aktion).toEqual({ art: 'fenster', fenster: { art: 'pinnwand' } });
      expect(sz.flaechen.find((f) => f.id === 'aktenschrank')?.hotspot.aktion).toEqual({ art: 'fenster', fenster: { art: 'aktenschrank' } });
      // Pinnwand und Aktenschrank sind gemalt: keine Skizze, kein Platzhalter mehr
      expect(ids(sz)).not.toContain('arbeitswand');
      // Zettel: die ersten nach Dringlichkeit, Form nach Art, gemalt, ohne eigenen Hotspot (Klick trifft die Pinnwand)
      const p = pinnwand(s);
      const zettel = objekteArt(sz, 'bild').filter((o) => /^zettel-\d+$/.test(o.id));
      expect(zettel).toHaveLength(Math.min(PINNWAND.imRaum, p.eintraege.length));
      const pw = polygonRahmen(sz.variante.flaechen['pinnwand']!);
      zettel.forEach((z, i) => {
        expect(z.bild).toBe(`kontor/zettel-${p.imRaum[i]!.form}`);
        expect(z.hotspot).toBeUndefined();
        expect(z.platzhalter, z.id).toBeUndefined();
        const zr = objektRahmen(z)!;
        expect(zr.x0 >= pw.x0 && zr.x1 <= pw.x1 && zr.y0 >= pw.y0 && zr.y1 <= pw.y1, z.id).toBe(true);
        // die rote Nadel eines neuen Zettels sitzt mittig auf seiner gemalten Reißzwecke
        const n = objekteArt(sz, 'bild').find((o) => o.id === `${z.id}-neu`);
        if (n) {
          const nr = objektRahmen(n)!;
          const form = p.imRaum[i]!.form;
          expect(Math.abs((nr.x0 + nr.x1) / 2 - (zr.x0 + zr.x1) / 2), n.id).toBeLessThanOrEqual(1);
          expect(Math.abs((nr.y0 + nr.y1) / 2 - (zr.y0 + ZETTEL[form].nadel * (zr.y1 - zr.y0))), n.id).toBeLessThanOrEqual(1);
          expect(n.z!).toBeGreaterThan(z.z ?? z.y);
        }
      });
      expect(ids(sz).filter((i) => i.endsWith('-neu'))).toHaveLength(p.imRaum.filter((e) => e.neu).length);
    }
    expect(pinnwand(mitPinnwand).eintraege.length).toBeGreaterThan(1);
    // nach dem Ansehen trägt kein Zettel mehr die rote Nadel
    expect(ids(szeneFuer('kontor', sehePinnwandAn(mitPinnwand))).filter((i) => i.endsWith('-neu'))).toHaveLength(0);
    for (const v of KONTOR_VARIANTEN) expect(ankerReihe(v, 'zettel'), v.id).toHaveLength(PINNWAND.imRaum);
    // die Zettelplätze überdecken sich nicht (auch nicht in der größten Form)
    const breit = Math.max(...Object.values(ZETTEL).map((z) => z.b));
    const hoch = Math.max(...Object.values(ZETTEL).map((z) => z.h));
    const plaetze = ARBEITSWAND.zettel;
    for (let i = 0; i < plaetze.length; i++) {
      for (let k = i + 1; k < plaetze.length; k++) {
        const [a, b] = [plaetze[i]!, plaetze[k]!];
        expect(Math.abs(a[0] - b[0]) >= breit || Math.abs(a[1] - b[1]) >= hoch, `${i}/${k}`).toBe(true);
      }
    }
    // Zettelbilder gemalt, doppelt so groß wie gezeigt (Bildliste); die Reißzwecke sitzt laut Herkunft dort, wo die
    // rote Nadel hinkommt (werkzeuge/raeume/schaustuecke.py)
    const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: URL, k: 'utf8'): string } } }).process.getBuiltinModule('node:fs');
    for (const [form, m] of Object.entries(ZETTEL)) {
      const e = bild(`kontor/zettel-${form}`);
      expect([e.breite, e.hoehe], form).toEqual([2 * m.b, 2 * m.h]);
      expect(istPlatzhalter(`kontor/zettel-${form}`), form).toBe(false);
      const h = JSON.parse(fs.readFileSync(new URL(`../src/raeume/bilder/kontor/zettel-${form}.herkunft.json`, import.meta.url), 'utf8'));
      expect(h.lieferung.zettel.nadel, form).toBeCloseTo(m.nadel, 2);
      expect(h.lieferung.zettel.nadel_x, form).toBeCloseTo(0.5, 1);
    }
    expect([bild(NADEL_NEU).breite, bild(NADEL_NEU).hoehe]).toEqual([2 * NADEL_NEU_HOEHE, 2 * NADEL_NEU_HOEHE]);
    expect(istPlatzhalter(NADEL_NEU)).toBe(false);
  });

  it('Kontor: dieselbe Arbeitswand wie werkzeuge/raeume/layout.py (Bildliste für das Neumalen)', () => {
    const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: URL, k: 'utf8'): string } } }).process.getBuiltinModule('node:fs');
    const layout = fs.readFileSync(new URL('../../../werkzeuge/raeume/layout.py', import.meta.url), 'utf8');
    const aw = layout.slice(layout.indexOf('KONTOR_ARBEITSWAND = {')).replace(/\s+/g, ' ');
    const tupel = (xs: readonly number[]) => `(${xs.join(', ')})`;
    expect(aw).toContain(`"pinnwand": ${tupel(ARBEITSWAND.pinnwand)},`);
    expect(aw).toContain(`"aktenschrank": ${tupel(ARBEITSWAND.aktenschrank)},`);
    expect(aw).toContain(`"zettel": [${ARBEITSWAND.zettel.map(tupel).join(', ')}],`);
    expect(aw).toContain(`"versatz": {${KONTOR_VARIANTEN.map((v, i) => `${i + 1}: ${v.anker['zettel-1']!.x - ARBEITSWAND.zettel[0][0]}`).join(', ')}},`);
    expect(aw).toContain(`"zettelformen": {${Object.entries(ZETTEL).map(([f, m]) => `"${f}": (${m.b}, ${m.h})`).join(', ')}},`);
  });

  it('Stadt: keine Drachen auf der Übersicht, Gehege und Händlerin führen in den Händlerhof; gemalte Aushänge', () => {
    const sz = szeneFuer('stadt', start);
    expect(objekteArt(sz, 'drache')).toHaveLength(0);
    expect(sz.flaechen.find((f) => f.id === 'gehege')?.hotspot.aktion).toEqual({ art: 'raum', raum: 'haendlerhof' });
    expect(sz.objekte.find((o) => o.id === 'haendler')?.hotspot?.aktion).toEqual({ art: 'raum', raum: 'haendlerhof' });
    expect(sz.objekte.find((o) => o.id === 'kraemer')?.hotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'kraemer' } });
    expect(sz.flaechen.find((f) => f.id === 'kraemer')?.hotspot.aktion).toEqual({ art: 'fenster', fenster: { art: 'kraemer' } });
    expect(gibtBild('figuren/kraemer')).toBe(true);
    expect(BILDER['figuren/kraemer']?.platzhalter).toBeUndefined();
    expect(gibtBild('portraets/kraemer')).toBe(true);
    expect(BILDER['portraets/kraemer']?.platzhalter).toBeUndefined();
    expect(ids(sz).filter((i) => i.startsWith('schaufenster-')).length).toBe(4);
    expect(ids(sz).filter((i) => i.startsWith('bewerber-')).length).toBeGreaterThan(0);
    const aushaenge = objekteArt(sz, 'bild').filter((o) => o.id.startsWith('plakat-'));
    // je Disziplin ein gemalter Aushang des nächsten Festtags (Dorfschau, Dorfrennen, Dorfschießen, Dorfkampf)
    expect(aushaenge.map((a) => a.bild)).toEqual(['stadt/aushang-schau', 'stadt/aushang-rennen', 'stadt/aushang-zielschiessen', 'stadt/aushang-kampf']);
    for (const a of aushaenge) expect(a.beschriftung?.schrift).toBe('druck');
    // jede Disziplin hat ihren gemalten Aushang (keiner leiht sich den einer anderen)
    for (const d of DISZIPLINEN) {
      expect(gibtBild(AUSHANG[d].bild), d).toBe(true);
      expect(BILDER[AUSHANG[d].bild]?.platzhalter, d).toBeUndefined();
    }
  });

  it('Händlerhof: 2–4 angebotene Drachen groß im Bild, Händlerin als Figur, Weg zurück auf den Markt', () => {
    const sz = szeneFuer('haendlerhof', start);
    const drachen = objekteArt(sz, 'drache');
    expect(drachen.length).toBe(Math.min(4, start.markt.angebot.length));
    for (const d of drachen) {
      const angebot = start.markt.angebot.find((a) => d.id === `angebot-${a.id}`)!;
      expect(d.massstab).toBeCloseTo(drachenMassstab('nah', angebot.drache.artanteile) * (sz.variante.anker[d.anker!]!.tiefe ?? 1));
      expect(d.hotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'haendler' } });
    }
    expect(ids(sz)).toContain('haendlerin');
    expect(sz.flaechen.find((f) => f.id === 'ausgang')?.hotspot.aktion).toEqual({ art: 'raum', raum: 'stadt' });
    const leer = szeneFuer('haendlerhof', { ...start, markt: { ...start.markt, angebot: [] } });
    expect(objekteArt(leer, 'drache')).toHaveLength(0);
  });

  it('Händlerhof: ein Lindwurm (seltene Art) steht vorn auf dem ersten Platz; überzählige Tiere warten in der Scheune', () => {
    const vorlage = start.markt.angebot[0]!;
    const tier = (i: number, art: 'funkendrache' | 'lindwurm') => ({ ...vorlage, id: `A${i}`, drache: { ...vorlage.drache, id: `A${i}`, artanteile: reineArt(art) } });
    const angebot = [tier(1, 'funkendrache'), tier(2, 'funkendrache'), tier(3, 'funkendrache'), tier(4, 'funkendrache'), tier(5, 'lindwurm')];
    expect(imGehege(angebot, 4).map((a) => a.id)).toEqual(['A5', 'A1', 'A2', 'A3']);
    expect(imGehege(angebot.slice(0, 3), 4).map((a) => a.id)).toEqual(['A1', 'A2', 'A3']);
    const sz = szeneFuer('haendlerhof', { ...start, markt: { ...start.markt, angebot } });
    const drachen = objekteArt(sz, 'drache');
    expect(drachen).toHaveLength(ankerReihe(HAENDLERHOF, 'platz').length);
    expect(drachen.find((d) => d.anker === 'platz-1')?.id).toBe('angebot-A5');
    expect(sz.meldung).toBeUndefined();
  });

  it('Bruthaus: gemaltes Feuer je Brutmodus mit Einzelbildern, Thermometer mit gemalter Säule', () => {
    const mit = (modus: BrutModus) => szeneFuer('bruthaus', { ...start, bruthaus: { modus } });
    expect(FEUER_JE_MODUS).toEqual({ normal: 'mittel', warm: 'stark' });
    const kalt = mit('normal'), heiss = mit('warm');
    const feuer = (sz: Szene) => objekteArt(sz, 'bild').find((o) => o.id === 'feuer')!;
    const thermo = (sz: Szene) => objekteArt(sz, 'bild').find((o) => o.id === 'thermometer')!;
    expect(feuer(kalt).bild).toBe('bruthaus/flammen-mittel');
    expect(feuer(heiss).bild).toBe('bruthaus/flammen-stark');
    expect(feuer(heiss).flackern?.length).toBeGreaterThan(0);
    expect(feuer(heiss).h!).toBeGreaterThan(feuer(kalt).h!);
    expect(thermo(heiss).fuellung!.anteil).toBeGreaterThan(thermo(kalt).fuellung!.anteil);
    expect(objekteArt(kalt, 'requisit').filter((o) => !o.platzhalter && o.requisit.typ !== 'staubumriss')).toHaveLength(0);
  });

  it('Boxansicht: Drache groß, Porträt, Gegenstände; unbekannter Drache ohne Figur', () => {
    const d = stallDrachen(start)[0]!;
    const sz = szeneFuer('box', start, d.id);
    expect(objekteArt(sz, 'drache').map((o) => o.id)).toEqual([`drache-${d.id}`, 'portraet']);
    for (const g of ['pergament', 'buerste', 'ball', 'sattel', 'lebensbuch', 'trog']) expect(ids(sz)).toContain(g);
    expect(objekteArt(szeneFuer('box', start, 'D999'), 'drache')).toHaveLength(0);
  });

  it('Box: der Sattel öffnet immer die Techniken und nennt den Grund, wenn Üben gerade nicht geht', () => {
    const d = stallDrachen(start)[0]!;
    const sattel = (s: Spielstand) => szeneFuer('box', s, d.id).objekte.find((o) => o.id === 'sattel')?.hotspot;
    const technik = { art: 'fenster', fenster: { art: 'technik', drachenId: d.id } };
    expect(sattel(start)).toMatchObject({ text: 'Sattel: Kampftechnik üben', aktion: technik });
    const ruhe: Spielstand = { ...start, drachen: { ...start.drachen, [d.id]: { ...d, status: 'ruhestand' } } };
    expect(pruefeTechnikUeben(ruhe, d.id)).not.toBeNull();
    expect(sattel(ruhe)).toMatchObject({ text: `Sattel: Kampftechnik üben – ${pruefeTechnikUeben(ruhe, d.id)}`, aktion: technik });
  });

  it('Box: das Porträt bleibt in allen drei Varianten zwischen den Holzleisten des Rahmens', () => {
    const [a] = stallDrachen(start);
    const ruhe: Spielstand = { ...start, drachen: { ...start.drachen, [a!.id]: { ...a!, status: 'ruhestand' } } };
    const nest: Spielstand = { ...start, drachen: { ...start.drachen, [a!.id]: { ...a!, kinderstube: true } } };
    const hintergruende = new Set<string>();
    for (const s of [start, ruhe, nest]) {
      const sz = szeneFuer('box', s, a!.id);
      hintergruende.add(JSON.stringify(sz.hintergrund).replace(/-(fruehling|sommer|herbst|winter)/g, ''));
      const rahmen = sz.objekte.find((o) => o.id === 'rahmen');
      if (rahmen?.art !== 'bild' || rahmen.h === undefined) throw new Error('Rahmen fehlt');
      const portraet = sz.objekte.find((o) => o.id === 'portraet');
      if (portraet?.art !== 'drache' || !portraet.portraet) throw new Error('Porträt fehlt');
      const { innen, holzkante } = bilderrahmen(rahmen.x, rahmen.y, rahmen.h);
      const p = portraet.portraet;
      expect(portraet.x - p.breite / 2).toBeGreaterThanOrEqual(holzkante.x0 - 0.01);
      expect(portraet.x + p.breite / 2).toBeLessThanOrEqual(holzkante.x1 + 0.01);
      expect(portraet.y - p.hoehe).toBeGreaterThanOrEqual(holzkante.y0 - 0.01);
      expect(portraet.y).toBeLessThanOrEqual(holzkante.y1 + 0.01);
      // die lichte Weite liegt im gezeichneten Rahmen (das Bild wird nur über die Höhe gesetzt)
      const g = bild('requisiten/bilderrahmen');
      const rb = (rahmen.h * g.breite) / g.hoehe;
      expect(innen.x0).toBeGreaterThan(rahmen.x - rb / 2);
      expect(innen.x1).toBeLessThan(rahmen.x + rb / 2);
    }
    expect(hintergruende.size).toBe(3);
  });

  it('Szenen sind deterministisch (keine flackernden Posen)', () => {
    for (const raum of ['hof', 'stall', 'bruthaus', 'labor', 'kontor', 'stadt', 'haendlerhof'] as const) {
      expect(JSON.stringify(szeneFuer(raum, start))).toBe(JSON.stringify(szeneFuer(raum, start)));
    }
  });

  it('jeder Hotspot hat einen Text für die Statuszeile', () => {
    for (const raum of ['hof', 'stall', 'bruthaus', 'labor', 'kontor', 'stadt', 'haendlerhof'] as const) {
      const sz = szeneFuer(raum, start);
      for (const h of [...sz.objekte.map((o) => o.hotspot), ...sz.flaechen.map((f) => f.hotspot), ...sz.schilder.map((x) => x.hotspot)]) {
        if (h) expect(h.text.length, raum).toBeGreaterThan(5);
      }
    }
  });
});

describe('Fenster aus der Adresszeile', () => {
  it('liest Kurztexte', () => {
    expect(fensterAusText('ei:D5', stand0)).toEqual({ art: 'ei', eiId: 'D5' });
    expect(fensterAusText('steckbrief:D3:lebensbuch', stand0)).toEqual({ art: 'steckbrief', drachenId: 'D3', reiter: 'lebensbuch' });
    expect(fensterAusText('post', stand0)).toEqual({ art: 'post' });
    expect(fensterAusText('ausbau:stall', stand0)).toEqual({ art: 'ausbau', gebaeude: 'stall' });
    expect(fensterAusText('ei', stand0)).toBeNull();
    expect(fensterAusText('quatsch', stand0)).toBeNull();
    // Tagesbericht hat keinen Kurztext; Namen aus dem Objekt-Prototyp sind keine Fensterart
    expect(fensterAusText('tag', stand0)).toBeNull();
    expect(fensterAusText('toString', stand0)).toBeNull();
    expect(fensterAusText('weiterFragen:einzel', stand0)).toEqual({ art: 'weiterFragen', einzel: true });
    expect(fensterAusText('notizbuch:ahnen', stand0)).toEqual({ art: 'notizbuch', reiter: 'ahnen' });
    expect(fensterAusText('standardtafel:lindwurm:D114', stand0)).toEqual({ art: 'standardtafel', artId: 'lindwurm', drachenId: 'D114' });
    expect(fensterAusText('kraemer', stand0)).toEqual({ art: 'kraemer' });
    expect(fensterAusText('haendler:ausruestung', stand0)).toEqual({ art: 'haendler' });
  });
});

describe('Rücknavigation aus der Raumdefinition', () => {
  const start = neuesSpiel(4711);

  it('die Übersicht hat kein Zurück, Gebäude und Stadt führen zur Übersicht, der Händlerhof in die Stadt', () => {
    expect(zurueckAus('hof', start)).toBeNull();
    for (const r of ['stall', 'bruthaus', 'labor', 'kontor', 'stadt'] as const) expect(zurueckAus(r, start), r).toBe('hof');
    expect(zurueckAus('haendlerhof', start)).toBe('stadt');
  });

  it('aus der Box geht es dorthin, wo der Drache wohnt: Stall, Bruthaus (Kinderstube) oder Übersicht (Ruhestand)', () => {
    const [a] = stallDrachen(start);
    expect(zurueckAus('box', start, a!.id)).toBe('stall');
    expect(zurueckAus('box', start, 'unbekannt')).toBe('stall');
    const ruhe: Spielstand = { ...start, drachen: { ...start.drachen, [a!.id]: { ...a!, status: 'ruhestand' } } };
    expect(zurueckAus('box', ruhe, a!.id)).toBe('hof');
    const nest: Spielstand = { ...start, drachen: { ...start.drachen, [a!.id]: { ...a!, kinderstube: true } } };
    expect(zurueckAus('box', nest, a!.id)).toBe('bruthaus');
  });

  it('die Leiste hebt nur Räume der Schnellnavigation hervor, und jeder von ihnen sich selbst', () => {
    const inLeiste = new Set<RaumId>(NAVIGATION.map((n) => n.raum));
    for (const n of NAVIGATION) expect(RAEUME[n.raum].leistenEintrag, n.raum).toBe(n.raum);
    for (const r of RAUM_IDS) {
      const e = RAEUME[r].leistenEintrag;
      if (e !== null) expect(inLeiste.has(e), `${r} → ${e}`).toBe(true);
    }
  });

  it('aus jedem Raum führt „Zurück“ ohne Kreis zur Übersicht', () => {
    for (const raum of RAUM_IDS) {
      const besucht = new Set<RaumId>();
      let r: RaumId | null = raum;
      while (r !== null && !besucht.has(r)) {
        besucht.add(r);
        r = zurueckAus(r, start);
      }
      expect(r, `${raum}: Zurück im Kreis`).toBeNull();
      expect(besucht.has('hof'), raum).toBe(true);
    }
  });
});

describe('Platzhalter-Vollprüfung (Vor-1.0-Absicherung)', () => {
  it('Manifest enthält keinen Platzhalter-Eintrag mehr', () => {
    const ph = Object.keys(BILDER).filter((k) => istPlatzhalter(k));
    expect(ph).toEqual([]);
  });

  it('jeder Bewerber hat eine gemalte Raumfigur (auch Lorenz & Verena vor der Gesindebörse, Marga im Labor)', () => {
    for (const p of PERSONAL_KANDIDATEN) {
      const fig = personalFigur(p);
      expect(fig && gibtBild(fig), `${p.id} (${p.name})`).toBe(true);
    }
    // Marga im Labor steht als eigene Figur (nicht als Rudi)
    let s = baueAus(reich(neuesSpiel(4711)), 'labor');
    s = { ...s, gestuet: { ...s.gestuet, ruf: 100 } };
    s = stellePersonalEin(s, 'talentspaeherin-marga');
    const laborObj = objekteArt(szeneFuer('labor', s), 'bild').find((o) => o.id === 'person-talentspaeherin-marga');
    expect(laborObj?.bild).toBe('figuren/talentspaeherin-marga');
    expect(laborObj?.platzhalter).toBeUndefined();

    // Lorenz & Verena vor der Gesindebörse in der Stadt: gemalte Bilder statt SVG-Platzhalter
    const ohneLorenzVerena = PERSONAL_KANDIDATEN.filter((k) => k.id !== 'farbkundler-lorenz' && k.id !== 'anatomin-verena');
    const sStadt: Spielstand = {
      ...s,
      gebaeude: { ...s.gebaeude, labor: 3 },
      personal: [...s.personal, ...ohneLorenzVerena.map((k) => ({ ...k, wocheEingestellt: 1, erfahrung: 0 }))],
    };
    const stadtSz = szeneFuer('stadt', sStadt);
    for (const id of ['bewerber-farbkundler-lorenz', 'bewerber-anatomin-verena']) {
      const obj = stadtSz.objekte.find((o) => o.id === id);
      expect(obj?.art, id).toBe('bild');
      expect(obj?.platzhalter, id).toBeUndefined();
    }
  });

  it('jedes Gebäude hat ab seiner ausbaubaren Stufe ein gemaltes Bild im Manifest (inkl. Sonnenwiese Stufe 2)', () => {
    for (const [id, def] of Object.entries(GEBAEUDE) as [GebaeudeId, (typeof GEBAEUDE)[GebaeudeId]][]) {
      for (let stufe = 1; stufe <= def.stufen.length; stufe++) {
        if (id === 'sonnenwiese' && stufe === 1) continue;
        const b = gebaeudeBild(id, stufe);
        expect(gibtBild(b), `${id} Stufe ${stufe} → ${b}`).toBe(true);
      }
    }
    expect(gebaeudeBild('sonnenwiese', 2)).toBe('hof/sonnenwiese-unterstand');
  });

  it('Stadt, Händlerhof und Sonnenwiesen-Box wechseln im Herbst und Winter auf ihre Jahreszeiten-Panoramen', () => {
    const wocheFuer = (jz: 'herbst' | 'winter') => {
      let s = neuesSpiel(4711);
      while (kalender(s.woche).jahreszeit !== jz) s = { ...s, woche: s.woche + 1 };
      return s;
    };
    const [a] = stallDrachen(neuesSpiel(4711));
    const mitRuhestand = (s: Spielstand): Spielstand => ({
      ...s,
      drachen: { ...s.drachen, [a!.id]: { ...a!, status: 'ruhestand' } },
    });

    for (const jz of ['herbst', 'winter'] as const) {
      const s = mitRuhestand(wocheFuer(jz));
      expect(szeneFuer('stadt', s).hintergrund).toBe(`stadt/stadt-${jz}`);
      expect(szeneFuer('haendlerhof', s).hintergrund).toBe(`haendlerhof/haendlerhof-${jz}`);
      expect(szeneFuer('box', s, a!.id).hintergrund).toBe(`box/box-wiese-${jz}`);
      expect(szeneFuer('stadt', s).winter).toBe(jz === 'winter');
      expect(szeneFuer('haendlerhof', s).winter).toBe(jz === 'winter');
      expect(szeneFuer('box', s, a!.id).winter).toBe(jz === 'winter');
    }
  });
});

describe('Fenster zeigen die Jahreszeit (Prüfung 2026-12-24, B9)', () => {
  it('Box und Labor: je Fenster und Jahreszeit ein Ausblick, deckungsgleich mit dem Raumbild', () => {
    const faelle: [Variante, string, string, number][] = [
      [BOX_STALL, 'ausblick', 'box/ausblick', 0], [BOX_NEST, 'ausblick', 'box/ausblick', 0],
      ...LABOR_VARIANTEN.flatMap((v, i) => ['links', 'rechts'].map((seite): [Variante, string, string, number] => [
        v, `ausblick-${seite}`, `labor/ausblick-${i + 1}-${seite}`, 344,
      ])),
    ];
    for (const [v, name, bildName, reserve] of faelle) {
      for (const j of ['fruehling', 'sommer', 'herbst', 'winter']) {
        const id = `${bildName}-${j}`;
        pruefeBildteil(id, v.anker[name]!, reserve);
        // Fußpunkt unten in der Mitte: Die Glasfläche endet über dem Bildrand, gemessen läge das Bild verschoben
        expect(bild(id).fuss, id).toEqual([0.5, 1]);
      }
    }
  });
});
