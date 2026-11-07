<!--
  Markt: Angebote anderer Züchter (Platzhalter).
-->
<script lang="ts">
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import Drachenkarte from '../lib/komponenten/Drachenkarte.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { BEISPIELDRACHEN } from '../lib/platzhalter.ts';
  import { formatTaler } from '../lib/format.ts';

  const angebote = BEISPIELDRACHEN.map((d, i) => ({
    drache: { ...d, name: ['Ascheflocke', 'Dornwind', 'Sternstaub', 'Grollbrocken', 'Nebelband'][i] ?? d.name },
    preis: [820, 1150, 640, 480, 1390][i] ?? 500,
    zuechter: ['Gestüt Rabenfels', 'Hof Quellgrund', 'Züchterin Imme', 'Steinbruch-Zucht', 'Wolkenhof'][i] ?? 'unbekannt',
  }));
</script>

<Seitenkopf titel="Markt" symbol="waage" platzhalter>
  <p>Drachen anderer Züchter. Preise schwanken mit Mode und Ruf.</p>
</Seitenkopf>

<div class="raster" style:--spalte="17rem">
  {#each angebote as a (a.drache.id)}
    <Drachenkarte drache={a.drache}>
      <p class="leise klein">von {a.zuechter}</p>
      <p class="preis">
        <strong class="ziffern">{formatTaler(a.preis)}</strong>
        <button class="knopf klein" type="button" disabled><Piktogramm name="waage" /> Kaufen</button>
      </p>
    </Drachenkarte>
  {/each}
</div>

<style>
  .preis {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--a3);
    margin-top: var(--a2) !important;
  }
  .preis strong {
    font-family: var(--schrift-titel);
    font-variation-settings: 'SOFT' 100;
    font-size: 1.2rem;
  }
</style>
