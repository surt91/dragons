<!--
  Persönliche Vorstellungs-Szene beim ersten Treffen mit einem Rivalen (Zweikampf, gemeinsames Podest oder Deckdienst):
  zeigt Porträt und Siegel des Züchters, Anlass und Zeitpunkt, eine kurze Szene im Ton des Charakters und das
  aktuelle Aushängeschild für den neuen Aktenschrank-Eintrag. Haken: `data-rivalenvorstellung`, `data-begegnung-anlass`.
-->
<script lang="ts">
  import {
    ARTEN, DISZIPLIN_NAMEN, JAHRESZEIT_NAMEN, LIGEN, type RivaleId, kalender, rivalenVorstellung,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Siegel from '../lib/komponenten/Siegel.svelte';
  import { rivalenSiegel } from '../lib/komponenten/siegel.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { zuechterBild } from './hilfen.ts';

  interface Props {
    rivaleId: RivaleId;
    schliessen: () => void;
  }

  let { rivaleId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const v = $derived(rivalenVorstellung(s, rivaleId));
  const siegel = $derived(rivalenSiegel(rivaleId));
  const wann = $derived.by(() => {
    if (!v) return '';
    const d = kalender(v.begegnung.woche);
    return `${JAHRESZEIT_NAMEN[d.jahreszeit]}, Jahr ${d.jahr}`;
  });
</script>

{#if v}
  {@const a = v.aktuell}
  <Fenster art="pergament" breite="mittel" titel={v.zuechterName} untertitel="{v.gestuet} · {v.zuechter.rolle}" aufnahmen={v.aufnahmen} onschliessen={schliessen}>
    {#snippet portraet()}
      <Portraet name={v.zuechterName} rolle={v.gestuet} bild={zuechterBild(v.rivale)}>
        {#snippet marke()}{#if siegel}<span class="vorstellung-siegel" data-kartensiegel={v.rivale}><Siegel {siegel} groesse="2.4rem" /></span>{/if}{/snippet}
      </Portraet>
    {/snippet}
    <div class="vorstellung" data-rivalenvorstellung={v.rivale} data-begegnung-anlass={v.begegnung.anlass}>
      <p class="anlass klein"><Piktogramm name="person" /> {v.anlassLabel} · {wann}</p>
      <h3 class="szene-titel">{v.titel}</h3>
      {#each v.absaetze as absatz, i (i)}
        <p class="szene-text">{absatz}</p>
      {/each}
      <div class="akte-hinweis">
        <DrachenKopf aussehen={a.aussehen} groesse={48} />
        <div>
          <strong>Neue Akte im Aktenschrank</strong>
          <span class="klein leise">Aushängeschild: {a.schild.name} ({ARTEN[a.schild.art].name} · {LIGEN[a.liga].bezeichnung}, {DISZIPLIN_NAMEN[a.schild.disziplin]})</span>
        </div>
      </div>
    </div>
    {#snippet fuss()}
      <button class="knopf leise" type="button" onclick={() => oberflaeche.ersetze({ art: 'rivale', rivaleId: v.rivale })}><Piktogramm name="buch" /> Dossier ansehen</button>
      <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Begegnung" breite="schmal" onschliessen={schliessen}><p>Über dieses Gestüt gibt es noch keine Begegnung.</p></Fenster>
{/if}

<style>
  .vorstellung-siegel {
    display: inline-block;
    vertical-align: middle;
    margin-left: 0.3rem;
  }
  .vorstellung {
    display: grid;
    gap: 0.55rem;
  }
  .anlass {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    color: var(--tinte-leise);
    font-style: italic;
  }
  .szene-titel {
    margin: 0;
    font-family: var(--schrift-titel);
    font-size: 1.15rem;
  }
  .szene-text {
    margin: 0;
    max-width: 55ch;
  }
  .akte-hinweis {
    margin-top: 0.3rem;
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.7rem;
    align-items: center;
    padding: 0.5rem 0.7rem;
    border-radius: 2px;
    background: rgb(248 232 190 / 0.7);
    border: 1px solid var(--rand-rot);
  }
  .akte-hinweis > div {
    display: grid;
    gap: 0.1rem;
  }
</style>
