<!--
  Rückfrage vor „Weiter“ (Anlässe: `rueckfragen` in lib/halte.ts). Je Anlass ein Weg dorthin; „Trotzdem weiter“ lässt
  die Zeit laufen, „Noch nicht“ schließt nur.
-->
<script lang="ts">
  import Fenster from './Fenster.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { type Rueckfrage, rueckfragen } from '../lib/halte.ts';

  interface Props {
    einzel: boolean;
    schliessen: () => void;
  }

  let { einzel, schliessen }: Props = $props();
  const fragen = $derived(rueckfragen(spiel.stand));
  const ZEICHEN = { jahreszeit: 'kalender', festtag: 'pokal', gelege: 'ei' } as const satisfies Record<Rueckfrage['art'], string>;

  // Werte vor dem Schließen festhalten: danach gibt es die Eigenschaften des Fensters nicht mehr.
  function weiter(): void {
    const nurEine = einzel;
    schliessen();
    oberflaeche.weiter(nurEine, true);
  }

  function hin({ ziel }: Rueckfrage): void {
    schliessen();
    oberflaeche.gehe(ziel);
  }
</script>

<Fenster titel={einzel ? 'Eine Woche weiter?' : 'Weiter?'} breite="mittel" onschliessen={schliessen}>
  <ul class="liste-schlicht">
    {#each fragen as f (f.art)}
      <li class="frage">
        <Piktogramm name={ZEICHEN[f.art]} />
        <span>{f.text}</span>
        <button class="knopf leise klein" type="button" onclick={() => hin(f)}>{f.ziel.knopf}</button>
      </li>
    {/each}
  </ul>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={weiter}><Piktogramm name="pfeilRechts" /> Trotzdem weiter</button>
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
