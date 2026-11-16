/**
 * Trophäenzimmer in der App (ADR 0023): Raum je Kontor-Stufe, Tür im Kontor, Stücke an ihrer Lage im Raster, Rahmen,
 * Wandstücke, gemalte Bilder nach den Maßen der Raumdaten (layout.py), Tastaturhilfen und der Vorführstand.
 */
import { describe, expect, it } from 'vitest';
import {
  BESONDERE_FUNDSTUECKE, type Spielstand, TROPHAEENZIMMER_STUFEN, baueAus, erinnerungen, gebaeudeStufe, haengeAuf, legeInsLager, moeglicheLagen, neuesSpiel,
  stelleAuf, trophaeenzimmer, zimmerMasse,
} from '@drachen/kern';
import { DEMOS } from '../src/lib/demo.ts';
import { fensterAusText } from '../src/lib/fenster.ts';
import { bedeckteFelder, naechsteLage } from '../src/lib/trophaeenzimmer.ts';
import { BILDER, bild, gibtBild, istPlatzhalter } from '../src/raeume/bilder.ts';
import {
  RASTER_LAGE, SCHUBLADENSCHRANK, TROPHAEENZIMMER_BREITE, TROPHAEENZIMMER_VARIANTEN, WAND, WANDSTUECK_PLATZ, ZELLE, rahmenLagen, rasterRechteck,
} from '../src/raeume/daten/trophaeenzimmer.ts';
import { KONTOR_VARIANTEN } from '../src/raeume/daten/kontor.ts';
import { szeneFuer, zurueckAus } from '../src/raeume/index.ts';
import { TUER_BILD } from '../src/raeume/kontor.ts';
import { stueckLage } from '../src/raeume/trophaeenzimmer.ts';
import { erinnerungBild } from '../src/raeume/trophaeen.ts';
import type { Szene } from '../src/raeume/typen.ts';

const demo = DEMOS.trophaeenzimmer().stand;

/** Gemalte Bildteile stehen dort, wo sie in situ gemalt wurden: Fußpunkt und Höhe des Ankers aus der Herkunft
 * (`bbox_buehne`, Bildpixel) und dem Fußpunkt im Manifest. */
const HERKUNFT = import.meta.glob<{ bbox_buehne: [number, number, number, number] }>('../src/raeume/bilder/**/*.herkunft.json', { eager: true, import: 'default' });
function pruefeBildteil(schluessel: string, a: { x: number; y: number; h?: number }, seitenreserve: number): void {
  const h = HERKUNFT[`../src/raeume/bilder/${schluessel}.herkunft.json`];
  expect(h, schluessel).toBeDefined();
  const [x0, y0, x1, y1] = h!.bbox_buehne;
  const { fuss } = BILDER[schluessel]!;
  expect(Math.abs(a.x - (x0 + fuss![0] * (x1 - x0) - seitenreserve)), `${schluessel} x`).toBeLessThanOrEqual(1);
  expect(Math.abs(a.y - (y0 + fuss![1] * (y1 - y0))), `${schluessel} y`).toBeLessThanOrEqual(1);
  expect(Math.abs((a.h ?? 0) - (y1 - y0)), `${schluessel} h`).toBeLessThanOrEqual(1);
}
const reich = (s: Spielstand): Spielstand => ({ ...s, gestuet: { ...s.gestuet, geld: 99999 } });
const objekt = (sz: Szene, id: string) => sz.objekte.find((o) => o.id === id);
const flaeche = (sz: Szene, id: string) => sz.flaechen.find((f) => f.id === id);

/** Spielstand für die Kurzformen der Fenster-Adressen. */
const stand0 = neuesSpiel(1);

describe('Vorführstand trophaeenzimmer', () => {
  it('Kontor Stufe 2; Trophäen aller Größen, eine in der Truhe, eine auf dem Ehrenplatz; das Horn in der Truhe', () => {
    expect(gebaeudeStufe(demo, 'kontor')).toBe(2);
    const z = trophaeenzimmer(demo);
    expect(z.pokalschrank.automatisch).toBe(false);
    expect(z.pokalschrank.stuecke.some((x) => x.nurOben)).toBe(true);
    expect(z.pokalschrank.stuecke.some((x) => !x.nurOben)).toBe(true);
    expect(z.truhe.filter((x) => x.art === 'trophaee').length).toBeGreaterThan(0);
    expect(z.truhe.find((x) => x.art === 'fundstueck')?.name).toBe('Horn eines uralten Wilddrachen');
    expect(z.ehrenplatz).not.toBeNull();
  });

  it('an der Wand: Bildnis, erste Schleife, Gedenktafel; leere Rahmen bleiben', () => {
    const z = trophaeenzimmer(demo);
    const haengt = z.rahmen.filter((r) => r !== null);
    expect(haengt.map((r) => r!.art).sort()).toEqual(['bildnis', 'bildnis', 'schleife']);
    expect(haengt.some((r) => r!.gedenktafel)).toBe(true);
    expect(z.rahmen.filter((r) => r === null).length).toBeGreaterThan(0);
    expect(z.schubladenschrank.length).toBeGreaterThan(0);
  });
});

