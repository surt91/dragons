<!--
  App: das begehbare Gestüt. Bühne ohne Rahmen und ohne Beschnitt (volle Höhe, breite Formate zeigen mehr vom Raum;
  freie Fläche mit gezeichneter Füllung),
  Fenster über der leicht abgedunkelten Bühne, Leiste unten. Räume sind Hash-Routen (`#/stall`, `#/box/D3`); Fenster liegen als Stapel im
  Oberflächenzustand. Tastatur: 1–7 Räume, H Hotspots, M Menü, P Post, W „Weiter“ (Umschalt + W: nur eine Woche),
  J Plan der Jahreszeit, A Anlässe des Halts, Z Zuchtbuch, B Handbuch, E Abenteuerbuch (außer B alle über `oberflaeche.vomSpieler`), Esc schließt (zuerst einen offenen Erklärzettel)
  bzw. geht zurück, ←/→ Panorama, in Box und Steckbrief der vorige bzw. nächste Drache. Zurück im Browser schließt ebenso zuerst das oberste Fenster (lib/navigation.svelte.ts).

  Entwicklung: `#/…?editor` öffnet den Editor der Bühne, `?demo=start|schlupf|kinderstube|erwachsen|ausgebaut|zucht|jungtiere|lindwurm|himmelsdrache|zielschiessen` lädt einen Vorführstand,
  `?fenster=ei:D5` öffnet ein Fenster (`minispiel:erster`, `brief:zeitraum`, `bindungsmoment:erster` als Kurzformen, lib/fenster.ts), `?blick=0..1` scrollt ein
  Panorama, `?hotspots` hebt alle Hotspots hervor; im Vorführstand verschiebt `?woche=<n>` das Datum (Jahreszeiten),
  `?stufen=labor:1` setzt Ausbaustufen, `?gold=0` den Kassenstand, `?ruhestand=D1` schickt Drachen auf die Sonnenwiese und
  `?geraete=keine` (bzw. `?geraete=schierlampe,pigmentprisma`) bestimmt die Geräte, `?gruenden=1` (bzw. `?gruenden=urkunde|start|markt|werkstatt`
  mit `&voreinstellung=normal|sandbox`, Weltsamen mit `?seed=`) öffnet „Gestüt gründen“, `?trophaeen=viele` füllt den Pokalschrank,
  `?grafikprobe` lädt `grafikprobe.verlieren()`/`zurueckgeben()` (Verlust des WebGL-Kontexts, lib/grafikprobe.ts). `?fenster=brief:schlupfbrief` öffnet den
  neuesten Schlupfbrief (ebenso `zeitraum`, `urkunde`, `ehrung`, `verband`, `einladung`), `ei:gelege` das Ei-Fenster des neuesten ungebrüteten Geleges.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import Buehne from './buehne/Buehne.svelte';
  import Leiste from './buehne/Leiste.svelte';
  import FensterSchicht from './fenster/FensterSchicht.svelte';
  import DrehHinweis from './lib/komponenten/DrehHinweis.svelte';
  import Meldungen from './lib/komponenten/Meldungen.svelte';
  import TabHinweis from './lib/komponenten/TabHinweis.svelte';
  import TutorialLeiste from './lib/komponenten/TutorialLeiste.svelte';
  import { RAEUME, sichtbareNavigation, szeneFuer, zurueckAus } from './raeume/index.ts';
  import type { Variante } from './raeume/typen.ts';
  import { buehnePassen, weltBreite } from './lib/komponenten/buehnenpassung.ts';
  import { type Aktion, type FensterAuftrag, type RaumId, fensterAusText, wegklickbar } from './lib/fenster.ts';
  import { navigation, raumDerRoute } from './lib/navigation.svelte.ts';
  import { oberflaeche } from './lib/oberflaeche.svelte.ts';
  import { ENTWICKLERHILFEN, entwicklerteile } from './lib/entwicklerhilfen.ts';
  import { spiel } from './lib/spiel.svelte.ts';
  import { einstellungen } from './lib/einstellungen.svelte.ts';
  import { TELEFON_HOCHKANT, aufTelefon, bedientPerFinger } from './lib/geraet.ts';
  import { type Disziplin, veranstaltung } from '@drachen/kern';
  import { klang } from './lib/klang.ts';
  import { musik } from './lib/musik.ts';
  import { musikFuer, musikPegel } from './lib/musikwahl.ts';
  import { istTutorialZiel } from './lib/tutorial.ts';
  import { tutorial } from './lib/tutorial.svelte.ts';

  const route = $derived(navigation.route);
  const raum = $derived<RaumId | null>(raumDerRoute(route));
  const abfrage = $derived({ ...Object.fromEntries(new URLSearchParams(location.search)), ...route.abfrage });

  // Editor (Entwicklerhilfe): bearbeitete Varianten ersetzen die aus den Raumdaten
  let editorVarianten = $state.raw<Record<string, Variante>>({});
  $effect(() => {
    oberflaeche.editor = ENTWICKLERHILFEN && 'editor' in abfrage;
  });

  const szene = $derived.by(() => {
    if (!raum) return null;
    const basis = szeneFuer(raum, spiel.stand, route.parameter);
    const bearbeitet = editorVarianten[basis.variante.id];
    return bearbeitet ? szeneFuer(raum, spiel.stand, route.parameter, bearbeitet) : basis;
  });

  /** Wohin „Zurück“ führt, legt jeder Raum in seiner Definition fest. */
  const zurueck = $derived(raum ? zurueckAus(raum, spiel.stand, route.parameter) : null);

  // Bühne ohne Rahmen und ohne Beschnitt: immer volle Höhe, breite Formate zeigen mehr vom Raum zur Seite
  // (Panorama, Seitenreserve des Raumbilds); der Rest der Fläche trägt die gezeichnete Füllung (--buehnenfuellung).
  let flaecheB = $state(0);
  let flaecheH = $state(0);
  /**
   * Erst wenn die Fläche vermessen ist, kommt die Bühne: Mit einem vorläufigen Maßstab forderte sie alle Drachen zuerst
   * in einer falschen Größe an, und auf Handys entstand jeder zweimal.
   */
  let vermessen = $state(false);
  $effect(() => {
    if (flaecheB > 0 && flaecheH > 0) vermessen = true;
  });
  const passung = $derived(buehnePassen(flaecheB, flaecheH, weltBreite(szene?.breite ?? 1600, szene?.variante.seitenreserve)));

  /** Darunter fehlt Platz: mit der Maus geprüft ab 1280 × 720, auf Tablets im Querformat ab 1024 × 680 (ADR 0064). Smartphones im
      Querformat haben einen eigenen Aufbau (ADR 0066). */
  const KLEINES_FENSTER = { breite: 1000, hoehe: 600 } as const;

  // Beim Start: Fenster aus der Adresse, sonst der Einstieg beim ersten Spiel
  let gestartet = false;
  $effect(() => {
    if (gestartet) return;
    gestartet = true;
    untrack(() => {
      // Kurzformen wie `minispiel:erster` löst der Kurztext mit dem Spielstand auf (lib/fenster.ts)
      const ausAdresse = abfrage['fenster'] ? fensterAusText(abfrage['fenster'], spiel.stand) : null;
      // Die vorbereiteten Spielstände sind eine Entwicklerhilfe (App-Regel 9)
      const f = ausAdresse?.art === 'spielstaende' && !ENTWICKLERHILFEN ? null : ausAdresse;
      // `?gruenden=1` bzw. `?gruenden=werkstatt&voreinstellung=normal`: Gestüt gründen, auf einem Schritt aufgeschlagen
      const gruenden = abfrage['gruenden'] !== undefined ? fensterAusText(`gruenden:${abfrage['gruenden']}:${abfrage['voreinstellung'] ?? ''}`, spiel.stand) : null;
      if (f) oberflaeche.oeffne(f);
      else if (gruenden) oberflaeche.oeffne(gruenden);
      else if (spiel.gruendungAnbieten && !spiel.demo) oberflaeche.oeffne({ art: 'gruenden' });
      else if (spiel.einstieg && !spiel.demo) oberflaeche.oeffne({ art: 'einstieg' });
      if ('hotspots' in abfrage) oberflaeche.hotspotsZeigen = true;
      // Das Smartphone hat quer einen eigenen Aufbau und hochkant den DrehHinweis (ADR 0066)
      if (!spiel.demo && !aufTelefon() && !matchMedia(TELEFON_HOCHKANT).matches && (innerWidth < KLEINES_FENSTER.breite || innerHeight < KLEINES_FENSTER.hoehe)) {
        // Tablet hochkant (ADR 0064)
        spiel.melde(bedientPerFinger() && innerWidth < innerHeight
          ? 'Dreh das Gerät ins Querformat. Hochkant ist zu wenig Platz.'
          : 'Dieses Fenster ist recht klein. Am besten spielt es sich ab etwa 1280 × 720.');
      }
    });
  });

  $effect(() => {
    document.title = szene ? `${szene.titel} · Drachengestüt` : 'Drachengestüt';
  });
  $effect(() => {
    document.body.classList.toggle('spiel-aktiv', raum !== null);
  });

  $effect(() => {
    if (spiel.demo || !tutorial.aktiv) return;
    tutorial.pruefe(spiel.stand, raum, oberflaeche.oben?.art ?? null);
  });

  $effect(() => {
    const imMinispiel = oberflaeche.oben?.art === 'minispiel' || oberflaeche.oben?.art === 'zuschauen';
    klang.setzeRaum(raum, Boolean(szene?.winter), einstellungen.raumklang && !imMinispiel && !oberflaeche.editor);
  });

  /** Disziplin des offenen Minispiels (Start, Zuschauen, Übungslauf). */
  const spielDisziplin = $derived.by((): Disziplin | null => {
    const f = oberflaeche.fenster.findLast((x) => x.art === 'minispiel' || x.art === 'zuschauen' || x.art === 'uebungslauf');
    if (!f) return null;
    if (f.art === 'uebungslauf') return f.ziel.disziplin;
    const start = spiel.stand.wettbewerb.offeneStarts.find((x) => x.id === f.startId);
    return start ? veranstaltung(start.veranstaltungId).disziplin : null;
  });
  const musikstueck = $derived(musikFuer({ raum, winter: Boolean(szene?.winter), fenster: oberflaeche.fenster.map((f) => f.art), disziplin: spielDisziplin }));
  $effect(() => musik.setze(oberflaeche.editor || spiel.verdraengt ? null : musikstueck, einstellungen.musik ? musikPegel(einstellungen.musikLautstaerke) : 0));

  function beiKlick(e: MouseEvent): void {
    void klang.freischalten().then(() => musik.freigeschaltet());
    const el = e.target as HTMLElement | null;
    if (el?.closest('button, [role="tab"], [role="button"], [data-bedienbar], [data-hotspot]')) {
      klang.spiele('klick', einstellungen.ton);
    }
  }

  const tutorialZiel = $derived.by(() => {
    const schritt = !spiel.demo && tutorial.aktiv ? tutorial.schritt : null;
    if (!schritt || !raum) return undefined;
    const aktuellerRaum = raum;
    return (a: Aktion) => istTutorialZiel(a, schritt, aktuellerRaum);
  });

  /** Gehört die Taste dem Eingabefeld im Fokus? Ein Kästchen braucht nur die Leertaste, ein leeres Suchfeld kein Escape. */
  function behaeltTaste(ziel: HTMLElement, key: string): boolean {
    const feld = ziel.closest?.('input, textarea, select, [contenteditable="true"]');
    if (!feld) return false;
    if (!(feld instanceof HTMLInputElement)) return true;
    if (feld.type === 'checkbox') return false;
    if (feld.type === 'radio') return key.startsWith('Arrow');
    return !(feld.type === 'search' && feld.value === '' && key === 'Escape');
  }

  function taste(e: KeyboardEvent): void {
    // Was ein Minispiel (oder ein anderes Element) schon behandelt hat, gehört ihm: Im Übungslauf wählt „2“ ein Kommando, nicht den Stall
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || raum === null || spiel.verdraengt) return;
    const ziel = e.target as HTMLElement;
    if (behaeltTaste(ziel, e.key)) return;
    const oben = oberflaeche.oben;
    // ein Fenster, das sich nicht wegklicken lässt (laufendes Minispiel), sperrt auch die Tasten der App
    if (oben && !wegklickbar(oben)) return;
    if (e.key === 'Escape') {
      if (oben) oberflaeche.schliesseOberstes();
      else if (zurueck && !oberflaeche.editor) oberflaeche.betrete(zurueck);
      e.preventDefault();
      return;
    }
    // In Panoramen gehören die Pfeiltasten dem Blick (Buehne.svelte); die Box ist keines
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !oberflaeche.editor) {
      if (oberflaeche.blaettere(e.key === 'ArrowLeft' ? 'voriger' : 'naechster')) e.preventDefault();
      return;
    }
    const oeffne = (name: string, f: FensterAuftrag): void => oberflaeche.vomSpieler(name, () => oberflaeche.oeffne(f));
    const nav = sichtbareNavigation(spiel.stand).find((n) => n.taste === e.key);
    if (nav) {
      oberflaeche.vomSpieler(RAEUME[nav.raum].name, () => oberflaeche.betrete(nav.raum));
      e.preventDefault();
    } else if (e.key === 'h' || e.key === 'H') oberflaeche.hotspotsZeigen = !oberflaeche.hotspotsZeigen;
    else if (e.key === 'm' || e.key === 'M') oeffne('Menü', { art: 'menue' });
    else if (e.key === 'p' || e.key === 'P') oeffne('Post', { art: 'post' });
    else if (e.key === 'j' || e.key === 'J') oeffne('Plan der Jahreszeit', { art: 'jahreszeit' });
    else if (e.key === 'a' || e.key === 'A') oeffne('Halt', { art: 'halt' });
    else if (e.key === 'z' || e.key === 'Z') oeffne('Zuchtbuch', { art: 'zuchtbuch' });
    // Nachschlagen geht immer: Das Handbuch führt nirgends hin, und was darunter hält, bleibt stehen (`aufgebaut`)
    else if (e.key === 'b' || e.key === 'B') oberflaeche.oeffne({ art: 'handbuch' });
    else if (e.key === 'e' || e.key === 'E') oeffne('Abenteuerbuch', { art: 'abenteuerbuch' });
    else if ((e.key === 'w' || e.key === 'W') && !oben) oberflaeche.weiter(e.shiftKey);
  }
