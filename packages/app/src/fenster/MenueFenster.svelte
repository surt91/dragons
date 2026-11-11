<!--
  Menü (Zahnrad in der Leiste, Taste M): alle Funktionen mit ihrem Ort, Einstellungen (Assistenzmodus, Ton, große
  Schrift, Bewegung reduzieren), Spielstand speichern, laden, exportieren, vorbereitete Spielstände für den Spieltest,
  neues Spiel, Tastaturhilfe.
-->
<script lang="ts">
  import { START, setzeAssistenzmodus } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { einstellungen } from '../lib/einstellungen.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import type { FensterAuftrag, RaumId } from '../lib/fenster.ts';
  import { datumText } from '../lib/texte.ts';
  import { speichereAlsDatei } from '../lib/datei.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  let reiter = $state<'funktionen' | 'einstellungen' | 'spielstand' | 'tastatur'>('funktionen');
  let neuFragen = $state(false);
  let gestuetName = $state('');
  let dateiFeld = $state<HTMLInputElement | null>(null);
  const zeit = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const FUNKTIONEN: { raum: RaumId; ort: string; eintraege: { name: string; fenster: FensterAuftrag }[] }[] = [
    { raum: 'hof', ort: 'Übersicht', eintraege: [
      { name: 'Stall ausbauen (Bauschild)', fenster: { art: 'ausbau', gebaeude: 'stall' } },
      { name: 'Bruthaus ausbauen', fenster: { art: 'ausbau', gebaeude: 'bruthaus' } },
      { name: 'Labor ausbauen', fenster: { art: 'ausbau', gebaeude: 'labor' } },
      { name: 'Kontor ausbauen', fenster: { art: 'ausbau', gebaeude: 'kontor' } },
      { name: 'Sonnenwiese', fenster: { art: 'sonnenwiese' } },
      { name: 'Was gerade ansteht (Halt, Taste A)', fenster: { art: 'halt' } },
    ] },
    { raum: 'stall', ort: 'Stall', eintraege: [
      { name: 'Plan der Jahreszeit (Schiefertafel, Taste J)', fenster: { art: 'jahreszeit' } },
      { name: 'Futter- und Trainingspläne', fenster: { art: 'plaene' } },
    ] },
    { raum: 'bruthaus', ort: 'Bruthaus', eintraege: [
      { name: 'Paarungsbuch (Verpaarung)', fenster: { art: 'paarung' } },
      { name: 'Eier vergleichen (Eierkiste)', fenster: { art: 'eierkiste' } },
      { name: 'Kinderstube', fenster: { art: 'kinderstube' } },
      { name: 'Bruttemperatur (Thermometer)', fenster: { art: 'temperatur' } },
    ] },
    { raum: 'labor', ort: 'Labor', eintraege: [
      { name: 'Geräte und Stellplätze (Wandbord bzw. Anatomietafel)', fenster: { art: 'geraete' } },
      { name: 'Stammbäume (Archivregal → Zuchtbuch)', fenster: { art: 'zuchtbuch' } },
    ] },
    { raum: 'kontor', ort: 'Kontor', eintraege: [
      { name: 'Post (Schreibtisch)', fenster: { art: 'post' } },
      { name: 'Zuchtbuch (Buch auf dem Schreibtisch, Taste Z)', fenster: { art: 'zuchtbuch' } },
      { name: 'Wandkalender: Weiter, Festtage', fenster: { art: 'kalender' } },
      { name: 'Standardtafel (grüne Tafel)', fenster: { art: 'standardtafel' } },
      { name: 'Pokalschrank', fenster: { art: 'pokale' } },
      { name: 'Jahreswertung der Gestüte', fenster: { art: 'jahreswertung' } },
      { name: 'Finanzen (Truhe)', fenster: { art: 'finanzen' } },
      { name: 'Zuchtnotizbuch und Ahnengalerie (Regal)', fenster: { art: 'notizbuch' } },
    ] },
    { raum: 'stadt', ort: 'Stadt', eintraege: [
      { name: 'Drachenhändlerin', fenster: { art: 'haendler' } },
      { name: 'Feinmechaniker (Geräte)', fenster: { art: 'geraetehaendler' } },
      { name: 'Gesindebörse (Personal)', fenster: { art: 'gesinde' } },
      { name: 'Anschlagbrett (Festtage, Nennungen)', fenster: { art: 'anschlagbrett' } },
      { name: 'Verbandshaus', fenster: { art: 'verbandshaus' } },
      { name: 'Deckkatalog des Verbands', fenster: { art: 'deckkatalog' } },
      { name: 'Farbschläge anmelden', fenster: { art: 'farbschlag' } },
    ] },
  ];

  function oeffne(raum: RaumId, f: FensterAuftrag): void {
    oberflaeche.betrete(raum);
    oberflaeche.oeffne(f);
  }

  const exportieren = speichereAlsDatei;

  async function importieren(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const datei = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!datei) return;
    if (spiel.ladeAusText(await datei.text())) oberflaeche.betrete('hof');
  }

  function neuesSpiel(): void {
    spiel.neuesSpiel(undefined, gestuetName.trim() || undefined);
    neuFragen = false;
    oberflaeche.betrete('hof');
    oberflaeche.oeffne({ art: 'einstieg' });
  }
