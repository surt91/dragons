<!--
  „Karte lesen“ – die Spielfläche (im Minispielrahmen zwischen Einführung und Abschluss): links die Karte als Raster
  (Gelände, Landmarken, Norden oben), rechts die Hinweise in Worten mit ihrer Quelle, das gewählte Feld und die Knöpfe.
  Kein Zeitdruck, ein Grabversuch. Die Regeln (Zeiger, Notizen, wo gegraben werden darf) stehen im Kern
  (`kartelesen`); hier wird nur gezeichnet und bedient.

  Gezeichnet als DOM-Raster statt auf der Leinwand: Jedes Feld ist ein Element mit Namen und Zustand (`role=grid`), das
  der Bildschirmleser ansagt und die Tastatur erreicht; Schrift und Zeichen bleiben bei jeder Größe scharf und wachsen
  mit der großen Schrift. Es gibt keine Bewegung, für die eine Spielschleife nötig wäre.

  Bedienung: Maus – Feld anklicken wählt es, Rechtsklick streicht durch; Tastatur – Pfeile bewegen den Zeiger,
  Leertaste streicht durch, Eingabe gräbt. Wie in der Spielbühne steht der Ausstieg des Fensters (`ausstieg.svelte.ts`)
  bei den Knöpfen des Spiels, solange es läuft. Haken: `data-minispiel="kartelesen"`, `data-feld`, `data-zeiger`,
  `data-notiert`, `data-ausgeschlossen`, `data-gelaende`, `data-landmarke`; je Hinweis `data-hinweis-art` (der Hinweis
  als Daten, wie er im Text steht) und `data-bei` (Feld der genannten Landmarke) – für Prüfungen, die die Karte lesen.
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { ausstieg } from '../ausstieg.svelte.ts';
  import { GELAENDE, LANDMARKEN, type GelaendeId, type LandmarkeId, kartelesen } from '@drachen/kern';
  import Aktionsknopf from '../../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../../lib/komponenten/Info.svelte';
  import { gibtBild } from '../../raeume/bilder.ts';
  import { bildUrl } from '../../raeume/bildquellen.ts';
  import type { Grabungsstelle, MinispielErgebnis } from '../typen.ts';
  import { GELAENDE_ANSICHT, feldBeschreibung, feldName, felder, gelaendeDerKarte, spaltenNamen } from './ansicht.ts';
  import { LANDMARKEN_ZEICHEN } from './zeichen.ts';

  interface Props {
    aufgabe: kartelesen.KartenAufgabe;
    /** Quelle je Hinweis der Schatzsuche (Nummer des Hinweises → Name). */
    quellen: readonly string[];
    /** Name des Drachen (Spürnase). */
    drache: string;
    onfertig: (ergebnis: MinispielErgebnis<Grabungsstelle>) => void;
  }

  let { aufgabe, quellen, drache, onfertig }: Props = $props();

  let g = $state<kartelesen.Grabung>(untrack(() => kartelesen.starteGrabung(aufgabe)));
  let ansage = $state('');
  let raster = $state<HTMLElement | null>(null);
  const beginn = performance.now();
  const zeilen = $derived(felder(aufgabe, g));
  const gewaehlt = $derived(zeilen[g.zeiger.zeile]![g.zeiger.spalte]!);
  const grund = $derived(kartelesen.pruefeGrabung(aufgabe, g, g.zeiger));
  const id = `karte-${Math.random().toString(36).slice(2, 9)}`;

  /** Generierte Kartenkachel (D6): Kombi-Kachel (Gelände + Landmarke) oder reine Geländekachel. */
  function kachelFuer(gelaende: GelaendeId, landmarke: LandmarkeId | null): { url: string; integriert: boolean } | null {
    if (landmarke) {
      const kombi = `minispiele/karte-${gelaende}-${landmarke}`;
      if (gibtBild(kombi)) return { url: bildUrl(kombi), integriert: true };
    }
    const rein = `minispiele/karte-${gelaende}`;
    return gibtBild(rein) ? { url: bildUrl(rein), integriert: false } : null;
  }

  $effect(() => {
    raster?.focus({ preventScroll: true });
  });

  /** Ausstieg des Fensters („Zurück zur Wahl“): steht hier, solange das Spiel läuft; das Fenster lässt dann seinen Fuß weg. */
  const aus = ausstieg();
  onMount(() => {
    aus?.beginnt();
    return () => {
      aus?.endet();
    };
  });

  function zeige(lage: kartelesen.Lage): void {
    g = kartelesen.zeigeAuf(aufgabe, g, lage);
  }

  function notiere(lage: kartelesen.Lage = g.zeiger): void {
    const vorher = g.notizen.length;
    g = kartelesen.notiere(aufgabe, g, lage);
    ansage = `${feldName(lage)} ${g.notizen.length > vorher ? 'durchgestrichen' : 'wieder frei'}.`;
  }

  function graben(): void {
    const neu = kartelesen.grabe(aufgabe, g);
    if (!neu.gegraben) {
      ansage = grund ?? '';
      return;
    }
    g = neu;
    ansage = `Gegraben bei ${feldName(neu.gegraben)}.`;
    onfertig({
      ausfuehrung: { grabung: neu.gegraben }, ergebnis: null, assistenz: false,
      teilwerte: { notizen: neu.notizen.length }, dauer: (performance.now() - beginn) / 1000,
    });
  }

  const RICHTUNG: Readonly<Record<string, kartelesen.Zeigerrichtung>> = { ArrowUp: 'hoch', ArrowDown: 'runter', ArrowLeft: 'links', ArrowRight: 'rechts' };

  function taste(e: KeyboardEvent): void {
    const r = RICHTUNG[e.key];
    if (r) {
      g = kartelesen.bewegeZeiger(aufgabe, g, r);
      e.preventDefault();
    } else if (e.key === ' ') {
      if (!e.repeat) notiere();
      e.preventDefault();
    } else if (e.key === 'Enter') {
      if (!e.repeat) graben();
      e.preventDefault();
    }
  }
