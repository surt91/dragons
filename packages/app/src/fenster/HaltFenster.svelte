<!--
  Halt (nach „Weiter“, Hinweis in der Leiste, Taste A): warum die Zeit angehalten hat – die Anlässe des Halts (wichtigste
  zuerst, je mit einem Knopf an den richtigen Ort) und der Bericht über den Zeitraum seit dem letzten Halt
  (Ereignisse je Woche, Ausgaben). Der Brief über den Zeitraum zählt damit als gelesen.
-->
<script lang="ts">
  import { type EreignisArt, type HaltArt, haltInfo, kalender, markiereGelesen, preiseAmFesttag } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { haltZiel, istOffen, zusammengefasst } from '../lib/halte.ts';
  import { formatGold, jahreszeitName } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const info = $derived(haltInfo(s));
  /** Die Eier eines Geleges stehen in einer Zeile: Ihr Fenster zeigt ohnehin alle nebeneinander. */
  const anlaesse = $derived(zusammengefasst(info.halte, (h) => (h.art === 'gelege' ? `${h.text} ${h.dringend} ${istOffen(h)}` : h.schluessel)));
  /** Steht genau eine Entscheidung an, ist sie die Haupthandlung; bei mehreren hat keine den Vorrang. */
  const eineOffen = $derived(anlaesse.filter((a) => istOffen(a.erstes)).length === 1);
  const datum = $derived(kalender(s.woche));
  /** Bericht dieses Halts: aus „Weiter“ (bis zur aktuellen Woche), sonst nichts (nach dem Laden steht er im Brief). */
  const bericht = $derived(spiel.bericht && spiel.bericht.bis === s.woche ? spiel.bericht : null);
  const brief = $derived(bericht?.briefId ? s.post.find((b) => b.id === bericht.briefId) : s.post.findLast((b) => b.art === 'zeitraum' && b.woche === s.woche));
  /** Ereignisse: mit Halt der ganze Zeitraum, beim Einzelschritt ohne Halt nur diese Woche. */
  const ereignisse = $derived.by(() => {
    if (!bericht) return [];
    const liste = bericht.briefId ? bericht.ereignisse : bericht.wochenberichte.flatMap((w) => w.ereignisse.map((e) => ({ ...e, woche: w.woche })));
    return zusammengefasst(liste.filter((e) => e.art !== 'jahreszeit'), (e) => `${e.woche} ${e.text}`);
  });
  const mehrereWochen = $derived(new Set(ereignisse.map((e) => e.erstes.woche)).size > 1);
  /** Festtag im Berichtszeitraum mit eigenem Sieg (z. B. vom Personal ohne „Starts austragen“, Spieltest 2, Nr. 24). */
  const preisFesttag = $derived.by((): string | null => {
    if (!bericht) return null;
    const ids = new Set(s.wettbewerb.ergebnisse.filter((e) => e.woche >= bericht.von && e.woche < bericht.bis).map((e) => e.festtag));
    return [...ids].filter((id) => preiseAmFesttag(s, id).length > 0).at(-1) ?? null;
  });

  $effect(() => {
    const b = brief;
    if (b && !b.gelesen) untrack(() => spiel.tue((st) => markiereGelesen(st, b.id)));
  });

  const SYMBOL: Readonly<Record<HaltArt, string>> = {
    festtag: 'pokal', jahreszeit: 'kalender', verpaarung: 'herz', gelege: 'ei', schlupf: 'ei', namenGeben: 'stift',
    kinderstube: 'drache', brief: 'buch', farbschlag: 'farbe',
    warnung: 'warnung', abschied: 'buch', bindungsmoment: 'herzVoll', rueckkehr: 'karte', rivalenBegegnung: 'person', szenario: 'stern',
  };
  const ERGEBNIS_SYMBOL = {
    eiVerfallen: 'ei', jahreszeit: 'kalender', lehrauftrag: 'stern', markt: 'waage',
    schlupf: 'ei', taubesEi: 'ei', eiAbgegeben: 'ei', schlupfbrief: 'buch', wettbewerb: 'pokal', warnung: 'warnung', mangel: 'warnung',
    insolvenz: 'warnung', vorhaben: 'herz', besondererTag: 'stern', bindung: 'herzVoll', abschied: 'buch', kosten: 'muenze',
    entdeckung: 'auge', notizbuch: 'buch', phasenwechsel: 'drache', kinderstube: 'drache', zuchtbuch: 'buch', mutation: 'stern', neuesJahr: 'kalender',
    expedition: 'karte', werkbank: 'stern', blessur: 'warnung', personal: 'stern', auftrag: 'buch', deckdienst: 'herz', besuch: 'person',
  } as const satisfies Readonly<Record<EreignisArt, string>>;
  const wochenText = (n: number) => (n === 1 ? 'einer Woche' : `${n} Wochen`);
  const untertitel = $derived(bericht ? `nach ${wochenText(Math.max(1, bericht.wochen))}` : `${jahreszeitName(datum.jahreszeit)}, Woche ${datum.wocheImJahr}`);
