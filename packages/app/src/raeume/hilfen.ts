/** Gemeinsame Hilfen für den Aufbau der Szenen (rein). */
import {
  type Aussehen, type Drache, type FutterId, FUTTER, type Jahreszeit, type Spielstand, STIMMUNGEN, type WissenschaftlerFach,
  artBezeichnung, aussehenVon, kalender, lebensphase, planVon, schonungsGrund,
} from '@drachen/kern';
import type { RaumId } from '../lib/fenster.ts';
import { bild, gibtBild } from './bilder.ts';
import { drachenMassstab } from './drachenmassstab.ts';
import { rechteck } from './geometrie.ts';
import type { Anker, BildObjekt, HintergrundBild, Objekt, Polygon, Requisit, RequisitObjekt, Szene, Variante } from './typen.ts';

/** Farben der Platzhalter-Figuren (Rückfall, falls ein Figurenbild fehlt). */
export const FIGUR_FARBEN = ['#5a6e3a', '#7a3a2a', '#3a4e6e', '#6e5a2a', '#5a3a6e'] as const;

/** Raumfigur einer Person: eigenes Figurenbild (`figuren/<id>`), sonst Labor-Figur des Fachs (`labor/<fach>`). */
export function personalFigur(p: { readonly id: string; readonly fach?: WissenschaftlerFach }): string | undefined {
  if (gibtBild(`figuren/${p.id}`)) return `figuren/${p.id}`;
  if (p.fach && gibtBild(`labor/${p.fach}`)) return `labor/${p.fach}`;
  return undefined;
}

export function jahreszeitVon(stand: Spielstand): Jahreszeit {
  return kalender(stand.woche).jahreszeit;
}

/** Hintergrund der Variante für die Jahreszeit (fehlende Jahreszeiten nutzen `standard`). */
export function hintergrundFuer(v: Variante, j: Jahreszeit): HintergrundBild {
  return v.hintergrund[j] ?? v.hintergrund.standard;
}

/** Anker der Variante; fehlt er, ist das ein Fehler in den Raumdaten. */
export function anker(v: Variante, id: string): Anker {
  const a = v.anker[id];
  if (!a) throw new Error(`Anker „${id}“ fehlt in der Raumvariante ${v.id}`);
  return a;
}

/** Nummerierte Anker `praefix-1`, `praefix-2`, … in Reihenfolge, solange vorhanden. */
export function ankerReihe(v: Variante, praefix: string): Anker[] {
  const liste: Anker[] = [];
  for (let i = 1; v.anker[`${praefix}-${i}`]; i++) liste.push(v.anker[`${praefix}-${i}`]!);
  return liste;
}

export function flaeche(v: Variante, id: string): Polygon {
  const f = v.flaechen[id];
  if (!f) throw new Error(`Fläche „${id}“ fehlt in der Raumvariante ${v.id}`);
  return f;
}

/** Rechteck um einen Anker (freie Stellplätze ohne Bild). */
export function ankerRechteck(a: Anker, b: number, h: number): Polygon {
  return rechteck(a.x - b / 2, a.y - h, a.x + b / 2, a.y + 6);
}

export function grundSzene(raum: RaumId, v: Variante, stand: Spielstand, titel: string, gruss: string): Omit<Szene, 'objekte' | 'flaechen' | 'schilder'> {
  const j = jahreszeitVon(stand);
  return {
    raum, titel, gruss, variante: v, hintergrund: hintergrundFuer(v, j), breite: v.breite, masken: v.masken,
    ...(v.licht ? { licht: v.licht } : {}), winter: j === 'winter', ...(v.platzhalter ? { platzhalter: v.platzhalter } : {}),
  };
}

/** Aussehen eines Drachen in dieser Woche (Jungtiere kleiner, Futter-Pigmente). */
export function drachenAussehen(stand: Spielstand, id: string): Aussehen {
  const d = stand.drachen[id];
  if (!d) throw new Error(`Drache ${id} gibt es nicht`);
  return aussehenVon(d, stand.woche);
}

/**
 * Maßstab eines Drachen an einem Anker: der zentrale Darstellungsmaßstab der Raumklasse (drachenmassstab.ts) nach
 * seinen Artanteilen, in Räumen ohne Raumklasse (Übersicht, Stadt) der Weltmaßstab. `tiefe` des Ankers wirkt in beiden.
 */
export function massstabFuer(v: Variante, d: Pick<Drache, 'artanteile'>, a: Pick<Anker, 'tiefe'>): number {
  return v.drachen ? drachenMassstab(v.drachen, d.artanteile, a.tiefe ?? 1) : v.weltmassstab * (a.tiefe ?? 1);
}