</script>

<svelte:window onkeydown={(e) => { klang.freischalten(); taste(e); }} onclick={beiKlick} />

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
        {#if vermessen}
          <Buehne
            {szene}
            parameter={route.parameter}
            skala={passung.skala}
            onaktion={(a) => oberflaeche.fuehreAus(a)}
            editor={oberflaeche.editor}
            oneditor={(v) => (editorVarianten = { ...editorVarianten, [v.id]: v })}
            startBlick={abfrage['blick'] !== undefined ? Number(abfrage['blick']) || 0 : undefined}
            sicht={passung.sicht}
            ruht={oberflaeche.fenster.length > 0}
            {tutorialZiel}
          />
        {/if}
      </div>
      {#if !spiel.demo && !oberflaeche.editor}<TutorialLeiste />{/if}
      <FensterSchicht />
    </main>
    <Leiste {szene} {zurueck} />
  </div>
{:else if entwicklerteile}
  <main class="entwicklerseite">
    <p><a href="#/hof">◄ Zurück zum Gestüt</a></p>
    <!-- Entwicklerseite: erst bei Bedarf geladen (eigener Bundle-Teil) -->
    {#await entwicklerteile.minispiele() then m}<m.default abfrage={route.abfrage} />{/await}
  </main>
{/if}

<Meldungen />
{#if raum}<DrehHinweis stand={spiel.stand} />{/if}
{#if spiel.verdraengt}<TabHinweis />{/if}

<style>
  .entwicklerseite {
    max-width: 78rem;
    margin: 0 auto;
    padding: 1.5rem;
  }
</style>
