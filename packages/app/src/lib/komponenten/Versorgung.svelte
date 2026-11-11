<!--
  Versorgungsanzeige eines Plans: Deckung je Nährstoff (Text + Balken) und Kosten je Woche.
-->
<script lang="ts">
  import type { Versorgung } from '@drachen/kern';
  import Info from './Info.svelte';
  import { NAEHRSTOFFE, deckungText, formatAnteil, formatEins } from '../texte.ts';

  interface Props {
    versorgung: Versorgung;
    /** Info-Zeichen zur Versorgung zeigen (je Fenster nur beim ersten Vorkommen). */
    info?: boolean;
  }

  let { versorgung, info = false }: Props = $props();
</script>

<div class="versorgung">
  {#each NAEHRSTOFFE as n (n.id)}
    {@const d = versorgung.deckung[n.id]}
    <div class="naehrstoff">
      <span class="name">{n.name}</span>
      <span class="balken" aria-hidden="true">
        <span class="fuellung" class:mangel={d < 0.8} class:viel={d > 1.5} style:width="{Math.min(100, (d / 2) * 100)}%"></span>
        <span class="bedarf"></span>
      </span>
      <span class="wert ziffern">{formatAnteil(d)} · {deckungText(d)}</span>
    </div>
  {/each}
  <p class="leise klein">
    Versorgung {formatAnteil(versorgung.gesamt)}{#if info}<Info von="versorgung" />{/if} · {formatEins(versorgung.kosten)} Gold je Woche
  </p>
</div>

<style>
  .versorgung {
    display: grid;
    gap: var(--a1);
  }
  .naehrstoff {
    display: grid;
    grid-template-columns: 7.5rem 1fr 9.5rem;
    gap: var(--a2);
    align-items: center;
    font-size: var(--groesse-klein);
  }
  .name {
    color: var(--tinte-leise);
  }
  .balken {
    position: relative;
    height: 0.7rem;
    border-radius: 999px;
    background: rgb(150 108 54 / 0.15);
    overflow: hidden;
  }
  .fuellung {
    position: absolute;
    inset: 0 auto 0 0;
    background: var(--moos);
  }
  .fuellung.mangel {
    background: repeating-linear-gradient(135deg, var(--fehler) 0 4px, #c9614f 4px 8px);
  }
  .fuellung.viel {
    background: var(--gold);
  }
  .bedarf {
    position: absolute;
    left: 50%;
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--tinte);
  }
  .wert {
    font-weight: 600;
  }
  p {
    margin: var(--a1) 0 0;
  }
</style>
