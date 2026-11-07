/**
 * Speichern und Laden: Der Spielstand ist reines JSON. Beim Laden wird die Version geprüft und
 * über Migrationen schrittweise auf die aktuelle Version gebracht.
 *
 * Version 2 (ADR 0007) hat das Spiel grundlegend umgebaut; Spielstände der Version 1 werden nicht
 * migriert, sondern mit dem Code `veralteterSpielstand` abgelehnt (die App bietet dann ein neues Spiel an).
 * Version 3 ergänzt die Futter-Prägung (`Praegung.futter`); Version-2-Stände werden migriert.
 */
import { pruefeGenom } from '../genetik/genom.ts';
import { SPIELSTAND_VERSION, type Spielstand, Spielfehler } from './typen.ts';

const FORMAT = 'drachengestuet-spielstand';

/** Migration von Version `von` auf `von + 1`. Arbeitet auf rohem JSON. */
export type Migration = (roh: Record<string, unknown>) => Record<string, unknown>;

type Roh = Record<string, unknown>;

/** Drache der Version 2 → 3: leere Futter-Prägung (ältere Jungtiere behalten ihr geerbtes Lieblingsfutter). */
function drachenMitFutterpraegung(d: Roh): Roh {
  const praegung = (d.praegung ?? {}) as Roh;
  return { ...d, praegung: { ...praegung, futter: praegung.futter ?? {} } };
}

/**
 * Version 2 → 3: `Praegung.futter` für alle Drachen und Händlertiere. Die übrigen Neuerungen (angeschriebenes
 * Nenngeld `Start.gestundet`, `StartErgebnis.einbehalten`) sind optional und brauchen keine Daten.
 */
function vonVersion2(roh: Roh): Roh {
  const drachen = Object.fromEntries(Object.entries((roh.drachen ?? {}) as Record<string, Roh>).map(([id, d]) => [id, drachenMitFutterpraegung(d)]));
  const markt = (roh.markt ?? {}) as Roh;
  const angebot = ((markt.angebot ?? []) as Roh[]).map((a) => ({ ...a, drache: drachenMitFutterpraegung(a.drache as Roh) }));
  return { ...roh, version: 3, drachen, markt: { ...markt, angebot } };
}

/** Migrationen je Ausgangsversion (`von` → `von + 1`). */
export const MIGRATIONEN: Readonly<Record<number, Migration>> = {
  2: vonVersion2,
};

/** Älteste Version, die sich noch laden lässt. */
export const AELTESTE_LADBARE_VERSION = 2;

export function serialisiere(stand: Spielstand): string {
  return JSON.stringify({ format: FORMAT, version: stand.version, stand });
}

/** Bringt einen rohen Spielstand auf die Zielversion. */
export function migriere(
  roh: Record<string, unknown>,
  migrationen: Readonly<Record<number, Migration>> = MIGRATIONEN,
  ziel: number = SPIELSTAND_VERSION,
): Record<string, unknown> {
  let aktuell = roh;
  let version = Number(aktuell.version);
  if (!Number.isInteger(version) || version < 1) throw new Spielfehler('ungueltigerSpielstand', 'Spielstand ohne gültige Version.');
  if (version > ziel) throw new Spielfehler('zuNeu', `Spielstand-Version ${version} ist neuer als dieses Spiel (${ziel}).`);
  while (version < ziel) {
    const m = migrationen[version];
    if (!m) throw new Spielfehler('keineMigration', `Keine Migration von Version ${version}.`);
    aktuell = m(aktuell);
    const neu = Number(aktuell.version);
    if (neu !== version + 1) throw new Spielfehler('fehlerhafteMigration', `Migration ${version} liefert Version ${neu}.`);
    version = neu;
  }
  return aktuell;
}

export function deserialisiere(text: string, migrationen: Readonly<Record<number, Migration>> = MIGRATIONEN): Spielstand {
  let daten: unknown;
  try {
    daten = JSON.parse(text);
  } catch {
    throw new Spielfehler('ungueltigerSpielstand', 'Der Spielstand ist kein gültiges JSON.');
  }
  const huelle = daten as { format?: unknown; stand?: unknown } | null;
  if (!huelle || huelle.format !== FORMAT || typeof huelle.stand !== 'object' || huelle.stand === null) {
    throw new Spielfehler('ungueltigerSpielstand', 'Das ist kein Spielstand des Drachengestüts.');
  }
  const version = Number((huelle.stand as Record<string, unknown>).version);
  if (Number.isInteger(version) && version >= 1 && version < AELTESTE_LADBARE_VERSION) {
    throw new Spielfehler(
      'veralteterSpielstand',
      `Dieser Spielstand stammt aus einer früheren Spielversion (${version}) und lässt sich nicht mehr laden. Bitte beginne ein neues Spiel.`,
    );
  }
  const stand = migriere(huelle.stand as Record<string, unknown>, migrationen) as unknown as Spielstand;
  for (const d of Object.values(stand.drachen ?? {})) {
    const fehler = pruefeGenom(d.genom);
    if (fehler.length > 0) throw new Spielfehler('ungueltigerSpielstand', `Genom von ${d.id} fehlerhaft: ${fehler[0]}`);
  }
  return stand;
}
