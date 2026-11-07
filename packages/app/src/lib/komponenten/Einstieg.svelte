<!--
  Einstieg beim ersten Start: worum es geht und das Lehrgen (verdecktes Albino der Funkendrachen).
-->
<script lang="ts">
  import { hauptart, stallDrachen } from '@drachen/kern';
  import Piktogramm from './Piktogramm.svelte';
  import { spiel } from '../spiel.svelte.ts';
  import { linkMitAbfrage } from '../navigation.svelte.ts';

  const s = $derived(spiel.stand);
  const funken = $derived(stallDrachen(s).filter((d) => d.herkunft === 'start' && hauptart(d.artanteile) === 'funkendrache'));
  const weibchen = $derived(funken.find((d) => d.geschlecht === 'weiblich'));
  const maennchen = $derived(funken.find((d) => d.geschlecht === 'maennlich'));
</script>

<section class="blatt pergament einstieg" aria-labelledby="einstieg-titel">
  <h2 id="einstieg-titel" class="zier">Willkommen im Gestüt {s.gestuet.name}!</h2>
  <p>
    Du übernimmst ein Paar Funkendrachen, ihr erstes Ei im Bruthaus, etwas Gold und den Stallburschen Jost. Ziel ist eine Zuchtlinie, die auf Schauen
    und Rennen glänzt: <strong>Zucht entscheidet, Können verfeinert.</strong>
  </p>
  <div class="lehrgen">
    <Piktogramm name="buch" groesse="2rem" />
    <div>
      <h3>Das Lehrgen</h3>
      <p>
        Die beiden Funkendrachen{#if weibchen && maennchen}, <strong>{weibchen.name}</strong> und <strong>{maennchen.name}</strong>,{/if}
        sehen ganz normal aus. Beide tragen aber verdeckt das Albino-Gen (Genotyp <strong>A/a</strong>: ein normales,
        ein Albino-Allel). Von ihren Jungen ist im Mittel jedes vierte ein Albino (<strong>a/a</strong>) – schon das erste Ei kann eines sein.
        Sobald ein Albino schlüpft, schließt dein Zuchtnotizbuch daraus: Beide Eltern sind Träger.
      </p>
    </div>
  </div>
  <ol class="schritte">
    <li><strong>Woche beenden:</strong> Das erste Ei liegt schon im Nest und schlüpft nach zwei Wochen. Der Wochenbericht zeigt, was passiert ist.</li>
    <li><strong>Zucht:</strong> Nach einem Gelege legt ein Weibchen zwölf Wochen lang nicht. Neue Eier legst du im Bruthaus ins Nest oder gibst sie ab.</li>
    <li><strong>Pläne:</strong> Futter und Training bestimmen, wie viel vom Potenzial sichtbar wird.</li>
    <li><strong>Wettbewerbe:</strong> selbst spielen oder den Stallburschen schicken – Preisgeld und Ruf winken.</li>
  </ol>
  <div class="reihe">
    {#if weibchen && maennchen}
      <a class="knopf" href={linkMitAbfrage('zucht', { mutter: weibchen.id, vater: maennchen.id })}>
        <Piktogramm name="ei" /> Funkendrachen verpaaren
      </a>
    {/if}
    <button class="knopf leise" type="button" onclick={() => spiel.einstiegSchliessen()}>Verstanden, ausblenden</button>
  </div>
</section>

<style>
  .einstieg {
    display: grid;
    gap: var(--a3);
    margin-bottom: var(--a5);
  }
  h2,
  h3 {
    margin: 0;
  }
  .lehrgen {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--a4);
    padding: var(--a4);
    border-radius: var(--rund);
    background: rgb(255 250 238 / 0.65);
    border: 1px dashed rgb(122 87 20 / 0.5);
  }
  .lehrgen :global(svg) {
    color: var(--gold-tief);
  }
  .lehrgen p {
    margin: var(--a1) 0 0;
  }
  .schritte {
    margin: 0;
    padding-left: 1.4rem;
    display: grid;
    gap: var(--a1);
  }
</style>
