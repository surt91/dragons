import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { stallDrachen } from '@drachen/kern';
import {
  type Alphamaske, begrenzeBlick, blickFuer, buehnenPunkt, drachenRahmen, einpassen, imPolygon, maskenZ, maxBlick,
  LESEGRENZE, mitLesbarenTraegern, objektRahmen, randRichtung, rechteck, setzeBeschriftung, stabilerWert, sucheTreffer, sucheTrefferFinger, trifftMaske, umbrochen,
} from '../src/raeume/geometrie.ts';
import { ERSCHOEPFT_AB, waehlePose } from '../src/raeume/posen.ts';
import { bild } from '../src/raeume/bilder.ts';
import { szeneFuer } from '../src/raeume/index.ts';
import { DEMOS } from '../src/lib/demo.ts';

describe('Skalierung und Letterbox', () => {
  it('passt 16:9 in breitere und höhere Flächen ein', () => {
    expect(einpassen(1920, 1080, 1600, 900)).toEqual({ skala: 1.2, links: 0, oben: 0 });
    const breit = einpassen(2000, 900, 1600, 900);
    expect(breit.skala).toBe(1);
    expect(breit.links).toBe(200);
    const hoch = einpassen(800, 900, 1600, 900);
    expect(hoch.skala).toBe(0.5);
    expect(hoch.oben).toBe(225);
  });

  it('bleibt immer innerhalb der verfügbaren Fläche', () => {
    fc.assert(fc.property(fc.integer({ min: 50, max: 5000 }), fc.integer({ min: 50, max: 5000 }), (b, h) => {
      const e = einpassen(b, h, 1640, 940);
      return 1640 * e.skala <= b + 1e-6 && 940 * e.skala <= h + 1e-6 && e.links >= -1e-6 && e.oben >= -1e-6;
    }));
  });

  it('rechnet Bildschirmpunkte in Weltpunkte um (mit Panorama-Blick)', () => {
    expect(buehnenPunkt(600, 450, 0.5, 300)).toEqual([1500, 900]);
  });
});

