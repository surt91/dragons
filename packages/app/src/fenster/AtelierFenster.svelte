<!--
  Atelier der Malerin (ADR 0010, Entscheidung 2026-11-29):
  - Ohne eingerichteten Bildserver hängt an der Tür das Schild „Die Malerin ist verreist“ und führt direkt zur
    Server-Einrichtung.
  - Das Wappen des Gestüts ändert nur die Malerin (auch ohne laufenden Bildserver, Entscheidung 2026-11-17).
  - Mit eingerichtetem Bildserver malt sie Drachen-Porträts und dekoriert alle begehbaren Haupträume mit
    Entwurfsauswahl (2–3 Entwürfe), Nieten-/Strukturprüfung und Musterbuch um.
-->
<script lang="ts">
  import {
    DEKO_RAEUME, WAPPEN_FARBEN, WAPPEN_SYMBOLE, WAPPEN_VORGABE, type DekoRaumId, type Wappen, type WappenFarbe,
    type WappenSymbol, aendereWappen, beauftrageUmdekorieren, eigeneDrachen, erstatteUmdekorieren,
    istUmdekorierenKostenlosNachAusbau, pruefeUmdekorieren, pruefeWappenAenderung, sichtbareInfo, umdekorierPreis,
    wappenAendernPreis,
  } from '@drachen/kern';
  import { onMount } from 'svelte';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import WappenBild from '../lib/komponenten/WappenBild.svelte';
  import { atelierDeko } from '../lib/atelier-deko.svelte.ts';
  import {
    bauePortraetPrompt, entfernePortraet, ladeBildserver, ladePortraets, maleDrachenPortraet, pruefeBildserver,
    speichereBildserver,
  } from '../lib/bildserver.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { formatGold } from '../lib/texte.ts';
  import {
    DEKO_RAUM_META, STIL_VORSCHLAEGE, type ErzeugterEntwurf, ausbauHinweisFuerRaum, dekoZieleFuerRaum,
    erzeugeDekoEntwuerfe, stilNachHauptdrache,
  } from '../lib/umdekorieren.ts';
  import { FARBEN_DER_WAHL, SYMBOLE_DER_WAHL } from '../lib/wappen.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';

  interface Props {
    schliessen: () => void;
  }

  type AtelierReiter = 'umdekorieren' | 'portraets' | 'wappen' | 'server';

  let { schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const aktuellesWappen = $derived<Wappen>(s.gestuet.wappen);

  const startKonfig = ladeBildserver();
  let konfig = $state(startKonfig);
  let reiter = $state<AtelierReiter>(startKonfig ? 'umdekorieren' : 'server');
  let adresse = $state(startKonfig?.adresse ?? 'http://localhost:8188');
  let kopfzeile = $state(startKonfig?.kopfzeile ?? '');
  let serverStatus = $state<string | null>(null);
  let prueft = $state(false);

  // ---- Porträts
  let portraets = $state<Record<string, string>>(ladePortraets());
  let maltId = $state<string | null>(null);
  let malMeldung = $state<string | null>(null);

  // ---- Wappen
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

  // ---- Umdekorieren
  let dekoRaum = $state<DekoRaumId>('kontor');
  const dekoZiele = $derived(dekoZieleFuerRaum(s, dekoRaum));
  let zielIndex = $state(0);
  const aktivesZiel = $derived(dekoZiele[zielIndex] ?? dekoZiele[0] ?? null);
  let dekoBeschreibung = $state('');
  let dekoLaeuft = $state(false);
  let dekoMeldung = $state<string | null>(null);

  interface EntwurfsVorschau {
    readonly entwurf: ErzeugterEntwurf;
    readonly url: string;
  }
  let vorschauen = $state.raw<readonly EntwurfsVorschau[]>([]);
  let vorschauBeschreibung = $state('');

  $effect(() => {
    void atelierDeko.lade();
  });

  $effect(() => {
    if (zielIndex >= dekoZiele.length) zielIndex = 0;
  });

  $effect(() => {
    // Vorbelegung nach Ausbau, falls noch nichts eingetippt ist
    const gemerkt = s.atelier.deko[dekoRaum]?.beschreibung;
    if (!dekoBeschreibung.trim() && gemerkt) dekoBeschreibung = gemerkt;
  });

  // Bezahlte Entwürfe der Malerin sind weg, wenn das Fenster zugeht, auch solange sie noch malt
  onMount(() => oberflaeche.meldeEntwurf(() => dekoLaeuft || vorschauen.length > 0, () => 'Die Entwürfe der Malerin gehen verloren.'));

  // Object-URLs beim Verlassen des Fensters freigeben
  $effect(() => () => {
    for (const v of vorschauen) URL.revokeObjectURL(v.url);
  });

  const dekoPreis = $derived(umdekorierPreis(s, dekoRaum));
  const dekoKostenlos = $derived(istUmdekorierenKostenlosNachAusbau(s, dekoRaum));
  const dekoAusbauHinweis = $derived(ausbauHinweisFuerRaum(s, dekoRaum));
  const dekoGrund = $derived(aktivesZiel ? pruefeUmdekorieren(s, dekoRaum, dekoBeschreibung) : 'Dieser Raum ist noch nicht gebaut.');
  const drachenStil = $derived(stilNachHauptdrache(s));
  const musterbuchSatz = $derived(aktivesZiel ? (atelierDeko.datensaetze[aktivesZiel.bildId] ?? null) : null);

  function verwerfeVorschauen(): void {
    for (const v of vorschauen) URL.revokeObjectURL(v.url);
    vorschauen = [];
  }

  async function starteUmdekorieren(): Promise<void> {
    if (!konfig || !aktivesZiel || dekoLaeuft) return;
    const wunsch = dekoBeschreibung.trim();
    const grund = pruefeUmdekorieren(s, dekoRaum, wunsch);
    if (grund) {
      dekoMeldung = grund;
      return;
    }
    verwerfeVorschauen();
    dekoLaeuft = true;
    dekoMeldung = 'Die Malerin richtet ihre Farben her …';
    let bezahlt = 0;
    let vorher: { readonly stufe: number; readonly beschreibung: string } | null = null;
    try {
      const ok = spiel.tue((st) => {
        const res = beauftrageUmdekorieren(st, dekoRaum, wunsch);
        bezahlt = res.bezahlt;
        vorher = res.vorher;
        return res.stand;
      });
      if (!ok) {
        dekoLaeuft = false;
        return;
      }
      const ergebnis = await erzeugeDekoEntwuerfe(konfig, aktivesZiel, wunsch, {
        anzahl: 3,
        onFortschritt: (text) => (dekoMeldung = text),
      });
      if (ergebnis.entwuerfe.length === 0) {
        spiel.tue((st) => erstatteUmdekorieren(st, dekoRaum, bezahlt, vorher));
        dekoMeldung = bezahlt > 0
          ? `„Damit bin ich nicht zufrieden“ – alle Entwürfe verworfen, ${formatGold(bezahlt)} erstattet.`
          : '„Damit bin ich nicht zufrieden“ – kein Entwurf hat die Prüfung bestanden.';
        return;
      }
      vorschauBeschreibung = wunsch;
      vorschauen = ergebnis.entwuerfe.map((e) => ({ entwurf: e, url: URL.createObjectURL(e.blob) }));
      dekoMeldung = ergebnis.verworfen > 0
        ? `${ergebnis.entwuerfe.length} Entwürfe bereit (${ergebnis.verworfen} schwache aussortiert).`
        : `${ergebnis.entwuerfe.length} Entwürfe bereit – wähle deinen Favoriten.`;
    } catch (err) {
      spiel.tue((st) => erstatteUmdekorieren(st, dekoRaum, bezahlt, vorher));
      const text = err instanceof Error ? err.message : 'Das Umdekorieren ist fehlgeschlagen.';
      dekoMeldung = bezahlt > 0 ? `${text} (${formatGold(bezahlt)} erstattet.)` : text;
    } finally {
      dekoLaeuft = false;
    }
  }

  async function uebernehmeEntwurf(v: EntwurfsVorschau): Promise<void> {
    if (!aktivesZiel) return;
    await atelierDeko.uebernehmeFassung({
      id: v.entwurf.id,
      bildId: aktivesZiel.bildId,
      raum: dekoRaum,
      beschreibung: vorschauBeschreibung || dekoBeschreibung.trim(),
      seed: v.entwurf.seed,
      erstelltAm: Date.now(),
      blob: v.entwurf.blob,
    });
    verwerfeVorschauen();
    dekoMeldung = `Neuer Stil für ${aktivesZiel.titel} übernommen und im Musterbuch abgelegt.`;
  }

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
    <div class="atelier-reisen" data-atelier-zustand="verschlossen">
      <img class="atelier-reisen-bild" src={bildUrl('stadt/atelier-auf-reisen')} alt="Eingangstür des Ateliers mit einem Holzschild „Auf Reisen“" draggable="false" />
      <p class="atelier-schild">
        <strong>Schild an der Tür:</strong> „Auf Reisen.“ <Info von="atelier" />
      </p>
    </div>
  {:else}
    <p class="klein" data-atelier-zustand="offen">
      „Sag mir, was ich dir malen darf: Räume, Porträts oder ein neues Wappen.“ <Info von="atelier" />
    </p>
  {/if}

  <nav class="atelier-reiter" aria-label="Bereiche des Ateliers">
    {#if konfig}
      <button class="knopf umschalter" type="button" aria-pressed={reiter === 'umdekorieren'} onclick={() => (reiter = 'umdekorieren')}>Räume umdekorieren</button>
      <button class="knopf umschalter" type="button" aria-pressed={reiter === 'portraets'} onclick={() => (reiter = 'portraets')}>Drachen-Porträts</button>
    {/if}
    <button class="knopf umschalter" type="button" aria-pressed={reiter === 'wappen'} onclick={() => (reiter = 'wappen')}>Wappen ändern</button>
    <button class="knopf umschalter" type="button" aria-pressed={reiter === 'server'} onclick={() => (reiter = 'server')}>Bildserver</button>
  </nav>

  {#if reiter === 'umdekorieren' && konfig}
    <div class="atelier-deko" data-atelier-umdekorieren>
      <div class="atelier-deko-wahl">
        <label class="atelier-feld">
          <span class="klein"><strong>Raum</strong></span>
          <select bind:value={dekoRaum} onchange={() => { zielIndex = 0; verwerfeVorschauen(); dekoMeldung = null; }}>
            {#each DEKO_RAEUME as r (r)}
              <option value={r}>{DEKO_RAUM_META[r].name}{istUmdekorierenKostenlosNachAusbau(s, r) ? ' (Ausbau – kostenlos)' : ''}</option>
            {/each}
          </select>
        </label>

        {#if dekoZiele.length > 1}
          <label class="atelier-feld">
            <span class="klein"><strong>Ansicht / Abschnitt</strong></span>
            <select bind:value={zielIndex} onchange={() => { verwerfeVorschauen(); dekoMeldung = null; }}>
              {#each dekoZiele as z, idx (z.bildId)}
                <option value={idx}>{z.titel}{atelierDeko.urlFuer(z.bildId) ? ' · umdekoriert' : ''}</option>
              {/each}
            </select>
          </label>
        {/if}
      </div>

      {#if aktivesZiel}
        <div class="atelier-deko-aktuell">
          <img
            class="atelier-deko-bild"
            src={atelierDeko.urlFuer(aktivesZiel.bildId) ?? bildUrl(aktivesZiel.bildId)}
            alt="Aktuelle Ansicht: {aktivesZiel.titel}"
          />
          <div class="atelier-deko-info">
            <p class="klein"><strong>{aktivesZiel.titel}</strong></p>
            <p class="klein leise">{atelierDeko.urlFuer(aktivesZiel.bildId) ? 'Umdekoriert' : 'Standard-Ansicht'}</p>
            {#if dekoAusbauHinweis}<p class="klein"><strong>{dekoAusbauHinweis}</strong></p>{/if}
            {#if atelierDeko.urlFuer(aktivesZiel.bildId)}
              <button class="knopf leise klein" type="button" onclick={() => atelierDeko.waehleFassung(aktivesZiel.bildId, null)}>
                Original nutzen
              </button>
            {/if}
          </div>
        </div>

        <label class="atelier-feld">
          <span class="klein"><strong>Gewünschter Stil</strong></span>
          <input type="text" bind:value={dekoBeschreibung} placeholder="z. B. Kupfer und buntes Glas, Blumenkästen …" disabled={dekoLaeuft} />
        </label>

        <div class="atelier-stil-chips" aria-label="Stil-Vorschläge">
          {#each STIL_VORSCHLAEGE as v (v.name)}
            <button class="knopf leise klein" type="button" disabled={dekoLaeuft} onclick={() => (dekoBeschreibung = v.text)}>{v.name}</button>
          {/each}
          {#if drachenStil}
            <button class="knopf leise klein" type="button" disabled={dekoLaeuft} onclick={() => (dekoBeschreibung = drachenStil.text)}>{drachenStil.name}</button>
          {/if}
        </div>

        <div class="atelier-aktionen">
          <Aktionsknopf grund={dekoLaeuft ? 'Die Malerin arbeitet bereits …' : dekoGrund} onclick={starteUmdekorieren}>
            {#if dekoLaeuft}
              Malt Entwürfe …
            {:else if dekoKostenlos}
              Entwürfe malen (kostenlos nach Ausbau)
            {:else}
              Entwürfe malen ({formatGold(dekoPreis)})
            {/if}
          </Aktionsknopf>
          {#if vorschauen.length > 0}
            <button class="knopf leise klein" type="button" onclick={verwerfeVorschauen}>Entwürfe verwerfen</button>
          {/if}
        </div>

        {#if dekoMeldung}<p class="klein">{dekoMeldung}</p>{/if}

        {#if vorschauen.length > 0}
          <div class="atelier-entwuerfe" data-atelier-entwuerfe>
            {#each vorschauen as v, idx (v.entwurf.id)}
              <div class="atelier-entwurf-karte">
                <img src={v.url} alt="Entwurf {idx + 1} für {aktivesZiel.titel}" />
                <button class="knopf leise klein" type="button" onclick={() => uebernehmeEntwurf(v)}>Entwurf {idx + 1} übernehmen</button>
              </div>
            {/each}
          </div>
        {/if}

        {#if musterbuchSatz && musterbuchSatz.fassungen.length > 0}
          <div class="atelier-musterbuch" data-atelier-musterbuch>
            <p class="klein"><strong>Musterbuch ({musterbuchSatz.fassungen.length})</strong></p>
            <ul class="liste-schlicht">
              {#each musterbuchSatz.fassungen as f (f.id)}
                {@const aktiv = musterbuchSatz.aktivId === f.id}
                <li class="atelier-zeile">
                  <span class="klein">
                    <strong>{aktiv ? 'Aktiv · ' : ''}</strong>{f.beschreibung}
                  </span>
                  <span class="atelier-aktionen">
                    {#if !aktiv}
                      <button class="knopf leise klein" type="button" onclick={() => atelierDeko.waehleFassung(aktivesZiel.bildId, f.id)}>Aufhängen</button>
                    {/if}
                    <button class="knopf leise klein" type="button" onclick={() => atelierDeko.entferneFassung(aktivesZiel.bildId, f.id)}>Entfernen</button>
                  </span>
                </li>
              {/each}
            </ul>
          </div>
        {/if}
      {:else}
        <p class="klein leise">Dieser Raum muss zuerst gebaut werden.</p>
      {/if}
    </div>
  {:else if reiter === 'portraets' && konfig}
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
              <button class="knopf leise klein" type="button" disabled={maltId !== null} onclick={() => auftragPortraet(d.id)}>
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
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .atelier-reisen {
    display: grid;
    grid-template-columns: 11rem minmax(0, 1fr);
    gap: 0.85rem;
    align-items: center;
    margin-bottom: 0.75rem;
  }
  .atelier-reisen-bild {
    width: 100%;
    height: auto;
    border-radius: var(--rund-klein);
    border: 1px solid var(--linie);
    display: block;
  }
  .atelier-schild {
    padding: 0.55rem 0.7rem;
    background: var(--papier-hell, rgb(255 250 238 / 0.6));
    border: 1px dashed rgb(110 80 40 / 0.45);
    border-radius: 3px;
    margin: 0;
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
  .atelier-deko {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
  }
  .atelier-deko-wahl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: 0.6rem;
  }
  .atelier-deko-aktuell {
    display: grid;
    grid-template-columns: minmax(10rem, 15rem) 1fr;
    gap: 0.85rem;
    align-items: start;
    padding: 0.5rem;
    background: var(--papier-hell, rgb(255 250 238 / 0.5));
    border: 1px solid rgb(110 80 40 / 0.25);
    border-radius: 3px;
  }
  .atelier-deko-bild {
    width: 100%;
    height: auto;
    max-height: 8.5rem;
    object-fit: cover;
    border-radius: 2px;
    border: 1px solid rgb(110 80 40 / 0.3);
  }
  .atelier-deko-info {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    align-items: flex-start;
  }
  .atelier-stil-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .atelier-entwuerfe {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
    gap: 0.65rem;
  }
  .atelier-entwurf-karte {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    padding: 0.4rem;
    background: var(--papier-hell, rgb(255 250 238 / 0.6));
    border: 1px solid rgb(110 80 40 / 0.3);
    border-radius: 3px;
  }
  .atelier-entwurf-karte img {
    width: 100%;
    height: auto;
    max-height: 9rem;
    object-fit: cover;
    border-radius: 2px;
  }
  .atelier-musterbuch {
    padding-top: 0.4rem;
    border-top: 1px solid rgb(110 80 40 / 0.25);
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
