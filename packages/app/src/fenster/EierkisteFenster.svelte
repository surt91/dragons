<!-- Eierkiste: ungebrütete Eier – ins Nest legen oder an einen Halter abgeben (nach zwei Wochen geschieht das von selbst). -->
<script lang="ts">
  import { bruteAus, bruthausInfo, eiPreis, gibEiAb, halterFuerEi, pruefeAusbrueten, pruefeEiAbgabe } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import EiBild from '../lib/komponenten/EiBild.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { anzahl, formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const info = $derived(bruthausInfo(s));
  const eier = $derived(info.eier.filter((e) => e.zustand === 'gelagert'));
  function wann(verfaellt: number | null): string {
    const n = (verfaellt ?? s.woche) - s.woche - 1;
    return n <= 0 ? 'am Wochenende' : `in ${anzahl(n, 'Woche', 'Wochen')}`;
  }
</script>

<Fenster titel="Eierkiste" untertitel="{info.freieNester} von {info.nester} Nestern frei" onschliessen={schliessen}>
  {#if eier.length === 0}
    <p class="leise">Keine ungebrüteten Eier.<Info von="eierkiste" /></p>
  {:else}
    <div class="liste-schlicht" role="list">
      {#each eier as e, i (e.id)}
        <div class="ei" role="listitem">
          <EiBild ei={e.aussehen} hoehe={70} />
          <span><strong>{e.mutter.rufname} × {e.vater.rufname}</strong><br /><span class="klein leise">{e.art}{e.mischung ? `, ${e.mischung}` : ''} · geht {wann(e.verfaelltWoche)} an {halterFuerEi(s, e.id).name} in {halterFuerEi(s, e.id).ort}{#if i === 0}<Info von="eierkiste" />{/if}</span></span>
          <span class="reihe aktionen">
            <Aktionsknopf art="leise klein" grund={pruefeAusbrueten(s, e.id)} onclick={() => spiel.tue((st) => bruteAus(st, e.id), 'Das Ei liegt jetzt im Nest.')}>Ins Nest</Aktionsknopf>
            <Aktionsknopf art="leise klein" grund={pruefeEiAbgabe(s, e.id)} onclick={() => spiel.tueMit((st) => gibEiAb(st, e.id), (r) => `Das Ei ging an ${r.halter.name}, Erlös ${formatGold(r.erloes)}.`)}>An einen Halter</Aktionsknopf>
            <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'ei', eiId: e.id })}>Vergleichen</button>
            <span class="klein leise">Erlös {formatGold(eiPreis(s, e.id))}</span>
          </span>
        </div>
      {/each}
    </div>
  {/if}
  {#snippet fuss()}<button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .ei {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.3rem 1rem;
    align-items: center;
  }
  .aktionen {
    grid-column: 2;
    align-items: baseline;
  }
</style>
