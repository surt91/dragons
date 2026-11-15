<!--
  Minispielrahmen: gemeinsamer Ablauf aller Minispiele.

  bereit → (Start) → läuft → fertig

  - Assistenzmodus: kein Spiel, sofort p = 0,5 (ADR 0002, Ergänzung).
  - Das Ergebnis wird genau einmal über `onergebnis` gemeldet.
  - Die Ergebnisanzeige zeigt p als Lage im Leistungskorridor.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { tick, untrack } from 'svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { formatP, formatSekunden } from '../lib/format.ts';
  import { type MinispielErgebnis, assistenzErgebnis, urteil } from './typen.ts';

  interface Props {
    titel: string;
    /** Katalogeintrag, der das Spiel erklärt (Info-Zeichen hinter dem Titel). */
    info?: InfoSchluessel;
    /** Beschriftung des Startknopfs. */
    startText?: string;
    assistenz?: boolean;
    /** Sofort starten (Testmodus). */
    automatisch?: boolean;
    /** Spiel ist startklar (z. B. Sprite geladen). */
    bereit?: boolean;
    wiederholbar?: boolean;
    onergebnis: (ergebnis: MinispielErgebnis) => void;
    /** Einführung: Ziel und Steuerung. */
    anleitung: Snippet;
    /** Bild neben der Einführung. */
    vorschau?: Snippet;
    /** Das laufende Spiel; ruft `beenden` mit dem Ergebnis auf. */
    spiel: Snippet<[(ergebnis: MinispielErgebnis) => void]>;
    /** Zusätzliche Angaben zum Ergebnis (Teilwerte). */
    details?: Snippet<[MinispielErgebnis]>;
  }

  let {
    titel,
    info,
    startText = 'Los geht’s',
    assistenz = false,
    automatisch = false,
    bereit = true,
    wiederholbar = false,
    onergebnis,
    anleitung,
    vorschau,
    spiel,
    details,
  }: Props = $props();

  type Phase = 'bereit' | 'laeuft' | 'fertig';
  let phase = $state<Phase>('bereit');
  let ergebnis = $state<MinispielErgebnis | null>(null);
  let durchgang = $state(0);
  let ergebnisTitel = $state<HTMLElement | null>(null);

  async function beenden(e: MinispielErgebnis): Promise<void> {
    if (phase === 'fertig') return;
    ergebnis = e;
    phase = 'fertig';
    onergebnis(e);
    await tick();
    ergebnisTitel?.focus();
  }

  function starten(): void {
    if (!bereit) return;
    durchgang++;
    phase = 'laeuft';
  }

  function nochmal(): void {
    ergebnis = null;
    phase = 'bereit';
  }

  // Assistenzmodus: sofort p = 0,5, kein Spiel
  $effect(() => {
    if (assistenz && untrack(() => phase) === 'bereit') untrack(() => void beenden(assistenzErgebnis()));
  });

  // Testmodus: automatisch starten, sobald bereit
  $effect(() => {
    if (automatisch && bereit && !assistenz && untrack(() => phase === 'bereit' && durchgang === 0)) untrack(starten);
  });

  const markerLinks = $derived(ergebnis ? `${(ergebnis.p * 100).toFixed(1)}%` : '50%');
</script>

<section class="minispiel" aria-label={titel}>
  {#if phase === 'bereit'}
    <div class="blatt pergament einfuehrung">
      {#if vorschau}<div class="vorschau">{@render vorschau()}</div>{/if}
      <div class="text">
        <h2 class="zier">{titel}{#if info}<Info von={info} />{/if}</h2>
        {@render anleitung()}
        <div class="reihe">
          <button class="knopf gross" type="button" onclick={starten} disabled={!bereit} aria-describedby="hinweis-start">
            <Piktogramm name="start" />
            {bereit ? startText : 'Wird vorbereitet …'}
          </button>
          <span id="hinweis-start" class="leise klein">Pause jederzeit mit <kbd>Esc</kbd>.</span>
        </div>
      </div>
    </div>
  {:else if phase === 'laeuft'}
    {#key durchgang}
      {@render spiel(beenden)}
    {/key}
  {:else if ergebnis}
    <div class="blatt pergament ergebnis">
      <h2 class="zier" tabindex="-1" bind:this={ergebnisTitel}>
        {ergebnis.assistenz ? 'Assistenzmodus' : urteil(ergebnis.p)}
      </h2>
      <p class="p-wert">
        <span class="leise">Leistung<Info von={ergebnis.assistenz ? 'assistenzmodus' : 'leistung'} /></span>
        <strong class="ziffern">{formatP(ergebnis.p)}</strong>
      </p>

      <figure class="korridor">
        <figcaption class="leise klein">Lage im Korridor<Info von="korridor" /></figcaption>
        <div class="korridorleiste" aria-hidden="true">
          <span class="marker" style:left={markerLinks}></span>
        </div>
        <div class="enden klein leise" aria-hidden="true">
          <span>unteres Ende</span><span>Basiswert</span><span>oberes Ende</span>
        </div>
      </figure>

      {#if !ergebnis.assistenz}
        {#if details}{@render details(ergebnis)}{/if}
        <p class="leise klein">Spielzeit: {formatSekunden(ergebnis.dauer)}</p>
      {/if}

      {#if wiederholbar}
        <div class="reihe">
          <button class="knopf leise" type="button" onclick={nochmal}>
            <Piktogramm name="neu" /> Nochmal
          </button>
        </div>
      {/if}
    </div>
  {/if}
</section>

<style>
  .minispiel {
    display: grid;
    gap: var(--a4);
  }
  .einfuehrung {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
    gap: var(--a5);
    align-items: center;
  }
  @media (max-width: 760px) {
    .einfuehrung {
      grid-template-columns: 1fr;
    }
  }
  .text {
    display: grid;
    gap: var(--a3);
  }
  .text :global(ul) {
    margin: 0;
    padding-left: 1.2rem;
    display: grid;
    gap: var(--a1);
  }
  .ergebnis {
    display: grid;
    gap: var(--a3);
    justify-items: start;
  }
  .ergebnis h2 {
    width: 100%;
    margin: 0;
  }
  .p-wert {
    display: flex;
    align-items: baseline;
    gap: var(--a3);
    margin: 0;
  }
  .p-wert strong {
    font-family: var(--schrift-titel);
    font-size: 2.4rem;
    color: var(--glut-tief);
  }
  .korridor {
    margin: 0;
    width: min(100%, 34rem);
    display: grid;
    gap: var(--a2);
  }
  .korridorleiste {
    position: relative;
    height: 1.1rem;
    border-radius: 999px;
    border: 1px solid rgb(90 62 30 / 0.45);
    background: linear-gradient(90deg, #e9d3a8, #f3e6c8 50%, #e9d3a8);
  }
  .korridorleiste::before {
    /* Basiswert in der Mitte */
    content: '';
    position: absolute;
    left: 50%;
    top: -4px;
    bottom: -4px;
    width: 2px;
    background: rgb(90 62 30 / 0.5);
  }
  .marker {
    position: absolute;
    top: 50%;
    width: 1.5rem;
    height: 1.5rem;
    transform: translate(-50%, -50%) rotate(45deg);
    background: var(--glut);
    border: 2px solid var(--papier-hell);
    box-shadow: 0 1px 3px rgb(74 48 20 / 0.4);
    border-radius: 3px;
  }
  .enden {
    display: flex;
    justify-content: space-between;
  }
</style>
