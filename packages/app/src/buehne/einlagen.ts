/**
 * Einlagen der Bühne: was ein Raum über der Szene braucht und nicht als Daten beschreiben kann – etwa das Ziehen und
 * Ablegen im Trophäenzimmer mit Plätzen, die erst beim Zeigen erscheinen (ADR 0026). Eine Einlage liegt über Szene und
 * Licht, wandert mit dem Blick (`blick`) und rechnet ihre Lagen in Bühnenpixeln der Welt. Jeder Raum steht hier
 * (vollständig, `null` = keine Einlage).
 */
import type { Component } from 'svelte';
import type { RaumId } from '../lib/fenster.ts';
import type { Szene } from '../raeume/typen.ts';
import TrophaeenzimmerEinlage from './einlagen/TrophaeenzimmerEinlage.svelte';

export interface EinlageProps {
  readonly szene: Szene;
  /** Linker Rand des sichtbaren Ausschnitts in Welt-x. */
  readonly blick: number;
  /** Sichtbare Breite in Bühnenpixeln. */
  readonly sicht: number;
  /** Hotspot unter dem Zeiger bzw. im Fokus (Art und Kennung wie in der Szene), sonst `null`. */
  readonly aktiv: { readonly art: 'objekt' | 'flaeche' | 'schild' | 'titel'; readonly id: string } | null;
}

export const EINLAGEN = {
  hof: null, stall: null, box: null, bruthaus: null, labor: null, kontor: null, stadt: null, haendlerhof: null,
  trainingsplatz: null, trophaeenzimmer: TrophaeenzimmerEinlage, waechterhalle: null,
} as const satisfies Readonly<Record<RaumId, Component<EinlageProps> | null>>;
