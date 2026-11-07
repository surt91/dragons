<!--
  Seitenkopf: Überschrift (fokussierbar für die Fokusführung beim Seitenwechsel) und Einleitung.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Piktogramm from './Piktogramm.svelte';

  interface Props {
    titel: string;
    symbol?: string;
    children?: Snippet;
    /** Rechts neben der Überschrift, z. B. ein Knopf. */
    aktion?: Snippet;
  }

  let { titel, symbol, children, aktion }: Props = $props();
</script>

<header class="seitenkopf">
  <div class="zeile">
    <h1 tabindex="-1" data-seitentitel>
      {#if symbol}<span class="symbol"><Piktogramm name={symbol} groesse="1em" /></span>{/if}
      {titel}
    </h1>
    {#if aktion}<div class="aktion">{@render aktion()}</div>{/if}
  </div>
  {#if children}
    <div class="einleitung">{@render children()}</div>
  {/if}
</header>

<style>
  .seitenkopf {
    display: grid;
    gap: var(--a3);
    margin-bottom: var(--a5);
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
  .zeile {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3) var(--a5);
    align-items: center;
    justify-content: space-between;
  }
</style>
