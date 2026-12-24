import { describe, expect, it } from 'vitest';
import { Spielfehler, beendeWoche, neuesSpiel, serialisiere, setzeAssistenzmodus } from '@drachen/kern';
import {
  SPEICHER_GRENZE, SPEICHER_WARNSCHWELLE, type Speicher, dateiname, fehlerText, ladeSpielstand,
  speicherAuslastung, speichereSpielstand, spielstandAusDatei,
} from '../src/lib/speicher.ts';
import {
  PAKET_FORMAT, PAKET_VERSION, blobZuDataUrl, dataUrlZuBlob, erzeugeSpielstandPaket, leseSpielstandPaket, paketVorschau,
} from '../src/lib/spielstand-paket.ts';
import type { BildDekoDatensatz } from '../src/lib/atelier-speicher.ts';
import { ERSTER_PLATZ, platzSchluessel } from '../src/lib/platz-schluessel.ts';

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
    expect(ladeSpielstand(sp, ERSTER_PLATZ).art).toBe('leer');
    const stand = beendeWoche(setzeAssistenzmodus(neuesSpiel(17), true)).stand;
    expect(speichereSpielstand(sp, ERSTER_PLATZ, stand)).toBeNull();
    const geladen = ladeSpielstand(sp, ERSTER_PLATZ);
    expect(geladen.art).toBe('geladen');
    if (geladen.art === 'geladen') {
      expect(geladen.stand).toEqual(stand);
      expect(geladen.stand.einstellungen.assistenzmodus).toBe(true);
    }
  });

  it('beschädigter Stand wird gemeldet, nicht verschluckt', () => {
    const sp = speicher();
    sp.setItem(platzSchluessel('spielstand', ERSTER_PLATZ), '{"format":"etwas anderes"}');
    const r = ladeSpielstand(sp, ERSTER_PLATZ);
    expect(r.art).toBe('fehler');
    if (r.art === 'fehler') {
      expect(r.fehler).toMatch(/kein Spielstand/);
      expect(r.roh).toContain('etwas anderes');
    }
  });

  it('voller Speicher liefert eine verständliche Meldung', () => {
    expect(speichereSpielstand(speicher(100), ERSTER_PLATZ, neuesSpiel(1))).toMatch(/voll/);
  });

  it('Datei-Import prüft das Format', () => {
    const stand = neuesSpiel(3);
    const sp = speicher();
    speichereSpielstand(sp, ERSTER_PLATZ, stand);
    expect(spielstandAusDatei(sp.daten.get(platzSchluessel('spielstand', ERSTER_PLATZ))!)).toEqual(stand);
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
    speichereSpielstand(sp, ERSTER_PLATZ, neuesSpiel(11));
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
    sp1.setItem(platzSchluessel('spielstand', ERSTER_PLATZ), 'a'.repeat(knappUnter));
    const a1 = speicherAuslastung(sp1);
    expect(a1.bytes).toBe(knappUnter);
    expect(a1.warnung).toBe(false);

    const sp2 = speicher();
    sp2.setItem(platzSchluessel('spielstand', ERSTER_PLATZ), 'a'.repeat(genauAb));
    const a2 = speicherAuslastung(sp2);
    expect(a2.bytes).toBe(genauAb);
    expect(a2.anteil).toBeGreaterThanOrEqual(0.7);
    expect(a2.warnung).toBe(true);
  });

  it('summiert bei vollständigem Storage alle Schlüssel und zählt UTF-8-Bytes', () => {
    const sp = vollerSpeicher();
    sp.setItem(platzSchluessel('spielstand', ERSTER_PLATZ), 'äöüß'); // 8 UTF-8-Bytes
    sp.setItem('anderer.schluessel', '1234567890'); // 10 UTF-8-Bytes
    const a = speicherAuslastung(sp, 20);
    expect(a.bytes).toBe(18);
    expect(a.anteil).toBeCloseTo(0.9, 6);
    expect(a.warnung).toBe(true);
  });
});

