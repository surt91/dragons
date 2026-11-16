/**
 * Das Abenteuerbuch auf dem Schreibtisch des Kontors ist ganz zu sehen (Rückmeldung 2026-11-17: „abenteuer Buch ist
 * abgeschnitten“). Der freigestellte Bildteil war vom Rahmen des Ausschnitts angeschnitten: Oberkante und rechtes Ende
 * fehlten (49 % der obersten Pixelzeile waren deckend). Geprüft wird das Bild (läuft an allen Rändern aus, Werte aus
 * `umrisse.json`, werkzeuge/raeume/umrisse.py) und seine Lage in jeder Stufe (ganz im Raum, auf der Tischplatte).
 */
import { describe, expect, it } from 'vitest';
import { BUEHNE } from '../src/raeume/typen.ts';
import { KONTOR_VARIANTEN } from '../src/raeume/daten/kontor.ts';
import { imPolygon, objektRahmen } from '../src/raeume/geometrie.ts';
import { BILDER } from '../src/raeume/bilder.ts';
import UMRISSE from './umrisse.json';

const { umrisse: U } = UMRISSE as unknown as { umrisse: Record<string, { sha256: string; rand: [number, number, number, number] }> };
const BUCH = 'kontor/abenteuerbuch';
/** Höchster Anteil deckender Pixel in der äußersten Zeile bzw. Spalte: Ein Buch berührt den Rand nur mit Ecken und Rücken. */
const RAND_HOECHSTENS = 0.15;
/** Unterkante der Stirn der Tischplatte unter dem Buch je Stufe (Bühnen-y, an kontor-<stufe>.webp gemessen). */
const STIRN_UNTEN: Readonly<Record<string, number>> = { 'kontor-1': 541, 'kontor-2': 539, 'kontor-3': 541 };

describe('Abenteuerbuch im Kontor', () => {
  it('der Bildteil läuft an allen vier Rändern aus (nicht vom Ausschnitt abgeschnitten)', () => {
    const u = U[BUCH]!;
    expect(u, 'python3 -I werkzeuge/raeume/umrisse.py').toBeDefined();
    for (const [i, seite] of ['oben', 'rechts', 'unten', 'links'].entries()) expect(u.rand[i], seite).toBeLessThanOrEqual(RAND_HOECHSTENS);
    expect(BILDER[BUCH]!.art).toBe('sprite');
  });

  it('liegt in jeder Stufe ganz im Raum und mit dem Fuß auf der Tischplatte', () => {
    for (const v of KONTOR_VARIANTEN) {
      const a = v.anker['abenteuerbuch']!;
      const r = objektRahmen({ art: 'bild', id: 'abenteuerbuch', bild: BUCH, x: a.x, y: a.y, ...(a.h !== undefined ? { h: a.h } : {}) })!;
      expect(r.x0, v.id).toBeGreaterThanOrEqual(0);
      expect(r.y0, v.id).toBeGreaterThanOrEqual(0);
      expect(r.x1, v.id).toBeLessThanOrEqual(v.breite);
      expect(r.y1, v.id).toBeLessThanOrEqual(BUEHNE.hoehe);
      // Fuß auf der Tischplatte: zwischen ihrer Hinterkante (y 465) und der Unterkante ihrer Stirn (an den Bildern
      // gemessen bei y 541, 539, 541; vorher stand das Buch in Stufe 2 und 3 bei 544 bzw. 547, 5 px über der Kante)
      const tisch = v.flaechen['schreibtisch']!;
      for (const x of [r.x0, r.x1]) expect(imPolygon(tisch, x, r.y1 - 1), `${v.id} x ${x}`).toBe(true);
      expect(r.y1, v.id).toBeGreaterThanOrEqual(465);
      expect(r.y1, v.id).toBeLessThanOrEqual(STIRN_UNTEN[v.id]!);
    }
  });
});
