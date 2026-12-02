/**
 * Vollpaket-Format für Spielstand-Export und -Import (Phase 6, vor 1.0):
 * Bündelt den Spielstand (inkl. Gestütswappen/Siegel und Urkunde aus `@drachen/kern`) zusammen mit lokalen
 * Atelier-Inhalten (gemalte Drachen-Porträts aus `localStorage` sowie umdekorierte Raumbilder und Musterbuch aus
 * IndexedDB) in einer einzigen JSON-Datei.
 *
 * Rückwärtskompatibel: `leseSpielstandPaket` akzeptiert sowohl Vollpakete (`format: 'drachengestuet-paket'`) als
 * auch reine Spielstände (`format: 'drachengestuet'`, ältere Exporte und vorbereitete Spielstände).
 */
import {
  DEKO_RAEUME, type DekoRaumId, type Schwierigkeit, type Spielstand, Spielfehler, type Wappen, deserialisiere,
  serialisiere, stallDrachen, urkundeVon,
} from '@drachen/kern';
import type { BildDekoDatensatz, MusterbuchFassung } from './atelier-speicher.ts';

export const PAKET_FORMAT = 'drachengestuet-paket';
export const PAKET_VERSION = 1;

const DEKO_RAUM_MENGE = new Set<string>(DEKO_RAEUME);

export interface AtelierPaketInhalt {
  /** Drachen-ID → Data-URL (`data:image/...`). */
  readonly portraets: Readonly<Record<string, string>>;
  /** Raum-Umdekorationen und Musterbuch-Fassungen (wie in IndexedDB). */
  readonly dekos: readonly BildDekoDatensatz[];
}

export type GelesenesPaket =
  | {
    readonly format: 'paket';
    readonly stand: Spielstand;
    readonly exportiertAm: string | null;
    readonly atelier: AtelierPaketInhalt;
  }
  | {
    readonly format: 'spielstand';
    readonly stand: Spielstand;
    readonly exportiertAm: null;
    readonly atelier: null;
  };

export interface PaketVorschau {
  readonly format: 'paket' | 'spielstand';
  readonly gestuetName: string;
  readonly zuechter: string;
  readonly wappen: Wappen;
  readonly grad: Schwierigkeit;
  readonly woche: number;
  readonly drachen: number;
  readonly eier: number;
  readonly gold: number;
  readonly ruf: number;
  readonly portraets: number;
  readonly dekoRaeume: number;
  readonly dekoFassungen: number;
  readonly exportiertAm: string | null;
}

interface GespeicherteFassung {
  readonly id: string;
  readonly bildId: string;
  readonly raum: DekoRaumId;
  readonly beschreibung: string;
  readonly seed: number;
  readonly erstelltAm: number;
  readonly dataUrl: string;
}

interface GespeicherterDekoSatz {
  readonly bildId: string;
  readonly aktivId: string | null;
  readonly fassungen: readonly GespeicherteFassung[];
}

interface GespeichertesPaket {
  readonly format: typeof PAKET_FORMAT;
  readonly paketVersion: number;
  readonly exportiertAm: string;
  readonly spielstand: unknown;
  readonly atelier: {
    readonly portraets: Readonly<Record<string, string>>;
    readonly dekos: readonly GespeicherterDekoSatz[];
  };
}

/** Wandelt Binärdaten in Stücken in Base64 um (ohne Stapelüberlauf bei großen Bildern). */
function bytesZuBase64(bytes: Uint8Array): string {
  let binaer = '';
  const schritt = 0x8000;
  for (let i = 0; i < bytes.length; i += schritt) {
    binaer += String.fromCharCode(...bytes.subarray(i, i + schritt));
  }
  return btoa(binaer);
}

/** Kodiert ein Bild-Blob als Data-URL (`data:image/...;base64,...`). */
export async function blobZuDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const typ = blob.type && blob.type.startsWith('image/') ? blob.type : 'image/webp';
  return `data:${typ};base64,${bytesZuBase64(bytes)}`;
}

