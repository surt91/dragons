<!--
  Zucht: Verpaarung zweier Drachen (Platzhalter, keine Spiellogik).
-->
<script lang="ts">
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { BEISPIELDRACHEN } from '../lib/platzhalter.ts';

  const weibchen = BEISPIELDRACHEN.filter((d) => d.geschlecht === 'weiblich');
  const maennchen = BEISPIELDRACHEN.filter((d) => d.geschlecht === 'männlich');
  let mutterId = $state(weibchen[0]!.id);
  let vaterId = $state(maennchen[0]!.id);
  const mutter = $derived(weibchen.find((d) => d.id === mutterId)!);
  const vater = $derived(maennchen.find((d) => d.id === vaterId)!);
</script>

<Seitenkopf titel="Zucht" symbol="ei" platzhalter>
  <p>Wähle zwei Elterntiere. Prognose, Brut und Gelege folgen mit der Spielzustand-API.</p>
</Seitenkopf>

<div class="paar">
  <section class="blatt elter" aria-labelledby="mutter-titel">
    <h2 id="mutter-titel">Mutter</h2>
    <label class="feld">
      <span class="unsichtbar">Mutter wählen</span>
      <select bind:value={mutterId}>
        {#each weibchen as d (d.id)}<option value={d.id}>{d.name} ({d.artName})</option>{/each}
      </select>
    </label>
    <DrachenBild aussehen={mutter.aussehen} alt="{mutter.name}, {mutter.artName}" groesse="mittel" />
  </section>

  <div class="mal" aria-hidden="true">×</div>

  <section class="blatt elter" aria-labelledby="vater-titel">
    <h2 id="vater-titel">Vater</h2>
    <label class="feld">
      <span class="unsichtbar">Vater wählen</span>
      <select bind:value={vaterId}>
        {#each maennchen as d (d.id)}<option value={d.id}>{d.name} ({d.artName})</option>{/each}
      </select>
    </label>
    <DrachenBild aussehen={vater.aussehen} alt="{vater.name}, {vater.artName}" groesse="mittel" />
  </section>
</div>

<section class="blatt pergament gelege" aria-labelledby="gelege-titel">
  <h2 id="gelege-titel" class="zier">Erwartetes Gelege</h2>
  <div class="eier" aria-hidden="true">
    {#each [0, 1, 2, 3] as i (i)}<span class="ei" style:--dreh="{(i - 1.5) * 6}deg">?</span>{/each}
  </div>
  <p>Ohne Erbfolge-Abakus bleibt die Prognose ein Rätsel. Die Verpaarung selbst rechnet später der Kern.</p>
  <button class="knopf" type="button" disabled aria-describedby="verpaaren-hinweis">
    <Piktogramm name="herz" /> Verpaaren
  </button>
  <span id="verpaaren-hinweis" class="leise klein">Noch nicht verfügbar.</span>
</section>

<style>
  .paar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    gap: var(--a4);
    align-items: center;
    margin-bottom: var(--a5);
  }
  @media (max-width: 760px) {
    .paar {
      grid-template-columns: 1fr;
    }
  }
  .elter {
    display: grid;
    gap: var(--a3);
    justify-items: center;
  }
  .elter h2 {
    margin: 0;
  }
  .mal {
    font-family: var(--schrift-titel);
    font-size: 3rem;
    color: var(--glut);
    text-align: center;
  }
  .gelege {
    display: grid;
    gap: var(--a3);
    justify-items: start;
  }
  .gelege h2 {
    justify-self: stretch;
  }
  .eier {
    display: flex;
    gap: var(--a4);
  }
  .ei {
    display: grid;
    place-items: center;
    width: 3.6rem;
    height: 4.6rem;
    border-radius: 50% 50% 46% 46% / 60% 60% 40% 40%;
    background: linear-gradient(160deg, var(--papier-hell), var(--pergament-tief));
    box-shadow: inset -5px -8px 0 rgb(140 100 50 / 0.18), var(--schatten);
    font-family: var(--schrift-titel);
    font-size: 1.6rem;
    color: var(--tinte-leise);
    transform: rotate(var(--dreh));
  }
</style>