describe('Lesegrenze: Schrift auf der Bühne ist mindestens 12 CSS-Pixel hoch (Auftraggeber 2026-12-26)', () => {
  /** Skala der Bühne bei 1280 × 720 (über der Leiste). */
  const KLEIN = 0.72;
  const mindestens = LESEGRENZE / KLEIN;

  it('gilt für jede Beschriftung in allen Räumen der Vorführstände; Zierschrift tragen nur die Aushänge der Stadt', { timeout: 120_000 }, () => {
    const zier = new Set<string>();
    for (const demo of ['start', 'ausgebaut', 'kampf', 'expedition', 'trophaeenzimmer'] as const) {
      const { stand } = DEMOS[demo]();
      const szenen = [
        ...(['hof', 'stall', 'bruthaus', 'labor', 'kontor', 'trainingsplatz', 'trophaeenzimmer', 'stadt', 'haendlerhof'] as const).map((r) => szeneFuer(r, stand)),
        ...[1, 2].map((stall) => szeneFuer('stall', { ...stand, gebaeude: { ...stand.gebaeude, stall } })),
        szeneFuer('box', stand, stallDrachen(stand)[0]!.id),
      ];
      for (const sz of szenen) for (const o of sz.objekte) {
        if (o.art !== 'bild' || !o.beschriftung) continue;
        const t = o.beschriftung, r = objektRahmen(o)!;
        if (t.zierschrift) {
          zier.add(`${sz.raum}:${o.anker?.split('-')[0]}`);
          continue;
        }
        const zeilen = setzeBeschriftung(t, (t.flaeche[2] - t.flaeche[0]) * (r.x1 - r.x0), (t.flaeche[3] - t.flaeche[1]) * (r.y1 - r.y0), mindestens);
        for (const z of zeilen) expect(z.groesse, `${sz.raum} ${o.id} „${z.text}“`).toBeGreaterThanOrEqual(mindestens - 1e-9);
        // nichts entfällt und nichts wird gekürzt, solange die Namen gewöhnlich lang sind
        expect(zeilen.map((z) => z.text).join(' '), `${sz.raum} ${o.id}`).toBe(t.zeilen.map((z) => z.text).join(' '));
      }
    }
    expect([...zier]).toEqual(['stadt:plakat']);
  });

  it('ein langer Name wird umbrochen oder gekürzt, nie kleiner; die Zeilen passen in die Höhe', () => {
    const t = (text: string) => ({ flaeche: [0, 0, 1, 1], schrift: 'gravur', zeilen: [{ text, gross: true, groesse: 1 }] }) as const;
    expect(setzeBeschriftung(t('Donner vom Hohenberg'), 157, 41, mindestens).map((z) => z.text)).toEqual(['Donner vom', 'Hohenberg']);
    expect(setzeBeschriftung(t('Schattenschwingerich'), 157, 41, mindestens).map((z) => z.text)).toEqual(['Schattenschwi…']);
    fc.assert(fc.property(fc.string({ minLength: 1, maxLength: 20 }), fc.integer({ min: 60, max: 300 }), fc.integer({ min: 20, max: 120 }), (name, b, h) => {
      const zeilen = setzeBeschriftung(t(name), b, h, mindestens);
      const hoehe = zeilen.reduce((n, z) => n + z.groesse, 0);
      return zeilen.length >= 1 && zeilen.every((z) => z.groesse >= mindestens - 1e-9) && (zeilen.length === 1 || hoehe <= h);
    }));
  });

  it('reicht die Höhe nicht, entfallen Zeilen vom Ende her', () => {
    const tafel = { flaeche: [0, 0, 1, 1], schrift: 'kreide', zeilen: [{ text: 'Herbst' }, { text: '5/5', gross: true }, { text: 'Tage: 3' }] } as const;
    expect(setzeBeschriftung(tafel, 80, 40, mindestens).map((z) => z.text)).toEqual(['Herbst', '5/5']);
  });

  it('bliebe nur ein Stummel, entfällt die Zeile, solange eine andere steht', () => {
    const blatt = { flaeche: [0, 0, 1, 1], schrift: 'druck', zeilen: [{ text: 'Woche', gross: true, groesse: 1 }, { text: '17', gross: true, groesse: 2.6 }, { text: 'Jahr 1' }] } as const;
    expect(setzeBeschriftung(blatt, 28, 60, mindestens).map((z) => z.text)).toEqual(['17']);
    expect(setzeBeschriftung({ ...blatt, zeilen: [{ text: 'Woche', gross: true }] }, 28, 60, mindestens)[0]!.text).toMatch(/…$/);
  });

  it('eine Kurzform steht nur, wo der volle Text zu breit ist; eine leere lässt die Zeile weg', () => {
    const tafel = { flaeche: [0, 0, 1, 1], schrift: 'kreide', zeilen: [{ text: 'Herbst', kurz: '' }, { text: '✓', gross: true }, { text: 'Tage: 3', kurz: '3/3' }] } as const;
    expect(setzeBeschriftung(tafel, 86, 108, 29.7).map((z) => z.text)).toEqual(['✓', '3/3']);
    expect(setzeBeschriftung(tafel, 86, 108, mindestens).map((z) => z.text)).toEqual(['Herbst', '✓', 'Tage: 3']);
  });

  it('Namensschilder im Stall wachsen auf dem Smartphone gemeinsam, bis die Namen ganz daraufstehen, ohne sich zu berühren', () => {
    const { stand } = DEMOS.ausgebaut();
    for (const stall of [1, 2, 3]) {
      const szene = szeneFuer('stall', { ...stand, gebaeude: { ...stand.gebaeude, stall } });
      expect(mitLesbarenTraegern(szene, mindestens)).toBe(szene);
      const rahmen = mitLesbarenTraegern(szene, 29.7).objekte.flatMap((o) => (o.art === 'bild' && o.id.startsWith('schild-') ? [{ r: objektRahmen(o)!, t: o.beschriftung! }] : []));
      expect(rahmen.length).toBeGreaterThan(2);
      expect(new Set(rahmen.map(({ r }) => Math.round(r.x1 - r.x0))).size).toBe(1);
      rahmen.forEach(({ r, t }, i) => {
        const [fb, fh] = [(t.flaeche[2] - t.flaeche[0]) * (r.x1 - r.x0), (t.flaeche[3] - t.flaeche[1]) * (r.y1 - r.y0)];
        expect(setzeBeschriftung(t, fb, fh, 29.7).map((z) => z.text).join(' ')).toBe(t.zeilen[0]!.text);
        if (i) expect(r.x0).toBeGreaterThan(rahmen[i - 1]!.r.x1);
        expect(r.y0).toBeGreaterThanOrEqual(0);
      });
    }
  });

  it('umbrochen: an Leerzeichen, sonst gekürzt', () => {
    expect(umbrochen('eins zwei drei', 9, 2)).toEqual(['eins zwei', 'drei']);
    expect(umbrochen('eins zwei drei', 9, 1)).toEqual(['eins zwe…']);
    expect(umbrochen('kurz', 9, 1)).toEqual(['kurz']);
  });
});

