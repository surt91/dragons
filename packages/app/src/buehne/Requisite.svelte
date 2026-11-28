<!--
  Gezeichnete Requisiten (SVG) in Bühnenpixeln b × h – nur noch Platzhalter, solange ein gemaltes Bild fehlt: Alles auf
  der Bühne ist gemalt (raumansichten.md). Auch Werte zeigende Requisiten (Thermometer, Feuer, Schiefertafel,
  Kalenderblatt, Aushänge, Poststapel) kommen als gemalte Bilder mit Beschriftung, Füllung oder Einzelbildern
  (src/raeume/README.md); die Raumlogik greift nur auf diese Zeichnungen zurück, wenn das Bild im Manifest fehlt.
-->
<script lang="ts">
  import type { Disziplin, Seltenheit } from '@drachen/kern';
  import { ERINNERUNG_FORM } from '../raeume/trophaeen.ts';
  import type { Requisit } from '../raeume/typen.ts';

  interface Props {
    requisit: Requisit;
    b: number;
    h: number;
  }

  let { requisit: r, b, h }: Props = $props();

  const METALL = {
    gold: ['#fff1b0', '#e2b23c', '#8a5c10'],
    silber: ['#ffffff', '#c4ccd4', '#6a737c'],
    bronze: ['#ffd9b0', '#c07a3c', '#6a3a14'],
  } as const;

  /** Material der Trophäen je Liga: Zinn (Dorf), Messing (Regional), Gold (Königlich) – hell, mittel, dunkel. */
  const TROPHAEE_MATERIAL = {
    zinn: ['#d4d8d6', '#8e9592', '#474d4b'],
    messing: ['#fff0c0', '#c9a24a', '#6e5418'],
    gold: ['#fff4b8', '#f0bf2c', '#8a5c10'],
  } as const;

  const JAHRESZEIT = {
    fruehling: { himmel: '#bfe0f0', fern: '#9cc08a', nah: '#86b860', akzent: '#f3c6d8' },
    sommer: { himmel: '#9ccbe8', fern: '#7ea86a', nah: '#6a9a48', akzent: '#e8d070' },
    herbst: { himmel: '#c8c4b4', fern: '#b08a4a', nah: '#a86a2c', akzent: '#d0502a' },
    winter: { himmel: '#d4dee6', fern: '#e8eef2', nah: '#f6f8fa', akzent: '#9aaab8' },
  } as const;

  /**
   * Form des gezeichneten Pokals je Disziplin, falls ein Bild fehlt: Schau Kelch mit Schleife, Rennen geflügelte Figur,
   * Zielschießen Scheibe mit Flamme, Kampf (gemalt: zwei Drachen) ebenfalls der Kelch.
   */
  const POKAL_FORM = { schau: 'kelch', rennen: 'figur', zielschiessen: 'scheibe', kampf: 'kelch' } as const satisfies Readonly<Record<Disziplin, string>>;
  const anteil = (wert: number, min: number, max: number): number => Math.max(0, Math.min(1, (wert - min) / (max - min)));

  /** Platzhalter eines besonderen Fundstücks: Farbe je Seltenheit (ungewöhnlich Horn, selten Bronze, kostbar Elfenbein, sagenhaft Gold). */
  const FUNDSTUECK_FARBE = {
    ungewoehnlich: ['#e6d6b8', '#8a7458'], selten: ['#e8b98a', '#7a4a20'], kostbar: ['#f4ecd8', '#8a7a5a'], sagenhaft: ['#fff0a8', '#a07818'],
  } as const satisfies Readonly<Record<Seltenheit, readonly [string, string]>>;
</script>

