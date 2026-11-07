<!--
  App: das begehbare Gestüt. Gehäuse aus Rahmen und Bühne (als Ganzes skaliert, Letterbox), Fenster über der
  abgedunkelten Bühne, Leiste unten. Räume sind Hash-Routen (`#/stall`, `#/box/D3`); Fenster liegen als Stapel im
  Oberflächenzustand. Tastatur: 1–6 Räume, H Hotspots, M Menü, P Post, Esc schließt bzw. geht zurück, ←/→ Panorama.

  Entwicklung: `#/…?editor` öffnet den Editor der Bühne, `?demo=start|schlupf|ausgebaut` lädt einen Vorführstand,
  `?fenster=ei:D5` öffnet ein Fenster (`minispiel:erster`, `brief:wochenbrief` als Kurzformen), `?blick=0..1` scrollt ein
  Panorama, `?hotspots` hebt alle Hotspots hervor; im Vorführstand verschiebt `?woche=<n>` das Datum (Jahreszeiten),
  `?stufen=labor:1` setzt Ausbaustufen, `?gold=0` den Kassenstand und `?ruhestand=D1` schickt Drachen auf die Sonnenwiese.
-->
<script lang="ts">
  import { lebensphase } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Buehne from './buehne/Buehne.svelte';
  import Leiste from './buehne/Leiste.svelte';
  import FensterSchicht from './fenster/FensterSchicht.svelte';
  import Meldungen from './lib/komponenten/Meldungen.svelte';
  import Minispiele from './seiten/Minispiele.svelte';
  import { NAVIGATION, szeneFuer } from './raeume/index.ts';
  import type { Variante } from './raeume/typen.ts';
  import { einpassen } from './raeume/geometrie.ts';
  import { type RaumId, fensterAusText } from './lib/fenster.ts';
  import { navigation, START_RAUM } from './lib/navigation.svelte.ts';
  import { oberflaeche } from './lib/oberflaeche.svelte.ts';
  import { spiel } from './lib/spiel.svelte.ts';

  const route = $derived(navigation.route);
  const raum = $derived<RaumId | null>(route.ziel === 'minispiele' ? null : (route.ziel ?? START_RAUM));
  const abfrage = $derived({ ...Object.fromEntries(new URLSearchParams(location.search)), ...route.abfrage });

  // Editor (nur Entwicklung): bearbeitete Varianten ersetzen die aus den Raumdaten
  const editorErlaubt = import.meta.env.DEV;
  let editorVarianten = $state.raw<Record<string, Variante>>({});
  $effect(() => {
    oberflaeche.editor = editorErlaubt && 'editor' in abfrage;
  });

  const szene = $derived.by(() => {
    if (!raum) return null;
    const basis = szeneFuer(raum, spiel.stand, route.parameter);
    const bearbeitet = editorVarianten[basis.variante.id];
    return bearbeitet ? szeneFuer(raum, spiel.stand, route.parameter, bearbeitet) : basis;
  });

  /** Wohin „Zurück“ führt: aus der Box in den Raum des Drachen, vom Händlerhof auf den Markt, sonst zur Übersicht. */
  const zurueck = $derived.by((): RaumId | null => {
    if (raum === 'hof' || raum === null) return null;
    if (raum === 'haendlerhof') return 'stadt';
    if (raum !== 'box') return 'hof';
    const d = route.parameter ? spiel.stand.drachen[route.parameter] : undefined;
    if (!d) return 'stall';
    if (d.status === 'ruhestand') return 'hof';
    return lebensphase(d, spiel.stand.woche) === 'schluepfling' ? 'bruthaus' : 'stall';
  });

  // Einpassen: Rahmen (1640 × 940) in die Fläche über der Leiste
  let flaecheB = $state(0);
  let flaecheH = $state(0);
  const passung = $derived(einpassen(flaecheB, flaecheH, 1640, 940));

  // Beim Start: Fenster aus der Adresse, sonst der Einstieg beim ersten Spiel
  let gestartet = false;
  $effect(() => {
    if (gestartet) return;
    gestartet = true;
    untrack(() => {
      let f = abfrage['fenster'] ? fensterAusText(abfrage['fenster']) : null;
      // `minispiel:erster` – der erste offene Start (Aufnahmen, Tests)
      if (f?.art === 'minispiel' && f.startId === 'erster') {
        const start = spiel.stand.wettbewerb.offeneStarts[0];
        f = start ? { art: 'minispiel', startId: start.id } : null;
      }
      // `brief:wochenbrief` – der neueste Wochenbrief
      if (f?.art === 'brief' && f.briefId === 'wochenbrief') {
        const brief = oberflaeche.neuesterBrief('wochenbrief');
        f = brief ? { art: 'brief', briefId: brief.id } : null;
      }
      if (f) oberflaeche.oeffne(f);
      else if (spiel.einstieg && !spiel.demo) oberflaeche.oeffne({ art: 'einstieg' });
      if ('hotspots' in abfrage) oberflaeche.hotspotsZeigen = true;
    });
  });

  $effect(() => {
    document.title = szene ? `${szene.titel} · Drachengestüt` : 'Drachengestüt';
  });
  $effect(() => {
    document.body.classList.toggle('spiel-aktiv', raum !== null);
  });

  function taste(e: KeyboardEvent): void {
    if (e.altKey || e.ctrlKey || e.metaKey || raum === null) return;
    const ziel = e.target as HTMLElement;
    if (ziel.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    const oben = oberflaeche.oben;
    if (oben?.art === 'minispiel') return;
    if (e.key === 'Escape') {
      if (oben) oberflaeche.schliesse();
      else if (zurueck && !oberflaeche.editor) oberflaeche.betrete(zurueck);
      e.preventDefault();
      return;
    }
    const nav = NAVIGATION.find((n) => n.taste === e.key);
    if (nav) {
      oberflaeche.betrete(nav.raum);
      e.preventDefault();
    } else if (e.key === 'h' || e.key === 'H') oberflaeche.hotspotsZeigen = !oberflaeche.hotspotsZeigen;
    else if (e.key === 'm' || e.key === 'M') oberflaeche.oeffne({ art: 'menue' });
    else if (e.key === 'p' || e.key === 'P') oberflaeche.oeffne({ art: 'post' });
  }
</script>

<svelte:window onkeydown={taste} />

{#if raum && szene}
  <div class="spiel" class:beschaeftigt={oberflaeche.beschaeftigt}>
    <main class="buehnenflaeche" bind:clientWidth={flaecheB} bind:clientHeight={flaecheH} aria-label="Gestüt {spiel.stand.gestuet.name}">
      <h1 class="unsichtbar">Drachengestüt {spiel.stand.gestuet.name}: {szene.titel}</h1>
      <div class="rahmen" style:transform="translate({passung.links}px, {passung.oben}px) scale({passung.skala})">
        <div class="ecke ol"></div><div class="ecke or"></div><div class="ecke ul"></div><div class="ecke ur"></div>
        <Buehne
          {szene}
          skala={passung.skala}
          onaktion={(a) => oberflaeche.fuehreAus(a)}
          editor={oberflaeche.editor}
          oneditor={(v) => (editorVarianten = { ...editorVarianten, [v.id]: v })}
          startBlick={Number(abfrage['blick'] ?? 0) || 0}
        />
      </div>
      <FensterSchicht />
    </main>
    <Leiste {szene} {zurueck} />
  </div>
{:else}
  <main class="entwicklerseite">
    <p><a href="#/hof">◄ Zurück zum Gestüt</a></p>
    <Minispiele abfrage={route.abfrage} />
  </main>
{/if}

<Meldungen />

<style>
  .entwicklerseite {
    max-width: 78rem;
    margin: 0 auto;
    padding: 1.5rem;
  }
</style>
