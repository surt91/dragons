<!--
  Wahl des Wappens auf der Gründungsurkunde (ADR 0031, Nachtrag 2026-11-17): drei Reiter (Feld, Figur, Symbol) über
  einem Raster – Farben in zwei Zeilen, Figuren in drei. Bedienung mit Maus, Berührung und Tastatur: Tab springt in
  das Raster zum gewählten Feld, die Pfeiltasten wählen im Raster (wie Optionsfelder), Pos1/Ende springen an den Rand.
  Das gewählte Feld trägt einen dicken Rahmen und ein Häkchen. Heben sich Figur und Feld zu wenig ab, sagt eine Zeile,
  dass die Figur einen Rand bekommt (`figurRand`). Haken: `data-wappen-teil`, `data-wappen-raster`, `data-wappen-wahl`,
  `data-wappen-hinweis`.
-->
<script lang="ts">
  import { WAPPEN_FARBEN, WAPPEN_SYMBOLE, type Wappen, type WappenFarbe, type WappenSymbol } from '@drachen/kern';
  import Info from '../lib/komponenten/Info.svelte';
  import WappenBild from '../lib/komponenten/WappenBild.svelte';
  import { FARBEN_DER_WAHL, FARBEN_SPALTEN, SYMBOLE_DER_WAHL, SYMBOLE_SPALTEN, figurRand, wappenFarbe } from '../lib/wappen.ts';

  let { wappen = $bindable() }: { wappen: Wappen } = $props();

  type Teil = 'feld' | 'figur' | 'symbol';
  const TEILE = ['feld', 'figur', 'symbol'] as const satisfies readonly Teil[];
  const TEIL_NAME = { feld: 'Feld', figur: 'Figur', symbol: 'Symbol' } as const satisfies Record<Teil, string>;
  const RASTER_NAME = { feld: 'Farbe des Felds', figur: 'Farbe der Figur', symbol: 'Symbol' } as const satisfies Record<Teil, string>;
  let teil = $state<Teil>('feld');
  const uid = $props.id();

  /** Name der Wahl eines Teils (steht im Reiter). */
  function gewaehltName(t: Teil): string {
    switch (t) {
      case 'feld': return WAPPEN_FARBEN[wappen.feld];
      case 'figur': return WAPPEN_FARBEN[wappen.figur];
      case 'symbol': return WAPPEN_SYMBOLE[wappen.symbol];
      default: return t satisfies never;
    }
  }

  /** Ein Feld des Rasters: Kennung, Name, wie es aussieht (Farbfeld oder Wappen mit der Figur) und was es wählt. */
  interface Eintrag {
    readonly kennung: WappenFarbe | WappenSymbol;
    readonly name: string;
    readonly ansicht: { readonly farbe: string } | { readonly wappen: Wappen };
    readonly wappen: Wappen;
  }

  const farbe = (f: WappenFarbe, w: Wappen): Eintrag => ({ kennung: f, name: WAPPEN_FARBEN[f], ansicht: { farbe: wappenFarbe(f) }, wappen: w });

  /** Einträge des Rasters eines Teils und seine Spaltenzahl. */
  function raster(t: Teil, w: Wappen): { eintraege: readonly Eintrag[]; spalten: number; gewaehlt: string } {
    switch (t) {
      case 'feld': return { eintraege: FARBEN_DER_WAHL.map((f) => farbe(f, { ...w, feld: f })), spalten: FARBEN_SPALTEN, gewaehlt: w.feld };
      case 'figur': return { eintraege: FARBEN_DER_WAHL.map((f) => farbe(f, { ...w, figur: f })), spalten: FARBEN_SPALTEN, gewaehlt: w.figur };
      case 'symbol': return {
        eintraege: SYMBOLE_DER_WAHL.map((s) => ({ kennung: s, name: WAPPEN_SYMBOLE[s], ansicht: { wappen: { ...w, symbol: s } }, wappen: { ...w, symbol: s } })),
        spalten: SYMBOLE_SPALTEN, gewaehlt: w.symbol,
      };
      default: return t satisfies never;
    }
  }
  const r = $derived(raster(teil, wappen));

  let rasterEl = $state<HTMLElement>();

  /** Pfeile im Raster: links/rechts eins, hoch/runter eine Zeile, Pos1/Ende an den Rand; die Wahl folgt dem Fokus. */
  function rasterTaste(e: KeyboardEvent): void {
    const i = r.eintraege.findIndex((x) => x.kennung === r.gewaehlt);
    const n = r.eintraege.length;
    const ziel = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - r.spalten, ArrowDown: i + r.spalten, Home: 0, End: n - 1 }[e.key];
    if (ziel === undefined) return;
    e.preventDefault();
    if (ziel < 0 || ziel >= n) return;
    wappen = r.eintraege[ziel]!.wappen;
    rasterEl?.querySelectorAll<HTMLElement>('[role="radio"]')[ziel]?.focus();
  }

  /** Pfeile auf den Reitern wechseln den Reiter. */
  function reiterTaste(e: KeyboardEvent): void {
    const schritt = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (schritt === undefined) return;
    e.preventDefault();
    teil = TEILE[(TEILE.indexOf(teil) + schritt + TEILE.length) % TEILE.length]!;
    (e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>(`[data-wappen-teil="${teil}"]`)?.focus();
  }

  const rand = $derived(figurRand(wappen));
</script>

<div class="wappenwahl">
  <div class="wappenwahl-reiter" role="tablist" aria-label="Teil des Wappens">
    {#each TEILE as t (t)}
      <button type="button" role="tab" id="{uid}-{t}" aria-selected={teil === t} aria-controls="{uid}-raster" tabindex={teil === t ? 0 : -1}
        onclick={() => (teil = t)} onkeydown={reiterTaste} data-wappen-teil={t}>
        <span class="klein">{TEIL_NAME[t]}</span><strong>{gewaehltName(t)}</strong>
      </button>
    {/each}
  </div>
  <div id="{uid}-raster" class="wappenwahl-raster" role="radiogroup" aria-label={RASTER_NAME[teil]}
    style:--wappenwahl-spalten={r.spalten} bind:this={rasterEl} data-wappen-raster={teil}>
    {#each r.eintraege as e (e.kennung)}
      {@const an = e.kennung === r.gewaehlt}
      <button type="button" role="radio" aria-checked={an} tabindex={an ? 0 : -1} class="wappenwahl-feld" title={e.name} aria-label={e.name}
        onclick={() => (wappen = e.wappen)} onkeydown={rasterTaste} data-wappen-wahl={e.kennung}>
        {#if 'wappen' in e.ansicht}
          <WappenBild wappen={e.ansicht.wappen} groesse="1.55rem" titel={e.name} />
        {:else}
          <span class="wappenwahl-farbe" style:background={e.ansicht.farbe}></span>
        {/if}
        {#if an}
          <svg class="wappenwahl-haken" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 10.5 L8.5 15 L16 5.5" fill="none" stroke="var(--papier-hell)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M4 10.5 L8.5 15 L16 5.5" fill="none" stroke="var(--tinte)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        {/if}
      </button>
    {/each}
  </div>
  {#if rand}
    <p class="klein" data-wappen-hinweis={rand}>Die Figur bekommt einen Rand.<Info von="wappenRand" /></p>
  {/if}
</div>

<style>
  /* Reiter links untereinander, das Raster rechts daneben: so wird die Urkunde nicht höher als mit der alten Wahl */
  .wappenwahl {
    display: grid;
    grid-template-columns: 9.4rem 1fr;
    gap: 0.4rem 0.6rem;
    align-items: start;
  }
  .wappenwahl p {
    grid-column: 1 / -1;
    margin: 0;
  }
  .wappenwahl-reiter {
    display: grid;
    gap: 0.2rem;
  }
  .wappenwahl-reiter .klein {
    font-size: 0.85em;
  }
  .wappenwahl-reiter button {
    display: flex;
    gap: 0.3rem;
    align-items: baseline;
    padding: 0.1rem 0.45rem;
    line-height: 1.2;
    white-space: nowrap;
    font-size: 0.92em;
    border: 2px solid var(--tinte-hauch);
    border-radius: 6px;
    background: none;
    color: var(--tinte);
    font: inherit;
    text-align: left;
    cursor: var(--zeiger-benutzen);
  }
  .wappenwahl-reiter button[aria-selected='true'] {
    border-color: var(--rote-tinte);
    background: var(--wasch);
  }
  .wappenwahl-reiter button:focus-visible,
  .wappenwahl-feld:focus-visible {
    outline: none;
    box-shadow: var(--fokus-ring);
  }
  .wappenwahl-raster {
    display: grid;
    grid-template-columns: repeat(var(--wappenwahl-spalten), minmax(0, 1fr));
    gap: 0.25rem;
  }
  .wappenwahl-feld {
    position: relative;
    box-sizing: border-box;
    width: 100%;
    display: grid;
    place-items: center;
    padding: 2px;
    border: 2px solid transparent;
    border-radius: 6px;
    background: none;
    cursor: var(--zeiger-benutzen);
  }
  .wappenwahl-feld[aria-checked='true'] {
    border-color: var(--tinte);
    background: var(--wasch);
  }
  .wappenwahl-farbe {
    box-sizing: border-box;
    display: block;
    width: 100%;
    aspect-ratio: 1;
    min-width: 0;
    border: 1px solid var(--wappen-umriss);
    border-radius: 4px;
  }
  .wappenwahl-haken {
    position: absolute;
    inset: 0;
    margin: auto;
    width: 0.95rem;
    height: 0.95rem;
    pointer-events: none;
  }
  .wappenwahl-raster[data-wappen-raster='symbol'] .wappenwahl-haken {
    inset: auto 1px 1px auto;
    margin: 0;
  }
  /* Für den Finger: Reiter über dem Raster, dafür fast doppelt so große Felder */
  @media (hover: none) and (pointer: coarse) {
    .wappenwahl {
      grid-template-columns: minmax(0, 1fr);
    }
    .wappenwahl-reiter {
      grid-auto-flow: column;
    }
    .wappenwahl-reiter button {
      min-height: 2.5rem;
      align-items: center;
    }
  }
</style>
