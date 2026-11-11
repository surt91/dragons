<!--
  Bindungsmoment (nach „Weiter“, nach einem besonderen Tag oder dem selbst geführten Start, aus der Post): eine kurze
  Szene, wenn ein Drache zum ersten Mal „Verbunden“ bzw. „Seelenband“ erreicht, mit dem Bild des Drachen und der neuen
  Möglichkeit (Reiten bzw. Begleiter auf dem Hof). Der Brief zählt damit als gelesen.
-->
<script lang="ts">
  import { bindungsmomentInfo, markiereGelesen } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { briefAbsaetze } from './hilfen.ts';
  import { datumText } from '../lib/texte.ts';

  interface Props {
    briefId: string;
    schliessen: () => void;
  }

  let { briefId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const info = $derived.by(() => {
    try {
      return bindungsmomentInfo(s, briefId);
    } catch {
      return null;
    }
  });
  const brief = $derived(s.post.find((b) => b.id === briefId));
  const absaetze = $derived(info ? briefAbsaetze(info.text) : []);
  const lebt = $derived(info ? ['stall', 'ruhestand'].includes(s.drachen[info.drachenId]?.status ?? '') : false);

  $effect(() => {
    if (brief && !brief.gelesen) untrack(() => spiel.tue((st) => markiereGelesen(st, briefId)));
  });
</script>

{#if info}
  <Fenster art="brief" titel={info.titel} untertitel={info.stufe === 'seelenband' ? 'Seelenband' : 'Verbunden'} onschliessen={schliessen}>
    {#if brief}<p class="kopf klein">{brief.absender} · {datumText(brief.woche)}</p>{/if}
    <div class="bild"><DrachenBild aussehen={info.aussehen} alt="{info.name}, {info.stufe === 'seelenband' ? 'im Seelenband' : 'verbunden'}" groesse="mittel" /></div>
    {#each absaetze.slice(0, -1) as a, i (i)}
      {#if a.art === 'absatz'}<p>{a.text}</p>{:else}<ul>{#each a.punkte as p, k (k)}<li>{p}</li>{/each}</ul>{/if}
    {/each}
    {#if absaetze.length > 0}
      {@const letzter = absaetze[absaetze.length - 1]!}
      <p class="moeglichkeit">
        <Piktogramm name={info.moeglichkeit === 'reiten' ? 'fluegel' : 'herzVoll'} groesse="1.6rem" />
        <span>{letzter.art === 'absatz' ? letzter.text : letzter.punkte.join(' ')}</span>
      </p>
    {/if}
    {#snippet fuss()}
      {#if lebt}<button class="knopf leise" type="button" onclick={() => oberflaeche.betrete('box', info.drachenId)}>Zu {info.name}</button>{/if}
      <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Bindungsmoment" breite="schmal" onschliessen={schliessen}><p>Diesen Moment gibt es nicht mehr.</p></Fenster>
{/if}

<style>
  .kopf {
    color: var(--tinte-leise);
    font-family: var(--schrift-text);
    font-style: italic;
  }
  .bild {
    display: flex;
    justify-content: center;
    margin: 0.4rem 0 0.8rem;
  }
  p {
    max-width: 60ch;
  }
  .moeglichkeit {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.7rem;
    align-items: center;
    padding: 0.6rem 0.8rem;
    border-radius: 8px;
    background: rgb(255 236 180 / 0.7);
    border: 1px solid var(--gold);
    font-family: var(--schrift-text);
    font-weight: 600;
  }
  .moeglichkeit :global(svg) {
    color: var(--glut-tief);
  }
</style>
