<!--
  Plan-Editor (Futterplan und Training): Portionen je Futtersorte, Training, Vorschau der Versorgung für eine
  Lebensphase in der aktuellen Jahreszeit.
-->
<script lang="ts">
  import {
    DISZIPLINEN, type Disziplin, type FutterId, type Lebensphase, type Plan, type PlanEingabe, TRAINING, aenderePlan, futterpreis, kalender, legePlanAn, stellwerte,
    versorgung,
  } from '@drachen/kern';
  import Versorgung from '../lib/komponenten/Versorgung.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { trainingText } from '../lib/disziplinen.ts';
  import { FUTTER_LISTE, formatEins, jahreszeitName, phaseName } from '../lib/texte.ts';

  interface Props {
    plan: Plan | null;
    phase: Lebensphase;
    /** Nach dem Speichern: ID des gespeicherten Plans. */
    onfertig: (planId: string | null) => void;
  }

  let { plan, phase, onfertig }: Props = $props();
  const jahreszeit = $derived(kalender(spiel.stand.woche).jahreszeit);
  const w = $derived(stellwerte(spiel.stand));

  interface Entwurf {
    name: string;
    futter: Record<FutterId, number>;
    training: Disziplin | 'keins';
  }
  const anfang = (p: Plan | null): Entwurf => ({
    name: p?.name ?? 'Neuer Plan',
    futter: Object.fromEntries(FUTTER_LISTE.map((f) => [f.id, p?.futter[f.id] ?? 0])) as Record<FutterId, number>,
    training: p?.training ?? 'keins',
  });
  let entwurf = $state<Entwurf>(anfang(null));
  $effect.pre(() => {
    entwurf = anfang(plan);
  });

  const eingabe = $derived<PlanEingabe>({
    name: entwurf.name.trim() || 'Plan',
    futter: Object.fromEntries(Object.entries(entwurf.futter).filter(([, n]) => n > 0)),
    training: entwurf.training === 'keins' ? null : entwurf.training,
  });

  function speichern(): void {
    const e = eingabe;
    if (plan) {
      const id = plan.id;
      if (spiel.tue((st) => aenderePlan(st, id, e), `Plan „${e.name}“ gespeichert.`)) onfertig(id);
    } else {
      const r = spiel.tueMit((st) => legePlanAn(st, e), () => `Plan „${e.name}“ angelegt.`);
      if (r) onfertig(r.planId);
    }
  }
</script>

<form class="editor" onsubmit={(e) => { e.preventDefault(); speichern(); }}>
  <div class="stapel">
    <label class="feld"><span>Name</span><input type="text" bind:value={entwurf.name} maxlength="40" required /></label>
    <fieldset>
      <legend>Portionen je Woche</legend>
      <div class="futter">
        {#each FUTTER_LISTE as f (f.id)}
          <label class="feld">
            <span>{f.name} <span class="klein leise">({formatEins(futterpreis(w, f.id, jahreszeit))} Gold)</span></span>
            <input type="number" min="0" max="10" step="0.5" bind:value={entwurf.futter[f.id]} />
          </label>
        {/each}
      </div>
    </fieldset>
    <label class="feld">
      <span>Training</span>
      <select bind:value={entwurf.training}>
        <option value="keins">kein Training (Erholung)</option>
        {#each DISZIPLINEN as d (d)}<option value={d}>{TRAINING[d].name} – {trainingText(d)}</option>{/each}
      </select>
    </label>
    <div class="reihe">
      <button class="knopf" type="submit"><Piktogramm name="haken" /> Speichern</button>
      <button class="knopf leise" type="button" onclick={() => onfertig(null)}>Abbrechen</button>
    </div>
  </div>
  <div>
    <h3>Versorgung: {phaseName(phase)} im {jahreszeitName(jahreszeit)}</h3>
    <Versorgung versorgung={versorgung({ id: 'vorschau', ...eingabe }, phase, jahreszeit, w)} info />
  </div>
</form>

<style>
  .editor {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 1.5rem;
    align-items: start;
  }
  .futter {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    gap: 0.6rem;
  }
  .futter input {
    width: 100%;
  }
  h3 {
    margin-top: 0;
  }
</style>
