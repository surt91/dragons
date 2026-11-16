<!--
  Truhe im Trophäenzimmer (ADR 0023, ADR 0026): was gerade nicht ausgestellt ist, Trophäen und Fundstücke getrennt, dazu
  die Ehrenplätze (Podeste). Der Weg über Liste und Tastatur; im Raum zieht man die Stücke aus der Leiste der Truhe.
  Ein Stück lässt sich aufstellen (öffnet das Einräumen des passenden Möbels mit dem Stück gewählt) oder auf einen
  Ehrenplatz stellen: „Ehrenplatz“ zeigt die Plätze; ein freier nimmt es auf, auf einem belegten wird nach einer
  Rückfrage getauscht (zwei Kern-Aktionen hintereinander: das alte Stück in die Truhe, das neue auf den Platz).
  Haken: `data-truhe`, `data-stueck` (Schlüssel), `data-ehrenplatz` (Platz) mit `data-belegt` (Schlüssel), `data-wahl`
  (Platz zum Aufstellen), `data-tausch`.
-->
<script lang="ts">
  import {
    AUSSTELLORT, type AusstellstueckInfo, type StueckArt, legeInsLager, pruefeAufstellen, pruefeInsLager, stelleAuf, trophaeenzimmer,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import StueckBild from '../lib/komponenten/StueckBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { RASTER } from '../lib/trophaeenzimmer.ts';
  import { stueckText } from '../raeume/trophaeen.ts';

  let { schliessen }: { schliessen: () => void } = $props();

  const ABSCHNITT = { trophaee: 'Trophäen', fundstueck: 'Fundstücke' } as const satisfies Record<StueckArt, string>;
  const ARTEN = Object.keys(ABSCHNITT) as StueckArt[];

  const s = $derived(spiel.stand);
  const zimmer = $derived(trophaeenzimmer(s));
  /** Stück, für das gerade die Ehrenplätze zur Wahl stehen. */
  let wahl = $state<string | null>(null);
  /** Rückfrage zum Tausch: Stück und Platz. */
  let tausch = $state<{ stueck: AusstellstueckInfo; platz: number } | null>(null);

  /** Das Möbel mit Raster, in das ein Stück dieser Art gehört (`AUSSTELLORT` im Kern). */
  const rasterFuer = (x: AusstellstueckInfo) => RASTER.find((m) => AUSSTELLORT[m].nimmt[x.art]);

  function aufstellen(x: AusstellstueckInfo): void {
    const moebel = rasterFuer(x);
    if (moebel) oberflaeche.oeffne({ art: 'einraeumen', moebel, stueck: x.schluessel });
  }

  /** Grund gegen diesen Ehrenplatz; ist er belegt, zählt der Tausch (das alte Stück liegt dann erst in der Truhe). */
  function platzGrund(x: AusstellstueckInfo, platz: number): string | null {
    const alt = zimmer.ehrenplaetze[platz];
    return pruefeAufstellen(alt ? legeInsLager(s, alt.stueck) : s, x.stueck, { ort: 'ehrenplatz', platz });
  }

  function aufDenEhrenplatz(x: AusstellstueckInfo, platz: number): void {
    const alt = zimmer.ehrenplaetze[platz];
    if (alt && (tausch?.stueck.schluessel !== x.schluessel || tausch.platz !== platz)) {
      tausch = { stueck: x, platz };
      return;
    }
    if (spiel.tue((st) => stelleAuf(alt ? legeInsLager(st, alt.stueck) : st, x.stueck, { ort: 'ehrenplatz', platz }))) {
      tausch = null;
      wahl = null;
    }
  }
</script>

<Fenster titel="Truhe" untertitel="{zimmer.truhe.length} im Lager" breite="mittel" onschliessen={schliessen}>
  <div class="truhe-inhalt" data-truhe>
    <section>
      <h3>Ehrenplätze<Info von="ehrenplatz" /></h3>
      <ul class="liste-schlicht truhe-liste">
        {#each zimmer.ehrenplaetze as e, i (i)}
          <li class="truhe-zeile" data-ehrenplatz={i} data-belegt={e?.schluessel}>
            <span class="truhe-nummer">{i + 1}</span>
            {#if e}
              <StueckBild stueck={e} massstab={0.4} />
              <span class="truhe-name">{stueckText(e)}</span>
              <Aktionsknopf art="leise klein" grund={pruefeInsLager(s, e.stueck)} onclick={() => spiel.tue((st) => legeInsLager(st, e.stueck))}>In die Truhe</Aktionsknopf>
            {:else}
              <span class="truhe-name klein leise">Frei.</span>
            {/if}
          </li>
        {/each}
      </ul>
      {#if tausch}
        {@const alt = zimmer.ehrenplaetze[tausch.platz]}
        <div class="truhe-rueckfrage" role="alertdialog" aria-label="Tauschen?" data-tausch>
          <p class="klein">{alt?.name} kommt dafür in die Truhe.</p>
          <div class="reihe">
            <button class="knopf klein" type="button" onclick={() => tausch && aufDenEhrenplatz(tausch.stueck, tausch.platz)}>Tauschen</button>
            <button class="knopf leise klein" type="button" onclick={() => (tausch = null)}>Abbrechen</button>
          </div>
        </div>
      {/if}
    </section>

    {#each ARTEN as art (art)}
      {@const liste = zimmer.truhe.filter((x) => x.art === art)}
      <section>
        <h3>{ABSCHNITT[art]}</h3>
        {#if liste.length === 0}
          <p class="klein leise">Keine in der Truhe.</p>
        {:else}
          <ul class="liste-schlicht truhe-liste">
            {#each liste as x (x.schluessel)}
              <li class="truhe-eintrag" data-stueck={x.schluessel}>
                <div class="truhe-zeile">
                  <StueckBild stueck={x} massstab={0.4} />
                  <span class="truhe-name">
                    {stueckText(x)}
                    {#if x.nurOben}<span class="klein leise"> · groß<Info von="grosseTrophaee" /></span>{/if}
                    {#if x.art === 'fundstueck'}<span class="klein leise"> · {x.fundstueck.seltenheitName}</span>{/if}
                  </span>
                  <span class="truhe-knoepfe">
                    <button class="knopf leise klein" type="button" onclick={() => aufstellen(x)}>Aufstellen</button>
                    <button class="knopf leise klein" type="button" aria-expanded={wahl === x.schluessel} onclick={() => (wahl = wahl === x.schluessel ? null : x.schluessel)}>Ehrenplatz</button>
                  </span>
                </div>
                {#if wahl === x.schluessel}
                  <div class="truhe-plaetze" role="group" aria-label="Ehrenplatz wählen">
                    {#each zimmer.ehrenplaetze as e, i (i)}
                      <span data-wahl={i}>
                        <Aktionsknopf art="leise klein" grund={platzGrund(x, i)} onclick={() => aufDenEhrenplatz(x, i)}>
                          {e ? `Statt ${e.name}` : `Ehrenplatz ${i + 1}`}
                        </Aktionsknopf>
                      </span>
                    {/each}
                  </div>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    {/each}
  </div>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'einraeumen', moebel: 'pokalschrank' })}>Pokalschrank</button>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'einraeumen', moebel: 'vitrine' })}>Vitrine</button>
    <button class="knopf" type="button" onclick={schliessen}>Fertig</button>
  {/snippet}
</Fenster>

<style>
  .truhe-inhalt {
    display: grid;
    gap: var(--a4);
  }
  .truhe-inhalt h3 {
    margin: 0 0 var(--a2);
  }
  .truhe-liste {
    display: grid;
    gap: var(--a1);
  }
  .truhe-zeile {
    display: flex;
    align-items: center;
    gap: var(--a3);
  }
  .truhe-nummer {
    min-width: 1.4em;
    font-weight: bold;
    text-align: center;
  }
  .truhe-name {
    flex: 1;
    line-height: 1.2;
  }
  .truhe-knoepfe,
  .truhe-plaetze {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2);
    justify-content: flex-end;
  }
  .truhe-plaetze {
    margin: var(--a1) 0 var(--a2);
  }
  .truhe-rueckfrage {
    margin-top: var(--a2);
    padding: var(--a2) var(--a3);
    border: var(--rand);
    background: var(--papier-hell);
  }
</style>