</script>

<Fenster art="holz" breite="breit" titel="Menü" untertitel="Gestüt {s.gestuet.name} · {datumText(s.woche)}" onschliessen={schliessen}>
  <div class="reiter" role="tablist" aria-label="Menü">
    <button type="button" role="tab" aria-selected={reiter === 'funktionen'} onclick={() => (reiter = 'funktionen')}>Alle Funktionen</button>
    <button type="button" role="tab" aria-selected={reiter === 'einstellungen'} onclick={() => (reiter = 'einstellungen')}>Einstellungen</button>
    <button type="button" role="tab" aria-selected={reiter === 'spielstand'} onclick={() => (reiter = 'spielstand')}>Spielstand</button>
    <button type="button" role="tab" aria-selected={reiter === 'tastatur'} onclick={() => (reiter = 'tastatur')}>Tastatur</button>
  </div>

  {#if reiter === 'funktionen'}
    <p class="klein leise">Jede Funktion hat einen Ort im Gestüt – hier findest du sie alle auf einen Blick.</p>
    <div class="funktionen">
      {#each FUNKTIONEN as g (g.raum)}
        <section>
          <h3><button class="ort" type="button" onclick={() => oberflaeche.betrete(g.raum)}>{g.ort}</button></h3>
          <ul class="liste-schlicht">{#each g.eintraege as e (e.name)}<li><button class="eintrag" type="button" onclick={() => oeffne(g.raum, e.fenster)}>{e.name}</button></li>{/each}</ul>
        </section>
      {/each}
    </div>
  {:else if reiter === 'einstellungen'}
    <div class="stapel">
      <label class="schalter">
        <input type="checkbox" checked={s.einstellungen.assistenzmodus} onchange={(e) => { const an = e.currentTarget.checked; spiel.tue((st) => setzeAssistenzmodus(st, an), an ? 'Assistenzmodus an.' : 'Assistenzmodus aus.'); }} />
        <span><strong>Assistenzmodus</strong><span class="klein leise">Das Minispiel deines selbst geführten Starts wird übersprungen; deine Leistung zählt fest mit p = 0,5, die Bindung wächst trotzdem. Wird im Spielstand gespeichert.</span></span>
      </label>
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.ton} />
        <span><strong>Taktgeräusche</strong><span class="klein leise">Leise Klicks im Takt der Ringvorführung. Alle Hinweise sind zusätzlich sichtbar.</span></span>
      </label>
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.grosseSchrift} />
        <span><strong>Große Schrift</strong><span class="klein leise">Vergrößert Texte in Fenstern und Leiste um etwa ein Fünftel.</span></span>
      </label>
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.wenigBewegung} />
        <span><strong>Bewegung reduzieren</strong><span class="klein leise">Kein Atmen der Drachen, kein Flackern des Feuers, keine Überblendungen. Gilt auch, wenn dein System „Bewegung reduzieren“ vorgibt.</span></span>
      </label>
    </div>
  {:else if reiter === 'spielstand'}
    <p>Das Spiel speichert automatisch im Browser{#if spiel.gesichert} (zuletzt um {zeit.format(spiel.gesichert)} Uhr){/if}.{#if spiel.demo} <strong>Vorführstand – wird nicht gespeichert.</strong>{/if} Sichere den Stand zusätzlich als Datei, um ihn mitzunehmen.</p>
    <div class="reihe">
      <button class="knopf" type="button" onclick={exportieren}><Piktogramm name="herunterladen" /> Als Datei speichern</button>
      <button class="knopf leise" type="button" onclick={() => dateiFeld?.click()}><Piktogramm name="laden" /> Aus Datei laden …</button>
      <input bind:this={dateiFeld} class="unsichtbar" type="file" accept=".json,application/json" tabindex="-1" aria-hidden="true" onchange={importieren} />
    </div>
    <h3>Vorbereitete Spielstände</h3>
    <p>Für den Spieltest: Stände aus späteren Jahren (z. B. Jahr 3 oder 8), mit Titel und Beschreibung. Sie ersetzen den laufenden Stand – du kannst ihn vorher als Datei sichern.</p>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'spielstaende' })}><Piktogramm name="buch" /> Vorbereitete Spielstände …</button>
    <h3>Neues Spiel</h3>
    {#if neuFragen}
      <p><strong>Wirklich neu beginnen?</strong> Der aktuelle Spielstand wird überschrieben.</p>
      <label class="feld"><span>Name des Gestüts <span class="leise klein">(optional)</span></span><input type="text" bind:value={gestuetName} placeholder={START.gestuetName} maxlength="30" /></label>
      <div class="reihe">
        <button class="knopf" type="button" onclick={neuesSpiel}>Ja, neues Spiel beginnen</button>
        <button class="knopf leise" type="button" onclick={() => (neuFragen = false)}>Abbrechen</button>
      </div>
    {:else}
      <p>Startet mit einem Paar Funkendrachen, ihrem ersten Ei, {START.geld} Gold und dem Stallburschen.</p>
      <div class="reihe">
        <button class="knopf leise" type="button" onclick={() => (neuFragen = true)}><Piktogramm name="neu" /> Neues Spiel …</button>
        <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'einstieg' })}><Piktogramm name="buch" /> Einführung erneut zeigen</button>
      </div>
    {/if}
  {:else}
    <dl class="steckbrief">
      <dt><kbd>1</kbd> … <kbd>6</kbd></dt><dd>Übersicht, Stall, Bruthaus, Labor, Kontor, Stadt</dd>
      <dt><kbd>Tab</kbd> / <kbd>Enter</kbd></dt><dd>Dinge im Raum der Reihe nach anwählen und benutzen</dd>
      <dt><kbd>H</kbd></dt><dd>alle Hotspots hervorheben</dd>
      <dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>in breiten Räumen seitlich blicken (auch Mausrad oder Maus an den Rand)</dd>
      <dt><kbd>Esc</kbd></dt><dd>Fenster schließen bzw. zurück</dd>
      <dt><kbd>W</kbd></dt><dd>„Weiter“: die Zeit läuft bis zum nächsten Halt</dd>
      <dt><kbd>Umschalt</kbd> + <kbd>W</kbd></dt><dd>nur eine Woche weiter</dd>
      <dt><kbd>A</kbd></dt><dd>was gerade ansteht (Anlässe des Halts)</dd>
      <dt><kbd>J</kbd></dt><dd>Plan der Jahreszeit</dd>
      <dt><kbd>Z</kbd></dt><dd>Zuchtbuch (die eigene Linie)</dd>
      <dt><kbd>M</kbd> / <kbd>P</kbd></dt><dd>Menü / Post</dd>
    </dl>
    {#if import.meta.env.DEV}<p class="klein leise">Entwicklung: <a href="#/minispiele">Minispiele ausprobieren</a> · Editor der Bühne mit <code>?editor</code> hinter der Raumadresse.</p>{/if}
  {/if}
  {#snippet fuss()}<button class="knopf" type="button" onclick={schliessen}>Weiterspielen</button>{/snippet}
</Fenster>

<style>
  .funktionen {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    gap: 0.6rem 1.4rem;
  }
  .ort,
  .eintrag {
    border: 0;
    background: none;
    padding: 0.15rem 0;
    font: inherit;
    color: var(--glut-tief);
    text-align: left;
    text-decoration: underline;
    text-underline-offset: 0.15em;
    cursor: var(--zeiger-benutzen);
  }
  .ort {
    font-weight: 700;
    color: var(--tinte);
  }
  .schalter > span {
    display: grid;
  }
</style>