</script>

<Fenster breite="breit" titel={info.halte.length ? 'Halt' : 'Die Zeit läuft'} untertitel="{jahreszeitName(datum.jahreszeit)}, Woche {datum.wocheImJahr}, Jahr {datum.jahr} · {untertitel}" onschliessen={schliessen}>
  {#if info.halte.length > 0}
    <h3 class="erste">Jetzt steht an<Info von="halt" /></h3>
    <ul class="liste-schlicht anlaesse">
      {#each anlaesse as { erstes: h, zahl } (h.schluessel)}
        {@const ziel = haltZiel(s, h)}
        {@const offen = istOffen(h)}
        <li class:offen class:erledigt={h.entscheidung && !offen} data-anlass={offen ? 'offen' : 'erledigt'}>
          <span class="symbol"><Piktogramm name={SYMBOL[h.art]} groesse="1.5rem" /></span>
          <span>
            {h.text}
            <span class="marken klein">
              {#if zahl > 1}<span class="abzeichen" data-zahl={zahl}><Piktogramm name="ei" /> {zahl} Eier</span>{/if}
              {#if h.entscheidung && !offen}<span class="abzeichen moos"><Piktogramm name="haken" /> erledigt</span>
              {:else if h.entscheidung}<span class="abzeichen glut">Entscheidung</span>
              {:else}<span class="abzeichen">Nachricht</span>{/if}
              {#if h.dringend && offen}<span class="abzeichen glut"><Piktogramm name="uhr" /> dringend</span>{/if}
            </span>
          </span>
          <button class="knopf klein" class:leise={!(offen && eineOffen)} type="button" onclick={() => oberflaeche.gehe(ziel)}>{ziel.knopf}</button>
        </li>
      {/each}
    </ul>
  {:else}
    <p>Gerade hält nichts die Zeit an<Info von="weiter" />.</p>
  {/if}

  {#if bericht}
    <h3>{bericht.briefId ? (bericht.wochen > 1 ? `Was in den letzten ${bericht.wochen} Wochen geschah` : 'Was diese Woche geschah') : 'Was diese Woche geschah'}</h3>
    {#if ereignisse.length === 0}
      <p class="leise">Eine ruhige Zeit, nichts Besonderes.</p>
    {:else}
      <ul class="liste-schlicht ereignisse">
        {#each ereignisse as { erstes: e, zahl }, i (i)}
          <li>
            <Piktogramm name={ERGEBNIS_SYMBOL[e.art]} />
            <span>{#if mehrereWochen}<strong class="woche">Woche {kalender(e.woche).wocheImJahr}:</strong> {/if}{e.text}{#if zahl > 1}{' '}<span class="abzeichen">{zahl}-mal</span>{/if}</span>
          </li>
        {/each}
      </ul>
    {/if}
    <p class="reihe klein geld">
      <span class="abzeichen"><Piktogramm name="muenze" /> Ausgaben {formatGold(bericht.finanzen.ausgaben)}</span>
      <span class="abzeichen">Futter {formatGold(bericht.finanzen.futter)} · Unterhalt {formatGold(bericht.finanzen.unterhalt)} · Personal {formatGold(bericht.finanzen.personal)}</span>
      <span class="abzeichen see">In der Truhe {formatGold(s.gestuet.geld)}</span>
    </p>
  {:else if brief}
    <p class="klein leise">Der Bericht liegt in der Post.</p>
  {/if}

  {#snippet fuss()}
    {#if preisFesttag}{@const festtagId = preisFesttag}<button class="knopf leise" type="button" data-zur-preisverleihung onclick={() => oberflaeche.oeffne({ art: 'preisverleihung', anlass: { art: 'festtag', festtagId } })}><Piktogramm name="pokal" /> Preisverleihung</button>{/if}
    {#if brief}<button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'brief', briefId: brief.id })}><Piktogramm name="buch" /> Bericht als Brief</button>{/if}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreszeit' })}><Piktogramm name="kalender" /> Plan der Jahreszeit</button>
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .erste {
    margin-top: 0;
  }
  .anlaesse li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.8rem;
    align-items: center;
    padding: 0.5rem 0.7rem;
    border-radius: 2px;
    background: rgb(255 250 238 / 0.4);
    border: 1px solid rgb(110 80 40 / 0.2);
  }
  .anlaesse li.offen {
    background: rgb(248 232 190 / 0.8);
    border-color: var(--rand-rot);
  }
  .anlaesse li.erledigt {
    opacity: 0.8;
  }
  .marken {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    margin-left: 0.4rem;
    vertical-align: middle;
  }
  .symbol {
    color: var(--glut-tief);
  }
  .ereignisse {
    gap: 0.25rem;
  }
  .ereignisse li {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.5rem;
    align-items: start;
  }
  .ereignisse :global(svg) {
    margin-top: 0.15rem;
    color: var(--tinte-leise);
  }
  .woche {
    font-weight: 600;
    color: var(--tinte-leise);
  }
  .geld {
    margin-top: 0.8rem;
  }
</style>
