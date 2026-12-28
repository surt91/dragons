<!--
  Verbandshaus (Stadt): Gespräch mit der Schreiberin des Züchterverbands – von hier aus Deckkatalog, Standardtafel,
  Farbschläge (Anmeldung) und das Register des Zuchtbuchs. Gemaltes Porträt der Schreiberin (`portraets/verband`).
-->
<script lang="ts">
  import {
    JAHRESZEIT_NAMEN, ZUCHTBUCH, deckkatalog, farbschlagFortschritt, freieZuchtbuchPlaetze, kalender, rueckdeckungenImJahr, RUECKDECKUNG,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { stadtspruch } from '../lib/spruchwahl.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import type { FensterAuftrag } from '../lib/fenster.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const spruch = stadtspruch('siegelmann');
  const s = $derived(spiel.stand);
  const katalog = $derived(deckkatalog(s));
  const frei = $derived(katalog.filter((d) => !d.genutzt).length);
  const fortschritt = $derived(farbschlagFortschritt(s));
  const anmeldbar = $derived(fortschritt.filter((f) => f.bereit && !f.anerkannt).length);
  const anerkannt = $derived(s.zucht.farbschlaege.length);
  const eingetragen = $derived(ZUCHTBUCH.plaetze - freieZuchtbuchPlaetze(s));
  const k = $derived(kalender(s.woche));

  const WEGE = $derived<{ titel: string; text: string; zeichen: string; fenster: FensterAuftrag }[]>([
    { titel: 'Deckkatalog', zeichen: 'herz', fenster: { art: 'deckkatalog' }, text: `${JAHRESZEIT_NAMEN[k.jahreszeit]}: ${frei} von ${katalog.length} Deckrüden frei · ${Math.max(0, RUECKDECKUNG.jeJahr - rueckdeckungenImJahr(s))} Rückdeckungen übrig` },
    { titel: 'Farbschläge', zeichen: 'farbe', fenster: { art: 'farbschlag' }, text: anmeldbar > 0 ? `${anmeldbar} anmeldbar` : anerkannt > 0 ? `${anerkannt} anerkannt` : 'noch keiner anmeldbar' },
    { titel: 'Standardtafel', zeichen: 'stern', fenster: { art: 'standardtafel' }, text: 'Idealdrache jeder Art' },
    { titel: 'Zuchtbuch', zeichen: 'buch', fenster: { art: 'zuchtbuch', reiter: 'eingetragen' }, text: `${eingetragen} von ${ZUCHTBUCH.plaetze} Plätzen eingetragen` },
  ]);
</script>

<Fenster breite="breit" titel="Verbandshaus" aufnahmen={spruch.aufnahmen} onschliessen={schliessen}>
  {#snippet portraet()}<Portraet bild="portraets/verband" name="Frau Siegelmann" rolle="Schreiberin des Verbands" farbe="#3a5a3a" />{/snippet}
  <p class="rede">„{spruch.text}“<Info von="verbandshaus" /></p>
  <ul class="liste-schlicht wege">
    {#each WEGE as w (w.titel)}
      <li>
        <button class="weg" type="button" onclick={() => oberflaeche.oeffne(w.fenster)}>
          <Piktogramm name={w.zeichen} groesse="1.6em" />
          <span><strong>{w.titel}</strong><br /><span class="klein">{w.text}</span></span>
        </button>
      </li>
    {/each}
  </ul>
  {#snippet fuss()}<button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Auf Wiedersehen</button>{/snippet}
</Fenster>

<style>
  .rede {
    font-family: var(--schrift-titel);
    font-style: italic;
  }
  .wege {
    gap: 0.45rem;
  }
  .weg {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.8rem;
    align-items: center;
    width: 100%;
    padding: 0.6rem 0.8rem;
    text-align: left;
    border: 1px solid rgb(110 80 40 / 0.35);
    border-radius: 2px;
    background: rgb(255 250 238 / 0.65);
    font: inherit;
    color: var(--tinte);
    cursor: var(--zeiger-benutzen);
  }
  .weg:hover,
  .weg:focus-visible {
    background: var(--papier-hell);
    border-color: var(--glut);
  }
</style>
