<!--
  Ausbau eines Gebäudes (Titelschild des Raums, Bautisch im Kontor, Anlagen, Labor): jetzige und nächste Stufe, Preis, Prüfgrund.
-->
<script lang="ts">
  import { type GebaeudeId, baueAus, gebaeudeInfo } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { gibtBild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { formatGold } from '../lib/texte.ts';
  import { gebaeudeBild } from '../lib/trainingsplatz.ts';
  import { ladeImHintergrund } from '../lib/vorladen/laden.ts';
  import { ausbauBilder } from '../lib/vorladen/quellen.ts';

  interface Props {
    gebaeude: GebaeudeId;
    schliessen: () => void;
  }

  let { gebaeude, schliessen }: Props = $props();
  const info = $derived(gebaeudeInfo(spiel.stand, gebaeude));
  const bildJetzt = $derived(gebaeudeBild(gebaeude, info.stufe));
  const bildNaechst = $derived(gebaeudeBild(gebaeude, info.stufe + 1));

  // Der Ausbau steht sofort: Die Räume der nächsten Stufe laden, während der Spieler den Bauplan liest
  $effect(() => {
    if (info.naechsteStufe) void ladeImHintergrund(ausbauBilder(spiel.stand, gebaeude));
  });

  function bauen(): void {
    const name = info.naechsteStufe?.name;
    spiel.tue((s) => baueAus(s, gebaeude), `Fertig: ${name}.`);
  }
</script>

<Fenster titel="Bauplan: {info.name}" untertitel="Stufe {info.stufe} von {info.hoechsteStufe}" onschliessen={schliessen}>
  <div class="stufen" class:fertig={!info.naechsteStufe}>
    <div class="stufe">
      {#if gibtBild(bildJetzt)}<img src={bildUrl(bildJetzt)} alt="" />{/if}
      <h3>Jetzt: {info.stufenName}</h3>
      <p>{info.beschreibung}</p>
      {#if info.einheit && info.stufe > 0}<p class="klein">{info.belegt} von {info.kapazitaet} {info.einheit} belegt</p>{/if}
    </div>
    {#if info.naechsteStufe}
      <div class="ausbau-pfeil" aria-hidden="true"><Piktogramm name="pfeilRechts" groesse="2rem" /></div>
      <div class="stufe naechste">
        {#if gibtBild(bildNaechst)}<img src={bildUrl(bildNaechst)} alt="" />{:else}<div class="bild-folgt">Bild folgt</div>{/if}
        <h3>Ausbau<Info von="ausbau" />: {info.naechsteStufe.name}</h3>
        <p>{info.naechsteStufe.beschreibung}</p>
        {#if info.einheit}<p class="klein">{info.naechsteStufe.kapazitaet} {info.einheit}</p>{/if}
        <p><strong>{formatGold(info.naechsteStufe.preis)}</strong></p>
      </div>
    {/if}
  </div>
  {#if !info.naechsteStufe}<p><Piktogramm name="haken" /> {info.name} ist voll ausgebaut.</p>{/if}
  {#snippet fuss()}
    {#if info.naechsteStufe}
      <Aktionsknopf grund={info.ausbauGrund} onclick={bauen}><Piktogramm name="plus" /> Ausbauen</Aktionsknopf>
    {/if}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .stufen {
    display: grid;
    /* gleich breite Spalten, auch bei breiten Bildern (Anlagen des Trainingsplatzes) */
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    gap: 1rem;
    align-items: start;
  }
  .stufe img {
    height: 9rem;
    max-width: 100%;
    object-fit: contain;
    margin: 0 auto 0.5rem;
    filter: drop-shadow(2px 4px 4px rgb(60 30 0 / 0.4));
  }
  .bild-folgt {
    display: grid;
    place-items: center;
    height: 9rem;
    border: 2px dashed rgb(110 80 40 / 0.5);
    border-radius: 2px;
    color: var(--tinte-leise);
    font-style: italic;
  }
  .ausbau-pfeil {
    align-self: center;
    color: var(--glut);
  }
  h3 {
    margin: 0.3rem 0;
  }
  p {
    margin: 0.2rem 0;
  }
  .naechste {
    padding: 0.6rem;
    border-radius: 2px;
    background: rgb(255 250 238 / 0.5);
    border: 1px solid rgb(110 80 40 / 0.3);
  }
  /* Smartphone quer (ADR 0066): das Bild neben dem Text */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .stufen {
      gap: 0.5rem;
    }
    .stufen.fertig {
      grid-template-columns: minmax(0, 1fr);
    }
    .stufe {
      display: flow-root;
    }
    .stufe img {
      float: left;
      width: 38%;
      height: auto;
      max-height: 11rem;
      margin: 0 0.8rem 0 0;
    }
  }
</style>
