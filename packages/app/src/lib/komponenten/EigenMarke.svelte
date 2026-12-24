<!--
  Zeigt in Ranglisten und Turnierbäumen auf die eigene Zeile: ein Zeichen vor dem Namen, damit sie auch ohne die
  Farbe der Zeile auffällt. Vorgelesen wird `text`.
-->
<script lang="ts">
  let { text = 'dein Drache' }: { text?: 'dein Drache' | 'dein Gestüt' } = $props();
</script>

<span class="eigen-marke" data-eigen-marke><span aria-hidden="true">▸&nbsp;</span><span class="unsichtbar">{text}: </span></span>

<style>
  .eigen-marke {
    color: var(--glut-tief);
  }
</style>
