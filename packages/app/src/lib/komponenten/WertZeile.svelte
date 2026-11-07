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
    height: 0.75rem;
  }
  .stufe {
    flex: 1;
    border-radius: 3px;
    background: rgb(150 108 54 / 0.18);
  }
  .stufe.an {
    background: linear-gradient(90deg, var(--glut-hell), var(--glut));
  }
  .spanne,
  .fuellung {
    position: absolute;
    top: 0;
    bottom: 0;
    border-radius: 999px;
  }
  .balken:has(.spanne),
  .balken:has(.fuellung) {
    border-radius: 999px;
    background: rgb(150 108 54 / 0.16);
  }
  .spanne {
    background: repeating-linear-gradient(135deg, var(--glut) 0 4px, var(--glut-hell) 4px 8px);
  }
  .fuellung {
    left: 0;
    background: linear-gradient(90deg, var(--glut-hell), var(--glut));
  }
  .text {
    font-weight: 650;
  }
</style>