/** Grenzen einer Box aus ihrem Anker (Mitte `x`, Öffnungsbreite `b`). */
export function boxGrenzen(a: Anker): readonly [number, number] | undefined {
  return a.b ? [a.x - a.b / 2, a.x + a.b / 2] : undefined;
}

/**
 * Requisite als gemaltes Bild, sobald es im Manifest liegt (`bild`, z. B. „requisiten/buerste“), sonst als gezeichneter
 * Platzhalter. So tauscht der Asset-Agent Requisiten aus, ohne Code zu ändern: Datei ablegen, Manifest schreiben.
 * Das Bild steht mit seinem Fußpunkt auf dem Anker und bekommt die Höhe `h`.
 */
export function requisite(
  basis: Omit<RequisitObjekt, 'art' | 'requisit' | 'b' | 'h' | 'platzhalter'>, requisit: Requisit, b: number, h: number, bild?: string,
): Objekt {
  if (bild && gibtBild(bild)) return { ...basis, art: 'bild', bild, h };
  return { ...basis, art: 'requisit', requisit, b, h, platzhalter: true };
}

// ------------------------------------------------------------------ Texte

export const stimmungName = (d: Pick<Drache, 'stimmung'>): string => STIMMUNGEN.find((s) => s.stufe === d.stimmung)?.name ?? d.stimmung;

/** Kurzname für Schilder und Statuszeile: Rufname bzw. „Schlüpfling AS-17“. */
export const kurzname = (d: Pick<Drache, 'rufname' | 'benannt' | 'kennzeichen'>): string => (d.benannt ? d.rufname : `Schlüpfling ${d.kennzeichen}`);

export const artVon = (d: Pick<Drache, 'artanteile'>): string => artBezeichnung(d.artanteile);

/** Futter im Trog laut Plan: die Sorten mit Portionen, die größte zuerst. */
export function trogFutter(stand: Spielstand, d: Drache): FutterId[] {
  const plan = planVon(stand, d, lebensphase(d, stand.woche));
  return (Object.entries(plan.futter) as [FutterId, number][])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([f]) => f);
}

export const futterName = (f: FutterId): string => FUTTER[f]?.name ?? f;

/** „1 Ei“, „2 Eier“ … (Weiterleitung aus `lib/texte.ts`). */
export { anzahl } from '../lib/texte.ts';

export const gold = (n: number): string => `${Math.round(n).toLocaleString('de-DE')} Gold`;

/**
 * Kurzer Vermerk einer Schonung für Schilder und Listen („geschont · ab W. 14“), oder `null`, wenn der Drache nicht
 * geschont wird. Ob er geschont wird, sagt der Kern (`schonungsGrund`); den ganzen Satz zeigen Steckbrief und Statuszeile.
 */
export function schonungKurz(stand: Spielstand, d: Drache): string | null {
  if (schonungsGrund(stand, d.id) === null || !d.blessur) return null;
  return `geschont · ab W. ${kalender(d.blessur.bis).wocheImJahr}`;
}

/** Leere Schreibfläche des gemalten Verband-Anhängers (rechts neben der Binde, unter der Schnur; Bildanteile). */
const VERBAND_FLAECHE = [0.32, 0.43, 0.88, 0.83] as const;

/**
 * Verband eines geschonten Drachen (Blessur nach dem Kampf): gemalter Holzanhänger mit weißer Binde
 * (`stall/verband`, werkzeuge/raeume/schaustuecke.py), auf dem „geschont“ und die Woche stehen. Hängt mit der Mitte
 * des Brettchens bei `mitteX`, Unterkante `unten`, `b` breit; im Stall an der Halbtür, in der Box neben dem Namensschild.
 * `null`, wenn der Drache nicht geschont wird.
 */
export function verband(stand: Spielstand, d: Drache, o: { id: string; anker: string; mitteX: number; unten: number; b: number; hotspot: BildObjekt['hotspot'] }): BildObjekt | null {
  if (schonungsGrund(stand, d.id) === null || !d.blessur) return null;
  const fuss = bild('stall/verband').fuss ?? [0.5, 1];
  return {
    art: 'bild', id: o.id, anker: o.anker, bild: 'stall/verband', x: Math.round(o.mitteX + (fuss[0] - 0.5) * o.b), y: o.unten, b: o.b,
    beschriftung: { flaeche: VERBAND_FLAECHE, schrift: 'tinte', zeilen: [{ text: 'geschont', gross: true }, { text: `ab W. ${kalender(d.blessur.bis).wocheImJahr}`, groesse: 0.8 }] },
    ...(o.hotspot ? { hotspot: o.hotspot } : {}),
  };
}
