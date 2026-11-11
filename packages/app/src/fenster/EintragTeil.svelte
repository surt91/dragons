<!--
  Eintragen ins Zuchtbuch (Schlupfbrief, Zuchtbuch): Knopf mit Gebühr; ist das Buch voll, nennt der Teil, wen der neue
  Eintrag ablöst (Vorschlag: der älteste Eintrag, lieber kein Rückdecker) und lässt ihn ändern.
-->
<script lang="ts">
  import { ZUCHTBUCH, freieZuchtbuchPlaetze, pruefeEintragung, trageInZuchtbuchEin, zuchtbuch } from '@drachen/kern';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { ersatzVorschlag, ortText } from '../lib/zucht.ts';
  import { alterText } from '../lib/texte.ts';

  interface Props {
    drachenId: string;
    /** Knopf klein (in Listen). */
    klein?: boolean;
  }

  let { drachenId, klein = false }: Props = $props();
  const s = $derived(spiel.stand);
  const voll = $derived(freieZuchtbuchPlaetze(s) <= 0);
  const linie = $derived(voll ? zuchtbuch(s) : []);
  const eingetragene = $derived(linie.filter((e) => e.eingetragen));
  let wahl = $state<string | undefined>(undefined);
  const ersetzt = $derived(voll ? (wahl && eingetragene.some((e) => e.id === wahl) ? wahl : ersatzVorschlag(s, linie)) : undefined);
  const name = $derived(s.drachen[drachenId]?.rufname ?? drachenId);
  const ersatzName = $derived(ersetzt ? linie.find((e) => e.id === ersetzt)?.rufname ?? ersetzt : '');

  function eintragen(): void {
    const weicht = ersetzt;
    spiel.tue((st) => trageInZuchtbuchEin(st, drachenId, weicht ? { ersetzt: weicht } : {}), weicht ? `${name} steht jetzt im Zuchtbuch; ${ersatzName} ist ausgetragen.` : `${name} steht jetzt im Zuchtbuch.`);
  }
</script>

<div class="eintrag" class:klein>
  {#if voll}
    <p class="klein voll">
      <Piktogramm name="warnung" />
      <span>Das Zuchtbuch ist voll ({ZUCHTBUCH.plaetze} von {ZUCHTBUCH.plaetze}). Ein neuer Eintrag löst <strong>{ersatzName || 'einen älteren Eintrag'}</strong> ab.</span>
    </p>
    <label class="feld klein"><span>Dafür weicht</span>
      <select value={ersetzt} onchange={(e) => (wahl = e.currentTarget.value)}>
        {#each eingetragene as e (e.id)}<option value={e.id}>{e.rufname} – {ortText(e).kurz}, {alterText(e.alterWochen)}{e.rueckdecker ? ', Rückdecker' : ''}{e.lebt ? '' : ', verabschiedet'}</option>{/each}
      </select>
    </label>
  {/if}
  <Aktionsknopf art={klein ? 'klein' : ''} grund={pruefeEintragung(s, drachenId, ersetzt)} onclick={eintragen}>
    <Piktogramm name="buch" /> Ins Zuchtbuch ({ZUCHTBUCH.gebuehrJeJahr} Gold im Jahr)
  </Aktionsknopf>
</div>

<style>
  .eintrag {
    display: grid;
    gap: 0.4rem;
    justify-items: start;
  }
  .voll {
    display: flex;
    gap: 0.4rem;
    align-items: flex-start;
    margin: 0;
  }
  .feld {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
</style>
