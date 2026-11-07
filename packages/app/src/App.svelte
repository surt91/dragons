<!--
  App: Rahmen mit Kopf, Navigation und Seiteninhalt.
  Beim Seitenwechsel wandert der Fokus auf die Überschrift der neuen Seite (Bildschirmleser).
-->
<script lang="ts">
  import { tick } from 'svelte';
  import Piktogramm from './lib/komponenten/Piktogramm.svelte';
  import Statusleiste from './lib/komponenten/Statusleiste.svelte';
  import Meldungen from './lib/komponenten/Meldungen.svelte';
  import Wochenbericht from './lib/komponenten/Wochenbericht.svelte';
  import { spiel } from './lib/spiel.svelte.ts';
  import { SEITEN, link, navigation } from './lib/navigation.svelte.ts';
  import Gestuet from './seiten/Gestuet.svelte';
  import Drache from './seiten/Drache.svelte';
  import Zucht from './seiten/Zucht.svelte';
  import Plaene from './seiten/Plaene.svelte';
  import Wettbewerbe from './seiten/Wettbewerbe.svelte';
  import Markt from './seiten/Markt.svelte';
  import Labor from './seiten/Labor.svelte';
  import Einstellungen from './seiten/Einstellungen.svelte';
  import Minispiele from './seiten/Minispiele.svelte';
  import NichtGefunden from './seiten/NichtGefunden.svelte';

  const route = $derived(navigation.route);
  const seite = $derived(SEITEN.find((s) => s.id === route.seite));

  let ersterAufbau = true;
  $effect(() => {
    void route;
    document.title = seite ? `${seite.titel} · Drachengestüt` : 'Drachengestüt';
    if (ersterAufbau) {
      ersterAufbau = false;
      return;
    }
    void tick().then(() => {
      document.querySelector<HTMLElement>('[data-seitentitel]')?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    });
  });
</script>

<a class="sprungmarke" href="#inhalt" onclick={(e) => { e.preventDefault(); document.getElementById('inhalt')?.focus(); }}>Zum Inhalt springen</a>

<header class="kopf">
  <div class="kopf-innen">
    <a class="marke" href={link('gestuet')}>
      <span class="siegel" aria-hidden="true"><Piktogramm name="drache" groesse="1.6rem" /></span>
      <span class="marke-text">
        <span class="titel">Drachengestüt</span>
        <span class="unter">Gestüt {spiel.stand.gestuet.name}</span>
      </span>
    </a>
    <nav aria-label="Hauptnavigation">
      <ul>
        {#each SEITEN.filter((s) => s.inNavigation) as s (s.id)}
          <li>
            <a href={link(s.id)} aria-current={route.seite === s.id ? 'page' : undefined}>
              <Piktogramm name={s.symbol} />
              <span>{s.titel}</span>
            </a>
          </li>
        {/each}
      </ul>
    </nav>
  </div>
  <Statusleiste />
</header>

<main id="inhalt" tabindex="-1">
  {#if route.seite === 'gestuet'}
    <Gestuet />
  {:else if route.seite === 'drache'}
    <Drache id={route.teile[0]} />
  {:else if route.seite === 'zucht'}
    <Zucht abfrage={route.abfrage} />
  {:else if route.seite === 'plaene'}
    <Plaene />
  {:else if route.seite === 'wettbewerbe'}
    <Wettbewerbe abfrage={route.abfrage} />
  {:else if route.seite === 'markt'}
    <Markt />
  {:else if route.seite === 'labor'}
    <Labor />
  {:else if route.seite === 'einstellungen'}
    <Einstellungen />
  {:else if route.seite === 'minispiele'}
    <Minispiele abfrage={route.abfrage} />
  {:else}
    <NichtGefunden pfad={route.pfad} />
  {/if}
</main>

<footer class="fuss">
  <p class="leise klein">
    Vertical Slice · Spielstand wird automatisch im Browser gespeichert ·
    <a href={link('minispiele')}>Minispiele ausprobieren</a> (Entwicklerseite)
  </p>
</footer>

<Meldungen />
<Wochenbericht />

<style>
  .sprungmarke {
    position: absolute;
    left: var(--a4);
    top: -4rem;
    z-index: 10;
    padding: var(--a2) var(--a4);
    border-radius: var(--rund);
    background: var(--tinte);
    color: var(--papier-hell);
  }
  .sprungmarke:focus {
    top: var(--a3);
  }

  .kopf {
    position: relative;
    background:
      linear-gradient(180deg, rgb(255 250 238 / 0.5), rgb(255 250 238 / 0)),
      var(--pergament);
    border-bottom: 1px solid rgb(110 80 40 / 0.35);
    box-shadow: 0 2px 0 rgb(255 250 238 / 0.6) inset, 0 6px 18px rgb(74 48 20 / 0.08);
  }
  /* gezackte Pergamentkante */
  .kopf::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -7px;
    height: 7px;
    background: radial-gradient(circle at 7px -2px, var(--pergament) 7px, transparent 7.5px) 0 0 / 14px 7px repeat-x;
    filter: drop-shadow(0 1px 0 rgb(110 80 40 / 0.3));
  }
  .kopf-innen {
    max-width: 78rem;
    margin: 0 auto;
    padding: var(--a3) var(--a5) var(--a2);
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3) var(--a6);
    align-items: center;
    justify-content: space-between;
  }
  .marke {
    display: flex;
    gap: var(--a3);
    align-items: center;
    color: var(--tinte);
    text-decoration: none;
  }
  .siegel {
    display: grid;
    place-items: center;
    width: 3rem;
    height: 3rem;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #c4562c, var(--glut-tief));
    color: var(--papier-hell);
    box-shadow: inset 0 0 0 3px rgb(255 230 200 / 0.35), 0 2px 4px rgb(74 48 20 / 0.3);
  }
  .marke-text {
    display: grid;
    line-height: 1.15;
  }
  .titel {
    font-family: var(--schrift-titel);
    font-variation-settings: 'SOFT' 100;
    font-weight: 700;
    font-size: 1.7rem;
  }
  .unter {
    font-size: var(--groesse-klein);
    color: var(--tinte-leise);
  }

  nav ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a1);
    list-style: none;
    margin: 0;
    padding: 0;
  }
  nav a {
    display: inline-flex;
    align-items: center;
    gap: var(--a2);
    min-height: 2.75rem;
    padding: 0.4rem 0.85rem;
    border-radius: var(--rund);
    color: var(--tinte);
    text-decoration: none;
    font-weight: 600;
    border: 1px solid transparent;
  }
  nav a:hover {
    background: rgb(255 250 238 / 0.7);
    border-color: rgb(110 80 40 / 0.25);
    color: var(--tinte);
  }
  /* aktuelle Seite: Farbe UND Unterstreichung UND Rahmen */
  nav a[aria-current='page'] {
    background: var(--papier-hell);
    border-color: rgb(110 80 40 / 0.45);
    color: var(--glut-tief);
    box-shadow: inset 0 -3px 0 var(--glut);
  }

  main {
    max-width: 78rem;
    margin: 0 auto;
    padding: var(--a6) var(--a5) var(--a7);
  }
  main:focus {
    outline: none;
  }

  .fuss {
    max-width: 78rem;
    margin: 0 auto;
    padding: 0 var(--a5) var(--a6);
    border-top: 1px solid rgb(110 80 40 / 0.2);
  }
  .fuss p {
    margin: var(--a4) 0 0;
  }
</style>
