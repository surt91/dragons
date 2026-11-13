<!--
  Jahreswertung der Gestüte (Anschlagbrett, Pokalschrank, Ergebnisse). Oben steht je Liga und Disziplin eine Karte
  mit dem eigenen Rang, den Punkten und dem Abstand zum Nachbarn; ein Klick wählt die Wertung. Darunter steht nur
  die gewählte Rangliste aller neun Gestüte: Rang (Platz 1 bis 3 als Medaille), Punkte mit Balken und die Plätze
  1 bis 4 in eigenen Spalten. Das eigene Gestüt ist hervorgehoben. Dazu die bisherigen Ehrungen.
-->
<script lang="ts">
  import { DISZIPLIN_NAMEN, JAHRESWERTUNG, LIGEN, jahreswertung, kalender, wertungsTitel, type Wertungstabelle } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const jahr = $derived(kalender(s.woche).jahr);
  let gewaehlt = $state<number | null>(null);
  /** Zu Jahresbeginn (noch nichts gewertet) zeigt das Fenster zuerst das abgelaufene Jahr. */
  const vorgabe = $derived(jahr > 1 && jahreswertung(s, jahr).gewertet === 0 ? jahr - 1 : jahr);
  const wertung = $derived(jahreswertung(s, gewaehlt ?? vorgabe));
  const ehrungen = $derived([...s.wettbewerb.ehrungen].reverse());

  const schluessel = (t: Wertungstabelle) => `${t.liga}-${t.disziplin}`;
  const eigene = (t: Wertungstabelle) => t.rangliste.find((r) => r.eigen);
  const dabei = (t: Wertungstabelle) => (eigene(t)?.plaetze.reduce((a, b) => a + b, 0) ?? 0) > 0 || (eigene(t)?.punkte ?? 0) > 0;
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

