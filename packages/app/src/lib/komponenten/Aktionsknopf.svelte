<!--
  Aktionsknopf: deaktiviert, sobald ein Grund vorliegt. Der Grund steht nicht im Fluss (sonst wird der Knopf höher
  als seine Nachbarn und rutscht aus der Zeile), sondern erscheint als Zettel, sobald man über den gesperrten Knopf
  fährt – in der obersten Ebene (Popover), damit kein Fensterrand ihn abschneidet. Für Vorleser bleibt er über
  aria-describedby verknüpft. Farbe allein trägt keine Information.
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

  let huelle: HTMLSpanElement | undefined = $state();
  let zettel: HTMLSpanElement | undefined = $state();

  /** Zettel über (bei Platzmangel unter) dem Knopf zeigen, waagerecht in den Bildschirm geklemmt. */
  function zeigen(): void {
    if (!grund || !huelle || !zettel) return;
    zettel.showPopover();
    const k = huelle.getBoundingClientRect();
    const z = zettel.getBoundingClientRect();
    const rand = 8;
    const oben = k.top - z.height - 6 >= rand ? k.top - z.height - 6 : k.bottom + 6;
    const links = Math.min(Math.max(rand, k.left + k.width / 2 - z.width / 2), window.innerWidth - z.width - rand);
    zettel.style.top = `${oben}px`;
    zettel.style.left = `${links}px`;
  }

  function verbergen(): void {
    if (zettel?.matches(':popover-open')) zettel.hidePopover();
  }

  // Wird der Knopf frei, während der Zettel offen ist, verschwindet er mit.
  $effect(() => {
    if (!grund) verbergen();
  });
</script>

<span
  class="aktion"
  class:gesperrt={grund !== null}
  bind:this={huelle}
  onpointerenter={zeigen}
  onpointerleave={verbergen}
  role="presentation"
>
  <button class="knopf {art}" type="button" disabled={grund !== null} aria-describedby={grund ? id : undefined} {onclick}>
    {@render children()}
  </button>
  {#if grund}<span class="grund" {id} popover="manual" bind:this={zettel}>{grund}</span>{/if}
</span>

<style>
  .aktion {
    display: inline-block;
    vertical-align: middle;
  }
  /* Ein gesperrter Knopf schluckt in manchen Browsern die Zeigerereignisse; die Hülle soll sie bekommen. */
  .gesperrt {
    cursor: var(--zeiger-gesperrt);
  }
  .gesperrt > .knopf {
    pointer-events: none;
  }
  /* Grund als Bleistiftnotiz auf einem Zettel, mit rotem Tintenkreuz */
  .grund {
    position: fixed;
    inset: auto;
    margin: 0;
    padding: 0.35rem 0.6rem;
    border: 1px solid var(--tinte-hauch);
    border-radius: 3px;
    background: var(--papier-hell);
    box-shadow: var(--schatten);
    font-size: var(--groesse-klein);
    font-style: italic;
    line-height: 1.3;
    color: var(--tinte-leise);
    max-width: 32ch;
    pointer-events: none;
  }
  .grund::before {
    content: '✗ ';
    font-style: normal;
    color: var(--rote-tinte);
  }
</style>