</script>

<div class="kartelesen" data-minispiel="kartelesen" data-gegraben={g.gegraben ? feldName(g.gegraben) : undefined}>
  <div class="karte-spalte">
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      class="karte-raster"
      role="grid"
      tabindex="0"
      aria-label="Karte, Norden ist oben. Pfeiltasten wählen ein Feld, Leertaste streicht durch, Eingabe gräbt."
      aria-activedescendant="{id}-{gewaehlt.name}"
      style:--spalten={aufgabe.breite}
      bind:this={raster}
      onkeydown={taste}
    >
      <div class="karte-zeile" role="row">
        <span class="karte-ecke" role="columnheader" aria-label="Norden oben"><span aria-hidden="true">N ↑</span></span>
        {#each spaltenNamen(aufgabe.breite) as s (s)}<span class="karte-kopf" role="columnheader">{s}</span>{/each}
      </div>
      {#each zeilen as zeile, z (z)}
        <div class="karte-zeile" role="row">
          <span class="karte-kopf" role="rowheader">{z + 1}</span>
          {#each zeile as f (f.name)}
            {@const kachel = kachelFuer(f.gelaende, f.landmarke)}
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <div
              class="karte-feld"
              id="{id}-{f.name}"
              role="gridcell"
              tabindex="-1"
              aria-selected={f.zeiger}
              aria-label={feldBeschreibung(f)}
              data-feld={f.name}
              data-gelaende={f.gelaende}
              style:--feld-grund={GELAENDE_ANSICHT[f.gelaende].farbe}
              style:--feld-muster={GELAENDE_ANSICHT[f.gelaende].muster}
              style:--feld-mustergroesse={GELAENDE_ANSICHT[f.gelaende].groesse}
              data-landmarke={f.landmarke ?? undefined}
              data-zeiger={f.zeiger ? '' : undefined}
              data-notiert={f.notiert ? '' : undefined}
              data-ausgeschlossen={f.ausgeschlossen ? '' : undefined}
              data-gegraben-hier={f.gegraben ? '' : undefined}
              onclick={() => zeige(f.lage)}
              oncontextmenu={(e) => {
                e.preventDefault();
                notiere(f.lage);
              }}
            >
              {#if kachel}
                <img class="karte-kachel" src={kachel.url} alt="" draggable="false" />
              {/if}
              {#if f.landmarke}
                {#if !kachel?.integriert}
                  {@const z = LANDMARKEN_ZEICHEN[f.landmarke]}
                  <svg class="karte-zeichen" viewBox="0 0 24 24" aria-hidden="true">
                    {#if z.fuellung}<path class="fuellung" d={z.fuellung} />{/if}
                    <path d={z.striche} />
                    {#if z.fuellung}<path d={z.fuellung} />{/if}
                  </svg>
                {/if}
                <span class="karte-name" aria-hidden="true">{LANDMARKEN[f.landmarke].name}</span>
              {/if}
              {#if f.ausgeschlossen}<span class="karte-spur" aria-hidden="true">nichts</span>{/if}
              {#if f.notiert}<svg class="karte-strich" viewBox="0 0 10 10" preserveAspectRatio="none" aria-hidden="true"><path d="M1 1L9 9M9 1L1 9" /></svg>{/if}
              {#if f.gegraben}<span class="karte-loch" aria-hidden="true"></span>{/if}
            </div>
          {/each}
        </div>
      {/each}
    </div>
  </div>

  <div class="karte-seite">
    <h3>Hinweise</h3>
    <ol class="karte-hinweise liste-schlicht" data-hinweise>
      {#each aufgabe.hinweise as h (h.nummer)}
        <li data-hinweis={h.nummer} data-hinweis-art={JSON.stringify(h.hinweis)} data-bei={'landmarke' in h.hinweis ? feldName(aufgabe.landmarken[h.hinweis.landmarke]!.lage) : undefined}>
          <q>{h.text}</q> <span class="leise klein">{quellen[h.nummer] ?? ''}</span>
        </li>
      {/each}
    </ol>
    {#if aufgabe.ausgeschlossen.length > 0}
      <p class="klein" data-spuernase>
        {drache} wittert an {aufgabe.ausgeschlossen.length === 1 ? 'einer Stelle' : `${aufgabe.ausgeschlossen.length} Stellen`} nichts<Info von="spuernase" />.
      </p>
    {/if}
    <p class="karte-wahl" data-gewaehlt={gewaehlt.name}><strong>{gewaehlt.name}</strong> · {feldBeschreibung(gewaehlt).split(', ').slice(1).join(', ')}</p>
    <div class="reihe">
      <Aktionsknopf art="gross" {grund} onclick={graben}>Hier graben</Aktionsknopf>
      <button class="knopf leise" type="button" onclick={() => notiere()} aria-pressed={gewaehlt.notiert}>{gewaehlt.notiert ? 'Strich weg' : 'Durchstreichen'}</button>
      {#if aus}<button class="knopf leise klein" type="button" onclick={() => aus.verlassen()} data-ausstieg>{aus.textImSpiel}</button>{/if}
    </div>
    <ul class="karte-legende liste-schlicht" aria-label="Gelände">
      {#each gelaendeDerKarte(aufgabe) as l (l)}
        {@const probeKachel = kachelFuer(l, null)}
        <li>
          <span
            class="karte-probe"
            data-gelaende={l}
            style:--feld-grund={GELAENDE_ANSICHT[l].farbe}
            style:--feld-muster={probeKachel ? `url("${probeKachel.url}")` : GELAENDE_ANSICHT[l].muster}
            style:--feld-mustergroesse={probeKachel ? 'cover' : GELAENDE_ANSICHT[l].groesse}
            aria-hidden="true"
          ></span>{GELAENDE[l].name}
        </li>
      {/each}
    </ul>
    <p class="klein leise karte-tasten">
      <kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd> wählen · <kbd>Leertaste</kbd> oder Rechtsklick durchstreichen · <kbd>Eingabe</kbd> graben
    </p>
  </div>
  <div class="unsichtbar" aria-live="polite">{ansage}</div>
</div>

<style>
  .kartelesen {
    --feld: clamp(2.8rem, min(10vmin, calc((100svh - 19rem) / 5.6)), 6.2rem);
    display: grid;
    grid-template-columns: auto minmax(16rem, 1fr);
    gap: var(--a5);
    align-items: start;
    padding: var(--a4);
    border-radius: var(--rund-gross);
    background: var(--pergament);
    border: var(--rand);
    box-shadow: var(--schatten);
  }
  @media (max-width: 900px) {
    .kartelesen {
      grid-template-columns: 1fr;
    }
  }
  .karte-spalte {
    display: grid;
    justify-items: start;
  }
  .karte-raster {
    display: grid;
    gap: 0;
    padding: var(--a2);
    border: 2px solid var(--leinwand-rand);
    border-radius: var(--rund);
    background: var(--papier-hell);
  }
  .karte-raster:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 3px;
  }
  .karte-zeile {
    display: grid;
    grid-template-columns: 1.8rem repeat(var(--spalten), var(--feld));
  }
  .karte-zeile:first-child {
    grid-template-rows: 1.6rem;
  }
  .karte-kopf,
  .karte-ecke {
    display: grid;
    place-items: center;
    font: 600 var(--groesse-klein) var(--schrift-titel);
    color: var(--tinte-leise);
  }
  .karte-feld {
    position: relative;
    height: var(--feld);
    display: grid;
    place-items: center;
    align-content: center;
    border: 1px solid var(--feld-linie);
    outline: 1px solid var(--gelaende-muster);
    outline-offset: -1px;
    cursor: var(--zeiger-benutzen);
    overflow: hidden;
  }
  /* Gelände: Farbe und Muster je Art aus GELAENDE_ANSICHT (ansicht.ts) */
  .karte-feld,
  .karte-probe {
    background-color: var(--feld-grund);
    background-image: var(--feld-muster);
    background-size: var(--feld-mustergroesse);
  }
  .karte-feld[data-zeiger] {
    box-shadow: inset 0 0 0 3px var(--glut-tief), inset 0 0 0 5px var(--papier-hell);
    z-index: 1;
  }
  .karte-raster:focus-visible .karte-feld[data-zeiger] {
    box-shadow: inset 0 0 0 4px var(--fokus), inset 0 0 0 6px var(--papier-hell);
  }
  .karte-kachel {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
    user-select: none;
  }
  .karte-zeichen {
    position: relative;
    z-index: 1;
    width: 72%;
    height: 72%;
    margin-bottom: 0.7rem;
    fill: none;
    stroke: var(--tinte);
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .karte-zeichen .fuellung {
    fill: var(--papier-hell);
    stroke: none;
  }
  .karte-name {
    position: absolute;
    z-index: 1;
    bottom: 3px;
    font: italic 600 0.68rem/1.15 var(--schrift-titel);
    color: var(--tinte);
    background: var(--papier-hell);
    padding: 0.1rem 0.32rem;
    border-radius: 2px;
  }
  /* Die Spürnase hat hier nichts gewittert: Feld ausgewaschen und gestrichelt umrandet */
  .karte-feld[data-ausgeschlossen] {
    background-blend-mode: luminosity;
    filter: saturate(0.25) brightness(1.06);
  }
  .karte-spur {
    position: absolute;
    inset: 4px;
    display: grid;
    place-items: end center;
    border: 2px dashed var(--gelaende-gestrichen);
    border-radius: 3px;
    font: italic 0.7rem var(--schrift-titel);
    color: var(--tinte);
  }
  .karte-strich {
    position: absolute;
    inset: 12%;
    width: 76%;
    height: 76%;
    fill: none;
    stroke: var(--rote-tinte);
    stroke-width: 1.1;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
  .karte-strich path {
    stroke-width: 3px;
  }
  .karte-loch {
    position: absolute;
    inset: 28%;
    border-radius: 50%;
    background: radial-gradient(circle, var(--holz-tief) 0 45%, var(--holz) 60%, transparent 72%);
  }
  .karte-legende {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a1) var(--a3);
    font-size: var(--groesse-klein);
  }
  .karte-legende li {
    display: flex;
    gap: 0.35rem;
    align-items: center;
  }
  .karte-probe {
    width: 1.2rem;
    height: 1.2rem;
    border: 1px solid var(--gelaende-muster);
    border-radius: 2px;
  }
  .karte-seite {
    display: grid;
    gap: var(--a2);
    align-content: start;
  }
  .karte-seite h3 {
    margin: 0;
  }
  .karte-hinweise {
    display: grid;
    gap: var(--a2);
  }
  .karte-hinweise q {
    font-family: var(--schrift-titel);
    font-size: 1.12em;
    line-height: 1.25;
  }
  .karte-hinweise span {
    display: block;
  }
  .karte-wahl {
    margin: 0;
    padding: var(--a2) var(--a3);
    background: var(--wasch);
    border-radius: var(--rund-klein);
  }
  .karte-tasten {
    margin: 0;
  }
</style>
