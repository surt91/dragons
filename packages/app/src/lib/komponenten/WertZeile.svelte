<!--
  Eine Wertanzeige aus dem Kern: fünf Stufen, Spanne (Wissenschaftler) oder exakt (Gerät).
  Die Information steckt im Text; der Balken veranschaulicht nur.
  Mit `vergleich` trägt der Balken (WertBalken) eine Marke. Der Text zeigt dann den Vergleich (`vergleichText`).
-->
<script lang="ts">
  import type { WertAnzeige } from '@drachen/kern';
  import { type WerteVergleich, vergleichText, wertText } from '../texte.ts';
  import WertBalken from './WertBalken.svelte';

  interface Props {
    name: string;
    wert: WertAnzeige;
    /** Vergleichswert (0–100) und seine Art; ohne bleibt die Zeile wie gewohnt. */
    vergleich?: { readonly art: WerteVergleich; readonly bezug: number } | null;
  }

  let { name, wert, vergleich = null }: Props = $props();
  const VERGLEICH_NAME = { art: 'Artmaß', potenzial: 'Potenzial' } as const satisfies Readonly<Record<WerteVergleich, string>>;
</script>

<div class="zeile" data-wertzeile data-vergleich={vergleich?.art}>
  <span class="name">{name}</span>
  <WertBalken {wert} {vergleich} />
  <span class="text ziffern">
    {vergleich ? vergleichText(wert, vergleich.bezug, vergleich.art) : wertText(wert)}
    {#if wert.art === 'spanne'}<span class="unsichtbar">(geschätzte Spanne)</span>{/if}
    {#if vergleich}<span class="unsichtbar">({VERGLEICH_NAME[vergleich.art]} {vergleich.bezug})</span>{/if}
  </span>
</div>

<style>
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
  .text {
    font-weight: 700;
    font-variant-numeric: tabular-nums lining-nums;
  }
  /* Smartphone quer (ADR 0066) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .zeile {
      grid-template-columns: minmax(6rem, auto) minmax(3rem, 1fr) minmax(2rem, auto);
    }
  }
</style>
