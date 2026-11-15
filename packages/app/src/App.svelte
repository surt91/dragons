<!--
  App: das begehbare Gestüt. Bühne ohne Rahmen und ohne Beschnitt (volle Höhe, breite Formate zeigen mehr vom Raum;
  freie Fläche mit gezeichneter Füllung),
  Fenster über der leicht abgedunkelten Bühne, Leiste unten. Räume sind Hash-Routen (`#/stall`, `#/box/D3`); Fenster liegen als Stapel im
  Oberflächenzustand. Tastatur: 1–6 Räume, H Hotspots, M Menü, P Post, W „Weiter“ (Umschalt + W: nur eine Woche),
  J Plan der Jahreszeit, A Anlässe des Halts, Z Zuchtbuch, B Handbuch, Esc schließt (zuerst einen offenen Erklärzettel)
  bzw. geht zurück, ←/→ Panorama.

  Entwicklung: `#/…?editor` öffnet den Editor der Bühne, `?demo=start|schlupf|kinderstube|erwachsen|ausgebaut|zucht|jungtiere|lindwurm|zielschiessen` lädt einen Vorführstand,
  `?fenster=ei:D5` öffnet ein Fenster (`minispiel:erster`, `brief:zeitraum`, `bindungsmoment:erster` als Kurzformen), `?blick=0..1` scrollt ein
  Panorama, `?hotspots` hebt alle Hotspots hervor; im Vorführstand verschiebt `?woche=<n>` das Datum (Jahreszeiten),
  `?stufen=labor:1` setzt Ausbaustufen, `?gold=0` den Kassenstand, `?ruhestand=D1` schickt Drachen auf die Sonnenwiese und
  `?geraete=keine` (bzw. `?geraete=schierlampe,pigmentprisma`) bestimmt die Geräte, `?trophaeen=viele` füllt den Pokalschrank. `?fenster=brief:schlupfbrief` öffnet den
  neuesten Schlupfbrief (ebenso `zeitraum`, `urkunde`, `ehrung`, `verband`, `einladung`), `ei:gelege` das Ei-Fenster des neuesten ungebrüteten Geleges.
