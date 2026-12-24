<!--
  Balken einer Wertanzeige in Federschraffur: fünf Stufen, Spanne oder Füllung. Er veranschaulicht nur; den Wert nennt
  der Text daneben (WertZeile, VergleichFenster). Mit `vergleich` trägt er eine Marke: das Artmaß als Strich, das
  Potenzial als Grenze, hinter der der Balken ausgegraut ist.
-->
<script lang="ts">
  import type { WertAnzeige } from '@drachen/kern';
  import type { WerteVergleich } from '../texte.ts';

  let { wert, vergleich = null }: { wert: WertAnzeige; vergleich?: { readonly art: WerteVergleich; readonly bezug: number } | null } = $props();
  const bezug = $derived(vergleich ? Math.max(0, Math.min(100, vergleich.bezug)) : 0);
</script>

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

<style>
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
</style>
