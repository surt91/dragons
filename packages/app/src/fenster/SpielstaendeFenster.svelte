<!--
  Spielstände & Sicherung (Menü → Spielstand → Spielstände):
  1. Eigene Sicherung als Vollpaket (Spielstand, Wappen und lokale Atelier-Bilder) herunterladen oder mit Vorschau
     und Sicherheitsabfrage aus einer Datei wiederherstellen.
  2. Vorbereitete Spielstände aus `spielstaende/index.json` für den Spieltest, ebenfalls mit Sicherheitsabfrage und
     Angebot zur vorherigen Sicherung.
-->
<script lang="ts">
  import Fenster from './Fenster.svelte';
  import SpielstandImportTeil from './SpielstandImportTeil.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { pruefeImportDatei, speichereAlsDatei } from '../lib/datei.ts';
  import type { GelesenesPaket } from '../lib/spielstand-paket.ts';
  import { type IndexErgebnis, type VorbereiteterStand, ladeIndex, ladeVorbereitetenStand } from '../lib/spielstaende.ts';
  import { datumText } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  let index = $state<IndexErgebnis | null>(null);
  let frage = $state<VorbereiteterStand | null>(null);
  let gesichert = $state(false);
  let sichert = $state(false);
  let laedt = $state(false);
  let dateiFeld = $state<HTMLInputElement | null>(null);
  let importVorschau = $state.raw<{ paket: GelesenesPaket; dateiname: string } | null>(null);

  $effect(() => {
    let aktuell = true;
    void ladeIndex().then((r) => {
      if (aktuell) index = r;
    });
    return () => {
      aktuell = false;
    };
  });

  async function sichern(): Promise<void> {
    sichert = true;
    try {
      if (await speichereAlsDatei()) gesichert = true;
    } finally {
      sichert = false;
    }
  }

  async function dateiGewaehlt(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const datei = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!datei) return;
    const geprueft = await pruefeImportDatei(datei);
    if (geprueft) {
      frage = null;
      importVorschau = geprueft;
    }
  }

  async function laden(e: VorbereiteterStand): Promise<void> {
    laedt = true;
    try {
      const text = await ladeVorbereitetenStand(e.datei);
      if (await spiel.ladeAusText(text, e.titel, gesichert)) {
        oberflaeche.betrete('hof');
        oberflaeche.oeffne({ art: 'halt' });
      }
    } catch (fehler) {
      spiel.melde(`Laden fehlgeschlagen: ${fehler instanceof Error ? fehler.message : String(fehler)}`, 'fehler');
    } finally {
      laedt = false;
    }
  }
</script>

<Fenster breite="breit" titel="Spielstände" untertitel="Sicherung und vorbereitete Stände" onschliessen={schliessen}>
  <section class="sicherung-abschnitt">
    <h3>Eigene Sicherung<Info von="spielstandSicherung" /></h3>
    <p class="klein">Sichert Spielstand, Wappen und Atelier-Bilder zusammen in einer Datei.</p>
    <div class="reihe">
      <button class="knopf leise" type="button" disabled={sichert} onclick={sichern} data-export-datei>
        <Piktogramm name="herunterladen" /> {sichert ? 'Wird gesichert …' : 'Als Datei speichern'}
      </button>
      <button class="knopf leise" type="button" onclick={() => dateiFeld?.click()} data-import-datei>
        <Piktogramm name="laden" /> Aus Datei laden …
      </button>
      <input bind:this={dateiFeld} class="unsichtbar" type="file" accept=".json,application/json" tabindex="-1" aria-hidden="true" onchange={dateiGewaehlt} />
    </div>
    {#if importVorschau}
      <SpielstandImportTeil
        paket={importVorschau.paket}
        dateiname={importVorschau.dateiname}
        onabbrechen={() => (importVorschau = null)}
        ongeladen={() => { importVorschau = null; oberflaeche.betrete('hof'); }}
      />
    {/if}
  </section>

  <h3>Vorbereitete Spielstände</h3>
  {#if index === null}
    <p class="leise" aria-busy="true">Die Liste wird geladen …</p>
  {:else if index.art === 'keine'}
    <p class="klein leise">{index.grund}</p>
  {:else if frage}
    <div class="frage" role="alertdialog" aria-labelledby="frage-titel">
      <h4 id="frage-titel"><Piktogramm name="warnung" /> „{frage.titel}“ laden?</h4>
      <p>Dein Stand <strong>{spiel.stand.gestuet.name}, {datumText(spiel.stand.woche)}</strong> wird ersetzt.</p>
      <div class="reihe">
        <button class="knopf leise" type="button" disabled={sichert || laedt} onclick={sichern}><Piktogramm name="herunterladen" /> {sichert ? 'Wird gesichert …' : gesichert ? 'Noch einmal sichern' : 'Erst sichern'}</button>
        <button class="knopf moos" type="button" disabled={laedt} onclick={() => frage && laden(frage)}><Piktogramm name="laden" /> {laedt ? 'Wird geladen …' : 'Laden und ersetzen'}</button>
        <button class="knopf leise" type="button" onclick={() => { frage = null; gesichert = false; }}>Abbrechen</button>
      </div>
      {#if gesichert}<p class="klein"><Piktogramm name="haken" /> Gesichert.</p>{/if}
    </div>
  {:else}
    <p class="klein">Jeder vorbereitete Stand beginnt an einem Halt.</p>
    <ul class="liste-schlicht staende">
      {#each index.staende as e (e.datei)}
        <li class="stand" data-spielstand={e.datei}>
          <span>
            <strong>{e.titel}</strong>{#if e.jahr !== null && !(e.titel.includes(`Jahr ${e.jahr}`) && (!e.jahreszeit || e.titel.includes(e.jahreszeit)))}<span class="leise klein"> · Jahr {e.jahr}{e.jahreszeit ? `, ${e.jahreszeit}` : ''}{e.woche !== null ? `, Woche ${e.woche}` : ''}</span>{/if}
            {#if e.beschreibung}<br /><span class="klein">{e.beschreibung}</span>{/if}
          </span>
          <button class="knopf leise klein" type="button" onclick={() => { importVorschau = null; frage = e; }}><Piktogramm name="laden" /> Laden …</button>
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet fuss()}<button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .sicherung-abschnitt {
    display: grid;
    gap: 0.45rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--tinte-hauch);
  }
  .sicherung-abschnitt h3,
  .sicherung-abschnitt p {
    margin: 0;
  }
  .staende {
    gap: 0.6rem;
  }
  .stand {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 1rem;
    align-items: center;
    padding: 0.5rem 0.7rem;
    border-radius: 2px;
    background: rgb(255 250 238 / 0.6);
    box-shadow: inset 0 0 0 1px rgb(110 80 40 / 0.25);
  }
  .frage {
    padding: 0.6rem 0.9rem 0.8rem;
    border-radius: 2px;
    background: rgb(248 232 190 / 0.7);
    box-shadow: inset 0 0 0 2px var(--rote-tinte);
  }
  .frage h4 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    margin-top: 0;
  }
</style>
