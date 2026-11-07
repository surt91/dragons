<!--
  Zuwendung (Boxansicht, Ei-Fenster): Tagewerke für diesen Drachen bzw. dieses Ei vergeben. Zeigt die Tätigkeiten mit
  Beschreibung und Hinderungsgrund, die für das Ziel geplanten Tagewerke und den Vorrat der Woche.
-->
<script lang="ts">
  import {
    type Taetigkeit, TAGEWERKE_JE_WOCHE, entferneTagewerk, freieTagewerke, moeglicheTagewerke, planeTagewerk, TAETIGKEITEN,
    wieLetzteWoche,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { kurzname } from '../raeume/hilfen.ts';

  interface Props {
    zielId: string;
    taetigkeit?: Taetigkeit;
    schliessen: () => void;
  }

  let { zielId, taetigkeit, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const d = $derived(s.drachen[zielId]);
  const name = $derived(d ? kurzname(d) : 'das Ei');
  const moeglich = $derived(moeglicheTagewerke(s, zielId).filter((m) => TAETIGKEITEN[m.tagewerk.taetigkeit].verfuegbar || m.tagewerk.taetigkeit === taetigkeit));
  const geplant = $derived(s.tagewerke.geplant.map((t, i) => ({ t, i })).filter(({ t }) => t.ziel === zielId));
  const frei = $derived(freieTagewerke(s));
  const SYMBOL: Partial<Record<Taetigkeit, string>> = { trainieren: 'wind', pflegen: 'stern', spielen: 'herz', brutpflege: 'ei' };
  const zielName = (id: string): string => (s.drachen[id] ? kurzname(s.drachen[id]!) : 'Ei');
</script>

<Fenster titel="Zuwendung für {name}" untertitel="{frei} von {TAGEWERKE_JE_WOCHE} Tagewerken frei" art="holz" onschliessen={schliessen}>
  <p class="klein leise">Tagewerke sind persönliche Zuwendung des Züchters. Die Grundversorgung übernehmen Pläne und Personal; ausgewertet wird am Wochenende.</p>
  <ul class="liste-schlicht taetigkeiten">
    {#each moeglich as m (`${m.tagewerk.taetigkeit}-${m.tagewerk.disziplin ?? ''}`)}
      <li class:hervor={m.tagewerk.taetigkeit === taetigkeit}>
        <span class="symbol"><Piktogramm name={SYMBOL[m.tagewerk.taetigkeit] ?? 'stern'} groesse="1.6rem" /></span>
        <span><strong>{m.name}</strong><br /><span class="klein">{m.beschreibung}</span></span>
        <Aktionsknopf art="klein" grund={m.grund} onclick={() => spiel.tue((st) => planeTagewerk(st, m.tagewerk), `${m.name} für ${name} geplant.`)}>Einplanen</Aktionsknopf>
      </li>
    {/each}
  </ul>

  <h3>Diese Woche für {name}</h3>
  {#if geplant.length === 0}
    <p class="leise">Noch nichts geplant.</p>
  {:else}
    <ul class="liste-schlicht">
      {#each geplant as { t, i } (i)}
        <li class="reihe">
          <span>{TAETIGKEITEN[t.taetigkeit].name}{t.disziplin ? ` (${t.disziplin === 'rennen' ? 'Rennen' : 'Schau'})` : ''}</span>
          <button class="knopf leise klein" type="button" onclick={() => spiel.tue((st) => entferneTagewerk(st, i))}>Streichen</button>
        </li>
      {/each}
    </ul>
  {/if}
  {#if s.tagewerke.geplant.length > geplant.length}
    <p class="klein leise">Außerdem geplant: {s.tagewerke.geplant.filter((t) => t.ziel !== zielId).map((t) => `${TAETIGKEITEN[t.taetigkeit].name} (${zielName(t.ziel)})`).join(', ')}.</p>
  {/if}
  {#snippet fuss()}
    {#if s.tagewerke.vorwoche.length > 0}
      <button class="knopf leise" type="button" onclick={() => spiel.tue((st) => wieLetzteWoche(st), 'Tagewerke wie letzte Woche verteilt.')}>Wie letzte Woche</button>
    {/if}
    <button class="knopf" type="button" onclick={schliessen}>Fertig</button>
  {/snippet}
</Fenster>

<style>
  .taetigkeiten li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.8rem;
    align-items: center;
    padding: 0.5rem 0.6rem;
    border-radius: 8px;
    background: rgb(255 250 238 / 0.4);
  }
  .taetigkeiten li.hervor {
    background: rgb(255 236 180 / 0.85);
    box-shadow: inset 0 0 0 2px var(--gold);
  }
  .symbol {
    color: var(--glut-tief);
  }
</style>
