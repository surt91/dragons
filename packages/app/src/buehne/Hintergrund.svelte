<!--
  Hintergrund eines Raums: ein Bild oder eine Folge von Kacheln (Ausschnitte, Panorama), in Bühnenpixeln.
  Wird auch für die Prioritätsmasken verwendet (derselbe Hintergrund, über die Figuren gelegt und zugeschnitten).
-->
<script lang="ts">
  import { bild as bildEintrag, kachelLagen } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import type { HintergrundBild } from '../raeume/typen.ts';

  interface Props {
    bild: HintergrundBild;
  }

  let { bild }: Props = $props();
  const lagen = $derived(
    kachelLagen(bild).map((k) => {
      const e = bildEintrag(k.bild);
      const fx = k.breite / (k.ausschnitt[2] - k.ausschnitt[0]);
      const fy = k.hoehe / (k.ausschnitt[3] - k.ausschnitt[1]);
      return { ...k, url: bildUrl(k.bild), b: e.breite * fx, h: e.hoehe * fy, links: -k.ausschnitt[0] * fx, oben: -k.ausschnitt[1] * fy };
    }),
  );
</script>

{#each lagen as k, i (i)}
  <div class="kachel" style:left="{k.x}px" style:width="{k.breite}px" style:height="{k.hoehe}px">
    <img src={k.url} alt="" draggable="false" style:width="{k.b}px" style:height="{k.h}px" style:left="{k.links}px" style:top="{k.oben}px" style:filter={k.filter} />
  </div>
{/each}

<style>
  .kachel {
    position: absolute;
    top: 0;
    overflow: hidden;
  }
  img {
    position: absolute;
    max-width: none;
    user-select: none;
  }
</style>
