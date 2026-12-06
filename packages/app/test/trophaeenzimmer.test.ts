/**
 * Trophäenzimmer in der App (ADR 0023, ADR 0026): Raum aus Abschnitten je Kontor-Stufe, Anbau eines Abschnitts, Tür im
 * Kontor, Stücke an ihrer Lage und in ihrer eigenen Größe, Rahmen mit dem Bild in der lichten Weite, keine sichtbaren
 * leeren Plätze, Geometrie wie in werkzeuge/raeume/layout.py, Ziehen und Ablegen (Ablagen aus dem Kern) und der
 * Vorführstand.
 */
import { describe, expect, it } from 'vitest';
import {
  type AusstellstueckInfo, BESONDERE_FUNDSTUECKE, DISZIPLINEN, LIGA_REIHENFOLGE, RASTER_ORTE, SELTENHEITEN, type Spielstand, TROPHAEEN_ARTEN, type Trophaee,
  TROPHAEENZIMMER_STUFEN, TROPHAEEN_FORM, baueAus, erinnerungen, gebaeudeStufe,
  haengeAuf, legeInsLager, moeglicheLagen, neuesSpiel, stelleAuf, trophaeenzimmer, zimmerMasse,
} from '@drachen/kern';
import { DEMOS, mitVielenTrophaeen } from '../src/lib/demo.ts';
import { fensterAusText } from '../src/lib/fenster.ts';
import {
  type Ablage, type Quelle, RASTER, ablageAus, ablageText, bedeckteFelder, lageFuerFeld, legeAb, moeglicheAblagen, naechsteLage, pruefeAblage,
} from '../src/lib/trophaeenzimmer.ts';
import { BILDER, bild, gibtBild, istPlatzhalter, kachelLagen } from '../src/raeume/bilder.ts';
import {
  ABSCHNITTE, ANSCHLUSS, type Abschnitt, OBERFACH, PODEST, RAHMEN, RAND, SALON, type SalonFormat, TROPHAEENZIMMER_VARIANTEN, WANDPLATZ, ZELLE,
  abschnittBild, feldRechteck, rasterRechteck, salonHaengung, zimmerVariante,
} from '../src/raeume/daten/trophaeenzimmer.ts';
import { KONTOR_VARIANTEN } from '../src/raeume/daten/kontor.ts';
import {
  SOCKEL_BILD_LAGE, type SockelSchluessel, WAECHTERHALLE_VARIANTEN,
} from '../src/raeume/daten/waechterhalle.ts';
import { szeneFuer, zurueckAus } from '../src/raeume/index.ts';
import { objektRahmen } from '../src/raeume/geometrie.ts';
import { TUER_BILD } from '../src/raeume/kontor.ts';
import { aufbauenTrophaeenzimmer, rahmenGroesse, rahmenInnen, stueckFuss } from '../src/raeume/trophaeenzimmer.ts';
import { erinnerungAnsicht, erinnerungBild, stueckMass, trophaeenBild } from '../src/raeume/trophaeen.ts';
import type { Objekt, Szene, Variante } from '../src/raeume/typen.ts';

const demo = DEMOS.trophaeenzimmer().stand;

/** Gemalte Bildteile stehen dort, wo sie in situ gemalt wurden: Fußpunkt und Höhe des Ankers aus der Herkunft
 * (`bbox_buehne`, Bildpixel) und dem Fußpunkt im Manifest. */
const HERKUNFT = import.meta.glob<{ bbox_buehne: [number, number, number, number] }>('../src/raeume/bilder/**/*.herkunft.json', { eager: true, import: 'default' });
function pruefeBildteil(schluessel: string, a: { x: number; y: number; h?: number }, seitenreserve: number): void {
  const h = HERKUNFT[`../src/raeume/bilder/${schluessel}.herkunft.json`];
  expect(h, schluessel).toBeDefined();
  const [x0, y0, x1, y1] = h!.bbox_buehne;
  const { fuss } = bild(schluessel);
  expect(Math.abs(a.x - (x0 + fuss![0] * (x1 - x0) - seitenreserve)), `${schluessel} x`).toBeLessThanOrEqual(1);
  expect(Math.abs(a.y - (y0 + fuss![1] * (y1 - y0))), `${schluessel} y`).toBeLessThanOrEqual(1);
  expect(Math.abs((a.h ?? 0) - (y1 - y0)), `${schluessel} h`).toBeLessThanOrEqual(1);
}
const reich = (s: Spielstand): Spielstand => ({ ...s, gestuet: { ...s.gestuet, geld: 99999 } });
const objekt = (sz: Szene, id: string) => sz.objekte.find((o) => o.id === id);
const flaeche = (sz: Szene, id: string) => sz.flaechen.find((f) => f.id === id);
const mitStufe = (s: Spielstand, kontor: number): Spielstand => ({ ...s, gebaeude: { ...s.gebaeude, kontor } });

/** Spielstand für die Kurzformen der Fenster-Adressen. */
const stand0 = neuesSpiel(1);

/** Links und rechts: Bereich (x0, x1) eines Abschnitts in der Welt des Grundzimmers. */
function abschnittX(id: string): [number, number] {
  let x = 0;
  for (const a of ABSCHNITTE) {
    if (a.id === id) return [x, x + a.breite];
    x += a.breite;
  }
  throw new Error(id);
}
const rechteckVon = (p: readonly (readonly [number, number])[]) => {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};

describe('Vorführstand trophaeenzimmer', () => {
  it('Kontor Stufe 2; große und kleine Trophäen im Schrank, auf einem Ehrenplatz und in der Truhe; ein Ehrenplatz frei', () => {
    expect(gebaeudeStufe(demo, 'kontor')).toBe(2);
    const z = trophaeenzimmer(demo);
    expect(z.pokalschrank.automatisch).toBe(false);
    expect(z.pokalschrank.stuecke.some((x) => x.nurOben)).toBe(true);
    expect(z.pokalschrank.stuecke.some((x) => !x.nurOben)).toBe(true);
    expect(z.ehrenplaetze).toHaveLength(2);
    expect(z.ehrenplaetze[0]?.art).toBe('trophaee');
    expect(z.ehrenplaetze[1]).toBeNull();
    const truhe = z.truhe.filter((x) => x.art === 'trophaee');
    expect(truhe.some((x) => x.nurOben)).toBe(true);
    expect(truhe.some((x) => !x.nurOben)).toBe(true);
  });

  it('Fundstücke aller vier Seltenheiten, eines in der Vitrine, die übrigen in der Truhe – und jedes passt in die Vitrine', () => {
    const z = trophaeenzimmer(demo);
    const fund = [...z.vitrine.stuecke, ...z.truhe].filter((x) => x.art === 'fundstueck');
    expect(fund).toHaveLength(Object.keys(BESONDERE_FUNDSTUECKE).length);
    expect(new Set(fund.map((x) => (x.art === 'fundstueck' ? x.fundstueck.seltenheit : '')))).toEqual(new Set(SELTENHEITEN));
    expect(z.vitrine.stuecke).toHaveLength(1);
    for (const x of z.truhe.filter((y) => y.art === 'fundstueck')) expect(moeglicheLagen(demo, x.stueck, 'vitrine').length, x.name).toBeGreaterThan(0);
  });

  it('an der Wand: Bildnis, erste Schleife, Gedenktafel; weitere Erinnerungen im Schubladenschrank', () => {
    const z = trophaeenzimmer(demo);
    const haengt = z.rahmen.filter((r) => r !== null);
    expect(haengt.map((r) => r!.art).sort()).toEqual(['bildnis', 'bildnis', 'schleife']);
    expect(haengt.some((r) => r!.gedenktafel)).toBe(true);
    expect(z.rahmen.filter((r) => r === null).length).toBeGreaterThan(0);
    expect(z.schubladenschrank.length).toBeGreaterThan(0);
  });
});

