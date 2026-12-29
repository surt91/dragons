<!--
  Leiste unter der Bühne: Zurück, Schnellnavigation zu den Orten (Tasten 1–7; immer mit Namen: je nach Breite neben oder
  unter dem Symbol, stil/spiel.css), Statuszeile, Halt-Hinweis (offene
  Entscheidungen des letzten Halts), Gold, Datum und Jahreszeit, besondere Tage der Jahreszeit (Plan der Jahreszeit),
  Post mit Zahl der ungelesenen Briefe, „Weiter“ (bis zum nächsten Halt) und „Nur eine Woche“, Hotspots zeigen (H), Menü.
  Hält ein offenes Fenster auf (Gründung, Begrüßung, ungespeicherter Entwurf …; `oberflaeche.vomSpieler`), sind die Knöpfe zu
  Räumen, Fenstern und „Weiter“ gesperrt; ein Klick nennt den Grund in der Statuszeile.
  Geht „Weiter“ gerade nicht, sagt die Statuszeile warum; ein Klick führt dann zum Grund (dem laufenden Ausflug).
  Die Statuszeile zeigt nur, was gerade etwas sagt (Überfahrenes, Sperrgrund, Meldung des Raums); sonst die offenen
  Entscheidungen (in Worten; das Fähnchen daneben bleibt als kurzer Knopf mit Zahl und Taste A) oder den nächsten Anlass
  aus dem Kern („Erntefest in 2 Wochen“). Ein Klick führt dorthin.
  Sie fasst zwei Zeilen. Was nur beim Überfahren dasteht, wächst bei Bedarf nach oben über die Bühne (dort käme man an
  einen Hinweistext nicht heran); was stehen bleibt, endet mit „…“ und hat den vollen Text als Hinweistext.
-->
<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import { besondereTage, kalender } from '@drachen/kern';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { RAEUME, sichtbareNavigation } from '../raeume/index.ts';
  import type { Szene } from '../raeume/typen.ts';
  import type { FensterAuftrag, RaumId } from '../lib/fenster.ts';
  import { TELEFON_QUER } from '../lib/geraet.ts';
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
  /** Läuft mit: Das Handy lädt das Spiel oft hochkant und wird erst dann gedreht. */
  const telefon = new MediaQuery(TELEFON_QUER);
  const datum = $derived(kalender(s.woche));
  const tage = $derived(besondereTage(s));
  const offen = $derived(offeneHalte(s));
  const ungelesen = $derived(oberflaeche.ungelesen);
  const weiterGrund = $derived(oberflaeche.weiterGrund);
  /** Ein offenes Fenster hält auf: Räume, Fenster und „Weiter“ sind gesperrt. */
  const sperre = $derived(oberflaeche.sperre);
  /** Text eines Knopfs, den `sperre` sperren kann. */
  const oderSperre = (name: string, text: string): string => (sperre ? `„${name}“ geht gerade nicht: ${sperre}` : text);
  const weiterSperre = $derived(sperre ?? weiterGrund);
  /** Steht nur kurz da (Überfahrenes, Abweisung). */
  const kurzStatus = $derived(oberflaeche.abweisung ?? oberflaeche.status);
  const status = $derived(kurzStatus ?? (weiterGrund ? `„Weiter“ geht gerade nicht: ${weiterGrund}` : szene?.meldung ?? null));
  const anlass = $derived(status === null ? leistenAnlass(s) : null);
  const SYMBOL = { fruehling: '❀', sommer: '☀\uFE0E', herbst: '❦', winter: '❄\uFE0E' } as const;
  const gold = (n: number) => Math.round(n).toLocaleString('de-DE');
  const tageText = $derived(`Besondere Tage: noch ${tage.uebrig}, bis Woche ${kalender(tage.letzteWoche).wocheImJahr}`);
  const rauten = $derived(Array.from({ length: tage.gesamt }, (_, i) => i));
  const haltText = $derived(offen.length ? offenText(s, offen) : '');
  const hervorgehoben = $derived(szene ? RAEUME[szene.raum].leistenEintrag : null);
  const zeige = (text: string) => () => (oberflaeche.status = text);
  const verstecke = () => (oberflaeche.status = null);
  const geheZu = (raum: RaumId, name: string): void => oberflaeche.vomSpieler(name, () => oberflaeche.betrete(raum));
  const oeffne = (name: string, f: FensterAuftrag): void => oberflaeche.vomSpieler(name, () => oberflaeche.oeffne(f));
</script>

