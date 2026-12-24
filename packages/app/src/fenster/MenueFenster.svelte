<!--
  Menü (Zahnrad in der Leiste, Taste M): alle Funktionen mit ihrem Ort, Einstellungen (Assistenzmodus, Ton, große
  Schrift, Bewegung reduzieren), Spielstand speichern, laden, exportieren, vorbereitete Spielstände für den Spieltest,
  neues Spiel, Tastaturhilfe.
-->
<script lang="ts">
  import { SCHWIERIGKEIT_NAME, setzeAssistenzmodus, setzeOhneAbschied, urkundeVon } from '@drachen/kern';
  import Gruendungsurkunde from '../lib/komponenten/Gruendungsurkunde.svelte';
  import Fenster from './Fenster.svelte';
  import SicherungenTeil from './SicherungenTeil.svelte';
  import SpielstandImportTeil from './SpielstandImportTeil.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { atelierDeko } from '../lib/atelier-deko.svelte.ts';
  import { ladePortraets } from '../lib/bildserver.ts';
  import { einstellungen } from '../lib/einstellungen.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { tutorial } from '../lib/tutorial.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import type { FensterAuftrag, RaumId } from '../lib/fenster.ts';
  import { anzahl, datumText } from '../lib/texte.ts';
  import { raumSichtbar } from '../raeume/index.ts';
  import { pruefeImportDatei, speichereAlsDatei } from '../lib/datei.ts';
  import type { GelesenesPaket } from '../lib/spielstand-paket.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  let reiter = $state<'funktionen' | 'einstellungen' | 'spielstand' | 'tastatur'>('funktionen');
  let neuFragen = $state(false);
  const urkunde = $derived(urkundeVon(s));
  let dateiFeld = $state<HTMLInputElement | null>(null);
  let exportiert = $state(false);
  let importVorschau = $state.raw<{ paket: GelesenesPaket; dateiname: string } | null>(null);
  const zeit = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const atelierPortraets = $derived(reiter === 'spielstand' ? Object.keys(ladePortraets()).length : 0);
  const atelierDekos = $derived(Object.keys(atelierDeko.datensaetze).length);

  const FUNKTIONEN: { raum: RaumId; ort: string; eintraege: { name: string; fenster: FensterAuftrag }[] }[] = [
    { raum: 'hof', ort: 'Übersicht', eintraege: [
      { name: 'Sonnenwiese', fenster: { art: 'sonnenwiese' } },
      { name: 'Was ansteht', fenster: { art: 'halt' } },
      { name: 'Atelier der Malerin', fenster: { art: 'atelier' } },
    ] },
    { raum: 'stall', ort: 'Stall', eintraege: [
      { name: 'Plan der Jahreszeit', fenster: { art: 'jahreszeit' } },
      { name: 'Futterpläne', fenster: { art: 'plaene' } },
    ] },
    { raum: 'bruthaus', ort: 'Bruthaus', eintraege: [
      { name: 'Paarungsbuch', fenster: { art: 'paarung' } },
      { name: 'Eierkiste', fenster: { art: 'eierkiste' } },
      { name: 'Kinderstube', fenster: { art: 'kinderstube' } },
      { name: 'Bruttemperatur', fenster: { art: 'temperatur' } },
    ] },
    { raum: 'labor', ort: 'Labor', eintraege: [
      { name: 'Labortafel', fenster: { art: 'geraete' } },
      { name: 'Codex', fenster: { art: 'codex' } },
    ] },
    { raum: 'kontor', ort: 'Kontor', eintraege: [
      { name: 'Post', fenster: { art: 'post' } },
      { name: 'Zuchtbuch', fenster: { art: 'zuchtbuch' } },
      { name: 'Abenteuerbuch', fenster: { art: 'abenteuerbuch' } },
      { name: 'Wandkarte', fenster: { art: 'karte' } },
      { name: 'Wandkalender', fenster: { art: 'kalender' } },
      { name: 'Standardtafel', fenster: { art: 'standardtafel' } },
      { name: 'Baupläne', fenster: { art: 'bauplaene' } },
      { name: 'Jahreswertung', fenster: { art: 'jahreswertung' } },
      { name: 'Gestütschronik', fenster: { art: 'chronik' } },
      { name: 'Truhe', fenster: { art: 'finanzen' } },
      { name: 'Zuchtnotizbuch', fenster: { art: 'notizbuch' } },
      { name: 'Eigene Zuchtziele', fenster: { art: 'notizbuch', reiter: 'ziele' } },
      { name: 'Ahnengalerie', fenster: { art: 'notizbuch', reiter: 'ahnen' } },
      { name: 'Aktenschrank', fenster: { art: 'aktenschrank' } },
      { name: 'Pinnwand', fenster: { art: 'pinnwand' } },
      { name: 'Handbuch', fenster: { art: 'handbuch' } },
    ] },
    // erst mit der ersten Anlage (der Trainingsplatz erscheint mit ihr, ADR 0039)
    { raum: 'trainingsplatz', ort: 'Trainingsplatz', eintraege: [
      { name: 'Training', fenster: { art: 'training' } },
    ] },
    { raum: 'trophaeenzimmer', ort: 'Trophäenzimmer', eintraege: [
      { name: 'Pokalschrank', fenster: { art: 'einraeumen', moebel: 'pokalschrank' } },
      { name: 'Vitrine', fenster: { art: 'einraeumen', moebel: 'vitrine' } },
      { name: 'Truhe', fenster: { art: 'truhe' } },
      { name: 'Schubladenschrank', fenster: { art: 'schubladenschrank' } },
    ] },
    { raum: 'stadt', ort: 'Stadt', eintraege: [
      { name: 'Drachenhändlerin', fenster: { art: 'haendler' } },
      { name: 'Feinmechaniker', fenster: { art: 'geraetehaendler' } },
      { name: 'Krämer', fenster: { art: 'kraemer' } },
      { name: 'Gesindebörse', fenster: { art: 'gesinde' } },
      { name: 'Anschlagbrett', fenster: { art: 'anschlagbrett' } },
      { name: 'Verbandshaus', fenster: { art: 'verbandshaus' } },
      { name: 'Deckkatalog', fenster: { art: 'deckkatalog' } },
      { name: 'Farbschläge', fenster: { art: 'farbschlag' } },
    ] },
  ];

  function oeffne(raum: RaumId, f: FensterAuftrag): void {
    oberflaeche.betrete(raum);
    oberflaeche.oeffne(f);
  }

  async function exportieren(): Promise<void> {
    exportiert = true;
    try {
      await speichereAlsDatei();
    } finally {
      exportiert = false;
    }
  }

  async function importieren(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const datei = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!datei) return;
    importVorschau = await pruefeImportDatei(datei);
  }

  /** Neues Spiel: „Gestüt gründen“ öffnen; der laufende Stand bleibt, bis die neue Urkunde gesiegelt ist. */
  function neuesSpiel(): void {
    neuFragen = false;
    oberflaeche.oeffne({ art: 'gruenden' });
  }