<svg viewBox="0 0 {b} {h}" width={b} height={h} aria-hidden="true" overflow="visible">
  {#if r.typ === 'nest'}
    {#if r.teil === 'hinten'}
      <ellipse cx={b / 2} cy={h * 0.55} rx={b * 0.49} ry={h * 0.42} fill="#8a6428" />
      <ellipse cx={b / 2} cy={h * 0.5} rx={b * 0.4} ry={h * 0.28} fill="#4a3210" />
      <ellipse cx={b / 2} cy={h * 0.56} rx={b * 0.36} ry={h * 0.2} fill="#6a4a1c" />
      {#each Array.from({ length: 14 }, (_, i) => i) as i (i)}
        <path d="M{b * 0.08 + i * b * 0.06} {h * 0.42} q {b * 0.05} {-h * 0.2} {b * 0.1} {-h * 0.02}" stroke="#c9a24e" stroke-width="2" fill="none" />
      {/each}
    {:else}
      <path d="M{b * 0.01} {h * 0.55} A {b * 0.49} {h * 0.42} 0 0 0 {b * 0.99} {h * 0.55} L {b * 0.9} {h * 0.55} A {b * 0.4} {h * 0.22} 0 0 1 {b * 0.1} {h * 0.55} Z" fill="#b08838" stroke="#5a3a10" stroke-width="1.5" />
      {#each Array.from({ length: 16 }, (_, i) => i) as i (i)}
        <path d="M{b * 0.04 + i * b * 0.058} {h * (0.62 + 0.18 * Math.sin((i / 15) * Math.PI))} l {b * 0.07} {-h * 0.12}" stroke={i % 2 ? '#e5c36e' : '#8a6428'} stroke-width="2.2" />
      {/each}
    {/if}
  {:else if r.typ === 'thermometer'}
    {@const t = anteil(r.temperatur, r.min - 2, r.max + 2)}
    {@const roehreOben = h * 0.1}
    {@const roehreUnten = h * 0.78}
    <rect x={b * 0.08} y="0" width={b * 0.84} height={h * 0.96} rx={b * 0.2} fill="#6b4a2b" stroke="#2a1606" stroke-width="2" />
    <rect x={b * 0.38} y={roehreOben} width={b * 0.24} height={roehreUnten - roehreOben} rx={b * 0.12} fill="#f4efe4" stroke="#3a2410" stroke-width="1.5" />
    <rect class="quecksilber" x={b * 0.43} y={roehreUnten - (roehreUnten - roehreOben) * t} width={b * 0.14} height={(roehreUnten - roehreOben) * t + 4} fill="#c0281c" />
    <circle cx={b / 2} cy={h * 0.84} r={b * 0.2} fill="#c0281c" stroke="#3a2410" stroke-width="1.5" />
    {#each [0, 0.25, 0.5, 0.75, 1] as m (m)}
      <path d="M{b * 0.2} {roehreUnten - (roehreUnten - roehreOben) * m}h{b * 0.12}M{b * 0.68} {roehreUnten - (roehreUnten - roehreOben) * m}h{b * 0.12}" stroke="#f0d890" stroke-width="2" />
    {/each}
    <text x={b / 2} y={h * 0.075} text-anchor="middle" font-size={b * 0.28} fill="#fff1c8" font-weight="700">{r.temperatur}°</text>
  {:else if r.typ === 'feuer'}
    {@const s = 0.45 + 0.55 * r.staerke}
    <g class="flammen" style:transform-origin="{b / 2}px {h}px">
      <path d="M{b * 0.15} {h} C {b * 0.05} {h * (1 - 0.5 * s)} {b * 0.35} {h * (1 - 0.7 * s)} {b * 0.5} {h * (1 - s)} C {b * 0.65} {h * (1 - 0.7 * s)} {b * 0.95} {h * (1 - 0.5 * s)} {b * 0.85} {h} Z" fill="#e8501c" opacity=".85" />
      <path d="M{b * 0.28} {h} C {b * 0.22} {h * (1 - 0.4 * s)} {b * 0.42} {h * (1 - 0.55 * s)} {b * 0.5} {h * (1 - 0.78 * s)} C {b * 0.6} {h * (1 - 0.55 * s)} {b * 0.78} {h * (1 - 0.4 * s)} {b * 0.72} {h} Z" fill="#f8a030" />
      <path d="M{b * 0.38} {h} C {b * 0.36} {h * (1 - 0.25 * s)} {b * 0.46} {h * (1 - 0.35 * s)} {b * 0.5} {h * (1 - 0.5 * s)} C {b * 0.56} {h * (1 - 0.35 * s)} {b * 0.64} {h * (1 - 0.25 * s)} {b * 0.62} {h} Z" fill="#ffe07a" />
    </g>
    <ellipse cx={b / 2} cy={h - 4} rx={b * 0.42} ry="9" fill="#ff8a3a" opacity=".55" />
  {:else if r.typ === 'poststapel'}
    {@const n = Math.min(9, r.anzahl)}
    <rect x={b * 0.05} y={h - 12} width={b * 0.9} height="12" rx="2" fill="#5a3a1e" stroke="#2a1606" />
    {#each Array.from({ length: Math.max(1, n) }, (_, i) => i) as i (i)}
      <g transform="translate({b * 0.1 + ((i * 7) % 11) - 5} {h - 22 - i * 11}) rotate({((i * 13) % 9) - 4})">
        <rect width={b * 0.8} height="16" rx="1.5" fill={n === 0 ? '#c8b896' : i % 2 ? '#efe2c2' : '#f6ecd4'} stroke="#8a6a3a" />
        <path d="M0 0l{b * 0.4} 9 {b * 0.4} -9" fill="none" stroke="#b49a70" />
      </g>
    {/each}
    {#if n > 0}
      <circle cx={b * 0.5} cy={h - 22 - (n - 1) * 11 + 6} r="7" fill="#a8281c" stroke="#5a0c06" />
    {/if}
  {:else if r.typ === 'pokal'}
    {@const m = METALL[r.stufe]}
    <defs><linearGradient id="pokal-{r.stufe}" x1="0" x2="1"><stop offset="0" stop-color={m[2]} /><stop offset=".35" stop-color={m[0]} /><stop offset=".7" stop-color={m[1]} /><stop offset="1" stop-color={m[2]} /></linearGradient></defs>
    <path d="M{b * 0.18} {h * 0.06} h{b * 0.64} c0 {h * 0.34} {-b * 0.12} {h * 0.48} {-b * 0.26} {h * 0.52} v{h * 0.16} h{b * 0.14} v{h * 0.12} h{-b * 0.68} v{-h * 0.12} h{b * 0.14} v{-h * 0.16} c{-b * 0.14} {-h * 0.04} {-b * 0.26} {-h * 0.18} {-b * 0.26} {-h * 0.52} z" fill="url(#pokal-{r.stufe})" stroke={m[2]} stroke-width="1.5" />
    <path d="M{b * 0.18} {h * 0.12} c{-b * 0.18} 0 {-b * 0.16} {h * 0.26} {b * 0.04} {h * 0.3}M{b * 0.82} {h * 0.12} c{b * 0.18} 0 {b * 0.16} {h * 0.26} {-b * 0.04} {h * 0.3}" fill="none" stroke={m[1]} stroke-width="3" />
    <rect x={b * 0.1} y={h * 0.92} width={b * 0.8} height={h * 0.08} fill="#3a2410" />
  {:else if r.typ === 'rosette'}
    {@const m = METALL[r.stufe]}
    {@const band = r.stufe === 'silber' ? '#2c4a8a' : r.stufe === 'bronze' ? '#8a2c2c' : '#2c6a3a'}
    <path d="M{b * 0.35} {h * 0.5} l{-b * 0.12} {h * 0.48} l{b * 0.12} {-h * 0.08} l{b * 0.08} {h * 0.1} l{b * 0.02} {-h * 0.48}z" fill={band} />
    <path d="M{b * 0.65} {h * 0.5} l{b * 0.12} {h * 0.48} l{-b * 0.12} {-h * 0.08} l{-b * 0.08} {h * 0.1} l{-b * 0.02} {-h * 0.48}z" fill={band} />
    {#each Array.from({ length: 12 }, (_, i) => i) as i (i)}
      <ellipse cx={b / 2 + Math.cos((i / 12) * Math.PI * 2) * b * 0.28} cy={h * 0.32 + Math.sin((i / 12) * Math.PI * 2) * b * 0.28} rx={b * 0.13} ry={b * 0.13} fill={band} />
    {/each}
    <circle cx={b / 2} cy={h * 0.32} r={b * 0.27} fill={m[1]} stroke={m[2]} stroke-width="2" />
    <circle cx={b / 2} cy={h * 0.32} r={b * 0.17} fill={m[0]} />
  {:else if r.typ === 'tafel'}
    <rect x="2" y="2" width={b - 4} height={h - 4} rx="4" fill="#2e3a30" stroke="#6b4a2b" stroke-width="7" />
    <rect x="9" y="9" width={b - 18} height={h - 18} fill="none" stroke="#000" stroke-opacity=".3" />
    <text x={b / 2} y={h * 0.3} text-anchor="middle" font-size={Math.min(22, h * 0.2)} fill="#f2efe4" font-style="italic" class="kreide">{r.titel}</text>
    {#each r.zeilen.slice(0, 3) as z, i (i)}
      <text x={b / 2} y={h * (0.55 + i * 0.22)} text-anchor="middle" font-size={Math.min(17, h * 0.16)} fill="#e8e4d8" class="kreide">{z}</text>
    {/each}
  {:else if r.typ === 'kalenderblatt'}
    <rect x="4" y="10" width={b - 8} height={h - 14} rx="3" fill="#f6efdc" stroke="#6a4a26" stroke-width="2" />
    <rect x="4" y="10" width={b - 8} height={h * 0.2} fill="#a8401c" />
    <circle cx={b * 0.3} cy="12" r="4" fill="#3a2410" /><circle cx={b * 0.7} cy="12" r="4" fill="#3a2410" />
    <text x={b / 2} y={h * 0.25} text-anchor="middle" font-size={h * 0.1} fill="#fff1c8" font-weight="700">Woche</text>
    <text x={b / 2} y={h * 0.66} text-anchor="middle" font-size={h * 0.36} fill="#2a1f16" font-weight="700">{r.woche}</text>
    <text x={b / 2} y={h * 0.88} text-anchor="middle" font-size={h * 0.1} fill="#5b4936">Jahr {r.jahr}</text>
  {:else if r.typ === 'ausblick'}
    {@const f = JAHRESZEIT[r.jahreszeit]}
    <rect width={b} height={h} fill={f.himmel} />
    <path d="M0 {h * 0.62} C {b * 0.3} {h * 0.48} {b * 0.6} {h * 0.56} {b} {h * 0.46} V {h} H 0 Z" fill={f.fern} />
    <path d="M0 {h * 0.8} C {b * 0.4} {h * 0.66} {b * 0.7} {h * 0.74} {b} {h * 0.68} V {h} H 0 Z" fill={f.nah} />
    {#each [0.2, 0.55, 0.8] as x (x)}
      <circle cx={b * x} cy={h * 0.7} r={b * 0.07} fill={r.jahreszeit === 'winter' ? '#e4eaee' : f.fern} />
      <circle cx={b * x + 6} cy={h * 0.68} r={b * 0.03} fill={f.akzent} opacity=".8" />
    {/each}
    {#if r.jahreszeit === 'winter'}
      {#each Array.from({ length: 18 }, (_, i) => i) as i (i)}<circle cx={(i * 37) % b} cy={(i * 53) % (h * 0.7)} r="2" fill="#fff" />{/each}
    {/if}
    <path d="M{b / 2} 0V{h}M0 {h / 2}H{b}" stroke="#3a2410" stroke-width="10" />
  {:else if r.typ === 'figur'}
    <ellipse cx={b / 2} cy={h * 0.13} rx={b * 0.2} ry={h * 0.085} fill="#e8c8a0" stroke="#3a2410" stroke-width="2" />
    <path d="M{b * 0.5} {h * 0.22} C {b * 0.1} {h * 0.24} {b * 0.04} {h * 0.5} {b * 0.08} {h} H {b * 0.92} C {b * 0.96} {h * 0.5} {b * 0.9} {h * 0.24} {b * 0.5} {h * 0.22} Z" fill={r.farbe} stroke="#2a1606" stroke-width="2" />
    <path d="M{b * 0.3} {h * 0.42} q {b * 0.2} {h * 0.06} {b * 0.4} 0" stroke="#000" stroke-opacity=".25" stroke-width="4" fill="none" />
    {#if r.name}
      <rect x={-b * 0.25} y={h * 0.55} width={b * 1.5} height="26" rx="4" fill="#2a1a0c" fill-opacity=".8" stroke="#e8c060" stroke-dasharray="5 3" />
      <text x={b / 2} y={h * 0.55 + 18} text-anchor="middle" font-size="15" fill="#fff1c8">{r.name}</text>
    {/if}
  {:else if r.typ === 'geraet'}
    <rect x="2" y={h * 0.28} width={b - 4} height={h * 0.7} rx="4" fill="#7a5532" stroke="#2a1606" stroke-width="2.5" />
    <path d="M2 {h * 0.28} l{b * 0.1} {-h * 0.16} h{b * 0.8 - 4} l{b * 0.1} {h * 0.16}" fill="#8d6640" stroke="#2a1606" stroke-width="2" />
    {#each Array.from({ length: 5 }, (_, i) => i) as i (i)}
      <rect x={b * 0.12 + i * b * 0.16} y={h * 0.04} width={b * 0.07} height={h * 0.34} rx="3" fill={['#c0281c', '#8a2c5a', '#c0281c', '#d04030', '#8a2c2c'][i]} opacity=".8" stroke="#3a2410" />
    {/each}
    <text x={b / 2} y={h * 0.72} text-anchor="middle" font-size={Math.min(15, b * 0.1)} fill="#fff1c8">{r.name}</text>
  {:else if r.typ === 'staubumriss'}
    <ellipse cx={b / 2} cy={h * 0.6} rx={b * 0.46} ry={h * 0.36} fill="#fff" fill-opacity=".08" stroke="#f4e8c8" stroke-opacity=".45" stroke-width="2" stroke-dasharray="7 6" />
  {:else if r.typ === 'strohlager'}
    <ellipse cx={b / 2} cy={h * 0.6} rx={b * 0.5} ry={h * 0.38} fill="#c9a24e" />
    {#each Array.from({ length: 22 }, (_, i) => i) as i (i)}
      <path d="M{(i * 47) % b} {h * 0.4 + ((i * 29) % (h * 0.45))} l{14 + (i % 3) * 6} {-6 + (i % 4) * 3}" stroke={i % 2 ? '#e5c36e' : '#a8822e'} stroke-width="2" />
    {/each}
  {:else if r.typ === 'bautisch'}
    <!-- Zeichentisch: Böcke, schräges Brett mit Plan, Zirkel und Lineal; mit `plan` liegt ein aufgerollter Plan mit Band vorn -->
    <path d="M{b * 0.14} {h} L {b * 0.32} {h * 0.5} M{b * 0.86} {h} L {b * 0.68} {h * 0.5} M{b * 0.3} {h} L {b * 0.36} {h * 0.55} M{b * 0.7} {h} L {b * 0.64} {h * 0.55}" stroke="#4a2e18" stroke-width={b * 0.035} stroke-linecap="round" />
    <path d="M{b * 0.2} {h * 0.82} H {b * 0.8}" stroke="#5a3a1e" stroke-width={b * 0.025} />
    <path d="M{b * 0.02} {h * 0.54} L {b * 0.98} {h * 0.54} L {b * 0.9} {h * 0.1} L {b * 0.1} {h * 0.1} Z" fill="#8d6640" stroke="#2a1606" stroke-width="2.5" />
    <path d="M{b * 0.11} {h * 0.5} L {b * 0.88} {h * 0.5} L {b * 0.82} {h * 0.14} L {b * 0.18} {h * 0.14} Z" fill="#e4eef2" stroke="#7a8a98" stroke-width="1.5" />
    {#each [0.22, 0.3, 0.38, 0.46] as y (y)}<path d="M{b * (0.18 - (y - 0.14) * 0.2)} {h * y} H {b * (0.82 + (y - 0.14) * 0.2)}" stroke="#a8bccb" stroke-width="1" />{/each}
    <path d="M{b * 0.3} {h * 0.44} V {h * 0.3} L {b * 0.42} {h * 0.2} L {b * 0.54} {h * 0.3} V {h * 0.44} Z M{b * 0.39} {h * 0.44} V {h * 0.36} H {b * 0.45} V {h * 0.44}" fill="none" stroke="#2c4a8a" stroke-width="2" />
    <path d="M{b * 0.7} {h * 0.17} L {b * 0.63} {h * 0.42} M{b * 0.7} {h * 0.17} L {b * 0.77} {h * 0.42}" stroke="#6a737c" stroke-width={b * 0.014} stroke-linecap="round" />
    <circle cx={b * 0.7} cy={h * 0.17} r={b * 0.018} fill="#c4ccd4" stroke="#3a3f44" />
    <path d="M{b * 0.16} {h * 0.47} L {b * 0.6} {h * 0.4}" stroke="#d8b878" stroke-width={b * 0.03} stroke-linecap="square" />
    <rect x="0" y={h * 0.53} width={b} height={h * 0.05} rx="2" fill="#6b4a2b" stroke="#2a1606" stroke-width="2" />
    {#if r.plan}
      {@const ry = h * 0.065}
      {@const cy = h * 0.53 - ry}
      <rect x={b * 0.2} y={cy - ry} width={b * 0.6} height={ry * 2} fill="#f2e6c8" stroke="#7a5a2a" stroke-width="1.5" />
      <ellipse cx={b * 0.2} cy={cy} rx={ry * 0.45} ry={ry} fill="#e4d4ac" stroke="#7a5a2a" stroke-width="1.5" />
      <ellipse cx={b * 0.8} cy={cy} rx={ry * 0.45} ry={ry} fill="#f8f0dc" stroke="#7a5a2a" stroke-width="1.5" />
      <ellipse cx={b * 0.8} cy={cy} rx={ry * 0.15} ry={ry * 0.35} fill="none" stroke="#b49a70" />
      <rect x={b * 0.47} y={cy - ry - 1} width={b * 0.06} height={ry * 2 + 2} fill="#b0202c" />
      <path d="M{b * 0.5} {cy - ry} c {-b * 0.1} {-h * 0.07} {-b * 0.12} {h * 0.02} 0 0 c {b * 0.12} {h * 0.02} {b * 0.1} {-h * 0.07} 0 0" fill="#c8303c" stroke="#6a0c12" stroke-width="1.2" />
      <path d="M{b * 0.49} {cy + ry} l {-b * 0.05} {h * 0.14} l {b * 0.03} {-h * 0.02} l {b * 0.02} {h * 0.03} Z M{b * 0.51} {cy + ry} l {b * 0.06} {h * 0.12} l {-b * 0.03} {-h * 0.01} l {-b * 0.02} {h * 0.03} Z" fill="#b0202c" stroke="#6a0c12" stroke-width="1" />
    {/if}
  {:else if r.typ === 'trophaee'}
    {@const mat = TROPHAEE_MATERIAL[r.material]}
    {@const m = r.art === 'ehrenteller' ? METALL[r.stufe] : mat}
    {@const verlauf = r.art === 'ehrenteller' ? `trophaee-rang-${r.stufe}` : `trophaee-${r.material}`}
    {@const fuell = `url(#${verlauf})`}
    <defs>
      <linearGradient id={verlauf} x1="0" x2="1">
        <stop offset="0" stop-color={m[2]} /><stop offset=".35" stop-color={m[0]} /><stop offset=".7" stop-color={m[1]} /><stop offset="1" stop-color={m[2]} />
      </linearGradient>
    </defs>
    {#if r.art !== 'rosette'}
      <!-- Sockel: Holz in der Dorfliga, dunkles Holz mit Messing- bzw. Goldkante darüber -->
      <rect x={b * 0.14} y={h * 0.86} width={b * 0.72} height={h * 0.14} rx="2" fill={r.material === 'zinn' ? '#7a5532' : '#3a2410'} stroke="#2a1606" stroke-width="1.5" />
      {#if r.material !== 'zinn'}<rect x={b * 0.14} y={h * 0.86} width={b * 0.72} height={h * 0.025} fill={mat[1]} />{/if}
    {/if}
    {@const form = r.art === 'pokal' && r.disziplin ? POKAL_FORM[r.disziplin] : null}
    {#if form === 'figur'}
      <!-- Rennen: geflügelte Figur auf einer Säule -->
      <path d="M{b * 0.36} {h * 0.86} L {b * 0.4} {h * 0.56} H {b * 0.6} L {b * 0.64} {h * 0.86} Z" fill={fuell} stroke={m[2]} stroke-width="1.2" />
      <rect x={b * 0.32} y={h * 0.52} width={b * 0.36} height={h * 0.05} rx="1.5" fill={m[1]} stroke={m[2]} />
      <path d="M{b * 0.48} {h * 0.25} C {b * 0.3} {h * 0.12} {b * 0.12} {h * 0.06} {b * 0.02} {h * 0.08} C {b * 0.12} {h * 0.16} {b * 0.2} {h * 0.26} {b * 0.42} {h * 0.36} Z" fill={fuell} stroke={m[2]} stroke-width="1.2" />
      <path d="M{b * 0.52} {h * 0.25} C {b * 0.7} {h * 0.12} {b * 0.88} {h * 0.06} {b * 0.98} {h * 0.08} C {b * 0.88} {h * 0.16} {b * 0.8} {h * 0.26} {b * 0.58} {h * 0.36} Z" fill={fuell} stroke={m[2]} stroke-width="1.2" />
      <path d="M{b * 0.5} {h * 0.2} C {b * 0.4} {h * 0.24} {b * 0.38} {h * 0.4} {b * 0.42} {h * 0.52} H {b * 0.58} C {b * 0.62} {h * 0.4} {b * 0.6} {h * 0.24} {b * 0.5} {h * 0.2} Z" fill={fuell} stroke={m[2]} stroke-width="1.2" />
      <circle cx={b / 2} cy={h * 0.16} r={b * 0.07} fill={fuell} stroke={m[2]} stroke-width="1.2" />
      {#if r.material === 'messing'}<path d="M{b * 0.44} {h * 0.62} h{b * 0.12} v{h * 0.06} l{-b * 0.06} {h * 0.05} l{-b * 0.06} {-h * 0.05} z" fill="#8a2c2c" stroke={m[2]} />{/if}
    {:else if form === 'scheibe'}
      <!-- Zielschießen: Zielscheibe auf einer Säule, darüber eine Flamme -->
      <path d="M{b * 0.4} {h * 0.86} L {b * 0.43} {h * 0.6} H {b * 0.57} L {b * 0.6} {h * 0.86} Z" fill={fuell} stroke={m[2]} stroke-width="1.2" />
      <rect x={b * 0.34} y={h * 0.57} width={b * 0.32} height={h * 0.04} rx="1.5" fill={m[1]} stroke={m[2]} />
      <circle cx={b / 2} cy={h * 0.37} r={b * 0.4} fill={fuell} stroke={m[2]} stroke-width="1.5" />
      <circle cx={b / 2} cy={h * 0.37} r={b * 0.27} fill="none" stroke={m[2]} stroke-width="1.2" />
      <circle cx={b / 2} cy={h * 0.37} r={b * 0.13} fill="#b0283c" stroke="#5a0c16" stroke-width="1" />
      <path d="M{b * 0.5} {h * 0.02} C {b * 0.62} {h * 0.07} {b * 0.62} {h * 0.12} {b * 0.56} {h * 0.15} C {b * 0.58} {h * 0.11} {b * 0.54} {h * 0.09} {b * 0.52} {h * 0.08} C {b * 0.53} {h * 0.12} {b * 0.48} {h * 0.13} {b * 0.44} {h * 0.15} C {b * 0.38} {h * 0.11} {b * 0.42} {h * 0.06} {b * 0.5} {h * 0.02} Z" fill="#e0782a" stroke="#7a2c10" stroke-width="1" />
    {:else if form === 'kelch'}
      <!-- Schau: Kelch mit Schleife -->
      <path d="M{b * 0.16} {h * 0.12} H {b * 0.84} C {b * 0.84} {h * 0.36} {b * 0.66} {h * 0.48} {b * 0.55} {h * 0.5} V {h * 0.72} H {b * 0.7} V {h * 0.8} H {b * 0.3} V {h * 0.72} H {b * 0.45} V {h * 0.5} C {b * 0.34} {h * 0.48} {b * 0.16} {h * 0.36} {b * 0.16} {h * 0.12} Z" fill={fuell} stroke={m[2]} stroke-width="1.5" />
      <path d="M{b * 0.17} {h * 0.16} c{-b * 0.17} 0 {-b * 0.15} {h * 0.18} {b * 0.06} {h * 0.22} M{b * 0.83} {h * 0.16} c{b * 0.17} 0 {b * 0.15} {h * 0.18} {-b * 0.06} {h * 0.22}" fill="none" stroke={m[1]} stroke-width="3" />
      <path d="M{b * 0.5} {h * 0.58} c {-b * 0.24} {-h * 0.08} {-b * 0.26} {h * 0.08} 0 0 c {b * 0.26} {h * 0.08} {b * 0.24} {-h * 0.08} 0 0 M{b * 0.48} {h * 0.59} l {-b * 0.1} {h * 0.14} l {b * 0.06} {-h * 0.02} Z M{b * 0.52} {h * 0.59} l {b * 0.1} {h * 0.14} l {-b * 0.06} {-h * 0.02} Z" fill="#b0283c" stroke="#5a0c16" stroke-width="1" />
      {#if r.material === 'messing'}<path d="M{b * 0.43} {h * 0.2} h{b * 0.14} v{h * 0.08} l{-b * 0.07} {h * 0.06} l{-b * 0.07} {-h * 0.06} z" fill="#8a2c2c" stroke={m[2]} />{/if}
    {:else if r.art === 'meisterpokal'}
      <!-- Meisterschaft: Wanderpokal mit Deckel und großen Henkeln -->
      <path d="M{b * 0.2} {h * 0.22} H {b * 0.8} C {b * 0.8} {h * 0.48} {b * 0.64} {h * 0.58} {b * 0.56} {h * 0.6} V {h * 0.74} H {b * 0.72} V {h * 0.84} H {b * 0.28} V {h * 0.74} H {b * 0.44} V {h * 0.6} C {b * 0.36} {h * 0.58} {b * 0.2} {h * 0.48} {b * 0.2} {h * 0.22} Z" fill={fuell} stroke={m[2]} stroke-width="1.5" />
      <path d="M{b * 0.2} {h * 0.22} C {b * 0.24} {h * 0.1} {b * 0.76} {h * 0.1} {b * 0.8} {h * 0.22} Z" fill={fuell} stroke={m[2]} stroke-width="1.5" />
      <circle cx={b / 2} cy={h * 0.1} r={b * 0.05} fill={m[1]} stroke={m[2]} />
      <path d="M{b * 0.2} {h * 0.26} C {b * -0.06} {h * 0.22} {b * -0.02} {h * 0.5} {b * 0.3} {h * 0.52} M{b * 0.8} {h * 0.26} C {b * 1.06} {h * 0.22} {b * 1.02} {h * 0.5} {b * 0.7} {h * 0.52}" fill="none" stroke={m[1]} stroke-width="3.5" />
      <path d="M{b * 0.5} {h * 0.28} l{b * 0.04} {h * 0.06} h{b * 0.07} l{-b * 0.055} {h * 0.04} l{b * 0.02} {h * 0.07} l{-b * 0.075} {-h * 0.04} l{-b * 0.075} {h * 0.04} l{b * 0.02} {-h * 0.07} l{-b * 0.055} {-h * 0.04} h{b * 0.07} z" fill="#fff6d0" stroke={m[2]} stroke-width=".8" />
    {:else if r.art === 'ehrenteller'}
      <!-- Jahreswertung: Ehrenteller auf einem Ständer -->
      <path d="M{b * 0.36} {h * 0.86} L {b * 0.5} {h * 0.62} L {b * 0.64} {h * 0.86}" fill="none" stroke="#4a2e18" stroke-width="3" />
      <circle cx={b / 2} cy={h * 0.44} r={b * 0.44} fill={fuell} stroke={m[2]} stroke-width="1.5" />
      <circle cx={b / 2} cy={h * 0.44} r={b * 0.32} fill={m[0]} stroke={m[1]} stroke-width="2" />
      <text x={b / 2} y={h * 0.44 + b * 0.12} text-anchor="middle" font-size={b * 0.34} font-weight="700" fill={m[2]}>{r.stufe === 'gold' ? 1 : r.stufe === 'silber' ? 2 : 3}</text>
    {:else if r.art === 'urkunde'}
      <!-- Farbschlag: gerahmte Urkunde mit Siegel -->
      <path d="M{b * 0.34} {h * 0.86} L {b * 0.42} {h * 0.7} M{b * 0.66} {h * 0.86} L {b * 0.58} {h * 0.7}" stroke="#4a2e18" stroke-width="3" />
      <rect x={b * 0.06} y={h * 0.1} width={b * 0.88} height={h * 0.64} rx="2" fill="#5a3a1e" stroke="#2a1606" stroke-width="1.5" />
      <rect x={b * 0.14} y={h * 0.15} width={b * 0.72} height={h * 0.54} fill="#f4ead0" />
      {#each [0.24, 0.32, 0.4, 0.48] as y (y)}<path d="M{b * 0.24} {h * y} h{b * (y === 0.24 ? 0.52 : 0.4)}" stroke="#7a5a2a" stroke-width={y === 0.24 ? 2.2 : 1.2} opacity=".7" />{/each}
      <circle cx={b * 0.62} cy={h * 0.58} r={b * 0.09} fill="#a8281c" stroke="#5a0c06" />
    {:else}
      {@const band = r.stufe === 'silber' ? '#2c4a8a' : r.stufe === 'bronze' ? '#8a2c2c' : '#2c6a3a'}
      {@const ms = METALL[r.stufe]}
      <path d="M{b * 0.35} {h * 0.5} l{-b * 0.12} {h * 0.42} l{b * 0.12} {-h * 0.07} l{b * 0.08} {h * 0.09} l{b * 0.02} {-h * 0.44}z" fill={band} />
      <path d="M{b * 0.65} {h * 0.5} l{b * 0.12} {h * 0.42} l{-b * 0.12} {-h * 0.07} l{-b * 0.08} {h * 0.09} l{-b * 0.02} {-h * 0.44}z" fill={band} />
      {#each Array.from({ length: 12 }, (_, i) => i) as i (i)}
        <ellipse cx={b / 2 + Math.cos((i / 12) * Math.PI * 2) * b * 0.28} cy={h * 0.34 + Math.sin((i / 12) * Math.PI * 2) * b * 0.28} rx={b * 0.13} ry={b * 0.13} fill={band} />
      {/each}
      <circle cx={b / 2} cy={h * 0.34} r={b * 0.27} fill={ms[1]} stroke={ms[2]} stroke-width="2" />
      <circle cx={b / 2} cy={h * 0.34} r={b * 0.17} fill={ms[0]} />
    {/if}
    {#if r.krone}
      {@const ky = r.art === 'rosette' ? h * 0.34 - b * 0.44 : form === 'figur' ? h * 0.02 : form === 'scheibe' ? h * -0.04 : r.art === 'meisterpokal' ? h * -0.02 : h * 0.06}
      <path d="M{b * 0.36} {ky + h * 0.07} L {b * 0.34} {ky} L {b * 0.42} {ky + h * 0.035} L {b * 0.5} {ky - h * 0.01} L {b * 0.58} {ky + h * 0.035} L {b * 0.66} {ky} L {b * 0.64} {ky + h * 0.07} Z" fill="#f0c840" stroke="#7a5410" stroke-width="1" />
    {/if}
    {#if r.anzahl > 1}
      <rect x={b * 0.16} y={h * 0.865} width={b * 0.68} height={h * 0.13} rx="2" fill="#ecd690" stroke="#5a3a10" stroke-width="1" />
      <text x={b / 2} y={h * 0.968} text-anchor="middle" font-size={h * 0.115} font-weight="700" fill="#2a1a0c">{r.anzahl}×</text>
    {/if}
  {:else if r.typ === 'brief'}
    <rect x="2" y={h * 0.18} width={b - 4} height={h * 0.78} rx="3" fill="#f6ecd4" stroke="#6a4a26" stroke-width="2" />
    <path d="M2 {h * 0.2} L {b / 2} {h * 0.62} L {b - 2} {h * 0.2}" fill="none" stroke="#6a4a26" stroke-width="2" />
    <circle cx={b / 2} cy={h * 0.6} r={h * 0.14} fill="#a8281c" />
    <circle cx={b - 6} cy={h * 0.16} r={h * 0.2} fill="#a8401c" stroke="#fff1c8" stroke-width="2" />
    <text x={b - 6} y={h * 0.16 + 5} text-anchor="middle" font-size={h * 0.26} font-weight="700" fill="#fff">{r.anzahl}</text>
  {:else if r.typ === 'buerste'}
    <rect x={b * 0.05} y={h * 0.25} width={b * 0.6} height={h * 0.4} rx={h * 0.15} fill="#8a5a2a" stroke="#3a2410" stroke-width="2" />
    <rect x={b * 0.6} y={h * 0.36} width={b * 0.36} height={h * 0.18} rx={h * 0.09} fill="#6b4a2b" stroke="#3a2410" stroke-width="2" />
    {#each Array.from({ length: 9 }, (_, i) => i) as i (i)}<rect x={b * 0.08 + i * b * 0.062} y={h * 0.62} width={b * 0.035} height={h * 0.32} fill="#d8c8a0" />{/each}
  {:else if r.typ === 'ball'}
    <circle cx={b / 2} cy={h / 2} r={Math.min(b, h) * 0.46} fill="#c8402a" stroke="#5a1a0c" stroke-width="2" />
    <path d="M{b * 0.1} {h * 0.42} q {b * 0.4} {h * 0.25} {b * 0.8} 0M{b * 0.36} {h * 0.06} q {b * 0.3} {h * 0.42} 0 {h * 0.88}" fill="none" stroke="#f2d89a" stroke-width="4" />
  {:else if r.typ === 'sattel'}
    <path d="M{b * 0.06} {h * 0.42} C {b * 0.2} {h * 0.05} {b * 0.8} {h * 0.05} {b * 0.94} {h * 0.42} L {b * 0.86} {h * 0.66} C {b * 0.66} {h * 0.5} {b * 0.34} {h * 0.5} {b * 0.14} {h * 0.66} Z" fill="#7a3a1c" stroke="#2a1006" stroke-width="2.5" />
    <path d="M{b * 0.3} {h * 0.56} v{h * 0.36} M{b * 0.7} {h * 0.56} v{h * 0.36}" stroke="#4a2410" stroke-width="5" />
    <rect x={b * 0.24} y={h * 0.86} width={b * 0.12} height={h * 0.1} rx="2" fill="#c8c8cc" /><rect x={b * 0.64} y={h * 0.86} width={b * 0.12} height={h * 0.1} rx="2" fill="#c8c8cc" />
    <circle cx={b / 2} cy={h * 0.08} r="5" fill="#6a6a70" />
  {:else if r.typ === 'pergament'}
    <path d="M{b * 0.1} {h * 0.06} h{b * 0.8} v{h * 0.86} c{-b * 0.2} {h * 0.06} {-b * 0.6} {-h * 0.06} {-b * 0.8} 0 z" fill="#efe0bc" stroke="#7a5a2a" stroke-width="2" />
    <rect x={b * 0.04} y={h * 0.02} width={b * 0.92} height={h * 0.07} rx={h * 0.035} fill="#d8c494" stroke="#7a5a2a" />
    {#each Array.from({ length: 6 }, (_, i) => i) as i (i)}<path d="M{b * 0.2} {h * (0.22 + i * 0.11)} h{b * (0.6 - (i % 3) * 0.1)}" stroke="#7a5a2a" stroke-width="2.5" opacity=".6" />{/each}
    <circle cx={b / 2} cy={h * 0.06} r="4" fill="#6a6a70" />
  {:else if r.typ === 'buch'}
    <path d="M{b * 0.04} {h * 0.3} L {b * 0.5} {h * 0.18} L {b * 0.96} {h * 0.3} L {b * 0.96} {h * 0.86} L {b * 0.5} {h * 0.98} L {b * 0.04} {h * 0.86} Z" fill="#5a1e14" stroke="#2a0c06" stroke-width="2" />
    <path d="M{b * 0.08} {h * 0.3} L {b * 0.5} {h * 0.2} L {b * 0.92} {h * 0.3} L {b * 0.5} {h * 0.42} Z" fill="#f2e6c8" />
    <path d="M{b * 0.5} {h * 0.42} V {h * 0.98}" stroke="#d4a640" stroke-width="2" />
  {:else if r.typ === 'fundstueck'}
    {@const [hell, dunkel] = FUNDSTUECK_FARBE[r.seltenheit]}
    <rect x={b * 0.2} y={h * 0.86} width={b * 0.6} height={h * 0.12} rx="2" fill="#4a2e18" stroke="#2a1606" stroke-width="2" />
    <path d="M{b * 0.12} {h * 0.84} C {b * 0.1} {h * 0.4} {b * 0.5} {h * 0.12} {b * 0.9} {h * 0.06} C {b * 0.62} {h * 0.24} {b * 0.42} {h * 0.5} {b * 0.42} {h * 0.84} Z"
      fill={hell} stroke={dunkel} stroke-width="2.5" />
    {#each [0.3, 0.5, 0.7] as t (t)}<path d="M{b * (0.12 + t * 0.4)} {h * (0.84 - t * 0.5)} l{b * 0.12} {h * 0.06}" stroke={dunkel} stroke-width="2" />{/each}
  {:else if r.typ === 'erinnerung'}
    {@const form = ERINNERUNG_FORM[r.art]}
    {#if form === 'landschaft'}
      <rect x="0" y="0" width={b} height={h} fill="#cfe0e6" />
      <path d="M0 {h * 0.7} Q {b * 0.3} {h * 0.42} {b * 0.55} {h * 0.62} T {b} {h * 0.55} V {h} H 0 Z" fill="#86a868" />
      <circle cx={b * 0.75} cy={h * 0.25} r={b * 0.1} fill="#f0d070" />
    {:else if form === 'schleife'}
      <path d="M{b * 0.42} {h * 0.5} l{-b * 0.12} {h * 0.42} l{b * 0.1} {-h * 0.06} l{b * 0.06} {h * 0.08} Z M{b * 0.58} {h * 0.5} l{b * 0.12} {h * 0.42} l{-b * 0.1} {-h * 0.06} l{-b * 0.06} {h * 0.08} Z" fill="#2a4a8a" />
      <circle cx={b / 2} cy={h * 0.4} r={b * 0.26} fill="#2a4a8a" stroke="#f0d070" stroke-width="3" />
      <circle cx={b / 2} cy={h * 0.4} r={b * 0.13} fill="#f0d070" />
    {:else if form === 'urkunde'}
      <rect x={b * 0.12} y={h * 0.1} width={b * 0.76} height={h * 0.8} fill="#f4ead0" stroke="#7a5a2a" stroke-width="2" />
      {#each [0.22, 0.32, 0.42, 0.52] as y (y)}<path d="M{b * 0.24} {h * y} h{b * 0.52}" stroke="#7a5a2a" stroke-width="2" opacity=".6" />{/each}
      <circle cx={b * 0.66} cy={h * 0.74} r={b * 0.1} fill="#a8281c" />
    {:else if form === 'brief'}
      <rect x={b * 0.14} y={h * 0.14} width={b * 0.72} height={h * 0.72} fill="#fbf4e2" stroke="#6a4a26" stroke-width="2" />
      {#each [0.26, 0.36, 0.46, 0.56, 0.66] as y (y)}<path d="M{b * 0.24} {h * y} h{b * (0.5 - (y * 10 % 2) * 0.1)}" stroke="#3a3a6a" stroke-width="1.5" opacity=".7" />{/each}
    {:else if form === 'gestuet'}
      <rect x="0" y="0" width={b} height={h} fill="#dde6ea" />
      <path d="M0 {h * 0.72} Q {b * 0.5} {h * 0.58} {b} {h * 0.7} V {h} H 0 Z" fill="#f4f6f8" />
      <rect x={b * 0.3} y={h * 0.46} width={b * 0.4} height={h * 0.24} fill="#b08a5a" stroke="#4a2e18" stroke-width="2" />
      <path d="M{b * 0.24} {h * 0.48} L {b * 0.5} {h * 0.3} L {b * 0.76} {h * 0.48} Z" fill="#7a3a24" stroke="#4a2e18" stroke-width="2" />
    {/if}
    {#if r.gedenktafel}
      <!-- Trauerflor über der oberen rechten Ecke -->
      <path d="M{b * 0.62} 0 H {b * 0.8} L {b} {h * 0.16} V {h * 0.3} Z" fill="#1a1414" opacity=".85" />
    {/if}
  {:else if r.typ === 'rahmen'}
    <rect x="0" y="0" width={b} height={h} rx="6" fill="#8a5c10" />
    <rect x="5" y="5" width={b - 10} height={h - 10} rx="4" fill="none" stroke="#f0d070" stroke-width="5" />
    <rect x={b * 0.12} y={h * 0.12} width={b * 0.76} height={h * 0.76} fill="#3a2a1c" stroke="#5a3a10" stroke-width="3" />
  {:else if r.typ === 'hort'}
    <!-- Hort in drei sichtbaren Größen (Feder- und Aquarell-Palette: warmbraune Umrisse, Ocker, Messing, Kristall) -->
    <ellipse cx={b * 0.5} cy={h * 0.86} rx={b * (0.28 + r.groesse * 0.06)} ry={h * 0.11} fill="#8c6d3e" opacity="0.35" />
    <!-- Größe 1 (klein): glatter Kiesel, Messingmünze, Feder -->
    <ellipse cx={b * 0.44} cy={h * 0.8} rx={b * 0.12} ry={h * 0.11} fill="#c8b99e" stroke="#4a3520" stroke-width="1.6" />
    <circle cx={b * 0.58} cy={h * 0.84} r={h * 0.08} fill="#e5be54" stroke="#5a3e14" stroke-width="1.4" />
    <path d="M{b * 0.34} {h * 0.84} Q {b * 0.48} {h * 0.7} {b * 0.66} {h * 0.72}" fill="none" stroke="#6b4428" stroke-width="1.8" stroke-linecap="round" />
    <path d="M{b * 0.42} {h * 0.77} Q {b * 0.54} {h * 0.64} {b * 0.66} {h * 0.72} Q {b * 0.54} {h * 0.78} {b * 0.42} {h * 0.77} Z" fill="#d99464" stroke="#5a3820" stroke-width="1.2" />
    {#if r.groesse >= 2}
      <!-- Größe 2 (mittel): Bergkristall, Muschel, weitere Münzen und Schale -->
      <polygon points="{b * 0.28},{h * 0.82} {b * 0.34},{h * 0.48} {b * 0.42},{h * 0.56} {b * 0.41},{h * 0.82}" fill="#cfe2ec" stroke="#4a3520" stroke-width="1.5" />
      <path d="M{b * 0.6} {h * 0.82} Q {b * 0.72} {h * 0.64} {b * 0.8} {h * 0.82} Z" fill="#e6cfa8" stroke="#5a3e14" stroke-width="1.4" />
      <circle cx={b * 0.51} cy={h * 0.87} r={h * 0.07} fill="#d4a63a" stroke="#5a3e14" stroke-width="1.3" />
      <circle cx={b * 0.67} cy={h * 0.85} r={h * 0.065} fill="#e8c866" stroke="#5a3e14" stroke-width="1.3" />
    {/if}
    {#if r.groesse >= 3}
      <!-- Größe 3 (groß): kleine Schatzschatulle, zweiter Kristall, Goldring und Funkeln -->
      <rect x={b * 0.48} y={h * 0.46} width={b * 0.28} height={h * 0.28} rx="3" fill="#9a6434" stroke="#4a2e16" stroke-width="1.6" />
      <path d="M{b * 0.47} {h * 0.53} H {b * 0.77}" stroke="#e2b84c" stroke-width="2.2" />
      <rect x={b * 0.59} y={h * 0.51} width={b * 0.06} height={h * 0.08} fill="#e8c866" stroke="#5a3e14" stroke-width="1.2" />
      <polygon points="{b * 0.2},{h * 0.83} {b * 0.25},{h * 0.58} {b * 0.31},{h * 0.66} {b * 0.3},{h * 0.83}" fill="#b7d4e4" stroke="#4a3520" stroke-width="1.4" />
      <circle cx={b * 0.38} cy={h * 0.7} r={h * 0.065} fill="none" stroke="#e5be54" stroke-width="2.4" />
    {/if}
  {/if}
</svg>

<style>
  svg {
    display: block;
    overflow: visible;
  }
  text {
    font-family: var(--schrift-titel);
  }
  .kreide {
    font-family: var(--schrift-text);
  }
  .flammen {
    animation: flackern 1.3s ease-in-out infinite alternate;
  }
  @keyframes flackern {
    0% {
      transform: scaleY(1) scaleX(1);
    }
    40% {
      transform: scaleY(1.06) scaleX(0.97);
    }
    100% {
      transform: scaleY(0.95) scaleX(1.02);
    }
  }
  .quecksilber {
    transition: y 0.6s ease, height 0.6s ease;
  }
</style>
