<!--
  Wappen des Gestüts (Gründungsurkunde, ADR 0031): ein Schild im Feld der ersten Farbe mit einer Figur in der zweiten,
  vom Programm gezeichnet (kein gemaltes Bild). Farben aus den Stilvariablen `--wappen-…`, Figuren als Pfade je Symbol.
  Ohne Wappen im Stand gilt die Vorgabe des Kerns (`WAPPEN_VORGABE`). Haken: `data-wappen`.
-->
<script lang="ts">
  import { WAPPEN_FARBEN, WAPPEN_SYMBOLE, type Wappen, type WappenFarbe, type WappenSymbol } from '@drachen/kern';

  let { wappen, groesse = '4rem', titel }: { wappen: Wappen; groesse?: string; titel?: string } = $props();

  const FARBE = {
    gold: 'var(--wappen-gold)', silber: 'var(--wappen-silber)', rot: 'var(--wappen-rot)', blau: 'var(--wappen-blau)',
    gruen: 'var(--wappen-gruen)', schwarz: 'var(--wappen-schwarz)', purpur: 'var(--wappen-purpur)',
  } as const satisfies Record<WappenFarbe, string>;

  /** Figuren im Feld (Ansicht 100 × 120, Mitte etwa bei 50, 54). */
  const FIGUR = {
    stern: 'M50 22 L58 45 L82 45 L63 59 L70 82 L50 68 L30 82 L37 59 L18 45 L42 45 Z',
    krone: 'M24 76 L20 38 L35 54 L50 30 L65 54 L80 38 L76 76 Z M24 82 H76 V90 H24 Z',
    ei: 'M50 24 C66 24 74 50 74 64 C74 80 63 90 50 90 C37 90 26 80 26 64 C26 50 34 24 50 24 Z',
    flamme: 'M50 20 C56 36 72 44 70 66 C69 82 60 90 50 90 C40 90 30 82 30 68 C30 56 38 50 42 40 C44 52 48 56 52 58 C54 48 50 34 50 20 Z',
    schwinge: 'M22 84 C24 56 40 30 78 24 C74 34 70 38 64 42 C72 42 76 44 80 46 C72 52 66 54 58 56 C66 58 70 62 72 66 C62 70 54 70 46 70 C40 76 32 82 22 84 Z',
    mond: 'M60 22 C40 26 28 42 28 58 C28 76 42 90 62 92 C48 84 42 72 42 58 C42 42 48 30 60 22 Z',
  } as const satisfies Record<WappenSymbol, string>;

  const SCHILD = 'M6 6 H94 V56 C94 90 70 108 50 116 C30 108 6 90 6 56 Z';
  const beschreibung = $derived(titel ?? `Wappen: ${WAPPEN_SYMBOLE[wappen.symbol]} in ${WAPPEN_FARBEN[wappen.figur]} auf ${WAPPEN_FARBEN[wappen.feld]}`);
</script>

<svg class="wappen-bild" viewBox="0 0 100 120" style:width={groesse} role="img" aria-label={beschreibung} data-wappen="{wappen.feld}-{wappen.figur}-{wappen.symbol}">
  <path d={SCHILD} fill={FARBE[wappen.feld]} stroke="var(--wappen-umriss)" stroke-width="3" />
  <path d={FIGUR[wappen.symbol]} fill={FARBE[wappen.figur]} stroke="var(--wappen-umriss)" stroke-width="1.6" stroke-linejoin="round" />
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
