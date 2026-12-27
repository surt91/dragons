<!--
  Ein Foto aus dem Album (ADR 0063), aus seinem Rezept gemalt. Füllt die Breite des Elternelements.
  Haken: `data-foto-bild` (Kennung des Fotos), `data-bild` (Stand des Auftrags).
-->
<script lang="ts">
  import type { FotoAnsicht } from '@drachen/kern';
  import { bildAuftrag } from '../bild-auftrag.svelte.ts';
  import { FORMATE, ladeFotoset, maleFoto } from '../foto.ts';
  import BildFehler from './BildFehler.svelte';

  let { ansicht, skala = 1 }: { ansicht: FotoAnsicht; /** Auflösung gegenüber dem vollen Foto. */ skala?: number } = $props();

  const e = $derived(ansicht.foto.einstellung);
  const mass = $derived(FORMATE[e.format]);
  let leinwand = $state<HTMLCanvasElement | null>(null);
  const set = bildAuftrag(() => {
    const a = ansicht;
    return { laden: () => ladeFotoset(a.aussehen, a.foto.einstellung.pose, a.foto.ort, a.foto.woche) };
  });
  $effect(() => {
    if (leinwand && set.wert?.pose === e.pose) maleFoto(leinwand, set.wert, e, skala);
  });
</script>

<span class="foto-abzug" role="img" aria-label="Foto von {ansicht.name}: {ansicht.ort}" style:aspect-ratio="{mass.breite} / {mass.hoehe}" data-foto-bild={ansicht.foto.id} data-bild={set.stand}>
  {#if set.stand === 'fehler'}<BildFehler meldung={set.meldung} />{:else}
    <canvas bind:this={leinwand} aria-hidden="true"></canvas>
  {/if}
</span>

<style>
  .foto-abzug {
    display: block;
    max-width: 100%;
    max-height: 100%;
    background: var(--tinte-hauch);
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
</style>
