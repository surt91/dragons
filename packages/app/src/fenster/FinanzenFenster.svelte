<!-- Finanzen (Truhe im Kontor): Kasse, Ruf, laufende Kosten je Woche und die Abrechnung des letzten Zeitraums („Weiter“). -->
<script lang="ts">
  import { KOSTEN, eigeneDrachen, ruhestaendler, unterbringung } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const b = $derived(spiel.bericht);
  const zeitraum = $derived(b ? (b.wochen <= 1 ? 'Letzte Woche' : `Die letzten ${b.wochen} Wochen`) : 'Letzte Woche');
  const gehalt = $derived(s.personal.reduce((x, p) => x + p.gehalt, 0));
  const unterhalt = $derived((eigeneDrachen(s).length - ruhestaendler(s).length) * KOSTEN.unterhaltJeDrache + ruhestaendler(s).length * KOSTEN.unterhaltRuhestand);
  const not = $derived(unterbringung(s).notunterbringung.length * KOSTEN.notunterbringung);
</script>

<Fenster breite="schmal" titel="Finanzen" onschliessen={schliessen}>
  <dl class="steckbrief">
    <dt>Gold<Info von="gold" /></dt><dd>{formatGold(s.gestuet.geld)}</dd>
    <dt>Ruf<Info von="ruf" /></dt><dd>{s.gestuet.ruf} von 100</dd>
  </dl>
  <h3>Fixkosten je Woche</h3>
  <dl class="steckbrief">
    <dt>Personal</dt><dd>{formatGold(gehalt)}</dd>
    <dt>Unterhalt</dt><dd>{formatGold(unterhalt)}</dd>
    {#if not > 0}<dt>Notunterbringung</dt><dd>{formatGold(not)}</dd>{/if}
  </dl>
  <h3>{zeitraum}</h3>
  {#if b}
    <dl class="steckbrief">
      <dt>Futter</dt><dd>− {formatGold(b.finanzen.futter)}</dd>
      <dt>Unterhalt</dt><dd>− {formatGold(b.finanzen.unterhalt)}</dd>
      <dt>Personal</dt><dd>− {formatGold(b.finanzen.personal)}</dd>
      {#if b.finanzen.notunterbringung}<dt>Notunterbringung</dt><dd>− {formatGold(b.finanzen.notunterbringung)}</dd>{/if}
      {#if b.finanzen.verbandsgebuehr}<dt>Verbandsgebühr</dt><dd>− {formatGold(b.finanzen.verbandsgebuehr)}</dd>{/if}
      <dt><strong>Ausgaben</strong></dt><dd>− {formatGold(b.finanzen.ausgaben)}</dd>
    </dl>
  {:else}
    <p class="leise klein">Noch keine Abrechnung.</p>
  {/if}
  {#snippet fuss()}<button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>
