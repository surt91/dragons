<!--
  Kleines Bild einer Ansage für den Spickzettel: die Figur des Gegners (gespiegelt, wie im Ring) in der Haltung des
  groben Zeichens, auf Wunsch mit dem feinen Zeichen. Ohne Figur (keine Grafik) bleibt das Bild leer; der Name daneben
  trägt die Bedeutung.
-->
<script lang="ts">
  import type { FeinesZeichen, Zeichen } from '@drachen/kern';
  import type { Kampffigur } from './figur.ts';

  interface Props {
    figur: Kampffigur | null;
    zeichen: Zeichen | null;
    fein?: FeinesZeichen | null;
    /** Breite in CSS-Pixeln (Höhe im Verhältnis der Figur). */
    breite?: number;
  }

  let { figur, zeichen, fein = null, breite = 96 }: Props = $props();
  let leinwand = $state<HTMLCanvasElement | null>(null);
  const hoehe = $derived(figur ? Math.round((breite * figur.rahmen.hoehe) / figur.rahmen.breite) : Math.round(breite * 0.6));

  $effect(() => {
    const c = leinwand;
    const f = figur;
    if (!c || !f) return;
    const dichte = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
    c.width = Math.round(breite * dichte);
    c.height = Math.round(hoehe * dichte);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const r = f.rahmen;
    const s = (breite * dichte) / r.breite;
    ctx.clearRect(0, 0, c.width, c.height);
    // gespiegelt wie im Ring, der Bodenpunkt an seiner Stelle im Rahmen
    ctx.setTransform(-s, 0, 0, s, c.width + r.x * s, -r.y * s);
    const wunsch = zeichen ? { art: 'ansage', zeichen, fein } as const : { art: 'bereit' } as const;
    f.zeichne(ctx, wunsch, 1.5, [], 'gegner', null);
  });
</script>

<canvas class="kampf-zeichenbild" bind:this={leinwand} style:width="{breite}px" style:height="{hoehe}px" aria-hidden="true"></canvas>

<style>
  .kampf-zeichenbild {
    display: block;
    border-radius: var(--rund);
    background: var(--leinwand-grund);
  }
</style>
