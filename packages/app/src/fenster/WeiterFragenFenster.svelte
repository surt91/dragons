<!--
  Rückfrage vor „Weiter“: Der Plan der Jahreszeit ist noch nicht bestätigt, am Festtag ist niemand genannt, oder der
  selbst geführte Start wartet noch auf das Minispiel. Je Anlass ein Weg dorthin; „Trotzdem weiter“ lässt die Zeit
  laufen, „Noch nicht“ schließt nur.
-->
<script lang="ts">
  import { bestaetigeZuwendung, offenerSelbstStart } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { haltZiel, rueckfragen } from '../lib/halte.ts';

  interface Props {
    einzel: boolean;
    schliessen: () => void;
  }

  let { einzel, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const fragen = $derived(rueckfragen(s));
  const planOffen = $derived(fragen.some((f) => f.halt.art === 'jahreszeit'));

  // Werte vor dem Schließen festhalten: danach gibt es die Eigenschaften des Fensters nicht mehr.
  function weiter(planBestaetigen: boolean): void {
    const nurEine = einzel;
    if (planBestaetigen) spiel.tue((st) => bestaetigeZuwendung(st));
    schliessen();
    oberflaeche.weiter(nurEine, true);
  }

  function hin(f: (typeof fragen)[number]): void {
    const selbst = f.halt.festtagId ? offenerSelbstStart(s, f.halt.festtagId) : undefined;
    const ziel = haltZiel(s, f.halt);
    schliessen();
    if (selbst) oberflaeche.oeffne({ art: 'minispiel', startId: selbst });
    else oberflaeche.gehe(ziel);
  }
</script>

<Fenster titel={einzel ? 'Eine Woche weiter?' : 'Weiter?'} breite="mittel" onschliessen={schliessen}>
  <ul class="liste-schlicht">
    {#each fragen as f (f.halt.schluessel)}
      <li class="frage">
        <Piktogramm name={f.halt.art === 'jahreszeit' ? 'kalender' : 'pokal'} />
        <span>{f.text}</span>
        <button class="knopf leise klein" type="button" onclick={() => hin(f)}>{f.halt.festtagId && offenerSelbstStart(s, f.halt.festtagId) ? 'Jetzt antreten' : haltZiel(s, f.halt).knopf}</button>
      </li>
    {/each}
  </ul>
  {#snippet fuss()}
    {#if planOffen}<button class="knopf moos" type="button" onclick={() => weiter(true)}><Piktogramm name="haken" /> Bestätigen, weiter</button>{/if}
    <button class="knopf leise" type="button" onclick={() => weiter(false)}><Piktogramm name="pfeilRechts" /> Trotzdem weiter</button>
    <button class="knopf leise" type="button" onclick={schliessen}>Noch nicht</button>
  {/snippet}
</Fenster>

<style>
  .frage {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.6rem;
    align-items: center;
  }
</style>
