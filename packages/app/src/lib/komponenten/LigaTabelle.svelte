<!--
  Tabelle der Kampfliga (ADR 0033) als Kontobuch: Platz, Gestüt, Kämpfe, Siege, Unentschieden, Niederlagen, Bänder
  (abgerissen : verloren) und Punkte. Das eigene Gestüt ist hervorgehoben, der Erste trägt den Ligapokal im Blick. Gestüte
  der Rivalen mit Züchter öffnen ihr Dossier, sobald das Gestüt ihnen begegnet ist. Die Zahlen rechnet der Kern
  (`ligatabelle`); hier wird nur gesetzt.
-->
<script lang="ts">
  import EigenMarke from './EigenMarke.svelte';
  import { type Ligatabelle, rivaleBegegnet, zuechter } from '@drachen/kern';
  import { oberflaeche } from '../oberflaeche.svelte.ts';
  import { spiel } from '../spiel.svelte.ts';

  let { tabelle, titel }: { tabelle: Ligatabelle; titel: string } = $props();
</script>

<table class="liga-tabelle" data-ligatabelle={tabelle.liga}>
  <caption class="unsichtbar">{titel}</caption>
  <thead>
    <tr>
      <th scope="col" class="liga-rang">Platz</th>
      <th scope="col">Gestüt</th>
      <th scope="col" class="liga-zahl"><abbr title="Kämpfe">K</abbr></th>
      <th scope="col" class="liga-zahl"><abbr title="Siege">S</abbr></th>
      <th scope="col" class="liga-zahl"><abbr title="Unentschieden">U</abbr></th>
      <th scope="col" class="liga-zahl"><abbr title="Niederlagen">N</abbr></th>
      <th scope="col" class="liga-zahl liga-linie">Bänder</th>
      <th scope="col" class="liga-zahl liga-linie">Punkte</th>
    </tr>
  </thead>
  <tbody>
    {#each tabelle.zeilen as z (z.team)}
      {@const mitGesicht = z.team !== 'eigen' && zuechter(z.team) ? z.team : null}
      {@const rivale = mitGesicht && rivaleBegegnet(spiel.stand, mitGesicht) ? mitGesicht : null}
      <tr class:liga-eigen={z.eigen} data-ligazeile={z.team}>
        <td class="liga-rang ziffern">{z.kaempfe > 0 ? `${z.rang}.` : '–'}</td>
        <th scope="row">{#if z.eigen}<EigenMarke text="dein Gestüt" />{/if}{#if rivale}<button type="button" class="liga-gestuet tippzeile" data-rivale-link={rivale} onclick={() => oberflaeche.oeffne({ art: 'rivale', rivaleId: rivale })}>{z.gestuet}</button>{:else}{z.gestuet}{/if}</th>
        <td class="liga-zahl ziffern">{z.kaempfe}</td>
        <td class="liga-zahl ziffern">{z.siege}</td>
        <td class="liga-zahl ziffern">{z.unentschieden}</td>
        <td class="liga-zahl ziffern">{z.niederlagen}</td>
        <td class="liga-zahl ziffern liga-linie">{z.baenderGewonnen} : {z.baenderVerloren}</td>
        <td class="liga-zahl ziffern liga-linie"><strong>{z.punkte}</strong></td>
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .liga-tabelle {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.92em;
  }
  .liga-tabelle th,
  .liga-tabelle td {
    padding: 0.12rem 0.35rem;
    border-bottom: 1px solid rgb(60 90 150 / 0.28);
    text-align: left;
    font-weight: 400;
  }
  .liga-tabelle thead th {
    font-family: var(--schrift-titel);
    color: var(--tinte-leise);
    border-bottom-color: rgb(60 90 150 / 0.55);
  }
  .liga-tabelle abbr {
    text-decoration: none;
  }
  .liga-zahl {
    text-align: right !important;
    white-space: nowrap;
  }
  .liga-rang {
    width: 2.6em;
  }
  /* rote Spaltenlinie vor Bändern und Punkten wie im Kontobuch der Jahreswertung */
  .liga-linie {
    border-left: 1px solid rgb(160 40 30 / 0.45);
  }
  .liga-eigen {
    background: rgb(232 200 120 / 0.35);
  }
  .liga-eigen th {
    font-weight: 700;
  }
  .liga-gestuet {
    border: 0;
    padding: 0;
    background: none;
    font: inherit;
    color: var(--glut-tief);
    text-decoration: underline;
    cursor: var(--zeiger-benutzen);
  }
</style>
