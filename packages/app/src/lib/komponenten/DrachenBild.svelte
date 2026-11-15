<!--
  DrachenBild: zeigt ein `Aussehen` als gemaltes Bild aus der Darstellung.

  - Alle Bilder teilen sich einen WebGL-Renderer; Ergebnisse werden zwischengespeichert
    (siehe lib/drachenbilder.ts). Gleiches Aussehen in gleicher Größe wird nur einmal gerendert.
  - Größe über `groesse` (Voreinstellung) oder `breite`/`hoehe` in CSS-Pixeln. Das Bild skaliert
    in schmalen Spalten mit (max-width: 100 %) und behält sein Seitenverhältnis.
  - Während des Renderns erscheint ein ruhiger Platzhalter mit `aria-busy`. Haken für Prüfungen: `data-bild`
    (`laedt`, `fertig`, `fehler`), ebenso an DrachenKopf und EiBild.
  - Ohne Grafik (lib/grafik.ts) bleibt „Bild nicht verfügbar“ stehen; „Erneut versuchen“ im Grafikhinweis fragt neu an.
-->
<script lang="ts">
  import type { Aussehen } from '@drachen/kern';
  import { type Groesse, GROESSEN, drachenBildSofort, drachenBildUrl } from '../drachenbilder.ts';
  import { grafik } from '../grafik.ts';

  interface Props {
    aussehen: Aussehen;
    /** Alternativtext, z. B. „Glutherz, eine Glutdrachen-Stute“. Leer = dekorativ. */
    alt: string;
    groesse?: Groesse;
    breite?: number;
    hoehe?: number;
    bodenschatten?: boolean;
    /** Aquarell-Hintergrund hinter dem Drachen. */
    grund?: 'aquarell' | 'keiner';
    /** Größe relativ zum ausgewachsenen Tier (0–1); Jungtiere erscheinen kleiner. */
    skala?: number;
    /** Zusätzliche CSS-Klasse. */
    class?: string;
  }

  let {
    aussehen,
    alt,
    groesse = 'mittel',
    breite,
    hoehe,
    bodenschatten = true,
    grund = 'aquarell',
    skala = 1,
    class: klasse = '',
  }: Props = $props();

  const masse = $derived({
    breite: breite ?? GROESSEN[groesse].breite,
    hoehe: hoehe ?? GROESSEN[groesse].hoehe,
  });

  type Zustand = { art: 'laedt' } | { art: 'fertig'; url: string } | { art: 'fehler'; meldung: string };
  let zustand = $state<Zustand>({ art: 'laedt' });

  $effect(() => {
    void grafik.versuch;
    const optionen = { breite: masse.breite, hoehe: masse.hoehe, bodenschatten };
    // Liest das Aussehen vollständig (auch verschachtelt) – Änderungen lösen neues Rendern aus.
    const sofort = drachenBildSofort(aussehen, optionen);
    if (sofort) {
      zustand = { art: 'fertig', url: sofort };
      return;
    }
    let aktuell = true;
    zustand = { art: 'laedt' };
    drachenBildUrl(aussehen, optionen).then(
      (url) => {
        if (aktuell) zustand = { art: 'fertig', url };
      },
      (fehler: unknown) => {
        if (aktuell) zustand = { art: 'fehler', meldung: fehler instanceof Error ? fehler.message : String(fehler) };
      },
    );
    return () => {
      aktuell = false;
    };
  });
</script>

<figure
  class="drachenbild {klasse}"
  class:aquarell={grund === 'aquarell'}
  style:--breite="{masse.breite}px"
  style:aspect-ratio="{masse.breite} / {masse.hoehe}"
  aria-busy={zustand.art === 'laedt'}
  data-bild={zustand.art}
>
  {#if zustand.art === 'fertig'}
    <img
      src={zustand.url}
      {alt}
      width={masse.breite}
      height={masse.hoehe}
      draggable="false"
      style:scale={skala < 0.99 ? Math.max(0.5, skala) : undefined}
    />
  {:else if zustand.art === 'laedt'}
    <div class="platzhalter" role="img" aria-label={alt ? `${alt} – wird gemalt …` : undefined} aria-hidden={alt ? undefined : 'true'}>
      <span class="feder" aria-hidden="true"></span>
      <span class="text" aria-hidden="true">wird gemalt …</span>
    </div>
  {:else}
    <div class="platzhalter fehler" role="img" aria-label={alt ? `${alt} – Bild nicht verfügbar` : undefined}>
      <span class="text">Bild nicht verfügbar</span>
      <span class="unsichtbar">{zustand.meldung}</span>
    </div>
  {/if}
</figure>

<style>
  .drachenbild {
    position: relative;
    margin: 0;
    width: var(--breite);
    max-width: 100%;
    /* in Grid- und Flex-Containern schrumpfen dürfen */
    min-width: 0;
    display: grid;
    place-items: center;
  }

  /* Weicher Farbfleck hinter dem Drachen, wie ein Aquarell-Hintergrund im Bilderbuch */
  .aquarell::before {
    content: '';
    position: absolute;
    inset: 8% 4% 6%;
    border-radius: 48% 52% 45% 55% / 55% 48% 52% 45%;
    background:
      radial-gradient(ellipse at 40% 40%, rgb(255 246 222 / 0.95), rgb(255 246 222 / 0) 65%),
      radial-gradient(ellipse at 60% 70%, rgb(214 186 132 / 0.45), rgb(214 186 132 / 0) 70%);
    filter: blur(2px);
    z-index: 0;
  }

  img,
  .platzhalter {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
  }

  img {
    object-fit: contain;
    user-select: none;
    transform-origin: 50% 85%;
  }

  .platzhalter {
    display: grid;
    place-items: center;
    align-content: center;
    gap: var(--a2);
    color: var(--tinte-leise);
    font-size: var(--groesse-klein);
  }

  .platzhalter.fehler {
    border: 1px dashed rgb(161 38 27 / 0.5);
    border-radius: var(--rund);
    color: var(--fehler);
  }

  /* Ei-Silhouette, die sanft pulsiert */
  .feder {
    width: 2.2rem;
    height: 2.8rem;
    border-radius: 50% 50% 46% 46% / 60% 60% 40% 40%;
    background: linear-gradient(160deg, var(--pergament), var(--pergament-tief));
    box-shadow: inset -4px -6px 0 rgb(140 100 50 / 0.18);
    animation: pochen 1.6s ease-in-out infinite;
  }

  @keyframes pochen {
    0%,
    100% {
      transform: scale(1) rotate(-3deg);
      opacity: 0.75;
    }
    50% {
      transform: scale(1.06) rotate(3deg);
      opacity: 1;
    }
  }
</style>
