import { describe, expect, it } from 'vitest';
import { neuesSpiel } from '@drachen/kern';
import { SICHERUNGEN_JE_ANLASS, alsSicherung, ladeSicherungen, sichere, ueberzaehlige } from '../src/lib/sicherungen.ts';
import { spielstandAusDatei } from '../src/lib/speicher.ts';
import { TAB_SCHLUESSEL, Tabwache } from '../src/lib/tabwache.ts';

describe('Automatische Sicherungen', () => {
  const stand = neuesSpiel(5);

  it('eine Sicherung lässt sich wie eine Datei lesen', () => {
    const s = alsSicherung(stand, 'jahr', 1000);
    expect(s).toMatchObject({ anlass: 'jahr', erstelltAm: 1000, gestuet: stand.gestuet.name, woche: 0 });
    expect(spielstandAusDatei(s.text)).toEqual(stand);
  });

  it('je Anlass bleiben die neuesten; der eine verdrängt den anderen nicht', () => {
    const jahre = Array.from({ length: SICHERUNGEN_JE_ANLASS.jahr + 2 }, (_, i) => alsSicherung(stand, 'jahr', 100 + i));
    const ersetzt = [alsSicherung(stand, 'ersetzt', 1)];
    expect(ueberzaehlige([...jahre, ...ersetzt]).sort()).toEqual(['100-jahr', '101-jahr']);
  });

  it('ohne Datenbank im Browser läuft das Spiel ohne Sicherungen weiter', async () => {
    expect(await ladeSicherungen()).toEqual([]);
    expect(await sichere(alsSicherung(stand, 'jahr', 1))).toBe(false);
  });
});

describe('Tabwache', () => {
  it('der zuletzt geöffnete Tab schreibt, der ältere nicht mehr', () => {
    const daten = new Map<string, string>();
    const speicher = { getItem: (k: string) => daten.get(k) ?? null, setItem: (k: string, v: string) => void daten.set(k, v), removeItem: (k: string) => void daten.delete(k) };
    const a = new Tabwache(speicher, 'a');
    const b = new Tabwache(speicher, 'b');
    a.uebernimm();
    expect(a.gehoertUns()).toBe(true);
    b.uebernimm();
    expect([a.gehoertUns(), b.gehoertUns()]).toEqual([false, true]);
    // Browserdaten gelöscht: Niemand ist verdrängt
    daten.delete(TAB_SCHLUESSEL);
    expect(a.gehoertUns()).toBe(true);
  });
});