describe('Raum aus Abschnitten', () => {
  it('je Kontor-Stufe eine Variante; die Abschnitte liegen nebeneinander, die Breite ist ihre Summe', () => {
    expect(TROPHAEENZIMMER_VARIANTEN).toHaveLength(TROPHAEENZIMMER_STUFEN.length);
    const breite = ABSCHNITTE.reduce((n, a) => n + a.breite, 0);
    TROPHAEENZIMMER_VARIANTEN.forEach((v, i) => {
      expect(v.breite).toBe(breite);
      const kacheln = kachelLagen(v.hintergrund.standard);
      expect(kacheln.map((k) => k.bild)).toEqual(ABSCHNITTE.map((a) => abschnittBild(a, i + 1)));
      let x = 0;
      for (const [n, k] of kacheln.entries()) {
        expect(k.x).toBe(x);
        expect(k.breite).toBe(ABSCHNITTE[n]!.breite);
        // jedes Bild hat die Maße seines Abschnitts (Platzhalter-Skizzen bis zum gemalten Bild)
        expect(bild(k.bild).breite / bild(k.bild).hoehe).toBeCloseTo(ABSCHNITTE[n]!.breite / 900, 2);
        x += k.breite;
      }
    });
  });

  it('Möbel und Plätze bleiben in ihrem Abschnitt und lassen an jeder Grenze den neutralen Rand frei', () => {
    TROPHAEENZIMMER_VARIANTEN.forEach((v, i) => {
      const m = TROPHAEENZIMMER_STUFEN[i]!;
      const imAbschnitt = (id: string, x0: number, x1: number, was: string) => {
        const [a0, a1] = abschnittX(id);
        expect(x0, `${v.id} ${was}`).toBeGreaterThanOrEqual(a0 + ANSCHLUSS.rand);
        expect(x1, `${v.id} ${was}`).toBeLessThanOrEqual(a1 - ANSCHLUSS.rand);
      };
      for (const moebel of ['pokalschrank', 'vitrine'] as const) {
        const r = rasterRechteck(moebel, m[moebel], v.anker[moebel]!);
        imAbschnitt(moebel === 'pokalschrank' ? 'eingang' : 'vitrine', r.x - 36, r.x + r.b + 36, moebel);
        expect(r.y, `${v.id} ${moebel}`).toBeGreaterThan(ANSCHLUSS.decke + 30);
      }
      for (let p = 1; p <= m.ehrenplaetze; p++) {
        const a = v.anker[`ehrenplatz-${p}`]!;
        imAbschnitt('ehrenhalle', a.x - PODEST.breite / 2, a.x + PODEST.breite / 2, `ehrenplatz-${p}`);
      }
      expect(v.anker[`ehrenplatz-${m.ehrenplaetze + 1}`]).toBeUndefined();
      const rb = rahmenGroesse().b;
      for (let n = 1; n <= m.rahmen; n++) {
        const a = v.anker[`rahmen-${n}`]!;
        imAbschnitt('erinnerungen', a.x - rb / 2, a.x + rb / 2, `rahmen-${n}`);
        expect(a.y - RAHMEN.h).toBeGreaterThan(ANSCHLUSS.decke + 30);
      }
      for (const f of ['schubladenschrank', 'truhe'] as const) {
        const r = rechteckVon(v.flaechen[f]!);
        imAbschnitt('erinnerungen', r.x0, r.x1, f);
      }
      // die Truhe steht an der Wand: ihre Rückseite reicht bis an die Fußleiste
      expect(rechteckVon(v.flaechen['truhe']!).y0).toBeLessThan(ANSCHLUSS.fussleiste);
    });
    // die Schränke werden mit der Stufe nicht kleiner
    const hoehe = (i: number) => rasterRechteck('pokalschrank', TROPHAEENZIMMER_STUFEN[i]!.pokalschrank, { x: 0, y: 740 }).h;
    expect(hoehe(2)).toBeGreaterThan(hoehe(0));
  });

  it('das oberste Fach des Pokalschranks ist doppelt so hoch', () => {
    const mass = TROPHAEENZIMMER_STUFEN[0]!.pokalschrank;
    const a = { x: 0, y: 740 };
    const oben = feldRechteck('pokalschrank', mass, a, { spalte: 0, zeile: 0 }, { breite: 1, hoehe: 1 });
    const darunter = feldRechteck('pokalschrank', mass, a, { spalte: 0, zeile: 1 }, { breite: 1, hoehe: 1 });
    expect(oben.y1 - oben.y0).toBe(OBERFACH.pokalschrank * (darunter.y1 - darunter.y0));
    expect(oben.y1).toBe(darunter.y0);
    expect(darunter.y1).toBe(740);
  });

  it('ein Abschnitt lässt sich anbauen: Anreihen, Breite, Plätze und Hotspots verschieben sich mit (nur im Test)', () => {
    const anbau: Abschnitt = { id: 'probe', breite: 700, bild: 'trophaeenzimmer/vitrine', bedingung: { art: 'immer' }, moebel: [] };
    const i = ABSCHNITTE.findIndex((a) => a.id === 'erinnerungen');
    const mit = [...ABSCHNITTE.slice(0, i), anbau, ...ABSCHNITTE.slice(i)];
    const grund = zimmerVariante(2, ABSCHNITTE);
    const v = zimmerVariante(2, mit);
    expect(v.breite).toBe(grund.breite + anbau.breite);
    expect(v.id).not.toBe(grund.id);
    const kacheln = kachelLagen(v.hintergrund.standard);
    expect(kacheln).toHaveLength(ABSCHNITTE.length + 1);
    expect(kacheln[i]!.x).toBe(abschnittX('erinnerungen')[0]);
    expect(kacheln[i + 1]!.x).toBe(abschnittX('erinnerungen')[0] + anbau.breite);
    // davor bleibt alles, dahinter rückt alles um die Breite des Anbaus
    expect(v.anker['pokalschrank']).toEqual(grund.anker['pokalschrank']);
    expect(v.anker['ehrenplatz-1']).toEqual(grund.anker['ehrenplatz-1']);
    expect(v.anker['rahmen-1']!.x).toBe(grund.anker['rahmen-1']!.x + anbau.breite);
    expect(rechteckVon(v.flaechen['truhe']!).x0).toBe(rechteckVon(grund.flaechen['truhe']!).x0 + anbau.breite);
    // die Szene mit dem Anbau: Hotspots und hängende Erinnerungen an der neuen Stelle
    const sz0 = aufbauenTrophaeenzimmer({ stand: demo }, grund);
    const sz = aufbauenTrophaeenzimmer({ stand: demo }, v);
    expect(sz.breite).toBe(v.breite);
    expect(rechteckVon(flaeche(sz, 'truhe')!.punkte).x0).toBe(rechteckVon(flaeche(sz0, 'truhe')!.punkte).x0 + anbau.breite);
    expect(objekt(sz, 'rahmen-0')!.x).toBe(objekt(sz0, 'rahmen-0')!.x + anbau.breite);
    const horn = trophaeenzimmer(demo).vitrine.stuecke[0]!;
    expect(objekt(sz, `stueck-${horn.schluessel}`)!.x).toBe(objekt(sz0, `stueck-${horn.schluessel}`)!.x);
    // der Blick lässt sich bis ans neue Ende schieben: die Welt ist so breit wie alle Kacheln
    expect(kacheln.at(-1)!.x + kacheln.at(-1)!.breite).toBe(v.breite);
  });

  it('bis die Bilder gemalt sind, zeigen Skizzen die Abschnitte (als Platzhalter erkennbar)', () => {
    for (const v of TROPHAEENZIMMER_VARIANTEN) {
      for (const k of kachelLagen(v.hintergrund.standard)) {
        expect(gibtBild(k.bild), k.bild).toBe(true);
        if (istPlatzhalter(k.bild)) expect(v.platzhalter).toBeDefined();
      }
    }
    // die Bilder nach ADR 0023 (ein Panorama je Stufe mit eingemalten Plätzen) sind entfallen
    for (let st = 1; st <= 3; st++) expect(gibtBild(`trophaeenzimmer/trophaeenzimmer-${st}`)).toBe(false);
  });

  it('dieselbe Geometrie wie werkzeuge/raeume/layout.py (Skizzen und Bildliste)', () => {
    const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: URL, k: 'utf8'): string } } }).process.getBuiltinModule('node:fs');
    const layout = fs.readFileSync(new URL('../../../werkzeuge/raeume/layout.py', import.meta.url), 'utf8');
    const tz = layout.slice(layout.indexOf('TROPHAEENZIMMER = {'));
    const a = ANSCHLUSS;
    expect(tz).toContain(`"anschluss": {"decke": ${a.decke}, "taefelung": ${a.taefelung}, "fussleiste": ${a.fussleiste}, "rand": ${a.rand}},`);
    expect(tz).toContain(`"zelle": {"pokalschrank": (${ZELLE.pokalschrank.b}, ${ZELLE.pokalschrank.h}), "vitrine": (${ZELLE.vitrine.b}, ${ZELLE.vitrine.h})},`);
    expect(tz).toContain(`"oberfach": {"pokalschrank": ${OBERFACH.pokalschrank}, "vitrine": ${OBERFACH.vitrine}},`);
    expect(tz).toContain(`"podest": (${PODEST.breite}, ${PODEST.hoehe}),`);
    expect(tz).toContain(`"wandplatz": (${WANDPLATZ.breite}, ${WANDPLATZ.hoehe}),`);
    expect(tz).toContain(`"rahmen": {"b": ${RAHMEN.b}, "h": ${RAHMEN.h}, "abstand": ${RAHMEN.abstandX}, "reihe_h": ${RAHMEN.reiheH}},`);
    TROPHAEENZIMMER_STUFEN.forEach((m, i) => {
      const paar = (r: { spalten: number; zeilen: number }) => `(${r.spalten}, ${r.zeilen})`;
      expect(tz, `Stufe ${i + 1}`).toContain(
        `${i + 1}: {"pokalschrank": ${paar(m.pokalschrank)}, "vitrine": ${paar(m.vitrine)}, "rahmen": ${m.rahmen}, "ehrenplaetze": ${m.ehrenplaetze}, "wandplaetze": ${m.wandplaetze}}`);
    });
    const tupel = (xs: readonly number[]) => `(${xs.join(', ')})`;
    for (const ab of ABSCHNITTE) {
      expect(tz, ab.id).toContain(`("${ab.id}", ${ab.breite}, {`);
      const zeile = tz.slice(tz.indexOf(`("${ab.id}", ${ab.breite}, {`)).split('\n    (')[0]!.replace(/\s+/g, ' ');
      for (const m of ab.moebel) {
        switch (m.art) {
          case 'tuer': case 'schubladenschrank': case 'truhe': case 'waechtertuer': expect(zeile, `${ab.id} ${m.art}`).toContain(`"${m.art}": ${tupel(m.rechteck)}`); break;
          case 'pokalschrank': case 'vitrine': case 'erinnerungswand': expect(zeile, `${ab.id} ${m.art}`).toContain(`"${m.art}": (${m.mitte}, ${m.unten})`); break;
          case 'podeste': expect(zeile, ab.id).toContain(`"podeste": ([${m.jeStufe.map((l) => `[${l.join(', ')}]`).join(', ')}], ${m.boden})`); break;
          case 'wandstueck': expect(zeile, ab.id).toContain(`"${m.id}": (${m.x}, ${m.y}, ${m.h})`); break;
          case 'wandplatz': expect(zeile, ab.id).toContain(`(${m.platz}, ${m.abStufe}, ${m.x}, ${m.y})`); break;
          default: m satisfies never;
        }
      }
    }
  });

  it('Wandplätze liegen in allen drei Stufen im neutralen Wandbereich ohne Überlappung mit Möbeln, Podeststücken, Rahmen oder Wandstücken', () => {
    const schneidet = (a: { x0: number; x1: number; y0: number; y1: number }, b: { x0: number; x1: number; y0: number; y1: number }) =>
      a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
    const hoechsteTrophyH = 244;
    for (let stufe = 1; stufe <= TROPHAEENZIMMER_STUFEN.length; stufe++) {
      const m = TROPHAEENZIMMER_STUFEN[stufe - 1]!;
      const v = TROPHAEENZIMMER_VARIANTEN[stufe - 1]!;
      const wpBoxes = Array.from({ length: m.wandplaetze }, (_, i) => {
        const id = `wandplatz-${i + 1}`;
        expect(v.anker[id], `Stufe ${stufe} ${id}`).toBeDefined();
        return { id, box: rechteckVon(v.flaechen[id]!) };
      });
      expect(v.anker[`wandplatz-${m.wandplaetze + 1}`]).toBeUndefined();

      const hindernisse: { id: string; box: { x0: number; x1: number; y0: number; y1: number } }[] = [];
      for (const raster of RASTER) {
        const r = rasterRechteck(raster, m[raster], v.anker[raster]!);
        hindernisse.push({ id: raster, box: { x0: r.x, x1: r.x + r.b, y0: r.y, y1: r.y + r.h } });
      }
      for (let i = 1; i <= m.rahmen; i++) {
        const a = v.anker[`rahmen-${i}`]!;
        hindernisse.push({ id: `rahmen-${i}`, box: { x0: a.x - RAHMEN.b / 2, x1: a.x + RAHMEN.b / 2, y0: a.y - RAHMEN.h, y1: a.y } });
      }
      for (let i = 1; i <= m.ehrenplaetze; i++) {
        const a = v.anker[`ehrenplatz-${i}`]!;
        hindernisse.push({ id: `ehrenplatz-${i}-podest`, box: { x0: a.x - PODEST.breite / 2, x1: a.x + PODEST.breite / 2, y0: a.y, y1: a.y + PODEST.hoehe } });
        hindernisse.push({ id: `ehrenplatz-${i}-stueck`, box: { x0: a.x - 40, x1: a.x + 40, y0: a.y - hoechsteTrophyH, y1: a.y } });
      }
      for (const [k, a] of Object.entries(v.anker)) {
        if (k.startsWith('wandstueck-')) {
          const h = a.h ?? 150;
          hindernisse.push({ id: k, box: { x0: a.x - h / 2, x1: a.x + h / 2, y0: a.y - h, y1: a.y } });
        }
      }

      const abschnittGrenzen = ABSCHNITTE.map((ab) => ({ id: ab.id, x: abschnittX(ab.id) }));
      for (const wp of wpBoxes) {
        expect(wp.box.y0, wp.id).toBeGreaterThanOrEqual(ANSCHLUSS.decke);
        expect(wp.box.y1, wp.id).toBeLessThanOrEqual(ANSCHLUSS.taefelung);
        const ab = abschnittGrenzen.find((g) => wp.box.x0 >= g.x[0] && wp.box.x1 <= g.x[1]);
        expect(ab, `${wp.id} innerhalb eines Abschnitts`).toBeDefined();
        expect(wp.box.x0, wp.id).toBeGreaterThanOrEqual(ab!.x[0] + ANSCHLUSS.rand);
        expect(wp.box.x1, wp.id).toBeLessThanOrEqual(ab!.x[1] - ANSCHLUSS.rand);
        for (const h of hindernisse) expect(schneidet(wp.box, h.box), `${wp.id} vs ${h.id}`).toBe(false);
        for (const andere of wpBoxes) {
          if (andere.id !== wp.id) expect(schneidet(wp.box, andere.box), `${wp.id} vs ${andere.id}`).toBe(false);
        }
      }
    }
  });

  it('hinter der Tür im Kontor; „Zurück“ führt ins Kontor', () => {
    for (const v of KONTOR_VARIANTEN) expect(v.anker['tuer'], v.id).toEqual(KONTOR_VARIANTEN[0]!.anker['tuer']);
    // die Tür steht, wo sie in situ gemalt wurde (Bild mit 344 px Seitenreserve)
    pruefeBildteil(TUER_BILD, KONTOR_VARIANTEN[0]!.anker['tuer']!, 344);
    expect(istPlatzhalter(TUER_BILD)).toBe(false);
    const kontor = szeneFuer('kontor', demo);
    expect(objekt(kontor, 'tuer')?.hotspot?.aktion).toEqual({ art: 'raum', raum: 'trophaeenzimmer' });
    expect(zurueckAus('trophaeenzimmer', demo)).toBe('kontor');
    expect(flaeche(szeneFuer('trophaeenzimmer', demo), 'tuer')?.hotspot.aktion).toEqual({ art: 'raum', raum: 'kontor' });
  });

  it('die Variante folgt der Kontor-Stufe', () => {
    let s = reich(neuesSpiel(7));
    for (let stufe = 1; stufe <= TROPHAEENZIMMER_STUFEN.length; stufe++) {
      expect(szeneFuer('trophaeenzimmer', s).variante.id).toBe(`trophaeenzimmer-${stufe}`);
      if (stufe < TROPHAEENZIMMER_STUFEN.length) s = reich(baueAus(s, 'kontor'));
    }
  });
});

