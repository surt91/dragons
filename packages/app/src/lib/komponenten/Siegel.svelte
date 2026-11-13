<!--
  Wachssiegel mit Bändern (Urkunden, Briefe): gezackter Wachsrand, geprägter Ring und ein Drachenkopf im Profil als
  Prägung. Reine Zierde ohne Text; die Farbe folgt dem Anlass (rot: Verband und Festkomitee, gold: Ehrung).
-->
<script lang="ts">
  let { groesse = '5rem', farbe = 'rot', baender = true }: { groesse?: string; farbe?: 'rot' | 'gold'; baender?: boolean } = $props();
  /** Unregelmäßig gewellter Rand wie von gedrücktem Wachs. */
  const rand = Array.from({ length: 36 }, (_, i) => {
    const w = (i / 36) * Math.PI * 2;
    const r = 43 + 3.2 * Math.sin(w * 7 + 0.6) + 1.8 * Math.sin(w * 3 + 2.1);
    return `${i === 0 ? 'M' : 'L'}${(50 + r * Math.cos(w)).toFixed(1)} ${(46 + r * Math.sin(w)).toFixed(1)}`;
  }).join(' ') + ' Z';
  const TON = { rot: ['#e2584a', '#9c2014', '#5e0e08'], gold: ['#f4d67a', '#c08a20', '#7a5714'] } as const;
  const t = $derived(TON[farbe]);
  const kennung = $props.id();
</script>

<svg class="siegel" viewBox="0 0 100 130" style:width={groesse} aria-hidden="true">
  <defs>
    <radialGradient id="wachs-{kennung}" cx="36%" cy="30%" r="80%">
      <stop offset="0" stop-color={t[0]} /><stop offset="0.6" stop-color={t[1]} /><stop offset="1" stop-color={t[2]} />
    </radialGradient>
  </defs>
  {#if baender}
    <path d="M34 70 L22 126 L34 118 L44 128 L50 74 Z" fill="#27457a" stroke="#16284a" stroke-width="1" />
    <path d="M66 70 L80 124 L67 118 L58 129 L50 74 Z" fill="#a8401c" stroke="#5e1c08" stroke-width="1" />
  {/if}
  <path d={rand} fill="url(#wachs-{kennung})" stroke={t[2]} stroke-width="1" />
  <circle cx="50" cy="46" r="31" fill="none" stroke={t[2]} stroke-opacity="0.55" stroke-width="2.4" />
  <circle cx="50" cy="46" r="31" fill="none" stroke={t[0]} stroke-opacity="0.5" stroke-width="0.9" transform="translate(-0.8 -0.8)" />
  <!-- Drachenkopf im Profil, als Prägung: dunkle Kante unten rechts, helle oben links -->
  {#each [[0.9, 0.9, t[2], 0.75], [-0.7, -0.7, t[0], 0.6]] as [dx, dy, ton, deck], i (i)}
    <path transform="translate({dx} {dy})" fill="none" stroke={ton as string} stroke-opacity={deck} stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"
      d="M38 62 C36 52 38 44 45 39 L40 27 L51 35 C58 33 66 36 70 43 L74 51 L66 53 L61 49 M66 53 C62 58 56 59 51 57 C50 62 46 66 40 67 M57 42 l2.5 1.5" />
  {/each}
</svg>

<style>
  .siegel {
    display: block;
    height: auto;
    filter: drop-shadow(0 2px 3px rgb(40 10 0 / 0.45));
  }
</style>
