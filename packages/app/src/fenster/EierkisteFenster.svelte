<!-- Eierkiste: ungebrütete Eier – ins Nest legen oder an einen Halter abgeben (nach zwei Wochen geschieht das von selbst). -->
<script lang="ts">
  import { bruteAus, bruthausInfo, eiPreis, gibEiAb, pruefeAusbrueten, pruefeEiAbgabe } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import EiBild from '../lib/komponenten/EiBild.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const info = $derived(bruthausInfo(s));
  const eier = $derived(info.eier.filter((e) => e.zustand === 'gelagert'));
</script>

<Fenster titel="Eierkiste" untertitel="{info.freieNester} von {info.nester} Nestern frei" onschliessen={schliessen}>
  {#if eier.length === 0}
    <p class="leise">Keine ungebrüteten Eier. Neue Eier gibt es über das Paarungsbuch.</p>
  {:else}
    <ul class="liste-schlicht">
      {#each eier as e (e.id)}
        <li class="ei">
          <EiBild ei={e.aussehen} hoehe={70} />
          <span><strong>{e.mutter.name} × {e.vater.name}</strong><br /><span class="klein leise">{e.art} · geht {e.verfaelltWoche !== null && e.verfaelltWoche - s.woche - 1 <= 0 ? 'am Wochenende' : `in ${(e.verfaelltWoche ?? s.woche) - s.woche - 1} Wochen`} an einen Halter</span></span>
          <span class="reihe">
            <Aktionsknopf art="klein" grund={pruefeAusbrueten(s, e.id)} onclick={() => spiel.tue((st) => bruteAus(st, e.id), 'Das Ei liegt jetzt im Nest.')}>Ins Nest</Aktionsknopf>
            <Aktionsknopf art="leise klein" grund={pruefeEiAbgabe(s, e.id)} onclick={() => spiel.tueMit((st) => gibEiAb(st, e.id), (r) => `Das Ei ging an ${r.halter.name} (${formatGold(r.erloes)}).`)}>An einen Halter ({formatGold(eiPreis(s, e.id))})</Aktionsknopf>
            <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'ei', eiId: e.id })}>Ansehen und vergleichen</button>
          </span>
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .ei {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 1rem;
    align-items: center;
  }
</style>
