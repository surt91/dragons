<!--
  Leiste unter der Bühne: Zurück, Schnellnavigation zu den Gebäuden (Tasten 1–6), Statuszeile, Halt-Hinweis (offene
  Entscheidungen des letzten Halts), Gold, Datum und Jahreszeit, besondere Tage der Jahreszeit (Plan der Jahreszeit),
  Post mit Zahl der ungelesenen Briefe, „Weiter“ (bis zum nächsten Halt) und „Nur eine Woche“, Hotspots zeigen (H), Menü.
  Geht „Weiter“ gerade nicht, sagt die Statuszeile warum; ein Klick führt dann zum Grund (dem laufenden Ausflug).
-->
<script lang="ts">
  import { besondereTage, kalender } from '@drachen/kern';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { NAVIGATION } from '../raeume/index.ts';
  import type { Szene } from '../raeume/typen.ts';
  import type { RaumId } from '../lib/fenster.ts';
  import { haltKurz, offeneHalte } from '../lib/halte.ts';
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
  const tage = $derived(besondereTage(s));
  const offen = $derived(offeneHalte(s));
  const ungelesen = $derived(oberflaeche.ungelesen);
  const weiterGrund = $derived(oberflaeche.weiterGrund);
  const status = $derived(oberflaeche.status ?? (weiterGrund ? `„Weiter“ geht gerade nicht: ${weiterGrund}` : szene?.gruss ?? ''));
  const SYMBOL = { fruehling: '❀', sommer: '☀', herbst: '❦', winter: '❄' } as const;
  const gold = (n: number) => Math.round(n).toLocaleString('de-DE');
  const tageText = $derived(`Besondere Tage: noch ${tage.uebrig}, bis Woche ${kalender(tage.letzteWoche).wocheImJahr}`);
  const rauten = $derived(Array.from({ length: tage.gesamt }, (_, i) => i));
  const haltText = $derived(offen.length ? `Noch offen: ${offen.map((h) => haltKurz(s, h)).join(', ')}` : '');
  const ZURUECK_NAME: Record<RaumId, string> = {
    hof: 'Übersicht', stall: 'Stall', bruthaus: 'Bruthaus', labor: 'Labor', kontor: 'Kontor', stadt: 'Stadt', box: 'Box',
    haendlerhof: 'Händlerhof',
  };
  const zeige = (text: string) => () => (oberflaeche.status = text);
  const verstecke = () => (oberflaeche.status = null);
</script>

