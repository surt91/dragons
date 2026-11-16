<!--
  Ein Wandstück im Trophäenzimmer (ADR 0023): Einzelstück mit festem Platz an der Wand, seit wann es dort hängt. Was es
  gibt und wann es verdient ist, sagt der Kern (`wandstuecke`). Die Gründungsurkunde (ADR 0031) zeigt das ganze Blatt,
  die übrigen ihre Beschreibung. Haken: `data-wandstueck`.
-->
<script lang="ts">
  import { type WandstueckId, urkundeVon, wandstuecke } from '@drachen/kern';
  import Gruendungsurkunde from '../lib/komponenten/Gruendungsurkunde.svelte';
  import Fenster from './Fenster.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { datumText } from '../lib/texte.ts';

  interface Props {
    id: WandstueckId;
    schliessen: () => void;
  }

  /** Was das Fenster je Wandstück zeigt: das Blatt der Gründungsurkunde oder die Beschreibung. */
  const INHALT = {
    meisterurkunde: { urkunde: false, breite: 'schmal' },
    gruendungsurkunde: { urkunde: true, breite: 'mittel' },
  } as const satisfies Record<WandstueckId, { readonly urkunde: boolean; readonly breite: 'schmal' | 'mittel' }>;

  let { id, schliessen }: Props = $props();
  const w = $derived(wandstuecke(spiel.stand).find((x) => x.id === id));
  const inhalt = $derived(INHALT[id]);
</script>

<Fenster titel={w?.name ?? 'Wandstück'} untertitel={w?.seit != null ? `Seit ${datumText(w.seit)}` : undefined} art="pergament" breite={inhalt.breite} onschliessen={schliessen}>
  <div data-wandstueck={id}>
    {#if !w || w.seit === null}
      <p class="leise">Hier hängt noch nichts.</p>
    {:else if inhalt.urkunde}
      <Gruendungsurkunde {...urkundeVon(spiel.stand)} />
    {:else}
      <p>{w.beschreibung}</p>
    {/if}
  </div>
  {#snippet fuss()}
    <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>
