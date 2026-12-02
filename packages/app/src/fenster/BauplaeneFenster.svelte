<!--
  Baupläne (Bautisch im Kontor): alle Gebäude mit Stufe, Bild der nächsten Stufe,
  Kosten und Nutzen in einem Satz; gebaut wird hier. „Ansehen“ öffnet das Gebäude im Einzelnen (AusbauFenster).
  Zwei Gruppen: die Gebäude des Gestüts und die Anlagen des Trainingsplatzes (ADR 0022, `BAU_GRUPPE`).
-->
<script lang="ts">
  import { GEBAEUDE, type GebaeudeId, baueAus, gebaeudeInfo } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { gibtBild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { formatGold } from '../lib/texte.ts';
  import Info from '../lib/komponenten/Info.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { BAU_GRUPPE, type BauGruppe, gebaeudeBild } from '../lib/trainingsplatz.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const gebaeude = $derived((Object.keys(GEBAEUDE) as GebaeudeId[]).map((g) => gebaeudeInfo(spiel.stand, g)));
  const bereit = $derived(gebaeude.filter((g) => g.ausbauGrund === null).length);

  /** Überschrift und Erklärung je Gruppe am Bautisch. */
  const GRUPPEN = {
    gestuet: { titel: 'Gestüt', info: 'ausbau' },
    labor: { titel: 'Im Labor', info: 'werkbank' },
    trainingsplatz: { titel: 'Trainingsplatz', info: 'anlage' },
  } as const satisfies Readonly<Record<BauGruppe, { titel: string; info: InfoSchluessel }>>;
  const gruppen = $derived((Object.keys(GRUPPEN) as BauGruppe[]).map((id) => ({ id, ...GRUPPEN[id], gebaeude: gebaeude.filter((g) => BAU_GRUPPE[g.id] === id) })));

  /** Bild der nächsten Stufe, sonst das der jetzigen (die Sonnenwiese zeigt ab Stufe 2 ihren Unterstand). */
  function bild(g: (typeof gebaeude)[number]): string | null {
    const kandidaten = [gebaeudeBild(g.id, g.stufe + 1), gebaeudeBild(g.id, g.stufe)];
    return (g.naechsteStufe ? kandidaten : kandidaten.slice(1)).find((b) => gibtBild(b)) ?? null;
  }

  function bauen(g: GebaeudeId): void {
    const info = gebaeudeInfo(spiel.stand, g);
    spiel.tue((s) => baueAus(s, g), `Fertig: ${info.naechsteStufe?.name}.`);
  }
</script>

<Fenster titel="Baupläne" untertitel={bereit > 0 ? `${bereit} bezahlbar` : 'Nichts bezahlbar'} breite="breit" onschliessen={schliessen}>
  {#each gruppen as gruppe (gruppe.id)}
  <h3 class="bau-gruppe">{gruppe.titel}<Info von={gruppe.info} /></h3>
  <div class="plaene" data-bau-gruppe={gruppe.id}>
    {#each gruppe.gebaeude as g (g.id)}
      {@const b = bild(g)}
      <section class="plan" class:bereit={g.ausbauGrund === null} data-bauplan={g.id}>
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
            <span data-ausbauen><Aktionsknopf grund={g.ausbauGrund} onclick={() => bauen(g.id)}><Piktogramm name="plus" /> Ausbauen</Aktionsknopf></span>
          {/if}
        </div>
      </section>
    {/each}
  </div>
  {/each}
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .bau-gruppe {
    margin: var(--a2) 0 var(--a1);
  }
  .bau-gruppe:first-child {
    margin-top: 0;
  }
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
    border-radius: 2px;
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
</style>
