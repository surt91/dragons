import { describe, expect, it } from 'vitest';
import {
  type Spielstand, baueAus, beendeWoche, kalender, kapazitaet, kaufeGeraet, neuesSpiel, stallDrachen, stellePersonalEin,
} from '@drachen/kern';
import { BILDER, erstesBild, gibtBild, hintergrundBilder, kachelLagen } from '../src/raeume/bilder.ts';
import { RAEUME, szeneFuer } from '../src/raeume/index.ts';
import type { Objekt, Szene, Variante } from '../src/raeume/typen.ts';
import { BUEHNE } from '../src/raeume/typen.ts';
import { STALL_VARIANTEN } from '../src/raeume/daten/stall.ts';
import { BRUTHAUS_VARIANTEN } from '../src/raeume/daten/bruthaus.ts';
import { LABOR_GERAETE } from '../src/raeume/labor.ts';
import { ankerReihe } from '../src/raeume/hilfen.ts';
import { postHoehe } from '../src/raeume/kontor.ts';
import { feuerStufe } from '../src/raeume/bruthaus.ts';
import { drachenMassstab, referenzDarstellung } from '../src/raeume/drachenmassstab.ts';
import { BRUT, reineArt } from '@drachen/kern';
import { fensterAusText } from '../src/lib/fenster.ts';

