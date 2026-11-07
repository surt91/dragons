<!--
  Statusleiste unter dem Kopf: Datum, Kasse, Ruf, Stall, Eier – und „Woche beenden“.
-->
<script lang="ts">
  import { belegteBoxen, kapazitaet } from '@drachen/kern';
  import Piktogramm from './Piktogramm.svelte';
  import { spiel } from '../spiel.svelte.ts';
  import { datumText, formatGold } from '../texte.ts';

  const s = $derived(spiel.stand);
  const belegt = $derived(belegteBoxen(s));
  const boxen = $derived(kapazitaet(s, 'stall'));
  const eier = $derived(Object.keys(s.eier).length);
  const offen = $derived(s.wettbewerb.offeneStarts.length);
</script>

<div class="status" aria-label="Gestüt auf einen Blick" role="region">
  <ul class="werte">
    <li><Piktogramm name="kalender" /> <span>{datumText(s.woche)}</span></li>
    <li><Piktogramm name="muenze" /> <span class="ziffern"><span class="unsichtbar">Kasse: </span>{formatGold(s.gestuet.geld)}</span></li>
    <li><Piktogramm name="stern" /> <span class="ziffern">Ruf {s.gestuet.ruf}</span></li>
    <li class:voll={belegt >= boxen}>
      <Piktogramm name="stall" />
      <span class="ziffern">Stall {belegt}/{boxen}{belegt > boxen ? ' (überbelegt)' : ''}</span>
    </li>
    {#if eier > 0}<li><Piktogramm name="ei" /> <span class="ziffern">{eier} {eier === 1 ? 'Ei' : 'Eier'} im Bruthaus</span></li>{/if}
  </ul>
  <div class="woche">
    {#if offen > 0}<span class="klein leise">{offen} offene{offen === 1 ? 'r' : ''} Start{offen === 1 ? '' : 's'} – sonst übernimmt der Coach</span>{/if}
    <button class="knopf moos klein" type="button" onclick={() => spiel.wocheBeenden()}>
      <Piktogramm name="pfeilRechts" /> Woche beenden
    </button>
  </div>
</div>

<style>
  .status {
    max-width: 78rem;
    margin: 0 auto;
    padding: var(--a2) var(--a5) var(--a3);
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3) var(--a5);
    align-items: center;
    justify-content: space-between;
  }
  .werte {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2) var(--a5);
    list-style: none;
    margin: 0;
    padding: 0;
    font-weight: 600;
  }
  .werte li {
    display: inline-flex;
    gap: 0.4em;
    align-items: center;
  }
  .werte li.voll {
    color: var(--glut-tief);
  }
  .woche {
    display: flex;
    gap: var(--a3);
    align-items: center;
    flex-wrap: wrap;
  }
</style>
