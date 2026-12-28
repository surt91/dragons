<!--
  Aktionsknopf: gesperrt, sobald ein Grund vorliegt. Er bleibt dann mit der Tastatur erreichbar (`aria-disabled`), tut
  aber nichts. Der Grund steht nicht im Fluss (sonst wird der Knopf höher als seine Nachbarn und rutscht aus der Zeile),
  sondern erscheint als Zettel, sobald man über den gesperrten Knopf fährt, ihn anklickt, antippt oder mit der Tastatur
  ansteuert – in der obersten Ebene (Popover), damit kein Fensterrand ihn abschneidet. Für Vorleser bleibt er über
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
    if (!zettel.matches(':popover-open')) zettel.showPopover();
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

  /** Mit der Maus zeigt schon das Überfahren den Grund; der Fokus zählt nur, wenn er von der Tastatur kommt. */
  function fokus(e: FocusEvent): void {
    if (e.target instanceof HTMLElement && e.target.matches(':focus-visible')) zeigen();
  }

  // Wird der Knopf frei, während der Zettel offen ist, verschwindet er mit.
  $effect(() => {
    if (!grund) verbergen();
  });
</script>

<!-- Antippen zeigt den Grund ohne Fokus auf dem Knopf; das nächste Antippen räumt ihn weg. Der Grund wird vor der Handlung
  gelesen (`capture`): Danach kann es die Sache, von der er abhängt, nicht mehr geben -->
<svelte:window onpointerdown={verbergen} />
<!-- svelte-ignore a11y_click_events_have_key_events (die Eingabetaste löst auf dem Knopf darin denselben Klick aus) -->
<span
  class="aktion"
  class:gesperrt={grund !== null}
  bind:this={huelle}
  onpointerenter={zeigen}
  onpointerleave={verbergen}
  onclickcapture={zeigen}
  onfocusin={fokus}
  onfocusout={verbergen}
  role="presentation"
>
  <button class="knopf {art}" type="button" aria-disabled={grund !== null} aria-describedby={grund ? id : undefined} onclick={() => { if (grund === null) onclick(); }}>
    {@render children()}
  </button>
  {#if grund}<span class="grund" {id} popover="manual" bind:this={zettel}>{grund}</span>{/if}
</span>

<style>
  .aktion {
    display: inline-block;
    vertical-align: middle;
  }
  /* Zeiger und Klick gehen an die Hülle: Der gesperrte Knopf hebt sich nicht beim Überfahren. */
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
