<!--
  Atelier der Malerin (ADR 0010, Entscheidung 2026-11-29):
  - Ohne eingerichteten Bildserver hängt an der Tür das Schild „Die Malerin ist verreist“ und führt direkt zur
    Server-Einrichtung.
  - Das Wappen des Gestüts ändert nur die Malerin (auch ohne laufenden Bildserver, Entscheidung 2026-11-17).
  - Mit eingerichtetem Bildserver malt sie Drachen-Porträts und dekoriert alle begehbaren Haupträume mit
    Entwurfsauswahl (2–3 Entwürfe), Nieten-/Strukturprüfung und Musterbuch um. Sie malt weiter, wenn das Fenster zu ist
    (`lib/atelier.svelte.ts`), und schreibt, wenn sie fertig ist; `ziel` schlägt auf, wovon der Brief handelt.
  - Lupe auf der jetzigen Ansicht und auf jedem Entwurf; Haken: `data-atelier-auftrag`, `data-atelier-entwuerfe`.
-->
<script lang="ts">
  import {
    DEKO_RAEUME, WAPPEN_FARBEN, WAPPEN_SYMBOLE, WAPPEN_VORGABE, type DekoRaumId, type Wappen, type WappenFarbe,
    type WappenSymbol, DEKO_RAUM_AKKUSATIV, type AtelierBriefziel, aendereWappen, beauftrageUmdekorieren, eigeneDrachen, erstatteUmdekorieren,
    istUmdekorierenKostenlosNachAusbau, pruefeUmdekorieren, pruefeWappenAenderung, umdekorierPreis,
    wappenAendernPreis,
  } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Grossansicht from '../lib/komponenten/Grossansicht.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import LupeKnopf from '../lib/komponenten/LupeKnopf.svelte';
  import WappenBild from '../lib/komponenten/WappenBild.svelte';
  import { atelier } from '../lib/atelier.svelte.ts';
  import { atelierDeko } from '../lib/atelier-deko.svelte.ts';
  import type { WartenderEntwurf } from '../lib/atelier-speicher.ts';
  import { PORTRAET_VERHAELTNIS, pruefeBildserver } from '../lib/bildserver.ts';
  import { entfernePortraet, ladePortraets } from '../lib/portraetspeicher.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { stadtspruch } from '../lib/spruchwahl.ts';
  import { formatGold } from '../lib/texte.ts';
  import {
    DEKO_RAUM_META, STIL_VORSCHLAEGE, ausbauHinweisFuerRaum, dekoZieleFuerRaum, stilNachHauptdrache,
  } from '../lib/umdekorieren.ts';
  import { FARBEN_DER_WAHL, SYMBOLE_DER_WAHL } from '../lib/wappen.ts';
  import { bild as raumbild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';

  interface Props {
    ziel?: AtelierBriefziel | undefined;
    schliessen: () => void;
  }

  type AtelierReiter = 'umdekorieren' | 'portraets' | 'wappen' | 'server';

  let { ziel, schliessen }: Props = $props();
  const spruch = stadtspruch('malerin');
  const s = $derived(spiel.stand);
  const aktuellesWappen = $derived<Wappen>(s.gestuet.wappen);

  /** Was zuerst aufgeschlagen ist. */
  function startReiter(): AtelierReiter {
    if (!atelier.konfig) return 'server';
    switch (ziel?.art) {
      case 'portraet': return 'portraets';
      case 'entwuerfe': case 'ohneEntwurf': case undefined: return 'umdekorieren';
      default: return ziel satisfies never;
    }
  }

  const startKonfig = atelier.konfig;
  const konfig = $derived(atelier.konfig);
  let reiter = $state<AtelierReiter>(untrack(startReiter));
  let adresse = $state(startKonfig?.adresse ?? 'http://localhost:8188');
  let kopfzeile = $state(startKonfig?.kopfzeile ?? '');
  let serverStatus = $state<string | null>(null);
  let prueft = $state(false);

  // ---- Porträts
  let portraets = $derived.by(() => {
    // Neu lesen, sobald eins fertig ist
    void atelier.portraetVon;
    return ladePortraets();
  });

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
  const auftrag = $derived(s.atelier.auftrag ?? null);
  /** Aufgeschlagen ist, wovon der Brief handelt, sonst der laufende Auftrag, sonst wartende Entwürfe. */
  const start = untrack((): { readonly raum: DekoRaumId; readonly ansicht: string } => {
    if (ziel && ziel.art !== 'portraet') return ziel;
    if (auftrag) return auftrag;
    const wartend = Object.values(atelierDeko.datensaetze).find((x) => x.entwuerfe);
    return wartend?.entwuerfe ? { raum: wartend.entwuerfe.raum, ansicht: wartend.bildId } : { raum: 'kontor', ansicht: '' };
  });
  let dekoRaum = $state<DekoRaumId>(start.raum);
  const dekoZiele = $derived(dekoZieleFuerRaum(s, dekoRaum));
  let zielIndex = $state(untrack(() => Math.max(0, dekoZiele.findIndex((z) => z.bildId === start.ansicht))));
  const aktivesZiel = $derived(dekoZiele[zielIndex] ?? dekoZiele[0] ?? null);
  let dekoBeschreibung = $state('');
  let dekoMeldung = $state<string | null>(null);

  interface EntwurfsVorschau {
    readonly entwurf: WartenderEntwurf;
    readonly url: string;
  }
  let vorschauen = $state.raw<readonly EntwurfsVorschau[]>([]);
  /** Bild unter der Lupe. */
  let gross = $state.raw<{ readonly titel: string; readonly url: string; readonly verhaeltnis: number } | null>(null);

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

  // Object-URLs der wartenden Entwürfe; ein neuer Datensatz löst die alten ab
  $effect(() => {
    const neu = (wartende?.liste ?? []).map((entwurf) => ({ entwurf, url: URL.createObjectURL(entwurf.blob) }));
    vorschauen = neu;
    return () => {
      for (const v of neu) URL.revokeObjectURL(v.url);
    };
  });

  const dekoPreis = $derived(umdekorierPreis(s, dekoRaum));
  const dekoKostenlos = $derived(istUmdekorierenKostenlosNachAusbau(s, dekoRaum));
  const dekoAusbauHinweis = $derived(ausbauHinweisFuerRaum(s, dekoRaum));
  const dekoGrund = $derived(aktivesZiel ? pruefeUmdekorieren(s, dekoRaum, dekoBeschreibung) : 'Dieser Raum ist noch nicht gebaut.');
  const ansichtUrl = $derived(aktivesZiel ? (atelierDeko.urlFuer(aktivesZiel.bildId) ?? bildUrl(aktivesZiel.bildId)) : '');
  const drachenStil = $derived(stilNachHauptdrache(s));
  const musterbuchSatz = $derived(aktivesZiel ? (atelierDeko.datensaetze[aktivesZiel.bildId] ?? null) : null);
  const wartende = $derived(musterbuchSatz?.entwuerfe ?? null);
  const verhaeltnis = $derived.by(() => {
    if (!aktivesZiel) return 1;
    const { breite, hoehe } = raumbild(aktivesZiel.bildId);
    return breite / hoehe;
  });

  /** Zusatz in den Auswahllisten: Hier warten Entwürfe. */
  const hatEntwuerfe = (bildId: string): boolean => atelierDeko.datensaetze[bildId]?.entwuerfe !== undefined;

  function starteUmdekorieren(): void {
    if (!aktivesZiel) return;
    const { bildId } = aktivesZiel;
    dekoMeldung = null;
    spiel.tue((st) => beauftrageUmdekorieren(st, dekoRaum, bildId, dekoBeschreibung));
  }

  async function uebernehmeEntwurf(v: EntwurfsVorschau): Promise<void> {
    if (!aktivesZiel || !wartende) return;
    const { bildId, titel } = aktivesZiel;
    await atelierDeko.uebernehmeFassung({
      id: v.entwurf.id, bildId, raum: wartende.raum, beschreibung: wartende.beschreibung,
      seed: v.entwurf.seed, erstelltAm: Date.now(), blob: v.entwurf.blob,
    });
    dekoMeldung = `Neuer Stil für ${titel} übernommen und im Musterbuch abgelegt.`;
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
      atelier.richteServerEin(null);
      serverStatus = 'Bildserver entfernt – die Malerin ist wieder auf Reisen.';
      return;
    }
    atelier.richteServerEin({ adresse: sauber, ...(kopfzeile.trim() ? { kopfzeile: kopfzeile.trim() } : {}) });
    serverStatus = 'Bildserver gespeichert.';
  }

  function trenneServer(): void {
    atelier.richteServerEin(null);
    serverStatus = 'Bildserver getrennt – das Atelier ist verschlossen.';
  }

  function loeschePortraet(drachenId: string): void {
    void entfernePortraet(drachenId);
    const kopie = { ...portraets };
    delete kopie[drachenId];
    portraets = kopie;
  }
