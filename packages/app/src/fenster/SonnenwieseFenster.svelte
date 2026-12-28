<!-- Sonnenwiese: Ruheständler, freie Plätze, Ausbau; wer ab 8 Jahren in den Ruhestand gehen kann. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { baueAus, gebaeudeInfo, pruefeRuhestand, ruhestaendler, schickeInRuhestand, stallDrachen } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Rueckfrage from '../lib/komponenten/Rueckfrage.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { RUHESTAND_FOLGE, alterText, formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const info = $derived(gebaeudeInfo(s, 'sonnenwiese'));
  const alte = $derived(ruhestaendler(s));
  const kandidaten = $derived(stallDrachen(s).filter((d) => pruefeRuhestand(s, d.id) === null));
  /** Drache, nach dessen Ruhestand gerade gefragt wird; Esc und × nehmen erst die Frage zurück. */
  let gefragt = $state<string | null>(null);
  let liste = $state<HTMLElement | null>(null);
  /** Fragt nach diesem Drachen (`null`: nicht mehr); der Fokus geht auf „Nein“ und zurück auf den Knopf, von dem man kam. */
  async function frage(id: string | null): Promise<void> {
    const vorher = gefragt;
    gefragt = id;
    await tick();
    liste?.querySelector<HTMLElement>(id === null ? `[data-ruhestand="${vorher}"] button` : '[data-ruhestand-nein]')?.focus();
  }
  function einenSchrittZurueck(): void {
    if (gefragt === null) schliessen();
    else void frage(null);
  }
  function inRuhestand(id: string, name: string): void {
    gefragt = null;
    spiel.tue((st) => schickeInRuhestand(st, id), `${name} zieht auf die Sonnenwiese.`);
  }
</script>

<Fenster titel={info.stufenName} untertitel="{alte.length} von {info.kapazitaet} Plätzen" onschliessen={einenSchrittZurueck}>
  <p class="klein">Hier leben deine Drachen im Ruhestand<Info von="ruhestand" />.</p>
  {#if alte.length === 0}
    <p class="leise">Noch niemand im Ruhestand.</p>
  {:else}
    <ul class="liste-schlicht">
      {#each alte as d (d.id)}
        <li class="reihe">
          <DrachenBild aussehen={drachenAussehen(s, d.id)} alt="" groesse="mini" grund="keiner" />
          <span><strong>{kurzname(d)}</strong> · {alterText(s.woche - d.geschluepft)}</span>
          <button class="knopf leise klein" type="button" onclick={() => oberflaeche.betrete('box', d.id)}>Besuchen</button>
        </li>
      {/each}
    </ul>
  {/if}
  {#if kandidaten.length > 0}
    <h3>Bereit für den Ruhestand</h3>
    <ul class="liste-schlicht" bind:this={liste}>
      {#each kandidaten as d (d.id)}
        {#if gefragt === d.id}
          <li>
            <Rueckfrage frage="{kurzname(d)} in den Ruhestand schicken?" text={RUHESTAND_FOLGE}>
              <button class="knopf moos" type="button" onclick={() => inRuhestand(d.id, kurzname(d))}>Ja, in den Ruhestand</button>
              <button class="knopf leise" type="button" data-ruhestand-nein onclick={() => frage(null)}>Nein</button>
            </Rueckfrage>
          </li>
        {:else}
          <li class="reihe" data-ruhestand={d.id}><span>{kurzname(d)}</span>
            <Aktionsknopf art="leise klein" grund={pruefeRuhestand(s, d.id)} onclick={() => frage(d.id)}>In den Ruhestand</Aktionsknopf>
          </li>
        {/if}
      {/each}
    </ul>
  {/if}
  {#snippet fuss()}
    {#if info.naechsteStufe}
      <Aktionsknopf art="leise" grund={info.ausbauGrund} onclick={() => spiel.tue((st) => baueAus(st, 'sonnenwiese'), `${info.naechsteStufe?.name} angelegt.`)}>
        Ausbauen · {formatGold(info.naechsteStufe.preis)}
      </Aktionsknopf>
    {/if}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>
