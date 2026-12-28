<!--
  Lädt das Fenster der vorbereiteten Spielstände nach (App-Regel 9). In der veröffentlichten Fassung fehlt es; dort führt
  auch kein Weg hierher (App.svelte, Menü).
-->
<script lang="ts">
  import { entwicklerteile } from '../lib/entwicklerhilfen.ts';

  let { schliessen }: { schliessen: () => void } = $props();
</script>

{#if entwicklerteile}
  {#await entwicklerteile.spielstaende() then m}<m.default {schliessen} />{/await}
{/if}
