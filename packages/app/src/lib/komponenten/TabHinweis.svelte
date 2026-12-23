<!--
  Sperre, wenn das Spiel in einem anderen Tab weitergeht (lib/tabwache.ts): Dieser Tab speichert nicht mehr. „Hier
  weiterspielen“ lädt die Seite neu, also den neuesten Stand, und übernimmt das Speichern.
-->
<script lang="ts">
  import Piktogramm from './Piktogramm.svelte';

  let dialog = $state<HTMLDialogElement | null>(null);
  // `showModal` legt den Dialog über alles und macht den Rest der Seite unbedienbar
  $effect(() => dialog?.showModal());
</script>

<dialog class="blatt tabhinweis" bind:this={dialog} oncancel={(e) => e.preventDefault()} aria-labelledby="tabhinweis-titel" data-tab-gesperrt>
  <h2 id="tabhinweis-titel">Dein Gestüt ist in einem anderen Tab offen</h2>
  <p>Dort geht es weiter. Dieser Tab speichert nichts mehr.</p>
  <button class="knopf" type="button" onclick={() => location.reload()}><Piktogramm name="start" /> Hier weiterspielen</button>
</dialog>

<style>
  .tabhinweis {
    max-width: 32rem;
    margin: auto;
    padding: var(--a5);
    border: 0;
    color: var(--tinte);
  }
  .tabhinweis::backdrop {
    background: rgb(30 20 10 / 0.6);
  }
</style>
