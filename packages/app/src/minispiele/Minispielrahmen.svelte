<!--
  Minispielrahmen: gemeinsamer Ablauf aller Minispiele.

  bereit → (Start) → läuft → fertig

  - Der Startknopf steht in der Fußzeile des umgebenden Fensters (`ausstieg.svelte.ts`), ohne Fenster (Entwicklerseite)
    unter der Einführung.
  - Assistenzmodus: kein Spiel, sofort p = 0,5 (ADR 0002, Ergänzung); das Ergebnis rechnet der Kern.
  - Das Ergebnis wird genau einmal über `onergebnis` gemeldet.
  - Der Abschluss zeigt das Ergebnis in der Einheit der Disziplin und den Platz unter den anderen Startern, die schon
    angetreten sind (ADR 0021); die Kennzahlen stehen in der Aufschlüsselung.
  - Eine Probe im Abenteuer (`schwelle`) zeigt statt des Gegnerfelds, was zu schlagen ist.
  - Ein Spiel ohne Disziplin („Karte lesen“, `disziplin` null) hat kein Ergebnis in einer Einheit; seinen Abschluss
    zeichnet es selbst (`abschluss`). `A` ist, was das Spiel an den Kern meldet (`MinispielErgebnis`).
-->
<script lang="ts" generics="A">
  import type { Snippet } from 'svelte';
  import { tick, untrack } from 'svelte';
  import { type Disziplin, type Platzierung, ergebnisText, ordnung, platzUnter, ranglistenZeilen } from '@drachen/kern';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Wertungsliste from '../lib/komponenten/Wertungsliste.svelte';
  import Tafel from './Tafel.svelte';
  import { ausstieg } from './ausstieg.svelte.ts';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { formatSekunden } from '../lib/format.ts';
  import type { MinispielErgebnis } from './typen.ts';

  interface Props {
    titel: string;
    /** Disziplin: Einheit des Ergebnisses; `null` bei einem Spiel ohne Disziplin (Abschluss über `abschluss`). */
    disziplin: Disziplin | null;
    /** Die anderen Starter mit ihrem Ergebnis (leer auf der Entwicklerseite). */
    feld?: readonly Platzierung[];
    /** Probe im Abenteuer: das Ergebnis, das zu schlagen ist (in der Einheit der Disziplin). */
    schwelle?: number;
    /** Name des eigenen Drachen und Gestüts in der Rangliste. */
    drache?: string;
    gestuet?: string;
    /** Katalogeintrag, der das Spiel erklärt (Info-Zeichen hinter dem Titel). */
    info?: InfoSchluessel;
    /** Beschriftung des Startknopfs. */
    startText?: string;
    /** Assistenzmodus: kein Spiel, sofort dieses Ergebnis (`assistenzErgebnis`); sonst `null`. */
    assistenz?: MinispielErgebnis<A> | null;
    /** Ohne Einführung sofort starten (Testmodus; Spiele ohne Zeitdruck, die sich selbst erklären). */
    automatisch?: boolean;
    /** Spiel ist startklar (z. B. Sprite geladen). */
    bereit?: boolean;
    wiederholbar?: boolean;
    /** Das Spiel lässt sich anhalten (Spielbühne); ohne Zeitdruck nicht nötig. */
    pausierbar?: boolean;
    onergebnis: (ergebnis: MinispielErgebnis<A>) => void;
    /** Einführung: Ziel und Steuerung; fehlt nur bei einem Spiel, das sofort beginnt (`automatisch`). */
    anleitung?: Snippet;
    /** Neben der Einführung: das Bild, im Kampf darunter der Kräftevergleich. */
    vorschau?: Snippet;
    /** Das laufende Spiel; ruft `beenden` mit dem Ergebnis auf. */
    spiel: Snippet<[(ergebnis: MinispielErgebnis<A>) => void]>;
    /** Zusätzliche Angaben zum Ergebnis (Teilwerte). */
    details?: Snippet<[MinispielErgebnis<A>]>;
    /** Was zum Ergebnis gleich darunter gehört (im Kampf: gegen wen, Bänderstand). */
    zusatz?: Snippet<[MinispielErgebnis<A>]>;
    /** Das Ergebnis in Worten statt in der Einheit der Disziplin (im Kampf: Sieg, Unentschieden, Niederlage nach Bändern). */
    ergebnisWort?: (ergebnis: MinispielErgebnis<A>) => string;
    /** Abschluss eines Spiels ohne Disziplin (statt des Ergebnisses in der Einheit der Disziplin). */
    abschluss?: Snippet<[MinispielErgebnis<A>]>;
  }

  let {
    titel,
    disziplin,
    feld = [],
    schwelle,
    drache = 'Dein Drache',
    gestuet = 'dein Gestüt',
    info,
    startText = 'Los geht’s',
    assistenz = null,
    automatisch = false,
    bereit = true,
    wiederholbar = false,
    pausierbar = true,
    onergebnis,
    anleitung,
    vorschau,
    spiel,
    details,
    zusatz,
    ergebnisWort,
    abschluss,
  }: Props = $props();

  type Phase = 'bereit' | 'laeuft' | 'fertig';
  let phase = $state<Phase>('bereit');
  let ergebnis = $state<MinispielErgebnis<A> | null>(null);
  let durchgang = $state(0);
  let ergebnisTitel = $state<HTMLElement | null>(null);
  let startKnopf = $state<HTMLButtonElement | null>(null);
  /** Fenster um das Spiel; seine Fußzeile zeigt den Startknopf. */
  const aus = ausstieg();

  async function beenden(e: MinispielErgebnis<A>): Promise<void> {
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
    // Ohne Einführung gibt es nichts, wo ein Startknopf stünde
    if (!anleitung) starten();
  }

  $effect(() => {
    if (aus && anleitung && phase === 'bereit' && !assistenz) return aus.zeigeStart(start);
  });

  // Im Fenster bekommt der Startknopf den Fokus, sobald er bereit ist – außer der Spieler ist schon woanders
  $effect(() => {
    if (!aus || !bereit || !startKnopf) return;
    const jetzt = document.activeElement;
    if (!jetzt || jetzt === document.body || jetzt.matches('[data-fenstertitel]')) startKnopf.focus({ preventScroll: true });
  });

  // Assistenzmodus: sofort p = 0,5, kein Spiel
  $effect(() => {
    if (assistenz && untrack(() => phase) === 'bereit') {
      const e = assistenz;
      untrack(() => void beenden(e));
    }
  });

  // Automatisch starten, sobald bereit
  $effect(() => {
    if (automatisch && bereit && !assistenz && untrack(() => phase === 'bereit' && durchgang === 0)) untrack(starten);
  });

  /** Rangliste mit dem eigenen Ergebnis unter den anderen. */
  const rangliste = $derived.by(() => {
    const wert = ergebnis?.ergebnis;
    if (wert === null || wert === undefined || feld.length === 0 || disziplin === null) return null;
    const alle = [...feld, { name: drache, gestuetName: gestuet, ergebnis: wert, eigen: true }].sort(ordnung(disziplin));
    return { platz: platzUnter(disziplin, wert, feld.map((x) => x.ergebnis)), zeilen: ranglistenZeilen({ rangliste: alle, teilnehmer: alle.length, disziplin }).zeilen };
  });