describe('Raum Trophäenzimmer', () => {
  it('je Kontor-Stufe eine Variante; Raster, Rahmen und Flächen liegen im Bild und wachsen mit der Stufe', () => {
    expect(TROPHAEENZIMMER_VARIANTEN).toHaveLength(TROPHAEENZIMMER_STUFEN.length);
    TROPHAEENZIMMER_VARIANTEN.forEach((v, i) => {
      const m = TROPHAEENZIMMER_STUFEN[i]!;
      expect(gibtBild(`trophaeenzimmer/trophaeenzimmer-${i + 1}`)).toBe(true);
      for (const moebel of ['pokalschrank', 'vitrine'] as const) {
        const r = rasterRechteck(moebel, m[moebel]);
        expect(r.x, `${v.id} ${moebel}`).toBeGreaterThan(0);
        expect(r.x + r.b, `${v.id} ${moebel}`).toBeLessThan(v.breite);
        expect(r.y, `${v.id} ${moebel}`).toBeGreaterThan(40);
        expect(r.y + r.h).toBe(RASTER_LAGE[moebel].unten);
      }
      const rahmen = rahmenLagen(m.rahmen);
      expect(rahmen).toHaveLength(m.rahmen);
      for (const a of rahmen) expect(a.y - WAND.rahmenH).toBeGreaterThan(40);
      for (let n = 1; n <= m.rahmen; n++) expect(v.anker[`rahmen-${n}`], `${v.id} rahmen-${n}`).toBeDefined();
      for (const f of ['pokalschrank', 'vitrine', 'schubladenschrank', 'truhe', 'tuer']) expect(v.flaechen[f], `${v.id} ${f}`).toBeDefined();
    });
    // die Schränke werden mit der Stufe nicht kleiner
    const hoehe = (i: number) => rasterRechteck('pokalschrank', TROPHAEENZIMMER_STUFEN[i]!.pokalschrank).h;
    expect(hoehe(2)).toBeGreaterThan(hoehe(0));
  });

  it('die gemalten Bilder entstanden mit Raster, Rahmen und Möbeln der Raumdaten (Werte aus werkzeuge/raeume/layout.py)', () => {
    const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: URL, k: 'utf8'): string } } }).process.getBuiltinModule('node:fs');
    const layout = fs.readFileSync(new URL('../../../werkzeuge/raeume/layout.py', import.meta.url), 'utf8');
    const tz = layout.slice(layout.indexOf('TROPHAEENZIMMER = {'));
    expect(tz).toContain(`"breite": ${TROPHAEENZIMMER_BREITE},`);
    TROPHAEENZIMMER_STUFEN.forEach((m, i) => {
      const paar = (r: { spalten: number; zeilen: number }) => `(${r.spalten}, ${r.zeilen})`;
      expect(tz, `Stufe ${i + 1}`).toContain(
        `${i + 1}: {"pokalschrank": ${paar(m.pokalschrank)}, "vitrine": ${paar(m.vitrine)}, "rahmen": ${m.rahmen}}`);
      expect(istPlatzhalter(`trophaeenzimmer/trophaeenzimmer-${i + 1}`)).toBe(false);
    });
    expect(tz).toContain(`"zelle": {"pokalschrank": (${ZELLE.pokalschrank.b}, ${ZELLE.pokalschrank.h}), "vitrine": (${ZELLE.vitrine.b}, ${ZELLE.vitrine.h})}`);
    const { pokalschrank: p, vitrine: v } = RASTER_LAGE;
    expect(tz).toContain(`"raster": {"pokalschrank": (${p.mitte}, ${p.unten}), "vitrine": (${v.mitte}, ${v.unten})}`);
    expect(tz).toContain(`"wand": {"mitte": ${WAND.mitte}, "rahmen_b": ${WAND.rahmenB}, "rahmen_h": ${WAND.rahmenH}, "abstand": ${WAND.abstandX}, "unten": ${WAND.unten}, "reihe_h": ${WAND.reiheH}}`);
    const s = SCHUBLADENSCHRANK;
    expect(tz).toContain(`"schubladenschrank": (${s.x0}, ${s.oben}, ${s.x1}, ${s.unten})`);
    // das gemalte Wandstück deckt seine helle Stelle ab
    const stelle = /"meisterurkunde": \((\d+), (\d+), (\d+), (\d+)\)/.exec(tz)!.slice(1).map(Number) as [number, number, number, number];
    const w = WANDSTUECK_PLATZ.meisterurkunde;
    const e = bild('trophaeenzimmer/wandstueck-meisterurkunde');
    const breite = (w.h * e.breite) / e.hoehe, [fu, fv] = e.fuss ?? [0.5, 1];
    expect(w.x - fu * breite).toBeLessThanOrEqual(stelle[0] - stelle[2] / 2);
    expect(w.x + (1 - fu) * breite).toBeGreaterThanOrEqual(stelle[0] + stelle[2] / 2);
    expect(w.y - fv * w.h).toBeLessThanOrEqual(stelle[1] - stelle[3]);
    expect(w.y + (1 - fv) * w.h).toBeGreaterThanOrEqual(stelle[1]);
    // Truhe und Tür: Flächen der Raumdaten
    const v1 = TROPHAEENZIMMER_VARIANTEN[0]!;
    const ecken = (f: string) => { const pk = v1.flaechen[f]!; return `(${pk[0]![0]}, ${pk[0]![1]}, ${pk[2]![0]}, ${pk[2]![1]})`; };
    expect(tz).toContain(`"truhe": ${ecken('truhe')}`);
    expect(tz).toContain(`"tuer": ${ecken('tuer')}`);
  });

  it('hinter der Tür im Kontor; „Zurück“ führt ins Kontor', () => {
    for (const v of KONTOR_VARIANTEN) expect(v.anker['tuer'], v.id).toEqual(KONTOR_VARIANTEN[0]!.anker['tuer']);
    // die Tür steht, wo sie in situ gemalt wurde (Bild mit 344 px Seitenreserve)
    pruefeBildteil(TUER_BILD, KONTOR_VARIANTEN[0]!.anker['tuer']!, 344);
    // das Abenteuerbuch liegt, wo es auf dem Schreibtisch der Stufe 1 gemalt wurde
    pruefeBildteil('kontor/abenteuerbuch', KONTOR_VARIANTEN[0]!.anker['abenteuerbuch']!, 344);
    expect(istPlatzhalter(TUER_BILD)).toBe(false);
    const kontor = szeneFuer('kontor', demo);
    expect(objekt(kontor, 'tuer')?.hotspot?.aktion).toEqual({ art: 'raum', raum: 'trophaeenzimmer' });
    expect(gibtBild(TUER_BILD)).toBe(true);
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

  it('Stücke stehen an ihrer Lage im Raster, gemalte Trophäen ohne SVG; Klick öffnet das Einräumen mit dem Stück', () => {
    const sz = szeneFuer('trophaeenzimmer', demo);
    const z = trophaeenzimmer(demo);
    for (const st of z.pokalschrank.stuecke) {
      const o = objekt(sz, `stueck-${st.schluessel}`);
      expect(o?.art, st.schluessel).toBe('bild');
      if (o?.art !== 'bild' || st.ort?.ort !== 'pokalschrank') throw new Error(st.schluessel);
      expect(o.bild.startsWith('kontor/trophaee-')).toBe(true);
      const l = stueckLage('pokalschrank', z.pokalschrank.mass, st.ort.lage, st.groesse);
      expect([o.x, o.y]).toEqual([l.x, l.y]);
      // nicht höher als das Fach
      expect(o.h ?? 0).toBeLessThanOrEqual(ZELLE.pokalschrank.h);
      expect(o.hotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'einraeumen', moebel: 'pokalschrank', stueck: st.schluessel } });
    }
    expect(objekt(sz, 'ehrenplatz')).toBeDefined();
    // das Fundstück gemalt in der Vitrine, eingepasst in seine Felder
    const s = stelleAuf(demo, { art: 'fundstueck', id: 'wilddrachenhorn' }, { ort: 'vitrine', lage: { spalte: 0, zeile: 0 } });
    const horn = objekt(szeneFuer('trophaeenzimmer', s), 'stueck-fundstueck:wilddrachenhorn');
    expect(horn).toMatchObject({ art: 'bild', bild: 'trophaeenzimmer/fundstueck-wilddrachenhorn' });
    expect(horn && 'platzhalter' in horn ? horn.platzhalter : undefined).toBeUndefined();
  });

  it('jedes besondere Fundstück hat sein gemaltes Bild', () => {
    // Noch ohne Bild (gezeichnete Form je Seltenheit, eingetragen in design/beobachtungen/raeume-und-bilder.md):
    // die Eisblume der Expedition zum Himmelsgletscher (ADR 0025)
    const ohneBild = new Set(['gletscherkristall']);
    for (const id of Object.keys(BESONDERE_FUNDSTUECKE).filter((x) => !ohneBild.has(x))) {
      expect(gibtBild(`trophaeenzimmer/fundstueck-${id}`), id).toBe(true);
      expect(istPlatzhalter(`trophaeenzimmer/fundstueck-${id}`), id).toBe(false);
    }
  });

  it('der Championpokal steht mit seinem eigenen Bild da', () => {
    const s = demo;
    const ergebnisse = [1, 4, 9].map((woche, i) => ({ ...s.wettbewerb.ergebnisse.find((e) => e.platz === 1)!, startId: `C${i}`, woche, disziplin: 'zielschiessen' as const }));
    const mit: Spielstand = { ...s, wettbewerb: { ...s.wettbewerb, ergebnisse: [...s.wettbewerb.ergebnisse, ...ergebnisse] } };
    const champion = trophaeenzimmer(mit).truhe.concat(trophaeenzimmer(mit).pokalschrank.stuecke).find((x) => x.art === 'trophaee' && x.trophaee.art === 'championpokal');
    expect(champion).toBeDefined();
    const lage = moeglicheLagen(mit, champion!.stueck, 'pokalschrank')[0];
    if (!lage) return;
    const o = objekt(szeneFuer('trophaeenzimmer', stelleAuf(mit, champion!.stueck, { ort: 'pokalschrank', lage })), `stueck-${champion!.schluessel}`);
    expect(o).toMatchObject({ art: 'bild', bild: 'kontor/trophaee-championpokal' });
    expect(o && 'platzhalter' in o ? o.platzhalter : undefined).toBeUndefined();
  });

  it('Rahmen: hängende Erinnerungen mit Bild und Hotspot zur großen Ansicht, leere als Hotspot zum Schubladenschrank', () => {
    const sz = szeneFuer('trophaeenzimmer', demo);
    trophaeenzimmer(demo).rahmen.forEach((r, i) => {
      if (r) {
        expect(objekt(sz, `rahmen-${i}`)?.hotspot?.aktion, `rahmen-${i}`).toEqual({ art: 'fenster', fenster: { art: 'erinnerung', platz: i } });
        if (r.art === 'bildnis') expect(objekt(sz, `bildnis-${i}`)?.art).toBe('drache');
        if (r.gedenktafel) expect(objekt(sz, `erinnerung-${i}`)).toMatchObject({ requisit: { typ: 'erinnerung', gedenktafel: true } });
      } else {
        expect(flaeche(sz, `rahmen-${i}`)?.hotspot.aktion).toEqual({ art: 'fenster', fenster: { art: 'schubladenschrank', platz: i } });
      }
    });
  });

  it('Erinnerungen mit gemaltem Bild stehen als Bild im Rahmen (die erste Schleife des Vorführstands)', () => {
    const sz = szeneFuer('trophaeenzimmer', demo);
    const i = trophaeenzimmer(demo).rahmen.findIndex((r) => r?.art === 'schleife');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(objekt(sz, `erinnerung-${i}`)).toMatchObject({ art: 'bild', bild: 'trophaeenzimmer/erinnerung-schleife' });
    for (const art of ['schleife', 'zuchterfolg', 'brief', 'jahresbild'] as const) expect(erinnerungBild(art), art).not.toBeNull();
    expect(erinnerungBild('moment')).toBeNull();
  });

  it('Wandstücke erscheinen erst, wenn sie verdient sind', () => {
    const leer = szeneFuer('trophaeenzimmer', neuesSpiel(7));
    expect(objekt(leer, 'wandstueck-meisterurkunde')).toBeUndefined();
    // der Vorführstand hat einen Meistertitel
    expect(objekt(szeneFuer('trophaeenzimmer', demo), 'wandstueck-meisterurkunde')).toMatchObject({ art: 'bild', bild: 'trophaeenzimmer/wandstueck-meisterurkunde' });
  });

  it('ein neues Spiel: leeres Zimmer, alle Bilder vorhanden', () => {
    const sz = szeneFuer('trophaeenzimmer', neuesSpiel(7));
    expect(sz.objekte).toHaveLength(0);
    for (const o of szeneFuer('trophaeenzimmer', demo).objekte) if (o.art === 'bild') expect(() => bild(o.bild)).not.toThrow();
  });
});

describe('Fenster und Bedienung', () => {
  it('Kurztexte der neuen Fenster', () => {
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
    expect(bedeckteFelder({ spalte: 1, zeile: 0 }, { breite: 2, hoehe: 2 })).toHaveLength(4);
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
});
