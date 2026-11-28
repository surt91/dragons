<!--
  Atelier der Malerin (Kern-1.0, kuenstler.md):
  - Ohne eingerichteten Bildserver hängt an der Tür das Schild „Die Malerin ist verreist“ und führt direkt zur
    Server-Einrichtung.
  - Das Wappen des Gestüts ändert nur die Malerin (auch ohne laufenden Bildserver, Entscheidung 2026-11-17).
  - Mit eingerichtetem Bildserver malt sie Drachen-Porträts zur Laufzeit.
-->
<script lang="ts">
  import {
    WAPPEN_FARBEN, WAPPEN_SYMBOLE, WAPPEN_VORGABE, type Wappen, type WappenFarbe, type WappenSymbol,
    aendereWappen, eigeneDrachen, pruefeWappenAenderung, sichtbareInfo, wappenAendernPreis,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import WappenBild from '../lib/komponenten/WappenBild.svelte';
  import {
    bauePortraetPrompt, entfernePortraet, ladeBildserver, ladePortraets, maleDrachenPortraet, pruefeBildserver,
    speichereBildserver,
  } from '../lib/bildserver.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { formatGold } from '../lib/texte.ts';
  import { FARBEN_DER_WAHL, SYMBOLE_DER_WAHL } from '../lib/wappen.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';

  interface Props {
    schliessen: () => void;
  }

  type AtelierReiter = 'portraets' | 'wappen' | 'server';

  let { schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const aktuellesWappen = $derived<Wappen>(s.gestuet.wappen ?? WAPPEN_VORGABE);

  const startKonfig = ladeBildserver();
  let konfig = $state(startKonfig);
  let reiter = $state<AtelierReiter>(startKonfig ? 'portraets' : 'server');
  let adresse = $state(startKonfig?.adresse ?? 'http://localhost:8188');
  let kopfzeile = $state(startKonfig?.kopfzeile ?? '');
  let serverStatus = $state<string | null>(null);
  let prueft = $state(false);

  let portraets = $state<Record<string, string>>(ladePortraets());
  let maltId = $state<string | null>(null);
  let malMeldung = $state<string | null>(null);

  let entwurfFeld = $state<WappenFarbe>(WAPPEN_VORGABE.feld);
  let entwurfFigur = $state<WappenFarbe>(WAPPEN_VORGABE.figur);
  let entwurfSymbol = $state<WappenSymbol>(WAPPEN_VORGABE.symbol);

  $effect(() => {
    entwurfFeld = aktuellesWappen.feld;
    entwurfFigur = aktuellesWappen.figur;
    entwurfSymbol = aktuellesWappen.symbol;
  });

  const entwurf = $derived<Wappen>({ feld: entwurfFeld, figur: entwurfFigur, symbol: entwurfSymbol });
  const wappenGrund = $derived(pruefeWappenAenderung(s, entwurf));
  const wappenPreis = $derived(wappenAendernPreis(s));
  const drachen = $derived(eigeneDrachen(s));

  async function verbinde(): Promise<void> {
    prueft = true;
    serverStatus = 'Prüfe Verbindung …';
    const ergebnis = await pruefeBildserver({ adresse, kopfzeile });
    serverStatus = ergebnis.meldung;
    prueft = false;
  }

  function speichereServer(): void {
    const sauber = adresse.trim();
    if (!sauber) {
      speichereBildserver(null);
      konfig = null;
      serverStatus = 'Bildserver entfernt – die Malerin ist wieder auf Reisen.';
      return;
    }
    const neu = { adresse: sauber, ...(kopfzeile.trim() ? { kopfzeile: kopfzeile.trim() } : {}) };
    speichereBildserver(neu);
    konfig = ladeBildserver();
    serverStatus = 'Bildserver gespeichert.';
  }

  function trenneServer(): void {
    speichereBildserver(null);
    konfig = null;
    serverStatus = 'Bildserver getrennt – das Atelier ist verschlossen.';
  }

  async function auftragPortraet(drachenId: string): Promise<void> {
    if (!konfig) return;
    const d = s.drachen[drachenId];
    if (!d) return;
    maltId = drachenId;
    malMeldung = `Die Malerin grundiert die Leinwand für ${kurzname(d)} …`;
    try {
      const info = sichtbareInfo(s, drachenId);
      const prompt = bauePortraetPrompt(kurzname(d), info.art, drachenAussehen(s, drachenId));
      const url = await maleDrachenPortraet(konfig, drachenId, prompt);
      portraets = { ...portraets, [drachenId]: url };
      malMeldung = `Das Porträt von ${kurzname(d)} ist fertig.`;
    } catch (err) {
      malMeldung = err instanceof Error ? err.message : 'Das Bild konnte nicht gemalt werden.';
    } finally {
      maltId = null;
    }
  }

  function loeschePortraet(drachenId: string): void {
    entfernePortraet(drachenId);
    const kopie = { ...portraets };
    delete kopie[drachenId];
    portraets = kopie;
  }
</script>

<Fenster breite="breit" titel="Atelier der Malerin" untertitel={konfig ? 'Geöffnet' : 'Verschlossen – auf Reisen'} onschliessen={schliessen}>
  {#snippet portraet()}<Portraet name="Malerin" rolle={konfig ? 'Atelier im Gestüt' : 'Auf Reisen'} bild="portraets/malerin" />{/snippet}

  {#if !konfig}
    <p class="atelier-schild" data-atelier-zustand="verschlossen">
      <strong>Schild an der Tür:</strong> „Auf Reisen.“ <Info von="atelier" />
    </p>
  {:else}
    <p class="klein" data-atelier-zustand="offen">
      „Porträts deiner Drachen oder ein neues Wappen.“ <Info von="atelier" />
    </p>
  {/if}

  <nav class="atelier-reiter" aria-label="Bereiche des Ateliers">
    {#if konfig}
      <button class="knopf" class:leise={reiter !== 'portraets'} type="button" onclick={() => (reiter = 'portraets')}>Drachen-Porträts</button>
    {/if}
    <button class="knopf" class:leise={reiter !== 'wappen'} type="button" onclick={() => (reiter = 'wappen')}>Wappen ändern</button>
    <button class="knopf" class:leise={reiter !== 'server'} type="button" onclick={() => (reiter = 'server')}>Bildserver</button>
  </nav>

  {#if reiter === 'portraets' && konfig}
    {#if malMeldung}<p class="klein">{malMeldung}</p>{/if}
    {#if drachen.length === 0}
      <p class="klein leise">Derzeit leben keine Drachen im Gestüt.</p>
    {:else}
      <ul class="liste-schlicht">
        {#each drachen as d (d.id)}
          {@const bild = portraets[d.id]}
          <li class="atelier-zeile">
            <span class="atelier-drache">
              {#if bild}
                <img class="atelier-thumb" src={bild} alt="Gemaltes Porträt von {kurzname(d)}" />
              {:else}
                <DrachenKopf aussehen={drachenAussehen(s, d.id)} groesse={44} />
              {/if}
              <span>
                <strong>{kurzname(d)}</strong><br />
                <span class="klein leise">{bild ? 'Gemaltes Porträt vorhanden' : 'Standard-Darstellung'}</span>
              </span>
            </span>
            <span class="atelier-aktionen">
              <button class="knopf klein" type="button" disabled={maltId !== null} onclick={() => auftragPortraet(d.id)}>
                {maltId === d.id ? 'Malt …' : bild ? 'Neu malen' : 'Porträt malen'}
              </button>
              {#if bild}
                <button class="knopf leise klein" type="button" onclick={() => loeschePortraet(d.id)}>Original</button>
              {/if}
            </span>
          </li>
        {/each}
      </ul>
    {/if}
  {:else if reiter === 'wappen'}
    <div class="atelier-wappen">
      <div class="atelier-wappen-vorschau">
        <WappenBild wappen={entwurf} groesse="5.5rem" />
        <p class="klein leise">Gebühr: <strong>{formatGold(wappenPreis)}</strong></p>
      </div>
      <div class="atelier-wappen-wahl">
        <label class="atelier-feld">
          <span class="klein"><strong>Schildfarbe (Feld)</strong></span>
          <select bind:value={entwurfFeld}>
            {#each FARBEN_DER_WAHL as f (f)}<option value={f}>{WAPPEN_FARBEN[f]}</option>{/each}
          </select>
        </label>
        <label class="atelier-feld">
          <span class="klein"><strong>Figurfarbe</strong></span>
          <select bind:value={entwurfFigur}>
            {#each FARBEN_DER_WAHL as f (f)}<option value={f}>{WAPPEN_FARBEN[f]}</option>{/each}
          </select>
        </label>
        <label class="atelier-feld">
          <span class="klein"><strong>Wappensymbol</strong></span>
          <select bind:value={entwurfSymbol}>
            {#each SYMBOLE_DER_WAHL as sym (sym)}<option value={sym}>{WAPPEN_SYMBOLE[sym]}</option>{/each}
          </select>
        </label>
        <Aktionsknopf grund={wappenGrund} onclick={() => spiel.tue((st) => aendereWappen(st, entwurf), 'Die Malerin hat das neue Wappen gemalt.')}>
          Wappen malen lassen ({formatGold(wappenPreis)})
        </Aktionsknopf>
      </div>
    </div>
  {:else}
    <div class="atelier-server">
      <label class="atelier-feld">
        <span class="klein"><strong>ComfyUI-Server-Adresse</strong></span>
        <input type="url" bind:value={adresse} placeholder="http://localhost:8188" />
      </label>
      <label class="atelier-feld">
        <span class="klein"><strong>Zugangs-Header</strong></span>
        <input type="text" bind:value={kopfzeile} placeholder="optional, z. B. Authorization: Bearer …" />
      </label>
      <div class="atelier-aktionen">
        <button class="knopf leise" type="button" disabled={prueft} onclick={verbinde}>{prueft ? 'Prüfe …' : 'Verbindung prüfen'}</button>
        <button class="knopf" type="button" onclick={speichereServer}>Speichern</button>
        {#if konfig}
          <button class="knopf leise" type="button" onclick={trenneServer}>Trennen</button>
        {/if}
      </div>
      {#if serverStatus}<p class="klein">{serverStatus}</p>{/if}
    </div>
  {/if}

  {#snippet fuss()}
    <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .atelier-schild {
    padding: 0.55rem 0.7rem;
    background: var(--papier-hell, rgb(255 250 238 / 0.6));
    border: 1px dashed rgb(110 80 40 / 0.45);
    border-radius: 3px;
  }
  .atelier-reiter {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin: 0.6rem 0;
  }
  .atelier-zeile {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.8rem;
    padding: 0.45rem 0;
    border-bottom: 1px solid rgb(110 80 40 / 0.18);
  }
  .atelier-drache {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }
  .atelier-thumb {
    width: 44px;
    height: 44px;
    object-fit: cover;
    border-radius: 3px;
    border: 1px solid rgb(110 80 40 / 0.35);
  }
  .atelier-aktionen {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .atelier-wappen {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1.2rem;
    align-items: start;
  }
  .atelier-wappen-vorschau {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
    padding: 0.6rem 0.9rem;
    background: var(--papier-hell, rgb(255 250 238 / 0.55));
    border: 1px solid rgb(110 80 40 / 0.25);
    border-radius: 3px;
  }
  .atelier-wappen-wahl,
  .atelier-server {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .atelier-feld {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }
  .atelier-feld input,
  .atelier-feld select {
    padding: 0.35rem 0.5rem;
    border: 1px solid rgb(110 80 40 / 0.35);
    border-radius: 3px;
    background: var(--papier-hell, #fffdf7);
    color: var(--tinte);
    font: inherit;
  }
</style>
