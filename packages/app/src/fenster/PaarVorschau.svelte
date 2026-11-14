<!--
  Verpaarungsvorschau eines Paares (Paarungsbuch, Deckkatalog): Verwandtschaft der Arten, Chance auf ein Gelege,
  Eier je Gelege, Inzucht der Jungen (in Zahl und Wort), Partner und Deckgebühr – aus `verpaarungsvorschau`.
-->
<script lang="ts">
  import type { Verpaarungsvorschau } from '@drachen/kern';
  import { formatAnteil, formatGold } from '../lib/texte.ts';
  import { inzuchtStufe } from '../lib/zucht.ts';
  import Info from '../lib/komponenten/Info.svelte';

  let { vorschau }: { vorschau: Verpaarungsvorschau } = $props();
  const KREUZUNG: Record<string, string> = { gleich: 'gleiche Art', nah: 'nah verwandt', mittel: 'mittel verwandt', fern: 'fern verwandt', ritual: 'nur mit Ritual' };
  const PARTNER = { eigen: 'eigenes Männchen', rueckdeckung: 'Rückdeckung', deckrued: 'Deckrüde' } as const;
  const iz = $derived(inzuchtStufe(vorschau.inzucht));
</script>

<dl class="vorschau">
  <div><dt>Verwandtschaft<Info von="kreuzbarkeit" /></dt><dd>{KREUZUNG[vorschau.kreuzbarkeit.stufe] ?? vorschau.kreuzbarkeit.stufe}{vorschau.kreuzbarkeit.elementGegensatz ? ', gegensätzliche Elemente' : ''}</dd></div>
  <div><dt>Chance auf ein Gelege</dt><dd>{formatAnteil(vorschau.gelegeChance)}</dd></div>
  <div><dt>Eier je Gelege</dt><dd>{vorschau.eier.min === vorschau.eier.max ? vorschau.eier.min : `${vorschau.eier.min}–${vorschau.eier.max}`}</dd></div>
  <div class:warnung={iz.stufe === 'hoch' || iz.stufe === 'sehrHoch'}><dt>Inzucht der Jungen<Info von="inzucht" /></dt><dd>{formatAnteil(vorschau.inzucht)}, {iz.text}</dd></div>
  <div><dt>Partner</dt><dd>{vorschau.partner ? PARTNER[vorschau.partner] : '–'}{vorschau.gebuehr > 0 ? ` · ${formatGold(vorschau.gebuehr)} bei Gelege` : ''}</dd></div>
</dl>

<style>
  .vorschau {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
    gap: 0.4rem;
    margin: 0.5rem 0;
  }
  .vorschau div {
    padding: 0.25rem 0.6rem 0.3rem;
    border-radius: var(--rund-klein);
    background: rgb(236 220 185 / 0.5);
  }
  .vorschau div.warnung {
    background: #f3c7b4;
    box-shadow: inset 0 0 0 1px var(--glut-tief);
  }
  .vorschau dt {
    font-size: var(--groesse-klein);
    color: var(--tinte-leise);
  }
  .vorschau dd {
    margin: 0;
    font-weight: 700;
  }
</style>