/** Dekodiert eine Bild-Data-URL zurück in ein `Blob`; ungültige Strings liefern `null`. */
export function dataUrlZuBlob(dataUrl: string): Blob | null {
  const m = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
  if (!m) return null;
  try {
    const binaer = atob(m[2]!.replace(/\s+/g, ''));
    const bytes = new Uint8Array(binaer.length);
    for (let i = 0; i < binaer.length; i++) bytes[i] = binaer.charCodeAt(i);
    return new Blob([bytes], { type: m[1]! });
  } catch {
    return null;
  }
}

function sauberePortraets(roh: unknown): Record<string, string> {
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return {};
  const ergebnis: Record<string, string> = {};
  for (const [k, v] of Object.entries(roh as Record<string, unknown>)) {
    if (k && typeof v === 'string' && v.startsWith('data:image/')) ergebnis[k] = v;
  }
  return ergebnis;
}

function saubereDekos(roh: unknown): BildDekoDatensatz[] {
  if (!Array.isArray(roh)) return [];
  const ergebnis: BildDekoDatensatz[] = [];
  for (const eintrag of roh) {
    if (!eintrag || typeof eintrag !== 'object') continue;
    const o = eintrag as Record<string, unknown>;
    const bildId = typeof o['bildId'] === 'string' && o['bildId'].trim() ? o['bildId'].trim() : null;
    if (!bildId || !Array.isArray(o['fassungen'])) continue;
    const fassungen: MusterbuchFassung[] = [];
    for (const fRoh of o['fassungen']) {
      if (!fRoh || typeof fRoh !== 'object') continue;
      const f = fRoh as Record<string, unknown>;
      const id = typeof f['id'] === 'string' && f['id'].trim() ? f['id'].trim() : null;
      const raum = typeof f['raum'] === 'string' && DEKO_RAUM_MENGE.has(f['raum']) ? (f['raum'] as DekoRaumId) : null;
      const dataUrl = typeof f['dataUrl'] === 'string' ? f['dataUrl'] : null;
      const blob = dataUrl ? dataUrlZuBlob(dataUrl) : null;
      if (!id || !raum || !blob) continue;
      fassungen.push({
        id,
        bildId: typeof f['bildId'] === 'string' && f['bildId'].trim() ? f['bildId'].trim() : bildId,
        raum,
        beschreibung: typeof f['beschreibung'] === 'string' ? f['beschreibung'] : '',
        seed: typeof f['seed'] === 'number' && Number.isFinite(f['seed']) ? f['seed'] : 0,
        erstelltAm: typeof f['erstelltAm'] === 'number' && Number.isFinite(f['erstelltAm']) ? f['erstelltAm'] : 0,
        blob,
      });
    }
    if (fassungen.length === 0) continue;
    const aktivRoh = typeof o['aktivId'] === 'string' ? o['aktivId'] : null;
    const aktivId = aktivRoh !== null && fassungen.some((f) => f.id === aktivRoh) ? aktivRoh : null;
    ergebnis.push({ bildId, aktivId, fassungen });
  }
  return ergebnis;
}

/** Erzeugt ein Vollpaket als JSON-Text (Spielstand + lokale Atelier-Porträts und Raum-Dekorationen). */
export async function erzeugeSpielstandPaket(
  stand: Spielstand,
  atelier: AtelierPaketInhalt,
  jetzt: Date = new Date(),
): Promise<string> {
  const portraets = sauberePortraets(atelier.portraets);
  const dekos: GespeicherterDekoSatz[] = [];
  for (const d of atelier.dekos) {
    const fassungen: GespeicherteFassung[] = [];
    for (const f of d.fassungen) {
      fassungen.push({
        id: f.id,
        bildId: f.bildId,
        raum: f.raum,
        beschreibung: f.beschreibung,
        seed: f.seed,
        erstelltAm: f.erstelltAm,
        dataUrl: await blobZuDataUrl(f.blob),
      });
    }
    if (fassungen.length === 0) continue;
    const aktivId = d.aktivId !== null && fassungen.some((f) => f.id === d.aktivId) ? d.aktivId : null;
    dekos.push({ bildId: d.bildId, aktivId, fassungen });
  }
  const paket: GespeichertesPaket = {
    format: PAKET_FORMAT,
    paketVersion: PAKET_VERSION,
    exportiertAm: jetzt.toISOString(),
    spielstand: JSON.parse(serialisiere(stand)) as unknown,
    atelier: { portraets, dekos },
  };
  return JSON.stringify(paket);
}

