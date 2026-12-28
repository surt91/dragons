<!--
  Info-Zeichen mit Erklärzettel (ADR 0016, design/oberflaeche/texte-und-hilfen.md): ein kleines „i“ im Kreis direkt
  hinter dem Begriff, den es erklärt. Klick, Tippen oder Eingabetaste öffnen den Zettel; Zeigen mit der Maus öffnet ihn
  nach kurzer Verzögerung. Escape, Zurück im Browser oder ein Klick daneben schließt ihn. Es ist immer nur ein Zettel offen
  (`erklaerung.svelte.ts`). Der Text kommt aus dem Katalog (`katalog.ts`) – nie aus dem Fenster selbst.

  Der Zettel steht unter (oder, wenn dort kein Platz ist, über) der Zeile mit dem Begriff, damit er ihn nicht verdeckt,
  und bleibt innerhalb der Bühne. Er liegt im DOM direkt hinter dem Zeichen: Tab erreicht so den Verweis ins Handbuch,
  und ein Bildschirmleser liest ihn als Statusmeldung vor.

  Nicht in Knöpfe, Links oder Beschriftungen von Eingabefeldern setzen (verschachtelte Bedienelemente).

  Statt eines Katalogschlüssels nimmt das Zeichen auch eine Erklärung, die der Katalog aus Kerndaten zusammensetzt
  (`erklaerung`, etwa je Gen in der Gründerwerkstatt): Titel, Zeilen und ein Eintrag für den Verweis ins Handbuch.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import { type Erklaerung, type InfoSchluessel, KATALOG } from '../katalog.ts';
  import { erklaerung } from '../erklaerung.svelte.ts';
  import { oberflaeche } from '../oberflaeche.svelte.ts';
  import { kapKlasse } from './kapitaelchen.ts';

  type Props =
    /** Schlüssel des Katalogeintrags. */
    | { von: InfoSchluessel; erklaerung?: never }
    /** Aus Kerndaten zusammengesetzte Erklärung (`katalog.ts`). */
    | { von?: never; erklaerung: Erklaerung };

  let props: Props = $props();
  const kennung = erklaerung.neueKennung();
  /** Was der Zettel zeigt; `handbuch` ist der Eintrag, zu dem „Im Handbuch“ führt (`null`: kein Verweis). */
  const inhalt = $derived.by((): { titel: string; zeilen: readonly string[]; handbuch: InfoSchluessel | null; haken: string } => {
    if (props.erklaerung) return props.erklaerung;
    const e = KATALOG[props.von];
    return { titel: e.titel, zeilen: [e.text], handbuch: 'siehe' in e && (e.siehe?.length ?? 0) > 0 ? props.von : null, haken: props.von };
  });
  const offen = $derived(erklaerung.offen === kennung);

  let huelle = $state<HTMLElement | null>(null);
  let knopf = $state<HTMLButtonElement | null>(null);
  let zettel = $state<HTMLElement | null>(null);
  let lage = $state<{ links: number; oben: number; ueber: boolean; pfeil: number } | null>(null);
  let zeigen: ReturnType<typeof setTimeout> | undefined;
  let gehen: ReturnType<typeof setTimeout> | undefined;

  /** Verzögerung beim Zeigen mit der Maus und Nachlauf beim Verlassen (ms). */
  const ZEIGEN_MS = 450;
  const GEHEN_MS = 250;
  const RAND = 8;
  const ABSTAND = 6;

  function stoppeUhren(): void {
    clearTimeout(zeigen);
    clearTimeout(gehen);
  }

  function schliessen(fokusZurueck = false): void {
    stoppeUhren();
    erklaerung.schliesse(kennung);
    if (fokusZurueck) knopf?.focus({ preventScroll: true });
  }

  function klick(): void {
    stoppeUhren();
    // vom Zeigen geöffnet: der Klick hält den Zettel fest; sonst schaltet er um
    if (offen && !erklaerung.perZeigen) schliessen();
    else erklaerung.oeffne(kennung, false);
  }

  function hinein(ev: PointerEvent): void {
    if (ev.pointerType !== 'mouse') return;
    clearTimeout(gehen);
    if (!offen) zeigen = setTimeout(() => erklaerung.oeffne(kennung, true), ZEIGEN_MS);
  }

  function hinaus(ev: PointerEvent): void {
    if (ev.pointerType !== 'mouse') return;
    clearTimeout(zeigen);
    if (offen && erklaerung.perZeigen) gehen = setTimeout(() => schliessen(), GEHEN_MS);
  }

  function fokusWeg(ev: FocusEvent): void {
    const neu = ev.relatedTarget as Node | null;
    if (offen && neu && !huelle?.contains(neu)) schliessen();
  }

  /** Lage des Zettels: unter der Zeile des Zeichens, sonst darüber; waagrecht innerhalb der Bühne. */
  function lageBerechnen(): typeof lage {
    if (!knopf || !zettel) return null;
    const k = knopf.getBoundingClientRect();
    const grenze = (knopf.closest('.buehnenflaeche') ?? document.documentElement).getBoundingClientRect();
    const z = zettel.getBoundingClientRect();
    const unten = k.bottom + ABSTAND;
    const ueber = unten + z.height > grenze.bottom - RAND && k.top - ABSTAND - z.height >= grenze.top + RAND;
    const oben = ueber ? k.top - ABSTAND - z.height : Math.min(unten, grenze.bottom - RAND - z.height);
    const links = Math.max(grenze.left + RAND, Math.min(k.left - 14, grenze.right - RAND - z.width));
    const pfeil = Math.max(10, Math.min(z.width - 18, k.left + k.width / 2 - links - 7));
    lage = { links, oben, ueber, pfeil };
    return lage;
  }

  async function platzieren(): Promise<void> {
    lage = null;
    await tick();
    const soll = lageBerechnen();
    await tick();
    // Ein verschobener Bezugsrahmen (transformierter Vorfahr) verschiebt `position: fixed` – hier ausgleichen.
    if (zettel && soll) {
      const ist = zettel.getBoundingClientRect();
      const dx = soll.links - ist.left;
      const dy = soll.oben - ist.top;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) lage = { ...soll, links: soll.links + dx, oben: soll.oben + dy };
    }
  }

  $effect(() => {
    if (!offen) {
      lage = null;
      return;
    }
    void platzieren();
    const taste = (ev: KeyboardEvent): void => {
      if (ev.key !== 'Escape') return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      schliessen(huelle?.contains(document.activeElement) ?? false);
    };
    const daneben = (ev: PointerEvent): void => {
      if (!huelle?.contains(ev.target as Node)) schliessen();
    };
    const verschoben = (ev: Event): void => {
      if (!zettel?.contains(ev.target as Node)) schliessen();
    };
    const groesse = (): void => void lageBerechnen();
    window.addEventListener('keydown', taste, true);
    window.addEventListener('pointerdown', daneben, true);
    window.addEventListener('scroll', verschoben, true);
    window.addEventListener('resize', groesse);
    const abmelden = oberflaeche.meldeEbene(() => schliessen());
    return () => {
      abmelden();
      window.removeEventListener('keydown', taste, true);
      window.removeEventListener('pointerdown', daneben, true);
      window.removeEventListener('scroll', verschoben, true);
      window.removeEventListener('resize', groesse);
    };
  });

  $effect(() => () => {
    stoppeUhren();
    erklaerung.schliesse(kennung);
  });

  function zumHandbuch(): void {
    if (!inhalt.handbuch) return;
    schliessen();
    oberflaeche.oeffne({ art: 'handbuch', eintrag: inhalt.handbuch });
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions (Zeigen mit der Maus; bedient wird über den Knopf) -->
<span class="info" bind:this={huelle} onpointerenter={hinein} onpointerleave={hinaus} onfocusout={fokusWeg}>
  <button
    bind:this={knopf}
    type="button"
    class="info-zeichen tippflaeche"
    aria-label="Erklärung: {inhalt.titel}"
    aria-expanded={offen}
    aria-controls={offen ? `${kennung}-zettel` : undefined}
    data-info={inhalt.haken}
    onclick={klick}
  ><span aria-hidden="true">i</span></button>
  <span class="ansage" role="status">
    {#if offen}
      <span
        bind:this={zettel}
        id="{kennung}-zettel"
        class="erklaerzettel"
        data-erklaerzettel
        class:ueber={lage?.ueber}
        style:left="{lage?.links ?? 0}px"
        style:top="{lage?.oben ?? 0}px"
        style:visibility={lage ? 'visible' : 'hidden'}
        style:--pfeil="{lage?.pfeil ?? 16}px"
      >
        <strong class="titel {kapKlasse(inhalt.titel)}">{inhalt.titel}</strong>
        {#each inhalt.zeilen as zeile, i (i)}<span class="text">{zeile}</span>{/each}
        {#if inhalt.handbuch}<button type="button" class="mehr tippzeile" data-zum-handbuch onclick={zumHandbuch}>Im Handbuch</button>{/if}
      </span>
    {/if}
  </span>
</span>

<style>
  .info {
    display: inline-block;
    position: relative;
    vertical-align: baseline;
    margin-left: 0.25em;
    line-height: 1;
    /* Überschriften und Leisten: nicht vererben */
    font-variant: normal;
    letter-spacing: normal;
    text-transform: none;
    text-shadow: none;
  }
  /* Info-Zeichen: kursives „i“, mit roter Tinte eingekreist */
  .info-zeichen {
    --info-farbe: var(--rote-tinte);
    display: inline-grid;
    place-items: center;
    width: 1.05em;
    height: 1.05em;
    min-width: 16px;
    min-height: 16px;
    padding: 0;
    border: 1.5px solid var(--info-farbe);
    border-radius: 50%;
    background: rgb(255 250 238 / 0.6);
    color: var(--info-farbe);
    font: italic 700 0.78em/1 Georgia, 'DejaVu Serif', serif;
    vertical-align: 0.05em;
    cursor: var(--zeiger-benutzen);
    transition: background-color 0.15s, color 0.15s;
  }
  .info-zeichen span {
    transform: translateY(0.02em);
  }
  .info-zeichen:hover,
  .info-zeichen[aria-expanded='true'] {
    background: var(--info-farbe);
    color: var(--hell);
  }
  .info-zeichen:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }

  /* Erklärzettel: ein Stück Löschpapier mit Tintenklecks, rote Kapitälchen als Titel */
  .erklaerzettel {
    position: fixed;
    z-index: 60;
    display: grid;
    gap: 0.25rem;
    width: max-content;
    max-width: min(22rem, calc(100vw - 16px));
    padding: 0.6rem 0.9rem 0.6rem;
    border-radius: 0;
    background:
      radial-gradient(ellipse 13px 9px at 93% 14%, rgb(40 50 90 / 0.24), transparent 70%),
      radial-gradient(ellipse 60% 50% at 20% 20%, rgb(255 255 255 / 0.25), transparent 70%),
      #f2d9cc;
    box-shadow: 0 1px 1px rgb(40 25 10 / 0.5), 0 6px 12px rgb(40 25 10 / 0.35);
    color: var(--tinte);
    font: normal 500 clamp(0.95rem, 0.68rem + 0.36vw, 1.08rem) / 1.38 var(--schrift-text);
    font-variant: normal;
    letter-spacing: normal;
    text-align: left;
    text-transform: none;
    text-shadow: none;
    white-space: normal;
    cursor: var(--zeiger-pfeil);
  }
  /* kleine Spitze zum Zeichen */
  .erklaerzettel::before {
    content: '';
    position: absolute;
    left: var(--pfeil);
    top: -6px;
    width: 12px;
    height: 12px;
    background: #f2d9cc;
    box-shadow: -1px -1px 1px rgb(40 25 10 / 0.25);
    transform: rotate(45deg);
  }
  .erklaerzettel.ueber::before {
    top: auto;
    bottom: -6px;
    box-shadow: 1px 1px 1px rgb(40 25 10 / 0.25);
  }
  .titel {
    font: 400 1.12em/1.2 var(--schrift-titel);
    color: var(--rote-tinte);
  }
  .titel.kap {
    font-family: var(--schrift-kap);
  }
  .text {
    display: block;
  }
  .mehr {
    justify-self: start;
    padding: 0;
    border: 0;
    background: none;
    font: italic 600 0.95em var(--schrift-text);
    color: var(--rote-tinte);
    text-decoration: underline;
    text-underline-offset: 0.15em;
    cursor: var(--zeiger-benutzen);
  }
  .mehr:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }
</style>