describe('Stücke im Raum', () => {
  const hoeheIn = (sz: Szene, st: AusstellstueckInfo) => {
    const o = objekt(sz, `stueck-${st.schluessel}`) as Extract<Objekt, { art: 'bild' | 'requisit' }> | undefined;
    return o?.h;
  };

  it('jedes Stück steht an seiner Lage auf dem Boden seiner Felder bzw. auf dem Podest; Klick zeigt das Stück groß (Spieltest 2, Nr. 25)', () => {
    const sz = szeneFuer('trophaeenzimmer', demo);
    const z = trophaeenzimmer(demo);
    for (const st of [...z.pokalschrank.stuecke, ...z.vitrine.stuecke]) {
      const o = objekt(sz, `stueck-${st.schluessel}`)!;
      if (st.ort?.ort !== 'pokalschrank' && st.ort?.ort !== 'vitrine') throw new Error(st.schluessel);
      const r = feldRechteck(st.ort.ort, z[st.ort.ort].mass, sz.variante.anker[st.ort.ort]!, st.ort.lage, st.groesse);
      const box = objektRahmen(o)!;
      expect((box.x0 + box.x1) / 2).toBeCloseTo((r.x0 + r.x1) / 2, 1);
      expect(o.y).toBe(r.y1 - RAND);
      expect(o.hotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'stueck', schluessel: st.schluessel } });
    }
    const p = z.ehrenplaetze[0]!;
    const a = sz.variante.anker['ehrenplatz-1']!;
    expect(objekt(sz, `stueck-${p.schluessel}`)).toMatchObject({ x: a.x, y: a.y, hotspot: { aktion: { art: 'fenster', fenster: { art: 'stueck', schluessel: p.schluessel } } } });
    expect(flaeche(sz, 'ehrenplatz-2')?.hotspot.text).toBe('Ehrenplatz – frei');
  });

  it('die Größe gehört zum Stück: im Schrank, auf dem Ehrenplatz und in der Vitrine gleich; große Pokale doppelt so hoch', () => {
    const z = trophaeenzimmer(demo);
    const klein = z.pokalschrank.stuecke.find((x) => !x.nurOben)!;
    const gross = z.pokalschrank.stuecke.find((x) => x.nurOben)!;
    const sz = szeneFuer('trophaeenzimmer', demo);
    expect(hoeheIn(sz, klein)).toBe(stueckMass(klein).h);
    // dasselbe kleine Stück auf dem freien Ehrenplatz: gleich groß
    const s = stelleAuf(demo, klein.stueck, { ort: 'ehrenplatz', platz: 1 });
    expect(hoeheIn(szeneFuer('trophaeenzimmer', s), klein)).toBe(stueckMass(klein).h);
    // ein großes auf dem Ehrenplatz ebenso groß wie im obersten Fach
    const t = stelleAuf(demo, gross.stueck, { ort: 'ehrenplatz', platz: 1 });
    expect(hoeheIn(szeneFuer('trophaeenzimmer', t), gross)).toBe(hoeheIn(sz, gross));
    // klein passt in ein Fach, groß in zwei Plätze des hohen obersten Fachs und ist deutlich größer
    const zb = ZELLE.pokalschrank;
    for (const x of z.pokalschrank.stuecke) {
      const m = stueckMass(x);
      const hoch = x.nurOben ? OBERFACH.pokalschrank : 1;
      expect(m.h, x.name).toBeLessThanOrEqual(hoch * zb.h - 2 * RAND + 0.01);
      expect(m.b, x.name).toBeLessThanOrEqual(x.groesse.breite * zb.b - 2 * RAND + 0.01);
    }
    expect(stueckMass(gross).h).toBeGreaterThan(1.6 * Math.max(...z.pokalschrank.stuecke.filter((x) => !x.nurOben).map((x) => stueckMass(x).h)));
    // Fundstücke: seltener ist größer
    const fund = [...z.vitrine.stuecke, ...z.truhe].filter((x) => x.art === 'fundstueck');
    const flaecheVon = (sel: string) => {
      const f = fund.find((x) => x.art === 'fundstueck' && x.fundstueck.seltenheit === sel)!;
      return stueckMass(f).b * stueckMass(f).h;
    };
    expect(flaecheVon('sagenhaft')).toBeGreaterThan(flaecheVon('ungewoehnlich'));
  });

  it('jedes besondere Fundstück hat sein gemaltes Bild', () => {
    for (const [id, def] of Object.entries(BESONDERE_FUNDSTUECKE)) {
      if ('bannstueck' in def && def.bannstueck) {
        const immerGeloest = 'immerGeloest' in def.bannstueck && def.bannstueck.immerGeloest;
        if (!immerGeloest) {
          expect(gibtBild(`trophaeenzimmer/${def.bannstueck.bildBasis}-gebunden`), `${id} gebunden`).toBe(true);
          expect(istPlatzhalter(`trophaeenzimmer/${def.bannstueck.bildBasis}-gebunden`), `${id} gebunden`).toBe(false);
        }
        if (immerGeloest || ('loesungRezept' in def.bannstueck && def.bannstueck.loesungRezept)) {
          expect(gibtBild(`trophaeenzimmer/${def.bannstueck.bildBasis}-geloest`), `${id} gelöst`).toBe(true);
          expect(istPlatzhalter(`trophaeenzimmer/${def.bannstueck.bildBasis}-geloest`), `${id} gelöst`).toBe(false);
        }
      } else {
        expect(gibtBild(`trophaeenzimmer/fundstueck-${id}`), id).toBe(true);
        expect(istPlatzhalter(`trophaeenzimmer/fundstueck-${id}`), id).toBe(false);
      }
    }
  });

  it('Tor zur Halle des Wächters führt in den eigenen Raum mit 7 in-situ Sockeln und dem freistehenden Skelett (ADR 0032)', () => {
    // Neues Spiel ohne Bannstücke: kein Wächtertor im Trophäenzimmer
    const leerZimmer = szeneFuer('trophaeenzimmer', stand0);
    expect(kachelLagen(leerZimmer.variante.hintergrund.standard).some((k) => k.bild.startsWith('trophaeenzimmer/waechtertuer-'))).toBe(false);
    expect(flaeche(leerZimmer, 'waechtertuer')).toBeUndefined();

    // Vorführstand grauschwinge: 6 Bannstücke gelöst → Wächtertor im Trophäenzimmer, leere Halle mit 6 in-situ Bannstücken
    const vorStand = DEMOS.grauschwinge().stand;
    const zimmerVor = szeneFuer('trophaeenzimmer', vorStand);
    expect(kachelLagen(zimmerVor.variante.hintergrund.standard).some((k) => k.bild.startsWith('trophaeenzimmer/waechtertuer-'))).toBe(true);
    expect(flaeche(zimmerVor, 'waechtertuer')?.hotspot.aktion).toEqual({ art: 'raum', raum: 'waechterhalle' });

    const halleVor = szeneFuer('waechterhalle', vorStand);
    expect(halleVor.variante.hintergrund.standard).toBe('waechterhalle/halle-leer');
    expect(halleVor.objekte.filter((o) => o.art === 'bild' && o.bild.startsWith('waechterhalle/sockel-'))).toHaveLength(6);
    expect(flaeche(halleVor, 'skelett')).toBeUndefined();
    expect(flaeche(halleVor, 'ausgang')?.hotspot.aktion).toEqual({ art: 'raum', raum: 'trophaeenzimmer' });
    expect(zurueckAus('waechterhalle', vorStand)).toBe('trophaeenzimmer');

    // Vorführstand trophaeenzimmer: alle 7 Bannstücke inkl. Holzkugel → Halle mit freistehendem Skelett & allen 7 gelösten Sockel-Bildern
    const zimmerNach = szeneFuer('trophaeenzimmer', demo);
    expect(kachelLagen(zimmerNach.variante.hintergrund.standard).some((k) => k.bild.startsWith('trophaeenzimmer/waechtertuer-'))).toBe(true);
    const halleNach = szeneFuer('waechterhalle', demo);
    expect(halleNach.variante.hintergrund.standard).toBe('waechterhalle/halle-skelett');
    expect(halleNach.objekte.filter((o) => o.art === 'bild' && o.bild.startsWith('waechterhalle/sockel-'))).toHaveLength(7);
    expect(flaeche(halleNach, 'skelett')?.hotspot.aktion).toEqual({ art: 'fenster', fenster: { art: 'abenteuerbuch', ziel: 'ruinen' } });

    // Alle 13 in-situ Sockelbilder und beide Hallenhintergründe liegen im Manifest und passen zu ihrer Herkunft
    for (const v of WAECHTERHALLE_VARIANTEN) {
      const hg = v.hintergrund.standard as string;
      expect(gibtBild(hg), hg).toBe(true);
      expect(istPlatzhalter(hg), hg).toBe(false);
    }
    for (const [k, lage] of Object.entries(SOCKEL_BILD_LAGE) as [SockelSchluessel, { x: number; y: number; h: number }][]) {
      const id = `waechterhalle/sockel-${k}`;
      expect(gibtBild(id), id).toBe(true);
      expect(istPlatzhalter(id), id).toBe(false);
      pruefeBildteil(id, lage, 0);
    }
  });

  it('jede Trophäe hat ihr Bild im Trophäenzimmer; die Urkunde ist flach und hat keines; keine kleine Fassung im Kontor (ADR 0030)', () => {
    const muster = (art: Trophaee['art'], liga: Trophaee['liga'], disziplin: Trophaee['disziplin'], stufe: Trophaee['stufe']): Trophaee => ({
      schluessel: `${art}:${liga}:${disziplin}:${stufe}`, art, name: art, liga, disziplin, platz: 1, stufe, anzahl: 1, einzelstueck: false, woche: 1, drachen: [],
    });
    const alle = TROPHAEEN_ARTEN.flatMap((art) => [null, ...LIGA_REIHENFOLGE].flatMap((liga) => DISZIPLINEN.flatMap((d) =>
      (['gold', 'silber', 'bronze'] as const).map((stufe) => muster(art, liga, d, stufe)))));
    for (const t of alle) {
      const b = trophaeenBild(t);
      if (TROPHAEEN_FORM[t.art].flach) {
        expect(b, t.schluessel).toBeNull();
        continue;
      }
      expect(b, t.schluessel).not.toBeNull();
      expect(b!.startsWith('trophaeenzimmer/'), b!).toBe(true);
      expect(gibtBild(b!), `${b}`).toBe(true);
      expect(istPlatzhalter(b!), `${b}`).toBe(false);
    }
    expect(Object.keys(BILDER).filter((k) => k.startsWith('kontor/trophaee-'))).toEqual([]);
  });

  it('der Championpokal steht mit seinem eigenen Bild da', () => {
    const s = demo;
    const ergebnisse = [1, 4, 9].map((woche, i) => ({ ...s.wettbewerb.ergebnisse.find((e) => e.platz === 1)!, startId: `C${i}`, woche, disziplin: 'zielschiessen' as const }));
    const mit: Spielstand = { ...s, wettbewerb: { ...s.wettbewerb, ergebnisse: [...s.wettbewerb.ergebnisse, ...ergebnisse] } };
    const champion = trophaeenzimmer(mit).truhe.find((x) => x.art === 'trophaee' && x.trophaee.art === 'championpokal')!;
    expect(champion).toBeDefined();
    const o = objekt(szeneFuer('trophaeenzimmer', stelleAuf(mit, champion.stueck, { ort: 'ehrenplatz', platz: 1 })), `stueck-${champion.schluessel}`);
    expect(o).toMatchObject({ art: 'bild', bild: 'trophaeenzimmer/trophaee-championpokal' });
    expect(o && 'platzhalter' in o ? o.platzhalter : undefined).toBeUndefined();
  });

  it('Turnierpokale aller drei Ligen haben eigene Gemälde; Regional und Königlich gehören ins obere Fach', () => {
    const formen: Trophaee[] = LIGA_REIHENFOLGE.map((liga) => ({
      schluessel: `turnier:J1-W11-${liga}-kampf`, art: 'turnierpokal', name: `Turnierpokal ${liga}`,
      liga, disziplin: 'kampf', platz: 1, stufe: 'gold', anzahl: 1, einzelstueck: true, woche: 11, drachen: ['D1'],
    }));
    for (const tp of formen) {
      expect(trophaeenBild(tp)).toBe(`trophaeenzimmer/trophaee-turnierpokal-${tp.liga}`);
      expect(gibtBild(trophaeenBild(tp)!)).toBe(true);
      expect(istPlatzhalter(trophaeenBild(tp)!)).toBe(false);
    }
  });

  it('keine sichtbaren leeren Plätze: leere Rahmen und Wandstücke sind weder Objekt noch Fläche', () => {
    const sz = szeneFuer('trophaeenzimmer', demo);
    trophaeenzimmer(demo).rahmen.forEach((r, i) => {
      if (r) expect(objekt(sz, `rahmen-${i}`)?.hotspot?.aktion, `rahmen-${i}`).toEqual({ art: 'fenster', fenster: { art: 'erinnerung', platz: i } });
      else {
        expect(objekt(sz, `rahmen-${i}`)).toBeUndefined();
        expect(flaeche(sz, `rahmen-${i}`)).toBeUndefined();
      }
    });
    // ein neues Gestüt hat nur seine Gründungsurkunde an der Wand (ADR 0031)
    const leer = szeneFuer('trophaeenzimmer', neuesSpiel(7));
    expect(leer.objekte.map((o) => o.id)).toEqual(['wandstueck-gruendungsurkunde']);
    expect(objekt(leer, 'wandstueck-gruendungsurkunde')).toMatchObject({ art: 'bild', bild: 'trophaeenzimmer/wandstueck-gruendungsurkunde' });
    expect(objekt(leer, 'wandstueck-gruendungsurkunde')?.platzhalter).toBeUndefined();
    expect(objekt(szeneFuer('trophaeenzimmer', demo), 'wandstueck-meisterurkunde')).toMatchObject({ art: 'bild', bild: 'trophaeenzimmer/wandstueck-meisterurkunde' });
  });

  it('die lichte Weite liegt in der gemalten Leinwand des Rahmens, knapp innen (Herkunft, schaustuecke.py)', () => {
    const h = HERKUNFT['../src/raeume/bilder/requisiten/bilderrahmen.herkunft.json'] as unknown as { lieferung: { innen: number[] } };
    const [u0, v0, u1, v1] = h.lieferung.innen as [number, number, number, number];
    const [a0, b0, a1, b1] = RAHMEN.innen;
    // je Seite 0,5–2 % nach innen: kein Streifen Rahmen über dem Bild, kein Streifen leerer Leinwand daneben
    for (const abstand of [a0 - u0, b0 - v0, u1 - a1, v1 - b1]) {
      expect(abstand).toBeGreaterThan(0.005);
      expect(abstand).toBeLessThan(0.02);
    }
  });

  it('Bildnis und gemaltes Bild bleiben in der lichten Weite des 9-Slice-Rahmens', () => {
    const sz = szeneFuer('trophaeenzimmer', demo);
    trophaeenzimmer(demo).rahmen.forEach((r, i) => {
      if (!r) return;
      const rahmen = objekt(sz, `rahmen-${i}`)!;
      expect(rahmen.art).toBe('bild');
      if (rahmen.art !== 'bild') return;
      const b = rahmen.b!;
      const h = rahmen.h!;
      expect(rahmen.neunSlice).toBeDefined();
      const innen = rahmenInnen(rahmen.x, rahmen.y, { b, h });
      // die lichte Weite liegt im Rahmen
      expect(innen.x0).toBeGreaterThan(rahmen.x - b / 2);
      expect(innen.x1).toBeLessThan(rahmen.x + b / 2);
      expect(innen.y0).toBeGreaterThan(rahmen.y - h);
      expect(innen.y1).toBeLessThan(rahmen.y);
      const bildnis = objekt(sz, `bildnis-${i}`);
      if (bildnis?.art === 'drache') {
        const p = bildnis.portraet!;
        expect(bildnis.x - p.breite / 2).toBeGreaterThanOrEqual(innen.x0 - 0.01);
        expect(bildnis.x + p.breite / 2).toBeLessThanOrEqual(innen.x1 + 0.01);
        expect(bildnis.y - p.hoehe).toBeGreaterThanOrEqual(innen.y0 - 0.01);
        expect(bildnis.y).toBeLessThanOrEqual(innen.y1 + 0.01);
      }
      const e = objekt(sz, `erinnerung-${i}`);
      if (e?.art === 'bild') {
        const g = bild(e.bild);
        const eb = (e.h! * g.breite) / g.hoehe;
        const [fu, fv] = g.fuss ?? [0.5, 1];
        expect(e.x - eb * fu).toBeGreaterThanOrEqual(innen.x0 - 0.01);
        expect(e.x + eb * (1 - fu)).toBeLessThanOrEqual(innen.x1 + 0.01);
        expect(e.y - e.h! * fv).toBeGreaterThanOrEqual(innen.y0 - 0.01);
        expect(e.y + e.h! * (1 - fv)).toBeLessThanOrEqual(innen.y1 + 0.01);
      }
    });
    for (const art of ['moment', 'schleife', 'zuchterfolg', 'brief', 'jahresbild'] as const) expect(erinnerungBild(art), art).not.toBeNull();
    expect(RASTER).toBe(RASTER_ORTE);
    expect(erinnerungAnsicht({ erinnerung: { art: 'bildnis', drachenId: 'D1' }, gedenktafel: false })).toEqual({
      art: 'bildnis', drachenId: 'D1', gedenktafel: false, requisit: null, platzhalter: false,
    });
    expect(erinnerungAnsicht({ erinnerung: { art: 'bildnis', drachenId: 'D1' }, gedenktafel: true })).toEqual({
      art: 'bildnis', drachenId: 'D1', gedenktafel: true, requisit: { typ: 'erinnerung', art: 'bildnis', gedenktafel: true }, platzhalter: false,
    });
    expect(erinnerungAnsicht({ erinnerung: { art: 'schleife', startId: 'S1' }, gedenktafel: false })).toEqual({
      art: 'bild', bild: 'trophaeenzimmer/erinnerung-schleife', platzhalter: false,
    });
    expect(erinnerungAnsicht({ erinnerung: { art: 'moment', herkunft: 'bindung', drachenId: 'D1', stufe: 'verbunden' }, gedenktafel: false })).toEqual({
      art: 'bild', bild: 'trophaeenzimmer/erinnerung-moment', platzhalter: false,
    });
  });

  it('Salonhängung im Raster (D3): kein Überlappen und vollständig innerhalb des Abschnitts erinnerungen', () => {
    const [a0, a1] = abschnittX('erinnerungen');
    const wandX0 = a0 + SALON.x0;
    const wandX1 = wandX0 + SALON.spalten * SALON.zelle;
    const wandY0 = SALON.y0;
    const wandY1 = wandY0 + SALON.zeilen * SALON.zelle;
    // Die ganze Wandfläche liegt im neutralen Bereich des Abschnitts erinnerungen
    expect(wandX0).toBeGreaterThanOrEqual(a0 + ANSCHLUSS.rand);
    expect(wandX1).toBeLessThanOrEqual(a1 - ANSCHLUSS.rand);
    expect(wandY0).toBeGreaterThan(ANSCHLUSS.decke + 30);
    expect(wandY1).toBeLessThan(ANSCHLUSS.taefelung);

    const faelle: SalonFormat[][] = [
      ['quer'],
      ['hoch', 'quer', 'quadrat', 'quer'],
      ['quer', 'quer', 'quer', 'quer', 'quer', 'quer', 'quer', 'quer'],
      ['hoch', 'hoch', 'hoch', 'hoch', 'hoch', 'hoch', 'hoch', 'hoch'],
      ['quer', 'hoch', 'quadrat', 'quer', 'hoch', 'quadrat', 'quer', 'hoch'],
    ];
    for (const formate of faelle) {
      const plaetze = [...salonHaengung(formate.map((format, i) => ({ platz: i, format, rang: i })), wandX0, wandY0).values()];
      expect(plaetze).toHaveLength(formate.length);
      for (const p of plaetze) {
        expect(p.x - p.b / 2).toBeGreaterThanOrEqual(wandX0);
        expect(p.x + p.b / 2).toBeLessThanOrEqual(wandX1);
        expect(p.y - p.h).toBeGreaterThanOrEqual(wandY0);
        expect(p.y).toBeLessThanOrEqual(wandY1);
      }
      for (let i = 0; i < plaetze.length; i++) {
        for (let j = i + 1; j < plaetze.length; j++) {
          const A = plaetze[i]!, B = plaetze[j]!;
          const ueberlappt = A.x - A.b / 2 < B.x + B.b / 2 && A.x + A.b / 2 > B.x - B.b / 2
            && A.y - A.h < B.y && A.y > B.y - B.h;
          expect(ueberlappt, `${formate.join(',')} (${i}/${j})`).toBe(false);
        }
      }
    }
  });
});

