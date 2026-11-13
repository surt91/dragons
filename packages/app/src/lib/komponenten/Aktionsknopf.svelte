<!--
  Aktionsknopf: deaktiviert, sobald ein Grund vorliegt – und nennt den Grund sichtbar
  (mit aria-describedby verknüpft). Farbe allein trägt keine Information.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    /** Warum die Aktion nicht geht; `null` = möglich. */
    grund?: string | null;
    onclick: () => void;
    /** Zusätzliche Klassen für den Knopf (z. B. „leise“, „gross“). */
    art?: string;
    children: Snippet;
  }

  let { grund = null, onclick, art = '', children }: Props = $props();
  const id = `grund-${Math.random().toString(36).slice(2, 9)}`;
</script>

<span class="aktion">
  <button class="knopf {art}" type="button" disabled={grund !== null} aria-describedby={grund ? id : undefined} {onclick}>
    {@render children()}
  </button>
  {#if grund}<span class="grund" {id}>{grund}</span>{/if}
</span>

<style>
  .aktion {
    display: inline-grid;
    gap: 0.2rem;
    justify-items: start;
    vertical-align: top;
  }
  /* Grund als Bleistiftnotiz neben dem gesperrten Etikett, mit rotem Tintenkreuz */
  .grund {
    font-size: var(--groesse-klein);
    font-style: italic;
    line-height: 1.3;
    color: var(--tinte-leise);
    max-width: 32ch;
  }
  .grund::before {
    content: '✗ ';
    font-style: normal;
    color: var(--rote-tinte);
  }
</style>
