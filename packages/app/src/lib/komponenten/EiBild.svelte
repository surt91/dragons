<!-- Ei aus dem Renderer (Schalenfarbe und Muster aus den Genen), z. B. im Ei-Fenster. Ohne Grafik bleibt der Umriss gestrichelt (`data-bild="fehler"`). -->
<script lang="ts">
  import type { EiAussehen } from '@drachen/kern';
  import { eiBildUrl } from '../drachenbilder.ts';
  import { grafik } from '../grafik.ts';

  interface Props {
    ei: EiAussehen;
    hoehe?: number;
    alt?: string;
  }

  let { ei, hoehe = 120, alt = '' }: Props = $props();
  let url = $state<string | null>(null);
  let fehler = $state(false);

  $effect(() => {
    void grafik.versuch;
    let aktuell = true;
    url = null;
    fehler = false;
    eiBildUrl(ei, hoehe).then((u) => {
      if (aktuell) url = u;
    }, () => {
      if (aktuell) fehler = true;
    });
    return () => {
      aktuell = false;
    };
  });
</script>

<span class="eibild" class:fehler style:height="{hoehe}px" data-bild={url ? 'fertig' : fehler ? 'fehler' : 'laedt'}>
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
  .fehler .platz {
    border: 1px dashed var(--fehler);
    background: none;
  }
  .platz {
    width: 2.4rem;
    height: 3rem;
    border-radius: 50% 50% 46% 46% / 60% 60% 40% 40%;
    background: linear-gradient(160deg, var(--papier-hell), var(--pergament-tief));
  }
</style>
