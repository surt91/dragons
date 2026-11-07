import { describe, expect, it } from 'vitest';
import { Spielfehler, beendeWoche, neuesSpiel, setzeAssistenzmodus } from '@drachen/kern';
import {
  SPEICHER_SCHLUESSEL, type Speicher, dateiname, fehlerText, ladeSpielstand, speichereSpielstand, spielstandAusDatei,
} from '../src/lib/speicher.ts';

/** Speicher im Arbeitsspeicher; optional mit Kapazitätsgrenze wie ein voller localStorage. */
function speicher(grenze = Infinity): Speicher & { daten: Map<string, string> } {
  const daten = new Map<string, string>();
  return {
    daten,
    getItem: (k) => daten.get(k) ?? null,
    setItem: (k, v) => {
      if (v.length > grenze) throw Object.assign(new Error('Speicher voll'), { name: 'QuotaExceededError' });
      daten.set(k, v);
    },
    removeItem: (k) => void daten.delete(k),
  };
}

describe('Spielstand im Browser', () => {
  it('leerer Speicher → leer; gespeichert → derselbe Stand (inkl. Assistenzmodus)', () => {
    const sp = speicher();
    expect(ladeSpielstand(sp).art).toBe('leer');
    const stand = beendeWoche(setzeAssistenzmodus(neuesSpiel(17), true)).stand;
    expect(speichereSpielstand(sp, stand)).toBeNull();
    const geladen = ladeSpielstand(sp);
    expect(geladen.art).toBe('geladen');
    if (geladen.art === 'geladen') {
      expect(geladen.stand).toEqual(stand);
      expect(geladen.stand.einstellungen.assistenzmodus).toBe(true);
    }
  });

  it('beschädigter Stand wird gemeldet, nicht verschluckt', () => {
    const sp = speicher();
    sp.setItem(SPEICHER_SCHLUESSEL, '{"format":"etwas anderes"}');
    const r = ladeSpielstand(sp);
    expect(r.art).toBe('fehler');
    if (r.art === 'fehler') {
      expect(r.fehler).toMatch(/kein Spielstand/);
      expect(r.roh).toContain('etwas anderes');
    }
  });

  it('voller Speicher liefert eine verständliche Meldung', () => {
    expect(speichereSpielstand(speicher(100), neuesSpiel(1))).toMatch(/voll/);
  });

  it('Datei-Import prüft das Format', () => {
    const stand = neuesSpiel(3);
    const sp = speicher();
    speichereSpielstand(sp, stand);
    expect(spielstandAusDatei(sp.daten.get(SPEICHER_SCHLUESSEL)!)).toEqual(stand);
    expect(() => spielstandAusDatei('kein json')).toThrow(Spielfehler);
  });

  it('Dateiname enthält Gestüt, Jahr und Woche', () => {
    const stand = { ...neuesSpiel(2, { gestuetName: 'Grüne Höhe' }), woche: 27 };
    expect(dateiname(stand)).toBe('drachengestuet-gruene-hoehe-j2-w04.json');
  });

  it('Fehlertexte: Spielfehler bringen ihre Meldung mit', () => {
    expect(fehlerText(new Spielfehler('zuWenigGeld', 'Für X fehlen 3 Gold.'))).toBe('Für X fehlen 3 Gold.');
    expect(fehlerText(new Error('kaputt'))).toBe('Unerwarteter Fehler: kaputt');
    expect(fehlerText('?')).toBe('Unerwarteter Fehler.');
  });
});
