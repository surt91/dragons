<!-- Archivregal im Labor: Stammbaum eines Drachen über drei Generationen, mit Inzucht. -->
<script lang="ts">
  import { type Drache, eigeneDrachen, sichtbareInfo } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { kurzname } from '../raeume/hilfen.ts';
  import { formatAnteil } from '../lib/texte.ts';

  interface Props {
    drachenId?: string;
    schliessen: () => void;
  }

  let { drachenId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const alle = $derived<Drache[]>([...eigeneDrachen(s), ...Object.values(s.drachen).filter((d) => d.status === 'verkauft' || d.status === 'verabschiedet')]);
  let wahl = $state<string | undefined>(undefined);
  const id = $derived(wahl ?? drachenId ?? alle[0]?.id);
  const info = $derived(id && s.drachen[id] ? sichtbareInfo(s, id) : undefined);
</script>

<Fenster art="buch" breite="breit" titel="Archiv: Stammbäume" onschliessen={schliessen}>
  <label class="feld"><span>Drache</span>
    <select value={id} onchange={(e) => (wahl = e.currentTarget.value)}>
      {#each alle as d (d.id)}<option value={d.id}>{kurzname(d)}{d.status === 'verkauft' ? ' (verkauft)' : d.status === 'verabschiedet' ? ' (Ahnengalerie)' : ''}</option>{/each}
    </select>
  </label>
  {#if info}
    <div class="baum">
      <div class="knoten selbst">{info.name}<span class="rolle">{info.art}</span></div>
      {#each [info.eltern.mutter, info.eltern.vater] as e, i (i)}
        <button type="button" class="knoten elter" style:grid-row="{i * 2 + 1} / span 2" disabled={!e} onclick={() => e && (wahl = e.id)}>
          <span class="rolle">{i === 0 ? 'Mutter' : 'Vater'}</span>{e?.name ?? 'unbekannt (Gründer)'}
        </button>
      {/each}
      {#each info.grosseltern as g, i (i)}
        <button type="button" class="knoten grosselter" style:grid-row={i + 1} disabled={!g} onclick={() => g && (wahl = g.id)}>
          <span class="rolle">{['Mutter der Mutter', 'Vater der Mutter', 'Mutter des Vaters', 'Vater des Vaters'][i]}</span>{g?.name ?? 'unbekannt'}
        </button>
      {/each}
    </div>
    <p class="klein">Inzuchtkoeffizient: <strong>{formatAnteil(info.inzucht)}</strong></p>
  {/if}
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .baum {
    display: grid;
    grid-template-columns: 1fr 1.1fr 1.3fr;
    grid-template-rows: repeat(4, auto);
    gap: 0.5rem 0.75rem;
    margin: 1rem 0;
  }
  .knoten {
    display: grid;
    align-content: center;
    text-align: left;
    padding: 0.5rem 0.75rem;
    border-radius: var(--rund-klein);
    border: 1px solid rgb(110 80 40 / 0.3);
    background: rgb(255 250 238 / 0.7);
    font: 600 var(--groesse-klein) var(--schrift-text);
    color: var(--tinte);
  }
  button.knoten:not(:disabled) {
    cursor: var(--zeiger-benutzen);
  }
  button.knoten:not(:disabled):hover {
    background: var(--papier-hell);
  }
  .selbst {
    grid-column: 1;
    grid-row: 1 / span 4;
    background: var(--glut-hauch);
  }
  .elter {
    grid-column: 2;
  }
  .grosselter {
    grid-column: 3;
  }
  .rolle {
    font-weight: 400;
    color: var(--tinte-leise);
    font-size: 0.8rem;
  }
</style>
