<!--
  Plan der Jahreszeit (Wandkalender, Schiefertafel, Leiste, Taste J; öffnet sich beim Halt zu Beginn jeder Jahreszeit):
  Rückblick auf das vorige Vorhaben, die Wahl des neuen (ADR 0062: zwei feste, zwei der Jahreszeit, meist mit einem
  Drachen) und die besonderen Tage. „Ausflug …“ und „Technik …“ führen je Drache gleich zur Wahl; ein begonnener Ausflug
  wird hier fortgesetzt. In der Woche der Wahl lässt sie sich noch ändern. Regeln, Gründe und Texte: `jahreszeitplan`.
  Haken: `data-vorhaben` (Karte), `data-vorhaben-gewaehlt`, `data-vorhaben-drache`, `data-plan-drache`.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import {
    type BesondererTagArt, type VorhabenAngebot, type VorhabenId, bindungsstufeDef, eigeneDrachen, jahreszeitplan, kalender, laufenderAusflug,
    lebensphase, moeglicheTage, waehleVorhaben,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import type { FensterAuftrag } from '../lib/fenster.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { jahreszeitName, phaseName } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const plan = $derived(jahreszeitplan(s));
  const datum = $derived(kalender(s.woche));
  const tage = $derived(plan.besondereTage);
  const drachen = $derived(eigeneDrachen(s).map((d) => ({ d, tage: moeglicheTage(s, d.id) })));
  /** Drache, dessen begonnener Ausflug noch auf eine Wahl wartet. */
  const unterwegs = $derived(laufenderAusflug(s)?.drachenId);
  const eierImNest = $derived(Object.values(s.eier).filter((e) => e.zustand === 'nest'));
  const restWochen = $derived(tage.letzteWoche - s.woche + 1);

  let aendern = $state(false);
  let auswahl = $state<VorhabenId | null>(null);
  let ziel = $state<string | null>(null);
  let drachenwahl: HTMLElement | undefined = $state();
  const zeigtWahl = $derived(plan.vorhaben === null || (aendern && plan.festGrund === null));
  const gewaehlt = $derived(plan.angebot.find((a) => a.id === auswahl) ?? null);
  /** Warum sich die Auswahl noch nicht vornehmen lässt. */
  const fehlt = $derived(!gewaehlt ? 'Wähle ein Vorhaben.' : gewaehlt.kandidaten.length > 0 && !ziel ? 'Wähle einen Drachen.' : null);

  /** Symbol je Vorhaben. */
  const SYMBOL: Readonly<Record<VorhabenId, string>> = {
    kennenlernen: 'auge', wanderzeit: 'karte', jungenzeit: 'ei', fruehjahrsputz: 'stall', badetage: 'herz', flugsommer: 'fluegel',
    grosseSchau: 'pokal', spurensuche: 'schatz', feuergeschichten: 'buch', winterbesuch: 'person',
  };

  function waehle(a: VorhabenAngebot): void {
    if (a.grund !== null || auswahl === a.id) return;
    auswahl = a.id;
    const frei = a.kandidaten.filter((k) => k.grund === null);
    ziel = frei.length === 1 ? frei[0]!.drachenId : null;
    // In niedrigen Fenstern liegt die Wahl des Drachen sonst unter dem Rand
    void tick().then(() => drachenwahl?.scrollIntoView({ block: 'nearest' }));
  }

  function vornehmen(): void {
    if (!gewaehlt || fehlt) return;
    const { id } = gewaehlt;
    const mit = ziel;
    const drache = gewaehlt.kandidaten.find((k) => k.drachenId === mit);
    const was = `${gewaehlt.name}${drache ? ` mit ${drache.name}` : ''}`;
    if (spiel.tue((st) => waehleVorhaben(st, id, mit), `Dein Vorhaben für den ${jahreszeitName(plan.jahreszeit)}: ${was}.`)) schliessen();
  }

  /** Knopf je Art des besonderen Tags; `fortsetzen` heißt er, solange dieser Drache damit unterwegs ist. */
  const TAG_KNOPF = {
    ausflug: { text: 'Ausflug …', fortsetzen: 'Fortsetzen', zeichen: 'fluegel', fenster: (drachenId) => ({ art: 'ausflug', drachenId }) },
    technik: { text: 'Technik …', fortsetzen: null, zeichen: 'blitz', fenster: (drachenId) => ({ art: 'technik', drachenId }) },
  } as const satisfies Readonly<Record<BesondererTagArt, { text: string; fortsetzen: string | null; zeichen: string; fenster: (drachenId: string) => FensterAuftrag }>>;
</script>

<Fenster breite="breit" titel="Plan der Jahreszeit" untertitel="{jahreszeitName(plan.jahreszeit)}, Jahr {datum.jahr}" onschliessen={schliessen}>
  {#if plan.rueckblick}
    {@const brief = plan.rueckblick}
    <p class="rueckblick" data-rueckblick>
      <Piktogramm name="brief" /> <span><strong>{brief.betreff}</strong></span>
      <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'brief', briefId: brief.id })}>Brief lesen</button>
    </p>
  {/if}

  <h3 class="erste">Vorhaben<Info von="vorhaben" /></h3>
  {#if plan.entfallen}<p class="klein"><Piktogramm name="warnung" /> {plan.entfallen.grund} Du kannst dir etwas Neues vornehmen.</p>{/if}

  {#if zeigtWahl}
    <ul class="vorhaben" aria-label="Vorhaben zur Wahl">
      {#each plan.angebot as a (a.id)}
        <li>
          <button
            class="karte" class:gewaehlt={auswahl === a.id} type="button" aria-pressed={auswahl === a.id} aria-disabled={a.grund !== null}
            data-vorhaben={a.id} onclick={() => waehle(a)}
          >
            <span class="symbol"><Piktogramm name={auswahl === a.id ? 'haken' : SYMBOL[a.id]} groesse="1.6rem" /></span>
            <span class="inhalt">
              <strong>{a.name}</strong>
              <span class="klein">{a.beschreibung}</span>
              {#if a.grund}<span class="klein leise">⚠&#xFE0E; {a.grund}</span>{/if}
            </span>
          </button>
        </li>
      {/each}
    </ul>
    {#if plan.angebot.some((a) => a.kandidaten.length > 0)}
      <p class="mit-wem" id="mit-wem">{gewaehlt ? `${gewaehlt.name}: mit wem?` : 'Mit wem?'}</p>
      <div class="drachenwahl">
        <!-- Unsichtbar hält jede mögliche Wahl ihren Platz frei: Sonst wüchse das Fenster beim Wählen, und die Karten sprängen -->
        {#each plan.angebot as a (a.id)}
          <div class="kandidaten platzhalter" aria-hidden="true">
            {#each a.kandidaten as k (k.drachenId)}<span class="kandidat"><span class="kopfplatz"></span><span><Piktogramm name="haken" /> {k.name}{#if k.gern}<br /><span class="klein"><Piktogramm name="herz" /> tut das gern</span>{/if}</span></span>{/each}
          </div>
        {/each}
        {#if gewaehlt && gewaehlt.kandidaten.length > 0}
          <div class="kandidaten" bind:this={drachenwahl} role="group" aria-labelledby="mit-wem">
            {#each gewaehlt.kandidaten as k (k.drachenId)}
              <button
                class="kandidat" class:gewaehlt={ziel === k.drachenId} type="button" aria-pressed={ziel === k.drachenId} disabled={k.grund !== null}
                title={k.grund ?? undefined} data-vorhaben-drache={k.drachenId} onclick={() => (ziel = k.drachenId)}
              >
                <DrachenKopf aussehen={drachenAussehen(s, k.drachenId)} groesse={40} gedaempft={k.grund !== null} />
                <span>{#if ziel === k.drachenId}<Piktogramm name="haken" /> {/if}{k.name}{#if k.gern}<br /><span class="klein"><Piktogramm name="herz" /> tut das gern</span>{/if}</span>
              </button>
            {/each}
          </div>
        {:else}
          <p class="leise">{gewaehlt ? 'Dafür brauchst du keinen Drachen.' : 'Wähle zuerst ein Vorhaben.'}</p>
        {/if}
      </div>
    {/if}
  {:else if plan.vorhaben}
    {@const v = plan.vorhaben}
    <div class="karte gewaehlt fest" data-vorhaben-gewaehlt={v.id}>
      {#if v.ziel}<DrachenKopf aussehen={drachenAussehen(s, v.ziel)} groesse={56} />{:else}<span class="symbol"><Piktogramm name={SYMBOL[v.id]} groesse="1.6rem" /></span>{/if}
      <span class="inhalt">
        <strong>{v.name}{v.zielName ? ` mit ${v.zielName}` : ''}</strong>
        <span class="klein">{v.beschreibung}</span>
      </span>
      {#if plan.festGrund === null}<button class="knopf leise klein" type="button" onclick={() => (aendern = true)}>Ändern</button>{/if}
    </div>
  {/if}

  <h3><Piktogramm name="stern" /> Besondere Tage<Info von="besondererTag" /></h3>
  <p>
    Noch <strong>{tage.uebrig} von {tage.gesamt}</strong>,
    {restWochen <= 1 ? 'nur noch diese Woche.' : `gültig bis Woche ${kalender(tage.letzteWoche).wocheImJahr}.`}
  </p>
  <table class="tabelle verteilung">
    <tbody>
      {#each drachen as { d, tage: moeglich } (d.id)}
        <tr data-plan-drache={d.id}>
          <th scope="row">
            {kurzname(d)}
            <span class="klein leise meta">{d.status === 'ruhestand' ? 'Ruhestand' : phaseName(lebensphase(d, s.woche))}{d.kinderstube ? ' · Kinderstube' : ''} · {bindungsstufeDef(d.bindung).name}</span>
          </th>
          <td>
            <span class="tagesknoepfe">
              {#each moeglich as t (t.art)}
                {@const knopf = TAG_KNOPF[t.art]}
                {@const fortsetzen = unterwegs === d.id ? knopf.fortsetzen : null}
                <Aktionsknopf art="leise klein" grund={fortsetzen ? null : t.grund} onclick={() => oberflaeche.oeffne(knopf.fenster(d.id))}>
                  <Piktogramm name={knopf.zeichen} /> {fortsetzen ?? knopf.text}
                </Aktionsknopf>
              {/each}
            </span>
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
  {#if tage.genutzt.length > 0}
    <ul class="klein">{#each tage.genutzt as t, i (i)}<li>Woche {kalender(t.woche).wocheImJahr}: {t.text}</li>{/each}</ul>
  {/if}
  {#if eierImNest.length > 0}
    <p class="reihe klein">
      {#each eierImNest as e (e.id)}
        <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'ei', eiId: e.id })}><Piktogramm name="ei" /> Ei von {s.drachen[e.mutter]?.rufname ?? '?'}</button>
      {/each}
    </p>
  {/if}

  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'plaene' })}><Piktogramm name="futter" /> Futterpläne</button>
    {#if zeigtWahl}
      <button class="knopf leise" type="button" onclick={schliessen}>Später</button>
      <Aktionsknopf grund={fehlt} onclick={vornehmen}><Piktogramm name="haken" /> Vornehmen</Aktionsknopf>
    {:else}
      <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
    {/if}
  {/snippet}
</Fenster>

<style>
  .rueckblick {
    display: flex;
    gap: 0.6rem;
    align-items: center;
    margin: 0 0 0.8rem;
  }
  .vorhaben {
    list-style: none;
    margin: 0.6rem 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
    gap: 0.6rem;
  }
  .vorhaben li {
    display: grid;
  }
  .karte {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.8rem;
    align-items: center;
    padding: 0.6rem 0.8rem;
    border: 2px solid var(--tinte-leise);
    border-radius: 2px;
    background: rgb(255 250 238 / 0.4);
    color: inherit;
    font: inherit;
    text-align: left;
  }
  button.karte,
  .kandidat {
    cursor: var(--zeiger-benutzen);
  }
  button.karte:not([aria-disabled='true']):hover,
  .kandidat:not(:disabled):hover {
    border-color: var(--rote-tinte);
  }
  .karte[aria-disabled='true'] {
    border-style: dashed;
    cursor: var(--zeiger-gesperrt);
  }
  .karte.gewaehlt,
  .kandidat.gewaehlt {
    border-color: var(--rote-tinte);
    background: rgb(248 232 190 / 0.85);
  }
  .karte.fest {
    margin: 0.6rem 0;
  }
  .symbol {
    color: var(--glut-tief);
  }
  .inhalt {
    display: grid;
    gap: 0.15rem;
  }
  .mit-wem {
    margin: 0.8rem 0 0.4rem;
    font-weight: 700;
  }
  .drachenwahl {
    display: grid;
  }
  .drachenwahl > * {
    grid-area: 1 / 1;
    align-self: start;
    margin: 0;
  }
  .platzhalter {
    visibility: hidden;
  }
  .kopfplatz {
    width: 40px;
    height: 40px;
  }
  .kandidaten {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .kandidat {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    padding: 0.3rem 0.7rem 0.3rem 0.3rem;
    border: 2px solid var(--tinte-leise);
    border-radius: 2px;
    background: rgb(255 250 238 / 0.4);
    color: inherit;
    font: inherit;
    text-align: left;
  }
  .kandidat:disabled {
    border-style: dashed;
    color: var(--tinte-leise);
    cursor: var(--zeiger-gesperrt);
  }
  .verteilung th[scope='row'] {
    font-weight: 700;
  }
  .meta {
    display: block;
    font-weight: 400;
  }
  .verteilung td {
    vertical-align: middle;
  }
  .tagesknoepfe {
    display: inline-flex;
    gap: 0.45rem;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  h3.erste {
    margin-top: 0;
  }
</style>
