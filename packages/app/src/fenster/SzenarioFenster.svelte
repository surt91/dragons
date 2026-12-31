<!--
  Das Szenario dieses Gestüts (ADR 0056): Ziel und Restzeit, solange es läuft, danach der Ausgang (geschafft oder Frist
  vorbei) als Schlussfenster. Es öffnet sich am Halt, von der Pinnwand und aus dem Menü. Alles kommt aus dem Kern
  (`szenarioInfo`). Haken: `data-szenario` (`offen`, `geschafft`, `verfehlt`, `keines`).
-->
<script lang="ts">
  import { SZENARIO_STUFEN, SZENARIO_TEXTE, aufnahmen, fuelleText, sprichSzenario, szenarioInfo } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { datumText } from '../lib/texte.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { anzahl, drachenAussehen } from '../raeume/hilfen.ts';
  import { szenariobild } from '../raeume/reisebilder.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const T = SZENARIO_TEXTE.schluss;
  const s = $derived(spiel.stand);
  const z = $derived(szenarioInfo(s));
  /** Der Drache, der das Ziel erfüllt hat, solange der Stand ihn kennt. */
  const held = $derived(z?.ausgang?.art === 'geschafft' ? s.drachen[z.ausgang.drachenId] : undefined);
</script>

{#if z}
  {@const bild = szenariobild(z.id)}
  <Fenster titel={z.name} untertitel="Szenario · {SZENARIO_STUFEN[z.stufe]}" aufnahmen={z.ausgang ? aufnahmen(sprichSzenario(z.ausgang.art)) : undefined} onschliessen={schliessen}>
    <div class="szenario-stand" data-szenario={z.ausgang?.art ?? 'offen'}>
      {#if bild && !held}<img class="szenario-bild" data-szenariobild={bild} src={bildUrl(bild)} alt="" draggable="false" />{/if}
      {#if z.ausgang === null}
        <p>{z.lage}</p>
        <p><Piktogramm name="stern" /> <strong>{z.ziel}</strong><Info von="szenario" /></p>
        <p><Piktogramm name="uhr" /> Noch {anzahl(z.restWochen, 'Woche', 'Wochen')}, bis zum Ende von Jahr {z.jahre}.</p>
      {:else if z.ausgang.art === 'geschafft'}
        <p class="szenario-schluss"><Piktogramm name="stern" /> {T.geschafft}</p>
        {#if held}
          <figure><DrachenBild aussehen={drachenAussehen(s, held.id)} alt={held.rufname} groesse="mittel" grund="aquarell" /></figure>
          <p>{fuelleText(T.held, held)}</p>
        {/if}
        <p>{z.ziel}</p>
        <p class="klein"><Piktogramm name="haken" /> Erreicht: {datumText(z.ausgang.woche)}, Frist {anzahl(z.jahre, 'Jahr', 'Jahre')}</p>
      {:else if z.ausgang.art === 'verfehlt'}
        <p class="szenario-schluss"><Piktogramm name="uhr" /> {T.verfehlt}</p>
        <p>{z.ziel}</p>
        <p class="leise">{T.weiter}</p>
      {:else}
        {z.ausgang satisfies never}
      {/if}
    </div>
    {#snippet fuss()}
      {#if z.ausgang}<button class="knopf leise" type="button" data-szenario-neu onclick={() => oberflaeche.oeffne({ art: 'gruenden', schritt: 'szenario' })}><Piktogramm name="neu" /> Szenario gründen …</button>{/if}
      <button class="knopf leise" type="button" onclick={schliessen}>{z.ausgang ? 'Weiterspielen' : 'Schließen'}</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Szenario" breite="schmal" onschliessen={schliessen}><p class="leise" data-szenario="keines">Dieses Gestüt hat kein Szenario.</p></Fenster>
{/if}

<style>
  .szenario-stand {
    display: grid;
    gap: 0.6rem;
  }
  .szenario-stand p,
  .szenario-stand figure {
    margin: 0;
  }
  .szenario-bild {
    width: min(100%, 18rem);
    aspect-ratio: 3 / 2;
    justify-self: center;
    border-radius: 4px;
  }
  .szenario-schluss {
    font-family: var(--schrift-titel);
    font-size: 1.3em;
  }
</style>
