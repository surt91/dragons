<!-- Sonnenwiese: Ruheständler, freie Plätze, Ausbau; wer ab 8 Jahren in den Ruhestand gehen kann. -->
<script lang="ts">
  import { baueAus, gebaeudeInfo, pruefeRuhestand, ruhestaendler, schickeInRuhestand, stallDrachen } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { alterText, formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const info = $derived(gebaeudeInfo(s, 'sonnenwiese'));
  const alte = $derived(ruhestaendler(s));
  const kandidaten = $derived(stallDrachen(s).filter((d) => pruefeRuhestand(s, d.id) === null));
</script>

<Fenster titel={info.stufenName} untertitel="{alte.length} von {info.kapazitaet} Plätzen" onschliessen={schliessen}>
  <p>Alte Drachen brauchen keine Box mehr. Auf der Sonnenwiese geben sie als Mentoren Bindung und Trainingseifer an die Jungen weiter.</p>
  {#if alte.length === 0}
    <p class="leise">Noch genießt niemand den Ruhestand. Ab etwa 8 Jahren dürfen Drachen hierher.</p>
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
    <ul class="liste-schlicht">
      {#each kandidaten as d (d.id)}
        <li class="reihe"><span>{kurzname(d)}</span>
          <Aktionsknopf art="klein" grund={pruefeRuhestand(s, d.id)} onclick={() => spiel.tue((st) => schickeInRuhestand(st, d.id), `${kurzname(d)} zieht auf die Sonnenwiese.`)}>In den Ruhestand</Aktionsknopf>
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet fuss()}
    {#if info.naechsteStufe}
      <Aktionsknopf grund={info.ausbauGrund} onclick={() => spiel.tue((st) => baueAus(st, 'sonnenwiese'), `${info.naechsteStufe?.name} angelegt.`)}>
        Ausbau: {info.naechsteStufe.name} ({formatGold(info.naechsteStufe.preis)})
      </Aktionsknopf>
    {/if}
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>
