<!--
  Ein mögliches Kind aus der Nachwuchs-Vorschau des Erbfolge-Abakus: gezeichnet aus den Genen, die bei beiden Eltern
  bekannt sind. Bereiche mit unbekannten Genen zeigt das Bild wie beim typischen Vertreter der Art – dort steht ein
  Fragezeichen mit dem Namen des Bereichs; ist die Farbe unbekannt, erscheint das Bild zusätzlich entfärbt.
-->
<script lang="ts">
  import type { Aussehen, VorschauBereich } from '@drachen/kern';
  import DrachenBild from './DrachenBild.svelte';

  interface Props {
    aussehen: Aussehen;
    unbekannt: readonly VorschauBereich[];
    alt: string;
    breite?: number;
    hoehe?: number;
  }

  let { aussehen, unbekannt, alt, breite = 220, hoehe = 142 }: Props = $props();

  /** Lage der Fragezeichen im Bild (Anteile; der Drache schaut nach rechts) und ihr Name. */
  const MARKEN: Readonly<Record<VorschauBereich, { x: number; y: number; name: string }>> = {
    kopf: { x: 0.8, y: 0.3, name: 'Kopf' },
    fluegel: { x: 0.5, y: 0.14, name: 'Flügel' },
    koerper: { x: 0.52, y: 0.7, name: 'Körper' },
    muster: { x: 0.3, y: 0.52, name: 'Muster' },
    farbe: { x: 0.14, y: 0.86, name: 'Farbe' },
  };
  const farbeUnbekannt = $derived(unbekannt.includes('farbe'));
</script>

<figure class="vorschau" class:entfaerbt={farbeUnbekannt} style:--breite="{breite}px">
  <DrachenBild {aussehen} {alt} {breite} {hoehe} grund="keiner" />
  {#each unbekannt as b (b)}
    <span class="marke" style:left="{MARKEN[b].x * 100}%" style:top="{MARKEN[b].y * 100}%"><b aria-hidden="true">?</b> {MARKEN[b].name}</span>
  {/each}
</figure>

<style>
  .vorschau {
    position: relative;
    margin: 0;
    width: var(--breite);
    max-width: 100%;
  }
  .entfaerbt :global(img) {
    filter: grayscale(1) sepia(0.25) contrast(0.9);
  }
  .marke {
    position: absolute;
    z-index: 2;
    transform: translate(-50%, -50%);
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    padding: 0 0.35rem 0 0.15rem;
    border-radius: 999px;
    background: rgb(255 248 228 / 0.92);
    border: 1px solid var(--gold-tief);
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--tinte);
    white-space: nowrap;
    pointer-events: none;
  }
  .marke b {
    display: inline-grid;
    place-items: center;
    width: 1.05rem;
    height: 1.05rem;
    border-radius: 50%;
    background: var(--gold-tief);
    color: #fff8e4;
    font-size: 0.75rem;
  }
</style>
