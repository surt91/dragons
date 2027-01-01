<!--
  Wandkarte im Kontor, groß (design/systeme/abenteuer.md, „Karte im Kontor“): die Gegend mit Gestüt und Stadt und
  alle Ziele, die auch das Ausflugsfenster anbietet: vor dem ersten Besuch blass mit Kreis (die Legende erklärt ihn), eines, von dem
  man nur gehört hat, gestrichelt, eines mit gehobenem Schatz mit Kreuz. Was dort wartet, verrät die Karte nicht (`karte(stand)`).
  Ein Klick auf einen Ort öffnet unterhalb der Karte eine schlanke Aktionszeile (offene Spuren, Drache, Aufbrechen,
  Expedition planen, Im Buch lesen; am noch nicht besuchten Ziel „Ausflug planen“ zum Plan der Jahreszeit); die Stadt bleibt über die Karte erreichbar. Das Kartenbild ist gemalt, ohne Schrift (`lib/karte.ts`).
-->
<script lang="ts">
  import {
    AUSFLUGSZIELE, type AusflugszielId, type GeruechtId, abenteuerbuch, abenteuerbuchSeite, beginneAusflug, eigeneDrachen,
    geheGeruechtNach, geheWerkbankSzeneNach, geruechtSpuren, karte, pruefeAufbruch, pruefeAusflug, werkbankSpuren,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import AusflugPlanen from '../lib/komponenten/AusflugPlanen.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { aufTelefon } from '../lib/geraet.ts';
  import { KARTE_BILD, KARTEN_ANSICHT_TEXT, STADT_LAGE, ZIEL_LAGE, kartenAnsicht } from '../lib/karte.ts';
  import { bild, istPlatzhalter } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  /** Smartphone quer: Die Knöpfe stehen neben der Karte statt im Fuß, und die Karte bekommt dessen Höhe (ADR 0066). */
  const wegeNebenKarte = aufTelefon();

  type KartenVorhaben =
    | { readonly schluessel: string; readonly art: 'geruecht'; readonly geruecht: GeruechtId; readonly titel: string; readonly grund: string | null }
    | { readonly schluessel: string; readonly art: 'werkbank'; readonly szeneId: string; readonly titel: string; readonly grund: string | null }
    | { readonly schluessel: 'frei'; readonly art: 'frei'; readonly titel: string; readonly grund: string | null };

  const KEIN_DRACHE = 'Kein Drache im Stall.';
  const s = $derived(spiel.stand);
  const orte = $derived(karte(s));
  const buchNeu = $derived(abenteuerbuch(s).neu);
  const ziele = $derived((Object.keys(orte) as AusflugszielId[])
    .map((id) => ({ id, name: AUSFLUGSZIELE[id].name, ort: orte[id], ansicht: kartenAnsicht(orte[id]), lage: ZIEL_LAGE[id] }))
    .filter((z) => z.id === 'gestuet' || z.ansicht !== 'verborgen'));
  const b = bild(KARTE_BILD);

  let ausgewaehlt = $state<AusflugszielId | null>(null);
  const drachen = $derived(eigeneDrachen(s));
  let drachenWahl = $state<string | null>(null);
  const drachenId = $derived(
    (drachenWahl && drachen.some((d) => d.id === drachenWahl) ? drachenWahl : null)
    ?? drachen.find((d) => pruefeAufbruch(s, d.id, 'gestuet') === null)?.id
    ?? drachen[0]?.id
    ?? null,
  );
  let vorhabenWahl = $state<string | null>(null);

  const vorhabenListe = $derived.by((): KartenVorhaben[] => {
    const z = ausgewaehlt;
    if (!z) return [];
    const dId = drachenId;
    const geruechte: KartenVorhaben[] = dId
      ? geruechtSpuren(s, dId).filter((x) => x.ziel === z).map((x) => ({
        schluessel: `g:${x.geruecht}`, art: 'geruecht', geruecht: x.geruecht, titel: `Spur: ${x.name}`, grund: x.grund,
      }))
      : [];
    const werkbank: KartenVorhaben[] = dId
      ? werkbankSpuren(s, dId).filter((x) => x.ziel === z).map((x) => ({
        schluessel: `w:${x.szeneId}`, art: 'werkbank', szeneId: x.szeneId, titel: `Spur: ${x.titel}`, grund: x.grund,
      }))
      : [];
    const frei: KartenVorhaben[] = AUSFLUGSZIELE[z].amHof
      ? []
      : [{ schluessel: 'frei', art: 'frei', titel: 'Freier Ausflug', grund: dId ? pruefeAusflug(s, dId, z) : KEIN_DRACHE }];
    return [...geruechte, ...werkbank, ...frei];
  });

  const vorhaben = $derived(vorhabenListe.find((x) => x.schluessel === vorhabenWahl) ?? vorhabenListe[0] ?? null);
  const hatBuchseite = $derived(ausgewaehlt !== null && abenteuerbuchSeite(s, ausgewaehlt) !== null);

  function waehleOrt(id: AusflugszielId): void {
    ausgewaehlt = id;
    vorhabenWahl = null;
  }

  function brecheAuf(): void {
    const z = ausgewaehlt;
    const v = vorhaben;
    const dId = drachenId;
    if (!z || !v || !dId) return;
    let r: unknown;
    switch (v.art) {
      case 'geruecht': r = spiel.tueMit((st) => geheGeruechtNach(st, dId, v.geruecht, z)); break;
      case 'werkbank': r = spiel.tueMit((st) => geheWerkbankSzeneNach(st, dId, v.szeneId)); break;
      case 'frei': r = spiel.tueMit((st) => beginneAusflug(st, dId, z)); break;
      default: return v satisfies never;
    }
    if (r) oberflaeche.ersetze({ art: 'ausflug', drachenId: dId });
  }
</script>

{#snippet wege()}
  <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'abenteuerbuch' })}><Piktogramm name="buch" /> Abenteuerbuch{#if buchNeu > 0} <span class="abzeichen glut" data-neu>{buchNeu} neu</span>{/if}</button>
  <button class="knopf leise" type="button" onclick={() => oberflaeche.betrete('stadt')}><Piktogramm name="stadttor" /> In die Stadt</button>
{/snippet}

<Fenster art="pergament" breite="breit" titel="Wandkarte" untertitel="Norden ist oben" onschliessen={schliessen}>
  <figure class="wandkarte" style:aspect-ratio="{b.breite} / {b.hoehe}" data-karte data-platzhalter={istPlatzhalter(KARTE_BILD) ? '' : undefined}>
    <img src={bildUrl(KARTE_BILD)} alt="Karte der Gegend um das Gestüt" />
    <button type="button" class="ort stadt" style:left="{STADT_LAGE.u * 100}%" style:top="{STADT_LAGE.v * 100}%" data-karte-stadt onclick={() => oberflaeche.betrete('stadt')}>
      Stadt
    </button>
    {#each ziele as z (z.id)}
      <button
        type="button"
        class="ort ziel"
        class:fest={z.id === 'gestuet'}
        class:gewaehlt={ausgewaehlt === z.id}
        style:left="{z.lage.u * 100}%"
        style:top="{z.lage.v * 100}%"
        data-karte-ziel={z.id}
        data-ansicht={z.ansicht}
        aria-pressed={ausgewaehlt === z.id}
        aria-label="{z.name}{KARTEN_ANSICHT_TEXT[z.ansicht] ? `: ${KARTEN_ANSICHT_TEXT[z.ansicht]}` : ''}{z.ort.offen ? ', Spur offen' : ''}{z.ort.expeditionen.filter((x) => x.offen).map((x) => `, Expedition ${x.name}`).join('')}"
        onclick={() => waehleOrt(z.id)}
      >
        {#each z.ort.gehoben as g (g)}<span class="kreuz" aria-hidden="true" data-gehoben={g}>✕</span>{/each}
        <span class="ziel-name">{#if z.ansicht === 'unbesucht'}<span class="kreis" aria-hidden="true">○</span>{' '}{/if}{z.name}</span>
        {#if z.ort.offen}<span class="offen" aria-hidden="true">?</span>{/if}
        {#each z.ort.expeditionen.filter((x) => x.offen) as x (x.id)}<span class="fahne" aria-hidden="true" data-karte-expedition={x.id}>⚑</span>{/each}
      </button>
    {/each}
  </figure>
  {#if ausgewaehlt}
    {@const ortDef = AUSFLUGSZIELE[ausgewaehlt]}
    <div class="karten-aktion" data-karte-aktion={ausgewaehlt}>
      <strong class="aktion-ort">{ortDef.name}{#if ortDef.reiten}<span class="klein leise"> · im Flug</span>{:else if ortDef.amHof}<span class="klein leise"> · kein besonderer Tag</span>{/if}</strong>
      {#if vorhabenListe.length > 1}
        <select class="karten-wahl" value={vorhaben?.schluessel ?? ''} onchange={(ev) => (vorhabenWahl = ev.currentTarget.value)} aria-label="Vorhaben" data-karte-vorhaben>
          {#each vorhabenListe as v (v.schluessel)}
            <option value={v.schluessel}>{v.titel}</option>
          {/each}
        </select>
      {:else if vorhaben}
        <span class="klein">{vorhaben.titel}</span>
      {:else}
        <span class="klein leise">Keine offene Spur am Hof.</span>
      {/if}
      {#if vorhaben}
        <select class="karten-wahl" value={drachenId ?? ''} onchange={(ev) => (drachenWahl = ev.currentTarget.value)} disabled={drachen.length === 0} aria-label="Drache" data-karte-drache>
          {#each drachen as d (d.id)}
            <option value={d.id}>{d.rufname}</option>
          {/each}
        </select>
        <span data-karte-aufbrechen>
          <Aktionsknopf art="klein" grund={vorhaben.grund} onclick={brecheAuf}>
            <Piktogramm name="stern" /> {ortDef.amHof ? 'Am Hof nachgehen' : 'Aufbrechen'}
          </Aktionsknopf>
        </span>
      {/if}
      {#if kartenAnsicht(orte[ausgewaehlt]) === 'unbesucht'}<AusflugPlanen art="klein leise" />{/if}
      {#each orte[ausgewaehlt].expeditionen as x (x.id)}
        {#if x.unterwegs}
          <span class="klein leise" data-karte-unterwegs={x.id}>Expedition {x.name}: unterwegs</span>
        {:else if x.offen}
          <button class="knopf leise klein" type="button" data-karte-expedition-planen={x.id} onclick={() => oberflaeche.oeffne({ art: 'expedition', expedition: x.id })}>
            <span class="fahne" aria-hidden="true">⚑</span> Expedition planen: {x.name}
          </button>
        {/if}
      {/each}
      {#if hatBuchseite}
        <button class="knopf klein leise" type="button" data-karte-buch onclick={() => oberflaeche.oeffne({ art: 'abenteuerbuch', ziel: ausgewaehlt! })}>
          <Piktogramm name="buch" /> Im Buch lesen
        </button>
      {/if}
    </div>
  {/if}
  <p class="klein leise legende">
    <span><span class="kreuz" aria-hidden="true">✕</span> Schatz gefunden</span>
    <span><span class="offen" aria-hidden="true">?</span> Spur offen</span>
    <span><span class="fahne" aria-hidden="true">⚑</span> Expedition<Info von="expedition" /></span>
    <span><span class="kreis" aria-hidden="true">○</span> {KARTEN_ANSICHT_TEXT.unbesucht}</span>
    <span>gestrichelt: nur gehört<Info von="wandkarte" /></span>
  </p>
  {#if wegeNebenKarte}<div class="karten-wege">{@render wege()}</div>{/if}
  {#snippet fuss()}
    {#if !wegeNebenKarte}{@render wege()}{/if}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .wandkarte {
    position: relative;
    margin: 0 auto;
    width: min(100%, calc((100svh - 22rem) * 4 / 3));
    border: 6px solid var(--holz);
    border-radius: 2px;
    box-shadow: var(--schatten);
    background: var(--papier-hell);
  }
  .wandkarte img {
    display: block;
    width: 100%;
    height: 100%;
  }
  .ort {
    position: absolute;
    transform: translate(-50%, -50%);
    display: flex;
    gap: 0.25rem;
    align-items: center;
    padding: 0.15rem 0.5rem;
    border: 1.5px solid var(--tinte);
    border-radius: 2px;
    background: var(--papier-hell);
    font: italic 600 var(--groesse-klein) var(--schrift-titel);
    color: var(--tinte);
    white-space: nowrap;
  }
  .ort.fest {
    border-style: double;
    border-width: 3px;
  }
  button.ort {
    cursor: var(--zeiger-benutzen);
    box-shadow: var(--schatten-etikett-flach);
  }
  button.ort:hover {
    /* Lasur über deckendem Papier: sonst scheint die Karte durch die Schrift */
    background: linear-gradient(var(--wasch-tief), var(--wasch-tief)), var(--papier-hell);
  }
  button.ort:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }
  .ort.gewaehlt {
    background: linear-gradient(var(--wasch-tief), var(--wasch-tief)), var(--papier-hell);
    box-shadow: 0 0 0 2px var(--glut);
  }
  /* bleibt am unteren Rand sichtbar, auch wenn die Karte die Höhe füllt: Sonst scheint ein Klick auf einen Ort nichts zu tun */
  .karten-aktion {
    position: sticky;
    bottom: 0;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.45rem 0.65rem;
    margin: 0.6rem auto 0;
    padding: 0.45rem 0.75rem;
    border: 1px solid var(--tinte-hauch);
    border-radius: 3px;
    background: var(--papier-hell);
    box-shadow: var(--schatten-etikett-flach);
  }
  .aktion-ort {
    font-family: var(--schrift-titel);
  }
  .karten-wahl {
    font: inherit;
    font-size: var(--groesse-klein);
    padding: 0.15rem 0.45rem;
    border: 1px solid var(--tinte-leise);
    border-radius: 3px;
    background: var(--papier-hell);
    color: var(--tinte);
  }
  /* blass über Rand, Schriftton und Schriftgewicht, nicht über Deckkraft: Die Schrift behält ihren Kontrast */
  .ziel[data-ansicht='unbesucht'] {
    border-color: var(--tinte-hauch);
    font-weight: 400;
    color: var(--tinte-leise);
  }
  .ziel[data-ansicht='gehoert'] {
    border-style: dashed;
    /* deckend: über gemaltem Wasser oder Fels bleibt die Schrift lesbar (Kontrast) */
    background: var(--papier-hell);
  }
  .ziel[data-ansicht='abgeschlossen'] {
    border-color: var(--rote-tinte);
  }
  .kreuz {
    font-style: normal;
    font-weight: 700;
    color: var(--rote-tinte);
  }
  .offen {
    font-style: normal;
    font-weight: 700;
    color: var(--glut-tief);
  }
  .fahne,
  .kreis {
    font-style: normal;
    color: var(--tinte-leise);
  }
  .knopf .fahne {
    color: inherit;
  }
  .legende {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1.2rem;
    justify-content: center;
    max-width: none;
    margin: 0.6rem 0 0;
  }
  @media (hover: none) and (pointer: coarse) {
    button.ort {
      min-height: 2.5rem;
    }
  }
  /* Smartphone quer: Karte links in voller Höhe, Auswahl und Legende daneben (ADR 0066) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .wandkarte {
      float: left;
      width: min(58%, calc((100svh - 4.9rem) * 4 / 3));
      margin-right: 0.9rem;
      border-width: 4px;
    }
    .karten-aktion {
      position: static;
      flex-direction: column;
      align-items: stretch;
    }
    .legende {
      display: grid;
      justify-content: start;
      margin: 0;
    }
    .karten-wege {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 0.3rem;
      margin-top: 0.6rem;
    }
    /* Lange Beschriftungen brechen um, statt aus der Spalte zu ragen */
    :is(.karten-wege, .karten-aktion) :global(.knopf) {
      min-width: 0;
      max-width: 100%;
      padding-inline: 0.2rem;
      font-size: 0.95rem;
      line-height: 1.1;
      white-space: normal;
    }
  }
</style>
