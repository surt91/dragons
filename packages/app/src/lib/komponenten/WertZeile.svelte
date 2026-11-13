<!--
  Eine Wertanzeige aus dem Kern: fünf Stufen, Spanne (Wissenschaftler) oder exakt (Gerät).
  Die Information steckt im Text; der Balken veranschaulicht nur.
-->
<script lang="ts">
  import type { WertAnzeige } from '@drachen/kern';
  import { wertText } from '../texte.ts';

  interface Props {
    name: string;
    wert: WertAnzeige;
  }

  let { name, wert }: Props = $props();
</script>

<div class="zeile">
  <span class="name">{name}</span>
  <span class="balken" aria-hidden="true">
    {#if wert.art === 'stufe'}
      {#each [1, 2, 3, 4, 5] as s (s)}<span class="stufe" class:an={s <= wert.stufe}></span>{/each}
    {:else if wert.art === 'spanne'}
      <span class="spanne" style:left="{wert.von}%" style:width="{Math.max(2, wert.bis - wert.von)}%"></span>
    {:else}
      <span class="fuellung" style:width="{Math.max(0, Math.min(100, wert.wert))}%"></span>
    {/if}
  </span>
  <span class="text ziffern">
    {wertText(wert)}
    {#if wert.art === 'spanne'}<span class="unsichtbar">(geschätzte Spanne)</span>{/if}
  </span>
</div>

<style>
  /* Werte in Federschraffur (Stil „Zuchtbuch“): Balken und Stufen mit Tinte umrissen und schraffiert */
  .zeile {
    display: grid;
    grid-template-columns: minmax(8rem, auto) minmax(5rem, 1fr) minmax(6.5rem, auto);
    gap: var(--a3);
    align-items: center;
  }
  .name {
    color: var(--tinte-leise);
  }
  .balken {
    position: relative;
    display: flex;
    gap: 3px;
    height: 0.72rem;
  }
  .stufe {
    flex: 1;
    border: 1px solid rgb(42 31 22 / 0.55);
    border-radius: 1px;
    background: rgb(255 252 240 / 0.6);
  }
  .stufe.an {
    background:
      repeating-linear-gradient(-58deg, rgb(52 30 12 / 0.85) 0 1.1px, transparent 1.1px 3.1px),
      rgb(170 92 40 / 0.34);
  }
  .spanne,
  .fuellung {
    position: absolute;
    top: 0;
    bottom: 0;
  }
  .balken:has(.spanne),
  .balken:has(.fuellung) {
    border: 1px solid rgb(42 31 22 / 0.55);
    border-radius: 1px;
    background: rgb(255 252 240 / 0.6);
  }
  /* Spanne (Schätzung): nur schraffiert, ohne Lasur, damit sie sich vom gemessenen Wert unterscheidet */
  .spanne {
    background: repeating-linear-gradient(58deg, rgb(52 30 12 / 0.7) 0 1px, transparent 1px 4px);
    box-shadow: inset 0 0 0 1px rgb(52 30 12 / 0.35);
  }
  .fuellung {
    left: 0;
    background:
      repeating-linear-gradient(-58deg, rgb(52 30 12 / 0.85) 0 1.1px, transparent 1.1px 3.1px),
      rgb(170 92 40 / 0.34);
  }
  .text {
    font-weight: 700;
    font-variant-numeric: tabular-nums lining-nums;
  }
</style>
