<!--
  Wachssiegel des eigenen Gestüts (ADR 0031, Nachtrag 2026-11-17): gemaltes Wachs mit der Figur des Wappens und zwei
  Bänder, beide neutral grau gemalt und hier über einen SVG-Filter getönt – das Wachs und das linke Band in der
  Feldfarbe, das rechte Band in der Figurenfarbe. Glanz, Schatten und Tintenlinien des Bildes bleiben erhalten.
  Dateien und Maße: `siegel.ts`. Haken: `data-gestuet-siegel` (Feld-Figur-Symbol).
-->
<script lang="ts">
  import type { Wappen } from '@drachen/kern';
  import { EIGENE_BAENDER_HOEHE, EIGENE_BREITE, eigeneBaenderUrl, eigenesWachsUrl } from './siegel.ts';
  import { wappenFarbe } from '../wappen.ts';

  let { wappen, groesse = '5rem', baender = true }: { wappen: Wappen; groesse?: string; baender?: boolean } = $props();

  const id = $props.id();
  /** Breite der Bilder; das Wachs füllt das obere Quadrat. */
  const B = EIGENE_BREITE;
  const hoehe = $derived(baender ? EIGENE_BAENDER_HOEHE : B);
  /**
   * Tönung je Pixel (sRGB, 0–1): k1·Bild·Farbe + k2·Bild + k3·Farbe + k4. Der mittlere Grauton des Wachses (≈ 0,84)
   * ergibt etwa die Farbe; hellere Stellen werden heller, Tinte und Schatten dunkler – auch bei dunklem Wachs.
   */
  const TOENUNG = { k1: 0.75, k2: 0.75, k3: 0.3, k4: -0.55 } as const;
</script>

{#snippet toenung(name: string, farbe: string)}
  <filter id="{id}-{name}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1">
    <feFlood style:flood-color={farbe} result="farbe" />
    <feComposite in="SourceGraphic" in2="farbe" operator="arithmetic" k1={TOENUNG.k1} k2={TOENUNG.k2} k3={TOENUNG.k3} k4={TOENUNG.k4} />
    <feComposite in2="SourceAlpha" operator="in" />
  </filter>
{/snippet}

<svg class="gestuet-siegel" viewBox="0 0 {B} {hoehe}" style:width={groesse} aria-hidden="true"
  data-gestuet-siegel="{wappen.feld}-{wappen.figur}-{wappen.symbol}">
  <defs>
    {@render toenung('feld', wappenFarbe(wappen.feld))}
    {@render toenung('figur', wappenFarbe(wappen.figur))}
    <clipPath id="{id}-links"><rect width={B / 2} height={EIGENE_BAENDER_HOEHE} /></clipPath>
    <clipPath id="{id}-rechts"><rect x={B / 2} width={B / 2} height={EIGENE_BAENDER_HOEHE} /></clipPath>
  </defs>
  {#if baender}
    <image href={eigeneBaenderUrl()} width={B} height={EIGENE_BAENDER_HOEHE} clip-path="url(#{id}-links)" filter="url(#{id}-feld)" />
    <image href={eigeneBaenderUrl()} width={B} height={EIGENE_BAENDER_HOEHE} clip-path="url(#{id}-rechts)" filter="url(#{id}-figur)" />
  {/if}
  <image href={eigenesWachsUrl(wappen.symbol)} width={B} height={B} filter="url(#{id}-feld)" />
</svg>

<style>
  .gestuet-siegel {
    display: block;
    flex: none;
    height: auto;
    filter: drop-shadow(0 1px 1.5px rgb(40 10 0 / 0.4));
  }
</style>
