<!--
  DrachenKopf: Porträt eines Drachen (Kopf und Hals aus dem Renderer, Ausschnitt „portraet“) in einem runden
  Medaillon – für Zuchtbuch, Briefe und Listen. Verabschiedete Tiere erscheinen gedämpft; der Text daneben sagt es
  zusätzlich (Farbe allein trägt keine Information). Ohne Grafik bleibt das Medaillon leer und gestrichelt (`data-bild="fehler"`).
-->
<script lang="ts">
  import type { Aussehen } from '@drachen/kern';
  import { bildAuftrag } from '../bild-auftrag.svelte.ts';
  import { type Teilesatz, drachenRaumBild, drachenRaumBildSofort, portraetOptionen } from '../drachenbilder.ts';
  import { verfolgeGesehen } from '../gesehen.svelte.ts';
  import BildFehler from './BildFehler.svelte';

  interface Props {
    aussehen: Aussehen;
    /** Alternativtext; leer = dekorativ. */
    alt?: string;
    /** Kantenlänge in CSS-Pixeln. */
    groesse?: number;
    /** Gedämpft zeigen (z. B. verabschiedet). */
    gedaempft?: boolean;
    /** Teilesatz (Standard: lebend; Grauschwinge: Skelett). */
    teilesatz?: Teilesatz;
  }

  let { aussehen, alt = '', groesse = 72, gedaempft = false, teilesatz = 'lebend' }: Props = $props();

  const gesehen = verfolgeGesehen();
  const auftrag = bildAuftrag(() => {
    const o = portraetOptionen(groesse, teilesatz);
    return {
      sofort: () => drachenRaumBildSofort(aussehen, o)?.url ?? null,
      laden: () => drachenRaumBild(aussehen, o).then((b) => b.url),
      gesehen: gesehen.im,
    };
  });
</script>

<span class="kopf" use:gesehen.anker data-bild={auftrag.stand} class:gedaempft style:--g="{groesse}px" role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : 'true'}>
  {#if auftrag.wert}<img src={auftrag.wert} alt="" draggable="false" />
  {:else if auftrag.stand === 'fehler'}<span class="platz-fehler"><BildFehler form="umriss" /></span>
  {:else}<span class="platz"></span>{/if}
</span>

<style>
  .kopf {
    position: relative;
    display: inline-grid;
    place-items: center;
    flex: none;
    width: var(--g);
    height: var(--g);
    overflow: hidden;
    border-radius: 50%;
    background: radial-gradient(circle at 45% 35%, #fff6dc, #dcc290 70%, #b89a64);
    box-shadow: 0 0 0 2px #6a4a20, 0 0 0 4px #e0c070, 0 0 0 5px #6a4a20, 0 2px 6px rgb(0 0 0 / 0.35);
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    user-select: none;
  }
  .gedaempft img {
    filter: grayscale(0.85) sepia(0.35) opacity(0.8);
  }
  .platz,
  .platz-fehler {
    width: 40%;
    height: 50%;
  }
  .platz {
    border-radius: 50% 50% 46% 46% / 60% 60% 40% 40%;
    background: rgb(140 100 50 / 0.2);
  }
</style>
