<!--
  Unteres Ende eines scrollenden Bereichs (bildlauf.ts), steht im Baum direkt hinter ihm: Solange unten noch Inhalt
  folgt, blendet er über die ganze Breite ins Papier aus, darunter steht „weiter unten ▾“. Haken: `data-schnittverlauf`,
  `data-mehr-hinweis`.
-->
<script lang="ts">
  import type { Bildlauf } from './bildlauf.ts';

  let { bildlauf }: { bildlauf: Bildlauf } = $props();
</script>

{#if bildlauf.ueberlauf}
  <div class="schnitt-verlauf" class:sichtbar={bildlauf.mehrUnten} class:bis-zum-rand={bildlauf.leisteDarueber} style:bottom="{bildlauf.leiste}px" aria-hidden="true" data-schnittverlauf></div>
  <div class="mehr-hinweis" class:sichtbar={bildlauf.mehrUnten} data-mehr-hinweis={bildlauf.mehrUnten ? 'sichtbar' : 'verborgen'} aria-hidden="true">weiter unten ▾</div>
{/if}
