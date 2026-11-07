<!--
  Gestüt: Übersicht mit Kennzahlen, „Woche beenden“ und allen eigenen Drachen.
-->
<script lang="ts">
  import {
    artBezeichnung, aussehenVon, belegteBoxen, bruthausInfo, istZuchtreif, kalenderVorschau, kapazitaet, lebensphase,
    phaenotypVon, planVon, stallDrachen,
  } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import Drachenkarte from '../lib/komponenten/Drachenkarte.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Einstieg from '../lib/komponenten/Einstieg.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { link } from '../lib/navigation.svelte.ts';
  import {
    alterText, datumText, formatGold, geschlechtText, geschlechtZeichen, groessenFaktor, phaseName,
  } from '../lib/texte.ts';

  const s = $derived(spiel.stand);
  const drachen = $derived(
    stallDrachen(s).map((d) => {
      const ph = phaenotypVon(d);
      const phase = lebensphase(d, s.woche, ph);
      return {
        d,
        phase,
        aussehen: aussehenVon(d, s.woche, ph),
        plan: planVon(s, d, phase),
        skala: groessenFaktor(d, s.woche),
      };
    }),
  );
  const belegt = $derived(belegteBoxen(s));
  const eier = $derived(bruthausInfo(s).eier);
  const naechste = $derived(kalenderVorschau(s, 8)[0]);
</script>

<Seitenkopf titel="Gestüt {s.gestuet.name}" symbol="gestuet">
  <p>{datumText(s.woche)}. Hier leben deine Drachen.</p>
  {#snippet aktion()}
    <button class="knopf moos gross" type="button" onclick={() => spiel.wocheBeenden()}>
      <Piktogramm name="pfeilRechts" /> Woche beenden
    </button>
  {/snippet}
</Seitenkopf>

{#if spiel.einstieg}<Einstieg />{/if}

<section aria-labelledby="kennzahlen-titel" class="kennzahlen">
  <h2 id="kennzahlen-titel" class="unsichtbar">Kennzahlen</h2>
  <dl>
    <div class="blatt eng"><dt>Kasse</dt><dd>{formatGold(s.gestuet.geld)}</dd></div>
    <div class="blatt eng"><dt>Ruf</dt><dd>{s.gestuet.ruf} <span class="klein leise">von 100</span></dd></div>
    <div class="blatt eng">
      <dt>Boxen im Stall</dt>
      <dd>{belegt} von {kapazitaet(s, 'stall')} belegt</dd>
    </div>
    <div class="blatt eng">
      <dt>Bruthaus</dt>
      <dd>
        {#if eier.length === 0}leer{:else}<a href={link('zucht')}>{eier.length} {eier.length === 1 ? 'Ei' : 'Eier'}</a>{/if}
        <span class="klein leise">· {s.bruthaus.temperatur} °C</span>
      </dd>
    </div>
    <div class="blatt eng">
      <dt>Nächster Wettbewerb</dt>
      <dd>
        {#if naechste}
          <a href={link('wettbewerbe')}>{naechste.name}</a>
          <span class="klein leise">· {naechste.woche === s.woche ? 'diese Woche' : `in ${naechste.woche - s.woche} Wo.`}</span>
        {:else}—{/if}
      </dd>
    </div>
  </dl>
</section>

<section aria-labelledby="drachen-titel">
  <h2 id="drachen-titel" class="zier"><Piktogramm name="drache" /> Deine Drachen ({drachen.length})</h2>
  <div class="raster" style:--spalte="14rem">
    {#each drachen as { d, phase, aussehen, plan, skala } (d.id)}
      <Drachenkarte
        name={d.name}
        {aussehen}
        {skala}
        href={link('drache', d.id)}
        eckdaten={[artBezeichnung(d.artanteile), `${geschlechtZeichen(d.geschlecht)} ${geschlechtText(d.geschlecht)}`, alterText(s.woche - d.geschluepft)]}
      >
        {#snippet abzeichen()}
          <span class="abzeichen">{phaseName(phase)}</span>
          {#if istZuchtreif(d, s.woche)}<span class="abzeichen moos"><Piktogramm name="haken" /> zuchtreif</span>{/if}
          {#if d.erschoepfung >= 0.6}<span class="abzeichen glut"><Piktogramm name="warnung" /> erschöpft</span>{/if}
          {#if d.titel.length > 0}<span class="abzeichen see"><Piktogramm name="pokal" /> {d.titel.length}</span>{/if}
        {/snippet}
        <p class="klein leise plan"><Piktogramm name="futter" /> {plan.name}{d.planId === null ? ' (Standard)' : ''}</p>
      </Drachenkarte>
    {/each}
  </div>
</section>

<style>
  .kennzahlen dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
    gap: var(--a4);
    margin: 0 0 var(--a6);
  }
  .kennzahlen dt {
    color: var(--tinte-leise);
    font-size: var(--groesse-klein);
  }
  .kennzahlen dd {
    margin: 0;
    font-family: var(--schrift-titel);
    font-variation-settings: 'SOFT' 100;
    font-size: 1.25rem;
    font-weight: 600;
  }
  .kennzahlen dd .klein {
    font-family: var(--schrift-text);
    font-weight: 500;
  }
  .plan {
    margin-top: var(--a1) !important;
    display: flex;
    gap: 0.3em;
    align-items: center;
  }
</style>
