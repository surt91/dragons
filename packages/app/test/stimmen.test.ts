/**
 * Sprachaufnahmen (ADR 0059): Jeder Text mit Stimme hat genau seine Aufnahme. Ist hier etwas rot, hat sich ein Text
 * geändert: neu aufnehmen (Skill `sprachaufnahmen`), nicht die Prüfung lockern.
 */
import { describe, expect, it } from 'vitest';
import { PERSONAL_KANDIDATEN, STALLBURSCHE, STIMMEN, alleSprechtexte, aufnahmeId } from '@drachen/kern';
import { PERSONAL_SPRUECHE, STADT_SPRUECHE, alleSprueche } from '../src/lib/sprueche.ts';

const OPUS = import.meta.glob('../src/stimmen/*.opus', { query: '?url' });
const HERKUNFT = import.meta.glob<object>('../src/stimmen/herkunft.json', { eager: true, import: 'default' });
const WERKZEUG = import.meta.glob<object>('../../../werkzeuge/stimmen/stimmen.json', { eager: true, import: 'default' });
const schluessel = (glob: Record<string, object>): string[] => Object.values(glob).flatMap((o) => Object.keys(o)).sort();
const texte = [...alleSprechtexte(), ...alleSprueche().map((s) => ({ ...s, id: aufnahmeId(s) }))];

describe('Sprachaufnahmen', () => {
  const dateien = Object.keys(OPUS).map((d) => d.slice(d.lastIndexOf('/') + 1, -'.opus'.length));

  it('hat jeden Text aufgenommen', () => {
    const da = new Set(dateien);
    expect(texte.filter((t) => !da.has(t.id)).map((t) => `${t.ort}: ${t.text}`)).toEqual([]);
  });

  it('hebt keine Aufnahme auf, die niemand mehr spricht', () => {
    const gebraucht = new Set(texte.map((t) => t.id));
    expect(dateien.filter((d) => !gebraucht.has(d))).toEqual([]);
  });

  it('nennt zu jeder Aufnahme die Herkunft', () => {
    expect(schluessel(HERKUNFT)).toEqual([...dateien].sort());
  });

  it('kennt dieselben Stimmen wie das Aufnahmewerkzeug', () => {
    expect([...STIMMEN].sort()).toEqual(schluessel(WERKZEUG));
  });
});

describe('Sprüche', () => {
  it('gibt jeder Figur mehrere verschiedene Sätze', () => {
    for (const f of [...Object.values(STADT_SPRUECHE), ...Object.values(PERSONAL_SPRUECHE)]) {
      expect(new Set(f.saetze).size).toBeGreaterThanOrEqual(3);
    }
  });

  it('kennt alle Angestellten', () => {
    for (const p of [STALLBURSCHE, ...PERSONAL_KANDIDATEN]) expect(PERSONAL_SPRUECHE[p.id], p.name).toBeDefined();
  });
});
