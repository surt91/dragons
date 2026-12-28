<!--
  HoffestDrache: ein eigener Drache auf seinem Platz im Hoffest-Bild, im zentralen Drachenmaßstab gegen die gemalten
  Gäste gerechnet und mit einem Kontaktschatten unter den Füßen.
  Haken: `data-hoffest-drache` mit `data-bild` (`laedt`, `fertig`, `fehler`).
-->
<script lang="ts">
  import { bildAuftrag } from '../bild-auftrag.svelte.ts';
  import { type RaumBildOptionen, drachenRaumBild, drachenRaumBildSofort } from '../drachenbilder.ts';
  import { spiel } from '../spiel.svelte.ts';
  import { drachenAussehen, kurzname } from '../../raeume/hilfen.ts';
  import { type HoffestPlatz, hoffestMassstab } from '../../raeume/hoffest.ts';

  interface Props {
    drachenId: string;
    platz: HoffestPlatz;
    /** Maße der Kulisse in Bildpixeln. */
    kulisse: { readonly breite: number; readonly hoehe: number };
  }

  let { drachenId, platz, kulisse }: Props = $props();
  const s = $derived(spiel.stand);
  const d = $derived(s.drachen[drachenId]);
  const dichte = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));

  const auftrag = bildAuftrag(() => {
    const aussehen = drachenAussehen(s, drachenId);
    const o: RaumBildOptionen = { massstab: d ? hoffestMassstab(d, platz) : 1, dichte, pose: 'stehend', teilesatz: 'lebend' };
    return { sofort: () => drachenRaumBildSofort(aussehen, o), laden: () => drachenRaumBild(aussehen, o) };
  });

  const inBreite = (x: number): string => `${((x / kulisse.breite) * 100).toFixed(3)}%`;
  const inHoehe = (y: number): string => `${((y / kulisse.hoehe) * 100).toFixed(3)}%`;
</script>

<div class="hoffest-drache" data-hoffest-drache={drachenId} data-bild={auftrag.stand}>
  {#if auftrag.stand === 'fertig' && auftrag.wert && d}
    {@const b = auftrag.wert}
    {@const links = (platz.von + platz.bis - b.breite) / 2}
    <!-- Gespiegelt zählt die Auflage vom rechten Bildrand -->
    {@const auflage = platz.spiegeln ? [b.breite - b.auflage[1], b.breite - b.auflage[0]] as const : b.auflage}
    {@const schatten = (auflage[1] - auflage[0]) * 1.2}
    <span
      class="hoffest-schatten"
      style:width={inBreite(schatten)}
      style:height={inHoehe(schatten * 0.16)}
      style:left={inBreite(links + (auflage[0] + auflage[1]) / 2 - schatten / 2)}
      style:top={inHoehe(platz.y - schatten * 0.1)}
    ></span>
    <img
      class:gespiegelt={platz.spiegeln}
      src={b.url}
      alt={kurzname(d)}
      style:width={inBreite(b.breite)}
      style:left={inBreite(links)}
      style:top={inHoehe(platz.y - b.boden[1])}
      draggable="false"
    />
  {/if}
</div>

<style>
  .hoffest-drache {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .hoffest-drache > * {
    position: absolute;
  }
  .hoffest-schatten {
    border-radius: 50%;
    background: radial-gradient(closest-side, rgb(45 40 16 / 0.5), rgb(45 40 16 / 0.3) 60%, transparent);
  }
  .gespiegelt {
    transform: scaleX(-1);
  }
</style>
