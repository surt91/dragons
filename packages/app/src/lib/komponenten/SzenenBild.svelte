<!--
  SzenenBild (ADR 0032): 3:2-Ausflugskulisse mit dem eigenen Drachen als Papierfigur davor.
  Die Kulisse ist ein Bedarfsbild (`vorladen: 'bedarf'`) und wird beim Öffnen gezielt nachgeladen.
  Haken: `data-szenenbild` (Manifest-Schlüssel der Kulisse).
-->
<script lang="ts">
  import type { Aussehen } from '@drachen/kern';
  import { ladeBedarfsbilder } from '../vorladen/laden.ts';
  import { bildUrl } from '../../raeume/bildquellen.ts';
  import type { BildId } from '../../raeume/typen.ts';
  import DrachenBild from './DrachenBild.svelte';

  interface Props {
    bildId: BildId;
    aussehen: Aussehen;
    alt: string;
    /** Größe relativ zum erwachsenen Tier (0–1); Jungtiere stehen kleiner vor der Kulisse. */
    skala?: number;
  }

  let { bildId, aussehen, alt, skala = 1 }: Props = $props();

  $effect(() => {
    void ladeBedarfsbilder([bildId]);
  });
</script>

<figure class="szenenbild" data-szenenbild={bildId}>
  <img class="kulisse" src={bildUrl(bildId)} alt="" draggable="false" />
  <div class="figur" style:--skala={Math.max(0.65, Math.min(1, skala))}>
    <DrachenBild {aussehen} {alt} breite={320} hoehe={240} grund="keiner" bodenschatten={true} />
  </div>
</figure>

<style>
  .szenenbild {
    position: relative;
    margin: 0;
    width: 100%;
    aspect-ratio: 3 / 2;
    overflow: hidden;
    border: 1px solid var(--rand);
    border-radius: var(--rund-klein);
    background: var(--pergament-tief);
    box-shadow: 0 2px 8px rgb(60 40 15 / 0.16);
  }
  .kulisse {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    user-select: none;
  }
  .figur {
    position: absolute;
    left: 6%;
    bottom: 2%;
    width: calc(44% * var(--skala, 1));
    pointer-events: none;
    filter: drop-shadow(0 3px 4px rgb(45 32 16 / 0.3));
  }
</style>
