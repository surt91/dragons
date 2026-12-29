<!--
  Futterpläne (Plan der Jahreszeit, Trog, Menü): alle Pläne mit Versorgung, Standardpläne je Lebensphase und Zuweisung
  der Drachen. Die Versorgung gilt für einen Drachen im Training (ab Werk trainiert jeder, ADR 0039). Das Training
  selbst steht im Fenster „Training“, die Zuwendung des Züchters im Plan der Jahreszeit.
-->
<script lang="ts">
  import {
    type Lebensphase, type Plan, entfernePlan, kalender, lebensphase, setzeStandardplan, stallDrachen, stellwerte, trainingsFaktor,
    versorgung, weisePlanZu,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import PlanEditor from './PlanEditor.svelte';
  import Versorgung from '../lib/komponenten/Versorgung.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { kurzname } from '../raeume/hilfen.ts';
  import { FUTTER_LISTE, LEBENSPHASEN_ALLE, anzahl, jahreszeitName, phaseName } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const jahreszeit = $derived(kalender(s.woche).jahreszeit);
  const drachen = $derived(stallDrachen(s).map((d) => ({ d, phase: lebensphase(d, s.woche) })));
  const plaene = $derived(Object.values(s.plaene));
  let reiter = $state<'plaene' | 'zuweisung'>('plaene');
  let bearbeiten = $state<Plan | 'neu' | null>(null);
  let phase = $state<Lebensphase>('adult');

  const nutzer = (planId: string): number => drachen.filter(({ d, phase: p }) => (d.planId ?? s.standardPlaene[p]) === planId).length;
  const standardFuer = (planId: string): Lebensphase[] => LEBENSPHASEN_ALLE.filter((p) => s.standardPlaene[p] === planId);
  /** Die Vorschau rechnet mit Training, sobald die Lebensphase trainiert (Mehrbedarf an Eiweiß und Fett). */
  const trainiert = $derived(trainingsFaktor(phase) > 0);
</script>

<Fenster breite="breit" titel="Futterpläne" untertitel="Versorgung im {jahreszeitName(jahreszeit)}" onschliessen={schliessen}>
  <div class="reiter" role="tablist" aria-label="Futterpläne">
    <button type="button" role="tab" aria-selected={reiter === 'plaene'} onclick={() => (reiter = 'plaene')}>Pläne</button>
    <button type="button" role="tab" aria-selected={reiter === 'zuweisung'} onclick={() => (reiter = 'zuweisung')}>Zuweisung</button>
  </div>

  {#if bearbeiten}
    <!-- bleibt stehen, während man bei der Zuweisung nachsieht: Der Entwurf ginge sonst verloren -->
    <div hidden={reiter !== 'plaene'}>
      <PlanEditor plan={bearbeiten === 'neu' ? null : bearbeiten} {phase} {trainiert} onfertig={() => (bearbeiten = null)} />
    </div>
  {/if}
  {#if reiter === 'plaene'}
    {#if !bearbeiten}
      <div class="reihe kopfzeile">
        <label class="feld inline"><span>Versorgung für</span>
          <select bind:value={phase}>{#each LEBENSPHASEN_ALLE as p (p)}<option value={p}>{phaseName(p)}</option>{/each}</select>
        </label>
        <button class="knopf leise" type="button" onclick={() => (bearbeiten = 'neu')}><Piktogramm name="plus" /> Neuer Plan</button>
      </div>
      <div class="plaene">
        {#each plaene as p, i (p.id)}
          {@const standard = standardFuer(p.id)}
          <article class="plan">
            <h3>{p.name}{#if i === 0}<Info von="futterplan" />{/if}</h3>
            <p class="reihe klein">
              <span class="abzeichen see">{anzahl(nutzer(p.id), 'Drache', 'Drachen')}</span>
              {#each standard as ph (ph)}<span class="abzeichen moos">Standard: {phaseName(ph)}</span>{/each}
            </p>
            <p class="klein">{FUTTER_LISTE.filter((f) => (p.futter[f.id] ?? 0) > 0).map((f) => `${p.futter[f.id]} × ${f.name}`).join(', ') || 'kein Futter'}</p>
            <Versorgung versorgung={versorgung(p, phase, jahreszeit, stellwerte(s), trainiert)} info={i === 0} />
            <div class="reihe">
              <button class="knopf leise klein" type="button" onclick={() => (bearbeiten = p)}><Piktogramm name="stift" /> Bearbeiten</button>
              <Aktionsknopf art="leise klein" grund={standard.length > 0 ? 'Ist Standardplan einer Lebensphase.' : null} onclick={() => spiel.tue((st) => entfernePlan(st, p.id), `Plan „${p.name}“ gelöscht.`)}>
                <Piktogramm name="papierkorb" /> Löschen
              </Aktionsknopf>
            </div>
          </article>
        {/each}
      </div>
    {/if}
  {:else}
    <div class="zwei-spalten">
      <section>
        <h3>Standardpläne</h3>
        <p class="klein leise">Für alle Drachen ohne eigenen Plan.</p>
        {#each LEBENSPHASEN_ALLE as ph (ph)}
          <label class="feld zeile">
            <span>{phaseName(ph)}</span>
            <select value={s.standardPlaene[ph]} onchange={(e) => { const id = e.currentTarget.value; spiel.tue((st) => setzeStandardplan(st, ph, id)); }}>
              {#each plaene as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
            </select>
          </label>
        {/each}
      </section>
      <section>
        <h3>Drachen</h3>
        <table class="tabelle">
          <thead><tr><th scope="col">Drache</th><th scope="col">Lebensphase<Info von="lebensphase" /></th><th scope="col">Plan</th></tr></thead>
          <tbody>
            {#each drachen as { d, phase: ph } (d.id)}
              <tr>
                <th scope="row">{kurzname(d)}</th>
                <td>{phaseName(ph)}</td>
                <td>
                  <select aria-label="Plan für {kurzname(d)}" value={d.planId ?? ''} onchange={(e) => { const id = e.currentTarget.value || null; spiel.tue((st) => weisePlanZu(st, id, [d.id])); }}>
                    <option value="">Standard ({s.plaene[s.standardPlaene[ph]]?.name})</option>
                    {#each plaene as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
                  </select>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </section>
    </div>
  {/if}
  {#snippet fuss()}
    <button class="knopf leise wie-kreuz" type="button" onclick={() => oberflaeche.schliesseOberstes()}>Fertig</button>
  {/snippet}
</Fenster>

<style>
  .kopfzeile {
    justify-content: space-between;
    margin-bottom: 0.8rem;
  }
  .feld.inline {
    display: flex;
    gap: 0.6rem;
    align-items: center;
  }
  .feld.zeile {
    grid-template-columns: 8rem 1fr;
    align-items: center;
    margin-bottom: 0.4rem;
  }
  .plaene {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(19rem, 1fr));
    gap: 1rem;
  }
  .plan {
    padding: 0.8rem;
    border-radius: 2px;
    background: rgb(255 250 238 / 0.45);
    border: 1px solid rgb(110 80 40 / 0.3);
    display: grid;
    gap: 0.4rem;
    align-content: start;
  }
  .plan h3,
  .plan p {
    margin: 0;
  }
  .tabelle select {
    width: 100%;
  }
</style>
