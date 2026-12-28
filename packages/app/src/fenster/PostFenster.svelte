<!-- Post (Schreibtisch im Kontor, Leiste): alle Briefe, ungelesene zuerst sichtbar markiert. -->
<script lang="ts">
  import { type BriefArt, markiereAlleGelesen, ungelesenePost } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const briefe = $derived([...s.post].reverse());
  const ungelesen = $derived(ungelesenePost(s));
  const ART = {
    zeitraum: 'Bericht', einladung: 'Einladung', urkunde: 'Urkunde', verband: 'Verband', ehrung: 'Ehrung', abschied: 'Abschied',
    mitteilung: 'Mitteilung', schlupfbrief: 'Schlupfbrief', halterbrief: 'Halterbrief', bindungsmoment: 'Bindungsmoment', unterwegs: 'Von unterwegs', rueckkehr: 'Rückkehr', rivale: 'Rivale', auftrag: 'Lieferauftrag', deckanfrage: 'Deckanfrage', abenteuerbrief: 'Abenteuerbrief', ehreneinladung: 'Einladung an den Hof', besuch: 'Besuch', vorhaben: 'Vorhaben', atelier: 'Aus dem Atelier',
  } as const satisfies Record<BriefArt, string>;
</script>

<Fenster titel="Post" untertitel={ungelesen ? `${ungelesen} ungelesen` : 'alles gelesen'} onschliessen={schliessen}>
  {#if briefe.length === 0}
    <p class="leise">Noch keine Briefe.</p>
  {:else}
    <ul class="liste-schlicht briefe">
      {#each briefe as b (b.id)}
        <li>
          <button type="button" class:ungelesen={!b.gelesen} onclick={() => oberflaeche.oeffneBrief(b)}>
            <span class="siegel" aria-hidden="true"></span>
            <span><strong>{b.betreff}</strong><br /><span class="klein leise">{b.absender} · {datumText(b.woche).split(' · ')[0]} · {ART[b.art]}</span></span>
            {#if !b.gelesen}<span class="neu">neu</span>{/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet fuss()}
    {#if ungelesen > 0}<button class="knopf leise" type="button" onclick={() => spiel.tue((st) => markiereAlleGelesen(st))}>Alle gelesen</button>{/if}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  /* Briefe als Zeilen auf dem Blatt: Zeilenlinie darunter (liste-schlicht), Schweben als Ocker-Lasur */
  .briefe button {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.8rem;
    align-items: center;
    width: 100%;
    padding: 0.2rem 0.6rem 0.2rem 0.3rem;
    text-align: left;
    border: 0;
    border-radius: 0;
    background: none;
    font: inherit;
    color: var(--tinte);
    cursor: var(--zeiger-benutzen);
  }
  .briefe button:hover {
    background: var(--wasch);
  }
  .briefe button:active {
    background: var(--wasch-tief);
  }
  .briefe button:focus-visible {
    outline-offset: -3px;
  }
  /* gelesen: leerer Tintenkreis; ungelesen: roter Wachspunkt */
  .siegel {
    width: 1.15rem;
    height: 1.15rem;
    border-radius: 50%;
    border: 1.5px solid rgb(85 67 47 / 0.6);
  }
  .ungelesen .siegel {
    border: 0;
    background: radial-gradient(circle at 38% 32%, #c4473a, #94251a 62%, #66140c);
    box-shadow: 0 1px 1px rgb(40 10 0 / 0.5);
  }
  /* „neu“ als kleiner Stempel */
  .neu {
    padding: 0 0.4em;
    border: 2.5px double var(--stempelrot);
    border-radius: 3px;
    font: 400 0.88em/1.35 var(--schrift-titel);
    letter-spacing: 0.06em;
    color: var(--stempelrot);
    transform: rotate(-4deg);
  }
</style>