<Fenster art="pergament" breite="breit" titel="Jahreswertung der Gestüte" untertitel="Jahr {wertung.jahr} · {wertung.gewertet} Festtage gewertet, {wertung.ausstehend} ausstehend" onschliessen={schliessen}>
  {#if jahr > 1}
    <div class="reiter" role="tablist" aria-label="Jahr">
      {#each Array.from({ length: jahr }, (_, i) => i + 1) as j (j)}
        <button type="button" role="tab" aria-selected={wertung.jahr === j} onclick={() => (gewaehlt = j)}>Jahr {j}</button>
      {/each}
    </div>
  {/if}
  <div class="karten" role="tablist" aria-label="Wertung" style:--spalten={ligen.length}>
    {#each ligen as liga (liga)}<span class="liga">{LIGEN[liga].bezeichnung}</span>{/each}
    {#each ['schau', 'rennen'] as const as disziplin (disziplin)}
      {#each wertung.tabellen.filter((t) => t.disziplin === disziplin) as t (schluessel(t))}
        {@const ich = eigene(t)}
        <button type="button" role="tab" class="karte" class:gewaehlt={tabelle === t} class:leer={!dabei(t)} aria-selected={tabelle === t} aria-label={wertungsTitel(t.liga, t.disziplin)} onclick={() => (tabelleWahl = schluessel(t))}>
          <span class="karte-titel"><Piktogramm name={disziplin === 'schau' ? 'pokal' : 'wind'} /> {DISZIPLIN_NAMEN[disziplin]}</span>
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
      <h3><Piktogramm name={tabelle.disziplin === 'schau' ? 'pokal' : 'wind'} /> {wertungsTitel(tabelle.liga, tabelle.disziplin)}<Info von="jahreswertung" /> <span class="klein leise abstand">{abstand(tabelle)}</span></h3>
      <table class="tabelle">
        <caption class="unsichtbar">{wertungsTitel(tabelle.liga, tabelle.disziplin)}</caption>
        <thead>
          <tr>
            <th scope="col">Rang</th><th scope="col">Gestüt</th><th scope="col" colspan="2">Punkte</th>
            {#each JAHRESWERTUNG.punkte as _, i (i)}<th scope="col" class="platz" aria-label="Zahl der Plätze {i + 1}">{i + 1}.</th>{/each}
          </tr>
        </thead>
        <tbody>
          {#each tabelle.rangliste as r (r.gestuet)}
            <tr class:eigen={r.eigen}>
              <td><span class="medaille {r.punkte > 0 ? (MEDAILLE[r.rang - 1] ?? 'ohne') : 'ohne'}">{r.rang}.</span></td>
              <th scope="row">{r.gestuet}{r.eigen ? ' (du)' : ''}</th>
              <td class="ziffern punkte">{r.punkte}</td>
              <td class="balkenzelle" aria-hidden="true"><span class="balken" style:width="{(r.punkte / hoechste) * 100}%"></span></td>
              {#each r.plaetze as n, i (i)}<td class="ziffern platz" class:null={n === 0}>{n === 0 ? '–' : n}</td>{/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </section>
  {/if}
  {#if ehrungen.length > 0}
    <h3><Piktogramm name="stern" /> Ehrungen des Gestüts</h3>
    <ul class="klein">
      {#each ehrungen as e, i (i)}<li>Jahr {e.jahr}: Platz {e.rang} in {wertungsTitel(e.liga, e.disziplin)} · {e.punkte} Punkte · {e.preisgeld} Gold · Ruf +{e.ruf}</li>{/each}
    </ul>
  {/if}
  {#snippet fuss()}<button class="knopf" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .karten {
    display: grid;
    grid-template-columns: repeat(var(--spalten), minmax(0, 1fr));
    gap: 0.35rem 0.6rem;
    margin-block: 0.4rem 1rem;
  }
  .liga {
    font-family: var(--schrift-titel, inherit);
    font-weight: 700;
    border-bottom: 1px solid rgb(110 80 40 / 0.25);
  }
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
    border: 1px solid rgb(110 80 40 / 0.35);
    border-radius: 8px;
    background: rgb(255 250 238 / 0.6);
    cursor: var(--zeiger-benutzen);
  }
  .karte:hover {
    background: var(--papier-hell);
  }
  .karte.gewaehlt {
    border-color: var(--glut);
    box-shadow: inset 0 0 0 2px var(--glut);
    background: #fff6e0;
  }
  .karte.leer {
    background: rgb(235 225 205 / 0.45);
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
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .rangliste .tabelle {
    width: 100%;
  }
  tr.eigen {
    background: var(--moos-hauch);
    font-weight: 700;
  }
  .tabelle td,
  .tabelle th {
    padding-block: 0.2rem;
  }
  .medaille {
    display: inline-grid;
    place-items: center;
    min-width: 1.9em;
    height: 1.9em;
    border-radius: 50%;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .medaille.gold {
    background: radial-gradient(circle at 35% 30%, #ffe9a0, #d9a520);
    box-shadow: inset 0 0 0 1px #8a6410;
  }
  .medaille.silber {
    background: radial-gradient(circle at 35% 30%, #f4f4f0, #b4b6b8);
    box-shadow: inset 0 0 0 1px #70747a;
  }
  .medaille.bronze {
    background: radial-gradient(circle at 35% 30%, #f0c098, #b87440);
    box-shadow: inset 0 0 0 1px #6e4420;
  }
  .punkte {
    text-align: right;
    width: 3rem;
  }
  .balkenzelle {
    width: 30%;
  }
  .balken {
    display: block;
    height: 0.6rem;
    min-width: 1px;
    border-radius: 3px;
    background: linear-gradient(180deg, #e8b84a, #b8862a);
    box-shadow: inset 0 0 0 1px rgb(90 60 20 / 0.4);
  }
  tr.eigen .balken {
    background: linear-gradient(180deg, #8fb070, #5c8048);
  }
  .platz {
    text-align: center;
    width: 2.6rem;
  }
  td.null {
    color: var(--tinte-leise);
    opacity: 0.6;
  }
</style>