</script>

<Fenster breite="breit" titel="Atelier der Malerin" untertitel={konfig ? 'Geöffnet' : 'Verschlossen – auf Reisen'} aufnahmen={konfig ? spruch.aufnahmen : undefined} onschliessen={schliessen}>
  {#snippet portraet()}<Portraet name="Malerin Flora" rolle={konfig ? 'Atelier in der Stadt' : 'Auf Reisen'} bild="portraets/malerin" />{/snippet}

  {#if !konfig}
    <div class="atelier-reisen" data-atelier-zustand="verschlossen">
      <img class="atelier-reisen-bild" src={bildUrl('stadt/atelier-auf-reisen')} alt="Eingangstür des Ateliers mit einem Holzschild „Auf Reisen“" draggable="false" />
      <p class="atelier-schild">
        <strong>Schild an der Tür:</strong> „Auf Reisen.“ <Info von="atelier" />
      </p>
    </div>
    {#if auftrag}<p data-atelier-auftrag={auftrag.raum}>Dein Auftrag für {DEKO_RAUM_AKKUSATIV[auftrag.raum]} wartet, bis sie zurück ist.</p>{/if}
  {:else}
    <p class="klein" data-atelier-zustand="offen">
      „{spruch.text}“ <Info von="atelier" />
    </p>
  {/if}

  <nav class="atelier-reiter" aria-label="Bereiche des Ateliers">
    {#if konfig}
      <button class="knopf umschalter" type="button" aria-pressed={reiter === 'umdekorieren'} data-atelier-reiter="umdekorieren" onclick={() => (reiter = 'umdekorieren')}>Räume umdekorieren</button>
      <button class="knopf umschalter" type="button" aria-pressed={reiter === 'portraets'} data-atelier-reiter="portraets" onclick={() => (reiter = 'portraets')}>Drachen-Porträts</button>
    {/if}
    <button class="knopf umschalter" type="button" aria-pressed={reiter === 'wappen'} data-atelier-reiter="wappen" onclick={() => (reiter = 'wappen')}>Wappen ändern</button>
    <button class="knopf umschalter" type="button" aria-pressed={reiter === 'server'} data-atelier-reiter="server" onclick={() => (reiter = 'server')}>Bildserver</button>
  </nav>

  {#if reiter === 'umdekorieren' && konfig}
    <div class="atelier-deko" data-atelier-umdekorieren>
      {#if auftrag}
        <div class="atelier-auftrag" data-atelier-auftrag={auftrag.raum}>
          <p>„Ich male gerade Entwürfe für {DEKO_RAUM_AKKUSATIV[auftrag.raum]}. Geh ruhig, ich schreibe dir, sobald sie fertig sind.“</p>
          <p class="klein" role="status">{atelier.fortschritt ?? ''}</p>
          <button class="knopf leise klein" type="button" data-atelier-zurueckziehen onclick={() => spiel.tue((st) => erstatteUmdekorieren(st, false), 'Auftrag zurückgezogen.')}>Auftrag zurückziehen{auftrag.bezahlt > 0 ? ` (${formatGold(auftrag.bezahlt)} zurück)` : ''}</button>
        </div>
      {/if}
      <div class="atelier-deko-wahl">
        <label class="atelier-feld">
          <span class="klein"><strong>Raum</strong></span>
          <select bind:value={dekoRaum} onchange={() => { zielIndex = 0; dekoMeldung = null; }}>
            {#each DEKO_RAEUME as r (r)}
              <option value={r}>{DEKO_RAUM_META[r].name}{istUmdekorierenKostenlosNachAusbau(s, r) ? ' (Ausbau – kostenlos)' : ''}{dekoZieleFuerRaum(s, r).some((z) => hatEntwuerfe(z.bildId)) ? ' · Entwürfe warten' : ''}</option>
            {/each}
          </select>
        </label>

        {#if dekoZiele.length > 1}
          <label class="atelier-feld">
            <span class="klein"><strong>Ansicht / Abschnitt</strong></span>
            <select bind:value={zielIndex} onchange={() => { dekoMeldung = null; }}>
              {#each dekoZiele as z, idx (z.bildId)}
                <option value={idx}>{z.titel}{atelierDeko.urlFuer(z.bildId) ? ' · umdekoriert' : ''}{hatEntwuerfe(z.bildId) ? ' · Entwürfe warten' : ''}</option>
              {/each}
            </select>
          </label>
        {/if}
      </div>

      {#if aktivesZiel}
        <div class="atelier-deko-aktuell">
          <div class="atelier-lupenbild">
            <img class="atelier-deko-bild" src={ansichtUrl} alt="Aktuelle Ansicht: {aktivesZiel.titel}" />
            <LupeKnopf label="Groß zeigen: {aktivesZiel.titel}" onclick={() => (gross = { titel: aktivesZiel.titel, url: ansichtUrl, verhaeltnis })} />
          </div>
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
          <input type="text" bind:value={dekoBeschreibung} placeholder="z. B. Kupfer und buntes Glas, Blumenkästen …" disabled={auftrag !== null} />
        </label>

        <div class="atelier-stil-chips" aria-label="Stil-Vorschläge">
          {#each STIL_VORSCHLAEGE as v (v.name)}
            <button class="knopf leise klein" type="button" disabled={auftrag !== null} onclick={() => (dekoBeschreibung = v.text)}>{v.name}</button>
          {/each}
          {#if drachenStil}
            <button class="knopf leise klein" type="button" disabled={auftrag !== null} onclick={() => (dekoBeschreibung = drachenStil.text)}>{drachenStil.name}</button>
          {/if}
        </div>

        <div class="atelier-aktionen">
          <Aktionsknopf grund={dekoGrund} onclick={starteUmdekorieren}>
            {#if dekoKostenlos}
              {wartende ? 'Neue Entwürfe' : 'Entwürfe'} malen (kostenlos nach Ausbau)
            {:else}
              {wartende ? 'Neue Entwürfe' : 'Entwürfe'} malen ({formatGold(dekoPreis)})
            {/if}
          </Aktionsknopf>
          {#if vorschauen.length > 0}
            <button class="knopf leise klein" type="button" onclick={() => atelierDeko.setzeEntwuerfe(aktivesZiel.bildId, null)}>Entwürfe verwerfen</button>
          {/if}
        </div>

        {#if dekoMeldung}<p class="klein">{dekoMeldung}</p>{/if}

        {#if vorschauen.length > 0}
          <div class="atelier-entwuerfe" data-atelier-entwuerfe>
            {#each vorschauen as v, idx (v.entwurf.id)}
              <div class="atelier-entwurf-karte">
                <div class="atelier-lupenbild">
                  <img src={v.url} alt="Entwurf {idx + 1} für {aktivesZiel.titel}" />
                  <LupeKnopf label="Groß zeigen: Entwurf {idx + 1}" onclick={() => (gross = { titel: `Entwurf ${idx + 1} für ${aktivesZiel.titel}`, url: v.url, verhaeltnis })} />
                </div>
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
    {#if atelier.portraetVon}{@const modell = s.drachen[atelier.portraetVon]}<p>„Ich male gerade {modell ? kurzname(modell) : 'ein Porträt'}. Geh ruhig, ich schreibe dir, sobald das Bild fertig ist.“</p>{/if}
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
              <button class="knopf leise klein" type="button" disabled={atelier.portraetVon !== null} onclick={() => atelier.malePortraet(d.id)}>
                {atelier.portraetVon === d.id ? 'Malt …' : bild ? 'Neu malen' : 'Porträt malen'}
              </button>
              {#if bild}
                <button class="knopf leise klein" type="button" onclick={() => (gross = { titel: `Porträt von ${kurzname(d)}`, url: bild, verhaeltnis: PORTRAET_VERHAELTNIS })}>Groß zeigen</button>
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
        <button class="knopf" type="button" onclick={speichereServer} data-atelier-speichern>Speichern</button>
        {#if konfig}
          <button class="knopf leise" type="button" onclick={trenneServer}>Trennen</button>
        {/if}
      </div>
      {#if serverStatus}<p class="klein">{serverStatus}</p>{/if}
    </div>
  {/if}

  {#snippet fuss()}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

{#if gross}
  <Grossansicht titel={gross.titel} verhaeltnis={gross.verhaeltnis} schliessen={() => (gross = null)}>
    <img class="atelier-gross" src={gross.url} alt={gross.titel} />
  </Grossansicht>
{/if}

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
  .atelier-lupenbild {
    position: relative;
    display: grid;
  }
  .atelier-gross {
    display: block;
    width: 100%;
    height: auto;
  }
  .atelier-auftrag {
    display: grid;
    justify-items: start;
    gap: 0.3rem;
    padding: 0.5rem 0.7rem;
    background: var(--papier-hell);
    border: 1px solid rgb(110 80 40 / 0.25);
    border-radius: 3px;
  }
  .atelier-auftrag p {
    margin: 0;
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
</style>
