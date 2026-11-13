<!--
  Editor-Modus der Bühne (nur Entwicklung, `?editor`): Anker per Klick setzen und ziehen, Prioritätsmasken und
  Hotspot-Flächen als Polygone zeichnen, Punkte verschieben, Ergebnis als TS- bzw. JSON-Ausschnitt kopieren.

  Begrenzungen: Je Objekt der Rahmen (gelb gestrichelt) und der Umfang samt Schatten-Ebene (grau gepunktet);
  Überlappungen zwischen Objekten sind rot markiert, beteiligte Objekte orange.

  Bedienung:
  - Werkzeug „Auswählen“: Anker oder Polygonpunkt ziehen; Klick auf eine Fläche wählt sie aus; Entf löscht das Gewählte.
  - „Anker setzen“: Klick setzt einen neuen Anker (Name wird abgefragt); bei gewähltem Anker setzt Klick ihn neu.
  - „Maske“ / „Fläche“: Klicks setzen Punkte, Enter oder Doppelklick schließt das Polygon, Esc bricht ab.
  - Pfeiltasten bzw. Mausrad scrollen im Panorama. Die Änderungen wirken sofort auf die Szene.
-->
<script lang="ts">
  import { type Rechteck, imPolygon } from '../raeume/geometrie.ts';
  import { ueberlappungen } from '../raeume/ebenen.ts';
  import { varianteAlsJson, varianteAlsTs } from '../raeume/editorausgabe.ts';
  import type { Anker, Polygon, Punkt, Variante } from '../raeume/typen.ts';
  import { BUEHNE } from '../raeume/typen.ts';

  interface Props {
    variante: Variante;
    blick: number;
    breite: number;
    /** Begrenzungen der Objekte der Szene (Objekt und Objekt samt Schatten). */
    begrenzungen?: readonly { id: string; anker?: string; rahmen: Rechteck; umfang: Rechteck }[];
    onaenderung: (v: Variante) => void;
  }

  let { variante: v, blick, breite, begrenzungen = [], onaenderung }: Props = $props();
  let zeigeBegrenzungen = $state(true);
  const ueber = $derived(ueberlappungen(begrenzungen.map((b) => ({ id: b.id, umfang: b.umfang }))));
  const beteiligt = $derived(new Set(ueber.flatMap((u) => [u.a, u.b])));

  type Werkzeug = 'auswahl' | 'anker' | 'maske' | 'flaeche';
  type Auswahl = { art: 'anker'; id: string } | { art: 'maske'; i: number } | { art: 'flaeche'; id: string } | null;
  let werkzeug = $state<Werkzeug>('auswahl');
  let auswahl = $state<Auswahl>(null);
  let entwurf = $state<Punkt[]>([]);
  let maus = $state<Punkt>([0, 0]);
  let ziehen = $state<{ art: 'anker'; id: string } | { art: 'punkt'; ziel: 'maske' | 'flaeche'; schluessel: string | number; i: number } | null>(null);
  let ausgabe = $state<'ts' | 'json'>('ts');
  let kopiert = $state(false);
  let flaeche = $state<SVGSVGElement | null>(null);

  const text = $derived(ausgabe === 'ts' ? varianteAlsTs(v) : varianteAlsJson(v));

  function punktVon(e: PointerEvent | MouseEvent): Punkt {
    const r = flaeche!.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * BUEHNE.breite + blick), Math.round(((e.clientY - r.top) / r.height) * BUEHNE.hoehe)];
  }

  const mit = (teil: Partial<Variante>): void => onaenderung({ ...v, ...teil });
  const setzeAnker = (id: string, a: Anker): void => mit({ anker: { ...v.anker, [id]: a } });

  function setzePunkt(ziel: 'maske' | 'flaeche', schluessel: string | number, i: number, p: Punkt): void {
    const ersetze = (poly: Polygon): Polygon => poly.map((q, k) => (k === i ? p : q));
    if (ziel === 'maske') mit({ masken: v.masken.map((m, k) => (k === schluessel ? ersetze(m) : m)) });
    else mit({ flaechen: { ...v.flaechen, [schluessel]: ersetze(v.flaechen[schluessel as string]!) } });
  }

  function unten(e: PointerEvent): void {
    const p = punktVon(e);
    const ziel = (e.target as Element).closest('[data-griff]') as SVGElement | null;
    if (werkzeug === 'auswahl' && ziel) {
      const g = ziel.dataset;
      if (g['griff'] === 'anker') {
        ziehen = { art: 'anker', id: g['id']! };
        auswahl = { art: 'anker', id: g['id']! };
      } else {
        const art = g['griff'] as 'maske' | 'flaeche';
        const schluessel = art === 'maske' ? Number(g['id']) : g['id']!;
        ziehen = { art: 'punkt', ziel: art, schluessel, i: Number(g['i']) };
        auswahl = art === 'maske' ? { art, i: schluessel as number } : { art, id: schluessel as string };
      }
      flaeche?.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (werkzeug === 'auswahl') {
      const f = Object.entries(v.flaechen).findLast(([, poly]) => imPolygon(poly, p[0], p[1]));
      const m = v.masken.findLastIndex((poly) => imPolygon(poly, p[0], p[1]));
      auswahl = m >= 0 ? { art: 'maske', i: m } : f ? { art: 'flaeche', id: f[0] } : null;
    } else if (werkzeug === 'anker') {
      const id = auswahl?.art === 'anker' ? auswahl.id : window.prompt('Name des neuen Ankers (z. B. „nest-3“)')?.trim();
      if (!id) return;
      const alt = v.anker[id];
      setzeAnker(id, { ...(alt ?? {}), x: p[0], y: p[1] });
      auswahl = { art: 'anker', id };
    } else {
      entwurf = [...entwurf, p];
    }
  }

  function bewegen(e: PointerEvent): void {
    const p = punktVon(e);
    maus = p;
    if (!ziehen) return;
    if (ziehen.art === 'anker') {
      const a = v.anker[ziehen.id];
      if (a) setzeAnker(ziehen.id, { ...a, x: p[0], y: p[1] });
    } else setzePunkt(ziehen.ziel, ziehen.schluessel, ziehen.i, p);
  }

  function abschliessen(): void {
    if (entwurf.length < 3) return;
    if (werkzeug === 'maske') {
      mit({ masken: [...v.masken, entwurf] });
      auswahl = { art: 'maske', i: v.masken.length };
    } else if (werkzeug === 'flaeche') {
      const id = window.prompt('Name der Hotspot-Fläche (z. B. „truhe“)')?.trim();
      if (id) {
        mit({ flaechen: { ...v.flaechen, [id]: entwurf } });
        auswahl = { art: 'flaeche', id };
      }
    }
    entwurf = [];
  }

  function loeschen(): void {
    if (!auswahl) return;
    if (auswahl.art === 'anker') {
      const { [auswahl.id]: _weg, ...rest } = v.anker;
      mit({ anker: rest });
    } else if (auswahl.art === 'maske') {
      const i = auswahl.i;
      mit({ masken: v.masken.filter((_, k) => k !== i) });
    } else {
      const { [auswahl.id]: _weg, ...rest } = v.flaechen;
      mit({ flaechen: rest });
    }
    auswahl = null;
  }

  function taste(e: KeyboardEvent): void {
    if ((e.target as HTMLElement).closest?.('input, textarea, select')) return;
    if (e.key === 'Enter') abschliessen();
    else if (e.key === 'Escape') {
      entwurf = [];
      auswahl = null;
      e.stopPropagation();
    } else if (e.key === 'Delete' || e.key === 'Backspace') loeschen();
  }

  async function kopieren(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      kopiert = true;
      setTimeout(() => (kopiert = false), 1500);
    } catch {
      kopiert = false;
    }
  }

  const ankerListe = $derived(Object.entries(v.anker));
  const pts = (p: Polygon): string => p.map((q) => q.join(',')).join(' ');
