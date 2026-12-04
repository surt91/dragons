<!--
  Eine Wertanzeige aus dem Kern: fünf Stufen, Spanne (Wissenschaftler) oder exakt (Gerät).
  Die Information steckt im Text; der Balken veranschaulicht nur.
  Mit `vergleich` trägt der Balken eine Marke: das Artmaß als Strich, das Potenzial als Grenze, hinter der
  der Balken ausgegraut ist. Der Text zeigt dann den Vergleich (`vergleichText`).
-->
<script lang="ts">
  import type { WertAnzeige } from '@drachen/kern';
  import { type WerteVergleich, vergleichText, wertText } from '../texte.ts';

  interface Props {
    name: string;
    wert: WertAnzeige;
    /** Vergleichswert (0–100) und seine Art; ohne bleibt die Zeile wie gewohnt. */
    vergleich?: { readonly art: WerteVergleich; readonly bezug: number } | null;
  }

  let { name, wert, vergleich = null }: Props = $props();
  const VERGLEICH_NAME = { art: 'Artmaß', potenzial: 'Potenzial' } as const satisfies Readonly<Record<WerteVergleich, string>>;
  const bezug = $derived(vergleich ? Math.max(0, Math.min(100, vergleich.bezug)) : 0);
</script>

<div class="zeile" data-wertzeile data-vergleich={vergleich?.art}>
  <span class="name">{name}</span>
  <span class="balken" aria-hidden="true">
    {#if wert.art === 'stufe'}
      {#each [1, 2, 3, 4, 5] as s (s)}<span class="stufe" class:an={s <= wert.stufe}></span>{/each}
    {:else if wert.art === 'spanne'}
      <span class="spanne" style:left="{wert.von}%" style:width="{Math.max(2, wert.bis - wert.von)}%"></span>
    {:else}
      <span class="fuellung" style:width="{Math.max(0, Math.min(100, wert.wert))}%"></span>
    {/if}
    {#if vergleich?.art === 'potenzial'}
      <span class="jenseits" style:left="{bezug}%"></span>
    {/if}
    {#if vergleich}<span class="marke marke-{vergleich.art}" style:left="{bezug}%"></span>{/if}
  </span>
  <span class="text ziffern">
    {vergleich ? vergleichText(wert, vergleich.bezug, vergleich.art) : wertText(wert)}
    {#if wert.art === 'spanne'}<span class="unsichtbar">(geschätzte Spanne)</span>{/if}
    {#if vergleich}<span class="unsichtbar">({VERGLEICH_NAME[vergleich.art]} {vergleich.bezug})</span>{/if}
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
  /* In einem Wertraster (Steckbrief) teilen sich alle Zeilen die Spalten, damit die Balken bündig stehen */
  :global(.wertraster) > .zeile {
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
  }
  :global(.wertraster) > .zeile .text {
    text-align: right;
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
  /* Vergleich: Strich für das Artmaß, für das Potenzial eine Grenze mit ausgegrautem Rest dahinter */
  .marke {
    position: absolute;
    top: -0.2rem;
    bottom: -0.2rem;
    width: 2px;
    margin-left: -1px;
    background: var(--tinte);
  }
  .marke-potenzial {
    width: 3px;
    margin-left: -1.5px;
  }
  .jenseits {
    position: absolute;
    top: 0;
    bottom: 0;
    right: 0;
    background: color-mix(in srgb, var(--tinte) 28%, transparent);
  }
  .text {
    font-weight: 700;
    font-variant-numeric: tabular-nums lining-nums;
  }
</style>
