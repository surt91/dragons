<!--
  Drachenkarte: Bild, Name und Eckdaten eines Drachen; optional als Link auf seinen Steckbrief.
-->
<script lang="ts">
  import type { Aussehen } from '@drachen/kern';
  import type { Snippet } from 'svelte';
  import DrachenBild from './DrachenBild.svelte';

  interface Props {
    name: string;
    aussehen: Aussehen;
    /** Eckdaten, z. B. „Glutdrache · Weibchen · 2 Jahre“ (Teile werden nicht getrennt). */
    eckdaten: readonly string[];
    /** Größe relativ zum ausgewachsenen Tier (Jungtiere kleiner). */
    skala?: number;
    href?: string;
    /** Abzeichen (z. B. Lebensphase, Zustand). */
    abzeichen?: Snippet;
    children?: Snippet;
  }

  let { name, aussehen, eckdaten, skala = 1, href, abzeichen, children }: Props = $props();
</script>

<article class="blatt drachenkarte">
  <DrachenBild {aussehen} alt="" groesse="klein" {skala} />
  <div class="text">
    <h3>
      {#if href}
        <a {href} class="dehnen">{name}</a>
      {:else}
        {name}
      {/if}
    </h3>
    <p class="leise eckdaten">
      {#each eckdaten as teil, i (i)}{#if i > 0}{' · '}{/if}<span>{teil}</span>{/each}
    </p>
    {#if abzeichen}<p class="reihe abzeichenzeile">{@render abzeichen()}</p>{/if}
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
    font-size: 1.15rem;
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
  /* nur zwischen den Angaben umbrechen */
  .eckdaten span {
    white-space: nowrap;
  }
  .abzeichenzeile {
    gap: var(--a1);
  }
  .text {
    display: grid;
    gap: var(--a1);
  }
</style>
