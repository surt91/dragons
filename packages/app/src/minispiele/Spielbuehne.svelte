<!--
  Spielbühne: die gemeinsame Hülle eines laufenden Minispiels (im Minispielrahmen zwischen Einführung und Abschluss).

  Sie hält, was alle Spiele gleich haben: die Spielfläche, die Tastatur annimmt (`role=application`, Haken
  `data-minispiel` und `data-angehalten`), die Spielschleife (starten, abbauen, Pause mit Knopf, Escape oder P und beim
  Verbergen des Fensters), die Leinwand mit dem Schleier der Pause und die Ansage für Bildschirmleser.

  Mit `fuellend` füllt die Bühne in einem Fenster den ganzen Bildschirm (ADR 0058): `oben` und `unten` liegen als Bänder am
  Rand, das Bild dazwischen, so groß es geht; Fenstertitel, Leiste und Zettel ruhen so lange (`Ausstieg.fuellt`).

  Beim Spiel bleibt, was es selbst hat: Anzeigen über der Bühne (`oben`, mit dem Pause-Knopf an der Stelle, die das
  Spiel wählt), Überlagerungen auf der Bühne, Steuerung darunter (`unten`), Tasten (`ontaste`) und Zeiger (`zeiger`).
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import type { HTMLCanvasAttributes } from 'svelte/elements';
  import type { Disziplin } from '@drachen/kern';
  import { BILDLAUF_LEER, type Bildlauf, bildlaufBeobachten } from '../lib/komponenten/bildlauf.ts';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Schnittrand from '../lib/komponenten/Schnittrand.svelte';
  import { TELEFON_HOCHKANT } from '../lib/geraet.ts';
  import { spielklang } from '../lib/spielklang.ts';
  import type { Spielschleife } from './spielschleife.svelte.ts';
  import { ausstieg } from './ausstieg.svelte.ts';

  /** Was die Bänder einer füllenden Bühne vom Bild bedecken dürfen, in Einheiten der Spielwelt: Dort ist nichts zu sehen, was man zum Spielen braucht. */
  interface Ueberlappung {
    readonly oben: number;
    readonly unten: number;
  }

  interface Props {
    /** Weitere Haken des Spiels (z. B. `data-phase`). */
    [haken: `data-${string}`]: string | number | undefined;
    schleife: Spielschleife;
    /** Haken `data-minispiel`. */
    minispiel: Disziplin;
    /** Name und Tasten für Bildschirmleser (`aria-label` der Spielfläche). */
    beschreibung: string;
    /** Was auf der Leinwand zu sehen ist, für Bildschirmleser. */
    bild: string;
    /** Was gerade geschehen ist (vorgelesen). */
    ansage: string;
    /** Die Leinwand, auf die das Spiel zeichnet. */
    leinwand?: HTMLCanvasElement | null;
    /** Zeigerereignisse und Mauszeiger der Leinwand (CSS `cursor`, eine Stilvariable). */
    zeiger?: Omit<HTMLCanvasAttributes, 'class' | 'style'>;
    mauszeiger: string;
    /** Farbe der Leinwand vor dem ersten Bild (Stilvariable). */
    grund?: string;
    /** Abstand zwischen den Zeilen der Spielfläche. */
    abstand?: string;
    /** Logische Größe der Leinwand (Einheiten der Spielwelt); die Bühne zeigt sie in diesem Format, so groß es geht. */
    format: { readonly breite: number; readonly hoehe: number };
    /** Die Bühne füllt im Lauf den ganzen Bildschirm. Ohne Ausstieg (Entwicklerseite, außer auf dem Smartphone) bleibt sie, wie sie ist. */
    fuellend?: Ueberlappung;
    /** Tasten außer der Pause; `gedrueckt` ist bei keyup falsch. */
    ontaste?: (e: KeyboardEvent, gedrueckt: boolean) => void;
    /** Gehaltene Tasten und Knöpfe lösen, wenn der Fokus das Spiel oder das Fenster verlässt. */
    onloesen?: () => void;
    /** Anzeigen über der Bühne; `pause` sind der Pause-Knopf und der Ausstieg des Fensters („Aufgeben“). */
    oben: Snippet<[pause: Snippet]>;
    /** Auf der Bühne über der Leinwand (z. B. Tafeln des Richters). */
    ueberlagerung?: Snippet;
    /** Steuerung unter der Bühne. */
    unten: Snippet;
    /** Rechts neben der Bühne (auf schmaler Fläche darunter): etwa Kommandos und Bericht – nie über den Figuren. */
    neben?: Snippet;
    /** Ist `neben` höher als die Bühne: sein Ende zeigen (was gerade geschehen ist) oder seinen Anfang (was zu tun ist). */
    nebenEnde?: boolean;
  }

  let {
    schleife, minispiel, beschreibung, bild, ansage, leinwand = $bindable(null), zeiger = {}, mauszeiger, grund = 'var(--leinwand-grund)',
    abstand = 'var(--a2)', format, fuellend, ontaste, onloesen, oben, ueberlagerung, unten, neben, nebenEnde = false, ...rest
  }: Props = $props();

  let wurzel = $state<HTMLDivElement | null>(null);
  /** Ausstieg des umgebenden Fensters („Aufgeben“, „Aufhören“); steht neben der Pause, solange das Spiel läuft. */
  const aus = ausstieg();
  const voll = $derived(aus !== null && fuellend !== undefined);

  /** Pause an oder aus; eine offene Nachfrage zum Aufgeben ist damit verneint. */
  function umschalten(): void {
    if (aus) aus.fragt = false;
    schleife.umschalten();
  }
  // Die Nachfrage hält das Spiel an (auch über das Schließkreuz des Fensters)
  $effect(() => {
    if (aus?.fragt) schleife.pausieren();
  });

  // Die Spalte neben der Bühne scrollt für sich, wenn sie höher ist als die Bühne; ihr unteres Ende zeigt der Schnittrand
  let nebenFluss = $state<HTMLElement | null>(null);
  let bildlauf = $state<Bildlauf>(BILDLAUF_LEER);
  $effect(() => {
    const f = nebenFluss;
    if (!f) return;
    return bildlaufBeobachten(f, (b) => (bildlauf = b));
  });
  // Erscheint der Hinweis „weiter unten“, wird der Bereich kleiner: dann noch einmal. Dazwischen scrollt der Spieler.
  const nebenLaeuftUeber = $derived(bildlauf.ueberlauf);
  $effect(() => {
    if (nebenLaeuftUeber) nebenFluss?.scrollTo({ top: nebenEnde ? nebenFluss.scrollHeight : 0 });
  });

  // Fokus auf die Spielfläche: zu Beginn und nach jeder Pause
  $effect(() => {
    if (!schleife.pausiert) wurzel?.focus({ preventScroll: true });
  });

  /** Leertaste, deren Druck das Spiel genommen hat: Ihr Loslassen darf keinen fokussierten Knopf mehr auslösen. */
  let leertasteGenommen = false;

  /**
   * Tasten hört das Spiel fensterweit (Spieltest 10, Nr. 9): Ein Klick neben die Spielfläche (Info, Knopf, Rand)
   * nimmt ihr sonst den Fokus. Nicht gemeint sind Eingabefelder und ein anderes Fenster über dem Spiel.
   */
  function gehoertDemSpiel(e: KeyboardEvent): boolean {
    if (!wurzel || e.altKey || e.ctrlKey || e.metaKey) return false;
    const ziel = e.target instanceof Element ? e.target : null;
    if (ziel?.closest('input, textarea, select, [contenteditable="true"]')) return false;
    if (!ziel || ziel === document.body || wurzel.contains(ziel)) return true;
    const fenster = wurzel.closest('[role="dialog"]');
    return !fenster || fenster.contains(ziel);
  }

  function taste(e: KeyboardEvent, gedrueckt: boolean): void {
    if (!gehoertDemSpiel(e)) return;
    if (!gedrueckt && e.key === ' ' && leertasteGenommen) {
      leertasteGenommen = false;
      e.preventDefault();
    }
    if (gedrueckt && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) {
      e.preventDefault();
      if (!e.repeat) umschalten();
      return;
    }
    ontaste?.(e, gedrueckt);
    if (gedrueckt && e.key === ' ' && e.defaultPrevented) leertasteGenommen = true;
  }

  onMount(() => {
    schleife.starten();
    aus?.beginnt(voll);
    void spielklang.lade();
    const sichtbarkeit = (): void => {
      if (document.hidden) schleife.pausieren();
    };
    // Wird das Telefon hochkant gedreht, verdeckt die Dreh-Aufforderung das Spiel
    const hochkant = matchMedia(TELEFON_HOCHKANT);
    const drehung = (): void => {
      if (hochkant.matches) schleife.pausieren();
    };
    const loesen = (): void => onloesen?.();
    // In der Einfangphase, damit das Spiel vor den Tasten der App (Räume, Fenster) dran ist
    const runter = (e: KeyboardEvent): void => taste(e, true);
    const hoch = (e: KeyboardEvent): void => taste(e, false);
    document.addEventListener('visibilitychange', sichtbarkeit);
    hochkant.addEventListener('change', drehung);
    window.addEventListener('blur', loesen);
    window.addEventListener('keydown', runter, true);
    window.addEventListener('keyup', hoch, true);
    return () => {
      window.removeEventListener('keydown', runter, true);
      window.removeEventListener('keyup', hoch, true);
      schleife.stoppen();
      aus?.endet();
      document.removeEventListener('visibilitychange', sichtbarkeit);
      hochkant.removeEventListener('change', drehung);
      window.removeEventListener('blur', loesen);
    };
  });
