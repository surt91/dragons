<!--
  Wochenbericht: modaler Dialog nach „Woche beenden“ mit Ereignissen und Finanzen.
  Nativer <dialog>: Fokus bleibt im Dialog, Esc schließt.
-->
<script lang="ts">
  import type { EreignisArt } from '@drachen/kern';
  import Piktogramm from './Piktogramm.svelte';
  import { spiel } from '../spiel.svelte.ts';
  import { link } from '../navigation.svelte.ts';
  import { formatGold, jahreszeitName } from '../texte.ts';

  let dialog = $state<HTMLDialogElement | null>(null);

  $effect(() => {
    if (!dialog) return;
    if (spiel.berichtOffen && !dialog.open) dialog.showModal();
    if (!spiel.berichtOffen && dialog.open) dialog.close();
  });

  const SYMBOL: Record<EreignisArt, string> = {
    schlupf: 'ei', taubesEi: 'ei', phasenwechsel: 'drache', jahreszeit: 'kalender', neuesJahr: 'kalender',
    markt: 'waage', wettbewerb: 'pokal', warnung: 'warnung', mangel: 'warnung', insolvenz: 'warnung',
    notizbuch: 'buch', kosten: 'muenze', eiVerfallen: 'ei', tagewerk: 'drache', entdeckung: 'buch', bindung: 'drache',
    abschied: 'drache',
  };
  const WICHTIG: ReadonlySet<EreignisArt> = new Set(['warnung', 'mangel', 'insolvenz']);

  const b = $derived(spiel.bericht);
  const posten = $derived(
    b
      ? [
          ['Futter', b.finanzen.futter],
          ['Unterhalt', b.finanzen.unterhalt],
          ['Personal', b.finanzen.personal],
          ['Notunterbringung', b.finanzen.notunterbringung],
          ['Verbandsgebühr', b.finanzen.verbandsgebuehr],
        ].filter(([, betrag]) => (betrag as number) > 0) as [string, number][]
      : [],
  );
</script>

<dialog bind:this={dialog} class="bericht" aria-labelledby="bericht-titel" onclose={() => (spiel.berichtOffen = false)}>
  {#if b}
    <div class="blatt pergament inhalt">
      <h2 id="bericht-titel" class="zier">Wochenbericht</h2>
      <p class="leise">Jahr {b.jahr}, Woche {b.wocheImJahr} ({jahreszeitName(b.jahreszeit)}) ist vorbei.</p>

      <section aria-labelledby="ereignisse-titel">
        <h3 id="ereignisse-titel">Ereignisse</h3>
        {#if b.ereignisse.length === 0}
          <p class="leise">Eine ruhige Woche im Gestüt.</p>
        {:else}
          <ul class="ereignisse">
            {#each b.ereignisse as e, i (i)}
              <li class:wichtig={WICHTIG.has(e.art)}>
                <Piktogramm name={SYMBOL[e.art] ?? 'info'} />
                <span>
                  {#if WICHTIG.has(e.art)}<strong>Achtung:</strong>{/if}
                  {e.text}
                  {#if e.drachenId}
                    <a href={link('drache', e.drachenId)} onclick={() => (spiel.berichtOffen = false)}>ansehen</a>
                  {/if}
                </span>
              </li>
            {/each}
          </ul>
        {/if}
      </section>

      <section aria-labelledby="finanzen-titel">
        <h3 id="finanzen-titel">Finanzen</h3>
        <table class="finanzen">
          <tbody>
            {#each posten as [name, betrag] (name)}
              <tr><th scope="row">{name}</th><td class="ziffern">− {formatGold(betrag)}</td></tr>
            {/each}
            <tr class="summe"><th scope="row">Ausgaben gesamt</th><td class="ziffern">− {formatGold(b.finanzen.ausgaben)}</td></tr>
            <tr class="summe"><th scope="row">Kontostand</th><td class="ziffern">{formatGold(b.finanzen.kontostand)}</td></tr>
          </tbody>
        </table>
      </section>

      <form method="dialog" class="reihe">
        <button class="knopf" type="submit">Weiter</button>
      </form>
    </div>
  {/if}
</dialog>

<style>
  .bericht {
    padding: 0;
    border: 0;
    background: transparent;
    width: min(40rem, calc(100vw - 2rem));
    max-height: calc(100vh - 2rem);
  }
  .bericht::backdrop {
    background: rgb(42 31 22 / 0.45);
  }
  .inhalt {
    display: grid;
    gap: var(--a3);
  }
  h2,
  h3 {
    margin: 0;
  }
  h3 {
    font-size: var(--groesse-gross);
    margin-bottom: var(--a2);
  }
  .ereignisse {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--a2);
  }
  .ereignisse li {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--a2);
    align-items: start;
  }
  .ereignisse li.wichtig {
    color: var(--fehler);
  }
  .ereignisse :global(svg) {
    margin-top: 0.2rem;
  }
  .finanzen {
    width: 100%;
    border-collapse: collapse;
  }
  .finanzen th {
    text-align: left;
    font-weight: 500;
    color: var(--tinte-leise);
  }
  .finanzen td {
    text-align: right;
  }
  .finanzen th,
  .finanzen td {
    padding: 0.25rem 0;
    border-bottom: 1px solid rgb(110 80 40 / 0.18);
  }
  .finanzen .summe th,
  .finanzen .summe td {
    font-weight: 700;
    color: var(--tinte);
  }
</style>