</script>

<Fenster breite="breit" titel="Menü" untertitel="Gestüt {s.gestuet.name} · {datumText(s.woche)} · {SCHWIERIGKEIT_NAME[urkunde.grad]}" onschliessen={schliessen}>
  <div class="reiter" role="tablist" aria-label="Menü">
    <button type="button" role="tab" aria-selected={reiter === 'funktionen'} onclick={() => (reiter = 'funktionen')}>Alle Funktionen</button>
    <button type="button" role="tab" aria-selected={reiter === 'einstellungen'} onclick={() => (reiter = 'einstellungen')}>Einstellungen</button>
    <button type="button" role="tab" aria-selected={reiter === 'spielstand'} onclick={() => (reiter = 'spielstand')}>Spielstand</button>
    <button type="button" role="tab" aria-selected={reiter === 'tastatur'} onclick={() => (reiter = 'tastatur')}>Tastatur</button>
  </div>

  {#if reiter === 'funktionen'}
    <div class="funktionen">
      {#each FUNKTIONEN.filter((g) => raumSichtbar(s, g.raum)) as g (g.raum)}
        <section>
          <h3><button class="ort" type="button" onclick={() => oberflaeche.betrete(g.raum)}>{g.ort}</button></h3>
          <ul class="liste-schlicht">{#each g.eintraege as e (e.name)}<li><button class="eintrag" type="button" onclick={() => oeffne(g.raum, e.fenster)}>{e.name}</button></li>{/each}</ul>
        </section>
      {/each}
    </div>
  {:else if reiter === 'einstellungen'}
    <div class="stapel">
      <span class="einstellung">
        <label class="schalter" data-einstellung="assistenzmodus">
          <input type="checkbox" checked={s.einstellungen.assistenzmodus} onchange={(e) => { const an = e.currentTarget.checked; spiel.tue((st) => setzeAssistenzmodus(st, an), an ? 'Assistenzmodus an.' : 'Assistenzmodus aus.'); }} />
          <strong>Assistenzmodus</strong>
        </label><Info von="assistenzmodus" />
      </span>
      <span class="einstellung">
        <label class="schalter" data-einstellung="ohneAbschied">
          <input type="checkbox" checked={Boolean(s.einstellungen.ohneAbschied)} onchange={(e) => { const an = e.currentTarget.checked; spiel.tue((st) => setzeOhneAbschied(st, an), an ? 'Spielmodus ohne Abschied an.' : 'Spielmodus ohne Abschied aus.'); }} />
          <strong>Ohne Abschied</strong>
        </label><Info von="ohneAbschied" />
      </span>
      <label class="schalter" data-einstellung="ton">
        <input type="checkbox" bind:checked={einstellungen.ton} />
        <strong>Klänge und Klickgeräusche</strong>
      </label>
      <label class="schalter" data-einstellung="raumklang">
        <input type="checkbox" bind:checked={einstellungen.raumklang} />
        <strong>Raumklang</strong>
      </label>
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.grosseSchrift} />
        <strong>Große Schrift</strong>
      </label>
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.wenigBewegung} />
        <strong>Bewegung reduzieren</strong>
      </label>
      <span class="einstellung">
        <label class="schalter" data-einstellung="kampfZeichenAnsagen">
          <input type="checkbox" bind:checked={einstellungen.kampfZeichenAnsagen} />
          <strong>Zeichen im Kampf ansagen</strong>
        </label><Info von="kampfAnsage" />
      </span>
      <span class="einstellung tutorial-zeile">
        <label class="schalter" data-einstellung="tutorial">
          <input type="checkbox" checked={tutorial.aktiv} onchange={(e) => tutorial.setzeAktiv(e.currentTarget.checked, s.zufall.seed)} />
          <strong>Lehrjahr-Tutorial</strong>
        </label><Info von="tutorial" />
        {#if tutorial.aktiv || tutorial.erledigt.length > 0}
          <button type="button" class="knopf leise klein" onclick={() => tutorial.starte(s.zufall.seed)} data-tutorial-neustart>Neu starten</button>
        {/if}
      </span>
    </div>
  {:else if reiter === 'spielstand'}
    {#if spiel.demo}<p><strong>Vorführstand: wird nicht gespeichert.</strong></p>
    {:else}<p>Automatisch gespeichert{spiel.gesichert ? ` um ${zeit.format(spiel.gesichert)} Uhr` : ''}.</p>{/if}
    <h3>Sicherung als Datei<Info von="spielstandSicherung" /></h3>
    {#if atelierPortraets > 0 || atelierDekos > 0}
      <p class="klein leise">Im Paket enthalten: Spielstand, Wappen{#if atelierPortraets > 0}, {anzahl(atelierPortraets, 'Atelier-Porträt', 'Atelier-Porträts')}{/if}{#if atelierDekos > 0}, {anzahl(atelierDekos, 'umdekorierter Raum', 'umdekorierte Räume')}{/if}.</p>
    {/if}
    <div class="reihe">
      <button class="knopf" type="button" disabled={exportiert} onclick={exportieren} data-export-datei><Piktogramm name="herunterladen" /> {exportiert ? 'Wird gesichert …' : 'Als Datei speichern'}</button>
      <button class="knopf leise" type="button" onclick={() => dateiFeld?.click()} data-import-datei><Piktogramm name="laden" /> Aus Datei laden …</button>
      <input bind:this={dateiFeld} class="unsichtbar" type="file" accept=".json,application/json" tabindex="-1" aria-hidden="true" onchange={importieren} />
    </div>
    {#if importVorschau}
      <SpielstandImportTeil
        paket={importVorschau.paket}
        dateiname={importVorschau.dateiname}
        onabbrechen={() => (importVorschau = null)}
        ongeladen={() => { importVorschau = null; oberflaeche.betrete('hof'); }}
      />
    {/if}
    <SicherungenTeil onwahl={(v) => (importVorschau = v)} />
    <h3>Gründungsurkunde<Info von="gruendungsurkunde" /></h3>
    <Gruendungsurkunde {...urkunde} />
    <h3>Vorbereitete Spielstände</h3>
    <p>Spätere Jahre zum Ausprobieren; sie ersetzen deinen Stand.</p>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'spielstaende' })}><Piktogramm name="buch" /> Spielstände …</button>
    <h3>Neues Spiel</h3>
    {#if neuFragen}
      <p><strong>Wirklich neu beginnen?</strong></p>
      <p>Mit dem Siegel der neuen Urkunde wird dein Spielstand überschrieben.</p>
      <div class="reihe">
        <button class="knopf" type="button" onclick={neuesSpiel} data-neues-spiel>Gestüt gründen …</button>
        <button class="knopf leise" type="button" onclick={() => (neuFragen = false)}>Abbrechen</button>
      </div>
    {:else}
      <p>Du gründest ein neues Gestüt und wählst, wie es beginnt.</p>
      <div class="reihe">
        <button class="knopf leise" type="button" onclick={() => (neuFragen = true)}><Piktogramm name="neu" /> Neues Spiel …</button>
        <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'einstieg' })}><Piktogramm name="buch" /> Einstieg zeigen</button>
      </div>
    {/if}
  {:else}
    <dl class="steckbrief">
      <dt><kbd>1</kbd> … <kbd>6</kbd></dt><dd>Übersicht, Stall, Bruthaus, Labor, Kontor, Stadt</dd>
      <dt><kbd>Tab</kbd> / <kbd>Enter</kbd></dt><dd>Dinge im Raum anwählen und benutzen</dd>
      <dt><kbd>H</kbd></dt><dd>alle Hotspots hervorheben</dd>
      <dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>in breiten Räumen zur Seite blicken</dd>
      <dt><kbd>Esc</kbd></dt><dd>Fenster schließen bzw. zurück</dd>
      <dt><kbd>W</kbd></dt><dd>„Weiter“: die Zeit läuft bis zum nächsten Halt</dd>
      <dt><kbd>Umschalt</kbd> + <kbd>W</kbd></dt><dd>nur eine Woche weiter</dd>
      <dt><kbd>A</kbd></dt><dd>was gerade ansteht</dd>
      <dt><kbd>J</kbd></dt><dd>Plan der Jahreszeit</dd>
      <dt><kbd>Z</kbd></dt><dd>Zuchtbuch</dd>
      <dt><kbd>B</kbd></dt><dd>Handbuch</dd>
      <dt><kbd>E</kbd></dt><dd>Abenteuerbuch</dd>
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
  .einstellung {
    display: flex;
    align-items: baseline;
  }
</style>
