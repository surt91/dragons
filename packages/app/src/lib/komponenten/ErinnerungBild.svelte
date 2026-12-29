<!--
  ErinnerungBild: eine Erinnerung im gemalten Bilderrahmen (Erinnerungswand, ADR 0023) für Fenster. Das Bildnis zeigt
  den Drachen aus dem Renderer (Kopf und Hals), die übrigen Arten ihr gemaltes Bild (`erinnerung-*` bzw. das
  Ausflugs-Szenenbild; nur falls ein Bild fehlt, greift die gezeichnete Form mit Haken `data-platzhalter`). Die
  Gedenktafel trägt den gemalten Trauerflor. Das Bild bleibt in der lichten Weite des Rahmens (`RAHMEN.innen`, wie auf der Bühne).
-->
<script lang="ts">
  import type { ErinnerungInfo } from '@drachen/kern';
  import Requisite from '../../buehne/Requisite.svelte';
  import { bildUrl } from '../../raeume/bildquellen.ts';
  import { gibtBild } from '../../raeume/bilder.ts';
  import { erinnerungAnsicht } from '../../raeume/trophaeen.ts';
  import { RAHMEN } from '../../raeume/daten/trophaeenzimmer.ts';
  import { rahmenGroesse } from '../../raeume/trophaeenzimmer.ts';
  import { drachenAussehen } from '../../raeume/hilfen.ts';
  import { spiel } from '../spiel.svelte.ts';
  import { drachenRaumBild, drachenRaumBildSofort } from '../drachenbilder.ts';
  import { verfolgeGesehen } from '../gesehen.svelte.ts';

  interface Props {
    erinnerung: ErinnerungInfo;
    /** Breite des Rahmens in CSS-Pixeln (die Höhe folgt dem gemalten Rahmen, wie auf der Bühne). */
    breite?: number;
  }

  let { erinnerung, breite = 96 }: Props = $props();
  const seitenverhaeltnis = rahmenGroesse().h / rahmenGroesse().b;
  const hoehe = $derived(Math.round(breite * seitenverhaeltnis));
  const [u0, v0, u1, v1] = RAHMEN.innen;
  const innenB = $derived(Math.floor(breite * (u1 - u0)));
  const innenH = $derived(Math.floor(hoehe * (v1 - v0)));
  const rahmen = gibtBild('requisiten/bilderrahmen') ? bildUrl('requisiten/bilderrahmen') : null;
  const ansicht = $derived(erinnerungAnsicht(erinnerung));
  const drachenId = $derived(ansicht.art === 'bildnis' ? ansicht.drachenId : null);
  const dichte = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  let url = $state<string | null>(null);
  const gesehen = verfolgeGesehen();

  $effect(() => {
    if (!drachenId || !spiel.stand.drachen[drachenId]) {
      url = null;
      return;
    }
    const aussehen = drachenAussehen(spiel.stand, drachenId);
    // Bildnisse zeigen eigene Drachen
    const o = { massstab: 1, dichte, portraet: { breite: innenB, hoehe: innenH }, teilesatz: 'lebend' as const };
    const sofort = drachenRaumBildSofort(aussehen, o);
    if (sofort) {
      url = sofort.url;
      return;
    }
    let aktuell = true;
    url = null;
    if (!gesehen.im) return;
    drachenRaumBild(aussehen, o).then((b) => {
      if (aktuell) url = b.url;
    }, () => {});
    return () => {
      aktuell = false;
    };
  });
</script>

<span
  class="erinnerung-bild"
  use:gesehen.anker
  style:width="{breite}px"
  style:height="{hoehe}px"
  style:background-image={rahmen ? `url(${rahmen})` : undefined}
  data-erinnerung-art={erinnerung.art}
  data-platzhalter={ansicht.platzhalter ? '' : undefined}
  aria-hidden="true"
>
  <span class="erinnerung-innen" style:left="{Math.ceil(breite * u0)}px" style:top="{Math.ceil(hoehe * v0)}px" style:width="{innenB}px" style:height="{innenH}px">
    {#if ansicht.art === 'bildnis'}
      {#if url}<img src={url} alt="" draggable="false" class:gedaempft={ansicht.gedenktafel} />{/if}
      {#if ansicht.gedenktafel && gibtBild('trophaeenzimmer/trauerflor')}
        <img class="trauerflor" src={bildUrl('trophaeenzimmer/trauerflor')} alt="" draggable="false" />
      {:else if ansicht.requisit}
        <span class="erinnerung-form"><Requisite requisit={ansicht.requisit} b={innenB} h={innenH} /></span>
      {/if}
    {:else if ansicht.art === 'bild'}
      <img src={bildUrl(ansicht.bild)} alt="" draggable="false" />
    {:else if ansicht.art === 'requisit'}
      <span class="erinnerung-form"><Requisite requisit={ansicht.requisit} b={innenB} h={innenH} /></span>
    {:else}
      {ansicht satisfies never}
    {/if}
  </span>
</span>

<style>
  .erinnerung-bild {
    position: relative;
    display: inline-block;
    flex: none;
    background-size: 100% 100%;
    background-color: var(--holz);
  }
  .erinnerung-innen {
    position: absolute;
    display: grid;
    place-items: center;
    overflow: hidden;
  }
  .erinnerung-form {
    position: absolute;
    inset: 0;
  }
  .erinnerung-innen img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    user-select: none;
  }
  .erinnerung-innen img.gedaempft {
    filter: grayscale(0.6) sepia(0.3);
  }
  .erinnerung-innen img.trauerflor {
    position: absolute;
    top: 0;
    right: 0;
    width: 48%;
    height: auto;
    pointer-events: none;
  }
</style>
