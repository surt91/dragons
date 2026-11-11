<!--
  Jahreswertung der Gestüte (Anschlagbrett, Pokalschrank, Ergebnisse): je Liga und Disziplin die Rangliste aller neun
  Gestüte mit Punkten (5 / 3 / 2 / 1 für Platz 1–4) und den Plätzen 1–4; das eigene Gestüt ist fett und mit „(du)“
  markiert. In Woche 24 ehrt der Verband die Besten. Dazu die bisherigen Ehrungen.
-->
<script lang="ts">
  import { DISZIPLIN_NAMEN, JAHRESWERTUNG, LIGEN, jahreswertung, kalender, wertungsTitel } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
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
</script>

<Fenster art="pergament" breite="breit" titel="Jahreswertung der Gestüte" untertitel="Jahr {wertung.jahr} · {wertung.gewertet} Festtage gewertet, {wertung.ausstehend} ausstehend" onschliessen={schliessen}>
  <p class="klein">
    Je Liga und Disziplin bekommen die Gestüte bei jeder Veranstaltung Punkte für Platz 1–4 ({JAHRESWERTUNG.punkte.join(' / ')}).
    Am Ende des Jahres ehrt der Verband die drei Besten jeder Wertung mit Preisgeld und Ruf.
  </p>
  {#if jahr > 1}
    <div class="reiter" role="tablist" aria-label="Jahr">
      {#each Array.from({ length: jahr }, (_, i) => i + 1) as j (j)}
        <button type="button" role="tab" aria-selected={wertung.jahr === j} onclick={() => (gewaehlt = j)}>Jahr {j}</button>
      {/each}
    </div>
  {/if}
  <div class="tabellen">
    {#each wertung.tabellen as t (`${t.liga}-${t.disziplin}`)}
      <section>
        <h3><Piktogramm name={t.disziplin === 'schau' ? 'pokal' : 'wind'} /> {LIGEN[t.liga].bezeichnung} · {DISZIPLIN_NAMEN[t.disziplin]}</h3>
        <table class="tabelle">
          <caption class="unsichtbar">{wertungsTitel(t.liga, t.disziplin)}</caption>
          <thead><tr><th scope="col">Rang</th><th scope="col">Gestüt</th><th scope="col">Punkte</th><th scope="col"><span title="Plätze 1., 2., 3., 4.">1. / 2. / 3. / 4.</span></th></tr></thead>
          <tbody>
            {#each t.rangliste as r (r.gestuet)}
              <tr class:eigen={r.eigen}>
                <td>{r.rang}.</td>
                <th scope="row">{r.gestuet}{r.eigen ? ' (du)' : ''}</th>
                <td class="ziffern">{r.punkte}</td>
                <td class="ziffern klein">{r.plaetze.join(' / ')}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </section>
    {/each}
  </div>
  {#if ehrungen.length > 0}
    <h3><Piktogramm name="stern" /> Ehrungen des Gestüts</h3>
    <ul class="klein">
      {#each ehrungen as e, i (i)}<li>Jahr {e.jahr}: {e.rang}. Platz in {wertungsTitel(e.liga, e.disziplin)} – {e.punkte} Punkte, {e.preisgeld} Gold, Ruf +{e.ruf}</li>{/each}
    </ul>
  {/if}
  {#snippet fuss()}<button class="knopf" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .tabellen {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(26rem, 1fr));
    gap: 0.4rem 1.6rem;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  tr.eigen {
    background: var(--moos-hauch);
    font-weight: 700;
  }
  .tabelle td,
  .tabelle th {
    padding-block: 0.15rem;
  }
</style>
