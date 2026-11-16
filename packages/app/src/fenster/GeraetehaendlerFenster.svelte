<!--
  Feinmechaniker (Stadt): Geräte im Schaufenster kaufen; sie werden im Labor bzw. Bruthaus aufgestellt. Geräte, die
  Gene oder Anlagen lesen, zeigen mit der Schierlampe ihren Bereich schon im Ei.
-->
<script lang="ts">
  import { GERAETE, belegteStellplaetze, gebaeudeStufe, geraetPreis, kapazitaet, kaufeGeraet, pruefeGeraetekauf } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  /** Geräte, die erst seit dem Block Zucht im Angebot sind (Platzhalterbild im Labor). */
  const neu = new Set(['knochenleuchte', 'musterlinse', 'skelettspiegel']);
  const laborText = $derived(gebaeudeStufe(s, 'labor') > 0 ? `Labor: ${belegteStellplaetze(s)} von ${kapazitaet(s, 'labor')} Stellplätzen belegt` : 'Noch kein Labor gebaut');
</script>

<Fenster breite="breit" titel="Feinmechaniker Zahnrad & Sohn" untertitel={laborText} onschliessen={schliessen}>
  {#snippet portraet()}<Portraet bild="portraets/feinmechaniker" name="Meister Zahnrad" rolle="Feinmechaniker" farbe="#3a4e6e" />{/snippet}
  <p class="rede">„Jedes Gerät zeigt Euch, was in Euren Drachen steckt.“</p>
  <ul class="liste-schlicht">
    {#each Object.values(GERAETE) as g (g.id)}
      {@const da = s.geraete.includes(g.id)}
      <li class="zeile">
        <span><strong>{g.name}</strong><Info von={g.id} /><br /><span class="klein leise">{g.ort === 'labor' ? `${g.stellplaetze} ${g.stellplaetze === 1 ? 'Stellplatz' : 'Stellplätze'} im Labor` : 'steht im Bruthaus'}{g.amEi && g.id !== 'schierlampe' ? ' · auch am Ei' : ''}{neu.has(g.id) ? ' · neu' : ''}</span></span>
        {#if da}
          <span class="abzeichen moos"><Piktogramm name="haken" /> vorhanden</span>
        {:else}
          <Aktionsknopf art="klein" grund={pruefeGeraetekauf(s, g.id)} onclick={() => spiel.tue((st) => kaufeGeraet(st, g.id), `${g.name} ist geliefert und aufgestellt.`)}>Kaufen · {formatGold(geraetPreis(s, g.id))}</Aktionsknopf>
        {/if}
      </li>
    {/each}
  </ul>
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Auf Wiedersehen</button>{/snippet}
</Fenster>

<style>
  .rede {
    font-family: var(--schrift-titel);
    font-style: italic;
  }
  .zeile {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.8rem;
    align-items: center;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid rgb(110 80 40 / 0.2);
  }
</style>
