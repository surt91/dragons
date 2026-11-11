<!-- Thermometer im Bruthaus: Bruttemperatur für Eier, die ab jetzt ins Nest kommen, mit Wirkung. -->
<script lang="ts">
  import { BRUT, brutdauer, setzeBruttemperatur, umkehrWahrscheinlichkeit } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Requisite from '../buehne/Requisite.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { formatAnteil } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  let temperatur = $state<number | null>(null);
  const t = $derived(temperatur ?? spiel.stand.bruthaus.temperatur);
  const optimal = $derived(t >= BRUT.optimalMin && t <= BRUT.optimalMax);

  function setzen(): void {
    if (temperatur === null) return;
    const wert = temperatur;
    if (spiel.tue((s) => setzeBruttemperatur(s, wert), `Bruthaus auf ${wert} °C gestellt.`)) temperatur = null;
  }
</script>

<Fenster art="holz" breite="schmal" titel="Bruttemperatur" onschliessen={schliessen}>
  <div class="aufbau">
    <Requisite requisit={{ typ: 'thermometer', temperatur: t, min: BRUT.temperaturMin, max: BRUT.temperaturMax }} b={60} h={220} />
    <div class="stapel">
      <label class="feld">
        <span class="kopf">Temperatur <output>{t} °C</output></span>
        <input type="range" min={BRUT.temperaturMin} max={BRUT.temperaturMax} step="1" value={t} oninput={(e) => (temperatur = Number(e.currentTarget.value))} onchange={setzen} aria-describedby="brut-wirkung" />
      </label>
      <ul id="brut-wirkung" class="liste-schlicht klein">
        <li><Piktogramm name="uhr" /> Brutdauer: {brutdauer(t)} {brutdauer(t) === 1 ? 'Woche' : 'Wochen'}</li>
        <li><Piktogramm name={optimal ? 'haken' : 'warnung'} /> Schlupfchance {optimal ? 'normal' : 'vermindert'} · am besten {BRUT.optimalMin}–{BRUT.optimalMax} °C</li>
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
  .kopf {
    display: flex;
    justify-content: space-between;
  }
  li {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
</style>
