<!--
  Pfeile „voriger / nächster Drache“ im Kopf des Steckbriefs (in der Box sind es Schilder, raeume/box.ts). Das Blättern
  baut das Fenster neu auf; `data-fokus-bleibt` sagt der Fensterschicht, dass der Fokus auf demselben Pfeil bleibt.
  Haken: `data-blaettern`.
-->
<script lang="ts">
  import { type Blaetterziel } from '../blaettern.ts';
  import { oberflaeche } from '../oberflaeche.svelte.ts';
  import Piktogramm from './Piktogramm.svelte';

  let { ziele }: { ziele: readonly Blaetterziel[] } = $props();
  const ZEICHEN = { voriger: 'pfeilLinks', naechster: 'pfeilRechts' } as const;
</script>

{#each ziele as z (z.richtung)}
  <button
    type="button"
    class="blaetterpfeil tippflaeche"
    title={z.text}
    aria-label={z.text}
    data-blaettern={z.richtung}
    data-fokus-bleibt="blaettern-{z.richtung}"
    onclick={() => oberflaeche.blaettereZu(z.drachenId)}
  ><Piktogramm name={ZEICHEN[z.richtung]} /></button>
{/each}

<style>
  .blaetterpfeil {
    display: grid;
    place-items: center;
    width: 2.1rem;
    height: 2.1rem;
    padding: 0;
    border: 1px solid var(--tinte-leise);
    border-radius: 50%;
    background: var(--papier-hell);
    color: var(--tinte);
    font-size: 1.1rem;
    cursor: var(--zeiger-benutzen);
  }
  .blaetterpfeil:hover {
    border-color: var(--tinte);
    box-shadow: 0 0 0 1px var(--tinte);
  }
  .blaetterpfeil:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }
</style>
