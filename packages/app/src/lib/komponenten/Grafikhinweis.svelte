<!--
  Grafikhinweis: Lassen sich Drachen und Eier nicht malen (kein WebGL, oder der Kontext kam nicht zurück; lib/grafik.ts),
  steht ein Zettel mit dem Zustand und „Erneut versuchen“ im Stapel der Meldungen (dort, wo er nichts Bedienbares
  verdeckt). Er bleibt, bis die Grafik wieder da ist; das Spiel ist darunter bedienbar. Während eines kurzen Verlusts
  (`unterbrochen`) schweigt er: Die Bilder zeigen „wird gemalt …“.
-->
<script lang="ts">
  import Info from './Info.svelte';
  import Piktogramm from './Piktogramm.svelte';
  import { grafik, grafikErneutVersuchen } from '../grafik.ts';
</script>

{#if grafik.zustand === 'fehlt'}
  <div class="grafikhinweis" role="status" data-grafikhinweis>
    <Piktogramm name="warnung" />
    <p>Die Drachenbilder lassen sich gerade nicht <span class="zusammen">malen<Info von="drachenbilder" />.</span></p>
    <button type="button" class="knopf leise" onclick={grafikErneutVersuchen}>Erneut versuchen</button>
  </div>
{/if}

<style>
  /* Zettel wie eine Meldung (Tintenlinie links in der Fehlerfarbe); Klicks gehen wie dort durch, außer auf Knöpfe */
  .grafikhinweis {
    display: flex;
    gap: var(--a3);
    align-items: center;
    padding: var(--a2) var(--a3) var(--a2) var(--a4);
    background: var(--papier-hell) var(--koernung);
    border-left: 4px double var(--fehler);
    box-shadow: var(--schatten-hoch);
  }
  .grafikhinweis > :global(svg) {
    flex: none;
    color: var(--fehler);
  }
  .grafikhinweis :global(button) {
    pointer-events: auto;
  }
  p {
    margin: 0;
  }
  /* das Info-Zeichen bricht nicht allein in eine neue Zeile */
  .zusammen {
    white-space: nowrap;
  }
  .knopf {
    flex: none;
  }
</style>
