<!--
  Baupläne (Bautisch im Kontor, freie Bauplätze auf der Übersicht): alle Gebäude mit Stufe, Bild der nächsten Stufe,
  Kosten und Nutzen in einem Satz; gebaut wird hier. „Ansehen“ öffnet das Gebäude im Einzelnen (AusbauFenster).
-->
<script lang="ts">
  import { GEBAEUDE, type GebaeudeId, baueAus, gebaeudeInfo } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { gibtBild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { BAUPLAETZE } from '../raeume/hof.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const gebaeude = $derived((Object.keys(GEBAEUDE) as GebaeudeId[]).map((g) => gebaeudeInfo(spiel.stand, g)));
  const bereit = $derived(gebaeude.filter((g) => g.ausbauGrund === null).length);

  /** Bild der nächsten Stufe, sonst das der jetzigen (die Sonnenwiese hat kein eigenes Bild). */
  function bild(g: (typeof gebaeude)[number]): string | null {
    const kandidaten = [`hof/${g.id}-${g.stufe + 1}`, `hof/${g.id}-${g.stufe}`];
    return (g.naechsteStufe ? kandidaten : kandidaten.slice(1)).find((b) => gibtBild(b)) ?? null;
  }

  function bauen(g: GebaeudeId): void {
    const info = gebaeudeInfo(spiel.stand, g);
    spiel.tue((s) => baueAus(s, g), `Fertig: ${info.naechsteStufe?.name}.`);
  }
</script>

<Fenster titel="Baupläne" untertitel={bereit > 0 ? `${bereit} bezahlbar` : 'Nichts bezahlbar'} breite="breit" onschliessen={schliessen}>
  <div class="plaene">
    {#each gebaeude as g (g.id)}
      {@const b = bild(g)}
      <section class="plan" class:bereit={g.ausbauGrund === null}>
        <div class="bild">{#if b}<img src={bildUrl(b)} alt="" />{/if}</div>
        <div class="text">
          <h3>{g.name} <span class="klein leise">Stufe {g.stufe} von {g.hoechsteStufe}</span></h3>
          {#if g.naechsteStufe}
            <p>{g.stufenName} <Piktogramm name="pfeilRechts" /> <strong>{g.naechsteStufe.name}</strong></p>
            <p class="klein">{g.naechsteStufe.beschreibung}</p>
          {:else}
            <p>{g.stufenName}: voll ausgebaut.</p>
          {/if}
        </div>
        <div class="handlung">
          {#if g.naechsteStufe}<span class="preis">{formatGold(g.naechsteStufe.preis)}</span>{/if}
          <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'ausbau', gebaeude: g.id })}>Ansehen</button>
          {#if g.naechsteStufe}
            <Aktionsknopf grund={g.ausbauGrund} onclick={() => bauen(g.id)}><Piktogramm name="plus" /> Ausbauen</Aktionsknopf>
          {/if}
        </div>
      </section>
    {/each}
  </div>
  <h3 class="frei">Freie Bauplätze<Info von="ausbau" /></h3>
  <p class="klein leise">{BAUPLAETZE.map((p) => p.name).join(' und ')}: kommen später.</p>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .plaene {
    display: grid;
    gap: 0.45rem;
  }
  .plan {
    display: grid;
    grid-template-columns: 5.5rem 1fr auto;
    gap: 0.8rem;
    align-items: center;
    padding: 0.35rem 0.6rem;
    border-radius: 8px;
    border: 1px solid rgb(110 80 40 / 0.25);
    background: rgb(255 250 238 / 0.35);
  }
  .plan.bereit {
    border-color: rgb(140 90 20 / 0.6);
    background: rgb(255 244 210 / 0.6);
  }
  .bild {
    display: grid;
    place-items: center;
    height: 3.9rem;
  }
  .bild img {
    height: 3.6rem;
    width: auto;
    max-width: 100%;
    object-fit: contain;
    filter: drop-shadow(2px 3px 3px rgb(60 30 0 / 0.35));
  }
  h3 {
    margin: 0 0 0.15rem;
  }
  h3 .klein {
    font-weight: normal;
    margin-left: 0.4rem;
  }
  p {
    margin: 0.1rem 0;
  }
  .handlung {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.6rem;
  }
  .handlung :global(.grund) {
    max-width: 12rem;
  }
  .preis {
    font-weight: 700;
  }
  .frei {
    margin: 0.8rem 0 0.1rem;
  }
</style>
