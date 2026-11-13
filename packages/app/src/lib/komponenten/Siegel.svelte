<!--
  Wachssiegel mit Bändern (Urkunden, Briefe): kolorierte Federzeichnung eines Siegels mit Drachenkopf als Prägung,
  ohne Text (generiert, Herkunft in stil/papier/siegel-*.json). Die Farbe folgt dem Anlass: rot für Verband und
  Festkomitee, gold für Ehrungen. Ohne Bänder zeigt es nur den Wachstropfen.
-->
<script lang="ts">
  import siegelRot from '../../stil/papier/siegel-rot.webp';
  import siegelGold from '../../stil/papier/siegel-gold.webp';

  let { groesse = '5rem', farbe = 'rot', baender = true }: { groesse?: string; farbe?: 'rot' | 'gold'; baender?: boolean } = $props();
</script>

<span class="siegel" class:ohne-baender={!baender} style:width={groesse} aria-hidden="true">
  <img src={farbe === 'gold' ? siegelGold : siegelRot} alt="" draggable="false" />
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