<!-- Unter einer Spielbühne, die den Bildschirm füllt, behält die Leiste ihren Platz: So springt der Raum dahinter nicht -->
<footer class="spielleiste" style:visibility={oberflaeche.buehneFuellt ? 'hidden' : undefined} aria-label="Leiste" data-leiste>
  <div class="leisten-reihe">
    <div class="leiste-gruppe">
      <button
        type="button"
        class="leistenknopf leise namensknopf"
        disabled={zurueck === null}
        aria-disabled={sperre !== null}
        title={zurueck ? oderSperre('Zurück', `Zurück: ${RAEUME[zurueck].name} (Esc)`) : 'Du bist auf der Übersicht'}
        onclick={() => zurueck && geheZu(zurueck, 'Zurück')}
      >
        <Piktogramm name="pfeilLinks" /><span class="leisten-name">Zurück</span>
      </button>
    </div>

    <nav class="leiste-gruppe" aria-label="Schnellnavigation">
      {#each sichtbareNavigation(s) as n (n.raum)}
        <button
          type="button"
          class="leistenknopf namensknopf"
          aria-current={hervorgehoben === n.raum ? 'page' : undefined}
          aria-disabled={sperre !== null}
          title={oderSperre(RAEUME[n.raum].name, `${RAEUME[n.raum].name} (Taste ${n.taste})`)}
          onclick={() => geheZu(n.raum, RAEUME[n.raum].name)}
        >
          <Piktogramm name={n.symbol} /><span class="leisten-name" data-ortsname>{(telefon.current && n.kurz) || RAEUME[n.raum].name}</span><span class="unsichtbar">, Taste {n.taste}</span>
        </button>
      {/each}
    </nav>

    <div class="statusplatz">
      {#if anlass}
        <button type="button" class="statuszeile anlass-knopf" class:offen={offen.length > 0} data-statuszeile data-statuszeile-anlass aria-disabled={sperre !== null} title={oderSperre(anlass.ziel.knopf, `${anlass.text} – ${anlass.ziel.knopf}`)} onclick={() => oberflaeche.vomSpieler(anlass.ziel.knopf, () => oberflaeche.gehe(anlass.ziel))}>
          <span>{anlass.text}</span>
        </button>
      {:else}
        <div class="statuszeile" class:ganz={kurzStatus !== null} data-statuszeile aria-hidden="true" title={status ?? undefined}><span>{status ?? ''}</span></div>
      {/if}
    </div>

    <span class="unsichtbar" role="status">{oberflaeche.abweisung ?? ''}</span>

    <div class="leiste-gruppe">
      {#if offen.length > 0}
        <button
          type="button"
          class="leistenknopf halt-hinweis"
          data-halt-hinweis
          aria-disabled={sperre !== null}
          title={oderSperre('Halt', `${haltText} – Taste A`)}
          onmouseenter={zeige(haltText)}
          onmouseleave={verstecke}
          onfocus={zeige(haltText)}
          onblur={verstecke}
          onclick={() => oeffne('Halt', { art: 'halt' })}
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
        aria-disabled={sperre !== null}
        title={oderSperre('Plan der Jahreszeit', `${tageText} – Plan der Jahreszeit (Taste J)`)}
        onmouseenter={zeige(`${tageText} – Plan öffnen`)}
        onmouseleave={verstecke}
        onclick={() => oeffne('Plan der Jahreszeit', { art: 'jahreszeit' })}
      >
        <span class="tage" aria-hidden="true">
          {#each rauten as i (i)}<i class:genutzt={i >= tage.uebrig}></i>{/each}
        </span>
        <span class="tage-zahl" aria-hidden="true">{tage.uebrig}</span>
      </button>
      <button type="button" class="leistenknopf" aria-disabled={sperre !== null} title={oderSperre('Post', 'Post (Taste P)')} onclick={() => oeffne('Post', { art: 'post' })}>
        <Piktogramm name="brief" /><span class="unsichtbar">Post, {ungelesen} ungelesen</span>
        {#if ungelesen > 0}<span class="zahl" aria-hidden="true">{ungelesen}</span>{/if}
      </button>
      <button
        type="button"
        class="leistenknopf woche"
        data-weiter="bis-halt"
        disabled={oberflaeche.beschaeftigt}
        aria-disabled={weiterSperre !== null}
        aria-describedby={weiterSperre ? 'weiter-grund' : undefined}
        title={weiterSperre ? `„Weiter“ geht gerade nicht: ${weiterSperre}` : 'Weiter bis zum nächsten Halt (Taste W)'}
        onmouseenter={zeige(weiterSperre ? `„Weiter“ geht gerade nicht: ${weiterSperre}` : 'Weiter bis zum nächsten Halt')}
        onmouseleave={verstecke}
        onclick={() => oberflaeche.vomSpieler('Weiter', () => oberflaeche.weiter())}
      >
        <Piktogramm name="pfeilRechts" /> Weiter
      </button>
      <button
        type="button"
        class="leistenknopf namensknopf"
        data-weiter="eine-woche"
        disabled={oberflaeche.beschaeftigt}
        aria-disabled={weiterSperre !== null}
        title={weiterSperre ? `Geht gerade nicht: ${weiterSperre}` : 'Nur eine Woche weiter (Umschalt + W)'}
        onmouseenter={zeige(weiterSperre ? `„Nur eine Woche“ geht gerade nicht: ${weiterSperre}` : 'Nur eine Woche weiter')}
        onmouseleave={verstecke}
        onclick={() => oberflaeche.vomSpieler('Nur eine Woche', () => oberflaeche.weiter(true))}
      >
        <span class="leisten-zeichen">1</span> <span class="leisten-name">Woche</span><span class="unsichtbar"> weiter</span>
      </button>
      {#if weiterSperre}<span id="weiter-grund" class="unsichtbar">Geht gerade nicht: {weiterSperre}</span>{/if}
      <button
        type="button"
        class="leistenknopf leise"
        aria-pressed={oberflaeche.hotspotsZeigen}
        title="Alle Hotspots zeigen (Taste H)"
        onclick={() => (oberflaeche.hotspotsZeigen = !oberflaeche.hotspotsZeigen)}
      >
        <Piktogramm name="auge" /><span class="unsichtbar">Hotspots zeigen</span>
      </button>
      <button type="button" class="leistenknopf leise" aria-disabled={sperre !== null} title={oderSperre('Menü', 'Menü und Einstellungen (Taste M)')} onclick={() => oeffne('Menü', { art: 'menue' })}>
        <Piktogramm name="regler" /><span class="unsichtbar">Menü</span>
      </button>
    </div>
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
