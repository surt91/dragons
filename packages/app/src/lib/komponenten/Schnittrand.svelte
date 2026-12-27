<!--
  Unteres Ende eines scrollenden Bereichs (schnittkante.ts), steht im Baum direkt hinter ihm: je Spalte Papier über dem
  Anfang der nächsten Zeile oder ein Verlauf ins Papier, darunter der Hinweis „weiter unten ▾“. Haken: `data-abdeckung`
  (`papier` oder `verlauf`), `data-mehr-hinweis`.
-->
<script lang="ts">
  import type { Schnittzustand } from './schnittkante.ts';

  let { zustand }: { zustand: Schnittzustand } = $props();
</script>

<div class="schnitt-abdeckung" aria-hidden="true">
  {#each zustand.abdeckung as d, i (i)}
    {#if d.hoehe === 'verlauf'}
      <span class="verlauf" style:left="{d.links}px" style:bottom="{d.unten}px" style:width="{d.breite}px" data-abdeckung="verlauf"></span>
    {:else if d.hoehe > 0}
      <span style:left="{d.links}px" style:bottom="{d.unten}px" style:width="{d.breite}px" style:height="{d.hoehe}px" data-abdeckung="papier"></span>
    {/if}
  {/each}
</div>
{#if zustand.ueberlauf}<div class="mehr-hinweis" class:sichtbar={zustand.mehrUnten} data-mehr-hinweis={zustand.mehrUnten ? 'sichtbar' : 'verborgen'} aria-hidden="true">weiter unten ▾</div>{/if}
