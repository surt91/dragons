<!--
  Lehrjahr-Tutorial auf der Bühne: kompakte Pergament-Karte oben links. Zeigt die aktuelle Aufgabe in einem Satz,
  nutzt den Erklärungskatalog über `<Info>` und bietet Sprung, Überspringen und Beenden. Über dem Menü ruht sie: Sie läge
  auf dessen Reitern und Einträgen, und das Menü schaltet sie selbst an und ab. Ebenso, solange eine Spielbühne den Bildschirm füllt.
  Über jedem anderen Fenster klappt sie zu einem Lesezeichen am linken Rand ein, damit dessen Titel frei bleibt; ein Klick
  klappt sie aus und wieder ein. Haken: `data-tutorial-lesezeichen`.
-->
<script lang="ts">
  import Info from './Info.svelte';
  import { oberflaeche } from '../oberflaeche.svelte.ts';
  import { TUTORIAL_SCHRITTE } from '../tutorial.ts';
  import { tutorial } from '../tutorial.svelte.ts';

  const schritt = $derived(tutorial.schritt);
  const ueberFenster = $derived(oberflaeche.oben !== undefined);
  let ausgeklappt = $state(false);
  // Ohne Fenster steht die Karte ganz da; das nächste Fenster findet sie wieder eingeklappt
  $effect(() => {
    if (!ueberFenster) ausgeklappt = false;
  });

  function dorthin(): void {
    const ziel = schritt?.sprung;
    if (!ziel) return;
    // Die Karte liegt über den Fenstern: Auch dieser Weg überspringt keines, das aufhält
    oberflaeche.vomSpieler('Dorthin', () => oberflaeche.gehe(ziel));
  }
</script>

{#if tutorial.aktiv && oberflaeche.oben?.art !== 'menue' && !oberflaeche.buehneFuellt}
  <aside
    class="tutorial-karte"
    class:ueber-fenster={ueberFenster}
    class:lesezeichen={ueberFenster && !ausgeklappt}
    data-tutorial={schritt?.id ?? 'fertig'}
    data-tutorial-schritt={tutorial.nummer}
    aria-label="Lehrjahr-Tutorial"
  >
    {#if ueberFenster && !ausgeklappt}
      <button type="button" class="ausklappen tippflaeche" aria-expanded="false" title={schritt?.aufgabe ?? 'Dein Gestüt läuft.'} onclick={() => (ausgeklappt = true)} data-tutorial-lesezeichen>
        Lehrjahr{schritt ? ` ${tutorial.nummer} / ${TUTORIAL_SCHRITTE.length}` : ''}
      </button>
    {:else if schritt}
      <div class="tutorial-kopf">
        <span class="tutorial-fortschritt">Lehrjahr · {tutorial.nummer} / {TUTORIAL_SCHRITTE.length}</span>
        <strong>{schritt.titel}<Info von={schritt.info} /></strong>
      </div>
      <p class="tutorial-aufgabe">{schritt.aufgabe}</p>
      <div class="tutorial-aktionen">
        {#if schritt.sprung}
          <button type="button" class="knopf leise klein" aria-disabled={oberflaeche.sperre !== null} title={oberflaeche.sperre} onclick={dorthin} data-tutorial-dorthin>Dorthin</button>
        {/if}
        <button type="button" class="knopf leise klein" onclick={() => tutorial.ueberspringe()} data-tutorial-weiter>Überspringen</button>
        {#if ueberFenster}<button type="button" class="knopf leise klein" onclick={() => (ausgeklappt = false)}>Einklappen</button>{/if}
        <button type="button" class="knopf leise klein" onclick={() => tutorial.beende()} data-tutorial-beenden>Beenden</button>
      </div>
    {:else}
      <div class="tutorial-kopf">
        <span class="tutorial-fortschritt">Lehrjahr · abgeschlossen</span>
        <strong>Dein Gestüt läuft.</strong>
      </div>
      <div class="tutorial-aktionen">
        <button type="button" class="knopf leise klein" onclick={() => tutorial.beende()} data-tutorial-beenden>Schließen</button>
      </div>
    {/if}
  </aside>
{/if}

<style>
  .tutorial-karte {
    position: absolute;
    top: 0.75rem;
    left: 0.75rem;
    z-index: 25;
    /* schmal genug, dass im Stall das erste Namensschild frei bleibt */
    max-width: 21rem;
    padding: 0.65rem 0.85rem;
    background: var(--pergament-hell, var(--pergament));
    color: var(--tinte);
    border: 2px solid var(--rand-stark, var(--rand));
    border-radius: var(--radius, 4px);
    box-shadow: 0 4px 14px color-mix(in srgb, var(--tinte) 24%, transparent);
    display: grid;
    gap: 0.4rem;
    animation: tutorial-ein 0.18s ease-out both;
  }

  /* Lesezeichen im freien Rand neben dem Fenster */
  .lesezeichen {
    top: 4.5rem;
    left: 0;
    padding: 0;
    border-left: 0;
  }
  .ausklappen {
    padding: 0.7rem 0.3rem;
    border: 0;
    background: none;
    font: 600 0.9em/1.2 var(--schrift-titel);
    color: var(--tinte);
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    cursor: var(--zeiger-benutzen);
  }
  .ausklappen:hover {
    background: var(--wasch);
  }

  @keyframes tutorial-ein {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: none; }
  }

  :global([data-bewegung='wenig']) .tutorial-karte {
    animation: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .tutorial-karte { animation: none; }
  }

  .tutorial-kopf {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.25rem 0.6rem;
  }

  .tutorial-fortschritt {
    font-size: 0.82em;
    color: var(--tinte-leise, var(--tinte));
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .tutorial-aufgabe {
    margin: 0;
    font-size: 0.94em;
    line-height: 1.35;
  }

  .tutorial-aktionen {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-top: 0.1rem;
  }
  /* Smartphone quer (ADR 0065) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .tutorial-karte {
      top: 0.4rem;
      left: calc(var(--spalte-orte) + 0.4rem);
      max-width: 17rem;
      padding: 0.35rem 0.6rem;
      gap: 0.2rem;
    }
    /* Vor dem Fenster, das bis an den linken Rand reicht */
    .tutorial-karte.ueber-fenster {
      position: fixed;
      left: 0.4rem;
      z-index: 35;
    }
    /* Das Lesezeichen liegt waagrecht im Fensterkopf links vom Schließkreuz (Platz dafür: telefon.css) */
    .tutorial-karte.lesezeichen {
      top: 0.2rem;
      right: calc(var(--spalte-stand) + 3.4rem);
      left: auto;
      border: var(--rand);
    }
    .ausklappen {
      padding: 0.3rem 0.5rem;
      writing-mode: horizontal-tb;
      transform: none;
    }
  }
</style>
