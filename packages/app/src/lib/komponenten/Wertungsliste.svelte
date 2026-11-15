<!--
  Rangliste in der Einheit der Disziplin (ADR 0021): Platz, Drache, Gestüt, Zeit bzw. Punkte und der Abstand zum
  Besten („+2,31 s“, „−4“). Gleichstand teilt sich den Platz (`ranglistenZeilen` im Kern). Alte Ranglisten (vor der
  direkten Wertung) zeigen ihre Wertungszahl ohne Einheit. Für Ergebnisfenster und Minispiel-Abschluss.
-->
<script lang="ts">
  import { type Disziplin, type RanglistenZeile, abstandText, ergebnisZahl, inHeutigerEinheit, wertungsName } from '@drachen/kern';
  import Info from './Info.svelte';
  import { formatEins } from '../texte.ts';

  interface Props {
    wertung: { readonly disziplin: Disziplin; readonly direkt?: boolean };
    zeilen: readonly RanglistenZeile[];
    lueckeDanach?: boolean;
  }

  let { wertung, zeilen, lueckeDanach = false }: Props = $props();
  const heutig = $derived(inHeutigerEinheit(wertung));
  const bester = $derived(zeilen[0]?.eintrag.ergebnis ?? 0);
  const zahl = (x: number): string => (heutig ? ergebnisZahl(wertung.disziplin, x) : formatEins(x));
</script>

<table class="tabelle wertungsliste" data-rangliste={wertung.disziplin}>
  <thead>
    <tr>
      <th scope="col">Platz</th><th scope="col">Drache</th><th scope="col">Gestüt</th>
      <th scope="col">{heutig ? wertungsName(wertung.disziplin) : 'Wertung'}</th>{#if heutig}<th scope="col"><span class="unsichtbar">Abstand</span></th>{/if}
    </tr>
  </thead>
  <tbody>
    {#each zeilen as z, i (i)}
      {#if z.lueckeDavor}<tr class="luecke" aria-hidden="true" data-luecke><td colspan="5">…</td></tr>{/if}
      <tr class:eigen={z.eintrag.eigen}>
        <td>{z.platz}.</td>
        <th scope="row">{z.eintrag.name}{#if z.eintrag.eigen}<span class="unsichtbar"> (dein Drache)</span>{/if}</th>
        <td>{z.eintrag.gestuet}{#if z.eintrag.gast && i === zeilen.findIndex((x) => x.eintrag.gast)}<Info von="gastgestuet" />{/if}</td>
        <td class="ziffern">{zahl(z.eintrag.ergebnis)}</td>
        {#if heutig}<td class="ziffern leise">{abstandText(wertung.disziplin, z.eintrag.ergebnis, bester) ?? ''}</td>{/if}
      </tr>
    {/each}
    {#if lueckeDanach}<tr class="luecke" aria-hidden="true" data-luecke><td colspan="5">…</td></tr>{/if}
  </tbody>
</table>

<style>
  tr.luecke td {
    text-align: center;
    opacity: 0.6;
    padding-block: 0;
  }
</style>
