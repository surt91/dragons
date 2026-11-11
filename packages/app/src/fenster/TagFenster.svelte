<!--
  Ergebnis eines besonderen Tags (Ausflug, Technik üben, Schauvorbereitung, Brutpflege): kurze Szene mit Text und
  Wirkungen. Hat der Tag einen Bindungsmoment ausgelöst, führt „Weiter“ zu seiner Szene.
-->
<script lang="ts">
  import type { TagErgebnis } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import EiBild from '../lib/komponenten/EiBild.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen } from '../raeume/hilfen.ts';
  import { eiAussehen } from '@drachen/kern';
  import { briefAbsaetze } from './hilfen.ts';

  interface Props {
    ergebnis: TagErgebnis;
    schliessen: () => void;
  }

  let { ergebnis: e, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const drache = $derived(s.drachen[e.zielId]);
  const ei = $derived(s.eier[e.zielId]);
  const moment = $derived(e.bindungsmomente[0]);

  function weiter(): void {
    if (moment) oberflaeche.ersetze({ art: 'bindungsmoment', briefId: moment.id });
    else schliessen();
  }
</script>

<Fenster art="pergament" titel={e.titel} untertitel="Ein besonderer Tag" onschliessen={weiter}>
  <div class="szene">
    {#if drache}
      <DrachenBild aussehen={drachenAussehen(s, drache.id)} alt={drache.rufname} groesse="klein" />
    {:else if ei}
      <EiBild ei={eiAussehen(ei)} hoehe={120} alt="Das Ei im Nest" />
    {/if}
    <div>
      {#each briefAbsaetze(e.text) as a, i (i)}
        {#if a.art === 'absatz'}<p>{a.text}</p>{:else}<ul>{#each a.punkte as p, k (k)}<li>{p}</li>{/each}</ul>{/if}
      {/each}
    </div>
  </div>
  {#if e.wirkungen.length > 0}
    <h3>Was der Tag gebracht hat</h3>
    <ul class="liste-schlicht wirkungen">
      {#each e.wirkungen as w, i (i)}<li><Piktogramm name="haken" /> <span>{w}</span></li>{/each}
    </ul>
  {/if}
  {#snippet fuss()}
    {#if moment}
      <button class="knopf" type="button" onclick={weiter}><Piktogramm name="herzVoll" /> Weiter – ein besonderer Moment</button>
    {:else}
      <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
    {/if}
  {/snippet}
</Fenster>

<style>
  .szene {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1.2rem;
    align-items: center;
  }
  .szene p {
    margin: 0 0 0.6rem;
    max-width: 58ch;
  }
  .wirkungen li {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .wirkungen :global(svg) {
    color: var(--moos);
  }
</style>
