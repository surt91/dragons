<!--
  Zuchtbuch (Kontor, Buch auf dem Schreibtisch; auch Archivregal im Labor und Verbandshaus): die eigene Linie als
  aufgeschlagenes Buch. Linke Seite: Stammbaum nach Generationen (Porträts, Wohnort, Eintrag, Inzucht) oder die zwölf
  Plätze des Zuchtbuchs mit den Tieren bei Haltern, die sich eintragen lassen. Rechte Seite: das gewählte Tier – was
  der Spieler über es weiß (`zuchtbuch`, `sichtbareInfo`), drei Generationen Abstammung, Kinder, Verwandte, Inzucht,
  Eintragen und Austragen (mit dem Eintrag, der bei vollem Buch weicht). Wählt man ein Tier, nennen die übrigen
  Karten ihre Verwandtschaft dazu (Wort und Zahl, nicht nur Farbe). Ersetzt das frühere Stammbaum-Fenster.
-->
<script lang="ts">
  import {
    HALTER, type LinienEintrag, type LocusId, RUECKDECKUNG, ZUCHTBUCH, freieZuchtbuchPlaetze, pruefeAustragung, sichtbareInfo,
    trageAusZuchtbuch, zuchtbuch, zuchtnotizbuch,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import EintragTeil from './EintragTeil.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import GeneListe from '../lib/komponenten/GeneListe.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import type { ZuchtbuchReiter } from '../lib/fenster.ts';
  import { drachenAussehen } from '../raeume/hilfen.ts';
  import {
    beziehung, generationText, inzuchtEinesKindes, inzuchtStufe, kinderVon, nachGeneration, ortText, rueckdeckungenUebrig,
  } from '../lib/zucht.ts';
  import {
    alterText, attributName, datumText, formatAnteil, geschlechtText, geschlechtZeichen, krankheitName, traegerText,
    zertifikatText,
  } from '../lib/texte.ts';

  interface Props {
    drachenId?: string;
    reiter?: ZuchtbuchReiter;
    schliessen: () => void;
  }

  let { drachenId, reiter: startReiter, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const linie = $derived(zuchtbuch(s));
  const nach = $derived(new Map(linie.map((e) => [e.id, e])));
  const anfang = (): { reiter: ZuchtbuchReiter; wahl: string | null } => ({ reiter: startReiter ?? 'stammbaum', wahl: drachenId ?? null });
  let reiter = $state<ZuchtbuchReiter>(anfang().reiter);
  let wahl = $state<string | null>(anfang().wahl);
  let verabschiedeteZeigen = $state(true);
  let austragenFragen = $state(false);

  const eingetragene = $derived(s.zucht.zuchtbuch.map((id) => nach.get(id)).filter((e): e is LinienEintrag => e !== undefined));
  const kandidaten = $derived(linie.filter((e) => e.ort === 'halter' && e.lebt && !e.eingetragen && e.herkunft === 'zucht'));
  const generationen = $derived(nachGeneration(linie.filter((e) => verabschiedeteZeigen || e.lebt)));
  const sel = $derived(wahl ? nach.get(wahl) : undefined);
  const notizbuch = $derived(zuchtnotizbuch(s));
  const info = $derived(wahl && s.drachen[wahl] ? sichtbareInfo(s, wahl, notizbuch) : undefined);
  const kinder = $derived(sel ? kinderVon(linie, sel.id) : []);
  const gene = $derived(info ? (Object.entries(info.genotyp) as [LocusId, (typeof info.genotyp)[string]][]) : []);
  const halterProfil = $derived(sel?.halter ? HALTER.find((h) => h.id === sel.halter!.id) : undefined);
  const lebende = $derived(linie.filter((e) => e.lebt));
  const mittlereInzucht = $derived(lebende.length ? lebende.reduce((a, e) => a + e.inzucht, 0) / lebende.length : 0);

  function waehle(id: string): void {
    wahl = wahl === id ? null : id;
    austragenFragen = false;
  }

  /** Verwandtschaft eines Eintrags zum gewählten Tier: Wort und – bei möglichen Partnern – die Inzucht eines Kindes. */
  function verwandt(e: LinienEintrag): { wort: string | null; kind: number | null } {
    if (!sel || e.id === sel.id) return { wort: null, kind: null };
    const wort = beziehung(linie, sel.id, e.id);
    let kind: number | null = null;
    if (e.lebt && sel.lebt && e.geschlecht !== sel.geschlecht) {
      const [m, v] = sel.geschlecht === 'weiblich' ? [sel.id, e.id] : [e.id, sel.id];
      const f = inzuchtEinesKindes(s, m, v);
      if (f > 0.001 || wort) kind = f;
    }
    return { wort, kind };
  }

  function austragen(): void {
    if (!sel) return;
    const name = sel.rufname;
    const id = sel.id;
    austragenFragen = false;
    spiel.tue((st) => trageAusZuchtbuch(st, id), `${name} ist aus dem Zuchtbuch ausgetragen.`);
  }

  const ROLLE_GROSS = ['Mutter der Mutter', 'Vater der Mutter', 'Mutter des Vaters', 'Vater des Vaters'] as const;
  const plaetze = $derived(Array.from({ length: ZUCHTBUCH.plaetze }, (_, i) => eingetragene[i] ?? null));
</script>

{#snippet karte(e: LinienEintrag)}
  {@const v = verwandt(e)}
  {@const o = ortText(e)}
  {@const iz = inzuchtStufe(e.inzucht)}
  <button type="button" class="karte" class:gewaehlt={e.id === wahl} class:verwandt={v.wort !== null} class:fort={!e.lebt} aria-pressed={e.id === wahl} onclick={() => waehle(e.id)}>
    <DrachenKopf aussehen={e.aussehen} groesse={54} gedaempft={!e.lebt} />
    <span class="karte-text">
      <strong>{e.rufname}</strong>
      <span class="zeile"><span aria-label={geschlechtText(e.geschlecht)}>{geschlechtZeichen(e.geschlecht)}</span> · <Piktogramm name={o.zeichen} groesse="0.95em" /> {o.kurz}</span>
      <span class="marken">
        {#if e.eingetragen}<span class="abzeichen moos"><Piktogramm name="buch" groesse="0.9em" /> Zuchtbuch</span>{/if}
        {#if e.rueckdecker}<span class="abzeichen">Rückdecker</span>{/if}
        {#if iz.stufe !== 'keine'}<span class="abzeichen inzucht {iz.stufe}">Inzucht {formatAnteil(e.inzucht)}</span>{/if}
        {#if v.wort}<span class="abzeichen glut">{v.wort}</span>{/if}
        {#if v.kind !== null}<span class="abzeichen kind" title="Inzucht eines gemeinsamen Kindes mit dem gewählten Tier">Kind: {formatAnteil(v.kind)}</span>{/if}
      </span>
    </span>
  </button>
{/snippet}

<Fenster art="buch" breite="voll" titel="Zuchtbuch" untertitel="Gestüt {s.gestuet.name} · {linie.length} Tiere in der Linie · {eingetragene.length} von {ZUCHTBUCH.plaetze} Plätzen eingetragen" onschliessen={schliessen}>
  <div class="seiten">
    <section class="seite links" aria-label="Linie">
      <div class="reiter" role="tablist" aria-label="Seiten des Zuchtbuchs">
        <button type="button" role="tab" aria-selected={reiter === 'stammbaum'} onclick={() => (reiter = 'stammbaum')}>Stammbaum der Linie</button>
        <button type="button" role="tab" aria-selected={reiter === 'eingetragen'} onclick={() => (reiter = 'eingetragen')}>Zuchtbuch ({eingetragene.length} von {ZUCHTBUCH.plaetze})</button>
      </div>
      {#if reiter === 'stammbaum'}
        <p class="klein leise">Jede Zeile eine Generation, die Gründer oben. Wähle ein Tier: Die übrigen Karten nennen, wie sie mit ihm verwandt sind, und bei möglichen Partnern die Inzucht eines gemeinsamen Kindes.</p>
        <label class="schalter klein"><input type="checkbox" bind:checked={verabschiedeteZeigen} /> <span>Verabschiedete zeigen</span></label>
        {#each generationen as [g, tiere] (g)}
          <h3 class="generation">{generationText(g)} <span class="leise klein">({tiere.length})</span></h3>
          <div class="karten">{#each tiere as e (e.id)}{@render karte(e)}{/each}</div>
        {/each}
      {:else}
        <p class="klein">Zwölf Plätze für Tiere aus eigener Zucht, die bei Haltern leben. Eingetragene zählen für den Farbschlag, eingetragene Männchen können zurückdecken (noch {rueckdeckungenUebrig(s)} von {RUECKDECKUNG.jeJahr} in diesem Jahr, je {RUECKDECKUNG.gebuehr} Gold). Gebühr: {ZUCHTBUCH.gebuehrJeJahr} Gold je Tier und Jahr – zusammen <strong>{eingetragene.length * ZUCHTBUCH.gebuehrJeJahr} Gold</strong> zum Jahresbeginn.</p>
        <ol class="plaetze">
          {#each plaetze as e, i (i)}
            <li>
              {#if e}
                {@render karte(e)}
              {:else}
                <span class="frei">Platz {i + 1} – frei</span>
              {/if}
            </li>
          {/each}
        </ol>
        <h3>Bei Haltern, nicht eingetragen <span class="leise klein">({kandidaten.length})</span></h3>
        {#if kandidaten.length === 0}
          <p class="klein leise">Gerade keines. Eier, die du nicht selbst ausbrütest, und vermittelte Jungtiere leben bei Haltern – ihr Schlupfbrief bietet das Eintragen an.</p>
        {:else}
          <div class="karten">{#each kandidaten as e (e.id)}{@render karte(e)}{/each}</div>
          {#if freieZuchtbuchPlaetze(s) <= 0}<p class="klein leise">Das Buch ist voll: Ein neuer Eintrag löst einen älteren ab (auf der rechten Seite wählbar).</p>{/if}
        {/if}
      {/if}
    </section>

    <section class="seite rechts" aria-label="Gewähltes Tier">
      {#if sel && info}
        {@const o = ortText(sel)}
        {@const iz = inzuchtStufe(sel.inzucht)}
        <div class="kopf" class:fort={!sel.lebt}>
          <DrachenBild aussehen={sel.aussehen} alt={sel.rufname} groesse="klein" />
          <div>
            <h3 class="name">{sel.name}</h3>
            <p class="klein">{sel.art} · {geschlechtZeichen(sel.geschlecht)} {geschlechtText(sel.geschlecht)} · {generationText(sel.generation)} · {sel.kennzeichen}</p>
            <p class="klein"><Piktogramm name={o.zeichen} /> <strong>{o.text}</strong>{#if sel.halter} seit {datumText(sel.halter.seit).split(' · ')[0]}{/if}</p>
            <p class="klein">{sel.lebt ? `Alter: ${alterText(sel.alterWochen)}${sel.zuchtreif ? ', zuchtreif' : ''}` : `verabschiedet ${sel.verabschiedet !== null ? datumText(sel.verabschiedet).split(' · ')[0] : ''} mit ${alterText(sel.alterWochen)}`}</p>
          </div>
        </div>
        {#if halterProfil}<p class="klein leise profil">{halterProfil.name}: {halterProfil.profil}</p>{/if}

        <div class="eintrag-box">
          {#if sel.eingetragen}
            <p class="klein"><Piktogramm name="buch" /> <strong>Im Zuchtbuch eingetragen</strong> – zählt für den Farbschlag{sel.rueckdecker ? `; kann zurückdecken (noch ${rueckdeckungenUebrig(s)} von ${RUECKDECKUNG.jeJahr} in diesem Jahr)` : ''}.</p>
            <div class="reihe">
              {#if sel.rueckdecker}<button class="knopf klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'paarung', vater: sel.id })}><Piktogramm name="herz" /> Rückdeckung planen</button>{/if}
              {#if austragenFragen}
                <span class="klein">Wirklich austragen? Die Gebühr wird nicht erstattet.</span>
                <button class="knopf klein" type="button" onclick={austragen}>Ja, austragen</button>
                <button class="knopf leise klein" type="button" onclick={() => (austragenFragen = false)}>Nein</button>
              {:else}
                <Aktionsknopf art="leise klein" grund={pruefeAustragung(s, sel.id)} onclick={() => (austragenFragen = true)}>Austragen</Aktionsknopf>
              {/if}
            </div>
          {:else if sel.ort === 'halter' && sel.lebt && sel.herkunft === 'zucht'}
            <p class="klein">Nicht eingetragen. Eingetragen zählt {sel.rufname} für den Farbschlag{sel.geschlecht === 'maennlich' ? ' und kann zurückdecken, sobald zuchtreif' : ''}.</p>
            <EintragTeil drachenId={sel.id} klein />
          {:else if sel.lebt && sel.ort !== 'halter'}
            <p class="klein leise">Lebt im Gestüt – zählt ohne Eintrag für den Farbschlag. Eintragen lassen sich Tiere bei Haltern.</p>
          {:else if sel.lebt}
            <p class="klein leise">{sel.eintragGrund}</p>
          {/if}
        </div>

        <h3>Abstammung</h3>
        <div class="stammbaum">
          <div class="knoten selbst">{sel.rufname}</div>
          {#each [info.eltern.mutter, info.eltern.vater] as e, i (i)}
            <button type="button" class="knoten elter" style:grid-row="{i * 2 + 1} / span 2" disabled={!e} onclick={() => e && waehle(e.id)}>
              <span class="rolle">{i === 0 ? 'Mutter' : 'Vater'}</span>{e?.name ?? 'unbekannt (Gründer)'}
            </button>
          {/each}
          {#each info.grosseltern as g, i (i)}
            <button type="button" class="knoten grosselter" style:grid-row={i + 1} disabled={!g} onclick={() => g && waehle(g.id)}>
              <span class="rolle">{ROLLE_GROSS[i]}</span>{g?.name ?? 'unbekannt'}
            </button>
          {/each}
        </div>
        <p class="klein">Inzucht: <strong>{formatAnteil(sel.inzucht)} ({iz.text})</strong> <span class="leise">– Anteil reinerbiger Gene durch gemeinsame Vorfahren; hohe Werte schwächen Gesundheit und Symmetrie, ab 25 % zählt ein Tier nicht für den Farbschlag.</span></p>
        {#if kinder.length > 0}
          <p class="klein"><strong>Kinder ({kinder.length}):</strong>
            {#each kinder as k, i (k.id)}{i > 0 ? ', ' : ' '}<button type="button" class="verweis" onclick={() => waehle(k.id)}>{k.rufname}</button>{/each}
          </p>
        {/if}

        <h3>Was du weißt</h3>
        <dl class="steckbrief klein">
          {#if info.zertifikate.length}<dt>Zertifikate</dt><dd>{info.zertifikate.map(zertifikatText).join(' · ')}</dd>{/if}
          <dt>Gene</dt><dd><GeneListe {gene} klappbar={gene.length > 8} /></dd>
          {#if info.potenzial}<dt>Potenzial</dt><dd>{Object.entries(info.potenzial).map(([a, w]) => `${attributName(a)} ${Math.round(w)}`).join(' · ')}</dd>{/if}
          {#if info.quellen.traeger !== 'keine'}<dt>Erbkrankheiten</dt><dd>{Object.entries(info.traeger).map(([k, t]) => `${krankheitName(k)}: ${traegerText(t)}`).join(' · ')}</dd>{/if}
          {#if info.eigenheiten.bekannt.length}<dt>Eigenheiten</dt><dd>{info.eigenheiten.bekannt.map((e) => e.name).join(', ')}</dd>{/if}
          {#if info.titel.length}<dt>Titel</dt><dd>{info.titel.join(', ')}</dd>{/if}
          {#if sel.besonderheit}<dt>Besonderheit</dt><dd><Piktogramm name="stern" /> {sel.besonderheit.name}</dd>{/if}
        </dl>
        {#if info.lebensbuch.length}
          <ol class="lebensbuch klein">
            {#each [...info.lebensbuch].reverse().slice(0, 4) as e, i (i)}<li><span class="wann">{datumText(e.woche).split(' · ')[0]}</span> {e.text}</li>{/each}
          </ol>
        {/if}
        <div class="reihe">
          {#if sel.ort !== 'halter' && sel.lebt}<button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'steckbrief', drachenId: sel.id })}>Steckbrief</button>{/if}
          <button class="knopf leise klein" type="button" onclick={() => (wahl = null)}>Zur Übersicht</button>
        </div>
      {:else if wahl && info}
        <!-- ein Tier außerhalb der Linie (z. B. ein Deckrüde als Vater) -->
        <div class="kopf">
          <DrachenBild aussehen={drachenAussehen(s, wahl)} alt={info.rufname} groesse="klein" />
          <div>
            <h3 class="name">{info.name}</h3>
            <p class="klein">{info.art} · {geschlechtText(info.geschlecht)} · nicht aus deiner Linie</p>
          </div>
        </div>
        <dl class="steckbrief klein">
          <dt>Zertifikate</dt><dd>{info.zertifikate.length ? info.zertifikate.map(zertifikatText).join(' · ') : 'keine'}</dd>
          <dt>Gene</dt><dd><GeneListe {gene} klappbar={gene.length > 8} /></dd>
        </dl>
        <button class="knopf leise klein" type="button" onclick={() => (wahl = null)}>Zur Übersicht</button>
      {:else}
        <h3 class="name">Die Linie von {s.gestuet.name}</h3>
        <p>Hier steht jedes Tier deiner Zucht – im Stall, in der Kinderstube, auf der Sonnenwiese, bei Haltern und die verabschiedeten. Wähle links ein Tier, um zu sehen, was du über es weißt.</p>
        <dl class="steckbrief">
          <dt>Tiere in der Linie</dt><dd>{linie.length} ({lebende.length} leben)</dd>
          <dt>Bei Haltern</dt><dd>{linie.filter((e) => e.ort === 'halter' && e.lebt).length}</dd>
          <dt>Eingetragen</dt><dd>{eingetragene.length} von {ZUCHTBUCH.plaetze} ({eingetragene.length * ZUCHTBUCH.gebuehrJeJahr} Gold im Jahr)</dd>
          <dt>Generationen</dt><dd>bis zur {Math.max(0, ...linie.map((e) => e.generation))}.</dd>
          <dt>Mittlere Inzucht</dt><dd>{formatAnteil(mittlereInzucht)} ({inzuchtStufe(mittlereInzucht).text}) unter den lebenden Tieren</dd>
          <dt>Rückdeckungen</dt><dd>noch {rueckdeckungenUebrig(s)} von {RUECKDECKUNG.jeJahr} in diesem Jahr</dd>
        </dl>
        <p class="klein leise">Inzucht steigt, wenn verwandte Tiere Nachwuchs haben. Fremdes Blut bringen Deckrüden aus dem Deckkatalog des Verbands.</p>
        <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'deckkatalog' })}><Piktogramm name="buch" /> Deckkatalog</button>
      {/if}
    </section>
  </div>
  {#snippet fuss()}<button class="knopf" type="button" onclick={schliessen}>Zuklappen</button>{/snippet}
</Fenster>

<style>
  .seiten {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    column-gap: 3rem;
    align-items: start;
  }
  .seite {
    min-width: 0;
  }
  .seite.rechts {
    position: sticky;
    top: 0;
  }
  .generation {
    font-size: 1.05rem;
    margin: 0.9rem 0 0.4rem;
    border-bottom: 1px solid rgb(110 80 40 / 0.25);
  }
  .karten {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(13.5rem, 1fr));
    gap: 0.45rem;
  }
  .karte {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.55rem;
    align-items: center;
    width: 100%;
    padding: 0.4rem 0.5rem;
    text-align: left;
    border: 1px solid rgb(110 80 40 / 0.3);
    border-radius: 8px;
    background: rgb(255 250 238 / 0.65);
    font: inherit;
    color: var(--tinte);
    cursor: var(--zeiger-benutzen);
  }
  .karte:hover {
    background: var(--papier-hell);
  }
  .karte.gewaehlt {
    border-color: var(--glut);
    box-shadow: inset 0 0 0 2px var(--glut);
    background: #fff6e0;
  }
  .karte.verwandt {
    border-style: dashed;
    border-color: var(--glut-tief);
  }
  .karte.fort {
    background: rgb(235 225 205 / 0.5);
  }
  .karte.fort strong {
    color: var(--tinte-leise);
  }
  .karte-text {
    display: grid;
    gap: 0.1rem;
    min-width: 0;
  }
  .karte-text strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .zeile {
    font-size: 0.82rem;
    color: var(--tinte-leise);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .zeile :global(svg) {
    vertical-align: -0.15em;
  }
  .marken {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem;
  }
  .marken .abzeichen {
    font-size: 0.7rem;
    padding: 0 0.35rem;
  }
  .abzeichen.inzucht.hoch,
  .abzeichen.inzucht.sehrHoch {
    background: #f3c7b4;
    color: var(--glut-tief);
    font-weight: 700;
  }
  .abzeichen.kind {
    background: #e8ddf4;
  }
  .plaetze {
    list-style: none;
    margin: 0.4rem 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(13.5rem, 1fr));
    gap: 0.45rem;
  }
  .frei {
    display: grid;
    place-items: center;
    min-height: 4.2rem;
    border: 2px dashed rgb(110 80 40 / 0.3);
    border-radius: 8px;
    color: var(--tinte-leise);
    font-size: var(--groesse-klein);
    font-style: italic;
  }
  .schalter {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .kopf {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.8rem;
    align-items: center;
  }
  .kopf.fort :global(img) {
    filter: grayscale(0.8) sepia(0.3);
  }
  .kopf p {
    margin: 0.1rem 0;
  }
  .name {
    margin: 0 0 0.2rem;
    font-size: 1.25rem;
  }
  .profil {
    margin: 0.3rem 0;
    font-style: italic;
  }
  .eintrag-box {
    margin: 0.6rem 0;
    padding: 0.5rem 0.7rem;
    border-radius: 6px;
    background: rgb(236 220 185 / 0.5);
  }
  .eintrag-box p {
    margin: 0 0 0.4rem;
  }
  .stammbaum {
    display: grid;
    grid-template-columns: 1fr 1.1fr 1.3fr;
    grid-template-rows: repeat(4, auto);
    gap: 0.35rem 0.6rem;
  }
  .knoten {
    display: grid;
    align-content: center;
    text-align: left;
    padding: 0.35rem 0.6rem;
    border-radius: var(--rund-klein);
    border: 1px solid rgb(110 80 40 / 0.3);
    background: rgb(255 250 238 / 0.7);
    font: 600 var(--groesse-klein) var(--schrift-text);
    color: var(--tinte);
  }
  button.knoten:not(:disabled) {
    cursor: var(--zeiger-benutzen);
    text-decoration: underline;
    text-decoration-color: rgb(110 80 40 / 0.35);
  }
  button.knoten:not(:disabled):hover {
    background: var(--papier-hell);
  }
  .selbst {
    grid-column: 1;
    grid-row: 1 / span 4;
    background: var(--glut-hauch);
  }
  .elter {
    grid-column: 2;
  }
  .grosselter {
    grid-column: 3;
  }
  .rolle {
    font-weight: 400;
    color: var(--tinte-leise);
    font-size: 0.78rem;
  }
  .verweis {
    border: 0;
    background: none;
    padding: 0;
    font: inherit;
    color: var(--glut-tief);
    text-decoration: underline;
    cursor: var(--zeiger-benutzen);
  }
  .lebensbuch {
    list-style: none;
    padding: 0;
    margin: 0.4rem 0;
    display: grid;
    gap: 0.2rem;
  }
  .wann {
    color: var(--tinte-leise);
    margin-right: 0.3rem;
  }
</style>