describe('Spielstand-Vollpaket (Export, Import, Rückwärtskompatibilität, Vorschau)', () => {
  it('exportiert Spielstand samt Wappen, Atelier-Porträts und Raum-Dekos und liest alles verlustfrei wieder ein', async () => {
    const stand = neuesSpiel(42, {
      gestuetName: 'Falkenhorst',
      zuechter: 'Elena',
      wappen: { feld: 'nachtblau', figur: 'gold', symbol: 'stern' },
    });
    const bildBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x10, 0x20, 0x30, 0x40, 0xff, 0x00, 0xab]);
    const blob = new Blob([bildBytes], { type: 'image/webp' });
    const portraetUrl = await blobZuDataUrl(new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/png' }));
    const dekos: BildDekoDatensatz[] = [
      {
        bildId: 'kontor/kontor-2',
        aktivId: 'd1',
        fassungen: [
          {
            id: 'd1',
            bildId: 'kontor/kontor-2',
            raum: 'kontor',
            beschreibung: 'Kupfer und buntes Glas',
            seed: 77,
            erstelltAm: 1733000000000,
            blob,
          },
          {
            id: 'd2',
            bildId: 'kontor/kontor-2',
            raum: 'kontor',
            beschreibung: 'Dunkles Holz',
            seed: 88,
            erstelltAm: 1733000010000,
            blob: new Blob([new Uint8Array([9, 8, 7])], { type: 'image/webp' }),
          },
        ],
      },
    ];

    const exportZeit = new Date('2026-12-02T11:30:00.000Z');
    const json = await erzeugeSpielstandPaket(stand, { portraets: { D1: portraetUrl }, dekos }, exportZeit);
    const roh = JSON.parse(json) as { format: string; paketVersion: number };
    expect(roh.format).toBe(PAKET_FORMAT);
    expect(roh.paketVersion).toBe(PAKET_VERSION);

    const gelesen = leseSpielstandPaket(json);
    expect(gelesen.format).toBe('paket');
    expect(gelesen.stand).toEqual(stand);
    expect(gelesen.exportiertAm).toBe('2026-12-02T11:30:00.000Z');
    if (gelesen.format !== 'paket') throw new Error('Paket erwartet');
    expect(gelesen.atelier.portraets).toEqual({ D1: portraetUrl });
    expect(gelesen.atelier.dekos).toHaveLength(1);
    expect(gelesen.atelier.dekos[0]!.aktivId).toBe('d1');
    expect(gelesen.atelier.dekos[0]!.fassungen).toHaveLength(2);
    const wiederBytes = new Uint8Array(await gelesen.atelier.dekos[0]!.fassungen[0]!.blob.arrayBuffer());
    expect(Array.from(wiederBytes)).toEqual(Array.from(bildBytes));
    expect(gelesen.atelier.dekos[0]!.fassungen[0]!.blob.type).toBe('image/webp');

    // Auch spielstandAusDatei liest das Vollpaket transparent ein.
    expect(spielstandAusDatei(json)).toEqual(stand);

    // Vorschau fasst Gestüt, Wappen, Bestand und Atelier-Umfang zusammen.
    const vorschau = paketVorschau(gelesen);
    expect(vorschau).toMatchObject({
      format: 'paket',
      gestuetName: 'Falkenhorst',
      zuechter: 'Elena',
      wappen: { feld: 'nachtblau', figur: 'gold', symbol: 'stern' },
      portraets: 1,
      dekoRaeume: 1,
      dekoFassungen: 2,
      exportiertAm: '2026-12-02T11:30:00.000Z',
    });
  });

  it('bleibt rückwärtskompatibel zu älteren reinen Spielstand-JSONs ohne Atelier-Paket', () => {
    const stand = neuesSpiel(19, { gestuetName: 'Altgestüt' });
    const altJson = serialisiere(stand);
    const gelesen = leseSpielstandPaket(altJson);
    expect(gelesen.format).toBe('spielstand');
    expect(gelesen.atelier).toBeNull();
    expect(gelesen.exportiertAm).toBeNull();
    expect(gelesen.stand).toEqual(stand);

    const vorschau = paketVorschau(gelesen);
    expect(vorschau.format).toBe('spielstand');
    expect(vorschau.gestuetName).toBe('Altgestüt');
    expect(vorschau.portraets).toBe(0);
    expect(vorschau.dekoRaeume).toBe(0);
  });

  it('weist ungültige Dateien, neuere Paket-Versionen und ungültige Data-URLs sauber ab bzw. filtert sie', () => {
    expect(() => leseSpielstandPaket('kein json')).toThrow(Spielfehler);
    expect(() => leseSpielstandPaket('[]')).toThrow(Spielfehler);
    expect(() => leseSpielstandPaket(JSON.stringify({
      format: PAKET_FORMAT, paketVersion: PAKET_VERSION + 1, spielstand: {},
    }))).toThrow(/neuer/);
    expect(() => leseSpielstandPaket(JSON.stringify({
      format: PAKET_FORMAT, paketVersion: PAKET_VERSION,
    }))).toThrow(Spielfehler);

    expect(dataUrlZuBlob('data:text/html;base64,PGgxPg==')).toBeNull();
    expect(dataUrlZuBlob('kein-bild')).toBeNull();

    // Ungültige Atelier-Einträge (fremder Raum, falsches Protokoll) werden still verworfen statt zu crashen.
    const stand = neuesSpiel(5);
    const halbKaputt = JSON.stringify({
      format: PAKET_FORMAT,
      paketVersion: PAKET_VERSION,
      exportiertAm: '2026-12-02T10:00:00.000Z',
      spielstand: JSON.parse(serialisiere(stand)),
      atelier: {
        portraets: { D1: 'https://boese.example/x.png', D2: 'data:image/png;base64,AQID' },
        dekos: [
          {
            bildId: 'kontor/kontor-2',
            aktivId: 'unbekannt',
            fassungen: [
              { id: 'gut', bildId: 'kontor/kontor-2', raum: 'kontor', beschreibung: 'ok', seed: 1, erstelltAm: 1, dataUrl: 'data:image/webp;base64,AQID' },
              { id: 'falsch', bildId: 'kontor/kontor-2', raum: 'mond', beschreibung: 'nein', seed: 2, erstelltAm: 2, dataUrl: 'data:image/webp;base64,AQID' },
            ],
          },
        ],
      },
    });
    const gelesen = leseSpielstandPaket(halbKaputt);
    expect(gelesen.format).toBe('paket');
    if (gelesen.format !== 'paket') throw new Error('Paket erwartet');
    expect(gelesen.atelier.portraets).toEqual({ D2: 'data:image/png;base64,AQID' });
    expect(gelesen.atelier.dekos).toHaveLength(1);
    expect(gelesen.atelier.dekos[0]!.aktivId).toBeNull();
    expect(gelesen.atelier.dekos[0]!.fassungen.map((f) => f.id)).toEqual(['gut']);
  });
});