/**
 * Liest eine importierte Datei: erkennt sowohl das Vollpaket (`drachengestuet-paket`) als auch reine Spielstände
 * (`drachengestuet`, ältere Exporte und vorbereitete Stände). Wirft `Spielfehler` mit deutscher Meldung.
 */
export function leseSpielstandPaket(text: string): GelesenesPaket {
  let roh: unknown;
  try {
    roh = JSON.parse(text);
  } catch {
    throw new Spielfehler('format', 'Die Datei ist kein gültiges JSON.');
  }
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) {
    throw new Spielfehler('format', 'Die Datei ist kein Spielstand dieses Spiels.');
  }
  const o = roh as Record<string, unknown>;
  if (o['format'] === PAKET_FORMAT) {
    const v = o['paketVersion'];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) {
      throw new Spielfehler('format', 'Die Paket-Version fehlt oder ist ungültig.');
    }
    if (v > PAKET_VERSION) {
      throw new Spielfehler('version', `Dieses Spielstand-Paket (Version ${v}) ist neuer als das Spiel (Version ${PAKET_VERSION}).`);
    }
    if (!o['spielstand'] || typeof o['spielstand'] !== 'object') {
      throw new Spielfehler('format', 'Im Spielstand-Paket fehlt der eigentliche Spielstand.');
    }
    const stand = deserialisiere(JSON.stringify(o['spielstand']));
    const atelierRoh = o['atelier'] && typeof o['atelier'] === 'object' ? (o['atelier'] as Record<string, unknown>) : {};
    const exportiertAm = typeof o['exportiertAm'] === 'string' && !Number.isNaN(Date.parse(o['exportiertAm'])) ? o['exportiertAm'] : null;
    return {
      format: 'paket',
      stand,
      exportiertAm,
      atelier: {
        portraets: sauberePortraets(atelierRoh['portraets']),
        dekos: saubereDekos(atelierRoh['dekos']),
      },
    };
  }
  // Rückwärtskompatibilität: ältere Exporte und vorbereitete Spielstände im Kernformat
  return {
    format: 'spielstand',
    stand: deserialisiere(text),
    exportiertAm: null,
    atelier: null,
  };
}

/** Kompakte Vorschau auf eine importierte Datei (für die Sicherheitsabfrage vor dem Überschreiben). */
export function paketVorschau(paket: GelesenesPaket): PaketVorschau {
  const { stand } = paket;
  const urkunde = urkundeVon(stand);
  const portraets = paket.atelier ? Object.keys(paket.atelier.portraets).length : 0;
  const dekoRaeume = paket.atelier ? paket.atelier.dekos.length : 0;
  const dekoFassungen = paket.atelier ? paket.atelier.dekos.reduce((s, d) => s + d.fassungen.length, 0) : 0;
  return {
    format: paket.format,
    gestuetName: stand.gestuet.name,
    zuechter: urkunde.zuechter,
    wappen: urkunde.wappen,
    grad: urkunde.grad,
    woche: stand.woche,
    drachen: stallDrachen(stand).length,
    eier: Object.keys(stand.eier).length,
    gold: stand.gestuet.geld,
    ruf: stand.gestuet.ruf,
    portraets,
    dekoRaeume,
    dekoFassungen,
    exportiertAm: paket.exportiertAm,
  };
}
