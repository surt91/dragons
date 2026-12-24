<!--
  Auswahl eines Szenarios beim Gründen (ADR 0056): je Szenario Lage, Ziel und Frist. Alles kommt aus dem Kern
  (`szenarioKarten`). Haken: `data-szenario-wahl` (Kennung).
-->
<script lang="ts">
  import { SZENARIO_STUFEN, type SzenarioId, szenarioKarten } from '@drachen/kern';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { anzahl } from '../raeume/hilfen.ts';

  let { gewaehlt = $bindable() }: { gewaehlt: SzenarioId } = $props();
</script>

<div class="szenario-karten" role="radiogroup" aria-label="Szenario">
  {#each szenarioKarten() as k (k.id)}
    <label class="szenario-karte" class:szenario-gewaehlt={gewaehlt === k.id}>
      <input type="radio" name="szenario" value={k.id} checked={gewaehlt === k.id} onchange={() => (gewaehlt = k.id)} data-szenario-wahl={k.id} />
      <span class="szenario-inhalt">
        <span class="szenario-kopf"><strong>{k.name}</strong> <span class="abzeichen">{SZENARIO_STUFEN[k.stufe]}</span></span>
        <span class="klein">{k.lage}</span>
        <span><Piktogramm name="stern" /> {k.ziel}</span>
        <span class="klein"><Piktogramm name="uhr" /> {anzahl(k.jahre, 'Jahr', 'Jahre')} Zeit</span>
      </span>
    </label>
  {/each}
</div>

<style>
  .szenario-karten {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(22rem, 1fr));
    gap: 0.6rem;
  }
  .szenario-karte {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.7rem;
    align-items: start;
    padding: 0.6rem 0.8rem;
    border: 2px solid var(--tinte-hauch);
    border-radius: 6px;
    cursor: var(--zeiger-benutzen);
  }
  .szenario-karte.szenario-gewaehlt {
    border-color: var(--rote-tinte);
    background: var(--wasch);
  }
  .szenario-inhalt {
    display: grid;
    gap: 0.25rem;
  }
  .szenario-kopf {
    display: flex;
    gap: 0.5rem;
    align-items: baseline;
    justify-content: space-between;
  }
</style>
