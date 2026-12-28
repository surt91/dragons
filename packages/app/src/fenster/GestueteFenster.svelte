<!--
  Deine Gestüte (ADR 0050): die Liste aller Gestüte (je Zeile GestuetTeil.svelte) und ein weiteres gründen. Was gespeichert
  wird, regeln lib/gestuete.ts und lib/plaetze.ts. Haken: `data-gestuet` (Kennung), `data-offen`, `data-gestuet-neu`.
-->
<script lang="ts">
  import Fenster from './Fenster.svelte';
  import GestuetTeil from './GestuetTeil.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { type GestuetEintrag, ladeGestuete, weiteresGestuetGrund } from '../lib/gestuete.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';

  let { schliessen }: { schliessen: () => void } = $props();

  let liste = $state.raw<readonly GestuetEintrag[] | null>(null);
  /** Was gerade läuft; sperrt die Knöpfe. */
  let beschaeftigt = $state(false);
  // Nach jeder Änderung neu: Beim Anlegen zählt, wie viele es sind
  const neuGrund = $derived.by(() => {
    void liste;
    return weiteresGestuetGrund();
  });

  async function lade(): Promise<void> {
    liste = await ladeGestuete();
  }
  void lade();

  async function tue(aktion: () => Promise<boolean>): Promise<boolean> {
    beschaeftigt = true;
    try {
      return await aktion();
    } finally {
      beschaeftigt = false;
    }
  }
</script>

<Fenster breite="breit" titel="Deine Gestüte" onschliessen={schliessen}>
  {#if liste === null}
    <p class="leise" aria-busy="true">Die Liste wird geladen …</p>
  {:else}
    <ul class="liste-schlicht gestuete-liste" data-gestuete={liste.length}>
      {#each liste as e (e.id)}
        <li class="gestuete-platz" class:gestuete-offen={e.offen} data-gestuet={e.id} data-offen={e.offen}>
          <GestuetTeil eintrag={e} {beschaeftigt} {tue} geaendert={lade} />
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet fuss()}
    <Info von="mehrereGestuete" />
    <span data-gestuet-neu><Aktionsknopf grund={neuGrund} art="leise" onclick={() => oberflaeche.oeffne({ art: 'gruenden' })}><Piktogramm name="neu" /> Neues Gestüt …</Aktionsknopf></span>
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .gestuete-liste {
    display: grid;
    gap: var(--a3);
  }
  .gestuete-platz {
    display: grid;
    gap: var(--a3);
    padding: var(--a3);
    border: 1px solid var(--tinte-hauch);
    border-radius: 2px;
  }
  .gestuete-offen {
    border: 2px solid var(--tinte);
  }
</style>
