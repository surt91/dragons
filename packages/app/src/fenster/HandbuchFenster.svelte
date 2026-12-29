<!--
  Handbuch (ADR 0016): alle Erklärungen des Katalogs nach Themen – links das Inhaltsverzeichnis, rechts die Einträge des
  gewählten Themas oder die Treffer der Suche (`sucheImHandbuch`). Zu finden im Regal im Kontor, im Menü und mit Taste B; der Verweis „Im Handbuch“ eines Erklärzettels
  schlägt es beim Eintrag auf.
-->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import { type InfoSchluessel, type Thema, KATALOG, handbuch, istInfoSchluessel, sucheImHandbuch } from '../lib/katalog.ts';

  let { eintrag, schliessen }: { eintrag?: string; schliessen: () => void } = $props();

  const kapitel = handbuch();
  const start = untrack(() => (eintrag && istInfoSchluessel(eintrag) ? eintrag : null));
  let thema = $state<Thema>(start ? KATALOG[start].thema : 'zeit');
  let markiert = $state<string | null>(start);
  let seite = $state<HTMLElement | null>(null);
  const aktuell = $derived(kapitel.find((k) => k.thema === thema)!);
  let suche = $state('');
  const sucht = $derived(suche.trim() !== '');
  const treffer = $derived(sucheImHandbuch(suche));

  async function zeige(schluessel: string): Promise<void> {
    if (!istInfoSchluessel(schluessel)) return;
    suche = '';
    thema = KATALOG[schluessel].thema;
    markiert = schluessel;
    await tick();
    seite?.querySelector(`[data-eintrag="${schluessel}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  function waehle(t: Thema): void {
    suche = '';
    thema = t;
    markiert = null;
    seite?.scrollTo?.({ top: 0 });
  }

  $effect(() => {
    if (start) void zeige(start);
  });
</script>

{#snippet zeile(schluessel: InfoSchluessel, kapitelTitel: string | null)}
  {@const x = KATALOG[schluessel]}
  {@const siehe = 'siehe' in x ? x.siehe : undefined}
  <div class="eintrag" class:markiert={markiert === schluessel} data-eintrag={schluessel} data-markiert={markiert === schluessel ? '' : undefined}>
    <dt>{x.titel}{#if kapitelTitel}<span class="klein leise">{` · ${kapitelTitel}`}</span>{/if}</dt>
    <dd>
      {x.text}
      {#if siehe?.length}
        <span class="siehe">Siehe:
          {#each siehe as s, i (s)}{#if istInfoSchluessel(s)}<button type="button" class="verweis tippzeile" onclick={() => zeige(s)}>{KATALOG[s].titel}</button>{#if i < siehe.length - 1}{', '}{/if}{/if}{/each}
        </span>
      {/if}
    </dd>
  </div>
{/snippet}

<Fenster art="buch" breite="breit" titel="Handbuch" onschliessen={schliessen}>
  <div class="seiten">
    <nav class="inhalt" aria-label="Themen">
      <label class="feld suche"><span>Suchen</span><input type="search" autocomplete="off" bind:value={suche} oninput={() => (markiert = null)} data-handbuch-suche /></label>
      <h3>Inhalt</h3>
      <ol class="liste-schlicht">
        {#each kapitel as k (k.thema)}
          <li>
            <button type="button" class="thema" data-thema={k.thema} aria-current={!sucht && k.thema === thema ? 'true' : undefined} onclick={() => waehle(k.thema)}>
              {k.titel}<span class="leise">{` · ${k.eintraege.length}`}</span>
            </button>
          </li>
        {/each}
      </ol>
    </nav>
    <section class="eintraege" bind:this={seite} aria-labelledby="handbuch-kapitel">
      {#if sucht}
        <h3 id="handbuch-kapitel" role="status" data-handbuch-treffer={treffer.length}>{treffer.length === 0 ? 'Nichts gefunden' : `${treffer.length} Treffer`}</h3>
        <dl>{#each treffer as e (e.schluessel)}{@render zeile(e.schluessel, e.kapitel)}{/each}</dl>
      {:else}
        <h3 id="handbuch-kapitel">{aktuell.titel}</h3>
        <dl>{#each aktuell.eintraege as e (e.schluessel)}{@render zeile(e.schluessel, null)}{/each}</dl>
      {/if}
    </section>
  </div>
  {#snippet fuss()}<button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Zuklappen</button>{/snippet}
</Fenster>

<style>
  .seiten {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    column-gap: 3rem;
    min-height: 26rem;
  }
  .inhalt h3,
  .eintraege h3 {
    margin-top: 0;
  }
  /* das Inhaltsverzeichnis bleibt beim Blättern stehen */
  .inhalt {
    position: sticky;
    top: 0;
    align-self: start;
  }
  .suche {
    margin-bottom: 0.8rem;
  }
  .inhalt ol {
    gap: 0.2rem;
  }
  .thema {
    width: 100%;
    padding: 0.35rem 0.6rem;
    border: 0;
    border-radius: 2px;
    background: none;
    font: 600 1.05em var(--schrift-titel);
    color: var(--tinte);
    text-align: left;
    cursor: var(--zeiger-benutzen);
  }
  .thema:hover {
    background: rgb(248 232 190 / 0.6);
  }
  .thema[aria-current='true'] {
    background: rgb(248 232 190 / 0.95);
    box-shadow: inset 3px 0 0 var(--glut);
    color: var(--glut-tief);
  }
  .thema:focus-visible,
  .verweis:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }
  dl {
    margin: 0;
    display: grid;
    gap: 0.7rem;
  }
  .eintrag {
    padding: 0.3rem 0.5rem;
    border-radius: 2px;
  }
  .eintrag.markiert {
    background: var(--wasch);
    box-shadow: inset 3px 0 0 var(--rote-tinte);
  }
  dt {
    font: italic 400 1.1em var(--schrift-titel);
    color: var(--rote-tinte);
  }
  dd {
    margin: 0.1rem 0 0;
  }
  .siehe {
    display: block;
    font-size: 0.9em;
    color: var(--tinte-leise);
  }
  .verweis {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: var(--glut-tief);
    text-decoration: underline;
    text-underline-offset: 0.15em;
    cursor: var(--zeiger-benutzen);
  }
  @media (hover: none) and (pointer: coarse) {
    .thema {
      min-height: 2.6rem;
    }
  }
</style>
