<!--
  StueckBild: ein ausstellbares Stück des Trophäenzimmers (Trophäe oder Fundstück) außerhalb der Bühnenszene (Fenster,
  Leiste der Truhe, Ziehdarstellung) – das gemalte Bild bzw. der gezeichnete Platzhalter (raeume/trophaeen.ts,
  `stueckAnsicht`) in seiner Darstellungsgröße `stueckMass` mal `massstab` (1 = so groß wie im Raum). So bleiben die
  Größenverhältnisse überall gleich. Ein Platzhalter trägt den Haken `data-platzhalter`.
-->
<script lang="ts">
  import type { Besitzstueck } from '@drachen/kern';
  import Requisite from '../../buehne/Requisite.svelte';
  import { bildUrl } from '../../raeume/bildquellen.ts';
  import { stueckAnsicht, stueckMass } from '../../raeume/trophaeen.ts';

  interface Props {
    stueck: Besitzstueck;
    /** Anteil der Darstellungsgröße im Raum (1 = gleich groß). */
    massstab: number;
  }

  let { stueck, massstab }: Props = $props();
  const ansicht = $derived(stueckAnsicht(stueck, 'zimmer'));
  const mass = $derived(stueckMass(stueck));
  const breite = $derived(mass.b * massstab);
  const hoehe = $derived(mass.h * massstab);
</script>

<span class="stueck-bild" style:width="{breite}px" style:height="{hoehe}px" data-platzhalter={ansicht.platzhalter ? '' : undefined} aria-hidden="true">
  {#if ansicht.art === 'bild'}
    <img src={bildUrl(ansicht.bild)} alt="" draggable="false" />
  {:else}
    <Requisite requisit={ansicht.requisit} b={breite} h={hoehe} />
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
  .stueck-bild img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    filter: var(--schatten-etikett);
  }
</style>
