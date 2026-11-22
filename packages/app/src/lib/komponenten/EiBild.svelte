<!-- Ei aus dem Renderer (Schalenfarbe und Muster aus den Genen), z. B. im Ei-Fenster. Ohne Grafik bleibt der Umriss gestrichelt (`data-bild="fehler"`). -->
<script lang="ts">
  import type { EiAussehen } from '@drachen/kern';
  import { bildAuftrag } from '../bild-auftrag.svelte.ts';
  import { eiBildUrl } from '../drachenbilder.ts';
  import BildFehler from './BildFehler.svelte';

  interface Props {
    ei: EiAussehen;
    hoehe?: number;
    alt?: string;
  }

  let { ei, hoehe = 120, alt = '' }: Props = $props();
  const auftrag = bildAuftrag(() => ({ laden: () => eiBildUrl(ei, hoehe) }));
</script>

<span class="eibild" style:height="{hoehe}px" data-bild={auftrag.stand}>
  {#if auftrag.wert}<img src={auftrag.wert} {alt} style:max-height="{hoehe}px" />
  {:else if auftrag.stand === 'fehler'}<span class="platz-fehler"><BildFehler form="umriss" /></span>
  {:else}<span class="platz" aria-hidden="true"></span>{/if}
</span>

<style>
  .eibild {
    display: inline-grid;
    place-items: end center;
    min-width: 3rem;
  }
  img {
    height: auto;
    filter: drop-shadow(2px 4px 4px rgb(60 30 0 / 0.35));
  }
  .platz,
  .platz-fehler {
    width: 2.4rem;
    height: 3rem;
  }
  .platz {
    border-radius: 50% 50% 46% 46% / 60% 60% 40% 40%;
    background: linear-gradient(160deg, var(--papier-hell), var(--pergament-tief));
  }
</style>
