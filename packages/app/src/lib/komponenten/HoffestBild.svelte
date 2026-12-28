<!--
  HoffestBild: die Festwiese des Gestüts mit eigenen Drachen darauf (ADR 0049). Kulisse, Plätze und Auswahl stehen in
  `raeume/hoffest.ts`.
  Haken: `data-hoffest-bild`; je Drache siehe `HoffestDrache.svelte`.
-->
<script lang="ts">
  import { spiel } from '../spiel.svelte.ts';
  import { ladeBedarfsbilder } from '../vorladen/laden.ts';
  import { bild } from '../../raeume/bilder.ts';
  import { bildUrl } from '../../raeume/bildquellen.ts';
  import { HOFFEST_BILD, hoffestDrachen } from '../../raeume/hoffest.ts';
  import HoffestDrache from './HoffestDrache.svelte';

  const kulisse = bild(HOFFEST_BILD);
  const gezeigt = $derived(hoffestDrachen(spiel.stand));

  $effect(() => {
    void ladeBedarfsbilder([HOFFEST_BILD]);
  });
</script>

<figure class="hoffest-bild" data-hoffest-bild style:aspect-ratio="{kulisse.breite} / {kulisse.hoehe}">
  <img src={bildUrl(HOFFEST_BILD)} alt="Festlich geschmückter Hof mit Gästen" draggable="false" />
  {#each gezeigt as g (g.id)}
    <HoffestDrache drachenId={g.id} platz={g.platz} {kulisse} />
  {/each}
</figure>

<style>
  .hoffest-bild {
    position: relative;
    margin: 0;
    width: 100%;
    overflow: hidden;
    border: 1px solid var(--rand);
    border-radius: var(--rund-klein);
    background: var(--pergament-tief);
  }
  .hoffest-bild > img {
    display: block;
    width: 100%;
    height: 100%;
    user-select: none;
  }
</style>