describe('Panorama', () => {
  it('begrenzt den Blick auf die Weltbreite', () => {
    expect(maxBlick(1600)).toBe(0);
    expect(maxBlick(2550)).toBe(950);
    expect(begrenzeBlick(-20, 2550)).toBe(0);
    expect(begrenzeBlick(5000, 2550)).toBe(950);
  });

  it('scrollt nur am Rand breiter Räume', () => {
    expect(randRichtung(10, 1600)).toBe(0);
    expect(randRichtung(10, 2550)).toBe(-1);
    expect(randRichtung(1590, 2550)).toBe(1);
    expect(randRichtung(800, 2550)).toBe(0);
  });

  it('zeigt einen fokussierten Hotspot, ohne unnötig zu springen', () => {
    expect(blickFuer(0, 300, 500, 2550)).toBe(0);
    expect(blickFuer(0, 2200, 2300, 2550)).toBe(950);
    expect(blickFuer(950, 1200, 1300, 2550)).toBe(950);
  });
});

describe('Treffertest', () => {
  const quadrat = rechteck(0, 0, 10, 10);
  it('Punkt im Polygon', () => {
    expect(imPolygon(quadrat, 5, 5)).toBe(true);
    expect(imPolygon(quadrat, 15, 5)).toBe(false);
    const dreieck = [[0, 0], [10, 0], [0, 10]] as const;
    expect(imPolygon(dreieck, 2, 2)).toBe(true);
    expect(imPolygon(dreieck, 8, 8)).toBe(false);
  });

  it('Alphamaske: transparente Ränder klicken nicht', () => {
    // 2 × 2 Maske: nur oben links deckend
    const maske: Alphamaske = { w: 2, h: 2, a: new Uint8Array([255, 0, 0, 0]) };
    const r = { x0: 100, y0: 100, x1: 200, y1: 200 };
    expect(trifftMaske(r, maske, 120, 120)).toBe(true);
    expect(trifftMaske(r, maske, 180, 180)).toBe(false);
    expect(trifftMaske(r, maske, 250, 120)).toBe(false);
    expect(trifftMaske(r, null, 180, 180)).toBe(true);
  });

  it('oberstes Objekt gewinnt, Flächen nur, wenn kein Objekt getroffen wird', () => {
    const objekte = [
      { ziel: 'hinten', rahmen: { x0: 0, y0: 0, x1: 100, y1: 100 }, z: 10 },
      { ziel: 'vorn', rahmen: { x0: 50, y0: 50, x1: 150, y1: 150 }, z: 20 },
    ];
    const flaechen = [{ ziel: 'boden', punkte: rechteck(0, 0, 400, 400) }];
    expect(sucheTreffer(objekte, flaechen, 75, 75)).toEqual({ art: 'objekt', ziel: 'vorn' });
    expect(sucheTreffer(objekte, flaechen, 20, 20)).toEqual({ art: 'objekt', ziel: 'hinten' });
    expect(sucheTreffer(objekte, flaechen, 300, 300)).toEqual({ art: 'flaeche', ziel: 'boden' });
    expect(sucheTreffer(objekte, flaechen, 500, 500)).toBeNull();
  });

  it('ein Finger trifft auch knapp daneben, aber nie statt eines genauen Treffers', () => {
    const objekte = [
      { ziel: 'ball', rahmen: { x0: 100, y0: 100, x1: 120, y1: 120 }, z: 10 },
      { ziel: 'truhe', rahmen: { x0: 130, y0: 100, x1: 230, y1: 200 }, z: 20 },
    ];
    const flaechen = [{ ziel: 'boden', punkte: rechteck(0, 0, 400, 400) }];
    expect(sucheTrefferFinger(objekte, flaechen, 110, 132, [], 30)).toEqual({ art: 'objekt', ziel: 'ball' });
    expect(sucheTrefferFinger(objekte, flaechen, 132, 110, [], 30)).toEqual({ art: 'objekt', ziel: 'truhe' });
    expect(sucheTrefferFinger(objekte, flaechen, 30, 300, [], 30)).toEqual({ art: 'flaeche', ziel: 'boden' });
    expect(sucheTrefferFinger(objekte, [], 30, 300, [], 30)).toBeNull();
  });

  it('gespiegelte Objekte spiegeln die Maske', () => {
    const maske: Alphamaske = { w: 2, h: 1, a: new Uint8Array([255, 0]) };
    const o = [{ ziel: 'x', rahmen: { x0: 0, y0: 0, x1: 100, y1: 10 }, maske, gespiegelt: true, z: 1 }];
    expect(sucheTreffer(o, [], 80, 5)).toEqual({ art: 'objekt', ziel: 'x' });
    expect(sucheTreffer(o, [], 20, 5)).toBeNull();
  });

  it('Prioritätsmasken verdecken Objekte dahinter und lassen Flächen oder vordere Objekte durch', () => {
    const objekte = [
      { ziel: 'dahinter', rahmen: { x0: 0, y0: 0, x1: 200, y1: 200 }, z: 150 },
      { ziel: 'davor', rahmen: { x0: 80, y0: 80, x1: 160, y1: 160 }, z: 250 },
    ];
    const flaechen = [{ ziel: 'pult', punkte: rechteck(0, 0, 120, 200) }];
    // Maske mit Unterkante y = 200 → maskenZ = 200 (verdeckt z <= 200, nicht z = 250)
    const masken = [rechteck(0, 0, 120, 200)];
    // Im Maskenbereich über 'dahinter' (z 150 <= 200): Objekt verdeckt → Fläche 'pult' gewinnt
    expect(sucheTreffer(objekte, flaechen, 50, 50, masken)).toEqual({ art: 'flaeche', ziel: 'pult' });
    // Im Maskenbereich ohne Fläche: kein Treffer
    expect(sucheTreffer(objekte, [], 50, 50, masken)).toBeNull();
    // Außerhalb der Maske über 'dahinter': Objekt wird getroffen
    expect(sucheTreffer(objekte, flaechen, 180, 50, masken)).toEqual({ art: 'objekt', ziel: 'dahinter' });
    // Objekt vor der Maske (z 250 > 200) wird auch innerhalb der Maske getroffen
    expect(sucheTreffer(objekte, flaechen, 100, 100, masken)).toEqual({ art: 'objekt', ziel: 'davor' });
  });
});

