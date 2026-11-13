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
  /* Balken in Federschraffur: gut grün lasiert, Überschuss ocker, Mangel rot und gegenläufig schraffiert
     (die Form unterscheidet, nicht nur die Farbe) */
  .balken {
    position: relative;
    height: 0.7rem;
    border: 1px solid rgb(42 31 22 / 0.55);
    background: rgb(255 252 240 / 0.6);
    overflow: hidden;
  }
  .fuellung {
    position: absolute;
    inset: 0 auto 0 0;
    background: repeating-linear-gradient(-58deg, rgb(30 45 12 / 0.8) 0 1.1px, transparent 1.1px 3.1px), rgb(90 130 50 / 0.42);
  }
  .fuellung.mangel {
    background: repeating-linear-gradient(58deg, rgb(110 20 10 / 0.85) 0 1.4px, transparent 1.4px 3.4px), rgb(190 70 50 / 0.4);
  }
  .fuellung.viel {
    background: repeating-linear-gradient(-58deg, rgb(80 55 10 / 0.8) 0 1.1px, transparent 1.1px 3.1px), rgb(220 170 70 / 0.5);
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