-->
<script lang="ts">
  import { lebensphase } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Buehne from './buehne/Buehne.svelte';
  import Leiste from './buehne/Leiste.svelte';
  import FensterSchicht from './fenster/FensterSchicht.svelte';
  import Meldungen from './lib/komponenten/Meldungen.svelte';
  import { NAVIGATION, szeneFuer } from './raeume/index.ts';
  import type { Variante } from './raeume/typen.ts';
  import { buehnePassen, weltBreite } from './lib/komponenten/buehnenpassung.ts';
  import { type RaumId, fensterAusText } from './lib/fenster.ts';
  import { navigation, raumDerRoute } from './lib/navigation.svelte.ts';
  import { oberflaeche } from './lib/oberflaeche.svelte.ts';
  import { spiel } from './lib/spiel.svelte.ts';

  const route = $derived(navigation.route);
  const raum = $derived<RaumId | null>(raumDerRoute(route));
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
    return lebensphase(d, spiel.stand.woche) === 'schluepfling' || d.kinderstube ? 'bruthaus' : 'stall';
  });

  // Bühne ohne Rahmen und ohne Beschnitt: immer volle Höhe, breite Formate zeigen mehr vom Raum zur Seite
  // (Panorama, Seitenreserve des Raumbilds); der Rest der Fläche trägt die gezeichnete Füllung (--buehnenfuellung).
  let flaecheB = $state(0);
  let flaecheH = $state(0);
  const passung = $derived(buehnePassen(flaecheB, flaecheH, weltBreite(szene?.breite ?? 1600, szene?.variante.seitenreserve)));

  // Beim Start: Fenster aus der Adresse, sonst der Einstieg beim ersten Spiel
  let gestartet = false;
  $effect(() => {
    if (gestartet) return;
    gestartet = true;
    untrack(() => {
      let f = abfrage['fenster'] ? fensterAusText(abfrage['fenster']) : null;
      // `minispiel:erster` – der erste offene, selbst geführte Start (Aufnahmen, Tests)
      if (f?.art === 'minispiel' && f.startId === 'erster') {
        const start = spiel.stand.wettbewerb.offeneStarts.find((x) => x.fuehrung === 'selbst') ?? spiel.stand.wettbewerb.offeneStarts[0];
        f = start ? { art: 'minispiel', startId: start.id } : null;
      }
      // `brief:zeitraum` – der neueste Bericht über einen Zeitraum, `bindungsmoment:erster` – der neueste Bindungsmoment
      if (f?.art === 'brief' && (f.briefId === 'zeitraum' || f.briefId === 'schlupfbrief' || f.briefId === 'urkunde' || f.briefId === 'ehrung' || f.briefId === 'verband' || f.briefId === 'einladung')) {
        const brief = oberflaeche.neuesterBrief(f.briefId);
        f = brief ? { art: 'brief', briefId: brief.id } : null;
      }
      // `ei:gelege` – das neueste ungebrütete Ei (Vergleich des Geleges)
      if (f?.art === 'ei' && f.eiId === 'gelege') {
        const ei = Object.values(spiel.stand.eier).filter((e) => e.zustand === 'gelagert').sort((a, b) => b.gelegt - a.gelegt)[0];
        f = ei ? { art: 'ei', eiId: ei.id } : null;
      }
      if (f?.art === 'bindungsmoment' && f.briefId === 'erster') {
        const brief = oberflaeche.neuesterBrief('bindungsmoment');
        f = brief ? { art: 'bindungsmoment', briefId: brief.id } : null;
      }
      // `ergebnis:letzter` – der Festtag des letzten Ergebnisses
      if (f?.art === 'ergebnis' && f.festtagId === 'letzter') {
        const e = spiel.stand.wettbewerb.ergebnisse.at(-1);
        f = e ? { art: 'ergebnis', festtagId: e.festtag } : null;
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
    else if (e.key === 'j' || e.key === 'J') oberflaeche.oeffne({ art: 'jahreszeit' });
    else if (e.key === 'a' || e.key === 'A') oberflaeche.oeffne({ art: 'halt' });
    else if (e.key === 'z' || e.key === 'Z') oberflaeche.oeffne({ art: 'zuchtbuch' });
    else if (e.key === 'b' || e.key === 'B') oberflaeche.oeffne({ art: 'handbuch' });
    else if ((e.key === 'w' || e.key === 'W') && !oben) oberflaeche.weiter(e.shiftKey);
  }
</script>

<svelte:window onkeydown={taste} />

{#if raum && szene}
  <!-- Haken für Prüfwerkzeuge (App-Regel 8): Raum, oberstes Fenster, Zahl offener Fenster, Woche, „die Zeit läuft“ -->
  <div
    class="spiel"
    class:beschaeftigt={oberflaeche.beschaeftigt}
    data-raum={raum}
    data-fenster={oberflaeche.oben?.art ?? ''}
    data-fenster-zahl={oberflaeche.fenster.length}
    data-woche={spiel.stand.woche}
    data-beschaeftigt={oberflaeche.beschaeftigt ? 'ja' : 'nein'}
  >
    <main class="buehnenflaeche" data-buehnenflaeche bind:clientWidth={flaecheB} bind:clientHeight={flaecheH} aria-label="Gestüt {spiel.stand.gestuet.name}">
      <h1 class="unsichtbar">Drachengestüt {spiel.stand.gestuet.name}: {szene.titel}</h1>
      <div
        class="rahmen"
        style:width="{passung.sicht}px"
        style:transform="translate({passung.links}px, {passung.oben}px) scale({passung.skala})"
      >
        <Buehne
          {szene}
          skala={passung.skala}
          onaktion={(a) => oberflaeche.fuehreAus(a)}
          editor={oberflaeche.editor}
          oneditor={(v) => (editorVarianten = { ...editorVarianten, [v.id]: v })}
          startBlick={abfrage['blick'] !== undefined ? Number(abfrage['blick']) || 0 : undefined}
          sicht={passung.sicht}
        />
      </div>
      <FensterSchicht />
    </main>
    <Leiste {szene} {zurueck} />
  </div>
{:else}
  <main class="entwicklerseite">
    <p><a href="#/hof">◄ Zurück zum Gestüt</a></p>
    <!-- Entwicklerseite: erst bei Bedarf geladen (eigener Bundle-Teil) -->
    {#await import('./seiten/Minispiele.svelte') then m}<m.default abfrage={route.abfrage} />{/await}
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
