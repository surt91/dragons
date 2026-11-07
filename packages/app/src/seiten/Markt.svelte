<!--
  Markt: Händlerangebot (Aussehen, grobe Art, Zertifikate), Kaufen mit Hinderungsgrund,
  Verkaufen mit Preis und Stallausbau.
-->
<script lang="ts">
  import {
    MARKT, angebotsInfo, artBezeichnung, aussehenVon, baueAus, belegteBoxen, gebaeudeInfo, kaufeDrache, pruefeKauf,
    stallDrachen, verkaufeDrache, verkaufspreis,
  } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import Drachenkarte from '../lib/komponenten/Drachenkarte.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { link } from '../lib/navigation.svelte.ts';
  import {
    alterText, formatAnteil, formatGold, geschlechtText, geschlechtZeichen, groessenFaktor, phaseName, zertifikatText,
  } from '../lib/texte.ts';

  const s = $derived(spiel.stand);
  const angebote = $derived(s.markt.angebot.map((a) => ({ info: angebotsInfo(s, a.id), drache: a.drache })));
  const eigene = $derived(stallDrachen(s));
  const belegt = $derived(belegteBoxen(s));
  const stall = $derived(gebaeudeInfo(s, 'stall'));
  const auffrischenIn = $derived(Math.max(1, MARKT.auffrischenAlleWochen - (s.woche - s.markt.aufgefrischt)));
  const saettigung = $derived(Object.entries(s.markt.saettigung).filter(([, x]) => x > 0.005));

  let verkaufFragen = $state<string | null>(null);

  function kaufen(id: string, name: string, preis: number): void {
    spiel.tue((st) => kaufeDrache(st, id), `${name} gehört jetzt zu deinem Gestüt (${formatGold(preis)}).`);
  }

  function verkaufen(id: string, name: string): void {
    verkaufFragen = null;
    spiel.tueMit(
      (st) => verkaufeDrache(st, id),
      (r) => `${name} verkauft für ${formatGold(r.erloes)}${r.rufAenderung ? ` (Ruf ${r.rufAenderung > 0 ? '+' : ''}${r.rufAenderung})` : ''}.`,
    );
  }
</script>

<Seitenkopf titel="Markt" symbol="waage">
  <p>Der Händler bietet Wildfänge und Züchtertiere an. Vor dem Kauf siehst du nur Aussehen, grobe Art, Alter und Zertifikate.</p>
</Seitenkopf>

