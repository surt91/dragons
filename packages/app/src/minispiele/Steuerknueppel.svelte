<!--
  Bild des Steuerknüppels: durchscheinender Umriss, wo der Finger aufgesetzt hat, und der Griff unter dem Finger. Mit
  `einladen` steht er blass in der unteren Ecke, bevor es losgeht, damit man ihn findet.
  Haken: `data-knueppel` (`frei` oder `liegt`), `data-richtung`.
-->
<script lang="ts">
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { KNUEPPEL, type KnueppelArt, RICHTUNGEN, type Richtung, hauptrichtung } from './knueppel.ts';
  import type { Steuerknueppel } from './steuerknueppel.svelte.ts';

  interface Props {
    knueppel: Steuerknueppel;
    einladen: boolean;
    /** Untere Ecke, in der er einlädt. */
    ecke?: 'links' | 'rechts';
    /** Was die Richtungen im Kreuz bedeuten; der Name der gewählten steht über dem Umriss. */
    namen?: Readonly<Record<Richtung, string>>;
  }
  let { knueppel, einladen, ecke = 'links', namen }: Props = $props();

  const PFEIL = { hoch: 'pfeilHoch', rechts: 'pfeilRechts', runter: 'pfeilRunter', links: 'pfeilLinks' } as const satisfies Record<Richtung, string>;
  const PFEILE = { kreuz: RICHTUNGEN, frei: RICHTUNGEN, senkrecht: ['hoch', 'runter'] } as const satisfies Record<KnueppelArt, readonly Richtung[]>;
  const pfeile = $derived<readonly Richtung[]>(PFEILE[knueppel.art]);
  const gewaehlt = $derived.by<Richtung | null>(() => {
    switch (knueppel.art) {
      case 'kreuz': return knueppel.richtung;
      case 'senkrecht': return !knueppel.ausschlag ? null : knueppel.ausschlag > 0 ? 'runter' : 'hoch';
      case 'frei': return knueppel.schub && hauptrichtung(knueppel.schub);
      default: return knueppel.art satisfies never;
    }
  });
</script>

{#if knueppel.mitte || einladen}
  <div
    class="knueppel {knueppel.art} {ecke}"
    class:liegt={knueppel.mitte}
    style:--knueppel-weg="{KNUEPPEL.weg}px"
    style:left={knueppel.mitte ? `${knueppel.mitte.x}px` : undefined}
    style:top={knueppel.mitte ? `${knueppel.mitte.y}px` : undefined}
    aria-hidden="true"
    data-knueppel={knueppel.mitte ? 'liegt' : 'frei'}
    data-richtung={gewaehlt ?? undefined}
  >
    {#each pfeile as r (r)}
      <span class="knueppel-pfeil {r}" class:gewaehlt={gewaehlt === r}><Piktogramm name={PFEIL[r]} /></span>
    {/each}
    <span class="knueppel-griff" style:translate="{knueppel.weg.x}px {knueppel.weg.y}px"></span>
    {#if namen && knueppel.richtung}<strong class="knueppel-name">{namen[knueppel.richtung]}</strong>{/if}
  </div>
{/if}

<style>
  .knueppel {
    --knueppel-griff: 44px;
    --knueppel-hoehe: calc(2 * var(--knueppel-weg) + var(--knueppel-griff) + 24px);
    position: absolute;
    display: grid;
    place-items: center;
    width: var(--knueppel-hoehe);
    height: var(--knueppel-hoehe);
    border: 2px solid var(--knueppel-rand);
    border-radius: 999px;
    background: var(--knueppel-grund);
    /* heller Saum, damit der Umriss auch auf dunklen Kulissen steht */
    box-shadow: 0 0 0 1.5px var(--knueppel-grund), inset 0 0 0 1.5px var(--knueppel-grund);
    color: var(--tinte);
    pointer-events: none;
  }
  .knueppel.senkrecht {
    width: calc(var(--knueppel-griff) + 16px);
  }
  .knueppel.liegt {
    translate: -50% -50%;
  }
  .knueppel:not(.liegt) {
    bottom: var(--a3);
    opacity: 0.8;
  }
  .knueppel.links:not(.liegt) {
    left: var(--a4);
  }
  .knueppel.rechts:not(.liegt) {
    right: var(--a4);
  }
  .knueppel-griff {
    width: var(--knueppel-griff);
    height: var(--knueppel-griff);
    border: 2px solid var(--knueppel-rand);
    border-radius: 50%;
    background: var(--knueppel-griff-grund);
  }
  .knueppel-pfeil {
    position: absolute;
    display: grid;
    padding: 1px;
    border-radius: 50%;
    opacity: 0.75;
  }
  .knueppel-pfeil.hoch {
    top: 5px;
  }
  .knueppel-pfeil.runter {
    bottom: 5px;
  }
  .knueppel-pfeil.links {
    left: 5px;
  }
  .knueppel-pfeil.rechts {
    right: 5px;
  }
  .knueppel-pfeil.gewaehlt {
    background: var(--tinte);
    color: var(--papier-hell);
    opacity: 1;
  }
  /* über dem Umriss, nie unter dem Daumen */
  .knueppel-name {
    position: absolute;
    bottom: calc(100% + 4px);
    padding: 0 var(--a2);
    border-radius: var(--rund);
    background: var(--papier-hell);
    white-space: nowrap;
  }
</style>
