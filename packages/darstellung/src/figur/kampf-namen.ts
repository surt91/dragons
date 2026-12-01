/**
 * Namen des Bänderkampfs (ADR 0028), wie sie die Darstellung braucht: Ansagen (grobe Zeichen), feine Zeichen,
 * Kommandos, die Bewegungen der Ausführung und die drei Bänder.
 *
 * Die drei Grundtypen (`Zeichen`, `FeinesZeichen`, `Kommando`) stammen aus `@drachen/kern` (eine Wahrheit);
 * die Listen hier sind per Typprüfung vollständig gegen sie abgesichert.
 */
import type { FeinesZeichen, Kommando, Zeichen } from '@drachen/kern';

/** Stellt zur Übersetzungszeit sicher, dass eine Liste alle Werte der Aufzählung `U` enthält. */
type Vollstaendig<U, Liste extends readonly U[]> = Exclude<U, Liste[number]> extends never ? true : never;

/** Ansage mit dem ganzen Körper (Kern: `Zeichen`). */
export const KAMPF_ZEICHEN = ['ducken', 'zurueckweichen', 'schweifHeben', 'luftholen'] as const satisfies readonly Zeichen[];
export type KampfZeichen = Zeichen;
const _alleZeichen: Vollstaendig<Zeichen, typeof KAMPF_ZEICHEN> = true;

/** Kleines Verraten (Kern: `FeinesZeichen`). */
export const KAMPF_FEINE_ZEICHEN = ['krallen', 'schuppen', 'schweifspitze', 'nuestern'] as const satisfies readonly FeinesZeichen[];
export type KampfFeinZeichen = FeinesZeichen;
const _alleFeinenZeichen: Vollstaendig<FeinesZeichen, typeof KAMPF_FEINE_ZEICHEN> = true;

/** Kommandos (Kern: `Kommando`); jedes hat eine Ausführung gleichen Namens. */
export const KAMPF_KOMMANDOS = ['vorstoss', 'abwehr', 'ausweichen', 'odem'] as const satisfies readonly Kommando[];
export type KampfKommando = Kommando;
const _alleKommandos: Vollstaendig<Kommando, typeof KAMPF_KOMMANDOS> = true;
void _alleZeichen;
void _alleFeinenZeichen;
void _alleKommandos;

/**
 * Ausführungen: die vier Kommandos, der Schweifhieb (Konter nach gelungenem Ausweichen), Getroffen (Treffer/Bandabriss),
 * Aufgeben (Verbeugen am Ende des Bänderkampfs), Niedergesunken (K.-o.-Endhaltung) und Jubel des Siegers.
 */
export const KAMPF_AUSFUEHRUNGEN = [...KAMPF_KOMMANDOS, 'schweifhieb', 'getroffen', 'aufgeben', 'niedergesunken', 'jubel'] as const;
export type KampfAusfuehrung = (typeof KAMPF_AUSFUEHRUNGEN)[number];

/** Alle Bewegungen des Kampfs: die Grundstellung im Ring, die vier Ansagen und die Ausführungen. */
export const KAMPF_BEWEGUNGEN = ['kampfstand', ...KAMPF_ZEICHEN, ...KAMPF_AUSFUEHRUNGEN] as const;
export type KampfBewegung = (typeof KAMPF_BEWEGUNGEN)[number];

/** Die drei Bänder, die jeder Kämpfer trägt. */
export const BAND_ORTE = ['hals', 'flanke', 'schweif'] as const;
export type BandOrt = (typeof BAND_ORTE)[number];

/** Farbe der Bänder: die eigene Seite (links) und die gegnerische (rechts). */
export const BAND_SEITEN = ['eigen', 'gegner'] as const;
export type BandSeite = (typeof BAND_SEITEN)[number];