</script>

{#snippet start()}
  <button class="knopf gross" type="button" onclick={starten} disabled={!bereit} aria-describedby={pausierbar ? 'hinweis-start' : undefined} bind:this={startKnopf} data-minispiel-start>
    <Piktogramm name="start" />
    {bereit ? startText : 'Wird vorbereitet …'}
  </button>
{/snippet}

<section class="minispiel" class:laeuft={phase === 'laeuft'} aria-label={titel}>
  {#if phase === 'bereit' && anleitung}
    <div class="blatt pergament einfuehrung">
      {#if vorschau}<div class="vorschau">{@render vorschau()}</div>{/if}
      <div class="text">
        <h2 class="zier">{titel}{#if info}<Info von={info} />{/if}</h2>
        {@render anleitung()}
        {#if schwelle !== undefined && disziplin !== null}
          <div class="zu-schlagen" data-zu-schlagen>
            <Tafel titel="Zu schlagen" wert={ergebnisText(disziplin, schwelle)} ton="gruen" haken="schwelle" />
          </div>
        {:else if feld.length > 0 && disziplin !== null}
          <div class="zu-schlagen" data-zu-schlagen>
            <Tafel titel="Bestmarke" wert={ergebnisText(disziplin, feld[0]!.ergebnis)} zeile={feld[0]!.name} ton="gruen" haken="bestmarke" />
            {#if feld[2]}<Tafel titel="Fürs Podest" wert={ergebnisText(disziplin, feld[2].ergebnis)} zeile="schlage {feld[2].name}" haken="podest" />{/if}
          </div>
        {/if}
        {#if pausierbar}<p id="hinweis-start" class="leise klein">Pause jederzeit mit <span class="nur-tasten"><kbd>Esc</kbd></span><span class="nur-finger">dem Knopf oben</span>.</p>{/if}
        {#if !aus}<div class="reihe">{@render start()}</div>{/if}
      </div>
    </div>
  {:else if phase === 'bereit'}
    <p class="leise">Wird vorbereitet …</p>
  {:else if phase === 'laeuft'}
    {#key durchgang}
      {@render spiel(beenden)}
    {/key}
  {:else if ergebnis}
    <div class="blatt pergament ergebnis" data-abschluss>
      {#if abschluss || disziplin === null}
        <div class="eigener-abschluss" tabindex="-1" bind:this={ergebnisTitel}>{@render abschluss?.(ergebnis)}</div>
      {:else if ergebnis.assistenz || ergebnis.ergebnis === null}
        <h2 class="zier" tabindex="-1" bind:this={ergebnisTitel}>Assistenzmodus<Info von="assistenzmodus" /></h2>
      {:else}
        <h2 class="zier" tabindex="-1" bind:this={ergebnisTitel}><span class="ziffern" data-endwert>{ergebnisWort ? ergebnisWort(ergebnis) : ergebnisText(disziplin, ergebnis.ergebnis)}</span></h2>
        {@render zusatz?.(ergebnis)}
        {#if rangliste}
          <p class="platz"><strong>Platz {rangliste.platz} von {feld.length + 1}</strong></p>
          <Wertungsliste wertung={{ disziplin }} zeilen={rangliste.zeilen} />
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
    align-items: start;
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
