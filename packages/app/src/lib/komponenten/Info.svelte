<!--
  Info-Zeichen mit Erklärzettel (ADR 0016, design/oberflaeche/texte-und-hilfen.md): ein kleines „i“ im Kreis direkt
  hinter dem Begriff, den es erklärt. Klick, Tippen oder Eingabetaste öffnen den Zettel; Zeigen mit der Maus öffnet ihn
  nach kurzer Verzögerung. Escape oder ein Klick daneben schließt ihn. Es ist immer nur ein Zettel offen
  (`erklaerung.svelte.ts`). Der Text kommt aus dem Katalog (`katalog.ts`) – nie aus dem Fenster selbst.

  Der Zettel steht unter (oder, wenn dort kein Platz ist, über) der Zeile mit dem Begriff, damit er ihn nicht verdeckt,
  und bleibt innerhalb der Bühne. Er liegt im DOM direkt hinter dem Zeichen: Tab erreicht so den Verweis ins Handbuch,
  und ein Bildschirmleser liest ihn als Statusmeldung vor.

  Nicht in Knöpfe, Links oder Beschriftungen von Eingabefeldern setzen (verschachtelte Bedienelemente).
-->
<script lang="ts">
  import { tick } from 'svelte';
  import { type InfoSchluessel, KATALOG } from '../katalog.ts';
  import { erklaerung } from '../erklaerung.svelte.ts';
  import { oberflaeche } from '../oberflaeche.svelte.ts';

  interface Props {
    /** Schlüssel des Katalogeintrags. */
    von: InfoSchluessel;
  }

  let { von }: Props = $props();
  const kennung = erklaerung.neueKennung();
  const e = $derived(KATALOG[von]);
  const offen = $derived(erklaerung.offen === kennung);
  const mitHandbuch = $derived('siehe' in e && (e.siehe?.length ?? 0) > 0);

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
    return () => {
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
    schliessen();
    oberflaeche.oeffne({ art: 'handbuch', eintrag: von });
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions (Zeigen mit der Maus; bedient wird über den Knopf) -->
<span class="info" bind:this={huelle} onpointerenter={hinein} onpointerleave={hinaus} onfocusout={fokusWeg}>
  <button
    bind:this={knopf}
    type="button"
    class="info-zeichen"
    aria-label="Erklärung: {e.titel}"
    aria-expanded={offen}
    aria-controls={offen ? `${kennung}-zettel` : undefined}
    data-info={von}
    onclick={klick}
  ><span aria-hidden="true">i</span></button>
  <span class="ansage" role="status">
    {#if offen}
      <span
        bind:this={zettel}
        id="{kennung}-zettel"
        class="erklaerzettel"
        class:ueber={lage?.ueber}
        style:left="{lage?.links ?? 0}px"
        style:top="{lage?.oben ?? 0}px"
        style:visibility={lage ? 'visible' : 'hidden'}
        style:--pfeil="{lage?.pfeil ?? 16}px"
      >
        <strong class="titel">{e.titel}</strong>
        <span class="text">{e.text}</span>
        {#if mitHandbuch}<button type="button" class="mehr" onclick={zumHandbuch}>Im Handbuch</button>{/if}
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
  .info-zeichen {
    --info-farbe: var(--gold-tief);
    display: inline-grid;
    place-items: center;
    width: 1.05em;
    height: 1.05em;
    min-width: 16px;
    min-height: 16px;
    padding: 0;
    border: 1.5px solid var(--info-farbe);
    border-radius: 50%;
    background: rgb(255 250 238 / 0.7);
    color: var(--info-farbe);
    font: italic 700 0.78em/1 var(--schrift-titel);
    vertical-align: 0.05em;
    cursor: help;
    transition: background-color 0.15s, color 0.15s;
  }
  .info-zeichen span {
    transform: translateY(0.02em);
  }
  /* auf Holz (Fensterkopf, Leiste) hell */
  :global(.fenster-kopf) .info-zeichen,
  :global(.leiste) .info-zeichen {
    --info-farbe: var(--gold-glanz);
    background: rgb(0 0 0 / 0.15);
  }
  .info-zeichen:hover,
  .info-zeichen[aria-expanded='true'] {
    background: var(--info-farbe);
    color: var(--papier-hell);
  }
  :global(.fenster-kopf) .info-zeichen:hover,
  :global(.fenster-kopf) .info-zeichen[aria-expanded='true'] {
    color: #2a1604;
  }
  .info-zeichen:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }

  .erklaerzettel {
    position: fixed;
    z-index: 60;
    display: grid;
    gap: 0.3rem;
    width: max-content;
    max-width: min(22rem, calc(100vw - 16px));
    padding: 0.55rem 0.8rem 0.65rem;
    border-radius: 4px;
    background: var(--pergamenttextur) center / cover no-repeat, #f6ecd2;
    box-shadow: 0 0 0 1px #2a1604, 0 0 0 3px #6b4a2b, 0 0 0 4px var(--gold-hell), 0 8px 22px rgb(0 0 0 / 0.45);
    color: var(--tinte);
    font: normal 400 clamp(0.88rem, 0.62rem + 0.36vw, 1.02rem) / 1.4 var(--schrift-text);
    font-variant: normal;
    letter-spacing: normal;
    text-align: left;
    text-transform: none;
    text-shadow: none;
    white-space: normal;
    cursor: auto;
  }
  /* kleiner Zeiger zum Zeichen */
  .erklaerzettel::before {
    content: '';
    position: absolute;
    left: var(--pfeil);
    top: -7px;
    width: 12px;
    height: 12px;
    background: #f6ecd2;
    border-left: 2px solid #6b4a2b;
    border-top: 2px solid #6b4a2b;
    transform: rotate(45deg);
  }
  .erklaerzettel.ueber::before {
    top: auto;
    bottom: -7px;
    transform: rotate(225deg);
  }
  .titel {
    font: 700 1.02em/1.2 var(--schrift-titel);
    font-variant: small-caps;
    letter-spacing: 0.03em;
    color: var(--glut-tief);
  }
  .text {
    display: block;
  }
  .mehr {
    justify-self: start;
    padding: 0;
    border: 0;
    background: none;
    font: 600 0.9em var(--schrift-text);
    color: var(--glut-tief);
    text-decoration: underline;
    text-underline-offset: 0.15em;
    cursor: var(--zeiger-benutzen);
  }
  .mehr:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }
</style>