describe('Ziehen und Ablegen im Raum', () => {
  const krone: Quelle = { art: 'stueck', schluessel: 'fundstueck:nebelkrone' };

  it('Ablagen als Text und zurück', () => {
    const ablagen: Ablage[] = [
      { art: 'raster', moebel: 'vitrine', lage: { spalte: 2, zeile: 1 } }, { art: 'ehrenplatz', platz: 1 }, { art: 'wandplatz', platz: 2 },
      { art: 'rahmen', platz: 3 }, { art: 'truhe' }, { art: 'schubladenschrank' },
    ];
    for (const a of ablagen) expect(ablageAus(ablageText(a))).toEqual(a);
    for (const t of ['raster:sofa:1,1', 'ehrenplatz:x', 'wandplatz:x', 'tisch', '', undefined]) expect(ablageAus(t)).toBeNull();
  });

  it('wandtaugliche Stücke lassen sich an Wandplätze hängen (ohne Bodenschatten), Pokale werden abgelehnt', () => {
    const hornQ: Quelle = { art: 'stueck', schluessel: 'fundstueck:wilddrachenhorn' };
    expect(moeglicheAblagen(demo, hornQ)).toContainEqual({ art: 'wandplatz', platz: 0 });
    const s = legeAb(demo, hornQ, { art: 'wandplatz', platz: 0 });
    expect(trophaeenzimmer(s).wandplaetze[0]?.schluessel).toBe('fundstueck:wilddrachenhorn');
    const sz = szeneFuer('trophaeenzimmer', s);
    const stObj = objekt(sz, 'stueck-fundstueck:wilddrachenhorn');
    expect(stObj).toBeDefined();
    if (stObj?.art === 'bild') expect(stObj.schatten).toBe(false);
    else if (stObj?.art === 'requisit') expect(stObj.schatten).toBeUndefined();

    const pokal = trophaeenzimmer(demo).pokalschrank.stuecke.find((x) => x.art === 'trophaee' && x.trophaee.art === 'pokal');
    if (pokal) expect(pruefeAblage(demo, { art: 'stueck', schluessel: pokal.schluessel }, { art: 'wandplatz', platz: 0 })).not.toBeNull();
  });

  it('die möglichen Ablagen kommen aus dem Kern; Ablegen ist die Kern-Aktion', () => {
    const ablagen = moeglicheAblagen(demo, krone);
    expect(ablagen.some((a) => a.art === 'raster' && a.moebel === 'vitrine')).toBe(true);
    expect(ablagen.some((a) => a.art === 'raster' && a.moebel === 'pokalschrank')).toBe(false);
    expect(ablagen).toContainEqual({ art: 'ehrenplatz', platz: 1 });
    expect(ablagen).not.toContainEqual({ art: 'truhe' });
    const ziel = ablagen.find((a) => a.art === 'raster')!;
    const s = legeAb(demo, krone, ziel);
    expect(trophaeenzimmer(s).vitrine.stuecke.some((x) => x.schluessel === krone.schluessel)).toBe(true);
    expect(pruefeAblage(s, krone, { art: 'truhe' })).toBeNull();
    expect(trophaeenzimmer(legeAb(s, krone, { art: 'truhe' })).truhe.some((x) => x.schluessel === krone.schluessel)).toBe(true);
    // ein Stück an eine Wand: Grund statt Aktion
    expect(pruefeAblage(demo, krone, { art: 'rahmen', platz: 1 })).not.toBeNull();
    expect(() => legeAb(demo, krone, { art: 'ehrenplatz', platz: 0 })).toThrow();
  });

  it('Erinnerungen: umhängen in einen freien Rahmen und abnehmen auf den Schubladenschrank', () => {
    const z = trophaeenzimmer(demo);
    const e = z.rahmen.find((r) => r !== null)!;
    const q: Quelle = { art: 'erinnerung', schluessel: e.schluessel };
    const frei = z.rahmen.findIndex((r) => r === null);
    expect(moeglicheAblagen(demo, q)).toContainEqual({ art: 'rahmen', platz: frei });
    expect(trophaeenzimmer(legeAb(demo, q, { art: 'rahmen', platz: frei })).rahmen[frei]?.schluessel).toBe(e.schluessel);
    expect(trophaeenzimmer(legeAb(demo, q, { art: 'schubladenschrank' })).schubladenschrank.some((x) => x.schluessel === e.schluessel)).toBe(true);
  });

  it('ein großes Stück über einem Feld: die mögliche Lage, die das Feld bedeckt und ihm am nächsten liegt', () => {
    const g = { breite: 3, hoehe: 2 };
    const lagen = [{ spalte: 0, zeile: 0 }, { spalte: 1, zeile: 0 }, { spalte: 2, zeile: 1 }];
    expect(lageFuerFeld(lagen, { spalte: 2, zeile: 1 }, g)).toEqual({ spalte: 1, zeile: 0 });
    expect(lageFuerFeld(lagen, { spalte: 4, zeile: 2 }, g)).toEqual({ spalte: 2, zeile: 1 });
    expect(lageFuerFeld([], { spalte: 4, zeile: 2 }, g)).toEqual({ spalte: 4, zeile: 2 });
    expect(bedeckteFelder({ spalte: 1, zeile: 0 }, { breite: 2, hoehe: 2 })).toHaveLength(4);
  });

  it('der Fußpunkt eines Stücks im Lager ist keiner; im Raster unten auf seinen Feldern', () => {
    const z = trophaeenzimmer(demo);
    const v: Variante = szeneFuer('trophaeenzimmer', demo).variante;
    expect(stueckFuss(v, z, z.truhe[0]!)).toBeNull();
    const st = z.vitrine.stuecke[0]!;
    expect(stueckFuss(v, z, st)!.y).toBe(v.anker['vitrine']!.y - (z.vitrine.mass.zeilen - 1 - (st.ort?.ort === 'vitrine' ? st.ort.lage.zeile : 0)) * ZELLE.vitrine.h - RAND);
  });
});

