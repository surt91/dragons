<!--
  Einstieg beim ersten Spiel (ADR 0016: kurz): worum es geht, der Start (ein Paar Funkendrachen, ihr erstes Ei, das
  Lehrgen am Grundton) und die ersten drei Schritte – Plan der Jahreszeit, „Weiter“, Festtag. Alles Weitere steht hinter
  den Info-Zeichen und im Handbuch. Danach zeigt das Spiel den Plan des Frühlings.
-->
<script lang="ts">
  import { hauptart, stallDrachen } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { offeneHalte } from '../lib/halte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const funken = $derived(stallDrachen(s).filter((d) => d.herkunft === 'start' && hauptart(d.artanteile) === 'funkendrache'));
  const weibchen = $derived(funken.find((d) => d.geschlecht === 'weiblich'));
  const maennchen = $derived(funken.find((d) => d.geschlecht === 'maennlich'));
  const willkommen = $derived(s.post.find((b) => b.art === 'mitteilung'));
  const planOffen = $derived(offeneHalte(s).some((h) => h.art === 'jahreszeit'));

  /** Einstieg schließen; steht der Plan der Jahreszeit noch offen, kommt er als Nächstes. */
  function fertig(): void {
    const plan = planOffen;
    spiel.einstiegSchliessen();
    schliessen();
    if (plan) oberflaeche.oeffne({ art: 'jahreszeit' });
  }
</script>

<Fenster art="pergament" titel="Willkommen im Gestüt {s.gestuet.name}!" onschliessen={fertig}>
  <p>Du führst jetzt ein kleines Drachengestüt.</p>
  {#if weibchen && maennchen}<p>Es beginnt mit <strong>{weibchen.rufname}</strong> und <strong>{maennchen.rufname}</strong>, ihrem ersten Ei und Stallbursche Jost.</p>{/if}
  <p>Ihre Jungen werden bernsteinfarben, golden oder zitronengelb.<Info von="grundton" /></p>
  <ol class="schritte">
    <li><strong>Plan der Jahreszeit</strong><Info von="planDerJahreszeit" />: Verteile deine fünf Schwerpunkte<Info von="schwerpunkt" />.</li>
    <li><strong>Weiter</strong><Info von="weiter" />: Die Zeit läuft bis zum nächsten Halt<Info von="halt" />.</li>
    <li><strong>Festtag</strong><Info von="festtag" />: Nenne deine Drachen am Anschlagbrett in der Stadt.</li>
  </ol>
  <p class="klein">Das <Info von="infoZeichen" /> erklärt einen Begriff, das Handbuch alle: Taste <kbd>B</kbd>.</p>
  {#if willkommen}<p class="klein"><button class="link" type="button" onclick={() => oberflaeche.oeffne({ art: 'brief', briefId: willkommen.id })}>Brief von Jost lesen</button></p>{/if}
  {#snippet fuss()}
    <button class="knopf" type="button" onclick={fertig}>{#if planOffen}<Piktogramm name="kalender" /> Plan festlegen{:else}Los geht’s{/if}</button>
  {/snippet}
</Fenster>

<style>
  .schritte {
    font-family: var(--schrift-text);
    display: grid;
    gap: 0.45rem;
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
