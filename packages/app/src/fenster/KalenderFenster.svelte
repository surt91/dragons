<!--
  Wandkalender (Kontor): Datum, Jahreszeit mit ihren besonderen Tagen, die nächsten Festtage (mit Meisterschaft),
  das eigene Hoffest (ADR 0049), was gerade ansteht (Halt-Anlässe, offene Starts, Eier, die bald an einen Halter gehen) und „Weiter“ bzw. „Nur eine
  Woche“ – dieselben Funktionen wie in der Leiste. Von hier aus auch der Plan der Jahreszeit.
-->
<script lang="ts">
  import { BRUT, angesetztesFest, besondereTage, festGrund, festtagVorschau, jahreszeitplan, kalender } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { haltKurz, offeneHalte } from '../lib/halte.ts';
  import { anzahl, jahreszeitName } from '../lib/texte.ts';
  import { festtagText, meisterschaftName } from '../lib/disziplinen.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const datum = $derived(kalender(s.woche));
  const tage = $derived(besondereTage(s));
  const plan = $derived(jahreszeitplan(s));
  const festtage = $derived(festtagVorschau(s, 4));
  const hoffest = $derived(angesetztesFest(s));
  const offen = $derived(offeneHalte(s));
  const starts = $derived(s.wettbewerb.offeneStarts.length);
  const abgabe = $derived(Object.values(s.eier).filter((e) => e.zustand === 'gelagert' && e.gelegt + BRUT.lagerWochen - s.woche <= 1).length);
  const grund = $derived(oberflaeche.weiterGrund);
  const wann = (w: number): string => (w === s.woche ? 'diese Woche' : w - s.woche === 1 ? 'nächste Woche' : `in ${w - s.woche} Wochen`);
</script>

<Fenster titel="Wandkalender" untertitel="{jahreszeitName(datum.jahreszeit)}, Woche {datum.wocheImJahr}, Jahr {datum.jahr}" onschliessen={schliessen}>
  <h3 class="erste"><Piktogramm name="kalender" /> {jahreszeitName(datum.jahreszeit)}</h3>
  <ul class="liste-schlicht">
    <li class="reihe"><Piktogramm name="herz" /> <span>Vorhaben<Info von="vorhaben" />: {plan.vorhaben ? `${plan.vorhaben.name}${plan.vorhaben.zielName ? ` mit ${plan.vorhaben.zielName}` : ''}` : 'noch keines gewählt'}</span></li>
    <li class="reihe"><Piktogramm name="stern" /> <span>Besondere Tage<Info von="besondererTag" />: noch {tage.uebrig} von {tage.gesamt}, bis Woche {kalender(tage.letzteWoche).wocheImJahr}</span></li>
    {#each offen as h (h.schluessel)}<li class="reihe"><Piktogramm name="warnung" /> Offen: {haltKurz(s, h)}</li>{/each}
    {#if starts > 0}<li class="reihe"><Piktogramm name="pokal" /> {anzahl(starts, 'offener Start', 'offene Starts')}</li>{/if}
    {#if abgabe > 0}<li class="reihe"><Piktogramm name="ei" /> {anzahl(abgabe, 'ungebrütetes Ei geht', 'ungebrütete Eier gehen')} am Wochenende an einen Halter.</li>{/if}
  </ul>
  <h3><Piktogramm name="pokal" /> Festtage<Info von="festtag" /></h3>
  <ul class="liste-schlicht">
    {#each festtage as f (f.id)}
      <li>
        <strong>{wann(f.woche)}</strong> (Woche {f.wocheImJahr}{f.jahr !== datum.jahr ? `, Jahr ${f.jahr}` : ''}): {f.name}
        {#if meisterschaftName(f)}<span class="abzeichen glut" data-meisterschaft={f.meisterschaft}><span aria-hidden="true">★</span> {meisterschaftName(f)}</span>{/if}
        <span class="klein leise">· {festtagText(f)}</span>
      </li>
    {/each}
  </ul>
  <h3><Piktogramm name="gestuet" /> Eigenes Hoffest<Info von="hoffest" /></h3>
  {#if hoffest}
    <p data-hoffest-angesetzt><strong>{wann(hoffest.woche)}</strong>: {hoffest.name}, {hoffest.art}</p>
  {:else}
    <Aktionsknopf art="leise" grund={festGrund(s)} onclick={() => oberflaeche.oeffne({ art: 'hoffest' })}><Piktogramm name="person" /> Zum Hoffest einladen</Aktionsknopf>
  {/if}
  {#if grund}<p class="klein"><Piktogramm name="warnung" /> {grund}</p>{/if}
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreszeit' })}><Piktogramm name="kalender" /> Plan der Jahreszeit</button>
    <button class="knopf leise" type="button" disabled={oberflaeche.beschaeftigt} onclick={() => oberflaeche.weiter(true)}>Nur eine Woche</button>
    <button class="knopf" type="button" disabled={oberflaeche.beschaeftigt} onclick={() => oberflaeche.weiter()}><Piktogramm name="pfeilRechts" /> Weiter</button>
  {/snippet}
</Fenster>

<style>
  .erste {
    margin-top: 0;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
</style>
