<!--
  Leiste unter der Bühne: Zurück, Schnellnavigation zu den Gebäuden (Tasten 1–6), Statuszeile, Halt-Hinweis (offene
  Entscheidungen des letzten Halts), Gold, Datum und Jahreszeit, besondere Tage der Jahreszeit (Plan der Jahreszeit),
  Post mit Zahl der ungelesenen Briefe, „Weiter“ (bis zum nächsten Halt) und „Nur eine Woche“, Hotspots zeigen (H), Menü.
  Geht „Weiter“ gerade nicht, sagt die Statuszeile warum; ein Klick führt dann zum Grund (dem laufenden Ausflug).
  Die Statuszeile zeigt nur, was gerade etwas sagt (Überfahrenes, Sperrgrund, Meldung des Raums); sonst die offenen
  Entscheidungen (in Worten; das Fähnchen daneben bleibt als kurzer Knopf mit Zahl und Taste A) oder den nächsten Anlass
  aus dem Kern („Erntefest in 2 Wochen“). Ein Klick führt dorthin.
-->
<script lang="ts">
  import { besondereTage, kalender } from '@drachen/kern';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { RAEUME, sichtbareNavigation } from '../raeume/index.ts';
  import type { Szene } from '../raeume/typen.ts';
  import type { RaumId } from '../lib/fenster.ts';
  import { leistenAnlass, offenText, offeneHalte } from '../lib/halte.ts';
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
  const status = $derived(oberflaeche.status ?? (weiterGrund ? `„Weiter“ geht gerade nicht: ${weiterGrund}` : szene?.meldung ?? null));
  const anlass = $derived(status === null ? leistenAnlass(s) : null);
  const SYMBOL = { fruehling: '❀', sommer: '☀', herbst: '❦', winter: '❄' } as const;
  const gold = (n: number) => Math.round(n).toLocaleString('de-DE');
  const tageText = $derived(`Besondere Tage: noch ${tage.uebrig}, bis Woche ${kalender(tage.letzteWoche).wocheImJahr}`);
  const rauten = $derived(Array.from({ length: tage.gesamt }, (_, i) => i));
  const haltText = $derived(offen.length ? offenText(s, offen) : '');
  const hervorgehoben = $derived(szene ? RAEUME[szene.raum].leistenEintrag : null);
  const zeige = (text: string) => () => (oberflaeche.status = text);
  const verstecke = () => (oberflaeche.status = null);
</script>

<footer class="spielleiste" aria-label="Leiste" data-leiste>
  <div class="leiste-gruppe">
    <button
      type="button"
      class="leistenknopf leise"
      disabled={zurueck === null}
      title={zurueck ? `Zurück: ${RAEUME[zurueck].name} (Esc)` : 'Du bist auf der Übersicht'}
      onclick={() => zurueck && oberflaeche.betrete(zurueck)}
    >
      <span aria-hidden="true">◄</span><span class="nav-text">{zurueck ? RAEUME[zurueck].name : 'Zurück'}</span>
      <span class="unsichtbar">Zurück</span>
    </button>
  </div>

  <nav class="leiste-gruppe" aria-label="Schnellnavigation">
    {#each sichtbareNavigation(s) as n (n.raum)}
      <button
        type="button"
        class="leistenknopf"
        aria-current={hervorgehoben === n.raum ? 'page' : undefined}
        title="{RAEUME[n.raum].name} (Taste {n.taste})"
        onclick={() => oberflaeche.betrete(n.raum)}
      >
        <Piktogramm name={n.symbol} /><span class="nav-text">{RAEUME[n.raum].name}</span><span class="unsichtbar">, Taste {n.taste}</span>
      </button>
    {/each}
  </nav>

  {#if anlass}
    <button type="button" class="statuszeile anlass-knopf" class:offen={offen.length > 0} data-statuszeile data-statuszeile-anlass title="{anlass.text} – {anlass.ziel.knopf}" onclick={() => oberflaeche.gehe(anlass.ziel)}>
      <span>{anlass.text}</span>
    </button>
  {:else}
    <div class="statuszeile" data-statuszeile aria-hidden="true"><span>{status ?? ''}</span></div>
  {/if}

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
        <span aria-hidden="true">⚑</span>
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
  /* Offene Entscheidungen bzw. nächster Anlass in der Statuszeile: anklickbar wie ein Leistenknopf */
  .anlass-knopf {
    font-family: inherit;
    cursor: var(--zeiger-benutzen);
  }
  .anlass-knopf.offen {
    color: var(--rote-tinte);
  }
  /* Halt-Hinweis: Fähnchen in roter Tinte auf dem Etikett */
  .halt-hinweis {
    color: var(--rote-tinte);
    font: italic 600 1rem/1 var(--schrift-text);
  }
</style>
