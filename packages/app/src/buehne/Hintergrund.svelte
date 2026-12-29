<!--
  Hintergrund eines Raums: ein Bild oder eine Folge von Kacheln (Ausschnitte, Panorama), in Bühnenpixeln.
  `onbereit` meldet, sobald alle Bilder da (oder gescheitert) sind.
  Wird auch für die Prioritätsmasken verwendet (derselbe Hintergrund, über die Figuren gelegt und zugeschnitten).

  Kacheln überlappen: Jede Kachel außer der letzten reicht `UEBERLAPPUNG` Bühnenpixel unter ihre rechte Nachbarin (ihr
  Bild dafür um so viel breiter gezogen, ≈ 0,1 % – an den Grenzen steht neutrale Wand). Ohne das stießen zwei Kacheln
  bei skalierter Bühne und gebrochenem Blick (`translateX`) mit halbdurchsichtig geglätteten Kanten aneinander, und der
  dunkle Grund schien als senkrechte Linie durch (Trophäenzimmer, 1920 × 1080).
-->
<script lang="ts">
  import { bild as bildEintrag, kachelLagen } from '../raeume/bilder.ts';
  import { scharfeBildUrl } from '../raeume/bildquellen.ts';
  import type { HintergrundBild } from '../raeume/typen.ts';
  import { atelierDeko } from '../lib/atelier-deko.svelte.ts';

  interface Props {
    bild: HintergrundBild;
    onbereit?: () => void;
  }

  let { bild, onbereit }: Props = $props();
  const bilder = $state<(HTMLImageElement | null)[]>([]);
  /** Nicht geladene Bilder (unterwegs ohne Netz, ADR 0069): Dort steht leeres Papier, auf dem Figuren und Dinge lesbar bleiben. */
  let gescheitert = $state.raw<readonly string[]>([]);
  const UEBERLAPPUNG = 2;
  const lagen = $derived(
    kachelLagen(bild).map((k0, i, alle) => {
      const k = i < alle.length - 1 ? { ...k0, breite: k0.breite + UEBERLAPPUNG } : k0;
      const e = bildEintrag(k.bild);
      const fx = k.breite / (k.ausschnitt[2] - k.ausschnitt[0]);
      const fy = k.hoehe / (k.ausschnitt[3] - k.ausschnitt[1]);
      return { ...k, url: atelierDeko.urlFuer(k.bild) ?? scharfeBildUrl(k.bild), b: e.breite * fx, h: e.hoehe * fy, links: -k.ausschnitt[0] * fx, oben: -k.ausschnitt[1] * fy };
    }),
  );

  // `complete` gilt auch für ein gescheitertes Bild; aus dem Speicher ist es schon beim Einhängen da
  function pruefe(): void {
    if (lagen.every((_, i) => bilder[i]?.complete)) onbereit?.();
  }
  $effect(pruefe);
</script>

{#each lagen as k, i (i)}
  {@const fehlt = gescheitert.includes(k.url)}
  <div class="kachel" class:leer={fehlt && onbereit} data-kachel={i} style:left="{k.x}px" style:width="{k.breite}px" style:height="{k.hoehe}px">
    <img bind:this={bilder[i]} onload={pruefe} onerror={() => { gescheitert = [...gescheitert, k.url]; pruefe(); }} hidden={fehlt} src={k.url} alt="" draggable="false" style:width="{k.b}px" style:height="{k.h}px" style:left="{k.links}px" style:top="{k.oben}px" style:filter={k.filter} />
  </div>
{/each}

<style>
  .kachel {
    position: absolute;
    top: 0;
    overflow: hidden;
  }
  .leer {
    background: var(--papier);
  }
  img {
    position: absolute;
    max-width: none;
    user-select: none;
  }
  img[hidden] {
    display: none;
  }
</style>
