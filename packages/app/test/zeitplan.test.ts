import { describe, expect, it } from 'vitest';
import { Vorrangschlange, Zeitplaner, einSchritt } from '../src/lib/zeitplan.ts';

/** Planer mit künstlicher Uhr: Jeder Schritt dauert `schrittMs`; Pausen werden gezählt. */
function testPlaner(scheibeMs = 10) {
  let uhr = 0;
  const protokoll: string[] = [];
  let pausen = 0;
  const planer = new Zeitplaner<string>({
    kontext: () => Promise.resolve('renderer'),
    scheibeMs,
    jetzt: () => uhr,
    pause: () => {
      pausen++;
      protokoll.push('|');
      return new Promise<void>((ok) => setTimeout(ok, 0));
    },
  });
  function* figur(name: string, teile: number, schrittMs: number): Generator<void, string, void> {
    for (let i = 0; i < teile; i++) {
      uhr += schrittMs;
      protokoll.push(`${name}${i}`);
      yield;
    }
    return name;
  }
  return { planer, protokoll, figur, pausen: () => pausen, vorruecken: (ms: number) => (uhr += ms) };
}

describe('Zeitplan der Drachenbilder', () => {
  it('Vorrangschlange: vorn vor hinten, sonst in Reihenfolge; hochstufen rückt ans Ende von vorn', () => {
    const q = new Vorrangschlange<string>();
    q.einreihen('raum1', 'hinten');
    q.einreihen('raum2', 'hinten');
    q.einreihen('fenster1', 'vorn');
    expect(q.erster()).toBe('fenster1');
    expect(q.hochstufen('raum2')).toBe(true);
    expect(q.hochstufen('fenster1')).toBe(false);
    expect([q.naechster(), q.naechster(), q.naechster(), q.naechster()]).toEqual(['fenster1', 'raum2', 'raum1', undefined]);
    expect(q.laenge).toBe(0);
  });

  it('Bildchen im Fenster überholen eine halb gebaute Raumfigur an der nächsten Scheibengrenze', async () => {
    const { planer, protokoll, figur } = testPlaner(10);
    const raum = planer.einreihen('hinten', () => figur('R', 6, 4));
    // nach der ersten Scheibe der Raumfigur kommt ein Fensterbild dazu
    const fensterNachher = new Promise<string>((ok) => setTimeout(() => ok(planer.einreihen('vorn', () => figur('F', 1, 2))), 0));
    const [r, f] = await Promise.all([raum, fensterNachher.then((p) => p)]);
    expect([r, await f]).toEqual(['R', 'F']);
    const ohnePausen = protokoll.filter((x) => x !== '|');
    // das Fensterbild kommt vor dem Rest der Raumfigur, nicht erst danach
    expect(ohnePausen.indexOf('F0')).toBeLessThan(ohnePausen.indexOf('R5'));
    expect(ohnePausen.indexOf('F0')).toBeGreaterThan(0);
    // die Raumfigur wird danach zu Ende gebaut, in Reihenfolge
    expect(ohnePausen.filter((x) => x.startsWith('R'))).toEqual(['R0', 'R1', 'R2', 'R3', 'R4', 'R5']);
  });

  it('wartende Fensterbilder laufen vor allen wartenden Raumfiguren, jeweils in Reihenfolge des Einreihens', async () => {
    const { planer, protokoll, figur } = testPlaner(10);
    const alle = [
      planer.einreihen('hinten', () => figur('A', 2, 1)),
      planer.einreihen('hinten', () => figur('B', 2, 1)),
      planer.einreihen('vorn', () => figur('X', 1, 1)),
      planer.einreihen('vorn', () => figur('Y', 1, 1)),
    ];
    expect(await Promise.all(alle)).toEqual(['A', 'B', 'X', 'Y']);
    expect(protokoll.filter((x) => x !== '|')).toEqual(['X0', 'Y0', 'A0', 'A1', 'B0', 'B1']);
  });

  it('eine Scheibe belegt den Hauptthread nur bis zur Grenze, kurze Aufträge teilen sich eine Scheibe', async () => {
    const { planer, protokoll, figur } = testPlaner(10);
    await planer.einreihen('hinten', () => figur('R', 8, 4));
    // je Scheibe höchstens drei Schritte à 4 ms (12 ms > 10 ms beendet die Scheibe)
    const scheiben = protokoll.join(' ').split('|').map((s) => s.trim()).filter(Boolean);
    expect(scheiben.every((s) => s.split(' ').length <= 3)).toBe(true);
    protokoll.length = 0;
    await Promise.all([1, 2, 3].map((i) => planer.einreihen('vorn', () => einSchritt(() => `bild${i}`))));
    // drei kurze Aufträge ohne Pause dazwischen
    expect(protokoll.filter((x) => x === '|').length).toBe(1);
  });

  it('ein Fehler trifft nur seinen Auftrag', async () => {
    const { planer, figur } = testPlaner(10);
    const kaputt = planer.einreihen('vorn', () => einSchritt(() => {
      throw new Error('kaputt');
    }));
    const heil = planer.einreihen('hinten', () => figur('H', 2, 1));
    await expect(kaputt).rejects.toThrow('kaputt');
    await expect(heil).resolves.toBe('H');
    expect(planer.offen).toBe(0);
  });
});