describe('Lage der Objekte', () => {
  it('Sprites stehen mit ihrem Fußpunkt auf dem Anker', () => {
    const e = bild('stall/trog-leer');
    const r = objektRahmen({ art: 'bild', id: 't', bild: 'stall/trog-leer', x: 500, y: 800, b: 150 })!;
    expect(r.x1 - r.x0).toBeCloseTo(150);
    expect(r.y1 - r.y0).toBeCloseTo((150 * e.hoehe) / e.breite);
    expect(r.x0 + (r.x1 - r.x0) * e.fuss![0]).toBeCloseTo(500);
    expect(r.y0 + (r.y1 - r.y0) * e.fuss![1]).toBeCloseTo(800);
  });

  it('Requisiten stehen mit der Mitte ihrer Unterkante auf dem Anker', () => {
    expect(objektRahmen({ art: 'requisit', id: 'r', x: 100, y: 200, b: 40, h: 60, requisit: { typ: 'ball' } })).toEqual({ x0: 80, y0: 140, x1: 120, y1: 200 });
  });

  it('Drachen-Bitmaps sitzen mit dem Bodenpunkt auf dem Anker, auch gespiegelt', () => {
    expect(drachenRahmen(500, 700, 200, 100, [60, 95])).toEqual({ x0: 440, y0: 605, x1: 640, y1: 705 });
    expect(drachenRahmen(500, 700, 200, 100, [60, 95], true)).toEqual({ x0: 360, y0: 605, x1: 560, y1: 705 });
  });

  it('Masken liegen vor allem, was weiter oben steht', () => {
    expect(maskenZ(rechteck(0, 100, 50, 708))).toBe(708);
  });
});

