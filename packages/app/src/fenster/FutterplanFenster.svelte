<!--
  Futterplan (am Trog): welcher Plan für diesen Drachen gilt, was im Trog liegt, wie gut er versorgt ist –
  Plan wechseln, bearbeiten oder neu anlegen. Das Training steht nicht im Plan (ADR 0039): Hier steht nur, was er
  trainiert, weil Training mehr Eiweiß und Fett braucht; gewählt wird es im Fenster „Training“.
-->
<script lang="ts">
  import { DISZIPLIN_NAMEN, kalender, lebensphase, planVon, trainingsplatz, stellwerte, trainingsDisziplin, versorgung, weisePlanZu } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import PlanEditor from './PlanEditor.svelte';
  import Versorgung from '../lib/komponenten/Versorgung.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { kurzname, futterName, trogFutter } from '../raeume/hilfen.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { jahreszeitName, phaseName } from '../lib/texte.ts';

  interface Props {
    drachenId?: string;
    schliessen: () => void;
  }

  let { drachenId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const d = $derived(drachenId ? s.drachen[drachenId] : undefined);
  const phase = $derived(d ? lebensphase(d, s.woche) : 'adult');
  const plan = $derived(d ? planVon(s, d, phase) : undefined);
  const jahreszeit = $derived(kalender(s.woche).jahreszeit);
  const futter = $derived(d ? trogFutter(s, d) : []);
  const training = $derived(d ? trainingsDisziplin(d) : null);
  let bearbeiten = $state<'aktuell' | 'neu' | null>(null);

  function waehlen(wert: string): void {
    if (!drachenId) return;
    const id = wert === '' ? null : wert;
    spiel.tue((st) => weisePlanZu(st, id, [drachenId]), 'Plan zugewiesen.');
  }

  function fertig(planId: string | null): void {
    if (planId && bearbeiten === 'neu' && drachenId) spiel.tue((st) => weisePlanZu(st, planId, [drachenId]));
    bearbeiten = null;
  }
</script>

{#if d && plan}
  <Fenster breite="breit" titel="Futterplan von {kurzname(d)}" untertitel="{phaseName(phase)} · {jahreszeitName(jahreszeit)}" onschliessen={schliessen}>
    {#if bearbeiten}
      <PlanEditor plan={bearbeiten === 'aktuell' ? plan : null} {phase} trainiert={training !== null} onfertig={fertig} />
    {:else}
      <div class="kopf">
        <img src={bildUrl(`stall/trog-${futter[0] ?? 'leer'}`)} alt="" />
        <div>
          <p>Im Trog: <strong>{futter.length ? futter.map(futterName).join(', ') : 'nichts'}</strong>.</p>
          <div class="feld">
            <span id="futterplan-wahl">Futterplan<Info von="futterplan" /></span>
            <select aria-labelledby="futterplan-wahl" value={d.planId ?? ''} onchange={(e) => waehlen(e.currentTarget.value)}>
              <option value="">Standard: {s.plaene[s.standardPlaene[phase]]?.name}</option>
              {#each Object.values(s.plaene) as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
            </select>
          </div>
          {#if trainingsplatz(s).sichtbar}<p class="klein">Training<Info von="training" />: <strong>{training ? DISZIPLIN_NAMEN[training] : 'keins'}</strong></p>{/if}
        </div>
      </div>
      <h3>Versorgung mit „{plan.name}“</h3>
      <Versorgung versorgung={versorgung(plan, phase, jahreszeit, stellwerte(s), training !== null)} info />
    {/if}
    {#snippet fuss()}
      {#if !bearbeiten}
        <button class="knopf leise" type="button" onclick={() => (bearbeiten = 'aktuell')}><Piktogramm name="stift" /> Plan bearbeiten</button>
        <button class="knopf leise" type="button" onclick={() => (bearbeiten = 'neu')}><Piktogramm name="plus" /> Neuer Plan</button>
        <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'plaene' })}>Alle Pläne</button>
        {#if trainingsplatz(s).sichtbar}<button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'training' })}>Training</button>{/if}
        <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Fertig</button>
      {/if}
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Futterplan" breite="schmal" onschliessen={schliessen}><p>Kein Drache gewählt.</p></Fenster>
{/if}

<style>
  .kopf {
    display: grid;
    grid-template-columns: 10rem 1fr;
    gap: 1.2rem;
    align-items: center;
  }
  .kopf img {
    width: 10rem;
    filter: drop-shadow(2px 4px 4px rgb(60 30 0 / 0.4));
  }
</style>
