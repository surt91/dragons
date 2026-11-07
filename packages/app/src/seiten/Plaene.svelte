<!--
  Pläne: Futter- und Trainingspläne anlegen, bearbeiten, zuweisen; Standardpläne je Lebensphase;
  Versorgung je Nährstoff für eine gewählte Lebensphase in der aktuellen Jahreszeit.
-->
<script lang="ts">
  import {
    type Disziplin, type FutterId, type Lebensphase, type Plan, type PlanEingabe, TRAINING, aenderePlan, entfernePlan,
    kalender, legePlanAn, lebensphase, setzeStandardplan, stallDrachen, versorgung, weisePlanZu,
  } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Versorgung from '../lib/komponenten/Versorgung.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { link } from '../lib/navigation.svelte.ts';
  import { FUTTER_LISTE, LEBENSPHASEN_ALLE, formatEins, jahreszeitName, phaseName } from '../lib/texte.ts';

  const s = $derived(spiel.stand);
  const jahreszeit = $derived(kalender(s.woche).jahreszeit);
  const plaene = $derived(Object.values(s.plaene));
  const drachen = $derived(stallDrachen(s).map((d) => ({ d, phase: lebensphase(d, s.woche) })));
  let phase = $state<Lebensphase>('adult');

  const nutzer = (planId: string): number =>
    drachen.filter(({ d, phase: p }) => (d.planId ?? s.standardPlaene[p]) === planId).length;
  const istStandard = (planId: string): Lebensphase[] =>
    LEBENSPHASEN_ALLE.filter((p) => s.standardPlaene[p] === planId);
  const trainingName = (t: Disziplin | null): string => (t ? `${TRAINING[t].name} (${t === 'rennen' ? 'Rennen' : 'Schau'})` : 'kein Training');

  // ---------------------------------------------------------------- Editor
  interface Entwurf {
    id: string | null;
    name: string;
    futter: Record<FutterId, number>;
    training: Disziplin | 'keins';
  }
  let entwurf = $state<Entwurf | null>(null);
  let editorTitel = $state<HTMLElement | null>(null);

  function bearbeiten(p: Plan | null): void {
    entwurf = {
      id: p?.id ?? null,
      name: p?.name ?? 'Neuer Plan',
      futter: Object.fromEntries(FUTTER_LISTE.map((f) => [f.id, p?.futter[f.id] ?? 0])) as Record<FutterId, number>,
      training: p?.training ?? 'keins',
    };
    queueMicrotask(() => editorTitel?.focus());
  }

  const eingabe = $derived.by((): PlanEingabe | null =>
    entwurf
      ? {
          name: entwurf.name.trim() || 'Plan',
          futter: Object.fromEntries(Object.entries(entwurf.futter).filter(([, n]) => n > 0)),
          training: entwurf.training === 'keins' ? null : entwurf.training,
        }
      : null,
  );
  const vorschauPlan = $derived(eingabe ? ({ id: 'vorschau', ...eingabe } as Plan) : null);

  function speichern(): void {
    const e = eingabe;
    if (!entwurf || !e) return;
    const id = entwurf.id;
    const ok = id
      ? spiel.tue((st) => aenderePlan(st, id, e), `Plan „${e.name}“ gespeichert.`)
      : spiel.tueMit((st) => legePlanAn(st, e), () => `Plan „${e.name}“ angelegt.`) !== null;
    if (ok) entwurf = null;
  }
</script>

