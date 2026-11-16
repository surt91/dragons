<!--
  Pinnwand im Kontor (ADR 0030): die Übersicht über alles, was gerade läuft, in Gruppen (Aufträge, Hinweise, Unterwegs,
  Nächster Festtag, Laufendes, Aus der Zeitung). Jede Zeile ist ein Knopf zur Quelle (Abenteuerbuch, Steckbrief,
  Anschlagbrett, Lehrauftrag, Ei, Brief, Dossier); das neue Fenster legt sich darüber, Schließen führt hierher zurück.
  Gruppen ohne Einträge erscheinen nicht. Alles kommt aus `pinnwand` im Kern.

  Gesehen: Beim Öffnen merkt der Kern die Einträge (`sehePinnwandAn`); was dabei neu war, bleibt im Fenster markiert.
  Die Zettel im Raum sind Schmuck – dies ist die zugängliche Fassung. Haken: `data-pinnwand`, `data-pinnwand-gruppe`,
  `data-pinnwand-eintrag` (Art), `data-neu`.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { type PinnwandEintrag, pinnwand, sehePinnwandAn } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { GRUPPE_ZEICHEN, ZIEL_HANDLUNG, pinnwandFenster } from '../lib/pinnwand.ts';

  let { schliessen }: { schliessen: () => void } = $props();

  const p = $derived(pinnwand(spiel.stand));
  /** Was beim Öffnen neu war (bleibt markiert, solange das Fenster offen ist). */
  const neuBeimOeffnen: ReadonlySet<string> = untrack(() => new Set(pinnwand(spiel.stand).eintraege.filter((e) => e.neu).map((e) => e.schluessel)));
  $effect(() => {
    untrack(() => {
      if (pinnwand(spiel.stand).neu > 0) spiel.tue(sehePinnwandAn);
    });
  });
  const istNeu = (e: PinnwandEintrag): boolean => e.neu || neuBeimOeffnen.has(e.schluessel);
</script>

<Fenster breite="breit" titel="Pinnwand" untertitel={neuBeimOeffnen.size > 0 ? `${neuBeimOeffnen.size} ${neuBeimOeffnen.size === 1 ? 'neuer Zettel' : 'neue Zettel'}` : undefined} onschliessen={schliessen}>
  <div class="pinnwand-uebersicht" data-pinnwand>
    {#each p.gruppen as g, i (g.gruppe)}
      <section class="pinnwand-gruppe" data-pinnwand-gruppe={g.gruppe} aria-labelledby="pinnwand-{g.gruppe}">
        <h3 id="pinnwand-{g.gruppe}"><Piktogramm name={GRUPPE_ZEICHEN[g.gruppe]} /> {g.name}{#if i === 0}<Info von="pinnwand" />{/if}{#if g.gruppe === 'zeitung'}<Info von="dossier" />{/if}</h3>
        <ul class="pinnwand-liste">
          {#each g.eintraege as e (e.schluessel)}
            <li>
              <button
                type="button" class="pinnwand-zeile form-{e.form}" class:ist-neu={istNeu(e)} data-pinnwand-eintrag={e.art} data-neu={istNeu(e) ? '' : undefined}
                onclick={() => oberflaeche.oeffne(pinnwandFenster(e.ziel))}
              >
                <span class="pinnwand-titel">{#if istNeu(e)}<span class="pinnwand-neu">neu</span> {/if}<strong>{e.titel}</strong></span>
                {#each e.zeilen as z, k (k)}<span class="pinnwand-zustand">{z}</span>{/each}
                <span class="unsichtbar"> – {ZIEL_HANDLUNG[e.ziel.art]}</span>
              </button>
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </div>
  {#snippet fuss()}<button class="knopf" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .pinnwand-uebersicht {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
    gap: 0.6rem 1.2rem;
    align-items: start;
  }
  .pinnwand-gruppe h3 {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    margin: 0.1rem 0 0.35rem;
  }
  .pinnwand-liste {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.4rem;
  }
  .pinnwand-zeile {
    display: grid;
    gap: 0.1rem;
    width: 100%;
    padding: 0.4rem 0.6rem;
    border: 0;
    border-left: 3px solid var(--rand);
    background: var(--papier-hell);
    box-shadow: var(--schatten-papier);
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: var(--zeiger-benutzen);
  }
  .pinnwand-zeile:hover,
  .pinnwand-zeile:focus-visible {
    border-left-color: var(--rote-tinte);
  }
  .pinnwand-zeile.form-ausschnitt {
    background: var(--papier-leinen);
    font-family: var(--schrift-titel);
  }
  .pinnwand-zeile.form-brief {
    border-left-color: var(--siegel-rot);
  }
  .pinnwand-zustand {
    font-size: var(--groesse-klein);
    color: var(--tinte-leise);
  }
  .pinnwand-neu {
    display: inline-block;
    padding: 0 0.3rem;
    border-radius: var(--rund-klein);
    background: var(--siegel-rot);
    color: var(--papier-hell);
    font-size: var(--groesse-klein);
    font-weight: 700;
  }
</style>
