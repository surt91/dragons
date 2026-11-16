<!--
  Fensterschicht über der abgedunkelten Bühne: zeigt das oberste Fenster des Stapels. Esc schließt (App),
  ein Klick neben das Fenster ebenso, außer bei Fenstern, die sich nicht wegklicken lassen (`wegklickbar`, lib/fenster.ts). Beim Öffnen wandert der Fokus auf den Fenstertitel, beim Schließen zurück.
  Welche Komponente zu welcher Fensterart gehört, steht in fensterarten.ts.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { anzeige } from './fensterarten.ts';
  import { wegklickbar } from '../lib/fenster.ts';

  const f = $derived(oberflaeche.oben);
  const schliessen = (): void => oberflaeche.schliesse();
  let schicht = $state<HTMLElement | null>(null);
  let vorherFokus: HTMLElement | null = null;

  $effect(() => {
    const offen = f !== undefined;
    const schluessel = f ? JSON.stringify(f) : '';
    void schluessel;
    if (offen) {
      if (!vorherFokus) vorherFokus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      void tick().then(() => (schicht?.querySelector<HTMLElement>('[autofocus]') ?? schicht?.querySelector<HTMLElement>('[data-fenstertitel]'))?.focus({ preventScroll: true }));
    } else if (vorherFokus) {
      const ziel = vorherFokus;
      vorherFokus = null;
      if (ziel.isConnected) ziel.focus({ preventScroll: true });
    }
  });

  function daneben(e: MouseEvent): void {
    if (e.target === e.currentTarget && f && wegklickbar(f)) schliessen();
  }
</script>

{#if f}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Esc schließt über die App) -->
  <div class="fensterschicht" data-fensterschicht bind:this={schicht} onclick={daneben}>
    {#key JSON.stringify(f)}
      {@const a = anzeige(f, schliessen)}
      <a.komponente {...a.eigenschaften} />
    {/key}
  </div>
{/if}
