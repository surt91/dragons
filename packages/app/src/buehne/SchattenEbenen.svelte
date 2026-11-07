<!--
  Schatten-Ebenen eines Objekts (siehe raeume/ebenen.ts): multiplikativ unter dem Objekt, über allem dahinter.
  Schattenbild eines Ebenenpaars, weicher Kontaktschatten oder projizierte Silhouette (Maske = Objektbild).
-->
<script lang="ts">
  import { bildUrl } from '../raeume/bildquellen.ts';
  import type { SchattenLage } from '../raeume/ebenen.ts';

  interface Props {
    lagen: readonly SchattenLage[];
    /** Zeichenstufe der Schatten (unter dem Objekt). */
    z: number;
    /** URL der Silhouette für Schlagschatten. */
    maske?: string;
  }

  let { lagen, z, maske }: Props = $props();
  const maskeCss = $derived(maske ? `url("${maske}")` : undefined);
  const masse = (l: SchattenLage) => ({ links: l.rahmen.x0, oben: l.rahmen.y0, b: l.rahmen.x1 - l.rahmen.x0, h: l.rahmen.y1 - l.rahmen.y0 });
</script>

{#each lagen as l, i (i)}
  {@const m = masse(l)}
  {#if l.art === 'bild' && l.bild}
    <img
      class="schatten-ebene bild"
      src={bildUrl(l.bild)}
      alt=""
      draggable="false"
      style:left="{m.links}px"
      style:top="{m.oben}px"
      style:width="{m.b}px"
      style:height="{m.h}px"
      style:z-index={z}
      style:transform={l.gespiegelt ? 'scaleX(-1)' : undefined}
    />
  {:else if l.art === 'kontakt'}
    <div class="schatten-ebene kontakt" style:left="{m.links}px" style:top="{m.oben}px" style:width="{m.b}px" style:height="{m.h}px" style:z-index={z} style:--deckung={l.deckung}></div>
  {:else if l.art === 'schlag' && l.schlag && maske}
    <div
      class="schatten-ebene schlag"
      style:left="{m.links}px"
      style:top="{m.oben}px"
      style:width="{m.b}px"
      style:height="{m.h}px"
      style:z-index={z}
      style:transform-origin="{l.ursprung?.[0] ?? 0}px {l.ursprung?.[1] ?? 0}px"
      style:transform="skewX({l.schlag.scher}deg) scaleY({-l.schlag.stauchung})"
      style:filter="blur({l.schlag.weich}px)"
      style:opacity={l.deckung}
    >
      <div class="silhouette" class:gespiegelt={l.gespiegelt} style:mask-image={maskeCss} style:-webkit-mask-image={maskeCss}></div>
    </div>
  {/if}
{/each}

<style>
  .silhouette {
    position: absolute;
    inset: 0;
    background: rgb(70 40 16);
    mask-size: 100% 100%;
    -webkit-mask-size: 100% 100%;
    mask-repeat: no-repeat;
    -webkit-mask-repeat: no-repeat;
  }
  .silhouette.gespiegelt {
    transform: scaleX(-1);
  }
</style>
