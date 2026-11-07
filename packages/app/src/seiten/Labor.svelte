<!--
  Labor: Geräte und Wissenschaftler (Platzhalter, Namen aus forschung-und-wissen.md).
-->
<script lang="ts">
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { beispieldrache } from '../lib/platzhalter.ts';

  const geraete = [
    { name: 'Messstand', zeigt: 'exakte Attributwerte', vorhanden: true },
    { name: 'Schierlampe', zeigt: 'Blick ins Ei: Geschlecht, Vitalität, Elementanlage', vorhanden: true },
    { name: 'Pigmentprisma', zeigt: 'Farbgene', vorhanden: false },
    { name: 'Musterlinse', zeigt: 'Mustergene', vorhanden: false },
    { name: 'Erbfolge-Abakus', zeigt: 'Wahrscheinlichkeiten für Nachkommen', vorhanden: false },
  ];
  const probe = beispieldrache('funkendrache');
</script>

<Seitenkopf titel="Labor" symbol="kolben" platzhalter>
  <p>Geräte und Wissenschaftler machen Gene und Werte sichtbar – Stück für Stück.</p>
</Seitenkopf>

<div class="aufbau">
  <section class="blatt" aria-labelledby="geraete-titel">
    <h2 id="geraete-titel" class="zier">Geräte</h2>
    <ul class="geraete">
      {#each geraete as g (g.name)}
        <li>
          <span class="zustand" class:an={g.vorhanden}>
            <Piktogramm name={g.vorhanden ? 'haken' : 'kreuz'} />
            {g.vorhanden ? 'vorhanden' : 'fehlt'}
          </span>
          <span><strong>{g.name}</strong><br /><span class="leise klein">{g.zeigt}</span></span>
        </li>
      {/each}
    </ul>
  </section>

  <section class="blatt pergament probe" aria-labelledby="probe-titel">
    <h2 id="probe-titel" class="zier">Unter der Lupe</h2>
    <DrachenBild aussehen={probe.aussehen} alt="{probe.name} auf dem Untersuchungstisch" groesse="mittel" />
    <p>{probe.name}: Farbgene <strong>unbekannt</strong> (Pigmentprisma fehlt).</p>
  </section>
</div>

<style>
  .aufbau {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--a5);
    align-items: start;
  }
  @media (max-width: 860px) {
    .aufbau {
      grid-template-columns: 1fr;
    }
  }
  .geraete {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--a3);
  }
  .geraete li {
    display: grid;
    grid-template-columns: 7.5rem 1fr;
    gap: var(--a3);
    align-items: start;
  }
  .zustand {
    display: inline-flex;
    align-items: center;
    gap: 0.3em;
    justify-self: start;
    padding: 0.1rem 0.55rem;
    border-radius: 999px;
    border: 1px dashed rgb(90 62 30 / 0.45);
    font-size: var(--groesse-klein);
    font-weight: 650;
    color: var(--tinte-leise);
  }
  .zustand.an {
    border-style: solid;
    border-color: rgb(72 101 42 / 0.6);
    background: var(--moos-hauch);
    color: #2f4419;
  }
  .probe {
    display: grid;
    justify-items: center;
    gap: var(--a3);
  }
  .probe h2 {
    justify-self: stretch;
  }
</style>
