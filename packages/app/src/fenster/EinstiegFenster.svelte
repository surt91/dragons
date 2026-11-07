<!--
  Einstieg beim ersten Spiel: der neue Start (ein Paar Funkendrachen und ihr erstes Ei), das Lehrgen (verdecktes
  Albino) und die ersten Wege durch das Gestüt.
-->
<script lang="ts">
  import { hauptart, stallDrachen } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const funken = $derived(stallDrachen(s).filter((d) => d.herkunft === 'start' && hauptart(d.artanteile) === 'funkendrache'));
  const weibchen = $derived(funken.find((d) => d.geschlecht === 'weiblich'));
  const maennchen = $derived(funken.find((d) => d.geschlecht === 'maennlich'));
  const willkommen = $derived(s.post.find((b) => b.art === 'mitteilung'));

  function fertig(): void {
    spiel.einstiegSchliessen();
    schliessen();
  }
</script>

<Fenster art="brief" titel="Willkommen im Gestüt {s.gestuet.name}!" onschliessen={fertig}>
  <p>
    Du übernimmst ein Paar Funkendrachen{#if weibchen && maennchen}, <strong>{weibchen.rufname}</strong> und <strong>{maennchen.rufname}</strong>,{/if}
    ihr erstes Ei im Bruthaus, etwas Gold und den Stallburschen Jost. Wenige Drachen, viel Zeit für jeden: Das Ei schlüpft schon nach zwei Wochen –
    dann gibst du deinem ersten eigenen Drachen einen Namen.
  </p>
  <div class="lehrgen">
    <Piktogramm name="buch" groesse="2rem" />
    <p>
      <strong>Das Lehrgen:</strong> Beide Funkendrachen sehen ganz normal aus, tragen aber verdeckt das Albino-Gen (<strong>A/a</strong>).
      Im Mittel wird jedes vierte Junge ein Albino (<strong>a/a</strong>) – schon das erste Ei kann eines sein. Albino-Eier erkennst du an der fast weißen,
      glatten Schale. Schlüpft ein Albino, schließt dein Zuchtnotizbuch im Kontor: Beide Eltern sind Träger.
    </p>
  </div>
  <ol class="schritte">
    <li><strong>Bruthaus:</strong> Sieh dir das Ei im Nest an; Brutpflege (ein Tagewerk) verbessert den Schlupf.</li>
    <li><strong>Woche beenden:</strong> in der Leiste oder am Wandkalender im Kontor. Der Stallbursche schreibt dir jede Woche einen Brief.</li>
    <li><strong>Stall:</strong> Klick auf einen Drachen öffnet seine Box – Bürste, Ball und Sattel vergeben deine fünf Tagewerke. Am Trog stellst du das Futter ein.</li>
    <li><strong>Stadt:</strong> Am Anschlagbrett nennst du Drachen für Schau und Rennen – selbst spielen oder den Stallburschen schicken.</li>
  </ol>
  <p class="klein">Taste <kbd>H</kbd> zeigt alles, was man anklicken kann; die Statuszeile unten sagt, was ein Klick tut.</p>
  {#if willkommen}<p class="klein"><button class="link" type="button" onclick={() => oberflaeche.oeffne({ art: 'brief', briefId: willkommen.id })}>Willkommensbrief des Verbands lesen</button></p>{/if}
  {#snippet fuss()}
    <button class="knopf" type="button" onclick={() => { fertig(); oberflaeche.betrete('bruthaus'); }}><Piktogramm name="ei" /> Zum Bruthaus</button>
    <button class="knopf leise" type="button" onclick={fertig}>Verstanden</button>
  {/snippet}
</Fenster>

<style>
  .lehrgen {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1rem;
    padding: 0.8rem 1rem;
    border-radius: 8px;
    background: rgb(255 250 238 / 0.6);
    border: 1px dashed rgb(122 87 20 / 0.5);
    font-family: var(--schrift-text);
    font-size: 0.95em;
  }
  .lehrgen p {
    margin: 0;
  }
  .lehrgen :global(svg) {
    color: var(--gold-tief);
  }
  .schritte {
    font-family: var(--schrift-text);
    font-size: 0.95em;
    display: grid;
    gap: 0.3rem;
  }
  .link {
    border: 0;
    background: none;
    padding: 0;
    font: inherit;
    color: var(--glut-tief);
    text-decoration: underline;
    cursor: var(--zeiger-benutzen);
  }
</style>
