<!-- Ei aus dem Renderer (Schalenfarbe und Muster aus den Genen), z. B. im Ei-Fenster. -->
<script lang="ts">
  import type { EiAussehen } from '@drachen/kern';
  import { eiBildUrl } from '../drachenbilder.ts';

  interface Props {
    ei: EiAussehen;
    hoehe?: number;
    alt?: string;
  }

  let { ei, hoehe = 120, alt = '' }: Props = $props();
  let url = $state<string | null>(null);

  $effect(() => {
    let aktuell = true;
    url = null;
    eiBildUrl(ei, hoehe).then((u) => {
      if (aktuell) url = u;
    }, () => {});
    return () => {
      aktuell = false;
    };
  });
</script>

<span class="eibild" style:height="{hoehe}px" data-bild={url ? 'fertig' : 'laedt'}>
  {#if url}<img src={url} {alt} style:max-height="{hoehe}px" />{:else}<span class="platz" aria-hidden="true"></span>{/if}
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
  .platz {
    width: 2.4rem;
    height: 3rem;
    border-radius: 50% 50% 46% 46% / 60% 60% 40% 40%;
    background: linear-gradient(160deg, var(--papier-hell), var(--pergament-tief));
  }
</style>
