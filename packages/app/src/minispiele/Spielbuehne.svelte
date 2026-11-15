<!--
  Spielbühne: die gemeinsame Hülle eines laufenden Minispiels (im Minispielrahmen zwischen Einführung und Abschluss).

  Sie hält, was alle Spiele gleich haben: die Spielfläche, die Tastatur annimmt (`role=application`, Haken
  `data-minispiel` und `data-angehalten`), die Spielschleife (starten, abbauen, Pause mit Knopf, Escape oder P und beim
  Verbergen des Fensters), die Leinwand mit dem Schleier der Pause und die Ansage für Bildschirmleser.

  Beim Spiel bleibt, was es selbst hat: Anzeigen über der Bühne (`oben`, mit dem Pause-Knopf an der Stelle, die das
  Spiel wählt), Überlagerungen auf der Bühne, Steuerung darunter (`unten`), Tasten (`ontaste`) und Zeiger (`zeiger`).
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import type { HTMLCanvasAttributes } from 'svelte/elements';
  import type { Disziplin } from '@drachen/kern';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import type { Spielschleife } from './spielschleife.svelte.ts';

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
    /** Höhe, die neben der Bühne für Anzeigen und Steuerung frei bleibt. */
    reserve?: string;
    /** Tasten außer der Pause; `gedrueckt` ist bei keyup falsch. */
    ontaste?: (e: KeyboardEvent, gedrueckt: boolean) => void;
    /** Gehaltene Tasten und Knöpfe lösen, wenn der Fokus das Spiel oder das Fenster verlässt. */
    onloesen?: () => void;
    /** Anzeigen über der Bühne; `pause` ist der Pause-Knopf. */
    oben: Snippet<[pause: Snippet]>;
    /** Auf der Bühne über der Leinwand (z. B. Tafeln des Richters). */
    ueberlagerung?: Snippet;
    /** Steuerung unter der Bühne. */
    unten: Snippet;
  }

  let {
    schleife, minispiel, beschreibung, bild, ansage, leinwand = $bindable(null), zeiger = {}, mauszeiger, grund = 'var(--leinwand-grund)',
    abstand = 'var(--a2)', reserve = '28rem', ontaste, onloesen, oben, ueberlagerung, unten, ...rest
  }: Props = $props();

  let wurzel = $state<HTMLDivElement | null>(null);

  // Fokus auf die Spielfläche: zu Beginn und nach jeder Pause
  $effect(() => {
    if (!schleife.pausiert) wurzel?.focus({ preventScroll: true });
  });

  function taste(e: KeyboardEvent, gedrueckt: boolean): void {
    if (gedrueckt && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) {
      e.preventDefault();
      if (!e.repeat) schleife.umschalten();
      return;
    }
    ontaste?.(e, gedrueckt);
  }

  onMount(() => {
    schleife.starten();
    const sichtbarkeit = (): void => {
      if (document.hidden) schleife.pausieren();
    };
    const loesen = (): void => onloesen?.();
    document.addEventListener('visibilitychange', sichtbarkeit);
    window.addEventListener('blur', loesen);
    return () => {
      schleife.stoppen();
      document.removeEventListener('visibilitychange', sichtbarkeit);
      window.removeEventListener('blur', loesen);
    };
  });
</script>

{#snippet pause()}
  <button class="knopf leise klein" type="button" onclick={() => schleife.umschalten()} aria-pressed={schleife.pausiert}>
    <Piktogramm name={schleife.pausiert ? 'start' : 'pause'} />
    {schleife.pausiert ? 'Weiter' : 'Pause'}
  </button>
{/snippet}

<!-- Spielfläche: nimmt Tastatureingaben entgegen (role=application). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  {...rest}
  class="spielbuehne"
  style:--spiel-abstand={abstand}
  style:--spiel-reserve={reserve}
  style:--leinwand-farbe={grund}
  style:--zeiger-leinwand={mauszeiger}
  bind:this={wurzel}
  tabindex="0"
  role="application"
  aria-roledescription="Minispiel"
  aria-label={beschreibung}
  data-minispiel={minispiel}
  data-angehalten={schleife.angehalten ? 'ja' : undefined}
  onkeydown={(e) => taste(e, true)}
  onkeyup={(e) => taste(e, false)}
  onfocusout={(e) => {
    if (!wurzel?.contains(e.relatedTarget as Node | null)) onloesen?.();
  }}
>
  {@render oben(pause)}

  <div class="spielbuehne-flaeche">
    <p class="unsichtbar">Bild: {bild}</p>
    <!-- Zeigerziel für Maus und Touch; Tastatur steuert über die Spielfläche -->
    <canvas bind:this={leinwand} aria-hidden="true" {...zeiger}></canvas>
    {#if schleife.pausiert}
      <div class="spielbuehne-pause">
        <p><strong>Pausiert</strong></p>
        <button class="knopf" type="button" onclick={() => schleife.umschalten()}><Piktogramm name="start" /> Weiter</button>
      </div>
    {/if}
    {@render ueberlagerung?.()}
  </div>

  {@render unten()}

  <div class="unsichtbar" aria-live="polite">{ansage}</div>
</div>

<style>
  .spielbuehne {
    display: grid;
    gap: var(--spiel-abstand);
    padding: var(--a3);
    border-radius: var(--rund-gross);
    background: var(--pergament);
    border: var(--rand);
    box-shadow: var(--schatten);
  }
  .spielbuehne:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 3px;
  }
  .spielbuehne-flaeche {
    position: relative;
    /* Bühne so begrenzen, dass Anzeigen und Steuerung mit auf den Bildschirm passen */
    width: min(100%, max(30rem, calc((100svh - var(--spiel-reserve)) * 16 / 9)));
    justify-self: center;
  }
  canvas {
    width: 100%;
    aspect-ratio: 960 / 540;
    border-radius: var(--rund);
    border: 2px solid var(--leinwand-rand);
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
</style>
