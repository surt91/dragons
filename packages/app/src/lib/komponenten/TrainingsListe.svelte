<!--
  Training nach Plan, eine Zeile je Drache (Spieltest 10, Punkt 7): was er trainiert, mit wem und wo – oder warum er
  diese Woche nicht trainiert. Alles kommt aus `trainingsstand` im Kern. Der Knopf führt in den Futterplan, wo die
  Disziplin steht. Genutzt im Fenster „Training“ und in den Anlagen des Trainingsplatzes.
  Haken: `data-training` (Drachen-ID), `data-training-grund` an Zeilen ohne Training.
-->
<script lang="ts">
  import { DISZIPLIN_NAMEN, type TrainingsZeile } from '@drachen/kern';
  import DrachenKopf from './DrachenKopf.svelte';
  import { spiel } from '../spiel.svelte.ts';
  import { oberflaeche } from '../oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../../raeume/hilfen.ts';

  interface Props {
    zeilen: readonly TrainingsZeile[];
  }

  let { zeilen }: Props = $props();
  const s = $derived(spiel.stand);

  function wieText(z: TrainingsZeile): string {
    const teile = [z.coach ? `mit ${z.coach}` : 'ohne Coach'];
    if (z.anlage) teile.push(z.anlage);
    if (z.langsam) teile.push('lernt noch langsamer');
    return teile.join(' · ');
  }
</script>

<ul class="liste-schlicht trainingsliste">
  {#each zeilen as z (z.drachenId)}
    {@const d = s.drachen[z.drachenId]}
    {#if d}
      <li data-training={z.drachenId} data-training-grund={z.grund !== null ? '' : undefined}>
        <DrachenKopf aussehen={drachenAussehen(s, d.id)} groesse={36} />
        <span>
          <strong>{kurzname(d)}</strong>
          {#if z.grund === null && z.disziplin}
            trainiert <strong>{DISZIPLIN_NAMEN[z.disziplin]}</strong><br /><span class="klein leise">{wieText(z)}</span>
          {:else}
            {#if z.disziplin}<span class="leise">· {DISZIPLIN_NAMEN[z.disziplin]}</span>{/if}<br /><span class="klein trainingsliste-grund">{z.grund}</span>
          {/if}
        </span>
        <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'futterplan', drachenId: d.id })}>Plan ändern</button>
      </li>
    {/if}
  {/each}
</ul>

<style>
  .trainingsliste {
    display: grid;
    gap: var(--a2);
  }
  .trainingsliste li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: var(--a3);
    align-items: center;
  }
  .trainingsliste-grund {
    color: var(--glut-tief);
  }
</style>
