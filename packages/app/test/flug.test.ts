import { describe, expect, it } from 'vitest';
import { FLUG, FLUG_START, GLEIT_PHASE, flugBild, flugSchritt, schlagTakt } from '../src/minispiele/rennen/flug.ts';

const FW = { steig: 300 };
const ruhig = { vy: 0, sprintet: false, erschoepft: false, thermik: false, windschatten: false };

describe('Flügelschlag im Rennen', () => {
  it('Takt folgt dem Spielgeschehen', () => {
    const reise = schlagTakt(ruhig, FW);
    expect(reise).toEqual({ frequenz: FLUG.reise, gleiten: false });
    expect(schlagTakt({ ...ruhig, sprintet: true }, FW).frequenz).toBeGreaterThan(reise.frequenz);
    // steigen (y nach oben = negativ) schlägt schneller, je steiler
    const steil = schlagTakt({ ...ruhig, vy: -300 }, FW).frequenz, flach = schlagTakt({ ...ruhig, vy: -100 }, FW).frequenz;
    expect(steil).toBeGreaterThan(flach);
    expect(flach).toBeGreaterThan(reise.frequenz);
    // Thermik und Sinken: gleiten; im Sprint und erschöpft nicht
    expect(schlagTakt({ ...ruhig, thermik: true }, FW).gleiten).toBe(true);
    expect(schlagTakt({ ...ruhig, vy: 200 }, FW).gleiten).toBe(true);
    expect(schlagTakt({ ...ruhig, vy: 200, sprintet: true }, FW).gleiten).toBe(false);
    expect(schlagTakt({ ...ruhig, thermik: true, erschoepft: true }, FW)).toEqual({ frequenz: FLUG.erschoepft, gleiten: false });
    expect(schlagTakt({ ...ruhig, windschatten: true }, FW).frequenz).toBeLessThan(reise.frequenz);
  });

  it('Phase läuft mit der Frequenz, Gleiten hält in der Gleitstellung und geht von dort weiter', () => {
    const schlag = { frequenz: 2, gleiten: false };
    expect(flugSchritt(FLUG_START, schlag, 0.1, true).phase).toBeCloseTo(0.2);
    expect(flugSchritt({ phase: 0.95, gleiten: false }, schlag, 0.05, true).phase).toBeCloseTo(0.05);
    // Gleitwunsch: weiterschlagen, bis die Gleitstellung erreicht ist, dann halten
    let f = { phase: 0.5, gleiten: false };
    const gleiten = { frequenz: 2, gleiten: true };
    for (let i = 0; i < 60; i++) f = flugSchritt(f, gleiten, 1 / 60, true);
    expect(f).toEqual({ phase: GLEIT_PHASE, gleiten: true });
    expect(flugSchritt(f, gleiten, 1, true)).toEqual(f);
    // Ende des Gleitens: weiter ab der Gleitstellung
    expect(flugSchritt(f, schlag, 1 / 60, true)).toEqual({ phase: GLEIT_PHASE, gleiten: false });
    // ohne Gleitbild (Körperwelle) läuft die Welle langsam weiter
    const welle = flugSchritt({ phase: 0, gleiten: false }, gleiten, 0.2, false);
    expect(welle.gleiten).toBe(false);
    expect(welle.phase).toBeCloseTo(FLUG.welleGleiten * 0.2);
    // Zeitsprünge (Tab im Hintergrund) werden gekappt
    expect(flugSchritt(FLUG_START, schlag, 5, true).phase).toBeCloseTo(0.5);
    // unsinnige Zeitschritte bleiben harmlos
    expect(flugSchritt(FLUG_START, schlag, Number.NaN, true)).toEqual(FLUG_START);
  });

  it('wählt das passende Einzelbild', () => {
    expect(flugBild({ phase: 0, gleiten: false }, 8, 8)).toBe(0);
    expect(flugBild({ phase: 0.26, gleiten: false }, 8, 8)).toBe(2);
    expect(flugBild({ phase: 0.97, gleiten: false }, 8, 8)).toBe(0);
    expect(flugBild({ phase: 0.3, gleiten: true }, 8, 8)).toBe(8);
    expect(flugBild({ phase: 0.3, gleiten: true }, 8, null)).toBe(2);
  });
});
