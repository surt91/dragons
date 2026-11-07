<!--
  Seitenkopf: Überschrift (fokussierbar für die Fokusführung beim Seitenwechsel),
  Einleitung und optional der Hinweis, dass die Seite ein Platzhalter ist.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Piktogramm from './Piktogramm.svelte';

  interface Props {
    titel: string;
    symbol?: string;
    platzhalter?: boolean;
    children?: Snippet;
  }

  let { titel, symbol, platzhalter = false, children }: Props = $props();
</script>

<header class="seitenkopf">
  <h1 tabindex="-1" data-seitentitel>
    {#if symbol}<span class="symbol"><Piktogramm name={symbol} groesse="1em" /></span>{/if}
    {titel}
  </h1>
  {#if children}
    <div class="einleitung">{@render children()}</div>
  {/if}
  {#if platzhalter}
    <p class="hinweis platzhalter">
      <Piktogramm name="info" />
      <span>
        <strong>Platzhalter.</strong> Diese Seite zeigt vorerst die Referenzdrachen mit erfundenen Werten.
        Die Anbindung an den Spielzustand folgt.
      </span>
    </p>
  {/if}
</header>

<style>
  .seitenkopf {
    display: grid;
    gap: var(--a3);
    margin-bottom: var(--a6);
  }
  h1 {
    display: flex;
    align-items: center;
    gap: var(--a3);
    margin: 0;
  }
  .symbol {
    display: inline-grid;
    place-items: center;
    width: 1.6em;
    height: 1.6em;
    border-radius: 50%;
    background: var(--glut-hauch);
    color: var(--glut-tief);
    font-size: 0.8em;
    box-shadow: inset 0 0 0 2px rgb(168 64 28 / 0.25);
  }
  .einleitung {
    font-size: var(--groesse-gross);
    color: var(--tinte-leise);
    max-width: 70ch;
  }
  .einleitung :global(p) {
    margin: 0;
  }
  .platzhalter {
    margin: 0;
    max-width: 70ch;
  }
</style>
