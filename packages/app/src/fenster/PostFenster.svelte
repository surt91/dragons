<!-- Post (Schreibtisch im Kontor, Leiste): alle Briefe, ungelesene zuerst sichtbar markiert. -->
<script lang="ts">
  import { markiereAlleGelesen, ungelesenePost } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const briefe = $derived([...s.post].reverse());
  const ungelesen = $derived(ungelesenePost(s));
  const ART: Record<string, string> = {
    zeitraum: 'Bericht', wochenbrief: 'Wochenbrief', einladung: 'Einladung', urkunde: 'Urkunde', verband: 'Verband', ehrung: 'Ehrung', abschied: 'Abschied',
    mitteilung: 'Mitteilung', schlupfbrief: 'Schlupfbrief', halterbrief: 'Brief eines Halters', bindungsmoment: 'Bindungsmoment',
  };
</script>

<Fenster art="pergament" titel="Post" untertitel={ungelesen ? `${ungelesen} ungelesen` : 'alles gelesen'} onschliessen={schliessen}>
  {#if briefe.length === 0}
    <p class="leise">Noch keine Briefe.</p>
  {:else}
    <ul class="liste-schlicht briefe">
      {#each briefe as b (b.id)}
        <li>
          <button type="button" class:ungelesen={!b.gelesen} onclick={() => oberflaeche.oeffneBrief(b)}>
            <span class="siegel" aria-hidden="true"></span>
            <span><strong>{b.betreff}</strong><br /><span class="klein leise">{b.absender} · {datumText(b.woche).split(' · ')[0]} · {ART[b.art] ?? b.art}</span></span>
            {#if !b.gelesen}<span class="neu">neu</span>{/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet fuss()}
    {#if ungelesen > 0}<button class="knopf leise" type="button" onclick={() => spiel.tue((st) => markiereAlleGelesen(st))}>Alle als gelesen markieren</button>{/if}
    <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .briefe button {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.8rem;
    align-items: center;
    width: 100%;
    padding: 0.5rem 0.7rem;
    text-align: left;
    border: 1px solid rgb(110 80 40 / 0.25);
    border-radius: 6px;
    background: rgb(255 250 238 / 0.45);
    font: inherit;
    color: var(--tinte);
    cursor: var(--zeiger-benutzen);
  }
  .briefe button:hover {
    background: var(--papier-hell);
  }
  .siegel {
    width: 1.3rem;
    height: 1.3rem;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #d0b890, #8a7050);
  }
  .ungelesen .siegel {
    background: radial-gradient(circle at 35% 30%, #d84a3a, #8a1c10 60%, #5a0c06);
  }
  .neu {
    font-size: var(--groesse-klein);
    font-weight: 700;
    color: var(--glut-tief);
  }
</style>
