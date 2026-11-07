<!--
  Leiste unter der Bühne: Zurück, Schnellnavigation zu den Gebäuden (Tasten 1–6), Statuszeile, Gold, Datum und
  Jahreszeit, Post mit Zahl der ungelesenen Briefe, Tagewerke, „Woche beenden“, Hotspots zeigen (H), Menü.
-->
<script lang="ts">
  import { TAGEWERKE_JE_WOCHE, kalender, verplanteTagewerke } from '@drachen/kern';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { NAVIGATION } from '../raeume/index.ts';
  import type { Szene } from '../raeume/typen.ts';
  import type { RaumId } from '../lib/fenster.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { jahreszeitName } from '../lib/texte.ts';

  interface Props {
    szene: Szene | null;
    /** Raum, zu dem „Zurück“ führt, oder `null` (Übersicht). */
    zurueck: RaumId | null;
  }

  let { szene, zurueck }: Props = $props();

  const s = $derived(spiel.stand);
  const datum = $derived(kalender(s.woche));
  const verplant = $derived(verplanteTagewerke(s));
  const ungelesen = $derived(oberflaeche.ungelesen);
  const status = $derived(oberflaeche.status ?? szene?.gruss ?? '');
  const SYMBOL = { fruehling: '❀', sommer: '☀', herbst: '❦', winter: '❄' } as const;
  const gold = (n: number) => Math.round(n).toLocaleString('de-DE');
  const ZURUECK_NAME: Record<RaumId, string> = {
    hof: 'Übersicht', stall: 'Stall', bruthaus: 'Bruthaus', labor: 'Labor', kontor: 'Kontor', stadt: 'Stadt', box: 'Box',
    haendlerhof: 'Händlerhof',
  };
</script>

<footer class="leiste" aria-label="Leiste">
  <div class="leiste-gruppe">
    <button
      type="button"
      class="leistenknopf leise"
      disabled={zurueck === null}
      title={zurueck ? `Zurück: ${ZURUECK_NAME[zurueck]} (Esc)` : 'Du bist auf der Übersicht'}
      onclick={() => zurueck && oberflaeche.betrete(zurueck)}
    >
      <span aria-hidden="true">◄</span><span class="nav-text">{zurueck ? ZURUECK_NAME[zurueck] : 'Zurück'}</span>
      <span class="unsichtbar">Zurück</span>
    </button>
  </div>

  <nav class="leiste-gruppe" aria-label="Schnellnavigation">
    {#each NAVIGATION as n (n.raum)}
      <button
        type="button"
        class="leistenknopf"
        aria-current={szene?.raum === n.raum || (szene?.raum === 'haendlerhof' && n.raum === 'stadt') ? 'page' : undefined}
        title="{n.name} (Taste {n.taste})"
        onclick={() => oberflaeche.betrete(n.raum)}
      >
        <Piktogramm name={n.symbol} /><span class="nav-text">{n.name}</span><span class="unsichtbar">, Taste {n.taste}</span>
      </button>
    {/each}
  </nav>

  <div class="statuszeile" aria-hidden="true"><span>{status}</span></div>

  <div class="leiste-gruppe">
    <span class="leiste-feld" title="Gold in der Truhe"><span class="muenze" aria-hidden="true"></span><span class="unsichtbar">Gold:</span> {gold(s.gestuet.geld)}</span>
    <span class="leiste-feld zweizeilig" title="Datum und Jahreszeit">
      <span><span aria-hidden="true">{SYMBOL[datum.jahreszeit]}</span> {jahreszeitName(datum.jahreszeit)}</span>
      <small>Woche {datum.wocheImJahr} · Jahr {datum.jahr}</small>
    </span>
    <button
      type="button"
      class="leiste-feld tagewerke-knopf"
      title="Tagewerke: {TAGEWERKE_JE_WOCHE - verplant} von {TAGEWERKE_JE_WOCHE} frei – Wochenprogramm"
      onclick={() => oberflaeche.oeffne({ art: 'wochenprogramm' })}
    >
      <span class="tagewerke" aria-hidden="true">
        {#each Array.from({ length: TAGEWERKE_JE_WOCHE }, (_, i) => i) as i (i)}<i class:verplant={i < verplant}></i>{/each}
      </span>
      <span class="unsichtbar">Tagewerke: {TAGEWERKE_JE_WOCHE - verplant} von {TAGEWERKE_JE_WOCHE} frei</span>
    </button>
    <button type="button" class="leistenknopf" title="Post (Taste P)" onclick={() => oberflaeche.oeffne({ art: 'post' })}>
      <span aria-hidden="true">✉</span><span class="unsichtbar">Post, {ungelesen} ungelesen</span>
      {#if ungelesen > 0}<span class="zahl" aria-hidden="true">{ungelesen}</span>{/if}
    </button>
    <button type="button" class="leistenknopf woche" disabled={oberflaeche.beschaeftigt} onclick={() => oberflaeche.wocheBeenden()}>
      <Piktogramm name="pfeilRechts" /> Woche beenden
    </button>
    <button
      type="button"
      class="leistenknopf leise"
      aria-pressed={oberflaeche.hotspotsZeigen}
      title="Alle Hotspots zeigen (Taste H)"
      onclick={() => (oberflaeche.hotspotsZeigen = !oberflaeche.hotspotsZeigen)}
    >
      <Piktogramm name="auge" /><span class="unsichtbar">Hotspots zeigen</span>
    </button>
    <button type="button" class="leistenknopf leise" title="Menü und Einstellungen (Taste M)" onclick={() => oberflaeche.oeffne({ art: 'menue' })}>
      <Piktogramm name="regler" /><span class="unsichtbar">Menü</span>
    </button>
  </div>
</footer>

<style>
  .tagewerke-knopf {
    border: 0;
    color: inherit;
    font: inherit;
    cursor: var(--zeiger-benutzen);
  }
</style>
