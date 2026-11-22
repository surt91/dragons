import { describe, expect, it } from 'vitest';
import { Spielfehler, beendeWoche, neuesSpiel, setzeAssistenzmodus } from '@drachen/kern';
import {
  SPEICHER_GRENZE, SPEICHER_SCHLUESSEL, SPEICHER_WARNSCHWELLE, type Speicher, dateiname, fehlerText, ladeSpielstand,
  speicherAuslastung, speichereSpielstand, spielstandAusDatei,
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

describe('Speicher-Füllstandswarnung (speicherAuslastung)', () => {
  /** Storage-Attrappe mit `length` und `key(i)` wie im Browser. */
  function vollerSpeicher(): Speicher & { daten: Map<string, string> } {
    const daten = new Map<string, string>();
    return {
      daten,
      get length() { return daten.size; },
      key: (i) => [...daten.keys()][i] ?? null,
      getItem: (k) => daten.get(k) ?? null,
      setItem: (k, v) => void daten.set(k, v),
      removeItem: (k) => void daten.delete(k),
    };
  }

  it('leerer oder fehlender Speicher liefert 0 Bytes und keine Warnung', () => {
    expect(speicherAuslastung(null)).toEqual({ bytes: 0, grenze: SPEICHER_GRENZE, anteil: 0, warnung: false });
    expect(speicherAuslastung(speicher())).toEqual({ bytes: 0, grenze: SPEICHER_GRENZE, anteil: 0, warnung: false });
  });

  it('misst normalen Spielstand ohne Warnung (weit unter 70 % von 5 MB)', () => {
    const sp = speicher();
    speichereSpielstand(sp, neuesSpiel(11));
    const a = speicherAuslastung(sp);
    expect(a.grenze).toBe(5 * 1024 * 1024);
    expect(a.bytes).toBeGreaterThan(1000);
    expect(a.anteil).toBeCloseTo(a.bytes / a.grenze, 8);
    expect(a.warnung).toBe(false);
  });

  it('warnt genau ab 70 % der 5-MB-Grenze', () => {
    const knappUnter = Math.floor(SPEICHER_GRENZE * SPEICHER_WARNSCHWELLE) - 1;
    const genauAb = Math.ceil(SPEICHER_GRENZE * SPEICHER_WARNSCHWELLE);

    const sp1 = speicher();
    sp1.setItem(SPEICHER_SCHLUESSEL, 'a'.repeat(knappUnter));
    const a1 = speicherAuslastung(sp1);
    expect(a1.bytes).toBe(knappUnter);
    expect(a1.warnung).toBe(false);

    const sp2 = speicher();
    sp2.setItem(SPEICHER_SCHLUESSEL, 'a'.repeat(genauAb));
    const a2 = speicherAuslastung(sp2);
    expect(a2.bytes).toBe(genauAb);
    expect(a2.anteil).toBeGreaterThanOrEqual(0.7);
    expect(a2.warnung).toBe(true);
  });

  it('summiert bei vollständigem Storage alle Schlüssel und zählt UTF-8-Bytes', () => {
    const sp = vollerSpeicher();
    sp.setItem(SPEICHER_SCHLUESSEL, 'äöüß'); // 8 UTF-8-Bytes
    sp.setItem('anderer.schluessel', '1234567890'); // 10 UTF-8-Bytes
    const a = speicherAuslastung(sp, 20);
    expect(a.bytes).toBe(18);
    expect(a.anteil).toBeCloseTo(0.9, 6);
    expect(a.warnung).toBe(true);
  });
});
