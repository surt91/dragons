<!--
  Porträt einer Figur für Dialoge: Ausschnitt aus dem Figurenbild (Kopf und Schultern) bzw. eine gezeichnete
  Platzhalter-Figur, bis Porträts gemalt sind. Beschriftung mit Name und Rolle.
-->
<script lang="ts">
  import Requisite from '../buehne/Requisite.svelte';
  import { gibtBild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';

  interface Props {
    name: string;
    rolle?: string;
    /** Manifest-Schlüssel eines Figurenbilds; fehlt er, erscheint eine Platzhalter-Figur. */
    bild?: string;
    farbe?: string;
  }

  let { name, rolle, bild, farbe = '#6a4a2a' }: Props = $props();
  const vorhanden = $derived(bild !== undefined && gibtBild(bild));
  /** Gemalte Porträts füllen den Rahmen; Figurenbilder zeigen nur Kopf und Schultern. */
  const ganz = $derived(bild?.startsWith('portraets/') === true);
</script>

<figure class="portraet">
  <div class="portraet-rahmen" class:platzhalter={!vorhanden}>
    {#if vorhanden && bild}
      <img src={bildUrl(bild)} alt="" class:ganz />
    {:else}
      <div class="silhouette"><Requisite requisit={{ typ: 'figur', name: '', farbe }} b={120} h={250} /></div>
      <span class="ph">Porträt folgt</span>
    {/if}
  </div>
  <figcaption><strong>{name}</strong>{#if rolle}<br /><span>{rolle}</span>{/if}</figcaption>
</figure>

<style>
  .portraet {
    margin: 0;
    display: grid;
    gap: 0.5rem;
    justify-items: center;
    text-align: center;
  }
  .portraet-rahmen {
    position: relative;
    width: 10rem;
    height: 12rem;
    overflow: hidden;
    border-radius: 50% 50% 8px 8px / 30% 30% 8px 8px;
    background: radial-gradient(ellipse at 50% 30%, #e8d4a8, #a8875a);
    box-shadow: 0 0 0 3px #3a2410, 0 0 0 6px #d4a640, 0 0 0 8px #3a2410, 0 6px 14px rgb(0 0 0 / 0.4);
  }
  img {
    position: absolute;
    left: 50%;
    top: 0;
    width: 260%;
    max-width: none;
    transform: translateX(-50%);
  }
  img.ganz {
    left: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transform: none;
  }
  .silhouette {
    position: absolute;
    left: 50%;
    top: 0.8rem;
    transform: translateX(-50%) scale(1.3);
    transform-origin: 50% 0;
  }
  .ph {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0.4rem;
    font-size: 0.75rem;
    color: #fff1c8;
    text-shadow: 0 1px 2px #000;
  }
  figcaption span {
    font-size: var(--groesse-klein);
    color: var(--tinte-leise);
  }
</style>