describe('Fenster und Bedienung', () => {
  it('Kurztexte der Fenster', () => {
    expect(fensterAusText('einraeumen:vitrine', stand0)).toEqual({ art: 'einraeumen', moebel: 'vitrine' });
    expect(fensterAusText('einraeumen:sofa', stand0)).toBeNull();
    expect(fensterAusText('truhe', stand0)).toEqual({ art: 'truhe' });
    expect(fensterAusText('schubladenschrank:2', stand0)).toEqual({ art: 'schubladenschrank', platz: 2 });
    expect(fensterAusText('schubladenschrank', stand0)).toEqual({ art: 'schubladenschrank' });
    expect(fensterAusText('erinnerung:0', stand0)).toEqual({ art: 'erinnerung', platz: 0 });
    expect(fensterAusText('wandstueck:meisterurkunde', stand0)).toEqual({ art: 'wandstueck', id: 'meisterurkunde' });
    expect(fensterAusText('pokale', stand0)).toBeNull();
  });

  it('Tastatur: Pfeile springen zur nächsten möglichen Lage in der Richtung, sonst bleibt es', () => {
    const lagen = [{ spalte: 0, zeile: 0 }, { spalte: 2, zeile: 0 }, { spalte: 1, zeile: 1 }, { spalte: 3, zeile: 2 }];
    expect(naechsteLage(lagen, lagen[0]!, 'rechts')).toEqual({ spalte: 2, zeile: 0 });
    expect(naechsteLage(lagen, lagen[0]!, 'runter')).toEqual({ spalte: 1, zeile: 1 });
    expect(naechsteLage(lagen, lagen[0]!, 'links')).toEqual({ spalte: 0, zeile: 0 });
    expect(naechsteLage(lagen, lagen[2]!, 'hoch')).toEqual({ spalte: 0, zeile: 0 });
  });

  it('der Bindungsmoment an der Wand hat seinen Text auch ohne Brief', () => {
    const d = Object.values(demo.drachen).find((x) => x.status === 'stall')!;
    let s: Spielstand = { ...demo, drachen: { ...demo.drachen, [d.id]: { ...d, bindungsmomente: [{ stufe: 'verbunden', woche: 3, briefId: 'B-weg' }] } } };
    const moment = erinnerungen(s).find((e) => e.schluessel === `moment:bindung:${d.id}:verbunden`)!;
    s = haengeAuf(s, moment.erinnerung, zimmerMasse(s).rahmen - 1);
    expect(trophaeenzimmer(s).rahmen.at(-1)?.text).toContain(d.rufname);
    // ins Lager und zurück: nichts geht verloren
    const st = trophaeenzimmer(s).pokalschrank.stuecke[0]!;
    expect(trophaeenzimmer(legeInsLager(s, st.stueck)).truhe.some((x) => x.schluessel === st.schluessel)).toBe(true);
  });

  it('Stufe 3: vier Ehrenplätze und fünf Wandplätze im Raum', () => {
    const sz = szeneFuer('trophaeenzimmer', mitStufe(demo, 3));
    for (let p = 1; p <= 4; p++) expect(flaeche(sz, `ehrenplatz-${p}`), `ehrenplatz-${p}`).toBeDefined();
    for (let p = 1; p <= 5; p++) expect(flaeche(sz, `wandplatz-${p}`), `wandplatz-${p}`).toBeDefined();
  });

  it('jedes Stück im Pokalschrank und in der Vitrine bleibt in allen drei Stufen innerhalb seines Fachs (G4)', () => {
    const voll = mitVielenTrophaeen(demo);
    for (const stufe of [1, 2, 3]) {
      const s = mitStufe(voll, stufe);
      const sz = szeneFuer('trophaeenzimmer', s);
      const z = trophaeenzimmer(s);
      for (const moebel of RASTER) {
        const a = sz.variante.anker[moebel]!;
        const schrank = rasterRechteck(moebel, z[moebel].mass, a);
        for (const st of z[moebel].stuecke) {
          if (st.ort?.ort !== moebel) continue;
          const o = objekt(sz, `stueck-${st.schluessel}`)!;
          const box = objektRahmen(o)!;
          const fach = feldRechteck(moebel, z[moebel].mass, a, st.ort.lage, st.groesse);
          expect(box.x0, `Stufe ${stufe} ${moebel} ${st.name} links`).toBeGreaterThanOrEqual(fach.x0 - 0.5);
          expect(box.x1, `Stufe ${stufe} ${moebel} ${st.name} rechts`).toBeLessThanOrEqual(fach.x1 + 0.5);
          expect(box.y0, `Stufe ${stufe} ${moebel} ${st.name} oben`).toBeGreaterThanOrEqual(fach.y0 - 0.5);
          expect(box.y1, `Stufe ${stufe} ${moebel} ${st.name} unten`).toBeLessThanOrEqual(fach.y1 + 0.5);
          expect(box.x0, `Stufe ${stufe} ${moebel} ${st.name} Schrank links`).toBeGreaterThanOrEqual(schrank.x - 0.5);
          expect(box.x1, `Stufe ${stufe} ${moebel} ${st.name} Schrank rechts`).toBeLessThanOrEqual(schrank.x + schrank.b + 0.5);
          expect(box.y0, `Stufe ${stufe} ${moebel} ${st.name} Schrank oben`).toBeGreaterThanOrEqual(schrank.y - 0.5);
          expect(box.y1, `Stufe ${stufe} ${moebel} ${st.name} Schrank unten`).toBeLessThanOrEqual(schrank.y + schrank.h + 0.5);
        }
      }
    }
  });
});
