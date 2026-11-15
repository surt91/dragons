<!--
  Minispielrahmen: gemeinsamer Ablauf aller Minispiele.

  bereit → (Start) → läuft → fertig

  - Assistenzmodus: kein Spiel, sofort p = 0,5 (ADR 0002, Ergänzung); das Ergebnis rechnet der Kern.
  - Das Ergebnis wird genau einmal über `onergebnis` gemeldet.
  - Der Abschluss zeigt das Ergebnis in der Einheit der Disziplin und den Platz unter den anderen Startern, die schon
    angetreten sind (ADR 0021); die Kennzahlen stehen in der Aufschlüsselung.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { tick, untrack } from 'svelte';
  import { type Disziplin, type Platzierung, ergebnisText, ordnung, platzUnter, ranglistenZeilen } from '@drachen/kern';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Wertungsliste from '../lib/komponenten/Wertungsliste.svelte';
  import Tafel from './Tafel.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { formatSekunden } from '../lib/format.ts';
  import { type MinispielErgebnis, assistenzErgebnis } from './typen.ts';

  interface Props {
    titel: string;
    /** Disziplin: Einheit des Ergebnisses. */
    disziplin: Disziplin;
    /** Die anderen Starter mit ihrem Ergebnis (leer auf der Entwicklerseite). */
    feld?: readonly Platzierung[];
    /** Name des eigenen Drachen und Gestüts in der Rangliste. */
    drache?: string;
    gestuet?: string;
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
    disziplin,
    feld = [],
    drache = 'Dein Drache',
    gestuet = 'dein Gestüt',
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

  /** Rangliste mit dem eigenen Ergebnis unter den anderen. */
  const rangliste = $derived.by(() => {
    const wert = ergebnis?.ergebnis;
    if (wert === null || wert === undefined || feld.length === 0) return null;
    const alle = [...feld, { name: drache, gestuet, ergebnis: wert, eigen: true }].sort(ordnung(disziplin));
    return { platz: platzUnter(disziplin, wert, feld.map((x) => x.ergebnis)), zeilen: ranglistenZeilen({ rangliste: alle, teilnehmer: alle.length, disziplin, direkt: true }).zeilen };
  });
</script>

<section class="minispiel" class:laeuft={phase === 'laeuft'} aria-label={titel}>
  {#if phase === 'bereit'}
    <div class="blatt pergament einfuehrung">
      {#if vorschau}<div class="vorschau">{@render vorschau()}</div>{/if}
      <div class="text">
        <h2 class="zier">{titel}{#if info}<Info von={info} />{/if}</h2>
        {@render anleitung()}
        {#if feld.length > 0}
          <div class="zu-schlagen" data-zu-schlagen>
            <Tafel titel="Bestmarke" wert={ergebnisText(disziplin, feld[0]!.ergebnis)} zeile={feld[0]!.name} ton="gruen" haken="bestmarke" />
            {#if feld[2]}<Tafel titel="Fürs Podest" wert={ergebnisText(disziplin, feld[2].ergebnis)} zeile="schlage {feld[2].name}" haken="podest" />{/if}
          </div>
        {/if}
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
    <div class="blatt pergament ergebnis" data-abschluss>
      {#if ergebnis.assistenz || ergebnis.ergebnis === null}
        <h2 class="zier" tabindex="-1" bind:this={ergebnisTitel}>Assistenzmodus<Info von="assistenzmodus" /></h2>
      {:else}
        <h2 class="zier" tabindex="-1" bind:this={ergebnisTitel}><span class="ziffern" data-endwert>{ergebnisText(disziplin, ergebnis.ergebnis)}</span></h2>
        {#if rangliste}
          <p class="platz"><strong>Platz {rangliste.platz} von {feld.length + 1}</strong></p>
          <Wertungsliste wertung={{ disziplin, direkt: true }} zeilen={rangliste.zeilen} />
        {/if}
        {#if details}
          <details class="klein">
            <summary>Aufschlüsselung</summary>
            {@render details(ergebnis)}
            <p class="leise">Spielzeit: {formatSekunden(ergebnis.dauer)}</p>
          </details>
        {/if}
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
    align-content: start;
  }
  /* Das laufende Spiel füllt die Höhe, die der Rahmen bekommt (im Minispielfenster die des Fensters, Spielbuehne.svelte) */
  .minispiel.laeuft {
    align-content: stretch;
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
  .platz {
    margin: 0;
  }
  .zu-schlagen {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3);
  }
</style>
