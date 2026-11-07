<!--
  Wochenprogramm (Tafel im Stall, Leiste): Tagewerke der Woche, alle Pläne mit Versorgung, Standardpläne je
  Lebensphase und Zuweisung der Drachen.
-->
<script lang="ts">
  import {
    type Disziplin, type Lebensphase, type Plan, TAETIGKEITEN, TAGEWERKE_JE_WOCHE, TRAINING, entfernePlan, entferneTagewerk,
    freieTagewerke, kalender, lebensphase, setzeStandardplan, stallDrachen, versorgung, weisePlanZu, wieLetzteWoche,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import PlanEditor from './PlanEditor.svelte';
  import Versorgung from '../lib/komponenten/Versorgung.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { kurzname } from '../raeume/hilfen.ts';
  import { FUTTER_LISTE, LEBENSPHASEN_ALLE, jahreszeitName, phaseName } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const jahreszeit = $derived(kalender(s.woche).jahreszeit);
  const drachen = $derived(stallDrachen(s).map((d) => ({ d, phase: lebensphase(d, s.woche) })));
  const plaene = $derived(Object.values(s.plaene));
  let reiter = $state<'tagewerke' | 'plaene' | 'zuweisung'>('tagewerke');
  let bearbeiten = $state<Plan | 'neu' | null>(null);
  let phase = $state<Lebensphase>('adult');

  const nutzer = (planId: string): number => drachen.filter(({ d, phase: p }) => (d.planId ?? s.standardPlaene[p]) === planId).length;
  const standardFuer = (planId: string): Lebensphase[] => LEBENSPHASEN_ALLE.filter((p) => s.standardPlaene[p] === planId);
  const trainingName = (t: Disziplin | null): string => (t ? TRAINING[t].name : 'kein Training');
  const zielName = (id: string): string => (s.drachen[id] ? kurzname(s.drachen[id]!) : s.eier[id] ? 'Ei im Nest' : id);
</script>

<Fenster art="holz" breite="breit" titel="Wochenprogramm" untertitel="{freieTagewerke(s)} von {TAGEWERKE_JE_WOCHE} Tagewerken frei · {jahreszeitName(jahreszeit)}" onschliessen={schliessen}>
  <div class="reiter" role="tablist" aria-label="Wochenprogramm">
    <button type="button" role="tab" aria-selected={reiter === 'tagewerke'} onclick={() => (reiter = 'tagewerke')}>Tagewerke</button>
    <button type="button" role="tab" aria-selected={reiter === 'plaene'} onclick={() => (reiter = 'plaene')}>Futter- und Trainingspläne</button>
    <button type="button" role="tab" aria-selected={reiter === 'zuweisung'} onclick={() => (reiter = 'zuweisung')}>Zuweisung</button>
  </div>

  {#if reiter === 'tagewerke'}
    <p>Fünf Tagewerke je Woche für persönliche Zuwendung. Vergeben werden sie in der Boxansicht (Bürste, Ball, Sattel) bzw. am Ei.</p>
    {#if s.tagewerke.geplant.length === 0}
      <p class="leise">Diese Woche ist noch nichts geplant.</p>
    {:else}
      <ol class="liste-schlicht">
        {#each s.tagewerke.geplant as t, i (i)}
          <li class="reihe">
            <strong>{TAETIGKEITEN[t.taetigkeit].name}{t.disziplin ? ` (${t.disziplin === 'rennen' ? 'Rennen' : 'Schau'})` : ''}</strong> · {zielName(t.ziel)}
            <button class="knopf leise klein" type="button" onclick={() => spiel.tue((st) => entferneTagewerk(st, i))}>Streichen</button>
          </li>
        {/each}
      </ol>
    {/if}
    <h3>Zuwendung vergeben</h3>
    <div class="reihe">
      {#each drachen as { d } (d.id)}
        <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuwendung', zielId: d.id })}>{kurzname(d)}</button>
      {/each}
      {#each Object.values(s.eier).filter((e) => e.zustand === 'nest') as e (e.id)}
        <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuwendung', zielId: e.id })}>Ei {e.id}</button>
      {/each}
    </div>
  {:else if reiter === 'plaene'}
    {#if bearbeiten}
      <PlanEditor plan={bearbeiten === 'neu' ? null : bearbeiten} {phase} onfertig={() => (bearbeiten = null)} />
    {:else}
      <div class="reihe kopfzeile">
        <label class="feld inline"><span>Versorgung für</span>
          <select bind:value={phase}>{#each LEBENSPHASEN_ALLE as p (p)}<option value={p}>{phaseName(p)}</option>{/each}</select>
        </label>
        <button class="knopf" type="button" onclick={() => (bearbeiten = 'neu')}><Piktogramm name="plus" /> Neuer Plan</button>
      </div>
      <div class="plaene">
        {#each plaene as p (p.id)}
          {@const standard = standardFuer(p.id)}
          <article class="plan">
            <h3>{p.name}</h3>
            <p class="reihe klein">
              <span class="abzeichen">{trainingName(p.training)}</span>
              <span class="abzeichen see">{nutzer(p.id)} {nutzer(p.id) === 1 ? 'Drache' : 'Drachen'}</span>
              {#each standard as ph (ph)}<span class="abzeichen moos">Standard: {phaseName(ph)}</span>{/each}
            </p>
            <p class="klein">{FUTTER_LISTE.filter((f) => (p.futter[f.id] ?? 0) > 0).map((f) => `${p.futter[f.id]} × ${f.name}`).join(', ') || 'kein Futter'}</p>
            <Versorgung versorgung={versorgung(p, phase, jahreszeit)} />
            <div class="reihe">
              <button class="knopf leise klein" type="button" onclick={() => (bearbeiten = p)}><Piktogramm name="stift" /> Bearbeiten</button>
              <Aktionsknopf art="leise klein" grund={standard.length > 0 ? 'Standardplan – erst einen anderen Standard wählen.' : null} onclick={() => spiel.tue((st) => entfernePlan(st, p.id), `Plan „${p.name}“ gelöscht.`)}>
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
        <p class="klein leise">Gelten für alle Drachen ohne eigenen Plan.</p>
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
          <thead><tr><th scope="col">Drache</th><th scope="col">Phase</th><th scope="col">Plan</th></tr></thead>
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
    {#if reiter === 'tagewerke' && s.tagewerke.vorwoche.length > 0}
      <button class="knopf leise" type="button" onclick={() => spiel.tue((st) => wieLetzteWoche(st), 'Tagewerke wie letzte Woche verteilt.')}>Wie letzte Woche</button>
    {/if}
    <button class="knopf" type="button" onclick={schliessen}>Fertig</button>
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
    border-radius: 8px;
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