</script>

{#snippet pause()}
  <span class="spielbuehne-knoepfe">
    <button class="knopf leise klein" type="button" onclick={umschalten} aria-pressed={schleife.pausiert}>
      <Piktogramm name={schleife.pausiert ? 'start' : 'pause'} />
      <span class="nur-zeichen-am-telefon">{schleife.pausiert ? 'Weiter' : 'Pause'}</span>
    </button>
    {#if aus}<button class="knopf leise klein" type="button" onclick={() => aus.verlassen()} data-ausstieg>{aus.textImSpiel}</button>{/if}
  </span>
{/snippet}

<!-- Spielfläche (role=application); die Tasten hört das Spiel fensterweit, siehe gehoertDemSpiel. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  {...rest}
  class="spielbuehne"
  class:fuellend={voll}
  style:--spiel-abstand={abstand}
  style:--leinwand-breite={format.breite}
  style:--leinwand-hoehe={format.hoehe}
  style:--bedeckt-oben={voll ? fuellend?.oben : undefined}
  style:--bedeckt-unten={voll ? fuellend?.unten : undefined}
  style:--leinwand-farbe={grund}
  style:--zeiger-leinwand={mauszeiger}
  bind:this={wurzel}
  tabindex="0"
  role="application"
  aria-roledescription="Minispiel"
  aria-label={beschreibung}
  data-minispiel={minispiel}
  data-angehalten={schleife.angehalten ? 'ja' : undefined}
  onfocusout={(e) => {
    if (!wurzel?.contains(e.relatedTarget as Node | null)) onloesen?.();
  }}
>
  {#if voll}<div class="spielbuehne-band band-oben" data-band="oben">{@render oben(pause)}</div>{:else}{@render oben(pause)}{/if}

  <div class="spielbuehne-mitte" class:mit-neben={!!neben}>
  <div class="spielbuehne-flaeche">
    <div class="spielbuehne-bild">
      <p class="unsichtbar">Bild: {bild}</p>
      <!-- Zeigerziel für Maus und Touch; Tastatur steuert über die Spielfläche -->
      <canvas bind:this={leinwand} aria-hidden="true" {...zeiger}></canvas>
      {#if schleife.pausiert}
        <div class="spielbuehne-pause">
          {#if aus?.fragt && aus.folgen}
            <p role="alert" data-aufgeben-frage><strong>Aufgeben?</strong><br />{aus.folgen.frage}</p>
            <span class="reihe">
              <button class="knopf" type="button" onclick={umschalten}><Piktogramm name="start" /> Weiterspielen</button>
              <button class="knopf leise" type="button" onclick={() => aus.folgen?.aufgeben()} data-aufgeben>Aufgeben</button>
            </span>
          {:else}
            <p><strong>Pausiert</strong></p>
            <button class="knopf" type="button" onclick={umschalten}><Piktogramm name="start" /> Weiter</button>
          {/if}
        </div>
      {/if}
      {@render ueberlagerung?.()}
    </div>
  </div>
  {#if neben}
    <div class="spielbuehne-neben">
      <div class="spielbuehne-neben-fluss" data-schnitt bind:this={nebenFluss}>{@render neben()}</div>
      <Schnittrand {bildlauf} />
    </div>
  {/if}
  </div>

  {#if voll}<div class="spielbuehne-band band-unten" data-band="unten">{@render unten()}</div>{:else}{@render unten()}{/if}

  <div class="unsichtbar" aria-live="polite">{ansage}</div>
</div>

<style>
  /* Die Spielfläche füllt den Platz, den sie bekommt (im Minispielfenster die ganze Höhe, Minispielrahmen.svelte);
     Anzeigen und Steuerung nehmen, was sie brauchen, die Bühne den Rest. */
  .spielbuehne {
    /* Höhe der Steuerung unter der Bühne: eine Zeile Knöpfe. Was sich dort im Lauf abwechselt, passt hinein, damit das
       Bild groß bleibt und nicht springt. */
    --spielbuehne-zeile: 2.9rem;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: var(--spiel-abstand);
    min-height: 0;
    container: spielbuehne / inline-size;
    padding: var(--a3);
    border-radius: var(--rund-gross);
    background: var(--pergament);
    border: var(--rand);
    box-shadow: var(--schatten);
  }
  .spielbuehne-knoepfe {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2);
    justify-content: flex-end;
  }
  .spielbuehne:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 3px;
  }
  /* Bühne: der Platz zwischen Anzeigen und Steuerung, höchstens so hoch, wie das Bild bei voller Breite wäre. Ohne feste
     Höhe des Elternteils (Entwicklerseite) ein Bildschirm abzüglich der Anzeigen. */
  .spielbuehne-mitte {
    /* Abzug für Anzeigen und Steuerung; Seiten mit eigenem Kopf (Entwicklerseite) setzen ihn größer */
    flex: 1 1 calc(100svh - var(--spielbuehne-abzug, 28rem));
    display: flex;
    gap: var(--a3);
    min-height: 0;
  }
  .spielbuehne-flaeche {
    --volle-breite: calc(100cqw * var(--leinwand-hoehe) / var(--leinwand-breite));
    flex: 1 1 0;
    min-width: 0;
    max-height: var(--volle-breite);
    min-height: min(15rem, var(--volle-breite));
    container-type: size;
    display: grid;
    place-items: center;
  }
  .spielbuehne-mitte:not(.mit-neben) {
    max-height: calc(100cqw * var(--leinwand-hoehe) / var(--leinwand-breite));
    min-height: min(15rem, calc(100cqw * var(--leinwand-hoehe) / var(--leinwand-breite)));
  }
  /* Seiten ohne feste Höhe (Entwicklerseite) lassen die Spalte daneben ganz stehen: `--spielbuehne-mitte-min: min-content` */
  .spielbuehne-mitte.mit-neben {
    min-height: var(--spielbuehne-mitte-min, 0);
  }
  /* Mit Spalte daneben darf die Bühne kleiner werden, statt in die Steuerung darunter zu ragen */
  .spielbuehne-mitte.mit-neben .spielbuehne-flaeche {
    min-height: min(9rem, var(--volle-breite));
  }
  .spielbuehne-neben {
    /* Papier der Spielfläche, in das der Schnittrand ausblendet */
    --fenstergrund: var(--pergament);
    flex: 0 1 24rem;
    min-width: 14rem;
    display: flex;
    flex-direction: column;
  }
  .spielbuehne-neben-fluss {
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    scrollbar-width: thin;
    /* Was angesprungen wird (Tastatur), bleibt nicht unter dem Verlauf liegen */
    scroll-padding-bottom: var(--verlaufshoehe);
    /* Platz für den Ring um das gewählte Kommando; der negative Außenabstand hält den Text an seinem Platz */
    margin: -0.35rem -0.35rem 0;
    padding: 0.35rem 0.35rem 0;
  }
  /* Schmale Fläche: was neben der Bühne steht, kommt darunter */
  @container (max-width: 52rem) {
    .spielbuehne-mitte.mit-neben {
      flex: 0 0 auto;
      flex-direction: column;
    }
    .spielbuehne-mitte.mit-neben .spielbuehne-flaeche {
      flex: 0 0 auto;
      height: min(var(--volle-breite), 60svh);
    }
    .spielbuehne-neben {
      flex: 0 0 auto;
    }
  }
  /* Das Bild so groß, wie die Bühne es im Format der Spielwelt erlaubt; die Spiele rechnen in ihren eigenen Einheiten
     und zeichnen mit dem Maßstab der Leinwand (`Spielflaeche`). Das Format gilt für die Zeichenfläche innerhalb des
     Rands (content-box), sonst wäre sie um den Rand zu hoch und Zeichnen und Zeiger lägen unten daneben. */
  .spielbuehne-bild {
    --leinwand-randbreite: 2px;
    position: relative;
    width: min(100cqw, (100cqh - 2 * var(--leinwand-randbreite)) * var(--leinwand-breite) / var(--leinwand-hoehe) + 2 * var(--leinwand-randbreite));
  }
  canvas {
    display: block;
    box-sizing: content-box;
    width: calc(100% - 2 * var(--leinwand-randbreite));
    aspect-ratio: var(--leinwand-breite) / var(--leinwand-hoehe);
    border-radius: var(--rund);
    border: var(--leinwand-randbreite) solid var(--leinwand-rand);
    background: var(--leinwand-farbe);
    touch-action: none;
    cursor: var(--zeiger-leinwand);
  }
  .spielbuehne-pause {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: var(--a3);
    background: var(--pause-schleier);
    border-radius: var(--rund);
    font-size: var(--groesse-gross);
  }

  /* Füllende Bühne: Bänder am oberen und unteren Rand, dazwischen das Bild; daneben scheint die gezeichnete Füllung
     durch, die auch neben den Räumen liegt (spiel.css) */
  .spielbuehne.fuellend {
    position: relative;
    gap: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: none;
    box-shadow: none;
    animation: buehne-auf 0.2s ease-out both;
  }
  @keyframes buehne-auf {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  :global([data-bewegung='wenig']) .spielbuehne.fuellend {
    animation: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .spielbuehne.fuellend { animation: none; }
  }
  /* Kein Rahmen um den ganzen Bildschirm (ADR 0058): Die Tasten hört das Spiel ohnehin fensterweit; Knöpfe in den
     Bändern behalten ihren Ring */
  .spielbuehne.fuellend:focus-visible {
    outline: none;
  }
  .spielbuehne-band {
    flex: none;
    position: relative;
    z-index: 1;
    padding: 0.3rem var(--a3);
    background: var(--papier-hell);
    box-shadow: var(--schatten-hoch);
  }
  /* Rechts oben bleibt Platz für das Schließkreuz des Fensters (spiel.css) */
  .band-oben {
    padding-right: calc(var(--kreuz-groesse) + 2 * var(--a3));
    border-bottom: var(--rand);
  }
  .band-unten {
    border-top: var(--rand);
  }
  .fuellend .spielbuehne-mitte:not(.mit-neben) {
    flex: 1 1 0;
    max-height: none;
    min-height: min(9rem, calc(100cqw * var(--leinwand-hoehe) / var(--leinwand-breite)));
  }
  /* Spalte neben dem Bild: eigenes Papier mit Kante, volle Höhe zwischen den Bändern, schmal, damit das Bild groß bleibt */
  .fuellend .spielbuehne-mitte {
    gap: 0;
  }
  .fuellend .spielbuehne-neben {
    --fenstergrund: var(--papier-hell);
    flex: 0 0 15rem;
    padding: var(--a2);
    background: var(--fenstergrund);
    border-left: var(--rand);
    box-shadow: var(--schatten-hoch);
  }
  @container (max-width: 52rem) {
    .fuellend .spielbuehne-neben {
      flex: 0 0 auto;
      border-left: 0;
    }
  }
  .fuellend .spielbuehne-flaeche {
    max-height: none;
    min-height: min(9rem, var(--volle-breite));
    grid-template: 100% / 100%;
  }
  /* Das Bild ragt um das, was die Bänder bedecken dürfen, unter sie; ungleiche Anteile verschieben es aus der Mitte */
  .fuellend .spielbuehne-bild {
    --leinwand-randbreite: 0px;
    /* für Überlagerungen des Spiels am oberen Bildrand */
    --spielbuehne-bedeckt-oben: calc(var(--bedeckt-oben) / var(--leinwand-hoehe) * 100%);
    --bedeckt: calc((var(--bedeckt-oben) + var(--bedeckt-unten)) / var(--leinwand-hoehe));
    width: min(100cqw, 100cqh / (1 - var(--bedeckt)) * var(--leinwand-breite) / var(--leinwand-hoehe));
    translate: 0 calc((var(--bedeckt-unten) - var(--bedeckt-oben)) / var(--leinwand-hoehe) * 50%);
    box-shadow: 0 0 2px rgb(30 18 6 / 0.6), 0 0 16px rgb(30 18 6 / 0.45);
  }
  /* Neben der Spalte ist die Fläche oft fast 16:9. Fehlen dem Bild dann nur ein paar Pixel Höhe, füllt es sie und
     reicht rechts um höchstens ein gutes Hundertstel unter die Spalte; sonst bliebe oben und unten ein Haarstreifen
     der Tapete stehen */
  .fuellend .mit-neben .spielbuehne-flaeche {
    overflow: clip;
  }
  @container (min-aspect-ratio: 1756 / 1000) and (max-aspect-ratio: 16 / 9) {
    .fuellend .mit-neben .spielbuehne-bild {
      justify-self: start;
      width: calc(100cqh / (1 - var(--bedeckt)) * var(--leinwand-breite) / var(--leinwand-hoehe));
    }
  }
  .fuellend :is(canvas, .spielbuehne-pause) {
    border-radius: 0;
  }
  /* Smartphone quer (ADR 0066) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    /* Das Bild bekommt die ganze Höhe unter den Anzeigen; die Steuerung steht rechts daneben, unter dem Daumen */
    .spielbuehne.fuellend {
      display: grid;
      grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) 9.8rem;
      height: 100dvh;
      overflow: hidden;
    }
    .fuellend > .band-oben {
      grid-column: 1 / -1;
      padding-block: 0.1rem;
    }
    .fuellend > .band-unten {
      display: grid;
      align-content: end;
      padding: var(--a2);
      border-top: 0;
      border-left: var(--rand);
    }
    .fuellend > .band-unten :global(.knopf) {
      white-space: normal;
    }
    .fuellend > .spielbuehne-mitte:not(.mit-neben) {
      min-height: 0;
    }
    .fuellend .spielbuehne-mitte .spielbuehne-flaeche {
      min-height: 0;
    }
    /* Kämpfe: Die Kommandos stehen neben dem Bild, der Bericht liegt auf seinem unteren Rand (Vordergrund, unter den Füßen) */
    .spielbuehne.fuellend:has(> .mit-neben) {
      grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) 13.5rem;
    }
    .fuellend > .mit-neben {
      grid-area: 2 / 1 / auto / -1;
      flex-direction: row;
    }
    .fuellend > .mit-neben .spielbuehne-flaeche {
      flex: 1 1 0;
      height: auto;
      /* oben bündig: Was an Höhe übrig ist, bekommt der Bericht */
      place-items: start center;
    }
    .fuellend > .mit-neben .spielbuehne-neben {
      flex: 0 0 13.5rem;
      padding: 0.2rem var(--a2);
      border-left: var(--rand);
    }
    .fuellend > .mit-neben + .band-unten {
      grid-area: 2 / 1;
      align-self: end;
      padding-block: 0.1rem;
      border-top: var(--rand);
      border-left: 0;
      box-shadow: none;
    }
    /* Auch mit großer Schrift bleibt es bei einer Zeile Anzeigen */
    :global([data-schrift='gross']) .fuellend > .band-oben {
      zoom: 0.84;
      padding-right: calc((var(--kreuz-groesse) + 2 * var(--a3)) / 0.84);
    }
    /* „Aufgeben“ fragt dasselbe wie das Schließkreuz */
    .band-oben [data-ausstieg] {
      display: none;
    }
  }
</style>
