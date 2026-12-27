<!--
  Fensterschicht über der abgedunkelten Bühne: zeigt das oberste Fenster des Stapels. Fenster darunter sind abgebaut,
  außer ihre Eingaben gingen dabei verloren (`oberflaeche.aufgebaut`): Sie bleiben verborgen stehen. Esc (App), ein Klick neben das Fenster und das Schließkreuz (Fenster.svelte) gehen denselben Weg, `oberflaeche.schliesseOberstes`: Es
  gilt die Schließen-Logik, die das Fenster angemeldet hat. Welche Fenster ein Klick daneben bzw. auch Esc nicht
  schließt, steht in `WEGKLICKBAR` (lib/fenster.ts). Beim Öffnen wandert der Fokus auf den Fenstertitel, beim Schließen zurück.
  Füllt ein laufendes Minispiel den Bildschirm (`oberflaeche.buehneFuellt`), liegt die Schicht auch über der Leiste.
  Welche Komponente zu welcher Fensterart gehört, steht in fensterarten.ts.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { anzeige } from './fensterarten.ts';
  import { fensterSchluessel } from '../lib/fenster.ts';

  const f = $derived(oberflaeche.oben);
  const schliessen = (): void => oberflaeche.schliesse();
  const schichten = $state<Record<string, HTMLElement | null>>({});
  let vorherFokus: HTMLElement | null = null;

  // Blättert ein Fenster weiter, baut es sich neu auf. Vorher gemerkt, welcher Knopf dabei den Fokus behält (`data-fokus-bleibt`)
  let bleibt: string | undefined;
  $effect.pre(() => {
    void f;
    bleibt = document.activeElement instanceof HTMLElement ? document.activeElement.dataset['fokusBleibt'] : undefined;
  });

  $effect(() => {
    const offen = f !== undefined;
    const schluessel = f ? fensterSchluessel(f) : '';
    if (offen) {
      if (!vorherFokus) vorherFokus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      void tick().then(() => {
        const schicht = schichten[schluessel];
        const behalten = bleibt !== undefined ? schicht?.querySelector<HTMLElement>(`[data-fokus-bleibt="${bleibt}"]`) : null;
        (behalten ?? schicht?.querySelector<HTMLElement>('[autofocus]') ?? schicht?.querySelector<HTMLElement>('[data-fenstertitel]'))?.focus({ preventScroll: true });
      });
    } else if (vorherFokus) {
      const ziel = vorherFokus;
      vorherFokus = null;
      if (ziel.isConnected) ziel.focus({ preventScroll: true });
    }
  });

  function daneben(e: MouseEvent): void {
    if (e.target === e.currentTarget) oberflaeche.klickDaneben();
  }
</script>

{#each oberflaeche.aufgebaut as g (fensterSchluessel(g))}
  {@const a = anzeige(g, schliessen)}
  {@const oben = g === f}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Esc schließt über die App) -->
  <div class="fensterschicht" class:fuellend={oben && oberflaeche.buehneFuellt} data-fensterschicht={oben ? '' : undefined} data-fuellend={oben && oberflaeche.buehneFuellt ? '' : undefined} hidden={!oben} bind:this={schichten[fensterSchluessel(g)]} onclick={daneben}>
    <a.komponente {...a.eigenschaften} />
  </div>
{/each}
