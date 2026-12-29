<!--
  Drachenhändlerin (Stadt): Angebot mit Aussehen, grober Art, Alter und Zertifikaten (kaufen braucht eine freie Box)
  sowie Verkauf eigener Drachen mit Preis.
-->
<script lang="ts">
  import {
    MARKT, angebotsInfo, belegteBoxen, kapazitaet, kaufeDrache, lebensphase, pruefeKauf, pruefeVerkauf, stallDrachen,
    standardArtVon, verkaufeDrache, verkaufspreis, verkaufsRuf,
    wunschzielStand,
  } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import { HAENDLER_REITER, type HaendlerReiter } from '../lib/fenster.ts';
  import Portraet from './Portraet.svelte';
  import Wunschzielmarke from '../lib/komponenten/Wunschzielmarke.svelte';
  import ArtAngabe from '../lib/komponenten/ArtAngabe.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { stadtspruch } from '../lib/spruchwahl.ts';
  import { seltenZuerst } from '../lib/zucht.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { alterText, anzahl, formatGold, geschlechtText, geschlechtZeichen, phaseName, rufText, verkauftText, zertifikatText } from '../lib/texte.ts';

  let { reiter: reiterStart, schliessen }: { reiter?: HaendlerReiter; schliessen: () => void } = $props();
  const spruch = stadtspruch('rieke');
  const s = $derived(spiel.stand);
  /** Angebote (seltene Arten zuerst, wie im Gehege) mit den Artanteilen des Tiers für Info und Abzeichen der seltenen Art. */
  const angebote = $derived(seltenZuerst(s.markt.angebot, (a) => a.drache.artanteile).map((a) => ({ ...angebotsInfo(s, a.id), artanteile: a.drache.artanteile })));
  const eigene = $derived(stallDrachen(s));
  const auffrischenIn = $derived(Math.max(1, MARKT.auffrischenAlleWochen - (s.woche - s.markt.aufgefrischt)));
  const REITER_NAME = { kaufen: 'Kaufen', verkaufen: 'Verkaufen' } as const satisfies Record<HaendlerReiter, string>;
  let reiter = $state<HaendlerReiter>(untrack(() => reiterStart ?? 'kaufen'));
  let verkaufFragen = $state<string | null>(null);
</script>

<Fenster breite="breit" titel="Drachenhändlerin Rieke" untertitel="Boxen: {belegteBoxen(s)} von {kapazitaet(s, 'stall')} belegt" aufnahmen={spruch.aufnahmen} onschliessen={schliessen}>
  {#snippet portraet()}<Portraet bild="portraets/haendlerin" name="Rieke" rolle="Drachenhändlerin" farbe="#7a3a2a" />{/snippet}
  <p class="rede">„{spruch.text}“<Info von="zertifikat" /></p>
  <div class="reiter" role="tablist" aria-label="Handel">
    {#each HAENDLER_REITER as r (r)}
      <button type="button" role="tab" aria-selected={reiter === r} onclick={() => (reiter = r)} data-reiter={r}>{REITER_NAME[r]}</button>
    {/each}
  </div>
  {#if reiter === 'kaufen'}
    <p class="klein leise">Neues Angebot in {anzahl(auffrischenIn, 'Woche', 'Wochen')}.</p>
    {#if angebote.length === 0}<p class="leise">Gerade ist nichts im Angebot.</p>{/if}
    <ul class="liste-schlicht">
      {#each angebote as a (a.id)}
        <li class="angebot" data-angebot={a.id} data-art={standardArtVon(a.artanteile) ?? 'mischling'}>
          <DrachenBild aussehen={a.aussehen} alt="" groesse="mini" grund="keiner" />
          <span>
            <ArtAngabe artanteile={a.artanteile} fett /> · {geschlechtZeichen(a.geschlecht)} {geschlechtText(a.geschlecht)} · {phaseName(a.lebensphase)}, {alterText(a.alterWochen)}<br />
            <span class="klein">{a.quelle === 'wildfang' ? 'Wildfang' : 'vom Züchter'}{a.zertifikate.length ? ` · ${a.zertifikate.map(zertifikatText).join(', ')}` : ' · keine Zertifikate'}</span>
            <Wunschzielmarke stand={wunschzielStand(s, a.aussehen)} />
          </span>
          <span class="preis"><strong>{formatGold(a.preis)}</strong>
            <Aktionsknopf art="leise klein" grund={pruefeKauf(s, a.id)} onclick={() => spiel.tue((st) => kaufeDrache(st, a.id), `Der Drache gehört jetzt zu deinem Gestüt (${formatGold(a.preis)}).`)}><Piktogramm name="waage" /> Kaufen</Aktionsknopf>
          </span>
        </li>
      {/each}
    </ul>
  {:else if reiter === 'verkaufen'}
    <p class="klein leise">Verkaufte Drachen verlassen deine Linie.<Info von="verkaufen" /></p>
    <ul class="liste-schlicht">
      {#each eigene as d (d.id)}
        <li class="angebot">
          <DrachenBild aussehen={drachenAussehen(s, d.id)} alt="" groesse="mini" grund="keiner" />
          <span><strong>{kurzname(d)}</strong><br />
            <span class="klein"><ArtAngabe artanteile={d.artanteile} /> · {geschlechtZeichen(d.geschlecht)} {geschlechtText(d.geschlecht)} · {phaseName(lebensphase(d, s.woche))}, {alterText(s.woche - d.geschluepft)}</span>
          </span>
          <span class="preis"><strong>{formatGold(verkaufspreis(s, d.id))}</strong>
            {#if verkaufFragen === d.id}
              <span class="reihe">
                {#if verkaufsRuf(s, d.id) !== 0}<span class="klein" data-verkauf-ruf>{rufText(verkaufsRuf(s, d.id))}</span>{/if}
                <button class="knopf moos klein" type="button" onclick={() => { verkaufFragen = null; spiel.tueMit((st) => verkaufeDrache(st, d.id), (r) => verkauftText(kurzname(d), r)); }}>Ja, verkaufen</button>
                <button class="knopf leise klein" type="button" onclick={() => (verkaufFragen = null)}>Nein</button>
              </span>
            {:else}
              <Aktionsknopf art="leise klein" grund={pruefeVerkauf(s, d.id)} onclick={() => (verkaufFragen = d.id)}>Verkaufen …</Aktionsknopf>
            {/if}
          </span>
        </li>
      {/each}
    </ul>
  {:else}
    {reiter satisfies never}
  {/if}
  {#snippet fuss()}<button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Auf Wiedersehen</button>{/snippet}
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
  .preis {
    display: grid;
    gap: 0.3rem;
    justify-items: end;
  }
</style>
