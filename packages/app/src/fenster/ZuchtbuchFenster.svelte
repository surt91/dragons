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
    HALTER, type LinienEintrag, type LocusId, RUECKDECKUNG, ZUCHTBUCH, freieZuchtbuchPlaetze, merkmalsspur, pruefeAustragung, sichtbareInfo,
    trageAusZuchtbuch, zuchtbuch, zuchtnotizbuch,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import EintragTeil from './EintragTeil.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import GeneListe from '../lib/komponenten/GeneListe.svelte';
  import ArtAngabe from '../lib/komponenten/ArtAngabe.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { ZUCHTBUCH_KOPF } from '../lib/portraetvorrat.svelte.ts';
  import type { ZuchtbuchReiter } from '../lib/fenster.ts';
  import { drachenAussehen } from '../raeume/hilfen.ts';
  import {
    beziehung, generationText, inzuchtEinesKindes, inzuchtStufe, kinderVon, nachGeneration, ortText, rueckdeckungenUebrig, spurEndeText,
  } from '../lib/zucht.ts';
  import {
    allelName, alterText, attributName, datumText, formatAnteil, geschlechtText, geschlechtZeichen, krankheitName, locusName, traegerText,
    zertifikatText,
  } from '../lib/texte.ts';

  interface Props {
    drachenId?: string;
    reiter?: ZuchtbuchReiter;
    /** Spur dieses Merkmals beim gewählten Tier zeigen. */
    merkmal?: LocusId;
    schliessen: () => void;
  }

  let { drachenId, reiter: startReiter, merkmal: startMerkmal, schliessen }: Props = $props();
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
  /** Merkmale mit sicher bekanntem Genotyp: nur ihnen lässt sich nachgehen. Die Wahl bleibt beim Wechsel des Tiers. */
  const spurMerkmale = $derived(gene.filter(([, g]) => g.sicherheit === 1).map(([l]) => l));
  const anfangsMerkmal = (): LocusId => startMerkmal ?? '';
  let merkmal = $state<LocusId>(anfangsMerkmal());
  const spurMerkmal = $derived(spurMerkmale.includes(merkmal) ? merkmal : '');
  const spuren = $derived(wahl && spurMerkmal ? merkmalsspur(s, wahl, spurMerkmal, notizbuch) ?? [] : []);
  /** Tiere auf der Spur mit den Allelen, die über sie kamen. */
  const aufSpur = $derived.by(() => {
    const m = new Map<string, string>();
    for (const x of spuren) {
      const name = allelName(spurMerkmal, x.allel);
      for (const { id } of x.stationen) {
        const bisher = m.get(id);
        if (bisher !== name) m.set(id, bisher ? `${bisher} / ${name}` : name);
      }
    }
    return m;
  });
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
  <button type="button" class="karte" data-karte={e.id} data-verwandt={v.wort !== null ? '' : undefined} class:gewaehlt={e.id === wahl} class:verwandt={v.wort !== null} class:fort={!e.lebt} aria-pressed={e.id === wahl} onclick={() => waehle(e.id)}>
    <DrachenKopf aussehen={e.aussehen} groesse={ZUCHTBUCH_KOPF} gedaempft={!e.lebt} />
    <span class="karte-text">
      <strong>{e.rufname}</strong>
      <span class="zeile"><span aria-label={geschlechtText(e.geschlecht)}>{geschlechtZeichen(e.geschlecht)}</span> · <Piktogramm name={o.zeichen} groesse="0.95em" /> {o.kurz}</span>
      <span class="marken">
        {#if e.eingetragen}<span class="abzeichen moos"><Piktogramm name="buch" groesse="0.9em" /> Zuchtbuch</span>{/if}
        {#if e.rueckdecker}<span class="abzeichen">Rückdecker</span>{/if}
        {#if iz.stufe !== 'keine'}<span class="abzeichen inzucht {iz.stufe}">Inzucht {formatAnteil(e.inzucht)}</span>{/if}
        {#if aufSpur.has(e.id)}<span class="abzeichen spur" data-spur={e.id}><Piktogramm name="gene" groesse="0.9em" /> {aufSpur.get(e.id)}</span>{/if}
        {#if v.wort}<span class="abzeichen glut">{v.wort}</span>{/if}
        {#if v.kind !== null}<span class="abzeichen kind" aria-label="Inzucht eines gemeinsamen Kindes: {formatAnteil(v.kind)}">Kind: {formatAnteil(v.kind)}</span>{/if}
      </span>
    </span>
  </button>
{/snippet}

{#snippet spurZeile(id: string | undefined)}
  {#if id && aufSpur.has(id)}<span class="spur-allel"><Piktogramm name="gene" groesse="0.9em" /> {aufSpur.get(id)}</span>{/if}
{/snippet}

<Fenster art="buch" breite="voll" titel="Zuchtbuch" untertitel="Gestüt {s.gestuet.name} · {linie.length} Tiere" onschliessen={schliessen}>
  <div class="seiten">
    <section class="seite links" aria-label="Linie">
      <div class="reiter" role="tablist" aria-label="Seiten des Zuchtbuchs">
        <button type="button" role="tab" aria-selected={reiter === 'stammbaum'} onclick={() => (reiter = 'stammbaum')}>Stammbaum der Linie</button>
        <button type="button" role="tab" aria-selected={reiter === 'eingetragen'} onclick={() => (reiter = 'eingetragen')}>Zuchtbuch ({eingetragene.length} von {ZUCHTBUCH.plaetze})</button>
      </div>
      {#if reiter === 'stammbaum'}
        <p class="klein leise">Wähle ein Tier, um seine Verwandten und die Inzucht<Info von="inzucht" /> eines Kindes zu sehen.</p>
        <label class="schalter klein"><input type="checkbox" bind:checked={verabschiedeteZeigen} /> <span>Verabschiedete zeigen</span></label>
        {#each generationen as [g, tiere], i (g)}
          <h3 class="generation">{generationText(g)}{#if i === 0}<Info von="generation" />{/if} <span class="leise klein">· {tiere.length}</span></h3>
          <div class="karten">{#each tiere as e (e.id)}{@render karte(e)}{/each}</div>
        {/each}
      {:else}
        <h3 class="erste">Eingetragen<Info von="zuchtbuch" /> <span class="leise klein">{eingetragene.length} von {ZUCHTBUCH.plaetze} · {eingetragene.length * ZUCHTBUCH.gebuehrJeJahr} Gold im Jahr</span><Info von="jahresbeitrag" /></h3>
        <ol class="plaetze">
          {#each plaetze as e, i (i)}
            <li data-zuchtbuchplatz={e ? 'belegt' : 'frei'}>
              {#if e}
                {@render karte(e)}
              {:else}
                <span class="frei">Platz {i + 1} · frei</span>
              {/if}
            </li>
          {/each}
        </ol>
        <h3>Bei Haltern<Info von="halter" /> <span class="leise klein">nicht eingetragen · {kandidaten.length}</span></h3>
        {#if kandidaten.length === 0}
          <p class="klein leise">Gerade keines.</p>
        {:else}
          <div class="karten">{#each kandidaten as e (e.id)}{@render karte(e)}{/each}</div>
          {#if freieZuchtbuchPlaetze(s) <= 0}<p class="klein leise">Das Buch ist voll; ein neuer Eintrag ersetzt einen alten.<Info von="zuchtbuchVoll" /></p>{/if}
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
            <p class="klein">{#if info}<ArtAngabe artanteile={info.artanteile} />{:else}{sel.art}{sel.mischung ? ` · ${sel.mischung}` : ''}{/if} · {geschlechtZeichen(sel.geschlecht)} {geschlechtText(sel.geschlecht)} · {generationText(sel.generation)} · {sel.kennzeichen}</p>
            <p class="klein"><Piktogramm name={o.zeichen} /> <strong>{o.text}</strong>{#if sel.halter}{` seit ${datumText(sel.halter.seit).split(' · ')[0]}`}{/if}</p>
            <p class="klein">{sel.lebt ? `Alter: ${alterText(sel.alterWochen)}${sel.zuchtreif ? ', zuchtreif' : ''}` : `verabschiedet ${sel.verabschiedet !== null ? datumText(sel.verabschiedet).split(' · ')[0] : ''} mit ${alterText(sel.alterWochen)}`}</p>
          </div>
        </div>
        {#if halterProfil}<p class="klein leise profil">{halterProfil.name}: {halterProfil.profil}</p>{/if}

        <div class="eintrag-box">
          {#if sel.eingetragen}
            <p class="klein"><Piktogramm name="buch" /> <strong>Im Zuchtbuch eingetragen</strong>{#if reiter !== 'eingetragen'}<Info von="zuchtbuch" />{/if}</p>
            {#if sel.rueckdecker}<p class="klein">Rückdecker<Info von="rueckdeckung" />: noch {rueckdeckungenUebrig(s)} von {RUECKDECKUNG.jeJahr} in diesem Jahr.</p>{/if}
            <div class="reihe">
              {#if sel.rueckdecker}<button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'paarung', vater: sel.id })}><Piktogramm name="herz" /> Rückdeckung planen</button>{/if}
              {#if austragenFragen}
                <span class="klein">Austragen ohne Erstattung der Gebühr?</span>
                <button class="knopf moos klein" type="button" onclick={austragen}>Ja, austragen</button>
                <button class="knopf leise klein" type="button" onclick={() => (austragenFragen = false)}>Nein</button>
              {:else}
                <Aktionsknopf art="leise klein" grund={pruefeAustragung(s, sel.id)} onclick={() => (austragenFragen = true)}>Austragen</Aktionsknopf>
              {/if}
            </div>
          {:else if sel.ort === 'halter' && sel.lebt && sel.herkunft === 'zucht'}
            <p class="klein">Nicht eingetragen.{#if reiter !== 'eingetragen'}<Info von="zuchtbuch" />{/if}</p>
            <EintragTeil drachenId={sel.id} klein />
          {:else if sel.lebt && sel.ort !== 'halter'}
            <p class="klein leise">Lebt im Gestüt und braucht keinen Eintrag.{#if reiter !== 'eingetragen'}<Info von="zuchtbuch" />{/if}</p>
          {:else if sel.lebt}
            <p class="klein leise">{sel.eintragGrund}</p>
          {/if}
        </div>

        <h3>Abstammung</h3>
        <div class="stammbaum">
          <div class="knoten selbst">{sel.rufname}{@render spurZeile(sel.id)}</div>
          {#each [info.eltern.mutter, info.eltern.vater] as e, i (i)}
            <button type="button" class="knoten elter" class:auf-spur={e && aufSpur.has(e.id)} style:grid-row="{i * 2 + 1} / span 2" disabled={!e} onclick={() => e && waehle(e.id)}>
              <span class="rolle">{i === 0 ? 'Mutter' : 'Vater'}</span>{e?.name ?? 'unbekannt'}{@render spurZeile(e?.id)}
            </button>
          {/each}
          {#each info.grosseltern as g, i (i)}
            <button type="button" class="knoten grosselter" class:auf-spur={g && aufSpur.has(g.id)} style:grid-row={i + 1} disabled={!g} onclick={() => g && waehle(g.id)}>
              <span class="rolle">{ROLLE_GROSS[i]}</span>{g?.name ?? 'unbekannt'}{@render spurZeile(g?.id)}
            </button>
          {/each}
        </div>
        {#if spurMerkmale.length > 0}
          <div class="spur-wahl klein">
            <label><span>Spur eines Merkmals</span>
              <select value={spurMerkmal} onchange={(e) => (merkmal = e.currentTarget.value)} data-spur-wahl>
                <option value="">keine</option>
                {#each spurMerkmale as l (l)}<option value={l}>{locusName(l)}</option>{/each}
              </select>
            </label><Info von="merkmalsspur" />
          </div>
          {#if spuren.length > 0}
            <ul class="spuren klein" data-spuren={spurMerkmal}>
              {#each spuren as x, i (i)}
                <li data-spur-ende={x.ende}><strong>{allelName(spurMerkmal, x.allel)}:</strong>
                  {#each x.stationen as st, j (j)}{j > 0 ? ' ← ' : ' '}{#if j === 0}{sel.rufname}{:else}<button type="button" class="verweis tippzeile" onclick={() => waehle(st.id)}>{s.drachen[st.id]?.rufname ?? st.name}</button>{/if}{/each}
                  <span class="leise">· {spurEndeText(s, x)}</span></li>
              {/each}
            </ul>
          {/if}
        {/if}
        <p class="klein">Inzucht{#if reiter !== 'stammbaum'}<Info von="inzucht" />{/if}: <strong>{formatAnteil(sel.inzucht)}, {iz.text}</strong></p>
        {#if kinder.length > 0}
          <p class="klein"><strong>Kinder, {kinder.length}:</strong>
            {#each kinder as k, i (k.id)}{i > 0 ? ', ' : ' '}<button type="button" class="verweis tippzeile" onclick={() => waehle(k.id)}>{k.rufname}</button>{/each}
          </p>
        {/if}

        <h3>Was du weißt</h3>
        <dl class="steckbrief klein">
          {#if info.zertifikate.length}<dt>Zertifikate<Info von="zertifikat" /></dt><dd>{info.zertifikate.map(zertifikatText).join(' · ')}</dd>{/if}
          <dt>Gene<Info von="gene" /></dt><dd><GeneListe {gene} klappbar={gene.length > 8} /></dd>
          {#if info.potenzial}<dt>Potenzial<Info von="potenzial" /></dt><dd>{Object.entries(info.potenzial).map(([a, w]) => `${attributName(a)} ${Math.round(w)}`).join(' · ')}</dd>{/if}
          {#if info.quellen.traeger !== 'keine'}<dt>Erbkrankheiten<Info von="erbkrankheit" /></dt><dd>{Object.entries(info.traeger).map(([k, t]) => `${krankheitName(k)}: ${traegerText(t)}`).join(' · ')}</dd>{/if}
          {#if info.eigenheiten.bekannt.length}<dt>Eigenheiten<Info von="eigenheit" /></dt><dd>{info.eigenheiten.bekannt.map((e) => e.name).join(', ')}</dd>{/if}
          {#if info.titel.length}<dt>Titel</dt><dd>{info.titel.join(', ')}</dd>{/if}
          {#if sel.besonderheit}<dt>Besonderheit</dt><dd><Piktogramm name="stern" /> {sel.besonderheit.name}</dd>{/if}
        </dl>
        {#if info.lebensbuch.length}
          <ol class="lebensbuch klein">
            {#each [...info.lebensbuch].reverse().slice(0, 4) as e, i (i)}<li><span class="wann">{datumText(e.woche).split(' · ')[0]}</span> <span class="was">{e.text}</span></li>{/each}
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
            <p class="klein"><ArtAngabe artanteile={info.artanteile} /> · {geschlechtText(info.geschlecht)} · nicht aus deiner Linie</p>
          </div>
        </div>
        <dl class="steckbrief klein">
          <dt>Zertifikate</dt><dd>{info.zertifikate.length ? info.zertifikate.map(zertifikatText).join(' · ') : 'keine'}</dd>
          <dt>Gene</dt><dd><GeneListe {gene} klappbar={gene.length > 8} /></dd>
        </dl>
        <button class="knopf leise klein" type="button" onclick={() => (wahl = null)}>Zur Übersicht</button>
      {:else}
        <h3 class="name">Die Linie von {s.gestuet.name}<Info von="linie" /></h3>
        <p>Wähle links ein Tier.</p>
        <dl class="steckbrief">
          <dt>Tiere in der Linie</dt><dd>{linie.length}, davon {lebende.length} lebend</dd>
          <dt>Bei Haltern</dt><dd>{linie.filter((e) => e.ort === 'halter' && e.lebt).length}</dd>
          <dt>Eingetragen</dt><dd>{eingetragene.length} von {ZUCHTBUCH.plaetze} · {eingetragene.length * ZUCHTBUCH.gebuehrJeJahr} Gold im Jahr</dd>
          <dt>Generationen</dt><dd>bis zur {Math.max(0, ...linie.map((e) => e.generation))}.</dd>
          <dt>Mittlere Inzucht{#if reiter !== 'stammbaum'}<Info von="inzucht" />{/if}</dt><dd>{formatAnteil(mittlereInzucht)}, {inzuchtStufe(mittlereInzucht).text}</dd>
          <dt>Rückdeckungen<Info von="rueckdeckung" /></dt><dd>noch {rueckdeckungenUebrig(s)} von {RUECKDECKUNG.jeJahr} in diesem Jahr</dd>
        </dl>
        <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'deckkatalog' })}><Piktogramm name="buch" /> Deckkatalog</button>
      {/if}
    </section>
  </div>
  {#snippet fuss()}<button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Zuklappen</button>{/snippet}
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
  .erste {
    margin-top: 0;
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
    border-radius: 2px;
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
    border-radius: 2px;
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
    border-radius: 2px;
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
  .knoten.auf-spur {
    border-color: var(--glut);
    box-shadow: inset 0 0 0 1px var(--glut);
  }
  .spur-allel {
    font-weight: 400;
    font-size: 0.85rem;
  }
  .abzeichen.spur {
    background: var(--glut-hauch);
  }
  .spur-wahl {
    display: flex;
    align-items: center;
    margin-top: var(--a3);
  }
  .spur-wahl label {
    display: flex;
    gap: var(--a2);
    align-items: center;
  }
  .spuren {
    list-style: none;
    margin: var(--a2) 0;
    padding: 0;
    display: grid;
    gap: var(--a1);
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
  /* Datum | Text als zwei Spalten, Folgezeilen bündig mit dem Text */
  .lebensbuch {
    list-style: none;
    padding: 0;
    margin: 0.4rem 0;
    display: grid;
    gap: 0.2rem;
  }
  .lebensbuch li {
    display: grid;
    grid-template-columns: 7rem minmax(0, 1fr);
    column-gap: 0.5rem;
    align-items: baseline;
  }
  .wann {
    color: var(--tinte-leise);
  }
  /* Smartphone quer (ADR 0066) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .seiten {
      column-gap: calc(2 * var(--steg));
    }
    .kopf {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
    }
    .stammbaum {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.1fr);
      gap: 0.25rem;
    }
    .knoten {
      padding: 0.3rem;
      overflow-wrap: anywhere;
    }
  }
</style>
