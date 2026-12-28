<!--
  Abschiedsszene (nach „Weiter“ beim Halt „Abschied“ oder aus der Post): eine ruhige Szene, wenn ein Drache am Ende
  seines Lebens zur Drachenruh fliegt, mit Bild (Szenenbild „Drachenruh“ sobald geliefert, bis dahin ruhiger
  Abendhimmel mit dem Drachen), Lebensrückblick und dem Verweis auf die Ahnengalerie. Der Brief zählt damit als gelesen.
-->
<script lang="ts">
  import { abschiedInfo, markiereGelesen } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import SzenenBild from '../lib/komponenten/SzenenBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { anzahl, datumText } from '../lib/texte.ts';
  import { gibtBild } from '../raeume/bilder.ts';
  import { briefAbsaetze } from './hilfen.ts';

  interface Props {
    briefId: string;
    schliessen: () => void;
  }

  let { briefId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const info = $derived.by(() => {
    try {
      return abschiedInfo(s, briefId);
    } catch {
      return null;
    }
  });
  const brief = $derived(s.post.find((b) => b.id === briefId));
  const absaetze = $derived(info ? briefAbsaetze(info.text) : []);
  const hatSzene = gibtBild('ausfluege/drachenruh');
  const RAHMEN_TEXT = {
    holz: 'Hölzerner Rahmen',
    silber: 'Silberner Rahmen',
    gold: 'Goldener Rahmen',
  } as const;

  $effect(() => {
    if (brief && !brief.gelesen) untrack(() => spiel.tue((st) => markiereGelesen(st, briefId)));
  });
</script>

{#if info}
  <Fenster art="pergament" breite="breit" titel={info.titel} untertitel="{info.absender} · {datumText(info.woche)}" aufnahmen={brief?.aufnahmen} onschliessen={schliessen}>
    <div class="abschied-szene" data-abschied={info.drachenId}>
      {#if hatSzene}
        <SzenenBild bildId="ausfluege/drachenruh" aussehen={info.aussehen} alt="{info.name} auf dem Weg zur Drachenruh" />
      {:else}
        <div class="drachenruh-rahmen">
          <DrachenBild aussehen={info.aussehen} alt="{info.name} auf dem Weg zur Drachenruh" groesse="mittel" />
          <span class="drachenruh-ort klein">Die Drachenruh, Berge der Legenden</span>
        </div>
      {/if}

      <div class="abschied-text">
        {#each absaetze as a, i (i)}
          {#if a.art === 'absatz'}
            <p>{#each a.zeilen as z, k (k)}{#if k > 0}<br />{/if}{z}{/each}</p>
          {:else}
            <ul>{#each a.punkte as p, k (k)}<li>{p}</li>{/each}</ul>
          {/if}
        {/each}
      </div>

      <div class="gedenk-kasten">
        <Piktogramm name="buch" groesse="1.5rem" />
        <div class="gedenk-daten">
          <span class="gedenk-name">{info.name}</span>
          <span class="klein">
            {datumText(info.geschluepft).split(' · ')[0]} – {datumText(info.verabschiedet).split(' · ')[0]}
            · {anzahl(info.alterJahre, 'Jahr', 'Jahre')}
            {#if info.siege > 0} · {anzahl(info.siege, 'Sieg', 'Siege')}{/if}
            {#if info.nachkommen > 0} · {anzahl(info.nachkommen, 'Nachkomme', 'Nachkommen')}{/if}
          </span>
          {#if info.drachenTitel.length > 0}
            <span class="klein leise">Titel: {info.drachenTitel.join(', ')}</span>
          {/if}
          {#if info.rahmen}
            <span class="klein">{RAHMEN_TEXT[info.rahmen]} in der Ahnengalerie<Info von="ahnengalerie" /></span>
          {/if}
          {#each info.folgen as f (f)}
            {#if !info.rahmen || !f.includes('Ahnengalerie')}
              <span class="klein">{f}</span>
            {/if}
          {/each}
        </div>
      </div>
    </div>

    {#snippet fuss()}
      {#if info.istEigener}
        <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'notizbuch', reiter: 'ahnen' })}>Zur Ahnengalerie</button>
      {/if}
      <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Abschied" breite="schmal" onschliessen={schliessen}><p>Diesen Abschied gibt es nicht mehr.</p></Fenster>
{/if}

<style>
  .abschied-szene {
    display: grid;
    gap: 0.9rem;
  }
  .drachenruh-rahmen {
    display: grid;
    justify-items: center;
    gap: 0.35rem;
    padding: 1rem 1.2rem 0.7rem;
    border-radius: 3px;
    border: 1px solid var(--rand-rot);
    background: linear-gradient(180deg, rgb(226 205 180 / 0.45) 0%, rgb(244 228 196 / 0.7) 100%);
  }
  .drachenruh-ort {
    color: var(--tinte-leise);
    font-family: var(--schrift-titel);
    font-style: italic;
  }
  .abschied-text p {
    max-width: 60ch;
    margin: 0 0 0.6rem;
  }
  .abschied-text p:last-child {
    margin-bottom: 0;
  }
  .gedenk-kasten {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.75rem;
    align-items: start;
    padding: 0.65rem 0.85rem;
    border-radius: 2px;
    background: rgb(248 232 190 / 0.65);
    border: 1px solid var(--rand-rot);
  }
  .gedenk-daten {
    display: grid;
    gap: 0.2rem;
  }
  .gedenk-name {
    font-family: var(--schrift-titel);
    font-weight: 700;
  }
  .gedenk-kasten :global(svg) {
    color: var(--glut-tief);
    margin-top: 0.1rem;
  }
</style>
