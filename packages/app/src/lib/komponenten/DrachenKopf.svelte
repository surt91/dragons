<!--
  DrachenKopf: Porträt eines Drachen (Kopf und Hals aus dem Renderer, Ausschnitt „portraet“) in einem runden
  Medaillon – für Zuchtbuch, Briefe und Listen. Verabschiedete Tiere erscheinen gedämpft; der Text daneben sagt es
  zusätzlich (Farbe allein trägt keine Information). Ohne Grafik bleibt das Medaillon leer und gestrichelt (`data-bild="fehler"`).
-->
<script lang="ts">
  import type { Aussehen } from '@drachen/kern';
  import { drachenRaumBild, drachenRaumBildSofort } from '../drachenbilder.ts';
  import { grafik } from '../grafik.ts';

  interface Props {
    aussehen: Aussehen;
    /** Alternativtext; leer = dekorativ. */
    alt?: string;
    /** Kantenlänge in CSS-Pixeln. */
    groesse?: number;
    /** Gedämpft zeigen (z. B. verabschiedet). */
    gedaempft?: boolean;
  }

  let { aussehen, alt = '', groesse = 72, gedaempft = false }: Props = $props();
  const dichte = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  let url = $state<string | null>(null);
  let fehler = $state(false);

  $effect(() => {
    void grafik.versuch;
    const o = { massstab: 1, dichte, portraet: { breite: groesse, hoehe: groesse } };
    const sofort = drachenRaumBildSofort(aussehen, o);
    fehler = false;
    if (sofort) {
      url = sofort.url;
      return;
    }
    let aktuell = true;
    url = null;
    drachenRaumBild(aussehen, o).then((b) => {
      if (aktuell) url = b.url;
    }, () => {
      if (aktuell) fehler = true;
    });
    return () => {
      aktuell = false;
    };
  });
</script>

<span class="kopf" data-bild={url ? 'fertig' : fehler ? 'fehler' : 'laedt'} class:gedaempft class:fehler style:--g="{groesse}px" role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : 'true'}>
  {#if url}<img src={url} alt="" draggable="false" />{:else}<span class="platz"></span>{/if}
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
  .fehler .platz {
    border: 1px dashed var(--fehler);
    background: none;
  }
  .platz {
    width: 40%;
    height: 50%;
    border-radius: 50% 50% 46% 46% / 60% 60% 40% 40%;
    background: rgb(140 100 50 / 0.2);
  }
</style>
