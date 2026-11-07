<!--
  Gestüt: Übersicht über die eigenen Drachen (Platzhalter mit den Referenzdrachen).
-->
<script lang="ts">
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import Drachenkarte from '../lib/komponenten/Drachenkarte.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { BEISPIELDRACHEN } from '../lib/platzhalter.ts';
  import { formatTaler } from '../lib/format.ts';
  import { link } from '../lib/navigation.svelte.ts';
</script>

<Seitenkopf titel="Gestüt Aschenhorst" symbol="gestuet" platzhalter>
  <p>Hier leben deine Drachen. Wähle einen Drachen, um seinen Steckbrief zu sehen.</p>
</Seitenkopf>

<section aria-labelledby="kennzahlen-titel" class="kennzahlen">
  <h2 id="kennzahlen-titel" class="unsichtbar">Kennzahlen</h2>
  <dl>
    <div class="blatt eng"><dt>Drachen</dt><dd>{BEISPIELDRACHEN.length}</dd></div>
    <div class="blatt eng"><dt>Stallplätze</dt><dd>{BEISPIELDRACHEN.length} von 8</dd></div>
    <div class="blatt eng"><dt>Kasse</dt><dd>{formatTaler(1240)}</dd></div>
    <div class="blatt eng"><dt>Nächster Wettbewerb</dt><dd><a href={link('wettbewerbe')}>Dorfschau in 3 Tagen</a></dd></div>
  </dl>
</section>

<section aria-labelledby="drachen-titel">
  <h2 id="drachen-titel" class="zier"><Piktogramm name="drache" /> Deine Drachen</h2>
  <div class="raster" style:--spalte="13.5rem">
    {#each BEISPIELDRACHEN as d (d.id)}
      <Drachenkarte drache={d} href={link('drache', d.id)} />
    {/each}
  </div>
</section>

<style>
  .kennzahlen dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: var(--a4);
    margin: 0 0 var(--a6);
  }
  .kennzahlen dt {
    color: var(--tinte-leise);
    font-size: var(--groesse-klein);
  }
  .kennzahlen dd {
    margin: 0;
    font-family: var(--schrift-titel);
    font-variation-settings: 'SOFT' 100;
    font-size: 1.35rem;
    font-weight: 600;
  }
</style>
