<!--
  Brief (Post, Wochenbrief nach „Woche beenden“): Absender, Datum, Text mit Absätzen und Aufzählungen. Wird beim Öffnen
  als gelesen markiert. Beim aktuellen Wochenbrief stehen darunter die Finanzen und passende Wege – ein frisch
  geschlüpfter, unbenannter Drache bekommt gleich einen Knopf „Namen geben“.
-->
<script lang="ts">
  import { markiereGelesen, stallDrachen, ungelesenePost } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { kurzname } from '../raeume/hilfen.ts';
  import { briefAbsaetze } from './hilfen.ts';
  import { datumText, formatGold } from '../lib/texte.ts';

  interface Props {
    briefId: string;
    schliessen: () => void;
  }

  let { briefId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const brief = $derived(s.post.find((b) => b.id === briefId));

  $effect(() => {
    if (brief && !brief.gelesen) untrack(() => spiel.tue((st) => markiereGelesen(st, briefId)));
  });

  const bericht = $derived(brief?.art === 'wochenbrief' && spiel.bericht && spiel.bericht.woche === brief.woche - 1 ? spiel.bericht : null);
  const posten = $derived(
    bericht
      ? ([['Futter', bericht.finanzen.futter], ['Unterhalt', bericht.finanzen.unterhalt], ['Personal', bericht.finanzen.personal], ['Notunterbringung', bericht.finanzen.notunterbringung], ['Verbandsgebühr', bericht.finanzen.verbandsgebuehr]] as [string, number][]).filter(([, b]) => b > 0)
      : [],
  );
  /** Frisch geschlüpfte bzw. noch unbenannte Drachen: Namensgebung anbieten. */
  const unbenannt = $derived(stallDrachen(s).filter((d) => !d.benannt));
  const naechster = $derived([...s.post].reverse().find((b) => !b.gelesen && b.id !== briefId));
  const drache = $derived(brief?.drachenId ? s.drachen[brief.drachenId] : undefined);
</script>

{#if brief}
  <Fenster art="brief" titel={brief.betreff} onschliessen={schliessen}>
    <p class="kopf klein">{brief.absender} · {datumText(brief.woche)}</p>
    {#each briefAbsaetze(brief.text) as a, i (i)}
      {#if a.art === 'absatz'}<p>{a.text}</p>
      {:else}
        {#if a.kopf}<p>{a.kopf}</p>{/if}
        <ul>{#each a.punkte as p, k (k)}<li>{p}</li>{/each}</ul>
      {/if}
    {/each}
    {#if bericht && posten.length}
      <table class="finanzen">
        <tbody>
          {#each posten as [name, betrag] (name)}<tr><th scope="row">{name}</th><td>− {formatGold(betrag)}</td></tr>{/each}
          <tr class="summe"><th scope="row">Ausgaben</th><td>− {formatGold(bericht.finanzen.ausgaben)}</td></tr>
          <tr class="summe"><th scope="row">In der Truhe</th><td>{formatGold(bericht.finanzen.kontostand)}</td></tr>
        </tbody>
      </table>
    {/if}
    {#if brief.art === 'wochenbrief' && unbenannt.length > 0}
      <p class="hinweis"><Piktogramm name="ei" /> <span>{unbenannt.length === 1 ? 'Ein Jungtier wartet' : `${unbenannt.length} Jungtiere warten`} auf einen Namen.</span></p>
    {/if}
    {#snippet fuss()}
      {#if brief.art === 'wochenbrief'}
        {#each unbenannt.slice(0, 3) as d (d.id)}
          <button class="knopf" type="button" onclick={() => oberflaeche.oeffne({ art: 'name', drachenId: d.id })}><Piktogramm name="stift" /> {kurzname(d)}: Namen geben</button>
        {/each}
      {/if}
      {#if brief.art === 'einladung'}<button class="knopf leise" type="button" onclick={() => { oberflaeche.betrete('stadt'); oberflaeche.oeffne({ art: 'anschlagbrett' }); }}>Zum Anschlagbrett</button>{/if}
      {#if drache && (drache.status === 'stall' || drache.status === 'ruhestand')}<button class="knopf leise" type="button" onclick={() => oberflaeche.betrete('box', drache.id)}>Zu {kurzname(drache)}</button>{/if}
      {#if naechster}<button class="knopf leise" type="button" onclick={() => oberflaeche.ersetze({ art: 'brief', briefId: naechster.id })}>Nächster Brief ({ungelesenePost(s)})</button>{/if}
      <button class="knopf leise" type="button" onclick={schliessen}>Weglegen</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Brief" breite="schmal" onschliessen={schliessen}><p>Diesen Brief gibt es nicht mehr.</p></Fenster>
{/if}

<style>
  .kopf {
    color: var(--tinte-leise);
    font-family: var(--schrift-text);
    font-style: italic;
  }
  p {
    max-width: 60ch;
  }
  .finanzen {
    width: min(100%, 24rem);
    border-collapse: collapse;
    font-family: var(--schrift-text);
    font-size: 0.92em;
    margin: 0.6rem 0;
  }
  .finanzen th {
    text-align: left;
    font-weight: 500;
    color: var(--tinte-leise);
  }
  .finanzen td {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .finanzen th,
  .finanzen td {
    padding: 0.15rem 0;
    border-bottom: 1px solid rgb(110 80 40 / 0.18);
  }
  .summe th,
  .summe td {
    font-weight: 700;
    color: var(--tinte);
  }
  .hinweis {
    font-family: var(--schrift-text);
    font-size: 0.95em;
  }
</style>
