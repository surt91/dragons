<!--
  Vorbereitete Spielstände (Menü → Spielstand): die Stände aus `spielstaende/index.json` mit Titel und Beschreibung.
  Laden ersetzt den laufenden Stand – vorher fragt das Fenster nach und bietet an, ihn als Datei zu sichern. Geladen
  wird über den üblichen Ladeweg (Formatprüfung, Migration); danach zeigt die Übersicht, was ansteht.
-->
<script lang="ts">
  import Fenster from './Fenster.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { speichereAlsDatei } from '../lib/datei.ts';
  import { type IndexErgebnis, type VorbereiteterStand, ladeIndex, ladeVorbereitetenStand } from '../lib/spielstaende.ts';
  import { datumText } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  let index = $state<IndexErgebnis | null>(null);
  let frage = $state<VorbereiteterStand | null>(null);
  let gesichert = $state(false);
  let laedt = $state(false);

  $effect(() => {
    let aktuell = true;
    void ladeIndex().then((r) => {
      if (aktuell) index = r;
    });
    return () => {
      aktuell = false;
    };
  });

  function sichern(): void {
    speichereAlsDatei();
    gesichert = true;
  }

  async function laden(e: VorbereiteterStand): Promise<void> {
    laedt = true;
    try {
      const text = await ladeVorbereitetenStand(e.datei);
      if (spiel.ladeAusText(text, e.titel)) {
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

<Fenster art="holz" breite="breit" titel="Vorbereitete Spielstände" untertitel="für den Spieltest" onschliessen={schliessen}>
  {#if index === null}
    <p class="leise" aria-busy="true">Die Liste wird geladen …</p>
  {:else if index.art === 'keine'}
    <p>{index.grund}</p>
    <p class="klein leise">Vorbereitete Stände liegen im Verzeichnis <code>spielstaende/</code> neben dem Spiel (mit einer <code>index.json</code>). Du kannst einen Stand auch über „Aus Datei laden …“ im Menü öffnen.</p>
  {:else if frage}
    <div class="frage" role="alertdialog" aria-labelledby="frage-titel">
      <h3 id="frage-titel"><Piktogramm name="warnung" /> „{frage.titel}“ laden?</h3>
      <p>Der laufende Spielstand – Gestüt <strong>{spiel.stand.gestuet.name}</strong>, {datumText(spiel.stand.woche)} – wird dabei <strong>ersetzt</strong>{spiel.demo ? ' (Vorführstand, wird ohnehin nicht gespeichert)' : ''}. Sichere ihn vorher als Datei, wenn du später weiterspielen willst.</p>
      <div class="reihe">
        <button class="knopf leise" type="button" onclick={sichern}><Piktogramm name="herunterladen" /> {gesichert ? 'Noch einmal sichern' : 'Erst als Datei sichern'}</button>
        <button class="knopf" type="button" disabled={laedt} onclick={() => frage && laden(frage)}><Piktogramm name="laden" /> {laedt ? 'Wird geladen …' : 'Laden und ersetzen'}</button>
        <button class="knopf leise" type="button" onclick={() => { frage = null; gesichert = false; }}>Abbrechen</button>
      </div>
      {#if gesichert}<p class="klein"><Piktogramm name="haken" /> Gesichert.</p>{/if}
    </div>
  {:else}
    <p class="klein">Jeder Stand beginnt an einem Halt, bevor dort entschieden wurde. Laden ersetzt den laufenden Stand (vorher wird nachgefragt).</p>
    <ul class="liste-schlicht staende">
      {#each index.staende as e (e.datei)}
        <li class="stand">
          <span>
            <strong>{e.titel}</strong>{#if e.jahr !== null && !(e.titel.includes(`Jahr ${e.jahr}`) && (!e.jahreszeit || e.titel.includes(e.jahreszeit)))}<span class="leise klein"> · Jahr {e.jahr}{e.jahreszeit ? `, ${e.jahreszeit}` : ''}{e.woche !== null ? `, Woche ${e.woche}` : ''}</span>{/if}
            {#if e.beschreibung}<br /><span class="klein">{e.beschreibung}</span>{/if}
          </span>
          <button class="knopf klein" type="button" onclick={() => (frage = e)}><Piktogramm name="laden" /> Laden …</button>
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .staende {
    gap: 0.6rem;
  }
  .stand {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 1rem;
    align-items: center;
    padding: 0.5rem 0.7rem;
    border-radius: 8px;
    background: rgb(255 250 238 / 0.6);
    box-shadow: inset 0 0 0 1px rgb(110 80 40 / 0.25);
  }
  .frage {
    padding: 0.6rem 0.9rem 0.8rem;
    border-radius: 8px;
    background: rgb(255 236 180 / 0.7);
    box-shadow: inset 0 0 0 2px var(--gold);
  }
  .frage h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    margin-top: 0;
  }
</style>
