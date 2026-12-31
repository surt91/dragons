<!--
  Planung einer Expedition (design/systeme/abenteuer.md; ADR 0025): Dauer wählen, einen Drachen mit seiner Einschätzung
  (leicht, machbar, schwer), darunter die Aufschlüsselung für den gewählten Drachen (Werte als
  Wort, Wesen, Dauer, Versuche), die feste Begleitung (ADR 0037), die Ausrüstung des Gestüts (vorhanden oder nicht, was die Werkbank
  macht), die Kosten. „Aufbrechen“ fragt einmal nach, weil der Drache dann wochenlang fort ist. Ist schon ein Drache
  unterwegs, sagt das Fenster, wohin und bis wann. Alles kommt aus dem Kern (`expeditionsPlanung`, `pruefeExpedition`,
  `brecheAuf`, `unterwegs`). Erreichbar aus dem Abenteuerbuch (Knopf „Planen“ an der Expedition) und von der Wandkarte (Ort mit Fähnchen).
-->
<script lang="ts">
  import {
    EINFLUSS_NAMEN, EXPEDITION_TEXTE, aufnahmen, brecheAuf, expeditionsPlanung, pruefeExpedition, type ProbenEinschaetzung, sprichSzene, unterwegs,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { formatGold } from '../lib/texte.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { anzahl } from '../raeume/hilfen.ts';
  import { reisebild } from '../raeume/reisebilder.ts';

  let { expedition, schliessen }: { expedition: string; schliessen: () => void } = $props();

  const s = $derived(spiel.stand);
  let wochenWahl = $state<number | null>(null);
  /** Die Planung des Kerns; `null`, wenn das Gestüt die Expedition (noch) nicht kennt. */
  const planung = $derived.by(() => {
    try {
      return expeditionsPlanung(s, expedition, wochenWahl ?? undefined);
    } catch {
      return null;
    }
  });
  let drachenWahl = $state<string | null>(null);
  /** Gewählter Drache: die Wahl, sonst der erste, der aufbrechen kann. */
  const drachenId = $derived(
    planung ? (drachenWahl ?? planung.kandidaten.find((k) => k.grund === null)?.drachenId ?? planung.kandidaten[0]?.drachenId ?? null) : null,
  );
  const gewaehlt = $derived(planung?.kandidaten.find((k) => k.drachenId === drachenId) ?? null);
  const grund = $derived(planung ? (drachenId ? pruefeExpedition(s, expedition, drachenId, planung.wochen) : EXPEDITION_TEXTE.keinDrache) : null);
  const weg = $derived(unterwegs(s).find((u) => u.expedition === expedition) ?? null);
  let frage = $state(false);

  const EINSCHAETZUNG = { leicht: 'leicht', machbar: 'machbar', schwer: 'schwer' } as const satisfies Record<ProbenEinschaetzung, string>;
  const TON = { leicht: 'moos', machbar: '', schwer: 'glut' } as const satisfies Record<ProbenEinschaetzung, string>;

  function aufbrechen(): void {
    frage = false;
    if (!planung || !drachenId) return;
    const name = planung.kandidaten.find((k) => k.drachenId === drachenId)?.name ?? 'Der Drache';
    const ok = spiel.tue((st) => brecheAuf(st, expedition, drachenId, planung.wochen), `${name} bricht auf: ${planung.expedition.name}.`);
    if (ok) schliessen();
  }
</script>

{#if planung}
  {@const x = planung.expedition}
  {@const bild = reisebild(x.id, s.woche)}
  <Fenster titel="Expedition" untertitel={x.name} breite="breit" aufnahmen={aufnahmen(sprichSzene(x.beschreibung))} onschliessen={schliessen}>
    {#snippet portraet()}<Portraet bild="portraets/kundschafterin-merle" name={planung.begleitung} rolle="Begleitung" />{/snippet}
    {#if bild}<img class="reisebild" data-reisebild={bild} src={bildUrl(bild)} alt="" draggable="false" />{/if}
    <p class="beschreibung">{x.beschreibung}<Info von="expedition" /></p>
    {#if x.wiederholbar}
      <p class="klein" data-wiederholbar><strong>Wildfang-Reise</strong><Info von="wildfangReise" />{x.versuche > 0 ? ` · ${anzahl(x.versuche, 'Reise', 'Reisen')} bisher` : ''}</p>
      {#if x.grund && !weg}<p class="hinweis-zeile" data-reise-grund>{x.grund}</p>{/if}
    {/if}
    {#if weg}
      <p class="unterwegs" data-unterwegs={weg.drachenId}>
        <Piktogramm name="karte" /> {s.drachen[weg.drachenId]?.rufname ?? 'Ein Drache'} ist unterwegs: {weg.name}. {weg.zurueckText}
      </p>
    {/if}
    <div class="spalten">
      <section>
        <h3>Dauer</h3>
        <div class="dauer" role="radiogroup" aria-label="Dauer">
          {#each x.wochen as w (w)}
            <label class="wahl"><input type="radio" name="dauer" value={w} checked={planung.wochen === w} onchange={() => (wochenWahl = w)} data-dauer={w} /> {anzahl(w, 'Woche', 'Wochen')}</label>
          {/each}
        </div>
        <h3>Es zählt<Info von="expeditionEinschaetzung" /></h3>
        <p>{planung.werte.join(', ')}</p>
        <p class="klein leise">Hilft: {planung.wesen.join(', ')}</p>
        <h3>Ausrüstung<Info von="ausruestung" /></h3>
        <ul class="liste-schlicht ausruestung">
          {#each x.braucht as b (b.id)}
            <li data-braucht={b.id} data-vorhanden={b.vorhanden ? 'ja' : 'nein'}>
              <span class="zeichen" class:fehlt={!b.vorhanden} aria-hidden="true">{b.vorhanden ? '✓' : '✗'}</span>
              {b.name}{#if !b.vorhanden}<span class="klein leise">{b.werkbank ? ' – an der Werkbank' : ' – fehlt'}</span>{/if}
            </li>
          {/each}
        </ul>
        <p>Honorar und Vorräte: <strong>{formatGold(x.kosten)}</strong></p>
        <h3>Begleitung<Info von="kundschafterin" /></h3>
        <p data-kundschafterin>{planung.begleitung} begleitet die Reise gegen das Expeditions-Honorar.</p>
        {#if planung.wildfang}<p class="klein" data-wildfang>Bringt einen Wildfang mit; dafür braucht es eine freie Box.</p>{/if}
      </section>
      <section>
        <h3>Wer geht?</h3>
        <ul class="liste-schlicht drachen" role="radiogroup" aria-label="Drache">
          {#each planung.kandidaten as k (k.drachenId)}
            <li data-kandidat={k.drachenId} data-grund={k.grund ? '' : undefined}>
              <label class="wahl">
                <input type="radio" name="drache" value={k.drachenId} checked={drachenId === k.drachenId} onchange={() => (drachenWahl = k.drachenId)} />
                <strong>{k.name}</strong>
                {#if k.einschaetzung}<span class="abzeichen {TON[k.einschaetzung]}" data-einschaetzung={k.einschaetzung}>{EINSCHAETZUNG[k.einschaetzung]}</span>{/if}
              </label>
              {#if k.grund}<span class="klein leise">{k.grund}</span>{/if}
            </li>
          {/each}
        </ul>
        {#if gewaehlt && gewaehlt.einfluesse.length > 0}
          <h3>Was zählt bei {gewaehlt.name}<Info von="expeditionEinschaetzung" /></h3>
          <ul class="liste-schlicht einfluesse" data-einfluesse>
            {#each gewaehlt.einfluesse as e, i (i)}
              <li data-einfluss={e.art}>
                <span><strong>{EINFLUSS_NAMEN[e.art]}</strong> <span class="klein leise">{e.was}</span></span>
                <span class="wirkung" class:minus={!e.hilft}>{e.wirkung}</span>
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    </div>
    {#snippet fuss()}
      {#if frage}
        <span>{anzahl(planung.wochen, 'Woche', 'Wochen')} fort. Aufbrechen?</span>
        <button class="knopf moos" type="button" data-aufbrechen-ja onclick={aufbrechen}>Ja, aufbrechen</button>
        <button class="knopf leise" type="button" onclick={() => (frage = false)}>Nein</button>
      {:else}
        <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'abenteuerbuch', ziel: x.region })}><Piktogramm name="buch" /> Abenteuerbuch</button>
        <Aktionsknopf {grund} onclick={() => (frage = true)}><Piktogramm name="karte" /> Aufbrechen …</Aktionsknopf>
        <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
      {/if}
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Expedition" breite="schmal" onschliessen={schliessen}><p>Diese Expedition kennt ihr noch nicht.</p></Fenster>
{/if}

<style>
  .spalten {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
    gap: var(--a4);
  }
  section {
    display: grid;
    gap: var(--a2);
    align-content: start;
  }
  h3,
  section p,
  section ul {
    margin: 0;
  }
  /* Kopf des Fensters: das Bild links, Beschreibung und Zustand daneben; schmale Fenster setzen es darüber */
  .reisebild {
    float: left;
    width: min(100%, 20rem);
    aspect-ratio: 3 / 2;
    margin: 0 var(--a4) var(--a3) 0;
    border-radius: 4px;
  }
  .spalten {
    clear: both;
  }
  .beschreibung {
    font-family: var(--schrift-titel);
    font-style: italic;
  }
  .hinweis-zeile,
  .unterwegs {
    font-weight: 600;
    color: var(--glut-tief);
  }
  .dauer {
    display: flex;
    gap: var(--a3);
  }
  .wahl {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
    cursor: var(--zeiger-benutzen);
  }
  .drachen {
    display: grid;
    gap: 0.45rem;
  }
  .drachen li {
    display: grid;
  }
  .einfluesse {
    display: grid;
    gap: 0.3rem;
  }
  .einfluesse li {
    display: flex;
    justify-content: space-between;
    gap: var(--a2);
    align-items: baseline;
  }
  .wirkung {
    font-weight: 700;
    color: var(--moos);
  }
  .wirkung.minus {
    color: var(--rote-tinte);
  }
  .ausruestung li {
    display: flex;
    gap: 0.4rem;
    align-items: baseline;
  }
  .zeichen {
    min-width: 1.2rem;
    color: var(--moos);
    font-weight: 700;
  }
  .zeichen.fehlt {
    color: var(--rote-tinte);
  }
</style>