<section aria-labelledby="angebot-titel" class="abschnitt">
  <h2 id="angebot-titel" class="zier">Angebot</h2>
  <p class="leise klein">Neues Angebot in {auffrischenIn} {auffrischenIn === 1 ? 'Woche' : 'Wochen'}. Stall: {belegt} von {stall.kapazitaet} Boxen belegt.</p>
  {#if angebote.length === 0}
    <p class="leise">Der Händler hat gerade nichts im Angebot.</p>
  {:else}
    <div class="raster" style:--spalte="16rem">
      {#each angebote as { info, drache } (info.id)}
        <Drachenkarte
          name={info.name}
          aussehen={info.aussehen}
          skala={groessenFaktor(drache, s.woche)}
          eckdaten={[info.art, `${geschlechtZeichen(info.geschlecht)} ${geschlechtText(info.geschlecht)}`, alterText(info.alterWochen)]}
        >
          {#snippet abzeichen()}
            <span class="abzeichen">{phaseName(info.lebensphase)}</span>
            <span class="abzeichen {info.quelle === 'wildfang' ? '' : 'see'}">{info.quelle === 'wildfang' ? 'Wildfang' : 'vom Züchter'}</span>
          {/snippet}
          {#if info.zertifikate.length > 0}
            <ul class="zertifikate klein">
              {#each info.zertifikate as z, i (i)}<li><Piktogramm name="haken" /> {zertifikatText(z)}</li>{/each}
            </ul>
          {:else}
            <p class="klein leise">keine Zertifikate</p>
          {/if}
          <div class="preis">
            <strong class="ziffern">{formatGold(info.preis)}</strong>
            <Aktionsknopf art="klein" grund={pruefeKauf(s, info.id)} onclick={() => kaufen(info.id, info.name, info.preis)}>
              <Piktogramm name="waage" /> Kaufen
            </Aktionsknopf>
          </div>
        </Drachenkarte>
      {/each}
    </div>
  {/if}
</section>

<div class="zweispaltig">
  <section class="blatt" aria-labelledby="verkauf-titel">
    <h2 id="verkauf-titel" class="zier">Verkaufen</h2>
    <p class="klein leise">
      Verkäufe sättigen den Markt einer Art und drücken den Preis; mittelmäßige Tiere kosten Ruf, gute bringen Ruf.
      {#if saettigung.length > 0}Sättigung: {saettigung.map(([art, x]) => `${art} −${formatAnteil(x)}`).join(', ')}.{/if}
    </p>
    <ul class="verkauf">
      {#each eigene as d (d.id)}
        {@const genannt = s.wettbewerb.offeneStarts.some((x) => x.drachenId === d.id)}
        <li>
          <DrachenBild aussehen={aussehenVon(d, s.woche)} alt="" groesse="mini" skala={groessenFaktor(d, s.woche)} />
          <span>
            <a href={link('drache', d.id)}>{d.name}</a><br />
            <span class="klein leise">{artBezeichnung(d.artanteile)} · {geschlechtZeichen(d.geschlecht)}</span>
          </span>
          <span class="ziffern">{formatGold(verkaufspreis(s, d.id))}</span>
          {#if verkaufFragen === d.id}
            <span class="reihe" role="group" aria-label="Verkauf von {d.name} bestätigen">
              <button class="knopf klein" type="button" onclick={() => verkaufen(d.id, d.name)}>Ja, verkaufen</button>
              <button class="knopf leise klein" type="button" onclick={() => (verkaufFragen = null)}>Abbrechen</button>
            </span>
          {:else}
            <Aktionsknopf art="leise klein" grund={genannt ? 'für einen Wettbewerb genannt' : null} onclick={() => (verkaufFragen = d.id)}>
              Verkaufen …
            </Aktionsknopf>
          {/if}
        </li>
      {/each}
    </ul>
  </section>

  <section class="blatt pergament" aria-labelledby="stall-titel">
    <h2 id="stall-titel" class="zier"><Piktogramm name="stall" /> Stallungen</h2>
    <p>
      {stall.stufenName}: {belegt} von {stall.kapazitaet} Boxen belegt. Schlüpflinge wohnen noch im Bruthaus; ohne
      eigene Box kostet jedes Tier Notunterbringung.
    </p>
    {#if stall.naechsteStufe}
      <Aktionsknopf
        grund={stall.ausbauGrund}
        onclick={() => spiel.tue((st) => baueAus(st, 'stall'), `Der ${stall.naechsteStufe?.name} ist fertig.`)}
      >
        <Piktogramm name="plus" /> Ausbau zum {stall.naechsteStufe.name} ({stall.naechsteStufe.kapazitaet} Boxen, {formatGold(stall.naechsteStufe.preis)})
      </Aktionsknopf>
    {/if}
  </section>
</div>

<style>
  .abschnitt {
    margin-bottom: var(--a5);
  }
  .zertifikate {
    list-style: none;
    margin: var(--a1) 0 0;
    padding: 0;
    display: grid;
    gap: 0.1rem;
    color: #2f4419;
  }
  .preis {
    display: flex;
    justify-content: space-between;
    align-items: start;
    gap: var(--a3);
    margin-top: var(--a2);
  }
  .preis strong {
    font-family: var(--schrift-titel);
    font-variation-settings: 'SOFT' 100;
    font-size: 1.2rem;
    padding-top: 0.3rem;
  }
  .zweispaltig {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
    gap: var(--a5);
    align-items: start;
  }
  @media (max-width: 900px) {
    .zweispaltig {
      grid-template-columns: 1fr;
    }
  }
  .verkauf {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--a2);
  }
  .verkauf li {
    display: grid;
    grid-template-columns: 6rem 1fr auto auto;
    gap: var(--a3);
    align-items: center;
    padding-bottom: var(--a2);
    border-bottom: 1px solid rgb(110 80 40 / 0.15);
  }
  .verkauf li :global(.drachenbild) {
    width: 6rem;
  }
</style>