const reich = (s: Spielstand, geld = 99999): Spielstand => ({ ...s, gestuet: { ...s.gestuet, geld } });
const alleVarianten = (): Variante[] => Object.values(RAEUME).flatMap((r) => [...r.varianten]);
const objekteArt = <A extends Objekt['art']>(sz: Szene, art: A) => sz.objekte.filter((o): o is Extract<Objekt, { art: A }> => o.art === art);
const ids = (sz: Szene) => sz.objekte.map((o) => o.id);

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
      expect(Math.abs(rechts - v.breite), v.id).toBeLessThan(2);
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

  it('jede Stall-Stufe hat genau so viele Boxen wie der Kern (3, 5, 8), je mit Trog, Schild und Fressplatz', () => {
    let s = reich(neuesSpiel(1));
    for (const [i, v] of STALL_VARIANTEN.entries()) {
      if (i > 0) s = baueAus(s, 'stall');
      const boxen = ankerReihe(v, 'box');
      expect(boxen.length).toBe(kapazitaet(s, 'stall'));
      for (let n = 1; n <= boxen.length; n++) for (const p of ['trog', 'schild', 'fressen']) expect(v.anker[`${p}-${n}`], `${v.id} ${p}-${n}`).toBeDefined();
    }
  });

  it('Boxen sind so breit, dass der größte Drache Platz hat; Trog vorn in der Box, Schild unter dem Raumtitel', () => {
    const groesster = referenzDarstellung('nah', reineArt('himmelsdrache'));
    for (const v of STALL_VARIANTEN) {
      expect(v.drachen, v.id).toBe('nah');
      for (const [n, box] of ankerReihe(v, 'box').entries()) {
        const id = `${v.id} Box ${n + 1}`;
        // nutzbare Öffnung: mindestens 90 % des größten Referenztiers (Rest verschwindet hinter Türen und Pfosten)
        expect(box.b, id).toBeGreaterThanOrEqual(0.9 * groesster);
        const trog = v.anker[`trog-${n + 1}`]!, fressen = v.anker[`fressen-${n + 1}`]!, schild = v.anker[`schild-${n + 1}`]!;
        expect(Math.abs(trog.x - box.x), id).toBeLessThan(box.b! / 2);
        expect(trog.y, id).toBeGreaterThan(fressen.y);
        expect(fressen.y, id).toBeGreaterThan(box.y - 10);
        expect(trog.y - box.y, id).toBeLessThan(80);
        expect(schild.y, id).toBeGreaterThanOrEqual(90);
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

  it('Übersicht: vier Gebäude in Stufe 1, Bauschilder, zwei Bauplätze, Tor zur Stadt, Brief am Kontor', () => {
    const sz = szeneFuer('hof', start);
    const gebaeude = objekteArt(sz, 'bild').filter((o) => o.id.startsWith('gebaeude-'));
    expect(gebaeude.map((g) => g.bild).sort()).toEqual(['hof/bruthaus-1', 'hof/kontor-1', 'hof/labor-1', 'hof/stall-1']);
    expect(ids(sz).filter((i) => i.startsWith('ausbau-'))).toHaveLength(5);
    expect(ids(sz).filter((i) => i.startsWith('bauplatz-'))).toHaveLength(2);
    expect(sz.flaechen.find((f) => f.id === 'tor')?.hotspot.aktion).toEqual({ art: 'raum', raum: 'stadt' });
    expect(ids(sz)).toContain('post');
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
    expect(b.bild).toBe('hof/bruthaus-2');
    expect(b.platzhalter).toBeFalsy();
    // … und der Ersatz greift weiterhin, wenn ein Bild fehlt
    expect(erstesBild('hof/bruthaus-9', 'hof/bruthaus-1')).toEqual({ bild: 'hof/bruthaus-1', ersatz: true });
  });

  it('Stall: genau die beiden Gründer in Boxen, eine freie Box, drei Tröge', () => {
    const sz = szeneFuer('stall', start);
    const drachen = objekteArt(sz, 'drache');
    expect(drachen.map((d) => d.drachenId).sort()).toEqual(stallDrachen(start).map((d) => d.id).sort());
    expect(objekteArt(sz, 'bild').filter((o) => o.id.startsWith('trog-'))).toHaveLength(3);
    expect(sz.flaechen.filter((f) => f.id.startsWith('box-'))).toHaveLength(1);
    expect(sz.schilder.filter((s) => s.text === 'frei')).toHaveLength(1);
    // Trog zeigt das Futter des Plans
    for (const t of objekteArt(sz, 'bild').filter((o) => o.id.startsWith('trog-'))) expect(gibtBild(t.bild)).toBe(true);
  });

  it('Stall: Drachen im zentralen Darstellungsmaßstab, in ihrer Box begrenzt; gemalte Schiefertafel', () => {
    const sz = szeneFuer('stall', start);
    for (const d of objekteArt(sz, 'drache')) {
      expect(d.massstab).toBeCloseTo(drachenMassstab('nah', start.drachen[d.drachenId]!.artanteile));
      expect(d.grenzen).toHaveLength(2);
    }
    const tafel = sz.objekte.find((o) => o.id === 'tafel')!;
    expect(tafel.art).toBe('bild');
    if (tafel.art === 'bild') expect(tafel.beschriftung?.schrift).toBe('kreide');
  });

  it('Stall Stufe 3 ist ein Panorama mit acht Boxen', () => {
    const s = baueAus(baueAus(reich(start), 'stall'), 'stall');
    const sz = szeneFuer('stall', s);
    expect(sz.breite).toBeGreaterThan(BUEHNE.breite);
    expect(sz.schilder.filter((x) => x.id.startsWith('schild-'))).toHaveLength(8);
  });

  it('Notunterbringung wird sichtbar, wenn mehr Drachen als Boxen da sind', () => {
    const [a] = stallDrachen(start);
    const kopien = Object.fromEntries([1, 2].map((n) => [`X${n}`, { ...a!, id: `X${n}`, rufname: `Kopie${n}`, name: `Kopie${n}` }]));
    const s: Spielstand = { ...start, drachen: { ...start.drachen, ...kopien } };
    const sz = szeneFuer('stall', s);
    expect(objekteArt(sz, 'drache')).toHaveLength(4);
    expect(sz.schilder.some((x) => x.id === 'schild-not')).toBe(true);
    expect(ids(sz).filter((i) => i.startsWith('stroh-'))).toHaveLength(1);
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

  it('Labor: genau die gekauften Geräte und angestellten Wissenschaftler', () => {
    const leer = szeneFuer('labor', start);
    expect(ids(leer).filter((i) => i.startsWith('geraet-'))).toHaveLength(0);
    expect(leer.flaechen.filter((f) => f.id.startsWith('frei-'))).toHaveLength(Object.keys(LABOR_GERAETE).length);
    let s = reich(start);
    s = kaufeGeraet(kaufeGeraet(s, 'messstand'), 'pigmentprisma');
    s = stellePersonalEin(s, 'tieraerztin-hella');
    const sz = szeneFuer('labor', s);
    expect(ids(sz).filter((i) => i.startsWith('geraet-')).sort()).toEqual(['geraet-messstand', 'geraet-pigmentprisma']);
    expect(ids(sz)).toContain('person-tieraerztin-hella');
    expect(sz.flaechen.filter((f) => f.id.startsWith('frei-'))).toHaveLength(2);
    // keine gezeichnete Tafel mehr: Die Belegung steht im Raumtitel, die Übersicht öffnet ein gemalter Gegenstand
    expect(ids(sz)).not.toContain('tafel');
    expect(sz.titel).toMatch(/von \d+ Stellplätzen/);
    expect(sz.flaechen.find((f) => f.id === 'geraete')?.hotspot.aktion).toEqual({ art: 'fenster', fenster: { art: 'geraete' } });
  });

  it('Kontor: gemalter Poststapel in der Höhe der ungelesenen Briefe, gemalter Kalender, Pokalschrank leer', () => {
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

  it('Stadt: keine Drachen auf der Übersicht, Gehege und Händlerin führen in den Händlerhof; gemalte Aushänge', () => {
    const sz = szeneFuer('stadt', start);
    expect(objekteArt(sz, 'drache')).toHaveLength(0);
    expect(sz.flaechen.find((f) => f.id === 'gehege')?.hotspot.aktion).toEqual({ art: 'raum', raum: 'haendlerhof' });
    expect(sz.objekte.find((o) => o.id === 'haendler')?.hotspot?.aktion).toEqual({ art: 'raum', raum: 'haendlerhof' });
    expect(ids(sz).filter((i) => i.startsWith('schaufenster-')).length).toBe(4);
    expect(ids(sz).filter((i) => i.startsWith('bewerber-')).length).toBeGreaterThan(0);
    const aushaenge = objekteArt(sz, 'bild').filter((o) => o.id.startsWith('plakat-'));
    expect(aushaenge.length).toBeGreaterThan(0);
    for (const a of aushaenge) expect(a.beschriftung?.schrift).toBe('druck');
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

  it('Bruthaus: gemaltes Feuer in drei Stärken mit Einzelbildern, Thermometer mit gemalter Säule', () => {
    const mit = (t: number) => szeneFuer('bruthaus', { ...start, bruthaus: { ...start.bruthaus, temperatur: t } });
    expect([feuerStufe(BRUT.temperaturMin), feuerStufe((BRUT.temperaturMin + BRUT.temperaturMax) / 2), feuerStufe(BRUT.temperaturMax)])
      .toEqual(['schwach', 'mittel', 'stark']);
    const kalt = mit(BRUT.temperaturMin), heiss = mit(BRUT.temperaturMax);
    const feuer = (sz: Szene) => objekteArt(sz, 'bild').find((o) => o.id === 'feuer')!;
    const thermo = (sz: Szene) => objekteArt(sz, 'bild').find((o) => o.id === 'thermometer')!;
    expect(feuer(kalt).bild).toBe('bruthaus/flammen-schwach');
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
    expect(fensterAusText('ei:D5')).toEqual({ art: 'ei', eiId: 'D5' });
    expect(fensterAusText('steckbrief:D3:lebensbuch')).toEqual({ art: 'steckbrief', drachenId: 'D3', reiter: 'lebensbuch' });
    expect(fensterAusText('post')).toEqual({ art: 'post' });
    expect(fensterAusText('ausbau:stall')).toEqual({ art: 'ausbau', gebaeude: 'stall' });
    expect(fensterAusText('ei')).toBeNull();
    expect(fensterAusText('quatsch')).toBeNull();
  });
});
