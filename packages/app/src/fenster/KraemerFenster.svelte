<!--
  Krämer (Stadt): Ausrüstung für Ausflüge und Expeditionen (ADR 0024: Laterne, Seil, Spaten, Proviant; Angebot,
  Preis und Sperrgrund aus dem Kern, `gegenstandsAngebot`), was das Gestüt schon hat, ist als im Besitz markiert.
-->
<script lang="ts">
  import { gegenstandsAngebot, kaufeGegenstand } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const ausruestung = $derived(gegenstandsAngebot(s));
  const imBesitz = $derived(ausruestung.filter((g) => g.besessen).length);
</script>

<Fenster breite="breit" titel="Krämer Kaspar" untertitel="{imBesitz} von {ausruestung.length} Stücken im Besitz" onschliessen={schliessen}>
  {#snippet portraet()}<Portraet bild="portraets/kraemer" name="Kaspar" rolle="Krämer" farbe="#6b5632" />{/snippet}
  <p class="rede">„Laterne, Seil, Spaten – alles für unterwegs, fest und wetterfest.“</p>
  <p class="klein leise">Für Ausflüge und Expeditionen, gehört dem Gestüt<Info von="ausruestung" />.</p>
  <ul class="liste-schlicht" data-ausruestung-angebot>
    {#each ausruestung as g (g.id)}
      <li class="ware" data-gegenstand={g.id} data-besessen={g.besessen ? '' : undefined}>
        <span><strong>{g.name}</strong>{#if g.besessen} <span class="abzeichen moos"><Piktogramm name="haken" /> im Besitz</span>{/if}<br /><span class="klein">{g.beschreibung}</span></span>
        <span class="preis">{#if g.preis !== null}<strong>{formatGold(g.preis)}</strong>{/if}
          {#if !g.besessen}
            <Aktionsknopf art="leise klein" grund={g.grund} onclick={() => spiel.tue((st) => kaufeGegenstand(st, g.id), `${g.name} gehört jetzt dem Gestüt.`)}><Piktogramm name="waage" /> Kaufen</Aktionsknopf>
          {/if}
        </span>
      </li>
    {/each}
  </ul>
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Auf Wiedersehen</button>{/snippet}
</Fenster>

<style>
  .rede {
    font-family: var(--schrift-titel);
    font-style: italic;
  }
  .ware {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.8rem;
    align-items: center;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid rgb(110 80 40 / 0.2);
  }
  .preis {
    display: grid;
    gap: 0.3rem;
    justify-items: end;
  }
</style>
