<!--
  Eigene Zuchtziele wählen (ADR 0048): je Merkmal eine Auswahl, darunter die eigenen Drachen und Eier nach der Zahl
  der erfüllten Ziele.
-->
<script lang="ts">
  import {
    WUNSCHZIEL_ARTEN, WUNSCHZIEL_ART_NAME, WUNSCHZIEL_AUSWAHL, type WunschzielArt, type WunschzielStand, eigeneDrachen, eiInfo,
    loescheWunschziel, setzeWunschziel, wunschText, wunschziele, wunschzielStand, wunschzielStandEi,
  } from '@drachen/kern';
  import Info from '../lib/komponenten/Info.svelte';
  import Wunschzielmarke from '../lib/komponenten/Wunschzielmarke.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';

  const s = $derived(spiel.stand);
  const ziele = $derived(wunschziele(s));
  const wahl = (art: WunschzielArt): string => {
    const z = ziele.find((x) => x.art === art);
    return z ? wunschText(z) : '';
  };
  function waehle(art: WunschzielArt, text: string): void {
    const z = WUNSCHZIEL_AUSWAHL[art].find((x) => wunschText(x) === text);
    spiel.tue((st) => (z ? setzeWunschziel(st, z) : loescheWunschziel(st, art)));
  }

  const zahl = (stand: readonly WunschzielStand[]): number => stand.filter((x) => x.stufe === 'erfuellt').length;
  const drachen = $derived(eigeneDrachen(s).map((d) => ({ id: d.id, name: kurzname(d), stand: wunschzielStand(s, drachenAussehen(s, d.id)) }))
    .sort((a, b) => zahl(b.stand) - zahl(a.stand)));
  const eier = $derived(Object.keys(s.eier).map((id) => {
    const e = eiInfo(s, id);
    return { id, name: `Ei von ${e.mutter.rufname} × ${e.vater.rufname}`, stand: wunschzielStandEi(s, id) };
  }).sort((a, b) => zahl(b.stand) - zahl(a.stand)));
</script>

<h3 class="ziele-kopf">Worauf züchtest du?<Info von="wunschziel" /></h3>
<div class="ziele-wahl">
  {#each WUNSCHZIEL_ARTEN as art (art)}
    <label class="feld"><span>{WUNSCHZIEL_ART_NAME[art]}</span>
      <select value={wahl(art)} data-wunschziel={art} onchange={(e) => waehle(art, e.currentTarget.value)}>
        <option value="">– kein Ziel –</option>
        {#each WUNSCHZIEL_AUSWAHL[art] as z (wunschText(z))}<option value={wunschText(z)}>{wunschText(z)}</option>{/each}
      </select>
    </label>
  {/each}
</div>

{#if ziele.length > 0}
  {#snippet zeile(name: string, stand: readonly WunschzielStand[], oeffne: () => void)}
    <li><button type="button" class="knopf leise klein" onclick={oeffne}>{name}</button><br /><Wunschzielmarke {stand} /></li>
  {/snippet}
  <h3>Deine Drachen</h3>
  <ul class="liste-schlicht" data-ziele-drachen>
    {#each drachen as d (d.id)}{@render zeile(d.name, d.stand, () => oberflaeche.oeffne({ art: 'steckbrief', drachenId: d.id }))}{/each}
  </ul>
  {#if eier.length > 0}
    <h3>Deine Eier</h3>
    <ul class="liste-schlicht" data-ziele-eier>
      {#each eier as e (e.id)}{@render zeile(e.name, e.stand, () => oberflaeche.oeffne({ art: 'ei', eiId: e.id }))}{/each}
    </ul>
  {/if}
{/if}

<style>
  .ziele-kopf {
    margin-top: 0;
  }
  .ziele-wahl {
    display: grid;
    gap: 0.4rem;
    break-inside: avoid;
  }
  .ziele-wahl select {
    width: 100%;
  }
  li {
    break-inside: avoid;
    margin-bottom: 0.4rem;
  }
</style>
