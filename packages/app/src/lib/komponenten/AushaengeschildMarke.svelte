<!--
  Aushängeschild eines Rivalen (ADR 0027) in einer Liste – Rangliste, Gegner am Anschlagbrett, Plakat: kleiner
  Drachenkopf aus dem Renderer und der Name, als Knopf zum Dossier des Rivalen – sobald das Gestüt ihm begegnet ist und
  es eine Akte gibt (ADR 0030); vorher ohne Knopf. Mit `zuechter` steht darunter, wessen Aushängeschild es ist.
  Haken: `data-aushaengeschild` (Kennung des Rivalen).
-->
<script lang="ts">
  import { type AushaengeschildImJahr, type RivaleId, ZUECHTER, rivaleBegegnet, zuechterName } from '@drachen/kern';
  import DrachenKopf from './DrachenKopf.svelte';
  import { oberflaeche } from '../oberflaeche.svelte.ts';
  import { spiel } from '../spiel.svelte.ts';

  interface Props {
    rivale: RivaleId;
    imJahr: AushaengeschildImJahr;
    /** Kantenlänge des Kopfs in CSS-Pixeln. */
    kopf?: number;
    /** Den Züchter unter dem Namen nennen. */
    zuechter?: boolean;
  }

  let { rivale, imJahr, kopf = 30, zuechter = false }: Props = $props();
  const z = $derived(ZUECHTER[rivale]);
  const wer = $derived(z ? zuechterName(z) : imJahr.schild.gestuet);
  const akte = $derived(rivaleBegegnet(spiel.stand, rivale));
</script>

{#snippet inhalt()}
  <DrachenKopf aussehen={imJahr.aussehen} groesse={kopf} />
  <span class="schild-text">
    <span class="schild-name">{imJahr.schild.name}</span>
    {#if zuechter}<span class="schild-zuechter">{wer}</span>{/if}
  </span>
{/snippet}
{#if akte}
  <button
    type="button" class="schild-marke tippzeile" data-aushaengeschild={rivale}
    aria-label="{imJahr.schild.name}, Aushängeschild von {wer} – Dossier öffnen"
    onclick={() => oberflaeche.oeffne({ art: 'rivale', rivaleId: rivale })}
  >{@render inhalt()}</button>
{:else}
  <span class="schild-marke ohne-akte" data-aushaengeschild={rivale}>{@render inhalt()}</span>
{/if}

<style>
  .schild-marke {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: var(--zeiger-benutzen);
  }
  .schild-text {
    display: inline-grid;
  }
  .schild-name {
    font-weight: 700;
    color: var(--rote-tinte);
    text-decoration: underline dotted;
    text-underline-offset: 0.18em;
  }
  .ohne-akte {
    cursor: var(--zeiger-pfeil);
  }
  .ohne-akte .schild-name {
    text-decoration: none;
  }
  .schild-marke:hover .schild-name,
  .schild-marke:focus-visible .schild-name {
    text-decoration-style: solid;
  }
  .schild-zuechter {
    font-size: var(--groesse-klein);
    font-style: italic;
    color: var(--tinte-leise);
  }
</style>
