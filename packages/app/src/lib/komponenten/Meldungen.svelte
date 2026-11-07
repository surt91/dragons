<!--
  Meldungen: Rückmeldungen zu Aktionen (Erfolg, Hinweis, Fehler). Fehler werden als „alert“
  vorgelesen und bleiben, bis sie geschlossen werden.
-->
<script lang="ts">
  import Piktogramm from './Piktogramm.svelte';
  import { spiel } from '../spiel.svelte.ts';
</script>

<div class="meldungen" aria-live="polite">
  {#each spiel.meldungen as m (m.id)}
    <div class="meldung {m.art}" role={m.art === 'fehler' ? 'alert' : 'status'}>
      <Piktogramm name={m.art === 'fehler' ? 'warnung' : m.art === 'erfolg' ? 'haken' : 'info'} />
      <p>
        {#if m.art === 'fehler'}<strong>Das geht gerade nicht.</strong>{/if}
        {m.text}
      </p>
      <button type="button" class="schliessen" onclick={() => spiel.entferneMeldung(m.id)} aria-label="Meldung schließen">
        <Piktogramm name="kreuz" />
      </button>
    </div>
  {/each}
</div>

<style>
  .meldungen {
    position: fixed;
    right: var(--a4);
    /* über der Leiste, damit „Woche beenden“ frei bleibt */
    bottom: 5.5rem;
    z-index: 20;
    display: grid;
    gap: var(--a2);
    width: min(26rem, calc(100vw - 2rem));
  }
  .meldung {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: var(--a3);
    align-items: start;
    padding: var(--a3) var(--a4);
    border-radius: var(--rund);
    background: var(--papier-hell);
    border: 2px solid var(--see);
    box-shadow: var(--schatten-hoch);
  }
  .meldung p {
    margin: 0;
  }
  .meldung.fehler {
    border-color: var(--fehler);
    background: #fdf1ec;
  }
  .meldung.fehler > :global(svg) {
    color: var(--fehler);
  }
  .meldung.erfolg {
    border-color: var(--moos);
  }
  .meldung.erfolg > :global(svg) {
    color: var(--moos);
  }
  .schliessen {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border: 0;
    border-radius: var(--rund-klein);
    background: transparent;
    cursor: pointer;
  }
  .schliessen:hover {
    background: rgb(90 62 30 / 0.1);
  }
</style>
