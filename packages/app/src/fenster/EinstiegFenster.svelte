<!--
  Einstieg beim ersten Spiel: der Start (ein Paar Funkendrachen und ihr erstes Ei), das Lehrgen am Grundton der Farbe
  (beide Gründer mischerbig zwischen Bernstein und Zitrin, dazu verdeckt Albino) und die neue Schleife: Plan der
  Jahreszeit, „Weiter“ bis zum nächsten Halt, Festtage, Schlupfbriefe. Danach zeigt das Spiel den Plan des Frühlings.
-->
<script lang="ts">
  import { BESONDERE_TAGE, SCHWERPUNKTE_JE_JAHRESZEIT, hauptart, stallDrachen } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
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

<Fenster art="brief" titel="Willkommen im Gestüt {s.gestuet.name}!" onschliessen={fertig}>
  <p>
    Du übernimmst ein Paar Funkendrachen{#if weibchen && maennchen}, <strong>{weibchen.rufname}</strong> und <strong>{maennchen.rufname}</strong>,{/if}
    ihr erstes Ei im Bruthaus, etwas Gold und den Stallburschen Jost. Wenige Drachen, viel Zeit für jeden: Das Ei schlüpft schon nach zwei Wochen –
    dann gibst du deinem ersten eigenen Drachen einen Namen.
  </p>
  <div class="lehrgen">
    <Piktogramm name="farbe" groesse="2rem" />
    <p>
      <strong>Das Lehrgen:</strong> Beide Gründer sind golden – sie tragen am <strong>Grundton der Farbe</strong> je ein Bernstein- und ein Zitrin-Gen.
      Der Erbgang ist intermediär: Ihre Kinder werden <strong>bernsteinfarben, golden oder zitronengelb</strong>, im Mittel etwa 1 : 2 : 1.
      Und verdeckt tragen beide das Albino-Gen: Jedes vierte Junge kann ein weißer Drache sein – Albino-Eier sind fast weiß und glatt.
      Was du über die Gene erschließt, steht im Zuchtnotizbuch im Kontor.
    </p>
  </div>
  <ol class="schritte">
    <li><strong>Plan der Jahreszeit:</strong> Verteile {SCHWERPUNKTE_JE_JAHRESZEIT} Schwerpunkte – trainieren, pflegen, spielen –, sie wirken jede Woche. Dazu {BESONDERE_TAGE.jeJahreszeit} besondere Tage je Jahreszeit für einen Ausflug, eine Technik, die Schauvorbereitung oder die Brutpflege – in der Box eines Drachen bzw. am Ei.</li>
    <li><strong>„Weiter“</strong> (Leiste oder Wandkalender im Kontor): Die Zeit läuft bis zum nächsten Halt – ein Festtag, ein Schlupf, eine neue Jahreszeit. Der Stallbursche berichtet, was dazwischen geschah; <strong>+1</strong> geht nur eine Woche weiter.</li>
    <li><strong>Festtage:</strong> Achtmal im Jahr nennst du am Anschlagbrett in der Stadt bis zu drei Drachen. Einen Start führst du selbst im Minispiel, die anderen führt das Personal.</li>
    <li><strong>Eier und Halter:</strong> Eier, die du nicht selbst ausbrütest, nehmen Halter aus der Gegend. Schlüpft dort etwas, kommt ein Schlupfbrief – und das Tier bleibt Teil deiner Linie.</li>
  </ol>
  <p class="klein">Taste <kbd>H</kbd> zeigt alles, was man anklicken kann; die Statuszeile unten sagt, was ein Klick tut. <kbd>W</kbd> ist „Weiter“, <kbd>J</kbd> der Plan der Jahreszeit.</p>
  {#if willkommen}<p class="klein"><button class="link" type="button" onclick={() => oberflaeche.oeffne({ art: 'brief', briefId: willkommen.id })}>Willkommensbrief des Stallburschen lesen</button></p>{/if}
  {#snippet fuss()}
    <button class="knopf" type="button" onclick={fertig}>{#if planOffen}<Piktogramm name="kalender" /> Zum Plan der Jahreszeit{:else}Verstanden{/if}</button>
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
