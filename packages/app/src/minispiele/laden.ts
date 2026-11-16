/**
 * Registrierung der Minispiele: zu jeder Disziplin ihre Komponente, nachgeladen (eigene Bundle-Teile, Code-Review F12).
 * Vollständig über `Disziplin`: Eine neue Disziplin ohne Minispiel ist hier ein Typfehler, ebenso in jedem Fenster, das
 * aus seiner Aufgabe einen `Einsatz` baut (Start, Übungslauf, Entwicklerseite). Eingebettet wird über `Minispiel.svelte`.
 */
import type { Component, ComponentProps } from 'svelte';
import type { Disziplin } from '@drachen/kern';
import type Ringvorfuehrung from './Ringvorfuehrung.svelte';
import type Rennen from './Rennen.svelte';
import type Zielschiessen from './Zielschiessen.svelte';
import type { MinispielProps } from './typen.ts';

/** Nur zur Prüfung: Die Tabelle muss jede Disziplin nennen. */
type JeDisziplin<T extends Record<Disziplin, unknown>> = T;

/** Die Komponente je Disziplin (nur als Typ; geladen wird unten). */
type Spiele = JeDisziplin<{ schau: typeof Ringvorfuehrung; rennen: typeof Rennen; zielschiessen: typeof Zielschiessen }>;

/** Was jedes Minispiel gleich bekommt, egal woher es aufgerufen wird: Drache, Feld, Testmodus, Rückmeldung … */
export type Gemeinsam = Omit<MinispielProps, 'seed'>;

/** Was ein Minispiel einer Disziplin aus seiner Aufgabe bekommt: Seed, Strecke, Zielbahn, Wertung der Schau … */
export type EinsatzVon<D extends Disziplin> = { readonly disziplin: D } & Omit<ComponentProps<Spiele[D]>, keyof Gemeinsam>;
export type Einsatz = { [D in Disziplin]: EinsatzVon<D> }[Disziplin];

/** Ein geladenes Minispiel, an seinen Einsatz gebunden; fehlt nur noch das Gemeinsame. */
export type Gebunden = (g: Gemeinsam) => { readonly komponente: Component<object>; readonly eigenschaften: object };

/**
 * Bindet Komponente und Eigenschaften aneinander. Hier prüft der Compiler, dass sie genau zur Komponente passen
 * (`NoInfer`: der Typ kommt nur aus der Komponente); danach vergisst das Ergebnis den genauen Typ.
 */
function zeige<P extends object>(komponente: Component<P>, eigenschaften: NoInfer<P>): ReturnType<Gebunden> {
  return { komponente: komponente as Component<object>, eigenschaften };
}

function ohneDisziplin<D extends Disziplin>(e: EinsatzVon<D>): Omit<EinsatzVon<D>, 'disziplin'> {
  const { disziplin, ...rest } = e;
  void disziplin;
  return rest;
}

const MINISPIELE: { readonly [D in Disziplin]: (e: EinsatzVon<D>) => Promise<Gebunden> } = {
  schau: (e) => import('./Ringvorfuehrung.svelte').then(({ default: Spiel }) => (g) => zeige(Spiel, { ...g, ...ohneDisziplin(e) })),
  rennen: (e) => import('./Rennen.svelte').then(({ default: Spiel }) => (g) => zeige(Spiel, { ...g, ...ohneDisziplin(e) })),
  zielschiessen: (e) => import('./Zielschiessen.svelte').then(({ default: Spiel }) => (g) => zeige(Spiel, { ...g, ...ohneDisziplin(e) })),
};

function ladeVon<D extends Disziplin>(e: EinsatzVon<D>): Promise<Gebunden> {
  return MINISPIELE[e.disziplin](e);
}

/** Lädt das Minispiel zum Einsatz nach und bindet es an ihn. */
export function ladeMinispiel(e: Einsatz): Promise<Gebunden> {
  return ladeVon(e);
}
