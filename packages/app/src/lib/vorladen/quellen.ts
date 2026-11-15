/**
 * Woraus das Vorladen schöpft (plan.ts): Die URLs kommen aus den vorhandenen Katalogen, nichts wird von Hand gepflegt.
 *
 * - Oberfläche: alle Papiertexturen und Mauszeiger aus `stil/` (dieselben Dateien, die die Stilblätter nennen).
 * - Erste Szene: die Bilder der Szene, die die Adresse zeigt (`szeneFuer` mit dem Spielstand).
 * - Teile: alle Dateien, die der Renderer der Darstellung lädt (`TEIL_DATEIEN`).
 * - Stufe 2: zuerst die Szenen aller übrigen Räume mit dem jetzigen Stand, dann dieselben Räume in der nächsten
 *   Jahreszeit, zuletzt der Rest des Manifests – kleine Bilder der Fenster vor großen Hintergründen anderer Stufen.
 */
import { TEIL_DATEIEN } from '@drachen/darstellung';
import { type Spielstand, kalender, stallDrachen } from '@drachen/kern';
import { BILDER } from '../../raeume/bilder.ts';
import { bildUrl } from '../../raeume/bildquellen.ts';
import { NAVIGATION, RAEUME, szeneBilder, szeneFuer } from '../../raeume/index.ts';
import type { RaumId } from '../fenster.ts';
import type { PlanEingabe } from './plan.ts';

const glob = (dateien: Record<string, string>): string[] => Object.values(dateien);
/** Papiertexturen und Mauszeiger (die Zeiger in doppelter Auflösung nennt kein Stilblatt). */
export const OBERFLAECHE: readonly string[] = [
  ...glob(import.meta.glob<string>('../../stil/papier/*.webp', { eager: true, query: '?url', import: 'default' })),
  ...glob(import.meta.glob<string>(['../../stil/zeiger/*.png', '!**/*@2x.png'], { eager: true, query: '?url', import: 'default' })),
];

/** Bild-URLs einer Szene; ein Raum, der zum Stand nicht passt (Box ohne Drachen), hat keine. */
function szeneUrls(raum: RaumId, stand: Spielstand, parameter?: string): string[] {
  try {
    return szeneBilder(szeneFuer(raum, stand, parameter)).map(bildUrl);
  } catch {
    return [];
  }
}

/** Erste Woche der nächsten Jahreszeit. */
function naechsteJahreszeit(woche: number): number {
  const jetzt = kalender(woche).jahreszeit;
  let w = woche + 1;
  while (kalender(w).jahreszeit === jetzt) w++;
  return w;
}

/** Alle Räume in der Reihenfolge der Leiste, danach die übrigen; die Box mit dem ersten Drachen im Stall. */
function raeumeMitParameter(stand: Spielstand): [RaumId, string | undefined][] {
  const box = stallDrachen(stand)[0]?.id;
  const reihe = [...new Set<RaumId>([...NAVIGATION.map((n) => n.raum), ...(Object.keys(RAEUME) as RaumId[])])];
  return reihe.map((r) => [r, r === 'box' ? box : undefined]);
}

/** Eingabe des Plans zum Spielstand und zum Raum der Adresse (`null`: Entwicklerseite, keine Szene). */
export function vorladeEingabe(
  stand: Spielstand, raum: RaumId | null, parameter: string | undefined, schriften: readonly string[], groesse: PlanEingabe['groesse'],
): PlanEingabe {
  const raeume = raeumeMitParameter(stand);
  const spaeter: Spielstand = { ...stand, woche: naechsteJahreszeit(stand.woche) };
  const manifest = Object.entries(BILDER);
  return {
    schriften,
    oberflaeche: OBERFLAECHE,
    ersteSzene: raum ? szeneUrls(raum, stand, parameter) : [],
    teile: TEIL_DATEIEN,
    danach: [
      raeume.flatMap(([r, p]) => szeneUrls(r, stand, p)),
      raeume.flatMap(([r, p]) => szeneUrls(r, spaeter, p)),
    ],
    alleBilder: [
      ...manifest.filter(([, e]) => e.art !== 'hintergrund'),
      ...manifest.filter(([, e]) => e.art === 'hintergrund'),
    ].map(([id]) => bildUrl(id)),
    groesse,
  };
}
