<!--
  Urkundenblatt im Stil „Zuchtbuch“: Doppelrahmen in Tinte, große Überschrift in roten Kapitälchen (ohne „ß“),
  Aussteller kursiv, Zierstrich mit Blattzeichen, mittig gesetzter Text und das Wachssiegel unten rechts auf dem Rahmen
  (rot für Verband und Festkomitee, gold für Ehrungen des Verbands, `hof` für das Königshaus; ein eigenes Siegel über
  `siegel`, etwa das des Gestüts auf der Gründungsurkunde). Für Sieger- und Ehrenurkunden in der Post und für anerkannte Farbschläge. Ruhiger Satz, keine Lineatur.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import GestuetSiegel from './GestuetSiegel.svelte';
  import Siegel from './Siegel.svelte';
  import { HOF_SIEGEL } from './siegel.ts';
  import { kapKlasse } from './kapitaelchen.ts';

  let { titel = 'Urkunde', aussteller, farbe = 'rot', siegel, children }: {
    titel?: string; aussteller?: string; farbe?: 'rot' | 'gold' | 'hof';
    /** Ein anderes Siegel als das des Verbands (Breite 4,6 rem). */
    siegel?: Snippet<[string]>;
    children: Snippet;
  } = $props();
</script>

<div class="urkunde" role="group" aria-label={titel}>
  <p class="ueberschrift {kapKlasse(titel)}">{titel}</p>
  {#if aussteller}<p class="aussteller">{aussteller}</p>{/if}
  <div class="schmuck" aria-hidden="true">❦</div>
  <div class="inhalt">{@render children()}</div>
  <div class="siegelplatz" data-siegel>{#if siegel}{@render siegel('4.6rem')}{:else if farbe === 'hof'}<GestuetSiegel wappen={HOF_SIEGEL} groesse="4.6rem" />{:else}<Siegel {farbe} groesse="4.6rem" />{/if}</div>
</div>

<style>
  .urkunde {
    position: relative;
    margin: 0.3rem auto 1.1rem;
    padding: 1.3rem 2.4rem 2.4rem;
    max-width: 38rem;
    text-align: center;
    color: var(--tinte);
    background: rgb(255 250 234 / 0.35);
    border: 3px double rgb(42 31 22 / 0.6);
    outline: 1px solid rgb(42 31 22 / 0.35);
    outline-offset: -9px;
  }
  .ueberschrift {
    margin: 0 auto;
    font: 400 2.1rem/1.1 var(--schrift-titel);
    letter-spacing: 0.08em;
    color: var(--rote-tinte);
  }
  .ueberschrift.kap {
    font-family: var(--schrift-kap);
  }
  .aussteller {
    margin: 0.2rem auto 0;
    font-style: italic;
    color: var(--tinte-leise);
  }
  .schmuck {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 10rem;
    margin: 0.35rem auto 0.55rem;
    color: var(--rote-tinte);
    font-size: 1.1em;
    line-height: 1;
  }
  .schmuck::before,
  .schmuck::after {
    content: '';
    flex: 1;
    border-top: 1px solid rgb(163 48 31 / 0.7);
  }
  .inhalt :global(p) {
    margin: 0.4rem auto;
    max-width: 46ch;
    line-height: 1.5;
  }
  .inhalt :global(.gross) {
    font: 400 1.4rem/1.3 var(--schrift-titel);
  }
  .siegelplatz {
    position: absolute;
    right: 1.2rem;
    bottom: -0.7rem;
    transform: rotate(6deg);
  }
  /* Smartphone quer (ADR 0065) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .urkunde {
      padding: 0.8rem 1rem 0.9rem;
    }
    /* Unter dem Text statt auf der Ecke: In der schmalen Urkunde läge es auf den letzten Zeilen */
    .siegelplatz {
      position: static;
      width: fit-content;
      margin: 0.4rem auto 0;
    }
    .ueberschrift {
      font-size: 1.3rem;
      letter-spacing: 0.04em;
    }
  }
</style>