<footer class="leiste" aria-label="Leiste" data-leiste>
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

  <div class="statuszeile" data-statuszeile aria-hidden="true"><span>{status}</span></div>

  <div class="leiste-gruppe">
    {#if offen.length > 0}
      <button
        type="button"
        class="leistenknopf halt-hinweis"
        data-halt-hinweis
        title="{haltText} – Taste A"
        onmouseenter={zeige(haltText)}
        onmouseleave={verstecke}
        onfocus={zeige(haltText)}
        onblur={verstecke}
        onclick={() => oberflaeche.oeffne({ art: 'halt' })}
      >
        <span aria-hidden="true">⚑</span><span class="halt-text">{haltKurz(s, offen[0]!)}</span>
        <span class="unsichtbar">{haltText}</span>
        {#if offen.length > 1}<span class="zahl" aria-hidden="true">{offen.length}</span>{/if}
      </button>
    {/if}
    <span class="leiste-feld" title="Gold in der Truhe"><span class="muenze" aria-hidden="true"></span><span class="unsichtbar">Gold:</span> {gold(s.gestuet.geld)}</span>
    <span class="leiste-feld zweizeilig" title="Datum und Jahreszeit" data-datum="{datum.jahr}:{datum.wocheImJahr}">
      <span><span aria-hidden="true">{SYMBOL[datum.jahreszeit]}</span> {jahreszeitName(datum.jahreszeit)}</span>
      <small>Woche {datum.wocheImJahr} · Jahr {datum.jahr}</small>
    </span>
    <button
      type="button"
      class="leiste-feld tage-knopf"
      data-tage-uebrig={tage.uebrig}
      aria-label="{tageText}. Plan der Jahreszeit"
      title="{tageText} – Plan der Jahreszeit (Taste J)"
      onmouseenter={zeige(`${tageText} – Plan öffnen`)}
      onmouseleave={verstecke}
      onclick={() => oberflaeche.oeffne({ art: 'jahreszeit' })}
    >
      <span class="tage" aria-hidden="true">
        {#each rauten as i (i)}<i class:genutzt={i >= tage.uebrig}></i>{/each}
      </span>
      <span class="tage-zahl" aria-hidden="true">{tage.uebrig}</span>
    </button>
    <button type="button" class="leistenknopf" title="Post (Taste P)" onclick={() => oberflaeche.oeffne({ art: 'post' })}>
      <span aria-hidden="true">✉</span><span class="unsichtbar">Post, {ungelesen} ungelesen</span>
      {#if ungelesen > 0}<span class="zahl" aria-hidden="true">{ungelesen}</span>{/if}
    </button>
    <button
      type="button"
      class="leistenknopf woche"
      data-weiter="bis-halt"
      disabled={oberflaeche.beschaeftigt}
      aria-disabled={weiterGrund !== null}
      aria-describedby={weiterGrund ? 'weiter-grund' : undefined}
      title={weiterGrund ? `„Weiter“ geht gerade nicht: ${weiterGrund}` : 'Weiter bis zum nächsten Halt (Taste W)'}
      onmouseenter={zeige(weiterGrund ? `„Weiter“ geht gerade nicht: ${weiterGrund}` : 'Weiter bis zum nächsten Halt')}
      onmouseleave={verstecke}
      onclick={() => oberflaeche.weiter()}
    >
      <Piktogramm name="pfeilRechts" /> Weiter
    </button>
    <button
      type="button"
      class="leistenknopf woche einzel"
      data-weiter="eine-woche"
      disabled={oberflaeche.beschaeftigt}
      aria-disabled={weiterGrund !== null}
      title={weiterGrund ? `Geht gerade nicht: ${weiterGrund}` : 'Nur eine Woche weiter (Umschalt + W)'}
      onmouseenter={zeige(weiterGrund ? `„Nur eine Woche“ geht gerade nicht: ${weiterGrund}` : 'Nur eine Woche weiter')}
      onmouseleave={verstecke}
      onclick={() => oberflaeche.weiter(true)}
    >
      <span aria-hidden="true">+1</span><span class="unsichtbar">Nur eine Woche weiter</span>
    </button>
    {#if weiterGrund}<span id="weiter-grund" class="unsichtbar">Geht gerade nicht: {weiterGrund}</span>{/if}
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
  .tage-knopf {
    gap: 0.3rem;
    padding: 0 0.15rem;
    cursor: var(--zeiger-benutzen);
  }
  /* besondere Tage: Rauten in Federschraffur; genutzte nur noch als Umriss (nicht nur eine andere Farbe) */
  .tage {
    display: inline-flex;
    gap: 3px;
  }
  .tage i {
    width: 0.68rem;
    height: 0.68rem;
    transform: rotate(45deg);
    border: 1.2px solid var(--tinte);
    background: repeating-linear-gradient(-45deg, rgb(52 30 12 / 0.85) 0 1px, transparent 1px 2.6px), rgb(170 92 40 / 0.35);
  }
  .tage i.genutzt {
    background: transparent;
    border-color: rgb(42 31 22 / 0.5);
  }
  .tage-zahl {
    font-weight: 700;
    min-width: 0.7rem;
  }
  .einzel {
    min-width: 2.4rem;
    padding: 0 0.3rem;
  }
  /* Halt-Hinweis: Fähnchen in roter Tinte auf dem Etikett */
  .halt-hinweis {
    max-width: 15rem;
    color: var(--rote-tinte);
    font: italic 600 1rem/1 var(--schrift-text);
  }
  .halt-text {
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
