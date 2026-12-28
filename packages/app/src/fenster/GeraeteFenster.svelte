<!-- Labortafel: alle Geräte mit Stellplätzen, Kauf und Ausbau des Labors. -->
<script lang="ts">
  import { GERAETE, belegteStellplaetze, gebaeudeInfo, geraetPreis, pruefeGeraetekauf } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const labor = $derived(gebaeudeInfo(s, 'labor'));
</script>

<Fenster titel="Labortafel" untertitel={labor.stufenName} onschliessen={schliessen}>
  <p class="klein">Geräte<Info von="labor" />: {belegteStellplaetze(s)} von {labor.kapazitaet} Stellplätzen<Info von="stellplatz" /> belegt</p>
  <ul class="liste-schlicht">
    {#each Object.values(GERAETE) as g (g.id)}
      {@const da = s.geraete.includes(g.id)}
      <li class="zeile">
        <span><strong>{g.name}</strong><Info von={g.id} />{#if da} <span class="abzeichen moos"><Piktogramm name="haken" /> vorhanden</span>{/if}<br />
          <span class="klein leise">{g.ort === 'labor' ? `${g.stellplaetze} Stellplätze` : 'steht im Bruthaus'} · {formatGold(geraetPreis(s, g.id))}{!da && pruefeGeraetekauf(s, g.id) ? ` · ${pruefeGeraetekauf(s, g.id)}` : ''}</span></span>
        <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'geraet', geraet: g.id })}>{da ? 'Ansehen' : 'Kaufen …'}</button>
      </li>
    {/each}
  </ul>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'codex' })}>Codex …</button>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'ausbau', gebaeude: 'labor' })}>Labor ausbauen …</button>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'gesinde' })}>Personal suchen …</button>
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .zeile {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.8rem;
    align-items: center;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid rgb(110 80 40 / 0.2);
  }
</style>
