<!--
  StueckBild: ein ausstellbares Stück des Trophäenzimmers (Trophäe oder Fundstück) in Fenstern – das gemalte Bild bzw.
  der gezeichnete Platzhalter (raeume/trophaeen.ts, `stueckAnsicht`), eingepasst in `breite` × `hoehe` und unten
  ausgerichtet. Ein Platzhalter trägt den Haken `data-platzhalter`.
-->
<script lang="ts">
  import type { Besitzstueck } from '@drachen/kern';
  import Requisite from '../../buehne/Requisite.svelte';
  import { bildUrl } from '../../raeume/bildquellen.ts';
  import { stueckAnsicht } from '../../raeume/trophaeen.ts';

  interface Props {
    stueck: Besitzstueck;
    breite: number;
    hoehe: number;
  }

  let { stueck, breite, hoehe }: Props = $props();
  const ansicht = $derived(stueckAnsicht(stueck));
</script>

<span class="stueck-bild" style:width="{breite}px" style:height="{hoehe}px" data-platzhalter={ansicht.platzhalter ? '' : undefined} aria-hidden="true">
  {#if ansicht.art === 'bild'}
    <img src={bildUrl(ansicht.bild)} alt="" draggable="false" />
  {:else}
    <Requisite requisit={ansicht.requisit} b={breite * 0.8} h={hoehe * 0.9} />
  {/if}
</span>

<style>
  .stueck-bild {
    display: inline-flex;
    align-items: flex-end;
    justify-content: center;
    flex: none;
  }
  /* Platzhalter dezent markiert wie auf der Bühne: gestrichelter Fuß */
  .stueck-bild[data-platzhalter] {
    border-bottom: 2px dashed var(--tinte-leise);
  }
  img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    filter: var(--schatten-etikett);
  }
</style>
