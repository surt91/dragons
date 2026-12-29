<!--
  Bekannte Gene eines Tiers als kompakte Liste in zwei Spalten („Grundton: Bernstein / Zitrin“), optional einklappbar
  (Briefe). Nur, was `sichtbareInfo(...).genotyp` liefert.
-->
<script lang="ts">
  import type { BekannterGenotyp, LocusId } from '@drachen/kern';
  import Info from './Info.svelte';
  import { genZusatz } from '../katalog.ts';
  import { anzahl, genKurz, locusName } from '../texte.ts';

  interface Props {
    gene: readonly (readonly [LocusId, BekannterGenotyp])[];
    /** Einklappbar mit Zusammenfassung (geschlossen). */
    klappbar?: boolean;
  }

  let { gene, klappbar = false }: Props = $props();
</script>

{#snippet liste()}
  <ul class="gene">
    {#each gene as [l, g] (l)}
      {@const zusatz = genZusatz(l, g)}
      <li><span class="locus">{locusName(l)}:</span> {genKurz(l, g)}{g.sicherheit < 1 ? ' (erschlossen)' : ''}{#if zusatz} – {zusatz.text}{#if zusatz.info}<Info von={zusatz.info} />{/if}{/if}</li>
    {/each}
  </ul>
{/snippet}

{#if gene.length === 0}
  <span class="leise">noch keines bekannt</span>
{:else if klappbar}
  <details>
    <summary>{anzahl(gene.length, 'Gen', 'Gene')} bekannt – ansehen</summary>
    {@render liste()}
  </details>
{:else}
  {@render liste()}
{/if}

<style>
  .gene {
    list-style: none;
    margin: 0.2rem 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(14rem, 100%), 1fr));
    gap: 0.1rem 1rem;
  }
  .locus {
    color: var(--tinte-leise);
  }
  summary {
    cursor: var(--zeiger-benutzen);
  }
</style>
