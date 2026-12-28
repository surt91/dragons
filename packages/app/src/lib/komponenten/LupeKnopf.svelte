<!--
  LupeKnopf: wiederverwendbare Lupe (App-Regel 7) für die Großansicht eines Bilds (z. B. Drachenbild in der
  Gründerwerkstatt, F1). Sitzt standardmäßig unten rechts im umschließenden `position: relative`-Kasten.
  Haken: `data-lupe`.
-->
<script lang="ts">
  interface Props {
    /** Zugängliche Beschriftung, z. B. „Groß zeigen: Funkendrache, Männchen“. */
    label: string;
    onclick: () => void;
    /** Zusätzliche CSS-Klasse. */
    class?: string;
  }

  let { label, onclick, class: klasse = '' }: Props = $props();
</script>

<button
  type="button"
  class="lupe-knopf tippflaeche {klasse}"
  aria-label={label}
  title={label}
  data-lupe
  onclick={(e) => {
    e.stopPropagation();
    onclick();
  }}
>
  <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
    <circle cx="8.5" cy="8.5" r="5" />
    <line x1="12.4" y1="12.4" x2="17" y2="17" />
  </svg>
</button>

<style>
  .lupe-knopf {
    position: absolute;
    right: 0.4rem;
    bottom: 0.4rem;
    z-index: 3;
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    padding: 0;
    border: 1.5px solid var(--holz);
    border-radius: 50%;
    background: var(--papier-hell);
    color: var(--tinte);
    box-shadow: var(--schatten-etikett-flach);
    cursor: var(--zeiger-benutzen);
  }
  .lupe-knopf:hover {
    background: var(--wasch-tief);
  }
  .lupe-knopf:focus-visible {
    outline: none;
    box-shadow: var(--fokus-ring);
  }
</style>
