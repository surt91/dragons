<!--
  Drache: Steckbrief eines Drachen (Platzhalter mit Referenzdrachen und erfundenen Werten).
-->
<script lang="ts">
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Wertebalken from '../lib/komponenten/Wertebalken.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { ATTRIBUT_NAMEN, BEISPIELDRACHEN, beispieldrache } from '../lib/platzhalter.ts';
  import { link, linkMitAbfrage } from '../lib/navigation.svelte.ts';
  import type { AttributId } from '@drachen/kern';

  interface Props {
    id?: string;
  }

  let { id }: Props = $props();
  const drache = $derived(beispieldrache(id));
  const werte = $derived(Object.entries(drache.werte) as [AttributId, number][]);
</script>

<Seitenkopf titel={drache.name} symbol="drache" platzhalter>
  <p>{drache.artName} <i lang="la">({drache.latein})</i> · {drache.geschlecht} · {drache.alter}</p>
</Seitenkopf>

<div class="aufbau">
  <div class="blatt bild">
    <DrachenBild aussehen={drache.aussehen} alt="{drache.name}, {drache.artName}" groesse="gross" />
  </div>

  <div class="stapel">
    <section class="blatt" aria-labelledby="steckbrief-titel">
      <h2 id="steckbrief-titel" class="zier">Steckbrief</h2>
      <dl class="steckbrief">
        <dt>Art</dt><dd>{drache.artName}</dd>
        <dt>Heimat</dt><dd>{drache.habitat}</dd>
        <dt>Geschlecht</dt><dd>{drache.geschlecht}</dd>
        <dt>Alter</dt><dd>{drache.alter}</dd>
        <dt>Stärke</dt><dd><span class="abzeichen glut">{drache.rolle}</span></dd>
      </dl>
    </section>

    <section class="blatt" aria-labelledby="werte-titel">
      <h2 id="werte-titel" class="zier">Werte</h2>
      <p class="leise klein">Ausprägung, Skala 0–100 (Messstand vorhanden).</p>
      <div class="werte">
        {#each werte as [attribut, wert] (attribut)}
          <Wertebalken name={ATTRIBUT_NAMEN[attribut] ?? attribut} {wert} />
        {/each}
      </div>
    </section>

    <div class="reihe">
      <a class="knopf" href={link('zucht')}><Piktogramm name="ei" /> Zur Zucht</a>
      <a class="knopf leise" href={linkMitAbfrage('minispiele', { spiel: 'schau', drache: drache.id })}>
        <Piktogramm name="pokal" /> Ringvorführung üben
      </a>
      <a class="knopf leise" href={linkMitAbfrage('minispiele', { spiel: 'rennen', drache: drache.id })}>
        <Piktogramm name="wind" /> Rennen üben
      </a>
    </div>
  </div>
</div>

<nav class="andere" aria-label="Andere Drachen">
  <h2 class="zier">Weitere Drachen</h2>
  <ul>
    {#each BEISPIELDRACHEN.filter((d) => d.id !== drache.id) as d (d.id)}
      <li>
        <a href={link('drache', d.id)} class="blatt eng">
          <DrachenBild aussehen={d.aussehen} alt="" groesse="mini" />
          <span>{d.name}</span>
        </a>
      </li>
    {/each}
  </ul>
</nav>

<style>
  .aufbau {
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
    gap: var(--a5);
    align-items: start;
  }
  @media (max-width: 900px) {
    .aufbau {
      grid-template-columns: 1fr;
    }
  }
  .bild {
    display: grid;
    place-items: center;
  }
  .werte {
    display: grid;
    gap: var(--a2);
  }
  .andere {
    margin-top: var(--a6);
  }
  .andere ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
    gap: var(--a3);
  }
  .andere a {
    display: grid;
    justify-items: center;
    gap: var(--a1);
    color: var(--tinte);
    text-decoration: none;
    font-weight: 600;
    text-align: center;
  }
  .andere a:hover span {
    text-decoration: underline;
  }
</style>
