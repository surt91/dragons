<!--
  Einräumen (Trophäenzimmer, ADR 0023): Pokalschrank bzw. Vitrine als Raster, daneben, was davon in der Truhe liegt.
  Ein Stück wählen (Klick, Eingabetaste oder Ziehen), dann einen Platz: Die möglichen Lagen sagt der Kern
  (`moeglicheLagen`), sie sind hervorgehoben; ein gesperrter Platz nennt den Grund des Kerns (`pruefeAufstellen`).
  Wege:
  - Maus und Finger: Stück ziehen und auf einem Platz ablegen; auf die Truhe gezogen kommt es ins Lager (Zeigerereignisse,
    lib/ziehen.ts – kein HTML-Drag-and-Drop, das auf Berührung nicht geht).
  - Berührung und Maus: Stück antippen, dann einen Platz antippen.
  - Tastatur: Stück mit Tab erreichen und mit Eingabe oder Leertaste wählen; der Fokus springt auf den ersten möglichen
    Platz, Pfeiltasten wechseln zwischen den möglichen Plätzen, Eingabe stellt auf, Escape hebt die Wahl auf.
  Die Stücke stehen im Maßstab des Fensters (`MASSSTAB`) so groß wie im Raum (`stueckMass`).
  Haken: `data-einraeumen` (Möbel), `data-raster`, `data-platz="spalte,zeile"` mit `data-moeglich`, `data-stueck`
  (Schlüssel) mit `data-ort` (`raster` oder `lager`) und `data-lage`, `data-gewaehlt`, `data-lager`, `data-von-selbst`,
  `data-ziehbild` (Ziehdarstellung).
