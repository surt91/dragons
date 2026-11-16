<!--
  Porträt einer Figur für Dialoge: Ausschnitt aus dem Figurenbild (Kopf und Schultern) bzw. eine gezeichnete
  Platzhalter-Figur, bis Porträts gemalt sind. Im Stil „Zuchtbuch“ ein eingeklebtes Bild mit Passepartout und
  Fotoecken aus dunklem Papier. Beschriftung mit Name und Rolle.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Requisite from '../buehne/Requisite.svelte';
  import { gibtBild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';

  interface Props {
    name: string;
    rolle?: string;
    /** Kleines Zeichen hinter der Rolle (z. B. das Siegel eines Rivalen-Gestüts). */
    marke?: Snippet;
    /** Manifest-Schlüssel eines Figurenbilds; fehlt er, erscheint eine Platzhalter-Figur. */
    bild?: string;
    farbe?: string;
  }

  let { name, rolle, marke, bild, farbe = '#6a4a2a' }: Props = $props();
  const vorhanden = $derived(bild !== undefined && gibtBild(bild));
  /** Gemalte Porträts füllen den Rahmen; Figurenbilder zeigen nur Kopf und Schultern. */
  const ganz = $derived(bild?.startsWith('portraets/') === true);
</script>

<figure class="portraet">
  <div class="passepartout">
  <span class="ecke ol" aria-hidden="true"></span><span class="ecke or" aria-hidden="true"></span><span class="ecke ul" aria-hidden="true"></span><span class="ecke ur" aria-hidden="true"></span>
  <div class="portraet-rahmen" class:platzhalter={!vorhanden}>
    {#if vorhanden && bild}
      <img src={bildUrl(bild)} alt="" class:ganz />
    {:else}
      <div class="silhouette"><Requisite requisit={{ typ: 'figur', name: '', farbe }} b={120} h={250} /></div>
      <span class="ph">Porträt folgt</span>
    {/if}
  </div>
  </div>
  <figcaption><strong>{name}</strong>{#if rolle}<br /><span>{rolle}</span>{/if}{#if marke}{@render marke()}{/if}</figcaption>
</figure>

<style>
  .portraet {
    margin: 0;
    display: grid;
    gap: 0.5rem;
    justify-items: center;
    text-align: center;
  }
  /* eingeklebtes Bild: Passepartout mit Fotoecken aus dunklem Papier, leicht schief */
  .passepartout {
    position: relative;
    padding: 0.45rem;
    background: #fbf6e8;
    box-shadow: 0 1px 1.5px rgb(40 25 10 / 0.45), 0 4px 8px rgb(40 25 10 / 0.2);
    transform: rotate(-1.2deg);
  }
  .portraet-rahmen {
    position: relative;
    width: 9.2rem;
    height: 11.2rem;
    overflow: hidden;
    background: radial-gradient(ellipse at 50% 35%, #f3e7c8, #dcc79a 80%);
    box-shadow: inset 0 0 0 1px rgb(42 31 22 / 0.7);
  }
  .ecke {
    position: absolute;
    z-index: 2;
    width: 1.3rem;
    height: 1.3rem;
    background: #4b3624;
  }
  .ecke.ol { left: 0; top: 0; clip-path: polygon(0 0, 100% 0, 0 100%); }
  .ecke.or { right: 0; top: 0; clip-path: polygon(0 0, 100% 0, 100% 100%); }
  .ecke.ul { left: 0; bottom: 0; clip-path: polygon(0 0, 100% 100%, 0 100%); }
  .ecke.ur { right: 0; bottom: 0; clip-path: polygon(100% 0, 100% 100%, 0 100%); }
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
    z-index: 1;
    margin: 0 auto;
    width: max-content;
    padding: 0 0.4em;
    background: rgb(251 246 232 / 0.92);
    font-size: var(--groesse-klein);
    font-style: italic;
    color: var(--tinte);
  }
  figcaption strong {
    font: 400 1.2em/1.2 var(--schrift-titel);
  }
  figcaption span {
    font-size: var(--groesse-klein);
    font-style: italic;
    color: var(--tinte-leise);
  }
</style>
