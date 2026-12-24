<!--
  Stand der eigenen Zuchtziele (ADR 0048) an einem Drachen oder Ei: Zeichen und Text je Ziel. `kurz` zeigt nur
  „2 von 3 eigenen Zielen“ für Listen. Ohne gewählte Ziele erscheint nichts.
-->
<script lang="ts">
  import type { WunschzielStand } from '@drachen/kern';
  import Info from './Info.svelte';
  import { WUNSCHZIEL_ZEICHEN, wunschzielKurz } from '../wunschziele.ts';

  let { stand, kurz = false, info = false }: { stand: readonly WunschzielStand[]; kurz?: boolean; info?: boolean } = $props();
  const erfuellt = $derived(stand.filter((x) => x.stufe === 'erfuellt').length);
</script>

{#if stand.length > 0}
  <span class="klein" class:zeile={!kurz} data-wunschziele={erfuellt} title={kurz ? stand.map((x) => `${WUNSCHZIEL_ZEICHEN[x.stufe].zeichen} ${x.text}`).join('\n') : undefined}>
    {#if kurz}
      <span class:alle={erfuellt === stand.length}>{erfuellt === stand.length ? '★' : '☆'} {wunschzielKurz(stand)}</span>{#if info}<Info von="wunschziel" />{/if}
    {:else}
      <strong>Eigene Ziele</strong>{#if info}<Info von="wunschziel" />{/if}:
      {#each stand as x, i (x.ziel.art)}{i > 0 ? ' · ' : ' '}<span class={x.stufe}><span aria-hidden="true">{WUNSCHZIEL_ZEICHEN[x.stufe].zeichen}</span>&nbsp;{x.text}<span class="unsichtbar"> ({WUNSCHZIEL_ZEICHEN[x.stufe].text})</span></span>{/each}
    {/if}
  </span>
{/if}

<style>
  .zeile {
    display: block;
  }
  .alle,
  .erfuellt {
    font-weight: 600;
  }
  .offen,
  .unbekannt {
    color: var(--tinte-leise);
  }
</style>
