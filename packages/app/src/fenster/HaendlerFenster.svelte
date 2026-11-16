<!--
  Drachenhändlerin (Stadt): Angebot mit Aussehen, grober Art, Alter und Zertifikaten (kaufen braucht eine freie Box),
  Verkauf eigener Drachen mit Preis, Ausrüstung für Ausflüge (ADR 0024: Laterne, Seil, Spaten, Proviant; Angebot,
  Preis und Sperrgrund aus dem Kern, `gegenstandsAngebot`), was das Gestüt schon hat, ist als im Besitz markiert.
-->
<script lang="ts">
  import {
    MARKT, angebotsInfo, belegteBoxen, gegenstandsAngebot, kapazitaet, kaufeDrache, kaufeGegenstand, pruefeKauf, stallDrachen, verkaufeDrache,
    verkaufspreis,
  } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import type { HaendlerReiter } from '../lib/fenster.ts';
  import Portraet from './Portraet.svelte';
  import ArtAngabe from '../lib/komponenten/ArtAngabe.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { seltenZuerst } from '../lib/zucht.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { alterText, formatGold, geschlechtText, geschlechtZeichen, phaseName, zertifikatText } from '../lib/texte.ts';

  let { reiter: reiterStart, schliessen }: { reiter?: HaendlerReiter; schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  /** Angebote (seltene Arten zuerst, wie im Gehege) mit den Artanteilen des Tiers für Info und Abzeichen der seltenen Art. */
  const angebote = $derived(seltenZuerst(s.markt.angebot, (a) => a.drache.artanteile).map((a) => ({ ...angebotsInfo(s, a.id), artanteile: a.drache.artanteile })));
  const eigene = $derived(stallDrachen(s));
  const auffrischenIn = $derived(Math.max(1, MARKT.auffrischenAlleWochen - (s.woche - s.markt.aufgefrischt)));
  const ausruestung = $derived(gegenstandsAngebot(s));
  let reiter = $state<HaendlerReiter>(untrack(() => reiterStart ?? 'kaufen'));
  let verkaufFragen = $state<string | null>(null);
</script>

<Fenster breite="breit" titel="Drachenhändlerin Rieke" untertitel="Boxen: {belegteBoxen(s)} von {kapazitaet(s, 'stall')} belegt" onschliessen={schliessen}>
  {#snippet portraet()}<Portraet bild="portraets/haendlerin" name="Rieke" rolle="Drachenhändlerin" farbe="#7a3a2a" />{/snippet}
  <p class="rede">„Wildfänge und Züchtertiere! Die Zertifikate<Info von="zertifikat" /> lügen nicht.“</p>
  <div class="reiter" role="tablist" aria-label="Handel">
    <button type="button" role="tab" aria-selected={reiter === 'kaufen'} onclick={() => (reiter = 'kaufen')}>Kaufen</button>
    <button type="button" role="tab" aria-selected={reiter === 'verkaufen'} onclick={() => (reiter = 'verkaufen')}>Verkaufen</button>
    <button type="button" role="tab" aria-selected={reiter === 'ausruestung'} onclick={() => (reiter = 'ausruestung')} data-reiter="ausruestung">Ausrüstung</button>
  </div>
  {#if reiter === 'kaufen'}
    <p class="klein leise">Neues Angebot in {auffrischenIn} {auffrischenIn === 1 ? 'Woche' : 'Wochen'}.</p>
    {#if angebote.length === 0}<p class="leise">Gerade ist nichts im Angebot.</p>{/if}
    <ul class="liste-schlicht">
      {#each angebote as a (a.id)}
        <li class="angebot">
          <DrachenBild aussehen={a.aussehen} alt="" groesse="mini" grund="keiner" />
          <span>
            <ArtAngabe artanteile={a.artanteile} fett /> · {geschlechtZeichen(a.geschlecht)} {geschlechtText(a.geschlecht)} · {phaseName(a.lebensphase)}, {alterText(a.alterWochen)}<br />
            <span class="klein">{a.quelle === 'wildfang' ? 'Wildfang' : 'vom Züchter'}{a.zertifikate.length ? ` · ${a.zertifikate.map(zertifikatText).join(', ')}` : ' · keine Zertifikate'}</span>
          </span>
          <span class="preis"><strong>{formatGold(a.preis)}</strong>
            <Aktionsknopf art="klein" grund={pruefeKauf(s, a.id)} onclick={() => spiel.tue((st) => kaufeDrache(st, a.id), `Der Drache gehört jetzt zu deinem Gestüt (${formatGold(a.preis)}).`)}><Piktogramm name="waage" /> Kaufen</Aktionsknopf>
          </span>
        </li>
      {/each}
    </ul>
  {:else if reiter === 'ausruestung'}
    <p class="klein leise">Für Ausflüge, gehört dem Gestüt<Info von="ausruestung" />.</p>
    <ul class="liste-schlicht" data-ausruestung-angebot>
      {#each ausruestung as g (g.id)}
        <li class="angebot ware" data-gegenstand={g.id} data-besessen={g.besessen ? '' : undefined}>
          <span><strong>{g.name}</strong>{#if g.besessen} <span class="abzeichen moos">im Besitz</span>{/if}<br /><span class="klein">{g.beschreibung}</span></span>
          <span class="preis">{#if g.preis !== null}<strong>{formatGold(g.preis)}</strong>{/if}
            {#if !g.besessen}
              <Aktionsknopf art="klein" grund={g.grund} onclick={() => spiel.tue((st) => kaufeGegenstand(st, g.id), `${g.name} gehört jetzt dem Gestüt.`)}><Piktogramm name="waage" /> Kaufen</Aktionsknopf>
            {/if}
          </span>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="klein leise">Verkaufte Drachen verlassen deine Linie.<Info von="verkaufen" /></p>
    <ul class="liste-schlicht">
      {#each eigene as d (d.id)}
        {@const genannt = s.wettbewerb.offeneStarts.some((x) => x.drachenId === d.id)}
        <li class="angebot">
          <DrachenBild aussehen={drachenAussehen(s, d.id)} alt="" groesse="mini" grund="keiner" />
          <span><strong>{kurzname(d)}</strong></span>
          <span class="preis"><strong>{formatGold(verkaufspreis(s, d.id))}</strong>
            {#if verkaufFragen === d.id}
              <span class="reihe">
                <button class="knopf klein" type="button" onclick={() => { verkaufFragen = null; spiel.tueMit((st) => verkaufeDrache(st, d.id), (r) => `${kurzname(d)} verkauft für ${formatGold(r.erloes)}.`); }}>Ja, verkaufen</button>
                <button class="knopf leise klein" type="button" onclick={() => (verkaufFragen = null)}>Nein</button>
              </span>
            {:else}
              <Aktionsknopf art="leise klein" grund={genannt ? 'Für einen Festtag genannt.' : null} onclick={() => (verkaufFragen = d.id)}>Verkaufen …</Aktionsknopf>
            {/if}
          </span>
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Auf Wiedersehen</button>{/snippet}
</Fenster>

<style>
  .rede {
    font-family: var(--schrift-titel);
    font-style: italic;
  }
  .angebot {
    display: grid;
    grid-template-columns: 7rem 1fr auto;
    gap: 0.8rem;
    align-items: center;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid rgb(110 80 40 / 0.2);
  }
  .angebot :global(.drachenbild) {
    width: 7rem;
  }
  .angebot.ware {
    grid-template-columns: 1fr auto;
  }
  .preis {
    display: grid;
    gap: 0.3rem;
    justify-items: end;
  }
</style>