</script>

<svelte:window onkeydown={taste} />

<svg
  bind:this={flaeche}
  class="editor-ebene"
  viewBox="{blick} 0 {BUEHNE.breite} {BUEHNE.hoehe}"
  preserveAspectRatio="none"
  role="application"
  aria-label="Editor: Anker, Masken und Flächen"
  onpointerdown={unten}
  onpointermove={bewegen}
  onpointerup={() => (ziehen = null)}
  ondblclick={abschliessen}
>
  {#if zeigeBegrenzungen}
    {#each begrenzungen as b (b.id)}
      {@const gewaehlt = auswahl?.art === 'anker' && b.anker === auswahl.id}
      <rect x={b.umfang.x0} y={b.umfang.y0} width={b.umfang.x1 - b.umfang.x0} height={b.umfang.y1 - b.umfang.y0} class="e-umfang" />
      <rect x={b.rahmen.x0} y={b.rahmen.y0} width={b.rahmen.x1 - b.rahmen.x0} height={b.rahmen.y1 - b.rahmen.y0} class="e-rahmen" class:ueberlappt={beteiligt.has(b.id)} class:gewaehlt />
    {/each}
    {#each ueber as u, i (i)}
      <rect x={u.rechteck.x0} y={u.rechteck.y0} width={u.rechteck.x1 - u.rechteck.x0} height={u.rechteck.y1 - u.rechteck.y0} class="e-ueberlappung" />
    {/each}
  {/if}
  {#each v.masken as m, i (i)}
    <polygon points={pts(m)} class="e-maske" class:gewaehlt={auswahl?.art === 'maske' && auswahl.i === i} />
    {#each m as q, k (k)}<circle cx={q[0]} cy={q[1]} r="6" class="griff maske" data-griff="maske" data-id={i} data-i={k} />{/each}
  {/each}
  {#each Object.entries(v.flaechen) as [id, f] (id)}
    <polygon points={pts(f)} class="e-flaeche" class:gewaehlt={auswahl?.art === 'flaeche' && auswahl.id === id} />
    <text x={f[0]![0] + 6} y={f[0]![1] + 18} class="e-text">{id}</text>
    {#each f as q, k (k)}<circle cx={q[0]} cy={q[1]} r="6" class="griff flaeche" data-griff="flaeche" data-id={id} data-i={k} />{/each}
  {/each}
  {#each ankerListe as [id, a] (id)}
    <g class="e-anker" class:gewaehlt={auswahl?.art === 'anker' && auswahl.id === id}>
      {#if a.b !== undefined || a.h !== undefined}
        <rect x={a.x - (a.b ?? (a.h ?? 0) * 0.6) / 2} y={a.y - (a.h ?? (a.b ?? 0) * 0.6)} width={a.b ?? (a.h ?? 0) * 0.6} height={a.h ?? (a.b ?? 0) * 0.6} class="e-groesse" />
      {/if}
      <path d="M{a.x - 12} {a.y}h24M{a.x} {a.y - 12}v24" />
      <circle cx={a.x} cy={a.y} r="9" class="griff" data-griff="anker" data-id={id} />
      <text x={a.x + 12} y={a.y - 8} class="e-text">{id}</text>
    </g>
  {/each}
  {#if entwurf.length}
    <polyline points="{pts(entwurf)} {maus.join(',')}" class="e-entwurf" />
  {/if}
</svg>

<div class="editor-panel">
  <header>Editor · {v.id} <small>Welt {breite} × 900 · Maus {maus[0]}, {maus[1]}</small></header>
  <div class="werkzeuge" role="radiogroup" aria-label="Werkzeug">
    {#each [['auswahl', 'Auswählen'], ['anker', 'Anker setzen'], ['maske', 'Maske'], ['flaeche', 'Fläche']] as [w, name] (w)}
      <button type="button" role="radio" aria-checked={werkzeug === w} class:an={werkzeug === w} onclick={() => { werkzeug = w as Werkzeug; entwurf = []; }}>{name}</button>
    {/each}
  </div>
  <p class="hilfe">
    {#if werkzeug === 'auswahl'}Anker und Punkte ziehen, Fläche anklicken; Entf löscht.
    {:else if werkzeug === 'anker'}Klick setzt {auswahl?.art === 'anker' ? `„${auswahl.id}“ neu` : 'einen neuen Anker'}.
    {:else}Klicks setzen Punkte ({entwurf.length}); Enter oder Doppelklick schließt, Esc bricht ab.{/if}
  </p>
  {#if auswahl?.art === 'anker' && v.anker[auswahl.id]}
    {@const a = v.anker[auswahl.id]!}
    {@const id = auswahl.id}
    <div class="felder">
      <label>z <input type="number" value={a.z ?? ''} placeholder="y" oninput={(e) => { const { z: _z, ...rest } = a; setzeAnker(id, e.currentTarget.value ? { ...rest, z: Number(e.currentTarget.value) } : rest); }} /></label>
      <label>x <input type="number" value={a.x} oninput={(e) => setzeAnker(id, { ...a, x: Number(e.currentTarget.value) })} /></label>
      <label>y <input type="number" value={a.y} oninput={(e) => setzeAnker(id, { ...a, y: Number(e.currentTarget.value) })} /></label>
      <label>b <input type="number" value={a.b ?? ''} oninput={(e) => { const { b: _b, ...rest } = a; setzeAnker(id, e.currentTarget.value ? { ...rest, b: Number(e.currentTarget.value) } : rest); }} /></label>
      <label>h <input type="number" value={a.h ?? ''} oninput={(e) => { const { h: _h, ...rest } = a; setzeAnker(id, e.currentTarget.value ? { ...rest, h: Number(e.currentTarget.value) } : rest); }} /></label>
    </div>
  {/if}
  <label class="massstab"><input type="checkbox" bind:checked={zeigeBegrenzungen} /> Begrenzungen und Überlappungen ({ueber.length})</label>
  {#if zeigeBegrenzungen && ueber.length}
    <p class="hilfe">{ueber.slice(0, 4).map((u) => `${u.a} × ${u.b}`).join(' · ')}{ueber.length > 4 ? ' …' : ''}</p>
  {/if}
  <label class="massstab">Weltmaßstab <input type="number" step="0.01" value={v.weltmassstab} oninput={(e) => mit({ weltmassstab: Number(e.currentTarget.value) || v.weltmassstab })} /></label>
  <div class="werkzeuge">
    <button type="button" class:an={ausgabe === 'ts'} onclick={() => (ausgabe = 'ts')}>TS</button>
    <button type="button" class:an={ausgabe === 'json'} onclick={() => (ausgabe = 'json')}>JSON</button>
    <button type="button" onclick={kopieren}>{kopiert ? 'Kopiert ✓' : 'Kopieren'}</button>
  </div>
  <textarea readonly rows="12" aria-label="Ausgabe der Raumdaten">{text}</textarea>
</div>

<style>
  .editor-ebene {
    position: absolute;
    left: 0;
    top: 0;
    width: 1600px;
    height: 900px;
    z-index: 60;
    cursor: var(--zeiger-ziel);
  }
  .e-rahmen {
    fill: none;
    stroke: #ffd84a;
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }
  .e-rahmen.ueberlappt {
    stroke: #ff8a2a;
    stroke-width: 2.5;
  }
  .e-rahmen.gewaehlt {
    stroke: #fff;
    stroke-width: 3;
  }
  .e-umfang {
    fill: none;
    stroke: #c8c8c8;
    stroke-width: 1.2;
    stroke-dasharray: 2 3;
  }
  .e-ueberlappung {
    fill: rgb(255 40 40 / 0.28);
    stroke: #ff3030;
    stroke-width: 1.5;
  }
  .e-maske {
    fill: rgb(255 0 255 / 0.18);
    stroke: #f0f;
    stroke-width: 2;
  }
  .e-flaeche {
    fill: rgb(0 200 255 / 0.1);
    stroke: #3cf;
    stroke-width: 2;
    stroke-dasharray: 8 5;
  }
  .gewaehlt {
    stroke-width: 4;
    fill-opacity: 0.35;
  }
  .e-anker path {
    stroke: #ff0;
    stroke-width: 2;
  }
  .e-anker.gewaehlt path {
    stroke: #f80;
    stroke-width: 4;
  }
  .e-groesse {
    fill: none;
    stroke: #ff0;
    stroke-opacity: 0.6;
    stroke-dasharray: 4 4;
  }
  .griff {
    fill: rgb(255 255 0 / 0.5);
    stroke: #000;
    cursor: var(--zeiger-ziehen);
  }
  .griff.maske {
    fill: rgb(255 0 255 / 0.7);
  }
  .griff.flaeche {
    fill: rgb(0 200 255 / 0.7);
  }
  .e-text {
    font: 600 15px system-ui, sans-serif;
    fill: #fff;
    stroke: #000;
    stroke-width: 3px;
    paint-order: stroke;
  }
  .e-entwurf {
    fill: rgb(255 255 255 / 0.15);
    stroke: #fff;
    stroke-width: 2;
    stroke-dasharray: 6 4;
  }
  .editor-panel {
    position: absolute;
    right: 12px;
    top: 60px;
    z-index: 70;
    width: 380px;
    padding: 10px 12px;
    border-radius: 8px;
    background: rgb(16 12 10 / 0.92);
    color: #e8e0d4;
    font: 14px/1.35 system-ui, sans-serif;
    box-shadow: 0 8px 30px rgb(0 0 0 / 0.6);
    cursor: var(--zeiger-pfeil);
  }
  header {
    font-weight: 700;
    margin-bottom: 6px;
  }
  header small {
    display: block;
    font-weight: 400;
    color: #b8a888;
  }
  .werkzeuge {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    margin: 6px 0;
  }
  button {
    background: #3a2c1e;
    color: #f0e0c8;
    border: 1px solid #6a5030;
    border-radius: 4px;
    padding: 3px 8px;
    cursor: var(--zeiger-benutzen);
    font: inherit;
  }
  button.an {
    background: #8a5c10;
    color: #fff;
  }
  .hilfe {
    margin: 4px 0;
    color: #c8b898;
    font-size: 13px;
  }
  .felder {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 4px;
  }
  label {
    display: grid;
    gap: 2px;
    font-size: 12px;
  }
  .massstab {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
  }
  input[type='checkbox'] {
    width: auto;
  }
  input {
    width: 100%;
    min-height: 0;
    padding: 2px 4px;
    background: #2a2018;
    color: #eee;
    border: 1px solid #5a4a38;
    border-radius: 3px;
    font: inherit;
  }
  textarea {
    width: 100%;
    font: 12px/1.3 ui-monospace, monospace;
    background: #0c0a08;
    color: #d8f0c8;
    border: 1px solid #5a4a38;
    border-radius: 4px;
  }
</style>