describe('Posen', () => {
  const basis = { id: 'D1', erschoepfung: 0, stimmung: 'zufrieden' as const, lebensphase: 'adult' as const };

  it('ist deterministisch je Drache und Woche', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 2000 }), fc.boolean(), (woche, futter) =>
      waehlePose(basis, { woche, futterImTrog: futter }) === waehlePose(basis, { woche, futterImTrog: futter })));
  });

  it('erschöpfte Drachen schlafen, missmutige liegen oder schlafen', () => {
    for (let w = 0; w < 50; w++) {
      expect(waehlePose({ ...basis, erschoepfung: ERSCHOEPFT_AB }, { woche: w, futterImTrog: true })).toBe('schlafend');
      expect(['liegend', 'schlafend']).toContain(waehlePose({ ...basis, stimmung: 'missmutig' }, { woche: w, futterImTrog: true }));
    }
  });

  it('frisst nur, wenn Futter im Trog ist; meistens steht er', () => {
    const posen = Array.from({ length: 400 }, (_, w) => waehlePose(basis, { woche: w, futterImTrog: false }));
    expect(posen).not.toContain('fressend');
    const mitFutter = Array.from({ length: 400 }, (_, w) => waehlePose(basis, { woche: w, futterImTrog: true }));
    expect(mitFutter).toContain('fressend');
    expect(mitFutter.filter((p) => p === 'stehend').length).toBeGreaterThan(200);
  });

  it('stabiler Zufall liegt in [0, 1) und hängt am Schlüssel', () => {
    fc.assert(fc.property(fc.string(), (s) => {
      const w = stabilerWert(s);
      return w >= 0 && w < 1 && w === stabilerWert(s);
    }));
    expect(stabilerWert('D1|3')).not.toBe(stabilerWert('D1|4'));
  });
});

