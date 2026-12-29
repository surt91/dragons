<!--
  Smartphone hochkant (ADR 0066): bittet darum, es zu drehen, und ein Drache des Gestüts macht es mit einem Purzelbaum vor.
  Liegt über allem, auch über Fenstern; darunter bleibt alles stehen, laufende Minispiele pausieren (Spielbuehne).
  Haken: `data-dreh-hinweis`.
-->
<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import { eigeneDrachen, sichtbareInfo } from '@drachen/kern';
  import type { Spielstand } from '@drachen/kern';
  import { TELEFON_HOCHKANT } from '../geraet.ts';
  import DrachenBild from './DrachenBild.svelte';

  let { stand }: { stand: Spielstand } = $props();

  const hochkant = new MediaQuery(TELEFON_HOCHKANT);
  /** Wer es vormacht; ohne Drachen bleibt das Telefon allein. */
  const drache = $derived(hochkant.current ? eigeneDrachen(stand)[0] : undefined);
  const aussehen = $derived(drache && sichtbareInfo(stand, drache.id).aussehen);
</script>

{#if hochkant.current}
  <div class="dreh-hinweis" role="alert" data-dreh-hinweis>
    <div class="dreh-manege" aria-hidden="true">
      {#if aussehen}
        <div class="dreh-drache"><DrachenBild {aussehen} alt="" breite={260} hoehe={190} grund="keiner" bodenschatten={false} /></div>
        <span class="dreh-schatten"></span>
      {/if}
    </div>
    <span class="dreh-telefon" aria-hidden="true"></span>
    <h2>Dreh dein Handy</h2>
    <p>{#if drache}{drache.rufname} macht es vor.{' '}{/if}Quer hat das ganze Gestüt Platz.</p>
    <p class="klein leise">Dreht sich nichts, ist die Drehsperre des Handys an.</p>
  </div>
{/if}

<style>
  .dreh-hinweis {
    --dreh-takt: 3.6s;
    position: fixed;
    inset: 0;
    /* über Fenstern und Meldungen, unter dem Ladebildschirm */
    z-index: 90000;
    display: grid;
    align-content: center;
    justify-items: center;
    gap: var(--a3);
    padding: var(--a4);
    text-align: center;
    background-color: var(--papier);
    background-image: var(--koernung), var(--flecken);
    touch-action: none;
  }
  .dreh-hinweis h2,
  .dreh-hinweis p {
    margin: 0;
  }
  .dreh-manege {
    position: relative;
    display: grid;
    justify-items: center;
    /* Platz für den Sprung nach oben */
    padding-top: 7rem;
  }
  .dreh-drache {
    width: min(260px, 70vw);
    animation: dreh-purzelbaum var(--dreh-takt) infinite;
  }
  .dreh-schatten {
    width: 9rem;
    height: 0.7rem;
    border-radius: 50%;
    background: var(--tinte-hauch);
    animation: dreh-schatten var(--dreh-takt) infinite;
  }
  .dreh-telefon {
    width: 2.6rem;
    height: 4.6rem;
    margin: var(--a2) 0;
    border: 3px solid var(--tinte);
    border-block-width: 8px;
    border-radius: 9px;
    background: var(--papier-hell);
    animation: dreh-telefon var(--dreh-takt) infinite;
  }

  /* Ducken, abspringen, einmal herum, landen, nachfedern */
  @keyframes dreh-purzelbaum {
    0%, 14% { translate: 0 0; rotate: 0deg; scale: 1; animation-timing-function: ease-out; }
    22% { translate: 0 0.5rem; rotate: 0deg; scale: 1.06 0.86; animation-timing-function: cubic-bezier(0.2, 0.6, 0.4, 1); }
    40% { translate: 0 -6.5rem; rotate: 170deg; scale: 1; animation-timing-function: cubic-bezier(0.6, 0, 0.8, 0.4); }
    58% { translate: 0 0; rotate: 360deg; scale: 1; animation-timing-function: ease-out; }
    63% { translate: 0 0.5rem; rotate: 360deg; scale: 1.07 0.86; animation-timing-function: ease-in-out; }
    70% { translate: 0 -0.4rem; rotate: 360deg; scale: 0.98 1.03; }
    76%, 100% { translate: 0 0; rotate: 360deg; scale: 1; }
  }
  @keyframes dreh-schatten {
    0%, 22% { scale: 1; opacity: 1; }
    40% { scale: 0.55; opacity: 0.5; }
    58%, 100% { scale: 1; opacity: 1; }
  }
  /* Das Telefon dreht sich mit und bleibt quer liegen */
  @keyframes dreh-telefon {
    0%, 26% { rotate: 0deg; }
    56%, 92% { rotate: 90deg; }
    100% { rotate: 0deg; }
  }

  /* Wenig Bewegung: Der Drache steht, das Telefon liegt schon quer */
  :global([data-bewegung='wenig']) :is(.dreh-drache, .dreh-schatten, .dreh-telefon) {
    animation: none;
  }
  :global([data-bewegung='wenig']) .dreh-telefon {
    rotate: 90deg;
  }
  @media (prefers-reduced-motion: reduce) {
    .dreh-drache,
    .dreh-schatten,
    .dreh-telefon {
      animation: none;
    }
    .dreh-telefon {
      rotate: 90deg;
    }
  }
</style>
