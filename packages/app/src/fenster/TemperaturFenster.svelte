<!-- Thermometer im Bruthaus: zwei klare Brutmodi (Normal 32 °C / Warm 34 °C, ADR 0037) für Eier, die ab jetzt ins Nest kommen. -->
<script lang="ts">
  import { BRUT, BRUT_MODI, type BrutModus, brutModus, brutdauer, setzeBrutmodus, umkehrWahrscheinlichkeit } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Requisite from '../buehne/Requisite.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { anzahl, formatAnteil } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const aktiv = $derived(brutModus(spiel.stand.bruthaus.temperatur));
  const t = $derived(BRUT.modi[aktiv].temperatur);

  function waehle(modus: BrutModus): void {
    const def = BRUT.modi[modus];
    spiel.tue((s) => setzeBrutmodus(s, modus), `Bruthaus auf ${def.kurz} gestellt.`);
  }
</script>

<Fenster breite="schmal" titel="Bruttemperatur" onschliessen={schliessen}>
  <div class="aufbau">
    <Requisite requisit={{ typ: 'thermometer', temperatur: t, min: BRUT.temperaturMin, max: BRUT.temperaturMax }} b={60} h={220} />
    <div class="stapel">
      <div class="brut-modi" role="radiogroup" aria-label="Brutmodus">
        {#each BRUT_MODI as modus (modus)}
          {@const def = BRUT.modi[modus]}
          {@const gewaehlt = aktiv === modus}
          <button
            type="button"
            class="brut-modus"
            class:gewaehlt
            role="radio"
            aria-checked={gewaehlt}
            data-brutmodus={modus}
            onclick={() => waehle(modus)}
          >
            <span class="brut-modus-kopf">
              <strong>{def.name}</strong>
              <span class="brut-modus-grad">{def.temperatur} °C</span>
            </span>
            <span class="klein leise">{def.beschreibung}</span>
          </button>
        {/each}
      </div>
      <ul id="brut-wirkung" class="liste-schlicht klein">
        <li><Piktogramm name="uhr" /> Brutdauer: {anzahl(brutdauer(t), 'Woche', 'Wochen')}</li>
        <li><Piktogramm name="ei" /> {umkehrWahrscheinlichkeit(t) > 0 ? `Etwa ${formatAnteil(umkehrWahrscheinlichkeit(t))} der männlichen Embryonen werden zu Weibchen` : 'Geschlecht wie vererbt'}</li>
      </ul>
      <p class="klein leise">Gilt für Eier, die ab jetzt ins Nest kommen.<Info von="bruttemperatur" /></p>
    </div>
  </div>
  {#snippet fuss()}<button class="knopf" type="button" onclick={schliessen}>Fertig</button>{/snippet}
</Fenster>

<style>
  .aufbau {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1.4rem;
    align-items: center;
  }
  .brut-modi {
    display: grid;
    gap: 0.55rem;
  }
  .brut-modus {
    display: grid;
    gap: 0.2rem;
    text-align: left;
    padding: 0.65rem 0.8rem;
    border: 1.5px solid var(--tinte-hauch);
    border-radius: 6px;
    background: var(--papier-hell);
    color: var(--tinte);
    cursor: var(--zeiger-benutzen);
    font: inherit;
  }
  .brut-modus:hover {
    border-color: var(--rote-tinte);
  }
  .brut-modus.gewaehlt {
    border-color: var(--rote-tinte);
    background: var(--glut-hauch);
  }
  .brut-modus-kopf {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.6rem;
  }
  .brut-modus-grad {
    font-weight: 600;
    color: var(--rote-tinte);
  }
  li {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
</style>
