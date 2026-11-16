<!--
  Wachssiegel mit Bändern (Urkunden, Briefe): kolorierte Federzeichnung eines Siegels mit Prägung, ohne Text
  (generiert, Herkunft in stil/papier/siegel-*.json). Die Farbe folgt dem Anlass: rot für Verband und Festkomitee, gold
  für Ehrungen; Briefe eines Rivalen tragen das Siegel seines Gestüts (`siegel.ts`, ADR 0027). Ohne Bänder zeigt es nur
  den Wachstropfen.
-->
<script lang="ts">
  import { type SiegelName, siegelUrl } from './siegel.ts';

  let { groesse = '5rem', farbe = 'rot', siegel, baender = true }: {
    groesse?: string;
    farbe?: 'rot' | 'gold';
    /** Ein bestimmtes Siegel (z. B. das eines Rivalen); geht vor `farbe`. */
    siegel?: SiegelName;
    baender?: boolean;
  } = $props();
  const name = $derived<SiegelName>(siegel ?? `siegel-${farbe}`);
</script>

<span class="siegel" class:ohne-baender={!baender} style:width={groesse} aria-hidden="true" data-siegel={name}>
  <img src={siegelUrl(name)} alt="" draggable="false" />
</span>

<style>
  .siegel {
    display: block;
    flex: none;
    filter: drop-shadow(0 1px 1.5px rgb(40 10 0 / 0.4));
  }
  img {
    display: block;
    width: 100%;
    height: auto;
    user-select: none;
  }
  /* nur der Wachstropfen: oberer, quadratischer Teil des Bildes */
  .ohne-baender img {
    aspect-ratio: 1 / 0.9;
    object-fit: cover;
    object-position: 50% 0;
  }
</style>