-->
<script lang="ts">
  import {
    type AusstellstueckInfo, type Rasterlage, ausstellbareStuecke, darfAnOrt, legeInsLager, moeglicheLagen, pruefeAufstellen, pruefeInsLager,
    raeumePokalschrankAutomatisch, stelleAuf, trophaeenzimmer,
  } from '@drachen/kern';
  import { tick } from 'svelte';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import StueckBild from '../lib/komponenten/StueckBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { RASTER_NAME, type Raster, bedeckteFelder, gleicheLage, lageName, naechsteLage, pfeilRichtung } from '../lib/trophaeenzimmer.ts';
  import { ziehbar } from '../lib/ziehen.ts';
  import { ZELLE as ZELLE_RAUM, zeilenHoehe } from '../raeume/daten/trophaeenzimmer.ts';
  import { LEISTE_MASSSTAB, stueckText } from '../raeume/trophaeen.ts';

  interface Props {
    moebel: Raster;
    /** Schon gewähltes Stück (`stueckSchluessel`), etwa nach einem Klick im Raum. */
    stueck?: string;
    schliessen: () => void;
  }

  let { moebel, stueck, schliessen }: Props = $props();

  /** Maßstab des Fensters gegenüber dem Raum: Zellen und Stücke im selben Verhältnis wie auf der Bühne. */
  const MASSSTAB = { pokalschrank: 0.66, vitrine: 0.68 } as const satisfies Record<Raster, number>;
  const TITEL = RASTER_NAME;

  const s = $derived(spiel.stand);
  const zimmer = $derived(trophaeenzimmer(s));
  const raster = $derived(zimmer[moebel]);
  const zelle = $derived({ b: ZELLE_RAUM[moebel].b * MASSSTAB[moebel], h: ZELLE_RAUM[moebel].h * MASSSTAB[moebel] });
  /** Zeilenhöhen des Rasters: Das oberste Fach des Pokalschranks ist höher. */
  const zeilen = $derived(Array.from({ length: raster.mass.zeilen }, (_, z) => `${zeilenHoehe(moebel, z) * MASSSTAB[moebel]}px`).join(' '));
  /** Was in der Truhe liegt und in dieses Möbel gehört (was wohin darf, steht im Kern: `darfAnOrt`). */
  const lager = $derived(zimmer.truhe.filter((x) => darfAnOrt(x, moebel)));
  const alle = $derived(ausstellbareStuecke(s));

  // svelte-ignore state_referenced_locally
  let gewaehlt = $state<string | null>(stueck ?? null);
  const auswahl = $derived(alle.find((x) => x.schluessel === gewaehlt) ?? null);
  const lagen = $derived(auswahl ? moeglicheLagen(s, auswahl.stueck, moebel) : []);
  /** Platz unter Maus, Finger oder Fokus (Vorschau der bedeckten Felder). */
  let ziel = $state<Rasterlage | null>(null);
  let fokus = $state<Rasterlage | null>(null);
  /** Grund, warum der zuletzt versuchte Platz gesperrt ist (aus dem Kern). */
  let grund = $state<string | null>(null);
  let rueckfrage = $state(false);
  let rasterEl = $state<HTMLElement | null>(null);

  const zellen = $derived(Array.from({ length: raster.mass.zeilen }, (_, zeile) => Array.from({ length: raster.mass.spalten }, (_, spalte) => ({ spalte, zeile }))).flat());
  const moeglich = (l: Rasterlage): boolean => lagen.some((x) => gleicheLage(x, l));
  const vorschau = $derived(auswahl && ziel && moeglich(ziel) ? bedeckteFelder(ziel, auswahl.groesse) : []);
  const inVorschau = (l: Rasterlage): boolean => vorschau.some((x) => gleicheLage(x, l));
  /** Das Stück im Raster, das dieses Feld bedeckt. */
  function stueckAuf(l: Rasterlage): AusstellstueckInfo | undefined {
    return raster.stuecke.find((x) => x.ort?.ort === moebel && bedeckteFelder(x.ort.lage, x.groesse).some((f) => gleicheLage(f, l)));
  }

  const zustand = $derived.by(() => {
    if (grund) return grund;
    if (!auswahl) return 'Wähle ein Stück.';
    if (lagen.length === 0) return `Für ${auswahl.name} ist kein passender Platz frei.`;
    return `Wähle einen Platz für ${auswahl.name}.`;
  });

  async function waehle(x: AusstellstueckInfo | null, mitFokus = false): Promise<void> {
    gewaehlt = x?.schluessel ?? null;
    grund = null;
    ziel = null;
    if (!x || !mitFokus) return;
    await tick();
    fokus = lagen[0] ?? null;
    if (fokus) zelleFokussieren(fokus);
  }

  function zelleFokussieren(l: Rasterlage): void {
    rasterEl?.querySelector<HTMLElement>(`[data-platz="${l.spalte},${l.zeile}"]`)?.focus();
  }

  async function stelle(l: Rasterlage): Promise<void> {
    if (!auswahl) return;
    const k = auswahl.schluessel;
    const g = pruefeAufstellen(s, auswahl.stueck, { ort: moebel, lage: l });
    if (g) {
      grund = g;
      return;
    }
    if (spiel.tue((st) => stelleAuf(st, auswahl.stueck, { ort: moebel, lage: l }))) {
      gewaehlt = null;
      grund = null;
      ziel = null;
      fokus = null;
      await tick();
      rasterEl?.querySelector<HTMLElement>(`[data-stueck="${CSS.escape(k)}"]`)?.focus();
    }
  }

  function insLager(x: AusstellstueckInfo): void {
    if (spiel.tue((st) => legeInsLager(st, x.stueck))) {
      gewaehlt = null;
      grund = null;
    }
  }

  /** Klick oder Antippen eines Feldes: aufstellen, sonst das Stück dort wählen, sonst den Grund nennen. */
  function feldKlick(l: Rasterlage): void {
    if (auswahl && moeglich(l)) {
      void stelle(l);
      return;
    }
    const da = stueckAuf(l);
    if (da) {
      void waehle(da.schluessel === gewaehlt ? null : da);
      return;
    }
    if (auswahl) grund = pruefeAufstellen(s, auswahl.stueck, { ort: moebel, lage: l });
  }

  function feldTaste(e: KeyboardEvent, l: Rasterlage): void {
    const r = pfeilRichtung(e.key);
    if (r) {
      fokus = naechsteLage(lagen, l, r);
      ziel = fokus;
      zelleFokussieren(fokus);
      e.preventDefault();
      e.stopPropagation();
    } else if (e.key === 'Escape') {
      const k = gewaehlt;
      void waehle(null);
      void tick().then(() => (k ? rasterEl?.parentElement?.querySelector<HTMLElement>(`[data-stueck="${CSS.escape(k)}"]`)?.focus() : undefined));
      e.preventDefault();
      e.stopPropagation();
    }
  }

  // Ziehen und Ablegen (Maus, Finger, Stift)
  let ziehen = $state<{ x: number; y: number; stueck: AusstellstueckInfo } | null>(null);

  /** Ablageziel unter dem Zeiger: ein Feld des Rasters oder die Truhe. */
  function zielVon(el: HTMLElement | null): Rasterlage | 'lager' | null {
    if (!el) return null;
    if (el.dataset['ablage'] === 'lager') return 'lager';
    const p = el.dataset['platz']?.split(',').map(Number);
    return p && p.length === 2 ? { spalte: p[0]!, zeile: p[1]! } : null;
  }

  function ziehOptionen(x: AusstellstueckInfo) {
    return {
      beginn: (px: number, py: number) => {
        gewaehlt = x.schluessel;
        grund = null;
        ziehen = { x: px, y: py, stueck: x };
      },
      bewegung: (px: number, py: number, el: HTMLElement | null) => {
        ziehen = { x: px, y: py, stueck: x };
        const z = zielVon(el);
        ziel = z && z !== 'lager' ? z : null;
        grund = ziel && !moeglich(ziel) ? pruefeAufstellen(s, x.stueck, { ort: moebel, lage: ziel }) : null;
      },
      ende: (el: HTMLElement | null) => {
        const z = zielVon(el);
        ziehen = null;
        ziel = null;
        if (z === 'lager') {
          if (x.ort) insLager(x);
        } else if (z) void stelle(z);
      },
    };
  }

  function vonSelbst(): void {
    if (spiel.tue(raeumePokalschrankAutomatisch)) {
      rueckfrage = false;
      gewaehlt = null;
    }
  }

  /** Lage eines Stücks im Raster als CSS-Gitterbereich. */
  const bereich = (x: AusstellstueckInfo): string =>
    (x.ort?.ort === moebel ? `${x.ort.lage.zeile + 1} / ${x.ort.lage.spalte + 1} / span ${x.groesse.hoehe} / span ${x.groesse.breite}` : 'auto');
