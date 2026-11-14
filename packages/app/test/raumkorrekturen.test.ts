import { describe, expect, it } from 'vitest';
import { HAENDLERHOF } from '../src/raeume/daten/haendlerhof.ts';
import { liegtLang } from '../src/raeume/box.ts';
import { ankerReihe } from '../src/raeume/hilfen.ts';

describe('Händlerhof: Plätze für vier große Drachen', () => {
  it('kein Platz steht dicht hinter einem anderen (mindestens 380 px waagrecht auseinander)', () => {
    const plaetze = ankerReihe(HAENDLERHOF, 'platz');
    expect(plaetze).toHaveLength(4);
    for (let i = 0; i < plaetze.length; i++) {
      for (let j = i + 1; j < plaetze.length; j++) {
        expect(Math.abs(plaetze[i]!.x - plaetze[j]!.x), `platz-${i + 1}/platz-${j + 1}`).toBeGreaterThanOrEqual(380);
      }
    }
  });

  it('ein Drache mit 900 px Länge passt auf jedem Platz ins Panorama', () => {
    for (const p of ankerReihe(HAENDLERHOF, 'platz')) {
      const halb = 450 * (p.tiefe ?? 1);
      expect(p.x - halb).toBeGreaterThanOrEqual(0);
      expect(p.x + halb).toBeLessThanOrEqual(HAENDLERHOF.breite);
    }
  });
});

describe('Box: lange Drachen liegen mit dem Kopf links (nicht über dem Sattel)', () => {
  it('Himmelsdrachen und Mischlinge mit überwiegend Himmelsdrache werden im Liegen und Schlafen gespiegelt', () => {
    expect(liegtLang({ artanteile: { himmelsdrache: 1 } }, 'schlafend')).toBe(true);
    expect(liegtLang({ artanteile: { himmelsdrache: 1 } }, 'liegend')).toBe(true);
    expect(liegtLang({ artanteile: { himmelsdrache: 0.5, glutdrache: 0.5 } }, 'schlafend')).toBe(true);
    expect(liegtLang({ artanteile: { himmelsdrache: 1 } }, 'stehend')).toBe(false);
    for (const art of ['funkendrache', 'glutdrache', 'wyvern', 'lindwurm'] as const) {
      expect(liegtLang({ artanteile: { [art]: 1 } }, 'schlafend'), art).toBe(false);
    }
  });
});
