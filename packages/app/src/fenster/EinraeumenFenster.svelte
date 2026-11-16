<!--
  Einräumen (Trophäenzimmer, ADR 0023): Pokalschrank bzw. Vitrine als Raster, daneben, was davon in der Truhe liegt.
  Ein Stück wählen (Klick, Eingabetaste oder Ziehen), dann einen Platz: Die möglichen Lagen sagt der Kern
  (`moeglicheLagen`), sie sind hervorgehoben; ein gesperrter Platz nennt den Grund des Kerns (`pruefeAufstellen`).
  Wege:
  - Maus: Stück ziehen und auf einem Platz ablegen; auf die Truhe gezogen kommt es ins Lager.
  - Berührung und Maus: Stück antippen, dann einen Platz antippen.
  - Tastatur: Stück mit Tab erreichen und mit Eingabe oder Leertaste wählen; der Fokus springt auf den ersten möglichen
    Platz, Pfeiltasten wechseln zwischen den möglichen Plätzen, Eingabe stellt auf, Escape hebt die Wahl auf.
  Haken: `data-einraeumen` (Möbel), `data-raster`, `data-platz="spalte,zeile"` mit `data-moeglich`, `data-stueck`
  (Schlüssel) mit `data-ort` (`raster` oder `lager`) und `data-lage`, `data-gewaehlt`, `data-lager`, `data-von-selbst`.
-->
<script lang="ts">
  import {
    AUSSTELLORT, type AusstellstueckInfo, type Rasterlage, ausstellbareStuecke, legeInsLager, moeglicheLagen, pruefeAufstellen, pruefeInsLager,
    raeumePokalschrankAutomatisch, stelleAuf, trophaeenzimmer,
  } from '@drachen/kern';
  import { tick } from 'svelte';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import StueckBild from '../lib/komponenten/StueckBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { type Raster, bedeckteFelder, gleicheLage, lageName, naechsteLage, pfeilRichtung } from '../lib/trophaeenzimmer.ts';
  import { stueckText } from '../raeume/trophaeen.ts';

  interface Props {
    moebel: Raster;
    /** Schon gewähltes Stück (`stueckSchluessel`), etwa nach einem Klick im Raum. */
    stueck?: string;
    schliessen: () => void;
  }

  let { moebel, stueck, schliessen }: Props = $props();

  /** Zellgröße im Fenster (CSS-Pixel): Pokalschrank hohe Fächer, Vitrine quadratische Felder. */
  const ZELLE = { pokalschrank: { b: 66, h: 96 }, vitrine: { b: 54, h: 54 } } as const satisfies Record<Raster, { b: number; h: number }>;
  const TITEL = { pokalschrank: 'Pokalschrank', vitrine: 'Vitrine' } as const satisfies Record<Raster, string>;

  const s = $derived(spiel.stand);
  const zimmer = $derived(trophaeenzimmer(s));
  const raster = $derived(zimmer[moebel]);
  const zelle = $derived(ZELLE[moebel]);
  /** Was in der Truhe liegt und in dieses Möbel gehört (was wohin darf, steht im Kern: `AUSSTELLORT`). */
  const lager = $derived(zimmer.truhe.filter((x) => AUSSTELLORT[moebel].nimmt[x.art]));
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

  // Ziehen und Ablegen (Maus)
  function ziehStart(e: DragEvent, x: AusstellstueckInfo): void {
    gewaehlt = x.schluessel;
    grund = null;
    e.dataTransfer?.setData('text/plain', x.schluessel);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  }
  function ueberFeld(e: DragEvent, l: Rasterlage): void {
    ziel = l;
    if (moeglich(l)) {
      e.preventDefault();
      grund = null;
    } else if (auswahl) grund = pruefeAufstellen(s, auswahl.stueck, { ort: moebel, lage: l });
  }
  function ablegen(e: DragEvent, l: Rasterlage): void {
    e.preventDefault();
    void stelle(l);
  }
  function ueberLager(e: DragEvent): void {
    if (auswahl?.ort) e.preventDefault();
  }
  function insLagerAbgelegt(e: DragEvent): void {
    e.preventDefault();
    if (auswahl?.ort) insLager(auswahl);
  }
  const ziehEnde = (): void => {
    ziel = null;
  };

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
        style:grid-template-rows="repeat({raster.mass.zeilen}, {zelle.h}px)"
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
            data-moeglich={geht ? '' : undefined}
            tabindex={auswahl && fokus && gleicheLage(fokus, l) ? 0 : -1}
            aria-label="{lageName(moebel, l)}{geht ? ': hier aufstellen' : ''}"
            onclick={() => feldKlick(l)}
            onkeydown={(e) => feldTaste(e, l)}
            onfocus={() => (ziel = l)}
            onpointerenter={() => (ziel = l)}
            onpointerleave={() => (ziel = null)}
            ondragover={(e) => ueberFeld(e, l)}
            ondrop={(e) => ablegen(e, l)}
          ></button>
        {/each}
        {#each raster.stuecke as x (x.schluessel)}
          <button
            type="button"
            class="einraeumen-stueck"
            class:einraeumen-gewaehlt={x.schluessel === gewaehlt}
            style:grid-area={bereich(x)}
            draggable="true"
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
            ondragstart={(e) => ziehStart(e, x)}
            ondragend={ziehEnde}
          >
            <StueckBild stueck={x} breite={x.groesse.breite * zelle.b - 8} hoehe={x.groesse.hoehe * zelle.h - 8} />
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
      ondragover={ueberLager}
      ondrop={insLagerAbgelegt}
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
                draggable="true"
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
                ondragstart={(e) => ziehStart(e, x)}
                ondragend={ziehEnde}
              >
                <StueckBild stueck={x} breite={40} hoehe={52} />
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
  {#snippet fuss()}
    {#if moebel === 'pokalschrank'}
      {#if rueckfrage}
        <span class="klein" data-rueckfrage>Deine Anordnung geht verloren.</span>
        <button class="knopf" type="button" onclick={vonSelbst}>Von selbst einräumen</button>
        <button class="knopf leise" type="button" onclick={() => (rueckfrage = false)}>Abbrechen</button>
      {:else}
        <button class="knopf leise" type="button" disabled={zimmer.pokalschrank.automatisch} onclick={() => (rueckfrage = true)} data-von-selbst>Von selbst einräumen</button>
      {/if}
    {/if}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'truhe' })}>Truhe</button>
    <button class="knopf" type="button" onclick={schliessen}>Fertig</button>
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
