<!--
  Training je Drache (Spieltest 10, Punkt 7; ADR 0039): was er trainiert, mit wem und wo – oder warum er diese Woche
  nicht trainiert – und die Wahl seiner Disziplin. Ab Werk trainiert er nicht; eine Disziplin ist erst wählbar, wenn
  ihre Anlage steht (der Kern nennt den Grund, `pruefeTrainingswahl`).
  Alles kommt aus `trainingsstand` im Kern, gewählt wird über `waehleTraining`. Genutzt im Fenster „Training“
  (Trainingstafel, Pinnwand, Menü) und in den Anlagen des Trainingsplatzes.
  Haken: `data-training` (Drachen-ID), `data-training-grund` an Zeilen ohne Training, `data-training-wahl` am Auswahlfeld.
-->
<script lang="ts">
  import { DISZIPLINEN, DISZIPLIN_NAMEN, type TrainingsWahl, type TrainingsZeile, pruefeTrainingswahl, waehleTraining } from '@drachen/kern';
  import DrachenKopf from './DrachenKopf.svelte';
  import { spiel } from '../spiel.svelte.ts';
  import { trainingText } from '../disziplinen.ts';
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

  function waehlen(id: string, name: string, wert: string): void {
    const wahl = wert as TrainingsWahl;
    spiel.tue((st) => waehleTraining(st, id, wahl), wahl === 'keins' ? `${name} trainiert nicht mehr.` : `Training von ${name} geändert.`);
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
        <select data-training-wahl aria-label="Training von {kurzname(d)}" value={z.wahl} onchange={(e) => waehlen(d.id, kurzname(d), e.currentTarget.value)}>
          <option value="keins">Kein Training</option>
          {#each DISZIPLINEN as x (x)}
            {@const grund = pruefeTrainingswahl(s, d.id, x)}
            <option value={x} disabled={grund !== null} title={grund ?? trainingText(x)}>{DISZIPLIN_NAMEN[x]}{grund ? ` – ${grund}` : ''}</option>
          {/each}
        </select>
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