describe('Schatten-Ebenen und Zeichenreihenfolge', () => {
  it('der Schatten liegt unter dem eigenen Objekt und über allem dahinter', async () => {
    const { objektEbene, schattenEbene, maskenEbene } = await import('../src/raeume/ebenen.ts');
    // Objekt bei y = 500, ein Objekt dahinter bei y = 499
    expect(schattenEbene(500)).toBeLessThan(objektEbene(500));
    expect(schattenEbene(500)).toBeGreaterThan(objektEbene(499));
    // Maske mit unterstem Punkt 708 liegt über Objekten bis y = 708, aber unter weiter vorn stehenden
    const maske = rechteck(0, 100, 50, 708);
    // gleichauf mit einem Objekt auf derselben Standlinie: die Maske folgt im DOM und liegt darüber
    expect(maskenEbene(maske)).toBeGreaterThanOrEqual(objektEbene(708));
    expect(maskenEbene(maske)).toBeLessThan(schattenEbene(709));
  });

  it('Bild-Objekte bekommen Kontakt- und Schlagschatten, gespiegelt mit gespiegelter Silhouette', async () => {
    const { bildSchatten, umfangMitSchatten } = await import('../src/raeume/ebenen.ts');
    // ein Sprite ohne Ebenenpaar (der Zettel hat keine Schatten-Ebene): Schatten aus dem Modell der Raumdaten
    const o = { art: 'bild' as const, id: 't', bild: 'kontor/zettel-zettel', x: 500, y: 800, b: 150, schatten: { breite: 1, hoehe: 0.2, schlag: { richtung: 'vorn' as const, stauchung: 0.25, scher: 58, weich: 3, deckung: 0.5 } } };
    const lagen = bildSchatten(o);
    expect(lagen.map((l) => l.art)).toEqual(['kontakt', 'schlag']);
    // mit Ebenenpaar ersetzt das gelieferte Schattenbild beide
    expect(bildSchatten({ ...o, bild: 'stall/trog-leer' }).map((l) => l.art)).toEqual(['bild']);
    const schlag = lagen[1]!;
    // der Schlagschatten fällt nach vorn rechts (Licht von oben links)
    expect(schlag.umfang.y1).toBeGreaterThan(800);
    expect(schlag.umfang.x1).toBeGreaterThan(schlag.rahmen.x1);
    expect(bildSchatten({ ...o, spiegeln: true })[1]!.gespiegelt).toBe(true);
    const r = objektRahmen(o)!;
    expect(umfangMitSchatten(r, lagen).y1).toBeGreaterThan(r.y1);
    expect(bildSchatten({ ...o, schatten: undefined })).toEqual([]);
  });

  it('ein Schlagschatten nach hinten liegt über dem Fußpunkt, rechts geschert, und bleibt teils unter dem Objekt', async () => {
    const { bildSchatten, schlagTransform } = await import('../src/raeume/ebenen.ts');
    const schlag = { richtung: 'hinten' as const, stauchung: 0.3, scher: 55, weich: 3, deckung: 0.3 };
    const o = { art: 'bild' as const, id: 't', bild: 'kontor/zettel-zettel', x: 500, y: 800, b: 150, schatten: { breite: 1, schlag } };
    const lage = bildSchatten(o)[1]!;
    expect(lage.umfang.y1).toBeLessThanOrEqual(800 + schlag.weich);
    expect(lage.umfang.y0).toBeLessThan(800);
    expect(lage.umfang.x1).toBeGreaterThan(lage.rahmen.x1);
    // nach hinten nicht gespiegelt, und die Scherung kippt die Spitze nach rechts (negativer Winkel bei positiver Höhe)
    expect(schlagTransform(schlag)).toBe('skewX(-55deg) scaleY(0.3)');
    expect(schlagTransform({ ...schlag, richtung: 'vorn' })).toBe('skewX(55deg) scaleY(-0.3)');
  });

  it('Standlinie je Anker überschreibt y, Versätze der Raumlogik bleiben', async () => {
    const { mitStandlinien } = await import('../src/raeume/ebenen.ts');
    const objekte = [
      { art: 'requisit' as const, id: 'hinten', anker: 'nest-1', x: 0, y: 700, z: 660, b: 10, h: 10, requisit: { typ: 'nest' as const, teil: 'hinten' as const } },
      { art: 'requisit' as const, id: 'vorn', anker: 'nest-1', x: 0, y: 700, z: 702, b: 10, h: 10, requisit: { typ: 'nest' as const, teil: 'vorn' as const } },
      { art: 'requisit' as const, id: 'frei', anker: 'anderer', x: 0, y: 300, b: 10, h: 10, requisit: { typ: 'ball' as const } },
    ];
    const neu = mitStandlinien(objekte, { 'nest-1': { z: 900 } });
    expect(neu.map((o) => o.z)).toEqual([860, 902, undefined]);
  });

  it('Überlappungen werden paarweise gefunden', async () => {
    const { ueberlappungen } = await import('../src/raeume/ebenen.ts');
    const u = ueberlappungen([
      { id: 'a', umfang: { x0: 0, y0: 0, x1: 100, y1: 100 } },
      { id: 'b', umfang: { x0: 80, y0: 50, x1: 200, y1: 150 } },
      { id: 'c', umfang: { x0: 300, y0: 0, x1: 400, y1: 100 } },
    ]);
    expect(u).toEqual([{ a: 'a', b: 'b', rechteck: { x0: 80, y0: 50, x1: 100, y1: 100 } }]);
  });
});
