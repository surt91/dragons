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
    /* über der Leiste, damit „Weiter“ frei bleibt */
    bottom: 5.5rem;
    z-index: 20;
    display: grid;
    gap: var(--a2);
    width: min(26rem, calc(100vw - 2rem));
    /* Die Zettel liegen oft über dem Fuß eines Fensters („Plan bestätigen“, „Starts austragen“): Klicks gehen durch
       sie hindurch, nur das Kreuz zum Schließen fängt sie. */
    pointer-events: none;
  }
  /* Meldung: Notizzettel am Rand, links eine Tintenlinie in der Farbe der Art (Farbe trägt nie allein: Zeichen und
     bei Fehlern der fette Satz „Das geht gerade nicht.“) */
  .meldung {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: var(--a3);
    align-items: start;
    padding: var(--a3) var(--a3) var(--a3) var(--a4);
    border-radius: 0;
    background: var(--papier-hell) var(--koernung);
    border: 0;
    border-left: 4px double var(--see);
    box-shadow: 0 1px 2px rgb(40 25 10 / 0.45), 0 6px 14px rgb(40 25 10 / 0.3);
    transform: rotate(-0.4deg);
  }
  .meldung p {
    margin: 0;
  }
  .meldung > :global(svg) {
    color: var(--see);
    margin-top: 0.2rem;
  }
  .meldung.fehler {
    border-left-color: var(--fehler);
    background-color: #fbefe6;
  }
  .meldung.fehler > :global(svg) {
    color: var(--fehler);
  }
  .meldung.erfolg {
    border-left-color: var(--moos);
  }
  .meldung.erfolg > :global(svg) {
    color: var(--moos);
  }
  .schliessen {
    pointer-events: auto;
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border: 0;
    border-radius: 50%;
    background: transparent;
    box-shadow: inset 0 0 0 1.5px rgb(42 31 22 / 0.5);
    cursor: var(--zeiger-benutzen);
  }
  .schliessen:hover {
    box-shadow: inset 0 0 0 1.5px var(--rote-tinte);
    color: var(--rote-tinte);
  }
</style>
