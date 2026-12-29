<!--
  Abenteuerbuch (ADR 0024, design/systeme/abenteuer.md): das vierte Buch. Links das Inhaltsverzeichnis – je bekanntem
  Ausflugsziel eine Seite, neue Einträge markiert – und die Ausrüstung des Gestüts; rechts die Seite des gewählten
  Ziels: Abenteuer (ADR 0032) und Schatzsuchen mit Zustand, Gerüchten, erlebten Schritten, Funden, dem nächsten Schritt („fehlt: Seil“) und dem
  Schatz, dann die Expeditionen dieser Gegend (Stand, wer unterwegs ist, fehlende Ausrüstung samt dem, was die Werkbank
  macht, Knopf „Planen“ ins Planungsfenster), dann die erlebten Szenen mit dem ersten Mal. Unbekanntes steht nirgends;
  ist am Ziel noch etwas offen, sagt die Seite nur das (`mehrText`). Das Buch spricht mit der Stimme seines Autors
  (Spieltest 2, Nr. 16): Zu Wegen, die ein Drache öffnet, stehen seine Anmerkungen aus dem Kern (`geoeffnet`,
  `andererWeg`), ebenso der nächste Schritt und was fehlt. Alles kommt aus dem Kern (`abenteuerbuch`,
  `ausruestung`); gefertigte Ausrüstung ist als „gefertigt“ markiert.

  Lesen: Wird eine Seite aufgeschlagen, liest der Kern sie (`liesAbenteuerbuchSeite`); die Marke „neu“ bleibt auf der
  offenen Seite stehen, bis man umblättert. Zu erreichen über die Wandkarte im Kontor, im Menü und mit Taste E. Das leere Buch führt mit
  „Ausflug planen“ zum ersten Ausflug.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import {
    AUSFLUGSZIELE, GUETE_NAMEN, SCHATZSUCHEN, type AbenteuerEintrag, type AbenteuerbuchEintrag, type AusflugszielId, type SzenenEintrag, type EintragZustand,
    type SchatzsucheEintrag, type ErstesMal, type GegenstandHerkunft, type GeruechtId, SELTENHEIT, abenteuerDef, abenteuerbuch, ausruestung, beginneAusflug,
    besondereTage, eigeneDrachen, geheGeruechtNach, geheWerkbankSzeneNach, liesAbenteuerbuchSeite, pruefeAufbruch, pruefeAusflug, pruefeGeruechtNachgehen,
    pruefeWerkbankSzene,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import AusflugPlanen from '../lib/komponenten/AusflugPlanen.svelte';
  import Buchseite from '../lib/komponenten/Buchseite.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText } from '../lib/texte.ts';
  import { anzahl } from '../raeume/hilfen.ts';
  import type { InfoSchluessel } from '../lib/katalog.ts';

  let { ziel: zielStart, schliessen }: { ziel?: string; schliessen: () => void } = $props();

  const s = $derived(spiel.stand);
  const buch = $derived(abenteuerbuch(s));
  const besitz = $derived(ausruestung(s));
  const tage = $derived(besondereTage(s));
  const drachen = $derived(eigeneDrachen(s));
  let drachenWahl = $state<string | null>(null);
  const drachenId = $derived(
    (drachenWahl && drachen.some((d) => d.id === drachenWahl) ? drachenWahl : null)
    ?? drachen.find((d) => pruefeAufbruch(s, d.id, 'gestuet') === null)?.id
    ?? drachen[0]?.id
    ?? null,
  );
  const KEIN_DRACHE = 'Kein Drache im Stall.';

  function starteFrei(ziel: AusflugszielId): void {
    if (!drachenId) return;
    const r = spiel.tueMit((st) => beginneAusflug(st, drachenId, ziel));
    if (r) oberflaeche.ersetze({ art: 'ausflug', drachenId });
  }
  function starteSpur(geruecht: GeruechtId, ziel: AusflugszielId): void {
    if (!drachenId) return;
    const r = spiel.tueMit((st) => geheGeruechtNach(st, drachenId, geruecht, ziel));
    if (r) oberflaeche.ersetze({ art: 'ausflug', drachenId });
  }
  function starteWerkbank(szeneId: string): void {
    if (!drachenId) return;
    const r = spiel.tueMit((st) => geheWerkbankSzeneNach(st, drachenId, szeneId));
    if (r) oberflaeche.ersetze({ art: 'ausflug', drachenId });
  }
  function geruechtVon(e: SchatzsucheEintrag | AbenteuerEintrag): GeruechtId {
    switch (e.art) {
      case 'abenteuer': return abenteuerDef(e.id).geruecht;
      case 'schatzsuche': return SCHATZSUCHEN[e.id].geruecht;
      default: return e satisfies never;
    }
  }
  function spurKnopfText(ziel: AusflugszielId): string {
    return AUSFLUGSZIELE[ziel].amHof ? 'Am Hof nachgehen · kein besonderer Tag' : 'Spur nachgehen';
  }
  /** Die aufgeschlagene Seite: übergeben, sonst beim Öffnen die erste mit Neuem, sonst die erste; danach die gewählte. */
  let zielWahl = $state<string | null>(untrack(() => {
    const seiten = abenteuerbuch(spiel.stand).seiten;
    return seiten.find((x) => x.ziel === zielStart)?.ziel ?? seiten.find((x) => x.neu)?.ziel ?? null;
  }));
  const zielId = $derived(buch.seiten.find((x) => x.ziel === zielWahl)?.ziel ?? buch.seiten[0]?.ziel ?? null);
  const seite = $derived(buch.seiten.find((x) => x.ziel === zielId) ?? null);
  /** Was auf der offenen Seite beim Aufschlagen neu war (bleibt markiert, bis man umblättert). */
  let neuAufSeite = $state<{ ziel: string; schluessel: ReadonlySet<string> } | null>(null);

  // Beim Aufschlagen einer Seite liest der Kern sie; die Marken merkt sich das Fenster für diese Seite
  $effect(() => {
    const z = zielId;
    if (!z) return;
    untrack(() => {
      const offen = buch.seiten.find((x) => x.ziel === z);
      if (!offen?.neu) return;
      neuAufSeite = { ziel: z, schluessel: new Set(offen.eintraege.filter((e) => e.neu).map((e) => e.schluessel)) };
      spiel.tue((st) => liesAbenteuerbuchSeite(st, z));
    });
  });
  const istNeu = (e: AbenteuerbuchEintrag): boolean => e.neu || (neuAufSeite?.ziel === zielId && neuAufSeite.schluessel.has(e.schluessel));

  /** Zustand eines Eintrags in Worten. */
  const ZUSTAND = { geruecht: 'Gerücht', erlebt: 'auf der Spur', abgeschlossen: 'abgeschlossen' } as const satisfies Record<EintragZustand, string>;
  /** Abgeschlossenes in Moosgrün, alles andere im Ton des Papiers. */
  const TON = { geruecht: '', erlebt: '', abgeschlossen: 'moos' } as const satisfies Record<EintragZustand, string>;
  /** Erklärung zum Zustand, wo es eine eigene gibt (ein Gerücht). */
  const ZUSTAND_INFO = { geruecht: 'geruecht', erlebt: null, abgeschlossen: null } as const satisfies Record<EintragZustand, InfoSchluessel | null>;
  /** Eine Szene im Buch: „bekannt“ heißt, ein gefertigter Schlüssel öffnet sie, erlebt ist sie noch nicht. */
  const SZENE = { geruecht: 'bekannt', erlebt: 'erlebt', abgeschlossen: 'abgeschlossen' } as const satisfies Record<EintragZustand, string>;
  /** Stand einer Expedition: bekannt, versucht, gelungen. */
  const EXPEDITION = { geruecht: 'bekannt', erlebt: 'versucht', abgeschlossen: 'gelungen' } as const satisfies Record<EintragZustand, string>;

  /** Eine Wildfang-Reise geht immer wieder und ist nie abgeschlossen (ADR 0051). */
  const WILDFANG_REISE = { geruecht: 'bekannt', erlebt: 'bereist', abgeschlossen: 'bereist' } as const satisfies Record<EintragZustand, string>;

  /** Marke an der Ausrüstung: Gefertigtes ist als solches erkennbar. */
  const HERKUNFT_MARKE = { haendler: null, fund: null, werkbank: 'gefertigt' } as const satisfies Record<GegenstandHerkunft['art'], string | null>;

  function erstesMalText(m: ErstesMal): string {
    return `${datumText(m.woche)}${m.drache ? `, mit ${m.drache}` : ''}`;
  }
</script>

<Fenster art="buch" breite="breit" klasse="seitenweise" titel="Abenteuerbuch" untertitel={buch.neu > 0 ? `${buch.neu} ${buch.neu === 1 ? 'neuer Eintrag' : 'neue Einträge'}` : undefined} onschliessen={schliessen}>
  {#if buch.seiten.length === 0}
    <p data-abenteuerbuch-leer>Noch ist nichts eingetragen<Info von="abenteuerbuch" />.</p>
    <AusflugPlanen />
  {:else}
    <div class="seiten">
      <Buchseite name="Inhalt und Ausrüstung">
        <h3>Ziele<Info von="abenteuerbuch" /></h3>
        <ol class="liste-schlicht ziele" data-abenteuer-ziele>
          {#each buch.seiten as x (x.ziel)}
            <li>
              <button type="button" class="ziel" data-ziel={x.ziel} aria-current={x.ziel === zielId ? 'page' : undefined} onclick={() => (zielWahl = x.ziel)}>
                {x.name}
                {#if x.neu}<span class="abzeichen glut" data-neu>neu</span>{/if}
                {#if !x.besucht}<span class="leise klein">nur gehört</span>{/if}
              </button>
            </li>
          {/each}
        </ol>
        <h3>Ausrüstung<Info von="ausruestung" /></h3>
        {#if besitz.length === 0}
          <p class="klein leise" data-ausruestung-leer>Noch keine Ausrüstung.</p>
        {:else}
          <ul class="liste-schlicht besitz" data-ausruestung>
            {#each besitz as g (g.id)}
              <li data-gegenstand={g.id}><strong>{g.name}{#if HERKUNFT_MARKE[g.herkunft]}<span class="abzeichen moos klein">{HERKUNFT_MARKE[g.herkunft]}</span>{/if}</strong><span class="klein leise">{g.beschreibung}</span></li>
            {/each}
          </ul>
        {/if}
      </Buchseite>

      <Buchseite name={seite ? `Seite: ${seite.name}` : 'Seite'}>
        {#if seite}
          <div class="aufbruch-zeile" data-buch-aufbruch>
            <label class="aufbruch-drache">
              <span class="klein">Aufbrechen mit:</span>
              <select class="drachen-wahl" value={drachenId ?? ''} onchange={(ev) => (drachenWahl = ev.currentTarget.value)} disabled={drachen.length === 0} data-buch-drache>
                {#each drachen as d (d.id)}
                  <option value={d.id}>{d.rufname}</option>
                {/each}
              </select>
            </label>
            <span class="klein leise" data-buch-tage>· noch {anzahl(tage.uebrig, 'besonderer Tag', 'besondere Tage')}</span>
          </div>
          <article data-abenteuer-seite={seite.ziel}>
            <div class="seitenkopf">
              <h3 class="seitentitel">{seite.name}{#if AUSFLUGSZIELE[seite.ziel].reiten}<span class="leise klein"> · im Flug</span>{/if}</h3>
              {#if !AUSFLUGSZIELE[seite.ziel].amHof}
                {@const freiGrund = drachenId ? pruefeAusflug(s, drachenId, seite.ziel) : KEIN_DRACHE}
                <span data-buch-frei={seite.ziel}>
                  <Aktionsknopf art="klein leise" grund={freiGrund} onclick={() => starteFrei(seite.ziel)}>
                    <Piktogramm name="karte" /> Freier Ausflug hierhin
                  </Aktionsknopf>
                </span>
              {/if}
            </div>
            {#each seite.eintraege as e (e.schluessel)}
              {#if e.art === 'schatzsuche'}
                <section class="eintrag schatzsuche" data-eintrag={e.schluessel} data-zustand={e.zustand}>
                  <h4>
                    <Piktogramm name="schatz" />
                    {e.name}<Info von="schatzsuche" />
                    {@render eintragAbzeichen(e, ZUSTAND[e.zustand], ZUSTAND_INFO[e.zustand])}
                  </h4>
                  {@render spur(e)}
                  {#if e.funde.length > 0}<p class="klein" data-funde>Gefunden: {e.funde.join(', ')}</p>{/if}
                  {@render alsNaechstes(e)}
                  {#if e.schatz}
                    <p class="schatz" data-schatz={e.schatz.id}>
                      <span>Gehoben: <strong>{e.schatz.name}</strong>, {SELTENHEIT[e.schatz.seltenheit].name}</span>
                      <span class="klein leise">{datumText(e.schatz.woche)}{e.schatz.drache ? `, gefunden von ${e.schatz.drache}` : ''}</span>
                    </p>
                  {/if}
                </section>
              {:else if e.art === 'abenteuer'}
                <section class="eintrag abenteuer" data-eintrag={e.schluessel} data-zustand={e.zustand}>
                  <h4>
                    <Piktogramm name="stern" />
                    {e.name}<Info von="abenteuer" />
                    {@render eintragAbzeichen(e, ZUSTAND[e.zustand], ZUSTAND_INFO[e.zustand])}
                  </h4>
                  {@render spur(e)}
                  {@render alsNaechstes(e)}
                  {@render notizen(e)}
                  {#if e.fund}
                    <p class="schatz" data-fund={e.fund.id}>
                      <span>Erhalten: <strong>{e.fund.name}</strong>, {SELTENHEIT[e.fund.seltenheit].name}</span>
                      <span class="klein leise">{datumText(e.fund.woche)}{e.fund.drache ? `, gefunden von ${e.fund.drache}` : ''}</span>
                    </p>
                  {/if}
                </section>
              {:else if e.art === 'expedition'}
                <section class="eintrag expedition" data-eintrag={e.schluessel} data-zustand={e.zustand}>
                  <h4>
                    <Piktogramm name="karte" />
                    {e.name}<Info von={e.wiederholbar ? 'wildfangReise' : 'expedition'} />
                    {@render eintragAbzeichen(e, (e.wiederholbar ? WILDFANG_REISE : EXPEDITION)[e.zustand], null)}
                  </h4>
                  <p class="klein">{e.beschreibung}</p>
                  {#if e.unterwegs}<p class="unterwegs" data-unterwegs>{e.unterwegs} ist unterwegs.</p>{/if}
                  {#if e.versuche > 0 && e.zustand !== 'abgeschlossen'}<p class="klein leise">{e.wiederholbar ? anzahl(e.versuche, 'Reise', 'Reisen') : anzahl(e.versuche, 'Versuch', 'Versuche')}, zuerst {e.erstesMal ? erstesMalText(e.erstesMal) : ''}</p>{/if}
                  {#if e.gelungen !== null}<p class="klein" data-gelungen data-guete={e.guete}>{e.wiederholbar ? 'Zuletzt ' : ''}{e.guete ? GUETE_NAMEN[e.guete] : ''}<Info von="guete" /> {datumText(e.gelungen)}{!e.wiederholbar && e.erstesMal?.drache ? `, zuerst mit ${e.erstesMal.drache}` : ''}</p>{/if}
                  {#if e.fehltText}
                    <p class="fehlt" data-fehlt>{e.fehltText}</p>
                    {#if e.werkbankText}<p class="klein anmerkung" data-werkbank-hinweis>{e.werkbankText}<Info von="werkbank" /></p>{/if}
                  {/if}
                  {#if e.zustand !== 'abgeschlossen' && !e.unterwegs}
                    <button class="knopf leise klein" type="button" data-expedition-planen={e.id} onclick={() => oberflaeche.oeffne({ art: 'expedition', expedition: e.id })}><Piktogramm name="karte" /> Planen</button>
                  {/if}
                </section>
              {:else if e.art === 'szene'}
                <section class="eintrag szene" data-eintrag={e.schluessel} data-zustand={e.zustand}>
                  <h4>
                    {e.titel}
                    {@render eintragAbzeichen(e, `${SZENE[e.zustand]}${e.anzahl > 1 ? `, ${e.anzahl}-mal` : ''}`, null)}
                  </h4>
                  {#if e.erstesMal}<p class="klein leise">Zuerst {erstesMalText(e.erstesMal)}</p>{/if}
                  {#if e.schluesselHinweis}<p class="klein anmerkung" data-schluessel-hinweis={e.schluesselId ?? ''}>{e.schluesselHinweis}</p>{/if}
                  {#if e.zustand === 'geruecht'}
                    {@const wbGrund = drachenId ? pruefeWerkbankSzene(s, drachenId, e.szeneId) : KEIN_DRACHE}
                    <p class="spur-aktion" data-buch-werkbank={e.szeneId}>
                      <Aktionsknopf art="leise klein" grund={wbGrund} onclick={() => starteWerkbank(e.szeneId)}>
                        <Piktogramm name="stern" /> {spurKnopfText(seite.ziel)}
                      </Aktionsknopf>
                    </p>
                  {/if}
                  {@render notizen(e)}
                </section>
              {:else}
                {e satisfies never}
              {/if}
            {/each}
            {#if seite.mehrZuEntdecken}<p class="mehr" data-mehr>{buch.mehrText}</p>{/if}
          </article>
        {/if}
      </Buchseite>
    </div>
  {/if}
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'karte' })}><Piktogramm name="karte" /> Wandkarte</button>
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Zuklappen</button>
  {/snippet}
</Fenster>


{#snippet eintragAbzeichen(e: AbenteuerbuchEintrag, label: string, infoSchluessel: InfoSchluessel | null)}
  <span class="zustand">
    <span class="abzeichen {TON[e.zustand]}">{label}</span>{#if infoSchluessel}<Info von={infoSchluessel} />{/if}
  </span>
  {#if istNeu(e)}<span class="abzeichen glut" data-neu>neu</span>{/if}
{/snippet}

{#snippet spur(e: SchatzsucheEintrag | AbenteuerEintrag)}
  {#if e.geruechte.length > 0}
    <ul class="liste-schlicht geruechte">
      {#each e.geruechte as text, i (i)}<li><q>{text}</q></li>{/each}
    </ul>
  {/if}
  {#if e.schritte.length > 0}
    <ul class="liste-schlicht schritte">
      {#each e.schritte as schritt (schritt.szeneId)}
        <li data-schritt={schritt.szeneId} data-zustand={schritt.zustand}>
          <span><strong>{schritt.titel}</strong> · {AUSFLUGSZIELE[schritt.ziel].name} · {SZENE[schritt.zustand]}</span>
          <span class="klein leise">{erstesMalText(schritt.erstesMal)}</span>
        </li>
      {/each}
    </ul>
  {/if}
{/snippet}

{#snippet notizen(e: SzenenEintrag | AbenteuerEintrag)}
  {#if e.geoeffnet}<p class="klein anmerkung" data-geoeffnet>{e.geoeffnet}</p>{/if}
  {#if e.andererWeg}<p class="klein anmerkung" data-anderer-weg>{e.andererWeg}</p>{/if}
{/snippet}

{#snippet alsNaechstes(e: SchatzsucheEintrag | AbenteuerEintrag)}
  {@const geruecht = geruechtVon(e)}
  {#if e.naechste.length === 1}
    {@const n = e.naechste[0]!}
    {@const spurGrund = drachenId ? pruefeGeruechtNachgehen(s, drachenId, geruecht, n.ziel) : KEIN_DRACHE}
    <p class="naechster" data-naechster={n.ziel}>{e.naechsteText}</p>
    {#if n.fehltText}<p class="fehlt" data-fehlt>{n.fehltText}</p>{/if}
    <p class="spur-aktion" data-buch-spur={`${geruecht}:${n.ziel}`}>
      <Aktionsknopf art="leise klein" grund={spurGrund} onclick={() => starteSpur(geruecht, n.ziel)}>
        <Piktogramm name="stern" /> {spurKnopfText(n.ziel)}
      </Aktionsknopf>
    </p>
  {:else if e.naechste.length > 1}
    <!-- Ungeordnete Stationen (C1): alle offenen Ziele nebeneinander -->
    <p class="naechster">{e.naechsteText}</p>
    <ul class="liste-schlicht offene-ziele" data-offene-ziele={e.naechste.length}>
      {#each e.naechste as n (n.ziel)}
        {@const spurGrund = drachenId ? pruefeGeruechtNachgehen(s, drachenId, geruecht, n.ziel) : KEIN_DRACHE}
        <li data-naechster={n.ziel}>
          <strong>{n.ort}</strong>
          {#if n.fehltText}<span class="klein fehlt" data-fehlt>{n.fehltText}</span>{/if}
          <span class="spur-aktion" data-buch-spur={`${geruecht}:${n.ziel}`}>
            <Aktionsknopf art="leise klein" grund={spurGrund} onclick={() => starteSpur(geruecht, n.ziel)}>
              <Piktogramm name="stern" /> {spurKnopfText(n.ziel)}
            </Aktionsknopf>
          </span>
        </li>
      {/each}
    </ul>
  {:else if e.naechsteText}
    <p class="naechster" data-wartet>{e.naechsteText}</p>
  {/if}
{/snippet}

<style>
  h3 {
    margin-top: 0;
  }
  .ziele {
    display: grid;
    gap: 0.2rem;
    margin-bottom: 1rem;
  }
  .ziel {
    width: 100%;
    display: flex;
    gap: 0.5rem;
    align-items: baseline;
    padding: 0.35rem 0.6rem;
    border: 0;
    border-radius: 2px;
    background: none;
    font: 600 1.05em var(--schrift-titel);
    color: var(--tinte);
    text-align: left;
    cursor: var(--zeiger-benutzen);
  }
  .ziel:hover {
    background: var(--wasch);
  }
  .ziel[aria-current='page'] {
    background: var(--wasch-tief);
    box-shadow: inset 3px 0 0 var(--glut);
    color: var(--glut-tief);
  }
  .ziel:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }
  .besitz {
    display: grid;
    gap: 0.4rem;
  }
  .besitz li {
    display: grid;
  }
  .aufbruch-zeile {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem 0.6rem;
    margin-bottom: 0.65rem;
    padding: 0.35rem 0.55rem;
    border: 1px solid var(--tinte-hauch);
    border-radius: 3px;
    background: var(--wasch);
  }
  .aufbruch-drache {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  .drachen-wahl {
    font: inherit;
    font-size: var(--groesse-klein);
    padding: 0.15rem 0.45rem;
    border: 1px solid var(--tinte-leise);
    border-radius: 3px;
    background: var(--papier-hell);
    color: var(--tinte);
  }
  .seitenkopf {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.4rem 0.75rem;
    margin-bottom: 0.4rem;
  }
  .seitentitel {
    margin: 0;
    font-size: var(--groesse-h3);
  }
  .spur-aktion {
    margin-top: 0.25rem;
  }
  .eintrag {
    margin-bottom: 0.9rem;
  }
  .eintrag h4 {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    align-items: center;
    margin: 0 0 0.25rem;
    font: italic 400 1.1em var(--schrift-titel);
    color: var(--rote-tinte);
  }
  .zustand {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  .eintrag p,
  .eintrag ul {
    margin: 0.15rem 0;
  }
  .geruechte q {
    font-family: var(--schrift-titel);
  }
  .schritte li {
    display: grid;
  }
  .naechster {
    font-weight: 600;
  }
  .offene-ziele {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .offene-ziele li {
    flex: 1 1 8rem;
    display: grid;
    gap: 0.1rem;
    padding: 0.3rem 0.5rem;
    border: 1px dashed var(--tinte-leise);
    border-radius: 2px;
  }
  .schatz {
    display: grid;
  }
  .fehlt {
    color: var(--rote-tinte);
  }
  .unterwegs {
    font-weight: 600;
    color: var(--glut-tief);
  }
  /* Anmerkungen des Buchautors: in seiner Hand, kursiv */
  .mehr,
  .anmerkung {
    font-family: var(--schrift-titel);
    font-style: italic;
    color: var(--tinte-leise);
  }
  @media (hover: none) and (pointer: coarse) {
    .ziel {
      min-height: 2.6rem;
    }
  }
</style>