</script>

<Fenster titel={TITEL[moebel]} untertitel={raster.mass.spalten + ' × ' + raster.mass.zeilen} breite="breit" onschliessen={schliessen}>
  <div class="einraeumen-spalten" data-einraeumen={moebel}>
    <section class="einraeumen-moebel" aria-label={TITEL[moebel]}>
      <h3>{TITEL[moebel]}<Info von={moebel} /></h3>
      <div
        class="einraeumen-raster"
        class:einraeumen-waehlt={auswahl !== null}
        data-raster={moebel}
        role="group"
        aria-label="{TITEL[moebel]}: Plätze"
        style:grid-template-columns="repeat({raster.mass.spalten}, {zelle.b}px)"
        style:grid-template-rows={zeilen}
        bind:this={rasterEl}
      >
        {#each zellen as l (`${l.spalte},${l.zeile}`)}
          {@const geht = moeglich(l)}
          <button
            type="button"
            class="einraeumen-feld"
            class:einraeumen-moeglich={geht}
            class:einraeumen-vorschau={inVorschau(l)}
            style:grid-area="{l.zeile + 1} / {l.spalte + 1}"
            data-platz="{l.spalte},{l.zeile}"
            data-ablage="feld"
            data-moeglich={geht ? '' : undefined}
            tabindex={auswahl && fokus && gleicheLage(fokus, l) ? 0 : -1}
            aria-label="{lageName(moebel, l)}{geht ? ': hier aufstellen' : ''}"
            onclick={() => feldKlick(l)}
            onkeydown={(e) => feldTaste(e, l)}
            onfocus={() => (ziel = l)}
            onpointerenter={() => (ziel = l)}
            onpointerleave={() => (ziel = ziehen ? ziel : null)}
          ></button>
        {/each}
        {#each raster.stuecke as x (x.schluessel)}
          <button
            type="button"
            class="einraeumen-stueck"
            class:einraeumen-gewaehlt={x.schluessel === gewaehlt}
            style:grid-area={bereich(x)}
            use:ziehbar={ziehOptionen(x)}
            data-stueck={x.schluessel}
            data-ort="raster"
            data-lage={x.ort?.ort === moebel ? `${x.ort.lage.spalte},${x.ort.lage.zeile}` : undefined}
            data-gewaehlt={x.schluessel === gewaehlt ? '' : undefined}
            aria-pressed={x.schluessel === gewaehlt}
            title={stueckText(x)}
            onclick={() => waehle(x.schluessel === gewaehlt ? null : x)}
            onkeydown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                void waehle(x.schluessel === gewaehlt ? null : x, true);
              }
            }}
          >
            <StueckBild stueck={x} massstab={MASSSTAB[moebel]} />
            <span class="unsichtbar">{stueckText(x)}</span>
          </button>
        {/each}
      </div>
      <p class="klein einraeumen-zustand" aria-live="polite" data-zustand>{zustand}</p>
      {#if moebel === 'pokalschrank' && zimmer.pokalschrank.automatisch}
        <p class="klein leise">Von selbst eingeräumt.</p>
      {/if}
    </section>

    <section
      class="einraeumen-lager"
      aria-label="Truhe"
      data-lager
      data-ablage="lager"
    >
      <h3>In der Truhe</h3>
      {#if lager.length === 0}
        <p class="klein leise">Nichts mehr in der Truhe.</p>
      {:else}
        <ul class="liste-schlicht einraeumen-liste">
          {#each lager as x (x.schluessel)}
            <li>
              <button
                type="button"
                class="einraeumen-eintrag"
                class:einraeumen-gewaehlt={x.schluessel === gewaehlt}
                use:ziehbar={ziehOptionen(x)}
                data-stueck={x.schluessel}
                data-ort="lager"
                data-gewaehlt={x.schluessel === gewaehlt ? '' : undefined}
                aria-pressed={x.schluessel === gewaehlt}
                onclick={() => waehle(x.schluessel === gewaehlt ? null : x)}
                onkeydown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    void waehle(x.schluessel === gewaehlt ? null : x, true);
                  }
                }}
              >
                <StueckBild stueck={x} massstab={LEISTE_MASSSTAB * 0.6} />
                <span class="einraeumen-name">{stueckText(x)}{#if x.nurOben}<span class="klein leise">{" · groß"}</span>{/if}</span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      {#if auswahl?.ort}
        <div class="reihe">
          <Aktionsknopf art="leise" grund={pruefeInsLager(s, auswahl.stueck)} onclick={() => insLager(auswahl)}>Ins Lager</Aktionsknopf>
        </div>
      {/if}
    </section>
  </div>
  {#if ziehen}
    <div class="einraeumen-ziehbild" data-ziehbild style:left="{ziehen.x}px" style:top="{ziehen.y}px" aria-hidden="true">
      <StueckBild stueck={ziehen.stueck} massstab={MASSSTAB[moebel]} />
    </div>
  {/if}
  {#snippet fuss()}
    {#if moebel === 'pokalschrank'}
      {#if rueckfrage}
        <span class="klein" data-rueckfrage>Deine Anordnung geht verloren.</span>
        <button class="knopf moos" type="button" onclick={vonSelbst}>Von selbst einräumen</button>
        <button class="knopf leise" type="button" onclick={() => (rueckfrage = false)}>Abbrechen</button>
      {:else}
        <button class="knopf leise" type="button" disabled={zimmer.pokalschrank.automatisch} onclick={() => (rueckfrage = true)} data-von-selbst>Von selbst einräumen</button>
      {/if}
    {/if}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'truhe' })}>Truhe</button>
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Fertig</button>
  {/snippet}
</Fenster>

<style>
  .einraeumen-spalten {
    display: grid;
    grid-template-columns: auto minmax(13rem, 1fr);
    gap: var(--a5);
    align-items: start;
  }
  .einraeumen-moebel h3,
  .einraeumen-lager h3 {
    margin: 0 0 var(--a2);
  }
  .einraeumen-raster {
    display: grid;
    position: relative;
    padding: 6px;
    border: 3px solid var(--holz-tief);
    border-radius: var(--rund);
    box-shadow: inset 0 0 0 2px var(--holz);
  }
  .einraeumen-raster[data-raster="pokalschrank"] {
    background: linear-gradient(var(--holz-tief), var(--holz));
  }
  .einraeumen-raster[data-raster="vitrine"] {
    background: var(--vitrine-samt);
  }
  /* Fachböden im Pokalschrank */
  .einraeumen-raster[data-raster="pokalschrank"] .einraeumen-feld {
    border-bottom: 5px solid var(--fachboden);
  }
  .einraeumen-feld {
    z-index: 1;
    margin: 0;
    padding: 0;
    border: 1px dashed var(--feld-linie);
    background: transparent;
    cursor: var(--zeiger-benutzen);
  }
  .einraeumen-stueck,
  .einraeumen-eintrag {
    touch-action: none;
  }
  .einraeumen-ziehbild {
    position: fixed;
    z-index: 50;
    transform: translate(-50%, -85%);
    pointer-events: none;
    opacity: 0.85;
    filter: drop-shadow(0 6px 6px rgb(0 0 0 / 0.35));
  }
  .einraeumen-stueck {
    z-index: 2;
    display: grid;
    place-items: end center;
    margin: 0;
    padding: 2px;
    border: 2px solid transparent;
    border-radius: var(--rund-klein);
    background: transparent;
    cursor: var(--zeiger-benutzen);
  }
  .einraeumen-stueck:hover,
  .einraeumen-eintrag:hover {
    background: var(--wasch);
  }
  /* Mit gewähltem Stück liegen die Felder oben: ein Klick stellt auf oder wählt das Stück darunter */
  .einraeumen-waehlt .einraeumen-feld {
    z-index: 3;
  }
  .einraeumen-waehlt .einraeumen-feld.einraeumen-moeglich {
    background: var(--platz-moeglich);
    border: 2px solid var(--platz-moeglich-rand);
  }
  .einraeumen-feld.einraeumen-vorschau {
    background: var(--platz-vorschau);
  }
  .einraeumen-feld:focus-visible {
    outline: none;
    box-shadow: var(--fokus-ring);
    z-index: 4;
  }
  .einraeumen-gewaehlt {
    border-color: var(--gold) !important;
    background: var(--platz-moeglich);
  }
  .einraeumen-zustand {
    margin: var(--a2) 0 0;
    max-width: 26rem;
  }
  .einraeumen-liste {
    display: grid;
    gap: var(--a1);
  }
  .einraeumen-eintrag {
    display: flex;
    align-items: center;
    gap: var(--a2);
    width: 100%;
    padding: 0.2rem 0.4rem;
    border: var(--rand);
    border-radius: var(--rund-klein);
    background: var(--papier-hell);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: var(--zeiger-benutzen);
  }
  .einraeumen-name {
    line-height: 1.15;
  }
</style>
