<!--
  Prognose des Erbfolge-Abakus für ein Paar: oben die Zuchtziele des Standards der Kinder, darunter eingeklappt die
  übrigen Gene. Nur Gene, die bei beiden Eltern bekannt sind; der Rest heißt „noch unbekannt“.
-->
<script lang="ts">
  import { type Prognose, artBezeichnung, artMischung, hatGeraet, prognose } from '@drachen/kern';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { anlagenText, aussichtZeilen, ohneZuchtzieleText } from '../lib/zucht.ts';
  import { anzahl, formatAnteil } from '../lib/texte.ts';
  import Info from '../lib/komponenten/Info.svelte';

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
  const zielLoci = $derived(new Set(progn?.zuchtziele.map((z) => z.locus)));
  const uebrige = $derived(progn?.loci.filter((l) => !zielLoci.has(l.locus)) ?? []);
  const uebrigeUnbekannt = $derived(progn?.unbekannteLoci.filter((l) => !zielLoci.has(l)).length ?? 0);
</script>

{#if !abakus}
  <p class="leise klein">Erbfolge-Abakus fehlt.</p>
{:else if progn}
  <div class="prognose" data-prognose>
    <h4>Zuchtziele<Info von="zuchtziel" /></h4>
    {#if progn.zuchtziele.length === 0}
      <p class="leise">{ohneZuchtzieleText(artBezeichnung(progn.artanteile), artMischung(progn.artanteile))}</p>
    {:else}
      <p class="leise">So oft trägt ein Kind das Ideal-Gen:</p>
      <dl class="ziele">
        {#each progn.zuchtziele as z (z.locus)}
          <div data-zuchtziel={z.locus}>
            <dt><strong>{z.name}</strong> <span class="leise">Ideal: {z.idealName}</span></dt>
            <dd>
              {#if z.aussicht}
                {#each aussichtZeilen(z.aussicht) as zeile (zeile)}<span class="zeile">{zeile}</span>{/each}
                {#if z.unsicher}<span class="abzeichen">unsicher</span>{/if}
              {:else}
                <span class="leise">noch unbekannt</span>
              {/if}
            </dd>
          </div>
        {/each}
      </dl>
    {/if}
    {#if uebrige.length > 0}
      <details>
        <summary>{progn.zuchtziele.length > 0 ? anzahl(uebrige.length, 'übriges Gen', 'übrige Gene') : anzahl(uebrige.length, 'bekanntes Gen', 'bekannte Gene')}</summary>
        <ul class="loci">
          {#each uebrige as l (l.locus)}
            <li>
              <strong>{l.name}:</strong>
              {l.anlagen ? anlagenText(l.anlagen) : l.phaenotypen.map((p) => `${p.auspraegung} ${formatAnteil(p.anteil)}`).join(' · ')}
              {#if l.unsicher}<span class="abzeichen">unsicher</span>{/if}
            </li>
          {/each}
        </ul>
      </details>
    {/if}
    {#if uebrigeUnbekannt > 0}<p class="leise">{anzahl(uebrigeUnbekannt, 'weiteres Gen ist', 'weitere Gene sind')} noch unbekannt.</p>{/if}
  </div>
{/if}

<style>
  .prognose {
    font-size: var(--groesse-klein);
  }
  h4,
  .prognose p {
    margin: 0.2rem 0;
  }
  .ziele {
    margin: 0.2rem 0 0.4rem;
  }
  /* Merkmal und Ideal links, Aussicht rechts; bei Platzmangel darunter */
  .ziele > div {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    column-gap: 0.8rem;
    padding: 0.1rem 0;
  }
  dd {
    margin: 0 0 0 auto;
    text-align: right;
  }
  .zeile {
    display: block;
  }
  .loci {
    margin: 0;
    padding-left: 1.2rem;
  }
  summary {
    cursor: var(--zeiger-benutzen);
  }
</style>
