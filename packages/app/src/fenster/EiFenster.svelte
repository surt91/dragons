<!--
  Ei-Fenster (Bruthaus): Eltern, Art, Legewoche, Zustand; mit Schierlampe Geschlecht, Vitalität und Element;
  ausbrüten, abgeben oder Brutpflege einplanen.
-->
<script lang="ts">
  import {
    BRUT, bruteAus, eiInfo, eiPreis, gibEiAb, moeglicheTagewerke, planeTagewerk, pruefeAusbrueten, pruefeEiAbgabe,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import EiBild from '../lib/komponenten/EiBild.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText, formatAnteil, formatGold } from '../lib/texte.ts';

  interface Props {
    eiId: string;
    schliessen: () => void;
  }

  let { eiId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const info = $derived(s.eier[eiId] ? eiInfo(s, eiId) : null);
  const pflege = $derived(info?.zustand === 'nest' ? moeglicheTagewerke(s, eiId)[0] : undefined);
  const wochen = (n: number) => (n <= 0 ? 'am Wochenende' : `in ${n} ${n === 1 ? 'Woche' : 'Wochen'}`);
</script>

{#if info}
  <Fenster titel="Ei von {info.mutter.name} × {info.vater.name}" untertitel={info.art} onschliessen={schliessen}>
    <div class="aufbau">
      <EiBild ei={info.aussehen} hoehe={150} alt="Ei: Schale und Zeichnung" />
      <dl class="steckbrief">
        <dt>Gelegt</dt><dd>{datumText(info.gelegt)}</dd>
        {#if info.zustand === 'nest'}
          <dt>Im Nest</dt><dd>seit {datumText(info.brutBeginn ?? info.gelegt).split(' · ')[0]}, bei {info.bruttemperatur} °C</dd>
          <dt>Schlupf</dt><dd>{info.schlupfWoche !== null ? wochen(info.schlupfWoche - s.woche) : '–'}</dd>
          <dt>Brutpflege</dt><dd>{info.brutpflege} Tagewerk{info.brutpflege === 1 ? '' : 'e'}</dd>
        {:else}
          <dt>Zustand</dt><dd>ungebrütet in der Eierkiste</dd>
          <dt>Verdirbt</dt><dd>{info.verfaelltWoche !== null ? wochen(info.verfaelltWoche - s.woche - 1) : '–'}</dd>
        {/if}
      </dl>
    </div>
    {#if info.schierlampe}
      {@const b = info.schierlampe}
      <h3><Piktogramm name="auge" /> Schierlampe</h3>
      <ul class="liste-schlicht">
        <li>Geschlecht: <strong>{b.genetischesGeschlecht === 'weiblich' ? 'Weibchen' : 'Männchen'}</strong>{b.genetischesGeschlecht === 'maennlich' && b.umkehrWahrscheinlichkeit > 0 ? ` – bei ${b.temperatur} °C wird es zu ${formatAnteil(b.umkehrWahrscheinlichkeit)} ein Weibchen` : ''}</li>
        <li>Vitalität {formatAnteil(b.vitalitaet)}, Schlupfchance bei {b.temperatur} °C: <strong>{formatAnteil(b.schlupfchance)}</strong></li>
        <li>Elementanlage: <strong>{b.element.name}</strong></li>
      </ul>
    {:else}
      <p class="hinweis klein"><Piktogramm name="info" /> <span>Geschlecht, Vitalität und Element zeigt die Schierlampe auf dem Wandbord. Schale und Zeichnung verraten schon etwas: Albino-Eier sind fast weiß und glatt.</span></p>
    {/if}
    <p class="klein leise">Ungebrütete Eier verderben nach {BRUT.lagerWochen} Wochen. Die Temperatur beim Einlegen bestimmt Brutdauer, Schlupfchance und – ab 32 °C – das Geschlecht.</p>
    {#snippet fuss()}
      {#if info.zustand === 'gelagert'}
        <Aktionsknopf grund={pruefeAusbrueten(s, eiId)} onclick={() => spiel.tue((st) => bruteAus(st, eiId), 'Das Ei liegt jetzt im Nest.')}><Piktogramm name="ei" /> Ins Nest legen</Aktionsknopf>
        <Aktionsknopf art="leise" grund={pruefeEiAbgabe(s, eiId)} onclick={() => { if (spiel.tueMit((st) => gibEiAb(st, eiId), (r) => `Das Ei ging an den Verband (${formatGold(r.erloes)}).`)) schliessen(); }}>
          An den Verband ({formatGold(eiPreis(s, eiId))})
        </Aktionsknopf>
      {:else if pflege}
        <Aktionsknopf grund={pflege.grund} onclick={() => spiel.tue((st) => planeTagewerk(st, pflege.tagewerk), 'Brutpflege geplant.')}><Piktogramm name="herz" /> Brutpflege (1 Tagewerk)</Aktionsknopf>
      {/if}
      <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'temperatur' })}>Temperatur</button>
      <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Ei" breite="schmal" onschliessen={schliessen}><p>Dieses Ei gibt es nicht mehr – es ist geschlüpft, verdorben oder abgegeben.</p></Fenster>
{/if}

<style>
  .aufbau {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1.5rem;
    align-items: center;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
</style>
