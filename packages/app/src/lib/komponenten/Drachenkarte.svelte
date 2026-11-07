<!--
  Drachenkarte: Bild, Name und Eckdaten eines Drachen als Link auf seine Seite.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Beispieldrache } from '../platzhalter.ts';
  import DrachenBild from './DrachenBild.svelte';

  interface Props {
    drache: Beispieldrache;
    href?: string;
    children?: Snippet;
  }

  let { drache, href, children }: Props = $props();
</script>

<article class="blatt drachenkarte">
  <DrachenBild aussehen={drache.aussehen} alt="" groesse="klein" />
  <div class="text">
    <h3>
      {#if href}
        <a {href} class="dehnen">{drache.name}</a>
      {:else}
        {drache.name}
      {/if}
    </h3>
    <p class="leise eckdaten">
      <span>{drache.artName}</span> · <span>{drache.geschlecht}</span> · <span>{drache.alter}</span>
    </p>
    <p class="reihe">
      <span class="abzeichen">{drache.rolle}</span>
    </p>
    {#if children}{@render children()}{/if}
  </div>
</article>

<style>
  .drachenkarte {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--a2);
    padding: var(--a4);
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }
  .drachenkarte:has(a.dehnen:hover),
  .drachenkarte:has(a.dehnen:focus-visible) {
    transform: translateY(-2px) rotate(-0.3deg);
    box-shadow: var(--buchrahmen), var(--schatten-hoch);
  }
  .drachenkarte :global(.drachenbild) {
    justify-self: center;
  }
  h3 {
    margin: 0;
  }
  h3 a {
    color: var(--tinte);
    text-decoration: none;
  }
  h3 a:hover {
    text-decoration: underline;
  }
  /* Ganze Karte klickbar, Link bleibt das einzige fokussierbare Element */
  .dehnen::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: var(--rund);
  }
  .dehnen:focus-visible {
    outline: none;
  }
  .dehnen:focus-visible::after {
    outline: 3px solid var(--fokus);
    outline-offset: 3px;
  }
  .text p {
    margin: 0;
  }
  /* nur zwischen den Angaben umbrechen, nicht in „4 Jahre“ */
  .eckdaten span {
    white-space: nowrap;
  }
  .text {
    display: grid;
    gap: var(--a1);
  }
</style>
