<!--
  Großansicht: zeigt ein Bild im Querformat groß über allem (oberste Ebene des Browsers, `<dialog>`), etwa einen Drachen der
  Gründerwerkstatt. Escape, ein Klick irgendwohin oder der Knopf „Schließen“ schließen sie; danach kehrt der Fokus
  zurück. Escape und Zurück im Browser schließen nur die Großansicht, nicht das Fenster darunter. Haken: `data-grossansicht`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { oberflaeche } from '../oberflaeche.svelte.ts';

  interface Props {
    titel: string;
    schliessen: () => void;
    children: Snippet;
    /** Breite durch Höhe eines einzelnen Bilds: Es füllt das Fenster, so weit es passt. */
    verhaeltnis?: number;
  }

  let { titel, schliessen, children, verhaeltnis }: Props = $props();

  let dialog = $state<HTMLDialogElement | null>(null);

  $effect(() => {
    if (!dialog) return;
    const vorher = document.activeElement as HTMLElement | null;
    dialog.showModal();
    const taste = (ev: KeyboardEvent): void => {
      if (ev.key !== 'Escape') return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      schliessen();
    };
    window.addEventListener('keydown', taste, true);
    const abmelden = oberflaeche.meldeEbene(() => schliessen());
    return () => {
      abmelden();
      window.removeEventListener('keydown', taste, true);
      vorher?.focus({ preventScroll: true });
    };
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (Escape und der Knopf schließen auch) -->
<dialog bind:this={dialog} class="grossansicht" class:bildfuellend={verhaeltnis !== undefined} style:--bildverhaeltnis={verhaeltnis} aria-label={titel} data-grossansicht onclick={schliessen} oncancel={(e) => { e.preventDefault(); schliessen(); }}>
  {@render children()}
  <button type="button" class="knopf leise" onclick={schliessen}>Schließen</button>
</dialog>

<style>
  .grossansicht {
    display: grid;
    /* Das Bild schrumpft mit dem Fenster, statt über den Rand zu ragen */
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    gap: 0.6rem;
    /* Bilder im Querformat (etwa 3 : 2) passen ganz hinein, auch in niedrigen Fenstern */
    width: min(92vw, 1000px, calc((92vh - 5rem) * 1.55));
    max-width: none;
    max-height: 96vh;
    padding: 1rem;
    border: none;
    border-radius: 6px;
    background: var(--papier);
    color: var(--tinte);
    box-shadow: var(--schatten-hoch);
    cursor: var(--zeiger-benutzen);
  }
  .grossansicht.bildfuellend {
    width: min(96vw, calc((96vh - 6rem) * var(--bildverhaeltnis) + 2rem));
  }
  .grossansicht::backdrop {
    background: var(--grossansicht-schleier);
  }
</style>
