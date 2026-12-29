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
  import Info from '../lib/komponenten/Info.svelte';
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
  /** Folgen für das Spiel als eigene Zeilen unter der Szene (ADR 0016), z. B. „Reiten möglich“. */
  const folgen = $derived(brief?.folgen ?? []);
  const lebt = $derived(info ? ['stall', 'ruhestand'].includes(s.drachen[info.drachenId]?.status ?? '') : false);

  $effect(() => {
    if (brief && !brief.gelesen) untrack(() => spiel.tue((st) => markiereGelesen(st, briefId)));
  });
</script>

{#if info}
  <Fenster art="pergament" klasse="szene-am-rand" titel={info.titel} aufnahmen={brief?.aufnahmen} onschliessen={schliessen}>
    {#if brief}<p class="kopf klein">{brief.absender} · {datumText(brief.woche)}</p>{/if}
    <div class="bild"><DrachenBild aussehen={info.aussehen} alt="{info.name}, {info.stufe === 'seelenband' ? 'im Seelenband' : 'verbunden'}" groesse="mittel" /></div>
    {#each absaetze as a, i (i)}
      {#if a.art === 'absatz'}<p>{a.text}</p>{:else}<ul>{#each a.punkte as p, k (k)}<li>{p}</li>{/each}</ul>{/if}
    {/each}
    <p class="moeglichkeit">
      <Piktogramm name={info.moeglichkeit === 'reiten' ? 'fluegel' : 'herzVoll'} groesse="1.6rem" />
      <span>
        <span class="stufe">{info.stufe === 'seelenband' ? 'Seelenband' : 'Verbunden'}<Info von="bindungsstufe" /></span>
        {#each folgen as f (f)}<span class="folge">{f}{#if info.moeglichkeit === 'reiten' && f.includes('Reiten')}<Info von="reiten" />{/if}</span>{/each}
      </span>
    </p>
    {#snippet fuss()}
      {#if lebt && !oberflaeche.festtagWartet}<button class="knopf leise" type="button" onclick={() => oberflaeche.betrete('box', info.drachenId)}>Zu {info.name}</button>{/if}
      <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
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
    border-radius: 2px;
    background: rgb(248 232 190 / 0.7);
    border: 1px solid var(--rand-rot);
    font-family: var(--schrift-text);
    font-weight: 600;
  }
  .moeglichkeit > span {
    display: grid;
    gap: 0.15rem;
  }
  .folge {
    font-weight: 400;
  }
  .moeglichkeit :global(svg) {
    color: var(--glut-tief);
  }
  /* Smartphone quer (ADR 0066): der Drache ganz neben dem Text (`.fenster.szene-am-rand`) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .bild {
      position: absolute;
      inset: 0 auto 0 0.2rem;
      z-index: 3;
      width: var(--szenenbild);
      margin: 0;
      align-items: center;
    }
  }
</style>
