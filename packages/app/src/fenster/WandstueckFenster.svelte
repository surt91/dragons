<!--
  Ein Wandstück im Trophäenzimmer (ADR 0023): Einzelstück mit festem Platz an der Wand, seit wann es dort hängt. Was es
  gibt und wann es verdient ist, sagt der Kern (`wandstuecke`). Haken: `data-wandstueck`.
-->
<script lang="ts">
  import { type WandstueckId, wandstuecke } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { datumText } from '../lib/texte.ts';

  interface Props {
    id: WandstueckId;
    schliessen: () => void;
  }

  let { id, schliessen }: Props = $props();
  const w = $derived(wandstuecke(spiel.stand).find((x) => x.id === id));
</script>

<Fenster titel={w?.name ?? 'Wandstück'} untertitel={w?.seit != null ? `Seit ${datumText(w.seit)}` : undefined} art="pergament" breite="schmal" onschliessen={schliessen}>
  <div data-wandstueck={id}>
    {#if w && w.seit !== null}
      <p>{w.beschreibung}</p>
    {:else}
      <p class="leise">Hier hängt noch nichts.</p>
    {/if}
  </div>
  {#snippet fuss()}
    <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>
