<!-- Codex: Sammelbuch des Labors für Arten, Hybride, Farbschläge, entdeckte Gene/Allele und Besonderheiten. -->
<script lang="ts">
  import { codex, type Gengruppe } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { anzahl } from '../raeume/hilfen.ts';

  interface Props {
    schliessen: () => void;
  }

  type CodexReiter = 'arten' | 'gene' | 'besonderheiten';

  const ENTSTEHUNG_NAME = {
    mutation: 'Mutation',
    atavismus: 'Atavismus',
    hybrid: 'Hybrid-Element',
  } as const;

  let { schliessen }: Props = $props();
  let reiter = $state<CodexReiter>('arten');
  let gruppeFilter = $state<Gengruppe | 'alle'>('alle');

  const s = $derived(spiel.stand);
  const daten = $derived(codex(s));
  const gefilterteGruppen = $derived(
    gruppeFilter === 'alle'
      ? daten.gengruppen
      : daten.gengruppen.filter((g) => g.gruppe === gruppeFilter),
  );
</script>

<Fenster breite="breit" titel="Codex" untertitel="Sammelbuch des Labors" onschliessen={schliessen}>
  <p class="codex-kopf klein" data-codex-zaehler="{daten.zaehler.artenEntdeckt}/{daten.zaehler.artenGesamt}">
    <span>Arten: <strong>{daten.zaehler.artenEntdeckt}/{daten.zaehler.artenGesamt}</strong></span>
    <span>Hybride: <strong>{daten.zaehler.hybrideEntdeckt}</strong></span>
    <span>Allele: <strong>{daten.zaehler.alleleEntdeckt}/{daten.zaehler.alleleGesamt}</strong></span>
    <span>Besonderheiten: <strong>{daten.zaehler.besonderheitenEntdeckt}/{daten.zaehler.besonderheitenGesamt}</strong></span>
    <Info von="codex" />
  </p>

  <nav class="codex-reiter" aria-label="Bereiche des Codex">
    <button class="knopf umschalter" type="button" aria-pressed={reiter === 'arten'} data-codex-reiter="arten" onclick={() => (reiter = 'arten')}>Arten &amp; Hybride</button>
    <button class="knopf umschalter" type="button" aria-pressed={reiter === 'gene'} data-codex-reiter="gene" onclick={() => (reiter = 'gene')}>Gene &amp; Allele</button>
    <button class="knopf umschalter" type="button" aria-pressed={reiter === 'besonderheiten'} data-codex-reiter="besonderheiten" onclick={() => (reiter = 'besonderheiten')}>Besonderheiten</button>
  </nav>

  {#if reiter === 'arten'}
    <h3>Drachenarten</h3>
    <ul class="liste-schlicht codex-raster">
      {#each daten.arten as a (a.id)}
        <li class="codex-karte" class:codex-offen={!a.entdeckt}>
          <strong>{a.entdeckt ? a.name : 'Unbekannte Art'}</strong>
          {#if a.entdeckt}
            <span class="abzeichen moos"><Piktogramm name="haken" /> {anzahl(a.anzahl, 'Tier', 'Tiere')}</span>
            {#if a.farbschlaege > 0}<span class="klein leise">{anzahl(a.farbschlaege, 'Farbschlag', 'Farbschläge')}</span>{/if}
          {:else}
            <span class="klein leise">Noch nicht im Gestüt</span>
          {/if}
        </li>
      {/each}
    </ul>

    <h3>Hybride &amp; Mischungen</h3>
    {#if daten.hybride.length === 0}
      <p class="klein leise">Noch keine Kreuzungen im Gestüt gezüchtet oder gehalten.</p>
    {:else}
      <ul class="liste-schlicht">
        {#each daten.hybride as h (h.schluessel)}
          <li class="codex-zeile">
            <span><strong>{h.name}</strong> <span class="klein leise">({h.mischung})</span></span>
            <span class="klein">{anzahl(h.anzahl, 'Tier', 'Tiere')}</span>
          </li>
        {/each}
      </ul>
    {/if}

    {#if daten.farbschlaege.length > 0}
      <h3>Anerkannte Farbschläge</h3>
      <ul class="liste-schlicht">
        {#each daten.farbschlaege as f (f.id)}
          <li class="codex-zeile">
            <span><strong>{f.name}</strong> <span class="klein leise">({f.artName})</span></span>
            <span class="klein">{f.auspraegung}</span>
          </li>
        {/each}
      </ul>
    {/if}
  {:else if reiter === 'gene'}
    <div class="codex-filter" role="group" aria-label="Gengruppen filtern">
      <button class="knopf umschalter klein" type="button" aria-pressed={gruppeFilter === 'alle'} onclick={() => (gruppeFilter = 'alle')}>Alle</button>
      {#each daten.gengruppen as g (g.gruppe)}
        <button class="knopf umschalter klein" type="button" aria-pressed={gruppeFilter === g.gruppe} onclick={() => (gruppeFilter = g.gruppe)}>
          {g.name} ({g.entdeckt}/{g.gesamt})
        </button>
      {/each}
    </div>

    {#each gefilterteGruppen as g (g.gruppe)}
      <h3>{g.name} <span class="klein leise">({g.entdeckt} von {g.gesamt})</span></h3>
      <ul class="liste-schlicht">
        {#each g.loci as l (l.id)}
          <li class="codex-locus">
            <div class="codex-locus-kopf">
              <strong>{l.name}</strong>
              <span class="klein leise">{l.id}</span>
            </div>
            <div class="codex-allele">
              {#each l.allele as a (a.id)}
                <span
                  class="codex-allel"
                  class:codex-entdeckt={a.entdeckt}
                  class:codex-defekt={a.entdeckt && a.defekt}
                  class:codex-selten={a.entdeckt && Boolean(a.entstehung)}
                  title={a.entdeckt ? (a.beschreibung ?? a.name) : 'Noch nicht untersucht'}
                >
                  {a.entdeckt ? a.name : '???'}
                </span>
              {/each}
            </div>
          </li>
        {/each}
      </ul>
    {/each}
  {:else}
    <h3>Mutationen, Atavismen &amp; Hybrid-Elemente</h3>
    <ul class="liste-schlicht">
      {#each daten.besonderheiten as b (`${b.locus}:${b.allel}`)}
        <li class="codex-zeile" class:codex-offen={!b.entdeckt}>
          <span>
            <strong>{b.entdeckt ? b.name : `Unbekannt (${ENTSTEHUNG_NAME[b.entstehung]})`}</strong>
            <span class="klein leise">· {b.locusName}</span>
            {#if b.entdeckt && b.beschreibung}
              <br /><span class="klein">{b.beschreibung}</span>
            {/if}
          </span>
          <span class="abzeichen" class:moos={b.entdeckt}>{b.entdeckt ? ENTSTEHUNG_NAME[b.entstehung] : 'offen'}</span>
        </li>
      {/each}
    </ul>
  {/if}

  {#snippet fuss()}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .codex-kopf {
    display: flex;
    flex-wrap: wrap;
    gap: 0.8rem;
    align-items: center;
    max-width: none;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid rgb(110 80 40 / 0.25);
  }
  .codex-reiter,
  .codex-filter {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin: 0.6rem 0;
  }
  .codex-raster {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
    gap: 0.5rem;
  }
  .codex-karte {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
    padding: 0.5rem 0.6rem;
    background: var(--papier-hell, rgb(255 250 238 / 0.55));
    border: 1px solid rgb(110 80 40 / 0.28);
    border-radius: 3px;
  }
  /* Noch nicht Entdecktes tritt zurück, ohne blass zu werden: leise Tinte, die Karte nur gestrichelt umrandet */
  .codex-offen {
    color: var(--tinte-leise);
  }
  .codex-karte.codex-offen {
    border-style: dashed;
    background: none;
  }
  .codex-zeile {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.8rem;
    padding: 0.35rem 0;
    border-bottom: 1px solid rgb(110 80 40 / 0.16);
  }
  .codex-locus {
    padding: 0.4rem 0;
    border-bottom: 1px solid rgb(110 80 40 / 0.16);
  }
  .codex-locus-kopf {
    display: flex;
    justify-content: space-between;
    margin-bottom: 0.25rem;
  }
  .codex-allele {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }
  .codex-allel {
    font-size: 0.82rem;
    padding: 0.1rem 0.45rem;
    border-radius: 2px;
    border: 1px solid rgb(110 80 40 / 0.25);
    background: rgb(110 80 40 / 0.08);
    color: var(--tinte-leise, #6e5a44);
  }
  .codex-allel.codex-entdeckt {
    background: rgb(74 110 56 / 0.14);
    border-color: rgb(74 110 56 / 0.4);
    color: var(--tinte);
  }
  .codex-allel.codex-selten {
    background: rgb(180 130 30 / 0.2);
    border-color: rgb(160 110 20 / 0.55);
  }
  .codex-allel.codex-defekt {
    background: rgb(165 55 45 / 0.14);
    border-color: rgb(165 55 45 / 0.4);
  }
</style>
