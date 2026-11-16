<!--
  Wappen des Gestüts (Gründungsurkunde, ADR 0031): ein Schild im Feld der ersten Farbe mit einer Figur in der zweiten,
  vom Programm gezeichnet (kein gemaltes Bild). Farben und Figuren aus `lib/wappen.ts` (Werte als `--wappen-…`).
  Heben sich Figur und Feld zu wenig voneinander ab, bekommt die Figur von selbst einen Rand (`figurRand`).
  Ohne Wappen im Stand gilt die Vorgabe des Kerns (`WAPPEN_VORGABE`). Haken: `data-wappen`, `data-wappen-rand`.
-->
<script lang="ts">
  import type { Wappen } from '@drachen/kern';
  import { SCHILD, WAPPEN_FIGUREN, figurRand, wappenFarbe, wappenText } from '../wappen.ts';

  let { wappen, groesse = '4rem', titel }: { wappen: Wappen; groesse?: string; titel?: string } = $props();

  /** Rand der Figur je Fall: Farbe und Breite unter dem gewöhnlichen Umriss. */
  const RAND = {
    hell: { farbe: 'var(--wappen-lichtrand)', breite: 5 },
    dunkel: { farbe: 'var(--wappen-umriss)', breite: 3.6 },
  } as const satisfies Record<NonNullable<ReturnType<typeof figurRand>>, { farbe: string; breite: number }>;

  const figur = $derived(WAPPEN_FIGUREN[wappen.symbol]);
  const rand = $derived(figurRand(wappen));
  const beschreibung = $derived(titel ?? wappenText(wappen));
</script>

<svg class="wappen-bild" viewBox="0 0 100 120" style:width={groesse} role="img" aria-label={beschreibung}
  data-wappen="{wappen.feld}-{wappen.figur}-{wappen.symbol}" data-wappen-rand={rand ?? undefined}>
  <path d={SCHILD} fill={wappenFarbe(wappen.feld)} stroke="var(--wappen-umriss)" stroke-width="3" />
  {#if rand}
    <path d={figur.d} fill="none" stroke={RAND[rand].farbe} stroke-width={RAND[rand].breite} stroke-linejoin="round" />
  {/if}
  <path d={figur.d} fill-rule={figur.regel} fill={wappenFarbe(wappen.figur)} stroke="var(--wappen-umriss)" stroke-width="1.6" stroke-linejoin="round" />
  <path d="M10 10 H90 V56 C90 86 68 103 50 111" fill="none" stroke="var(--papier-hell)" stroke-opacity="0.35" stroke-width="1.5" />
</svg>

<style>
  .wappen-bild {
    display: inline-block;
    flex: none;
    height: auto;
    filter: drop-shadow(0 1px 1.5px rgb(40 25 10 / 0.35));
  }
</style>
