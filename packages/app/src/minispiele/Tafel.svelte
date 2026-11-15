<!--
  Papptafel (ADR 0021): ein ausgeschnittenes Stück Karton auf einem Stab, wie es Richter und Zeitnehmer hochhalten.
  Prozedural aus Stilvariablen, kein gemaltes Bild. Zeigt eine Beschriftung, den Wert groß und darunter eine Zeile.
  `hoch` hebt die Tafel kurz an (neue Wertung), `stab` zeichnet den Haltestab darunter.
-->
<script lang="ts">
  interface Props {
    titel: string;
    wert: string;
    zeile?: string | null;
    /** Neue Wertung: Die Tafel wird hochgehalten. */
    hoch?: boolean;
    stab?: boolean;
    /** Ton der Tafel: hell (Karton), rot (Richter) oder grün (Bestmarke). */
    ton?: 'hell' | 'rot' | 'gruen';
    /** Prüfhaken (`data-tafel`). */
    haken?: string;
  }

  let { titel, wert, zeile = null, hoch = false, stab = false, ton = 'hell', haken }: Props = $props();
</script>

<div role="group" class="tafel-papp" class:hoch class:mit-stab={stab} data-ton={ton} data-tafel={haken} aria-label="{titel}: {wert}{zeile ? `, ${zeile}` : ''}">
  <div class="karton">
    <span class="titel">{titel}</span>
    <strong class="wert ziffern">{wert}</strong>
    {#if zeile}<span class="zeile">{zeile}</span>{/if}
  </div>
  {#if stab}<span class="stab" aria-hidden="true"></span>{/if}
</div>

<style>
  .tafel-papp {
    display: inline-grid;
    justify-items: center;
    transition: transform 0.35s var(--bewegung, ease-out);
  }
  .tafel-papp.hoch {
    transform: translateY(-0.5rem) rotate(-1.5deg);
  }
  .karton {
    display: grid;
    justify-items: center;
    gap: 0.1rem;
    min-width: 7.5rem;
    padding: var(--a2) var(--a3);
    background: var(--papier-hell);
    color: var(--tinte);
    border: var(--rand-kraeftig, 2px solid) var(--holz-tief);
    border-radius: var(--rund-klein);
    box-shadow: var(--schatten-etikett);
    /* leicht schief geschnittene Ecken wie ausgeschnittener Karton */
    clip-path: polygon(1.5% 0, 99% 2%, 100% 97%, 2% 100%, 0 3%);
  }
  .tafel-papp[data-ton='rot'] .karton {
    border-color: var(--rote-tinte);
    background: var(--glut-hauch);
  }
  .tafel-papp[data-ton='rot'] .wert {
    color: var(--rote-tinte);
  }
  .tafel-papp[data-ton='gruen'] .karton {
    background: var(--moos-hauch);
  }
  .titel {
    font-family: var(--schrift-kap);
    font-size: var(--groesse-klein);
    color: var(--tinte-leise);
  }
  .wert {
    font-family: var(--schrift-titel);
    font-size: 1.9rem;
    line-height: 1.1;
    color: var(--glut-tief);
  }
  .zeile {
    font-size: var(--groesse-klein);
  }
  .stab {
    width: 0.45rem;
    height: 2.2rem;
    margin-top: -0.15rem;
    background: var(--holz);
    border: 1px solid var(--holz-tief);
    border-radius: 0 0 var(--rund-klein) var(--rund-klein);
  }
</style>
