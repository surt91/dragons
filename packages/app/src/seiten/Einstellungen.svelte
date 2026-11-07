<!--
  Einstellungen: Barrierefreiheit und Komfort. Werden im Browser gespeichert.
-->
<script lang="ts">
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import { einstellungen } from '../lib/einstellungen.svelte.ts';
</script>

<Seitenkopf titel="Einstellungen" symbol="regler">
  <p>Passe das Spiel an deine Bedürfnisse an. Die Einstellungen gelten sofort.</p>
</Seitenkopf>

<form class="stapel einstellungen" onsubmit={(e) => e.preventDefault()}>
  <fieldset class="blatt">
    <legend>Minispiele</legend>
    <div class="stapel">
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.assistenz} />
        <span>
          <strong>Assistenzmodus</strong>
          <span class="erklaerung leise">
            Minispiele werden übersprungen; die Leistung zählt fest mit p = 0,5 – so viel wie bei einem
            durchschnittlichen Spieler. Hilft bei Rhythmus- oder Feinmotorik-Hürden und kostet nichts.
          </span>
        </span>
      </label>
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.ton} />
        <span>
          <strong>Taktgeräusche</strong>
          <span class="erklaerung leise">Leise Klicks im Takt der Ringvorführung. Alle Hinweise sind zusätzlich sichtbar.</span>
        </span>
      </label>
    </div>
  </fieldset>

  <fieldset class="blatt">
    <legend>Darstellung</legend>
    <div class="stapel">
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.grosseSchrift} />
        <span>
          <strong>Große Schrift</strong>
          <span class="erklaerung leise">Vergrößert alle Texte und Bedienelemente um etwa ein Fünftel.</span>
        </span>
      </label>
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.wenigBewegung} />
        <span>
          <strong>Weniger Bewegung</strong>
          <span class="erklaerung leise">
            Schaltet dekorative Animationen ab (Wippen, Wimpel, Funkeln). Gilt auch automatisch, wenn dein System
            „Bewegung reduzieren“ vorgibt.
          </span>
        </span>
      </label>
    </div>
  </fieldset>
</form>

<style>
  .einstellungen {
    max-width: 46rem;
    gap: var(--a5);
  }
  .erklaerung {
    display: block;
    font-size: var(--groesse-klein);
  }
</style>
