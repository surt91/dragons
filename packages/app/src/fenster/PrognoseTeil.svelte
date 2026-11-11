<!-- Prognose des Erbfolge-Abakus für ein Paar: nur Gene, die bei beiden Eltern bekannt sind. -->
<script lang="ts">
  import { type Prognose, hatGeraet, prognose } from '@drachen/kern';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { formatAnteil } from '../lib/texte.ts';

  interface Props {
    mutterId: string | undefined;
    vaterId: string | undefined;
  }

  let { mutterId, vaterId }: Props = $props();
  const abakus = $derived(hatGeraet(spiel.stand, 'erbfolgeAbakus'));
  const progn = $derived.by((): Prognose | null => {
    if (!abakus || !mutterId || !vaterId) return null;
    try {
      return prognose(spiel.stand, mutterId, vaterId);
    } catch {
      return null;
    }
  });
</script>

{#if !abakus}
  <p class="leise klein">Erbfolge-Abakus fehlt.</p>
{:else if progn}
  {#if progn.loci.length === 0}
    <p class="leise klein">Noch kein Gen beider Eltern bekannt.</p>
  {:else}
    <ul class="loci">
      {#each progn.loci as l (l.locus)}
        <li>
          <strong>{l.name}:</strong>
          {l.phaenotypen.map((p) => `${p.auspraegung} ${formatAnteil(p.anteil)}`).join(' · ') || l.genotypen.map((g) => `${g.genotyp} ${formatAnteil(g.anteil)}`).join(' · ')}
          {#if l.unsicher}<span class="abzeichen">unsicher</span>{/if}
        </li>
      {/each}
    </ul>
  {/if}
  <p class="leise klein">{progn.unbekannteLoci.length} weitere Gene sind noch unbekannt.</p>
{/if}

<style>
  .loci {
    margin: 0;
    padding-left: 1.2rem;
  }
</style>
