<!--
  Rangliste in der Einheit der Disziplin (ADR 0021): Platz, Drache, Gestüt, Zeit bzw. Punkte und der Abstand zum
  Besten („+2,31 s“, „−4“). Gleichstand teilt sich den Platz (`ranglistenZeilen` im Kern).
  Für Ergebnisfenster und Minispiel-Abschluss.
  Mit `feld` (Weltsamen und Veranstaltung) steht ein Aushängeschild eines Rivalen mit Namen, Kopf und Züchter da
  (`aushaengeschildFuer`, ADR 0027); gespeichert ist der gezogene Name.
-->
<script lang="ts">
  import EigenMarke from './EigenMarke.svelte';
  import {
    type Disziplin, type RanglistenZeile, abstandText, aushaengeschildFuer, ergebnisZahl, gestuetsName, wertungsName, zuechter, zuechterName,
  } from '@drachen/kern';
  import AushaengeschildMarke from './AushaengeschildMarke.svelte';
  import Info from './Info.svelte';

  interface Props {
    wertung: { readonly disziplin: Disziplin };
    zeilen: readonly RanglistenZeile[];
    lueckeDanach?: boolean;
    /** Woher die Rangliste stammt: dann sind Aushängeschilder der Rivalen erkennbar. */
    feld?: { readonly seed: number; readonly veranstaltungId: string };
  }

  let { wertung, zeilen, lueckeDanach = false, feld }: Props = $props();
  const schilder = $derived(zeilen.map((z) => (feld ? aushaengeschildFuer(feld.seed, feld.veranstaltungId, z.eintrag) : null)));
  const bester = $derived(zeilen[0]?.eintrag.ergebnis ?? 0);
  const zahl = (x: number): string => ergebnisZahl(wertung.disziplin, x);
</script>

<table class="tabelle wertungsliste" data-rangliste={wertung.disziplin}>
  <thead>
    <tr>
      <th scope="col">Platz</th><th scope="col">Drache</th><th scope="col">Gestüt</th>
      <th scope="col">{wertungsName(wertung.disziplin)}</th><th scope="col"><span class="unsichtbar">Abstand</span></th>
    </tr>
  </thead>
  <tbody>
    {#each zeilen as z, i (i)}
      {@const schild = schilder[i]}
      {@const zu = schild ? zuechter(schild.rivale) : null}
      {#if z.lueckeDavor}<tr class="luecke" aria-hidden="true" data-luecke><td colspan="5">…</td></tr>{/if}
      <tr class:eigen={z.eintrag.eigen}>
        <td>{z.platz}.</td>
        <th scope="row">{#if z.eintrag.eigen}<EigenMarke />{/if}{#if schild}<span class="wertung-schild"><AushaengeschildMarke rivale={schild.rivale} imJahr={schild.imJahr} />{#if i === schilder.findIndex((x) => x)}<Info von="aushaengeschild" />{/if}</span>{:else}{z.eintrag.name}{/if}</th>
        <td>{gestuetsName(z.eintrag)}{#if zu}<br /><span class="klein leise">{zuechterName(zu)}</span>{/if}{#if z.eintrag.gast && i === zeilen.findIndex((x) => x.eintrag.gast)}<Info von="gastgestuet" />{/if}</td>
        <td class="ziffern">{zahl(z.eintrag.ergebnis)}</td>
        <td class="ziffern leise">{abstandText(wertung.disziplin, z.eintrag.ergebnis, bester) ?? ''}</td>
      </tr>
    {/each}
    {#if lueckeDanach}<tr class="luecke" aria-hidden="true" data-luecke><td colspan="5">…</td></tr>{/if}
  </tbody>
</table>

<style>
  .wertung-schild {
    white-space: nowrap;
  }
  tr.luecke td {
    text-align: center;
    opacity: 0.6;
    padding-block: 0;
  }
</style>
