/**
 * Tests für das optionale Lehrjahr-Tutorial (Roadmap Phase 6, design/oberflaeche/texte-und-hilfen.md#tutorial-geplant-für-10).
 */
import { describe, expect, it } from 'vitest';
import { naechsteWoche, neuesSpiel, waehleVorhaben } from '@drachen/kern';
import { istInfoSchluessel } from '../src/lib/katalog.ts';
import {
  TUTORIAL_SCHRITTE,
  TUTORIAL_SCHRITT_IDS,
  istTutorialZiel,
  naechsterTutorialSchritt,
  schrittErfuellt,
} from '../src/lib/tutorial.ts';

describe('Lehrjahr-Tutorial', () => {
  it('umfasst genau alle zwölf Schritte mit gültigen Katalog-Schlüsseln und kurzen Aufgaben', () => {
    expect(TUTORIAL_SCHRITTE.map((s) => s.id)).toEqual([...TUTORIAL_SCHRITT_IDS]);
    expect(TUTORIAL_SCHRITTE).toHaveLength(12);
    for (const s of TUTORIAL_SCHRITTE) {
      expect(istInfoSchluessel(s.info), `Katalog-Schlüssel ${s.info}`).toBe(true);
      expect(s.titel.length).toBeLessThanOrEqual(30);
      const woerter = s.aufgabe.split(/\s+/).filter(Boolean).length;
      expect(woerter, `Aufgabe zu lang: ${s.aufgabe}`).toBeLessThanOrEqual(16);
      expect(s.aufgabe).toMatch(/\.$/);
    }
  });

  it('erkennt die Erfüllung einzelner Schritte rein aus Stand, Raum und Fenster', () => {
    const start = neuesSpiel(42);
    expect(schrittErfuellt('stall', start, 'hof', null)).toBe(false);
    expect(schrittErfuellt('stall', start, 'box', null)).toBe(true);

    expect(schrittErfuellt('plan', start, 'stall', null)).toBe(false);
    expect(schrittErfuellt('plan', start, 'stall', 'jahreszeit')).toBe(true);
    expect(schrittErfuellt('plan', waehleVorhaben(start, 'wanderzeit'), 'hof', null)).toBe(true);

    expect(schrittErfuellt('weiter', start, 'hof', null)).toBe(false);
    expect(schrittErfuellt('weiter', naechsteWoche(start).stand, 'hof', null)).toBe(true);

    expect(schrittErfuellt('standardtafel', start, 'kontor', null)).toBe(false);
    expect(schrittErfuellt('standardtafel', start, 'kontor', 'standardtafel')).toBe(true);
    expect(schrittErfuellt('zuchtbuch', start, 'kontor', 'zuchtbuch')).toBe(true);
    expect(schrittErfuellt('kinderstube', start, 'bruthaus', 'kinderstube')).toBe(true);
  });

  it('liefert immer den ersten noch offenen Schritt und am Ende null', () => {
    expect(naechsterTutorialSchritt([])?.id).toBe('stall');
    expect(naechsterTutorialSchritt(['stall', 'plan'])?.id).toBe('weiter');
    expect(naechsterTutorialSchritt(TUTORIAL_SCHRITT_IDS)).toBeNull();
  });

  it('hebt auf dem Hof den Zielraum und im Zielraum das Zielfenster bzw. die Box hervor', () => {
    const stallSchritt = TUTORIAL_SCHRITTE.find((s) => s.id === 'stall')!;
    expect(istTutorialZiel({ art: 'raum', raum: 'stall' }, stallSchritt, 'hof')).toBe(true);
    expect(istTutorialZiel({ art: 'raum', raum: 'kontor' }, stallSchritt, 'hof')).toBe(false);
    expect(istTutorialZiel({ art: 'raum', raum: 'box', parameter: 'D1' }, stallSchritt, 'stall')).toBe(true);

    const postSchritt = TUTORIAL_SCHRITTE.find((s) => s.id === 'post')!;
    expect(istTutorialZiel({ art: 'raum', raum: 'kontor' }, postSchritt, 'hof')).toBe(true);
    expect(istTutorialZiel({ art: 'fenster', fenster: { art: 'post' } }, postSchritt, 'kontor')).toBe(true);
    expect(istTutorialZiel({ art: 'fenster', fenster: { art: 'zuchtbuch' } }, postSchritt, 'kontor')).toBe(false);
  });
});
