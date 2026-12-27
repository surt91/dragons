<!--
  „Ausflug planen“ aus einem Fenster ohne Drachen (Wandkarte, leeres Abenteuerbuch): führt wie der Menüeintrag „Ausflug“
  zum Plan der Jahreszeit oder zur offenen Szene (`ausflugZiel`); ohne besonderen Tag gesperrt mit dem Grund des Kerns.
-->
<script lang="ts">
  import Aktionsknopf from './Aktionsknopf.svelte';
  import Piktogramm from './Piktogramm.svelte';
  import { ausflugZiel } from '../menue.ts';
  import { oberflaeche } from '../oberflaeche.svelte.ts';
  import { spiel } from '../spiel.svelte.ts';

  /** Klassen für den Knopf (z. B. „klein leise“); ohne Angabe die Haupthandlung. */
  let { art = '' }: { art?: string } = $props();
  const ziel = $derived(ausflugZiel(spiel.stand));
</script>

<span data-ausflug-planen>
  <Aktionsknopf {art} grund={'grund' in ziel ? ziel.grund : null} onclick={() => { if (!('grund' in ziel)) oberflaeche.gehe(ziel); }}>
    <Piktogramm name="karte" /> Ausflug planen
  </Aktionsknopf>
</span>
