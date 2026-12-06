<!--
  Ein Wandstück im Trophäenzimmer (ADR 0023): Einzelstück mit festem Platz an der Wand, seit wann es dort hängt. Was es
  gibt und wann es verdient ist, sagt der Kern (`wandstuecke`). Gründungs- und Meisterurkunde zeigen jeweils das ganze
  Urkundenblatt. Haken: `data-wandstueck`.
-->
<script lang="ts">
  import { type WandstueckId, meisterurkundeVon, urkundeVon, wandstuecke } from '@drachen/kern';
  import Gruendungsurkunde from '../lib/komponenten/Gruendungsurkunde.svelte';
  import Meisterurkunde from '../lib/komponenten/Meisterurkunde.svelte';
  import Fenster from './Fenster.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { datumText } from '../lib/texte.ts';

  interface Props {
    id: WandstueckId;
    schliessen: () => void;
  }

  /** Fensterbreite je Wandstück (vollständig über `WandstueckId`). */
  const BREITE = {
    meisterurkunde: 'mittel',
    gruendungsurkunde: 'mittel',
  } as const satisfies Record<WandstueckId, 'schmal' | 'mittel'>;

  let { id, schliessen }: Props = $props();
  const w = $derived(wandstuecke(spiel.stand).find((x) => x.id === id));
  const meister = $derived(id === 'meisterurkunde' ? meisterurkundeVon(spiel.stand) : null);
</script>

<Fenster titel={w?.name ?? 'Wandstück'} untertitel={w?.seit != null ? `Seit ${datumText(w.seit)}` : undefined} art="pergament" breite={BREITE[id]} onschliessen={schliessen}>
  <div data-wandstueck={id}>
    {#if !w || w.seit === null}
      <p class="leise">Hier hängt noch nichts.</p>
    {:else if id === 'gruendungsurkunde'}
      <Gruendungsurkunde {...urkundeVon(spiel.stand)} />
    {:else if id === 'meisterurkunde' && meister}
      <Meisterurkunde {...meister} />
    {:else}
      <p>{w.beschreibung}</p>
    {/if}
  </div>
  {#snippet fuss()}
    <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>
