<!--
  Wandkalender (Kontor): Datum, Termine der nächsten Wochen, Stand der Woche (Tagewerke, offene Starts, Eier, die
  verderben) und „Woche beenden“ – dieselbe Funktion wie in der Leiste.
-->
<script lang="ts">
  import { BRUT, LIGEN, TAGEWERKE_JE_WOCHE, freieTagewerke, kalender, kalenderVorschau } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText, formatGold, jahreszeitName } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const datum = $derived(kalender(s.woche));
  const termine = $derived(kalenderVorschau(s, 10));
  const frei = $derived(freieTagewerke(s));
  const offen = $derived(s.wettbewerb.offeneStarts.length);
  const verderben = $derived(Object.values(s.eier).filter((e) => e.zustand === 'gelagert' && e.gelegt + BRUT.lagerWochen - s.woche <= 1).length);
</script>

<Fenster titel="Wandkalender" untertitel="{jahreszeitName(datum.jahreszeit)}, Woche {datum.wocheImJahr}, Jahr {datum.jahr}" onschliessen={schliessen}>
  <h3>Diese Woche</h3>
  <ul class="liste-schlicht">
    <li class="reihe"><Piktogramm name="herz" /> {frei} von {TAGEWERKE_JE_WOCHE} Tagewerken frei{frei > 0 ? ' – sie verfallen nicht, aber bleiben ungenutzt' : ''}.</li>
    {#if offen > 0}<li class="reihe"><Piktogramm name="pokal" /> {offen} offene{offen === 1 ? 'r' : ''} Start{offen === 1 ? '' : 's'} – sonst übernimmt der Coach.</li>{/if}
    {#if verderben > 0}<li class="reihe"><Piktogramm name="warnung" /> {verderben} ungebrütete{verderben === 1 ? 's Ei verdirbt' : ' Eier verderben'} am Wochenende.</li>{/if}
  </ul>
  <h3>Termine</h3>
  <ul class="liste-schlicht">
    {#each termine as v (v.id)}
      <li><strong>{v.woche === s.woche ? 'Diese Woche' : `In ${v.woche - s.woche} Wo.`}</strong> ({datumText(v.woche).split(' · ')[0]}): {v.name} <span class="klein leise">· {LIGEN[v.liga].name}-Liga · Gebühr {formatGold(v.startgebuehr)}</span></li>
    {:else}<li class="leise">Keine Termine in den nächsten Wochen.</li>{/each}
  </ul>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'wochenprogramm' })}>Wochenprogramm</button>
    <button class="knopf moos" type="button" disabled={oberflaeche.beschaeftigt} onclick={() => oberflaeche.wocheBeenden()}><Piktogramm name="pfeilRechts" /> Woche beenden</button>
  {/snippet}
</Fenster>
