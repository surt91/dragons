<!--
  Einstieg beim ersten Spiel (ADR 0016: kurz; nach Gründungsmarkt oder Werkstatt ohne das Lehrgen, ADR 0031): worum es geht, der Start (ein Paar Funkendrachen, ihr erstes Ei, das
  Lehrgen am Grundton) und die ersten drei Schritte – Plan der Jahreszeit, „Weiter“, Festtag. Alles Weitere steht hinter
  den Info-Zeichen und im Handbuch. Dazu liest Jost seinen Willkommensbrief vor (ADR 0059). Danach zeigt das Spiel den Plan des Frühlings.
-->
<script lang="ts">
  import { type Gruendungsweg, stallDrachen, szenarioInfo, urkundeVon } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import SpielstandImportTeil from './SpielstandImportTeil.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { pruefeImportDatei } from '../lib/datei.ts';
  import type { GelesenesPaket } from '../lib/spielstand-paket.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { offeneHalte } from '../lib/halte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  let dateiFeld = $state<HTMLInputElement | null>(null);
  let importVorschau = $state.raw<{ paket: GelesenesPaket; dateiname: string } | null>(null);
  /** Nur der klassische Start hat das Lehrgen am Grundton (ADR 0012). */
  const LEHRGEN = { klassisch: true, markt: false, werkstatt: false, szenario: false } as const satisfies Record<Gruendungsweg, boolean>;
  const gruender = $derived(stallDrachen(s).filter((d) => d.herkunft === 'start'));
  const namen = $derived(gruender.map((d) => d.rufname));
  const lehrgen = $derived(LEHRGEN[urkundeVon(s).weg]);
  const szenario = $derived(szenarioInfo(s));
  const mitEi = $derived(Object.keys(s.eier).length > 0);
  const willkommen = $derived(s.post.find((b) => b.art === 'mitteilung'));
  const planOffen = $derived(offeneHalte(s).some((h) => h.art === 'jahreszeit'));

  async function dateiGewaehlt(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const datei = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!datei) return;
    importVorschau = await pruefeImportDatei(datei);
  }

  /** Einstieg schließen; steht der Plan der Jahreszeit noch offen, kommt er als Nächstes. */
  function fertig(): void {
    const plan = planOffen;
    spiel.einstiegSchliessen();
    schliessen();
    if (plan) oberflaeche.oeffne({ art: 'jahreszeit' });
  }
</script>

<Fenster art="pergament" titel="Willkommen im Gestüt {s.gestuet.name}!" aufnahmen={willkommen?.aufnahmen} onschliessen={fertig}>
  {#if importVorschau}
    <SpielstandImportTeil
      paket={importVorschau.paket}
      dateiname={importVorschau.dateiname}
      ohneAktuellenStand={spiel.gruendungAnbieten}
      onabbrechen={() => (importVorschau = null)}
      ongeladen={() => { importVorschau = null; oberflaeche.betrete('hof'); }}
    />
  {:else}
    <p>Du führst jetzt ein kleines Drachengestüt.</p>
    {#if namen.length >= 2}<p>Es beginnt mit {#each namen as n, i (i)}{#if i > 0}{i === namen.length - 1 ? ' und ' : ', '}{/if}<strong>{n}</strong>{/each}{mitEi ? ', ihrem ersten Ei' : ''} und Stallbursche Jost.</p>{/if}
    {#if szenario}<p data-einstieg-szenario><strong>{szenario.ziel}</strong><Info von="szenario" /></p>{/if}
    {#if lehrgen}<p>Ihre Jungen werden bernsteinfarben, golden oder zitronengelb.<Info von="grundton" /></p>{/if}
    <ol class="schritte">
      <li><strong>Plan der Jahreszeit</strong><Info von="planDerJahreszeit" />: Nimm dir etwas für den Frühling vor<Info von="vorhaben" />.</li>
      <li><strong>Weiter</strong><Info von="weiter" />: Die Zeit läuft bis zum nächsten Halt<Info von="halt" />.</li>
      <li><strong>Festtag</strong><Info von="festtag" />: Melde deine Drachen am Anschlagbrett in der Stadt an.</li>
    </ol>
    <p class="klein">Das <Info von="infoZeichen" /> erklärt einen Begriff, das Handbuch alle: <span class="nur-tasten">Taste <kbd>B</kbd></span><span class="nur-finger">im Menü</span>.</p>
    {#if willkommen}<p class="klein"><button class="link tippzeile" type="button" onclick={() => oberflaeche.oeffne({ art: 'brief', briefId: willkommen.id })}>Brief von Jost lesen</button></p>{/if}
  {/if}
  <input bind:this={dateiFeld} class="unsichtbar" type="file" accept=".json,application/json" tabindex="-1" aria-hidden="true" onchange={dateiGewaehlt} />
  {#snippet fuss()}
    {#if !importVorschau}
      <button class="knopf leise" type="button" onclick={() => dateiFeld?.click()} data-einstieg-laden><Piktogramm name="laden" /> Spielstand laden …</button>
      <button class="knopf" type="button" onclick={fertig}>{#if planOffen}<Piktogramm name="kalender" /> Plan festlegen{:else}Los geht’s{/if}</button>
    {/if}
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
