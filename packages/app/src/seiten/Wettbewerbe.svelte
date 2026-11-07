<!--
  Wettbewerbe: anstehende Veranstaltungen (Platzhalter). Starten führt vorerst auf die
  Minispiel-Entwicklerseite; Nennung, Coach-Auflösung und Wertung folgen mit der Spielzustand-API.
-->
<script lang="ts">
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { beispieldrache } from '../lib/platzhalter.ts';
  import { formatTaler } from '../lib/format.ts';
  import { link, linkMitAbfrage } from '../lib/navigation.svelte.ts';
  import { einstellungen } from '../lib/einstellungen.svelte.ts';

  const veranstaltungen = [
    {
      name: 'Dorfschau Aschenhorst',
      disziplin: 'Schau',
      spiel: 'schau',
      symbol: 'pokal',
      wann: 'in 3 Tagen',
      liga: 'Dorfliga',
      text: 'Richterin Ammerland schätzt kräftige Hörner und klare Muster.',
      gebuehr: 40,
      preis: 300,
      favorit: beispieldrache('funkendrache'),
    },
    {
      name: 'Klippenrennen am Westgrat',
      disziplin: 'Rennen',
      spiel: 'rennen',
      symbol: 'wind',
      wann: 'in 9 Tagen',
      liga: 'Dorfliga',
      text: 'Kurvige Strecke mit Thermik an den Felsen. Wendigkeit zahlt sich aus.',
      gebuehr: 60,
      preis: 450,
      favorit: beispieldrache('wyvern'),
    },
  ];
</script>

<Seitenkopf titel="Wettbewerbe" symbol="pokal" platzhalter>
  <p>Melde bis zu drei Drachen je Veranstaltung. Die Zucht entscheidet, dein Können verfeinert.</p>
</Seitenkopf>

{#if einstellungen.assistenz}
  <p class="hinweis">
    <Piktogramm name="info" />
    <span>Assistenzmodus ist an: Minispiele werden übersprungen, die Leistung zählt fest mit p = 0,5.
      <a href={link('einstellungen')}>Einstellungen</a></span>
  </p>
{/if}

<div class="stapel liste">
  {#each veranstaltungen as v (v.name)}
    <article class="blatt veranstaltung">
      <DrachenBild aussehen={v.favorit.aussehen} alt="" groesse="klein" />
      <div class="text">
        <h2><Piktogramm name={v.symbol} /> {v.name}</h2>
        <p class="reihe">
          <span class="abzeichen">{v.disziplin}</span>
          <span class="abzeichen">{v.liga}</span>
          <span class="abzeichen see"><Piktogramm name="uhr" /> {v.wann}</span>
        </p>
        <p>{v.text}</p>
        <p class="leise klein">Startgebühr {formatTaler(v.gebuehr)} · Preisgeld bis {formatTaler(v.preis)} · Vorschlag: {v.favorit.name}</p>
        <div class="reihe">
          <a class="knopf" href={linkMitAbfrage('minispiele', { spiel: v.spiel, drache: v.favorit.id })}>
            <Piktogramm name="start" /> Selbst spielen (Probe)
          </a>
          <button class="knopf leise" type="button" disabled>Stallbursche übernimmt</button>
        </div>
      </div>
    </article>
  {/each}
</div>

<style>
  .liste {
    gap: var(--a5);
  }
  .veranstaltung {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--a5);
    align-items: center;
  }
  @media (max-width: 700px) {
    .veranstaltung {
      grid-template-columns: 1fr;
    }
  }
  .text {
    display: grid;
    gap: var(--a2);
  }
  .text h2,
  .text p {
    margin: 0;
  }
  h2 {
    display: flex;
    gap: var(--a2);
    align-items: center;
  }
</style>
