<!--
  Training (Spieltest 10, Punkt 7; ADR 0039): für jeden Drachen im Stall, was er diese Woche trainiert, mit welchem
  Coach und an welcher Anlage – oder warum nicht –, und die Wahl seiner Disziplin. Erreichbar über die Trainingstafel
  am Trainingsplatz, die Pinnwand im Kontor, die Anlagen und das Menü. Alles kommt aus `trainingsstand` im Kern. Haken: `data-trainingsuebersicht`.
-->
<script lang="ts">
  import { trainingsstand } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import TrainingsListe from '../lib/komponenten/TrainingsListe.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { anzahl } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const zeilen = $derived(trainingsstand(spiel.stand));
  const aktiv = $derived(zeilen.filter((z) => z.grund === null).length);
</script>

<Fenster titel="Training" untertitel="{anzahl(aktiv, 'Drache trainiert', 'Drachen trainieren')} diese Woche" breite="mittel" onschliessen={schliessen}>
  <div data-trainingsuebersicht>
    <h3>Training je Drache<Info von="training" /></h3>
    {#if zeilen.length === 0}
      <p>Im Stall steht kein Drache.</p>
    {:else}
      <TrainingsListe {zeilen} />
    {/if}
  </div>
  {#snippet fuss()}<button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>
