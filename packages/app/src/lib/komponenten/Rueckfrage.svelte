<!--
  Rückfrage in einem Fenster: Frage, ein Satz zur Folge und die Knöpfe als Inhalt. Rot ist höchstens der Knopf für die
  Haupthandlung, der andere ist `leise`. Wer die Frage stellt, setzt den Fokus.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    frage: string;
    /** Was geschieht, wenn man es tut. */
    text: string;
    children: Snippet;
  }
  let { frage, text, children }: Props = $props();
  const id = $props.id();
</script>

<div class="rueckfrage" role="alertdialog" aria-labelledby="{id}-frage" aria-describedby="{id}-text">
  <div>
    <strong id="{id}-frage">{frage}</strong>
    <p class="klein" id="{id}-text">{text}</p>
  </div>
  <div class="reihe">{@render children()}</div>
</div>

<style>
  .rueckfrage {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--a2) var(--a4);
    margin-top: var(--a2);
    padding: var(--a2) var(--a3);
    border: var(--rand);
    background: var(--papier-hell);
  }
  .rueckfrage p {
    margin: 0;
  }
</style>
