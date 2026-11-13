<!--
  Urkundenblatt: Zierrahmen mit Eckstücken, große Überschrift, mittig gesetzter Text und Wachssiegel mit Bändern.
  Für Sieger- und Ehrenurkunden in der Post und für anerkannte Farbschläge.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Siegel from './Siegel.svelte';

  let { titel = 'Urkunde', aussteller, farbe = 'rot', children }: { titel?: string; aussteller?: string; farbe?: 'rot' | 'gold'; children: Snippet } = $props();
</script>

<div class="urkunde" role="group" aria-label={titel}>
  {#each ['ol', 'or', 'ul', 'ur'] as ecke (ecke)}
    <svg class="ecke {ecke}" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M2 38 V10 C2 5 5 2 10 2 H38 M8 38 V14 C8 10 10 8 14 8 H38 M2 2 m6 6 c6 0 10 4 10 10 c0 -6 4 -10 10 -10 c-6 0 -10 -4 -10 -10 c0 6 -4 10 -10 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
    </svg>
  {/each}
  <p class="ueberschrift">{titel}</p>
  {#if aussteller}<p class="aussteller">{aussteller}</p>{/if}
  <div class="schmuck" aria-hidden="true"></div>
  <div class="inhalt">{@render children()}</div>
  <div class="siegelplatz"><Siegel {farbe} groesse="5.2rem" /></div>
</div>

<style>
  .urkunde {
    position: relative;
    margin: 0.4rem auto 0.8rem;
    padding: 1.6rem 2.6rem 1.2rem;
    max-width: 38rem;
    text-align: center;
    color: var(--tinte);
    background: radial-gradient(ellipse at 50% 30%, #fffaea, #f6e9c6 75%, #ecdcb0);
    border: 2px solid var(--gold-tief);
    outline: 1px solid rgb(122 87 20 / 0.55);
    outline-offset: -9px;
    box-shadow: inset 0 0 0 5px #f8edcd, inset 0 0 30px rgb(150 110 50 / 0.25), 0 3px 10px rgb(60 30 0 / 0.3);
    font-family: var(--schrift-titel);
  }
  .ecke {
    position: absolute;
    width: 2.6rem;
    height: 2.6rem;
    color: var(--gold-tief);
  }
  .ecke.ol { left: 12px; top: 12px; }
  .ecke.or { right: 12px; top: 12px; transform: scaleX(-1); }
  .ecke.ul { left: 12px; bottom: 12px; transform: scaleY(-1); }
  .ecke.ur { right: 12px; bottom: 12px; transform: scale(-1); }
  .ueberschrift {
    margin: 0;
    font-size: 2.3rem;
    font-weight: 700;
    line-height: 1.1;
    font-variant: small-caps;
    letter-spacing: 0.12em;
    color: var(--glut-tief);
  }
  .aussteller {
    margin: 0.2rem 0 0;
    font-size: 0.95rem;
    font-style: italic;
    color: var(--gold-tief);
  }
  .schmuck {
    width: 9rem;
    height: 0.7rem;
    margin: 0.5rem auto 0.7rem;
    background:
      radial-gradient(circle, var(--gold-tief) 0 0.17rem, transparent 0.2rem) center / 0.7rem 0.7rem no-repeat,
      linear-gradient(var(--gold-tief), var(--gold-tief)) left center / 3.6rem 1px no-repeat,
      linear-gradient(var(--gold-tief), var(--gold-tief)) right center / 3.6rem 1px no-repeat;
  }
  .inhalt :global(p) {
    margin: 0.35rem auto;
    max-width: 46ch;
  }
  .inhalt :global(.gross) {
    font-size: 1.5rem;
    font-weight: 700;
  }
  .siegelplatz {
    display: grid;
    justify-items: center;
    margin-top: 0.6rem;
  }
</style>
