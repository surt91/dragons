/** Sprachausgabe (ADR 0059): Sprechfassungen und die Zuordnung der Aufnahmen zu Texten. */
import { describe, expect, it } from 'vitest';
import { alleSprechtexte, aufnahmeId, sprechfassung, STIMMEN } from '../../src/index.ts';
import { fuelleText } from '../../src/spiel/grundlagen.ts';
import { spiele } from '../../werkzeuge/spieler.ts';

describe('Sprechfassung', () => {
  it('setzt „dein Drache“ ein, am Satzanfang groß, und den gebeugten Fall aus dem Platzhalter', () => {
    expect(sprechfassung('{name} brummt. Du legst {name|deinem Drachen} die Hand auf, bis {er} ruhig ist.'))
      .toBe('Dein Drache brummt. Du legst deinem Drachen die Hand auf, bis er ruhig ist.');
  });

  it('lässt den gezeigten Text unberührt', () => {
    expect(fuelleText('Du legst {name|deinem Drachen} die Hand auf.', { rufname: 'Funkel', geschlecht: 'weiblich' })).toBe('Du legst Funkel die Hand auf.');
  });

  it('kennt kein stilles Loch: ein Platzhalter ohne Sprechwort ist ein Fehler', () => {
    expect(() => sprechfassung('Bis Woche {woche}.')).toThrow();
  });
});

describe('Aufnahmeliste', () => {
  const liste = alleSprechtexte();

  it('hat zu jedem Text eine eigene Kennung, eine bekannte Stimme und keinen offenen Platzhalter', () => {
    expect(liste.length).toBeGreaterThan(700);
    expect(new Set(liste.map((e) => `${e.stimme}\n${sprechfassung(e.text)}`)).size).toBe(liste.length);
    for (const e of liste) {
      expect(e.id, e.ort).toBe(aufnahmeId(e));
      expect(STIMMEN).toContain(e.stimme);
      expect(sprechfassung(e.text), e.ort).toMatch(/^[^{}|]{8,}$/);
    }
  });

  it('kennt jede Aufnahme, die ein Brief im gespielten Spiel nennt', () => {
    const bekannt = new Set(liste.map((e) => e.id));
    const genannt = new Map<string, string>();
    for (const [seed, haltung] of [[3, 'bindung'], [4, 'zucht']] as const) {
      spiele(seed, { haltung, p: 0.6 }, {
        jahre: 2,
        schritt: (x) => { for (const b of [...x.amHalt.post, ...x.nachZug.post]) for (const id of b.aufnahmen ?? []) genannt.set(id, `${b.art}: ${b.betreff}`); },
      });
    }
    expect(genannt.size).toBeGreaterThan(20);
    expect([...genannt.values()].some((ort) => ort.startsWith('vorhaben:'))).toBe(true);
    expect([...genannt].filter(([id]) => !bekannt.has(id))).toEqual([]);
  }, 60000);

  it('beugt „dein Drache“ nach Präpositionen richtig', () => {
    for (const e of liste) expect(sprechfassung(e.text), e.ort).not.toMatch(/\b(von|mit|bei|zu|vor|neben|für|ohne|gegen) (dein|unser) Drache\b/);
  });
});