<Seitenkopf titel="Futter- und Trainingspläne" symbol="futter">
  <p>
    Futter und Training bestimmen, wie viel vom genetischen Potenzial sichtbar wird. Ohne eigenen Plan gilt der
    Standardplan der Lebensphase. Gerade im Wachstum ({phaseName('schluepfling')} und {phaseName('jungdrache')}) kostet
    Mangel dauerhaft Endgröße.
  </p>
  {#snippet aktion()}
    <button class="knopf" type="button" onclick={() => bearbeiten(null)}><Piktogramm name="plus" /> Neuer Plan</button>
  {/snippet}
</Seitenkopf>

{#if entwurf}
  <section class="blatt pergament editor" aria-labelledby="editor-titel">
    <h2 id="editor-titel" class="zier" tabindex="-1" bind:this={editorTitel}>{entwurf.id ? 'Plan bearbeiten' : 'Neuer Plan'}</h2>
    <form class="editor-form" onsubmit={(e) => { e.preventDefault(); speichern(); }}>
      <div class="stapel">
        <label class="feld"><span>Name</span><input type="text" bind:value={entwurf.name} maxlength="40" required /></label>
        <fieldset>
          <legend>Portionen je Woche</legend>
          <div class="futter">
            {#each FUTTER_LISTE as f (f.id)}
              <label class="feld">
                <span>{f.name} <span class="klein leise">({formatEins(f.preis * f.saison[jahreszeit])} Gold)</span></span>
                <input type="number" min="0" max="10" step="0.5" bind:value={entwurf.futter[f.id]} />
              </label>
            {/each}
          </div>
        </fieldset>
        <label class="feld">
          <span>Training</span>
          <select bind:value={entwurf.training}>
            <option value="keins">kein Training (Erholung)</option>
            <option value="rennen">{TRAINING.rennen.name} – Geschwindigkeit, Wendigkeit, Ausdauer</option>
            <option value="schau">{TRAINING.schau.name} – Präsentation für die Schau</option>
          </select>
        </label>
        <div class="reihe">
          <button class="knopf" type="submit"><Piktogramm name="haken" /> Speichern</button>
          <button class="knopf leise" type="button" onclick={() => (entwurf = null)}>Abbrechen</button>
        </div>
      </div>
      {#if vorschauPlan}
        <div>
          <h3>Versorgung: {phaseName(phase)} im {jahreszeitName(jahreszeit)}</h3>
          <Versorgung versorgung={versorgung(vorschauPlan, phase, jahreszeit)} />
        </div>
      {/if}
    </form>
  </section>
{/if}

<div class="phasenwahl reihe">
  <label class="feld inline">
    <span>Versorgung anzeigen für</span>
    <select bind:value={phase}>
      {#each LEBENSPHASEN_ALLE as p (p)}<option value={p}>{phaseName(p)}</option>{/each}
    </select>
  </label>
  <span class="leise klein">Preise und Versorgung gelten für den {jahreszeitName(jahreszeit)}.</span>
</div>

<div class="raster plaene" style:--spalte="22rem">
  {#each plaene as p (p.id)}
    {@const standard = istStandard(p.id)}
    <article class="blatt plan">
      <h2>{p.name}</h2>
      <p class="reihe klein">
        <span class="abzeichen">{trainingName(p.training)}</span>
        <span class="abzeichen see">{nutzer(p.id)} {nutzer(p.id) === 1 ? 'Drache' : 'Drachen'}</span>
        {#each standard as ph (ph)}<span class="abzeichen moos">Standard: {phaseName(ph)}</span>{/each}
      </p>
      <p class="klein">
        {FUTTER_LISTE.filter((f) => (p.futter[f.id] ?? 0) > 0).map((f) => `${p.futter[f.id]} × ${f.name}`).join(', ') || 'kein Futter'}
      </p>
      <Versorgung versorgung={versorgung(p, phase, jahreszeit)} />
      <div class="reihe">
        <button class="knopf leise klein" type="button" onclick={() => bearbeiten(p)}><Piktogramm name="stift" /> Bearbeiten</button>
        <Aktionsknopf
          art="leise klein"
          grund={standard.length > 0 ? 'Standardplan – erst einen anderen Standard wählen.' : null}
          onclick={() => spiel.tue((st) => entfernePlan(st, p.id), `Plan „${p.name}“ gelöscht.`)}
        >
          <Piktogramm name="papierkorb" /> Löschen
        </Aktionsknopf>
      </div>
    </article>
  {/each}
</div>

<div class="zweispaltig">
  <section class="blatt" aria-labelledby="standard-titel">
    <h2 id="standard-titel" class="zier">Standardpläne</h2>
    <p class="klein leise">Gilt für alle Drachen ohne eigenen Plan.</p>
    <div class="stapel">
      {#each LEBENSPHASEN_ALLE as ph (ph)}
        <label class="feld zeile">
          <span>{phaseName(ph)}</span>
          <select value={s.standardPlaene[ph]} onchange={(e) => { const id = e.currentTarget.value; spiel.tue((st) => setzeStandardplan(st, ph, id), `Standardplan für ${phaseName(ph)} geändert.`); }}>
            {#each plaene as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
          </select>
        </label>
      {/each}
    </div>
  </section>

  <section class="blatt" aria-labelledby="zuweisung-titel">
    <h2 id="zuweisung-titel" class="zier">Zuweisung</h2>
    <table class="tabelle">
      <thead><tr><th scope="col">Drache</th><th scope="col">Phase</th><th scope="col">Plan</th></tr></thead>
      <tbody>
        {#each drachen as { d, phase: ph } (d.id)}
          <tr>
            <th scope="row"><a href={link('drache', d.id)}>{d.name}</a></th>
            <td>{phaseName(ph)}</td>
            <td>
              <select
                aria-label="Plan für {d.name}"
                value={d.planId ?? ''}
                onchange={(e) => { const id = e.currentTarget.value || null; spiel.tue((st) => weisePlanZu(st, id, [d.id])); }}
              >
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

<style>
  .editor {
    margin-bottom: var(--a5);
  }
  .editor h2 {
    margin: 0 0 var(--a3);
  }
  .editor-form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--a5);
    align-items: start;
  }
  @media (max-width: 860px) {
    .editor-form {
      grid-template-columns: 1fr;
    }
  }
  .futter {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
    gap: var(--a3);
  }
  .futter input {
    width: 100%;
  }
  h3 {
    font-size: var(--groesse-gross);
    margin: 0 0 var(--a2);
  }
  .phasenwahl {
    margin-bottom: var(--a4);
  }
  .feld.inline {
    display: flex;
    gap: var(--a3);
    align-items: center;
  }
  .plaene {
    margin-bottom: var(--a5);
  }
  .plan {
    display: grid;
    gap: var(--a2);
    align-content: start;
  }
  .plan h2 {
    margin: 0;
    font-size: var(--groesse-h3);
  }
  .plan p {
    margin: 0;
  }
  .zweispaltig {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
    gap: var(--a5);
    align-items: start;
  }
  @media (max-width: 900px) {
    .zweispaltig {
      grid-template-columns: 1fr;
    }
  }
  .feld.zeile {
    grid-template-columns: 8rem 1fr;
    align-items: center;
  }
  .tabelle {
    width: 100%;
    border-collapse: collapse;
  }
  .tabelle th,
  .tabelle td {
    text-align: left;
    padding: 0.35rem 0.5rem 0.35rem 0;
    border-bottom: 1px solid rgb(110 80 40 / 0.18);
  }
  .tabelle thead th {
    color: var(--tinte-leise);
    font-size: var(--groesse-klein);
  }
  .tabelle select {
    width: 100%;
  }
</style>
