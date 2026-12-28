<!--
  Ein Wandstück im Trophäenzimmer (ADR 0023): Einzelstück mit festem Platz an der Wand, seit wann es dort hängt. Was es
  gibt und wann es verdient ist, sagt der Kern (`wandstuecke`). Gründungs- und Meisterurkunde zeigen jeweils das ganze
  Urkundenblatt, die übrigen ihr Bild groß mit dem Anlass. Fehlt das Bild noch, steht nur der Text da. Haken:
  `data-wandstueck`.
-->
<script lang="ts">
  import { type WandstueckId, aufnahmen, meisterurkundeVon, sprichSzene, urkundeVon, wandstuecke } from '@drachen/kern';
  import Gruendungsurkunde from '../lib/komponenten/Gruendungsurkunde.svelte';
  import Meisterurkunde from '../lib/komponenten/Meisterurkunde.svelte';
  import Fenster from './Fenster.svelte';
  import { gibtBild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import type { BildId } from '../raeume/typen.ts';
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
    schildUndSchwert: 'schmal',
    standardtreue: 'schmal',
  } as const satisfies Record<WandstueckId, 'schmal' | 'mittel'>;

  let { id, schliessen }: Props = $props();
  const w = $derived(wandstuecke(spiel.stand).find((x) => x.id === id));
  const meister = $derived(id === 'meisterurkunde' ? meisterurkundeVon(spiel.stand) : null);
  const bildId = $derived(`trophaeenzimmer/wandstueck-${id}` as BildId);
</script>

<Fenster titel={w?.name ?? 'Wandstück'} untertitel={w?.seit != null ? `Seit ${datumText(w.seit)}` : undefined} art="pergament" breite={BREITE[id]} aufnahmen={w && w.seit !== null ? aufnahmen(sprichSzene(w.beschreibung)) : undefined} onschliessen={schliessen}>
  <div data-wandstueck={id}>
    {#if !w || w.seit === null}
      <p class="leise">Hier hängt noch nichts.</p>
    {:else if id === 'gruendungsurkunde'}
      <Gruendungsurkunde {...urkundeVon(spiel.stand)} />
    {:else if id === 'meisterurkunde' && meister}
      <Meisterurkunde {...meister} />
    {:else}
      {#if gibtBild(bildId)}
        <img class="wandstueck-bild" src={bildUrl(bildId)} alt={w.name} draggable="false" />
      {/if}
      <p>{w.beschreibung}</p>
      {#if w.anlass}<p class="leise">{w.anlass}</p>{/if}
    {/if}
  </div>
  {#snippet fuss()}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .wandstueck-bild {
    display: block;
    max-width: 100%;
    max-height: 22rem;
    margin: 0 auto var(--a2);
  }
</style>
