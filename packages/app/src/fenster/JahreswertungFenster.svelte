<!--
  Jahreswertung der Gestüte (Anschlagbrett, Pokalschrank, Ergebnisse), gesetzt als Kontobuch: Zeilenlinien in blauer
  Tinte, rote Spaltenlinien vor Punkten und Plätzen, Medaillen als Lasur mit Tintenrand. Oben steht je Liga und Disziplin eine Karte
  mit dem eigenen Rang, den Punkten und dem Abstand zum Nachbarn; ein Klick wählt die Wertung. Der Kampf zählt in der
  Tabelle der Kampfliga (ADR 0033, `LigaTabelle`); ihr Erster bekommt am Jahresende den Ligapokal. Darunter steht nur
  die gewählte Rangliste aller neun Gestüte: Rang (Platz 1 bis 3 als Medaille), Punkte mit Balken und die Plätze
  1 bis 4 in eigenen Spalten. Das eigene Gestüt ist hervorgehoben; die Gestüte der Rivalen mit Züchter öffnen ihre
  Dossier (ADR 0027, ADR 0030; nur bei Rivalen, denen das Gestüt begegnet ist). Dazu die bisherigen Ehrungen. Bei
  abgeschlossenen Jahren führt ein Knopf zur Seite der Gestütschronik (ADR 0052).
