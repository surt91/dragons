<!--
  Wertebalken: ein Attribut als Balken mit Zahl und Stufenname.
  Die Information steckt in Zahl und Text, der Balken ist nur Veranschaulichung.
-->
<script lang="ts">
  import { stufe } from '../format.ts';

  interface Props {
    name: string;
    wert: number;
    /** Exakte Zahl zeigen (später abhängig von Messgeräten, siehe attribute.md). */
    genau?: boolean;
  }

  let { name, wert, genau = true }: Props = $props();
  const s = $derived(stufe(wert));
</script>

<div class="wert">
  <span class="name">{name}</span>
  <span class="balken" aria-hidden="true">
    <span class="fuellung" style:width="{Math.max(0, Math.min(100, wert))}%" data-stufe={s.stufe}></span>
    {#each [20, 40, 60, 80] as marke (marke)}
      <span class="marke" style:left="{marke}%"></span>
    {/each}
  </span>
  <span class="zahl ziffern">
    {#if genau}<strong>{Math.round(wert)}</strong>{/if}
    <span class="stufe">{s.name}</span>
  </span>
</div>

<style>
  .wert {
    display: grid;
    grid-template-columns: minmax(7.5rem, auto) 1fr minmax(7.5rem, auto);
    align-items: center;
    gap: var(--a3);
  }
  .name {
    color: var(--tinte-leise);
  }
  .balken {
    position: relative;
    height: 0.8rem;
    border-radius: 999px;
    background: rgb(150 108 54 / 0.16);
    box-shadow: inset 0 1px 2px rgb(74 48 20 / 0.2);
    overflow: hidden;
  }
  .fuellung {
    position: absolute;
    inset: 0 auto 0 0;
    border-radius: inherit;
    background: linear-gradient(90deg, var(--glut-hell), var(--glut));
  }
  .marke {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    background: rgb(255 250 238 / 0.7);
  }
  .zahl {
    display: flex;
    gap: var(--a2);
    align-items: baseline;
  }
  .stufe {
    font-size: var(--groesse-klein);
    color: var(--tinte-leise);
  }
</style>
