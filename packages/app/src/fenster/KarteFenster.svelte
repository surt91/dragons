<!--
  Wandkarte im Kontor, groß (design/systeme/abenteuer.md, „Karte im Kontor“): die Gegend mit Gestüt und Stadt; jedes
  Ausflugsziel, an dem das Gestüt war, steht darauf, eines mit gehobenem Schatz mit Kreuz, eines, von dem man nur gehört
  hat, gestrichelt. Unbekanntes bleibt unbeschriftet – die Karte verrät nicht mehr als das Abenteuerbuch (`karte(stand)`).
  Ein Klick auf ein Ziel schlägt seine Seite im Abenteuerbuch auf; die Stadt bleibt über die Karte erreichbar, wie bisher
  über die Wandkarte im Raum (Wahl zur Abnahme). Das Kartenbild ist gemalt, ohne Schrift (`lib/karte.ts`).
-->
<script lang="ts">
  import { AUSFLUGSZIELE, type AusflugszielId, abenteuerbuch, karte } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { GESTUET_LAGE, KARTE_BILD, KARTEN_ANSICHT_TEXT, STADT_LAGE, ZIEL_LAGE, kartenAnsicht } from '../lib/karte.ts';
  import { bild, istPlatzhalter } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';

  let { schliessen }: { schliessen: () => void } = $props();

  const orte = $derived(karte(spiel.stand));
  const buchNeu = $derived(abenteuerbuch(spiel.stand).neu);
  const ziele = $derived((Object.keys(orte) as AusflugszielId[])
    .map((id) => ({ id, name: AUSFLUGSZIELE[id].name, ort: orte[id], ansicht: kartenAnsicht(orte[id]), lage: ZIEL_LAGE[id] }))
    .filter((z) => z.ansicht !== 'verborgen'));
  const b = bild(KARTE_BILD);
</script>

<Fenster art="pergament" breite="breit" titel="Wandkarte" untertitel="Norden ist oben" onschliessen={schliessen}>
  <figure class="wandkarte" style:aspect-ratio="{b.breite} / {b.hoehe}" data-karte data-platzhalter={istPlatzhalter(KARTE_BILD) ? '' : undefined}>
    <img src={bildUrl(KARTE_BILD)} alt="Karte der Gegend um das Gestüt" />
    {#if !ziele.some((z) => z.id === 'gestuet')}<span class="ort fest" style:left="{GESTUET_LAGE.u * 100}%" style:top="{GESTUET_LAGE.v * 100}%" aria-hidden="true">Gestüt</span>{/if}
    <button type="button" class="ort stadt" style:left="{STADT_LAGE.u * 100}%" style:top="{STADT_LAGE.v * 100}%" data-karte-stadt onclick={() => oberflaeche.betrete('stadt')}>
      Stadt
    </button>
    {#each ziele as z (z.id)}
      <button
        type="button"
        class="ort ziel"
        style:left="{z.lage.u * 100}%"
        style:top="{z.lage.v * 100}%"
        data-karte-ziel={z.id}
        data-ansicht={z.ansicht}
        aria-label="{z.name}: {KARTEN_ANSICHT_TEXT[z.ansicht]}{z.ort.offen ? ', Spur offen' : ''}{z.ort.expeditionen.map((x) => `, Expedition ${x.name}${x.unterwegs ? ' unterwegs' : ''}`).join('')} – Seite im Abenteuerbuch"
        onclick={() => oberflaeche.oeffne({ art: 'abenteuerbuch', ziel: z.id })}
      >
        {#each z.ort.gehoben as g (g)}<span class="kreuz" aria-hidden="true" data-gehoben={g}>✕</span>{/each}
        <span class="ziel-name">{z.name}</span>
        {#if z.ort.offen}<span class="offen" aria-hidden="true">?</span>{/if}
        {#each z.ort.expeditionen as x (x.id)}<span class="fahne" class:gelungen={x.zustand === 'abgeschlossen'} class:unterwegs={x.unterwegs} aria-hidden="true" data-karte-expedition={x.id} data-zustand={x.zustand}>⚑</span>{/each}
      </button>
    {/each}
  </figure>
  <p class="klein leise legende">
    <span><span class="kreuz" aria-hidden="true">✕</span> Schatz gehoben</span>
    <span><span class="offen" aria-hidden="true">?</span> Spur offen</span>
    <span><span class="fahne" aria-hidden="true">⚑</span> Expedition<Info von="expedition" /></span>
    <span>gestrichelt: nur gehört<Info von="wandkarte" /></span>
  </p>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'abenteuerbuch' })}><Piktogramm name="buch" /> Abenteuerbuch{#if buchNeu > 0} <span class="abzeichen glut" data-neu>{buchNeu} neu</span>{/if}</button>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.betrete('stadt')}><Piktogramm name="waage" /> In die Stadt</button>
    <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .wandkarte {
    position: relative;
    margin: 0 auto;
    width: min(100%, calc((100svh - 22rem) * 4 / 3));
    border: 6px solid var(--holz);
    border-radius: 2px;
    box-shadow: var(--schatten);
    background: var(--papier-hell);
  }
  .wandkarte img {
    display: block;
    width: 100%;
    height: 100%;
  }
  .ort {
    position: absolute;
    transform: translate(-50%, -50%);
    display: flex;
    gap: 0.25rem;
    align-items: center;
    padding: 0.15rem 0.5rem;
    border: 1.5px solid var(--tinte);
    border-radius: 2px;
    background: var(--papier-hell);
    font: italic 600 var(--groesse-klein) var(--schrift-titel);
    color: var(--tinte);
    white-space: nowrap;
  }
  .ort.fest {
    border-style: double;
    border-width: 3px;
  }
  button.ort {
    cursor: var(--zeiger-benutzen);
    box-shadow: var(--schatten-etikett-flach);
  }
  button.ort:hover {
    background: var(--wasch-tief);
  }
  button.ort:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }
  .ziel[data-ansicht='gehoert'] {
    border-style: dashed;
    /* deckend: über gemaltem Wasser oder Fels bleibt die Schrift lesbar (Kontrast) */
    background: var(--papier-hell);
  }
  .ziel[data-ansicht='abgeschlossen'] {
    border-color: var(--rote-tinte);
  }
  .kreuz {
    font-style: normal;
    font-weight: 700;
    color: var(--rote-tinte);
  }
  .offen {
    font-style: normal;
    font-weight: 700;
    color: var(--glut-tief);
  }
  .fahne {
    font-style: normal;
    color: var(--tinte-leise);
  }
  .fahne.gelungen {
    color: var(--moos);
  }
  .fahne.unterwegs {
    color: var(--glut-tief);
  }
  .legende {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1.2rem;
    justify-content: center;
    margin: 0.6rem 0 0;
  }
</style>
