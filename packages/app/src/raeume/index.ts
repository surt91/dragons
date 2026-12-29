/**
 * Alle Räume des Slice und die Szene zu einem Spielstand. Format der Raumbeschreibung: README.md.
 */
import { type GebaeudeId, type Spielstand, gebaeudeInfo, gebaeudeStufe, trainingsplatz } from '@drachen/kern';
import { type RaumId, fenster } from '../lib/fenster.ts';
import { BOX_RAUM } from './box.ts';
import { BRUTHAUS_RAUM } from './bruthaus.ts';
import { HAENDLERHOF_RAUM } from './haendlerhof.ts';
import { HOF_RAUM } from './hof.ts';
import { KONTOR_RAUM } from './kontor.ts';
import { LABOR_RAUM } from './labor.ts';
import { STADT_RAUM } from './stadt.ts';
import { STALL_RAUM } from './stall.ts';
import { TRAININGSPLATZ_RAUM } from './trainingsplatz.ts';
import { TROPHAEENZIMMER_RAUM } from './trophaeenzimmer.ts';
import { WAECHTERHALLE_RAUM } from './waechterhalle.ts';
import { hintergrundBilder } from './bilder.ts';
import { bildSchatten, mitStandlinien } from './ebenen.ts';
import type { BildId, Hotspot, RaumDef, RaumKontext, Szene, Variante } from './typen.ts';

export const RAEUME: Readonly<Record<RaumId, RaumDef>> = {
  hof: HOF_RAUM,
  stall: STALL_RAUM,
  box: BOX_RAUM,
  bruthaus: BRUTHAUS_RAUM,
  labor: LABOR_RAUM,
  kontor: KONTOR_RAUM,
  stadt: STADT_RAUM,
  haendlerhof: HAENDLERHOF_RAUM,
  trainingsplatz: TRAININGSPLATZ_RAUM,
  trophaeenzimmer: TROPHAEENZIMMER_RAUM,
  waechterhalle: WAECHTERHALLE_RAUM,
};

/**
 * Schnellnavigation (Leiste, Tasten 1–7): Reihenfolge, Piktogramm und Taste; der Name kommt aus der Raumdefinition.
 * `sichtbar`: Der Eintrag erscheint erst, wenn es den Raum im Spiel gibt (das Labor, sobald es gebaut ist, der
 * Trainingsplatz mit der ersten Anlage).
 */
export interface NavigationsEintrag {
  readonly raum: RaumId;
  readonly symbol: string;
  readonly taste: string;
  /** Name in der schmalen Leiste des Smartphones, wenn der des Raums dort nicht passt. */
  readonly kurz?: string;
  readonly sichtbar?: (stand: Spielstand) => boolean;
}

export const NAVIGATION: readonly NavigationsEintrag[] = [
  { raum: 'hof', symbol: 'gestuet', taste: '1' },
  { raum: 'stall', symbol: 'stall', taste: '2' },
  { raum: 'bruthaus', symbol: 'ei', taste: '3' },
  { raum: 'labor', symbol: 'kolben', taste: '4', sichtbar: (s) => gebaeudeStufe(s, 'labor') > 0 },
  { raum: 'kontor', symbol: 'buch', taste: '5' },
  { raum: 'stadt', symbol: 'stadttor', taste: '6' },
  { raum: 'trainingsplatz', symbol: 'zielscheibe', taste: '7', kurz: 'Training', sichtbar: (s) => trainingsplatz(s).sichtbar },
];

/** Ob es den Raum in diesem Spielstand gibt (Räume ohne Eintrag in der Schnellnavigation gibt es immer). */
export function raumSichtbar(stand: Spielstand, raum: RaumId): boolean {
  return NAVIGATION.find((n) => n.raum === raum)?.sichtbar?.(stand) ?? true;
}

/** Die Einträge der Schnellnavigation, die es in diesem Spielstand gibt. */
export function sichtbareNavigation(stand: Spielstand): NavigationsEintrag[] {
  return NAVIGATION.filter((n) => n.sichtbar?.(stand) ?? true);
}

const kontext = (stand: Spielstand, parameter?: string): RaumKontext => (parameter ? { stand, parameter } : { stand });

/** Das Titelschild führt zum Ausbau, auch auf der höchsten Stufe: Das Fenster zeigt dann die Stufe und „voll ausgebaut“. */
const ausbauHotspot = (stand: Spielstand, gebaeude: GebaeudeId): Hotspot => ({
  text: `${gebaeudeInfo(stand, gebaeude).stufenName} – Ausbau ansehen`, aktion: fenster({ art: 'ausbau', gebaeude }), zeiger: 'ansehen',
});

/** Szene eines Raums; `variante` ersetzt die Variante aus dem Spielstand (Editor). */
export function szeneFuer(raum: RaumId, stand: Spielstand, parameter?: string, variante?: Variante): Szene {
  const def = RAEUME[raum];
  const k = kontext(stand, parameter);
  const v = variante ?? def.variante(k);
  const szene = def.aufbauen(k, v);
  // Standlinien je Anker (`anker.z`) überschreiben die Zeichenreihenfolge
  return {
    ...szene, objekte: mitStandlinien(szene.objekte, v.anker),
    ...(def.ausbau ? { titelHotspot: ausbauHotspot(stand, def.ausbau) } : {}),
  };
}

/** Wohin „Zurück“ aus einem Raum führt (`null` auf der Übersicht); legt jeder Raum selbst fest. */
export function zurueckAus(raum: RaumId, stand: Spielstand, parameter?: string): RaumId | null {
  return RAEUME[raum].zurueck(kontext(stand, parameter));
}

/** Alle Bilder, die die Bühne für eine Szene lädt: Hintergrund, Bild-Objekte mit Füllung, Flackern und Schatten-Ebene. */
export function szeneBilder(szene: Szene): BildId[] {
  const ids = hintergrundBilder(szene.hintergrund);
  for (const o of szene.objekte) {
    if (o.art !== 'bild') continue;
    ids.push(o.bild, ...(o.flackern ?? []));
    if (o.fuellung) ids.push(o.fuellung.bild);
    for (const l of bildSchatten(o)) if (l.bild) ids.push(l.bild);
  }
  return [...new Set(ids)];
}

export type { Szene, Variante } from './typen.ts';
