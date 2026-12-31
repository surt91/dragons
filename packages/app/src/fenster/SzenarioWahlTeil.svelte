<!--
  Auswahl eines Szenarios beim Gründen (ADR 0056): je Szenario Lage, Ziel und Frist. Alles kommt aus dem Kern
  (`szenarioKarten`). Haken: `data-szenario-wahl` (Kennung).
-->
<script lang="ts">
  import { SZENARIO_STUFEN, type SzenarioId, szenarioKarten } from '@drachen/kern';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { anzahl } from '../raeume/hilfen.ts';
  import { szenariobild } from '../raeume/reisebilder.ts';

  let { gewaehlt = $bindable() }: { gewaehlt: SzenarioId } = $props();
</script>

<div class="szenario-karten" role="radiogroup" aria-label="Szenario">
  {#each szenarioKarten() as k (k.id)}
    {@const bild = szenariobild(k.id)}
    <label class="szenario-karte" class:szenario-gewaehlt={gewaehlt === k.id}>
      <input type="radio" name="szenario" value={k.id} checked={gewaehlt === k.id} onchange={() => (gewaehlt = k.id)} data-szenario-wahl={k.id} />
      {#if bild}<img class="szenario-bild" data-szenariobild={bild} src={bildUrl(bild)} alt="" draggable="false" />{/if}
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
  .szenario-karte:has(.szenario-bild) {
    grid-template-columns: auto 9rem 1fr;
  }
  .szenario-bild {
    width: 100%;
    aspect-ratio: 3 / 2;
    border-radius: 4px;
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
