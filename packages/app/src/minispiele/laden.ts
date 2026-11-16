/**
 * Registrierung der Minispiele: zu jedem Spiel seine Komponente, nachgeladen (eigene Bundle-Teile, Code-Review F12).
 * Ein Spiel ist eine Disziplin der Wettbewerbe oder ein Spiel der Abenteuer („Karte lesen“). Vollständig über
 * `SpielId`: Ein neues Spiel ohne Komponente ist hier ein Typfehler, ebenso in jedem Fenster, das aus seiner Aufgabe
 * einen `Einsatz` baut (Start, Übungslauf, Probe, Entwicklerseite). Eingebettet wird über `Minispiel.svelte`.
 *
 * Der Einsatz trägt alles, was vom Spiel abhängt, auch die Rückmeldung `onergebnis`: Ihr Ergebnis hat je Spiel eine
 * andere Ausführung (Rennzeit, Punkte, Leistung bzw. die Grabungsstelle).
 */
import type { Component, ComponentProps } from 'svelte';
import type { Disziplin } from '@drachen/kern';
import type Kampf from './Kampf.svelte';
import type KarteLesen from './KarteLesen.svelte';
import type Ringvorfuehrung from './Ringvorfuehrung.svelte';
import type Rennen from './Rennen.svelte';
import type Zielschiessen from './Zielschiessen.svelte';
import type { MinispielProps } from './typen.ts';

/** Spiele der Abenteuer, die zu keiner Disziplin gehören. */
export type AbenteuerSpiel = 'kartelesen';

/** Alle Minispiele: die der Disziplinen und die der Abenteuer. */
export type SpielId = Disziplin | AbenteuerSpiel;

/** Nur zur Prüfung: Die Tabelle muss jedes Spiel nennen. */
type JeSpiel<T extends Record<SpielId, unknown>> = T;

/** Die Komponente je Spiel (nur als Typ; geladen wird unten). */
type Spiele = JeSpiel<{
  schau: typeof Ringvorfuehrung; rennen: typeof Rennen; zielschiessen: typeof Zielschiessen; kampf: typeof Kampf; kartelesen: typeof KarteLesen;
}>;

/** Was jedes Minispiel gleich bekommt, egal woher es aufgerufen wird: Drache, Feld, Testmodus … */
export type Gemeinsam = Omit<MinispielProps, 'seed' | 'onergebnis'>;

/** Was ein Minispiel aus seiner Aufgabe bekommt: Seed, Strecke, Zielbahn, Wertung der Schau, Karte … und `onergebnis`. */
export type EinsatzVon<S extends SpielId> = { readonly spiel: S } & Omit<ComponentProps<Spiele[S]>, keyof Gemeinsam>;
export type Einsatz = { [S in SpielId]: EinsatzVon<S> }[SpielId];

/** Ein geladenes Minispiel, an seinen Einsatz gebunden; fehlt nur noch das Gemeinsame. */
export type Gebunden = (g: Gemeinsam) => { readonly komponente: Component<object>; readonly eigenschaften: object };

/**
 * Bindet Komponente und Eigenschaften aneinander. Hier prüft der Compiler, dass sie genau zur Komponente passen
 * (`NoInfer`: der Typ kommt nur aus der Komponente); danach vergisst das Ergebnis den genauen Typ.
 */
function zeige<P extends object>(komponente: Component<P>, eigenschaften: NoInfer<P>): ReturnType<Gebunden> {
  return { komponente: komponente as Component<object>, eigenschaften };
}

function ohneSpiel<S extends SpielId>(e: EinsatzVon<S>): Omit<EinsatzVon<S>, 'spiel'> {
  const { spiel, ...rest } = e;
  void spiel;
  return rest;
}

const MINISPIELE: { readonly [S in SpielId]: (e: EinsatzVon<S>) => Promise<Gebunden> } = {
  schau: (e) => import('./Ringvorfuehrung.svelte').then(({ default: Spiel }) => (g) => zeige(Spiel, { ...g, ...ohneSpiel(e) })),
  rennen: (e) => import('./Rennen.svelte').then(({ default: Spiel }) => (g) => zeige(Spiel, { ...g, ...ohneSpiel(e) })),
  zielschiessen: (e) => import('./Zielschiessen.svelte').then(({ default: Spiel }) => (g) => zeige(Spiel, { ...g, ...ohneSpiel(e) })),
  // Platzhalter (Kampf im Kern, App folgt): trägt den Kampf mit dem Assistenzmodus aus.
  kampf: (e) => import('./Kampf.svelte').then(({ default: Spiel }) => (g) => zeige(Spiel, { ...g, ...ohneSpiel(e) })),
  kartelesen: (e) => import('./KarteLesen.svelte').then(({ default: Spiel }) => (g) => zeige(Spiel, { ...g, ...ohneSpiel(e) })),
};

function ladeVon<S extends SpielId>(e: EinsatzVon<S>): Promise<Gebunden> {
  return MINISPIELE[e.spiel](e);
}

/** Lädt das Minispiel zum Einsatz nach und bindet es an ihn. */
export function ladeMinispiel(e: Einsatz): Promise<Gebunden> {
  return ladeVon(e);
}