-->
<script lang="ts">
  import EigenMarke from '../lib/komponenten/EigenMarke.svelte';
  import { DISZIPLINEN, DISZIPLIN_NAMEN, JAHRESWERTUNG, LIGEN, chronikJahre, eigeneZeile, jahreswertung, kalender, rivaleBegegnet, wertungsTitel, zuechter, type Wertungstabelle } from '@drachen/kern';
  import LigaTabelle from '../lib/komponenten/LigaTabelle.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { DISZIPLIN_ANZEIGE } from '../lib/disziplinen.ts';

  let { jahr: jahrStart, schliessen }: { jahr?: number; schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const jahr = $derived(kalender(s.woche).jahr);
  let gewaehlt = $state<number | null>(null);
  /** Zu Jahresbeginn (noch nichts gewertet) zeigt das Fenster zuerst das abgelaufene Jahr. */
  const vorgabe = $derived(jahr > 1 && jahreswertung(s, jahr).gewertet === 0 ? jahr - 1 : jahr);
  const wertung = $derived(jahreswertung(s, gewaehlt ?? jahrStart ?? vorgabe));
  const ehrungen = $derived([...s.wettbewerb.ehrungen].reverse());

  const schluessel = (t: Wertungstabelle) => `${t.liga}-${t.disziplin}`;
  const eigene = (t: Wertungstabelle) => t.rangliste.find((r) => r.eigen);
  /** Ist das eigene Gestüt in dieser Wertung angetreten? Im Feld mit einem Platz oder Punkten, in der Kampfliga mit einem Kampf. */
  function dabei(t: Wertungstabelle): boolean {
    switch (t.modus) {
      case 'feld': return (eigene(t)?.plaetze.reduce((a, b) => a + b, 0) ?? 0) > 0 || (eigene(t)?.punkte ?? 0) > 0;
      case 'liga': return eigeneZeile(t.tabelle).kaempfe > 0;
      default: return t satisfies never;
    }
  }
  /** Erklärung je Art der Wertung. */
  const WERTUNG_INFO = { feld: 'jahreswertung', liga: 'kampfliga' } as const satisfies Record<Wertungstabelle['modus'], InfoSchluessel>;
  /** Überschrift einer Wertung: im Feld der Titel des Besten, in der Kampfliga die Liga. */
  function ueberschrift(t: Wertungstabelle): string {
    switch (t.modus) {
      case 'feld': return wertungsTitel(t.liga, t.disziplin);
      case 'liga': return `Kampfliga · ${LIGEN[t.liga].bezeichnung}`;
      default: return t satisfies never;
    }
  }
  /** Abstand zum Nachbarn in einem Satz: Vorsprung des Ersten, sonst Rückstand auf den Platz davor. */
  function abstand(t: Wertungstabelle): string {
    const ich = eigene(t);
    if (!ich || !dabei(t)) return 'Noch ohne Punkte.';
    const andere = t.rangliste.filter((r) => !r.eigen);
    if (ich.rang === 1) {
      const vorsprung = ich.punkte - Math.max(0, ...andere.map((r) => r.punkte));
      return vorsprung > 0 ? `${vorsprung} vor dem Zweiten.` : 'Punktgleich an der Spitze.';
    }
    const davor = andere.filter((r) => r.rang < ich.rang).sort((a, b) => b.rang - a.rang)[0];
    const fehlt = davor ? davor.punkte - ich.punkte : 0;
    return fehlt > 0 ? `${fehlt} hinter Platz ${davor!.rang}.` : 'Punktgleich mit dem Platz davor.';
  }

  let tabelleWahl = $state<string | null>(null);
  /** Ohne Wahl: die Wertung, in der das eigene Gestüt am besten steht. */
  const tabelle = $derived(
    wertung.tabellen.find((t) => schluessel(t) === tabelleWahl)
      ?? [...wertung.tabellen].filter(dabei).sort((a, b) => eigene(a)!.rang - eigene(b)!.rang)[0]
      ?? wertung.tabellen[0],
  );
  const hoechste = $derived(Math.max(1, ...(tabelle?.rangliste.map((r) => r.punkte) ?? [1])));
  const MEDAILLE = ['gold', 'silber', 'bronze'];
  const ligen = $derived([...new Set(wertung.tabellen.map((t) => t.liga))]);
</script>

<Fenster breite="breit" titel="Jahreswertung der Gestüte" untertitel="Jahr {wertung.jahr} · {wertung.gewertet} Festtage gewertet, {wertung.ausstehend} ausstehend" onschliessen={schliessen}>
  {#if jahr > 1}
    <div class="reiter" role="tablist" aria-label="Jahr">
      {#each Array.from({ length: jahr }, (_, i) => i + 1) as j (j)}
        <button type="button" role="tab" aria-selected={wertung.jahr === j} onclick={() => (gewaehlt = j)}>Jahr {j}</button>
      {/each}
    </div>
  {/if}
  <div class="karten" role="tablist" aria-label="Wertung" style:--spalten={ligen.length}>
    {#each ligen as liga (liga)}<span class="liga">{LIGEN[liga].bezeichnung}</span>{/each}
    {#each DISZIPLINEN as disziplin (disziplin)}
      {#each wertung.tabellen.filter((t) => t.disziplin === disziplin) as t (schluessel(t))}
        {@const ich = eigene(t)}
        <button type="button" role="tab" class="karte" class:gewaehlt={tabelle === t} class:leer={!dabei(t)} aria-selected={tabelle === t} aria-label={wertungsTitel(t.liga, t.disziplin)} onclick={() => (tabelleWahl = schluessel(t))}>
          <span class="karte-titel"><Piktogramm name={DISZIPLIN_ANZEIGE[disziplin].piktogramm} /> {DISZIPLIN_NAMEN[disziplin]}</span>
          {#if ich && dabei(t)}
            <span class="karte-rang"><span class="medaille {MEDAILLE[ich.rang - 1] ?? 'ohne'}">{ich.rang}.</span> <span class="ziffern">{ich.punkte}</span> Punkte</span>
          {:else}
            <span class="karte-rang leise">nicht gestartet</span>
          {/if}
        </button>
      {/each}
    {/each}
  </div>
  {#if tabelle}
    <section class="rangliste">
      <h3><Piktogramm name={DISZIPLIN_ANZEIGE[tabelle.disziplin].piktogramm} /> {ueberschrift(tabelle)}<Info von={WERTUNG_INFO[tabelle.modus]} /> <span class="klein leise abstand">{abstand(tabelle)}</span></h3>
      {#if tabelle.modus === 'liga'}
        <p class="klein leise" data-ligapokal>{tabelle.tabelle.gewertet} von {tabelle.tabelle.spieltage} Spieltagen · Ligapokal für den Ersten<Info von="ligapokal" /></p>
        <LigaTabelle tabelle={tabelle.tabelle} titel={ueberschrift(tabelle)} />
      {:else}
      <table class="tabelle">
        <caption class="unsichtbar">{wertungsTitel(tabelle.liga, tabelle.disziplin)}</caption>
        <thead>
          <tr>
            <th scope="col" class="rang">Rang</th><th scope="col">Gestüt</th><th scope="col" colspan="2" class="spalte">Punkte</th>
            {#each JAHRESWERTUNG.punkte as _, i (i)}<th scope="col" class="platz" class:spalte={i === 0} aria-label="Zahl der Plätze {i + 1}">{i + 1}.</th>{/each}
          </tr>
        </thead>
        <tbody>
          {#each tabelle.rangliste as r (r.gestuet)}
            {@const mitGesicht = r.rivale && zuechter(r.rivale) ? r.rivale : null}
            <!-- eine Akte (und damit den Weg ins Dossier) gibt es erst nach der ersten Begegnung -->
            {@const rivale = mitGesicht && rivaleBegegnet(spiel.stand, mitGesicht) ? mitGesicht : null}
            <tr class:eigen={r.eigen}>
              <td class="rang"><span class="medaille {r.punkte > 0 ? (MEDAILLE[r.rang - 1] ?? 'ohne') : 'ohne'}">{r.rang}.</span></td>
              <th scope="row">{#if r.eigen}<EigenMarke text="dein Gestüt" />{/if}{#if rivale}<button type="button" class="gestuet-knopf tippzeile" data-rivale-link={rivale} onclick={() => oberflaeche.oeffne({ art: 'rivale', rivaleId: rivale })}>{r.gestuet}</button>{:else}{r.gestuet}{/if}</th>
              <td class="ziffern punkte spalte">{r.punkte}</td>
              <td class="balkenzelle" aria-hidden="true"><span class="balken" style:width="{(r.punkte / hoechste) * 100}%"></span></td>
              {#each r.plaetze as n, i (i)}<td class="ziffern platz" class:spalte={i === 0} class:null={n === 0}>{n === 0 ? '–' : n}</td>{/each}
            </tr>
          {/each}
        </tbody>
      </table>
      {/if}
    </section>
  {/if}
  {#if ehrungen.length > 0}
    <h3><Piktogramm name="stern" /> Ehrungen des Gestüts</h3>
    <ul class="klein">
      {#each ehrungen as e, i (i)}<li>Jahr {e.jahr}: {e.rang === 1 ? wertungsTitel(e.liga, e.disziplin) : `Platz ${e.rang}, ${LIGEN[e.liga].bezeichnung} ${DISZIPLIN_NAMEN[e.disziplin]}`} · {e.punkte} Punkte · {e.preisgeld} Gold · Ruf +{e.ruf}</li>{/each}
    </ul>
  {/if}
  {#snippet fuss()}{#if chronikJahre(s).includes(wertung.jahr)}<button class="knopf leise" type="button" data-zur-chronik onclick={() => oberflaeche.ersetze({ art: 'chronik', jahr: wertung.jahr })}><Piktogramm name="buch" /> Chronik</button>{/if}<button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .karten {
    display: grid;
    grid-template-columns: repeat(var(--spalten), minmax(0, 1fr));
    gap: 0.35rem 0.7rem;
    margin-block: 0.2rem 1rem;
  }
  .liga {
    font: italic 400 1.08em/1.3 var(--schrift-titel);
    color: var(--rote-tinte);
  }
  /* Wahlkarten: kleine Karteikarten; die gewählte mit roter Doppellinie */
  .karte {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem 0.8rem;
    align-items: center;
    justify-content: space-between;
    min-height: 2.9rem;
    padding: 0.3rem 0.7rem;
    text-align: left;
    font: inherit;
    color: var(--tinte);
    border: 0;
    border-radius: 0;
    background: rgb(255 251 238 / 0.85);
    box-shadow: 0 0 0 1px rgb(110 80 40 / 0.45), 0 1px 2px rgb(40 25 10 / 0.3);
    cursor: var(--zeiger-benutzen);
    transition: transform 0.08s;
  }
  .karte:hover {
    background: #fffaf0;
    transform: translateY(-1px);
    box-shadow: 0 0 0 1px rgb(110 80 40 / 0.55), 0 3px 5px rgb(40 25 10 / 0.3);
  }
  .karte:active {
    transform: translateY(1px);
    background: #f3e6c6;
  }
  .karte.gewaehlt {
    background: #fffdf6;
    box-shadow: 0 0 0 3px var(--rote-tinte), 0 0 0 4.5px #fffdf6, 0 0 0 5.5px var(--rote-tinte);
  }
  .karte.leer {
    background: rgb(235 225 205 / 0.6);
  }
  .karte-titel {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    font-weight: 700;
  }
  .abstand {
    margin-left: auto;
    font-weight: 400;
    font-style: italic;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .rangliste .tabelle {
    width: 100%;
  }
  .tabelle td,
  .tabelle th {
    padding-block: 0.18rem 0.22rem;
    vertical-align: middle;
  }
  .tabelle .spalte {
    border-left: 3px double var(--rand-rot);
    padding-left: 0.5rem;
  }
  .rang {
    text-align: center;
    width: 3.4rem;
  }
  .medaille {
    display: inline-grid;
    place-items: center;
    min-width: 1.55em;
    height: 1.55em;
    border-radius: 50%;
    font-weight: 700;
    line-height: 1;
    font-variant-numeric: tabular-nums lining-nums;
  }
  /* Medaillen: flache Lasur mit Tintenrand, wie gezeichnet */
  .medaille.gold {
    background: radial-gradient(circle at 40% 35%, #f6e2a0, #e2bc58);
    box-shadow: inset 0 0 0 1.2px #6e5010;
  }
  .medaille.silber {
    background: radial-gradient(circle at 40% 35%, #f4f2ec, #c9c8c2);
    box-shadow: inset 0 0 0 1.2px #5e6064;
  }
  .medaille.bronze {
    background: radial-gradient(circle at 40% 35%, #f2d2b2, #d29a6a);
    box-shadow: inset 0 0 0 1.2px #6e4420;
  }
  .punkte {
    text-align: right;
    width: 3.4rem;
  }
  .balkenzelle {
    width: 28%;
  }
  /* Balken in Federschraffur; das eigene Gestüt grün lasiert */
  .balken {
    display: block;
    height: 0.65rem;
    min-width: 1px;
    border: 1px solid rgb(42 31 22 / 0.6);
    background: repeating-linear-gradient(-58deg, rgb(52 30 12 / 0.85) 0 1.1px, transparent 1.1px 3.1px), rgb(170 92 40 / 0.34);
  }
  .platz {
    text-align: center;
    width: 2.6rem;
  }
  /* Gestüt eines Rivalen mit Züchter: wie ein Verweis, öffnet das Dossier */
  .gestuet-knopf {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    text-align: left;
    text-decoration: underline dotted;
    text-underline-offset: 0.18em;
    cursor: var(--zeiger-benutzen);
  }
  .gestuet-knopf:hover,
  .gestuet-knopf:focus-visible {
    text-decoration-style: solid;
  }
  td.null {
    color: var(--tinte-leise);
  }
</style>
