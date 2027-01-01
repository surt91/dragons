<!--
  Menü (Zahnrad in der Leiste, Taste M): „Häufig“, die eigenen Drachen und alle Funktionen mit ihrem Ort (Einträge in
  lib/menue.ts; jeder wechselt den Raum und öffnet dort sein Fenster), Einstellungen (Assistenzmodus, Ton, große
  Schrift, Bewegung reduzieren, Herunterladen für unterwegs), Spielstand speichern, laden, exportieren, vorbereitete Spielstände für den Spieltest,
  eigene Gestüte, Tastaturhilfe, Über das Spiel (Mitwirkung und Lizenzen); unten die Version des Spiels (ADR 0057).
-->
<script lang="ts">
  import {
    SCHWIERIGKEIT_NAME, abwesenheitsGrund, drachenNachWohnort, setzeAssistenzmodus, setzeOhneAbschied, urkundeVon,
  } from '@drachen/kern';
  import Gruendungsurkunde from '../lib/komponenten/Gruendungsurkunde.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import { weiteresGestuetGrund } from '../lib/gestuete.ts';
  import Fenster from './Fenster.svelte';
  import OfflineTeil from './OfflineTeil.svelte';
  import SicherungenTeil from './SicherungenTeil.svelte';
  import SpielstandImportTeil from './SpielstandImportTeil.svelte';
  import UeberTeil from './UeberTeil.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Kampftempowahl from '../lib/komponenten/Kampftempowahl.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { atelierDeko } from '../lib/atelier-deko.svelte.ts';
  import { ladePortraets } from '../lib/portraetspeicher.ts';
  import { kannBildschirmAnlassen } from '../lib/bildschirm.ts';
  import { kannVollbild } from '../lib/vollbild.ts';
  import { einstellungen } from '../lib/einstellungen.svelte.ts';
  import { ENTWICKLERHILFEN } from '../lib/entwicklerhilfen.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { tutorial } from '../lib/tutorial.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import type { RaumId } from '../lib/fenster.ts';
  import { HAEUFIGE_EINTRAEGE, MENUE_ORTE, type MenueEintrag, drachenZiel, menueZiel, sichtbareEintraege } from '../lib/menue.ts';
  import { anzahl, datumText } from '../lib/texte.ts';
  import { ortText } from '../lib/zucht.ts';
  import { kurzname } from '../raeume/hilfen.ts';
  import { RAEUME, raumSichtbar, sichtbareNavigation } from '../raeume/index.ts';
  import { pruefeImportDatei, speichereAlsDatei } from '../lib/datei.ts';
  import type { GelesenesPaket } from '../lib/spielstand-paket.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const version: string = import.meta.env.VITE_SPIELVERSION;
  const s = $derived(spiel.stand);
  let reiter = $state<'funktionen' | 'einstellungen' | 'spielstand' | 'tastatur' | 'ueber'>('funktionen');
  const urkunde = $derived(urkundeVon(s));
  let dateiFeld = $state<HTMLInputElement | null>(null);
  let exportiert = $state(false);
  let importVorschau = $state.raw<{ paket: GelesenesPaket; dateiname: string } | null>(null);
  const zeit = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const atelierPortraets = $derived(reiter === 'spielstand' ? Object.keys(ladePortraets()).length : 0);
  const atelierDekos = $derived(Object.values(atelierDeko.datensaetze).filter((d) => d.fassungen.length > 0).length);

  /** Alle eigenen Drachen nach Wohnort, in der Reihenfolge, in der auch Box und Steckbrief blättern. */
  const wohnorte = $derived(reiter !== 'funktionen' ? [] : drachenNachWohnort(s).map(({ ort, drachen }) => ({
    ort, name: ortText({ ort, halter: null }).kurz,
    drachen: drachen.map((d) => ({ id: d.id, name: kurzname(d), fort: abwesenheitsGrund(s, d.id) })),
  })));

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
</script>

{#snippet funktion(raum: RaumId, e: MenueEintrag)}
  {@const ziel = menueZiel(raum, e, s)}
  {#if 'grund' in ziel}<Aktionsknopf art="leise klein" grund={ziel.grund} onclick={() => {}}>{e.name}</Aktionsknopf>
  {:else}<button class="eintrag" type="button" onclick={() => oberflaeche.gehe(ziel)}>{e.name}</button>{/if}
{/snippet}

<Fenster breite="voll" titel="Menü" untertitel="Gestüt {s.gestuet.name} · {datumText(s.woche)} · {SCHWIERIGKEIT_NAME[urkunde.grad]}" onschliessen={schliessen}>
  <div class="reiter" role="tablist" aria-label="Menü">
    <button type="button" role="tab" aria-selected={reiter === 'funktionen'} onclick={() => (reiter = 'funktionen')}>Alle Funktionen</button>
    <button type="button" role="tab" aria-selected={reiter === 'einstellungen'} onclick={() => (reiter = 'einstellungen')}>Einstellungen</button>
    <button type="button" role="tab" aria-selected={reiter === 'spielstand'} onclick={() => (reiter = 'spielstand')}>Spielstand</button>
    <button type="button" role="tab" aria-selected={reiter === 'tastatur'} onclick={() => (reiter = 'tastatur')}>Tastatur</button>
    <button type="button" role="tab" aria-selected={reiter === 'ueber'} onclick={() => (reiter = 'ueber')}>Über das Spiel</button>
  </div>

  {#if reiter === 'funktionen'}
    <section data-menue-haeufig>
      <h3>Häufig</h3>
      <ul class="menueliste reihum">
        {#each HAEUFIGE_EINTRAEGE as { raum, eintrag } (eintrag.name)}<li>{@render funktion(raum, eintrag)}</li>{/each}
      </ul>
    </section>
    <section data-menue-drachen>
      <h3>Drachen</h3>
      <dl class="wohnorte">
        {#each wohnorte as w (w.ort)}
          <div class="wohnort">
            <dt>{w.name}</dt>
            <dd>
              <ul class="menueliste reihum">
                {#each w.drachen as d (d.id)}
                  <li><button class="eintrag" type="button" title={d.fort} data-menue-drache={d.id} onclick={() => oberflaeche.gehe(drachenZiel(d.id))}>{d.name}</button>{#if d.fort}{' '}<span class="klein leise">unterwegs</span>{/if}</li>
                {/each}
              </ul>
            </dd>
          </div>
        {/each}
      </dl>
    </section>
    <div class="orte">
      {#each MENUE_ORTE.filter((o) => raumSichtbar(s, o.raum)) as o (o.raum)}
        {@const eintraege = sichtbareEintraege(o, s)}
        <section class:lang={eintraege.length > 12} data-menue-ort={o.raum}>
          <h3><button class="ort" type="button" onclick={() => oberflaeche.betrete(o.raum)}>{RAEUME[o.raum].name}</button></h3>
          <ul class="menueliste">{#each eintraege as e (e.name)}<li>{@render funktion(o.raum, e)}</li>{/each}</ul>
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
      <span class="einstellung">
        <label class="schalter" data-einstellung="musik">
          <input type="checkbox" bind:checked={einstellungen.musik} />
          <strong>Musik</strong>
        </label>
        <input class="musikregler" type="range" min="0.1" max="1" step="0.05" aria-label="Lautstärke der Musik" bind:value={einstellungen.musikLautstaerke} disabled={!einstellungen.musik} data-einstellung="musikLautstaerke" />
      </span>
      <label class="schalter" data-einstellung="stimmen">
        <input type="checkbox" bind:checked={einstellungen.stimmen} />
        <strong>Stimmen und Vorlesen</strong>
      </label>
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.grosseSchrift} />
        <strong>Große Schrift</strong>
      </label>
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.wenigBewegung} />
        <strong>Bewegung reduzieren</strong>
      </label>
      <label class="schalter" data-einstellung="vollbild">
        <input type="checkbox" bind:checked={einstellungen.vollbild} disabled={!kannVollbild()} />
        <strong>Vollbild</strong>
        {#if !kannVollbild()}<span class="klein leise">Dieser Browser bietet das hier nicht an.</span>{/if}
      </label>
      <label class="schalter" data-einstellung="bildschirmAn">
        <input type="checkbox" bind:checked={einstellungen.bildschirmAn} disabled={!kannBildschirmAnlassen()} />
        <strong>Bildschirm anlassen</strong>
        {#if !kannBildschirmAnlassen()}<span class="klein leise">Dieser Browser bietet das hier nicht an.</span>{/if}
      </label>
      <span class="einstellung">
        <label class="schalter" data-einstellung="kampfZeichenAnsagen">
          <input type="checkbox" bind:checked={einstellungen.kampfZeichenAnsagen} />
          <strong>Zeichen im Kampf ansagen</strong>
        </label><Info von="kampfAnsage" />
      </span>
      <Kampftempowahl />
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
    <OfflineTeil />
  {:else if reiter === 'spielstand'}
    {#if spiel.demo}<p><strong>Vorführstand: wird nicht gespeichert.</strong></p>
    {:else}<p>Automatisch gespeichert{spiel.gesichert ? ` um ${zeit.format(spiel.gesichert)} Uhr` : ''}.</p>{/if}
    <h3>Deine Gestüte<Info von="mehrereGestuete" /></h3>
    <div class="reihe">
      <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'gestuete' })} data-gestuete-oeffnen><Piktogramm name="gestuet" /> Gestüte …</button>
      <span data-neues-spiel><Aktionsknopf grund={spiel.speichert ? weiteresGestuetGrund() : null} art="leise" onclick={() => oberflaeche.oeffne({ art: 'gruenden' })}><Piktogramm name="neu" /> Neues Spiel …</Aktionsknopf></span>
    </div>
    <h3>Sicherung als Datei<Info von="spielstandSicherung" /></h3>
    {#if atelierPortraets > 0 || atelierDekos > 0}
      <p class="klein leise">Im Paket enthalten: Spielstand, Wappen{#if atelierPortraets > 0}, {anzahl(atelierPortraets, 'Atelier-Porträt', 'Atelier-Porträts')}{/if}{#if atelierDekos > 0}, {anzahl(atelierDekos, 'umdekorierter Raum', 'umdekorierte Räume')}{/if}.</p>
    {/if}
    <div class="reihe">
      <button class="knopf leise" type="button" disabled={exportiert} onclick={exportieren} data-export-datei><Piktogramm name="herunterladen" /> {exportiert ? 'Wird gesichert …' : 'Als Datei speichern'}</button>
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
    {#if ENTWICKLERHILFEN}
      <h3>Vorbereitete Spielstände</h3>
      <p>Spätere Jahre zum Ausprobieren; sie ersetzen deinen Stand.</p>
      <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'spielstaende' })}><Piktogramm name="buch" /> Spielstände …</button>
    {/if}
    <div class="reihe">
      <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'einstieg' })}><Piktogramm name="buch" /> Einstieg zeigen</button>
    </div>
  {:else if reiter === 'ueber'}
    <UeberTeil />
  {:else}
    <div class="zwei-spalten">
      <dl class="steckbrief" data-raumtasten>
        {#each sichtbareNavigation(s) as n (n.raum)}<dt><kbd>{n.taste}</kbd></dt><dd>{RAEUME[n.raum].name}</dd>{/each}
      </dl>
      <dl class="steckbrief">
        <dt><kbd>Tab</kbd> / <kbd>Enter</kbd></dt><dd>Dinge im Raum anwählen und benutzen</dd>
        <dt><kbd>H</kbd></dt><dd>alle Hotspots hervorheben, auf der Übersicht mit Namen</dd>
        <dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>in breiten Räumen zur Seite blicken</dd>
        <dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>in Box und Steckbrief: voriger bzw. nächster Drache</dd>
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
    </div>
    {#if ENTWICKLERHILFEN}<p class="klein leise">Entwicklung: <a href="#/minispiele">Minispiele ausprobieren</a> · Editor der Bühne mit <code>?editor</code> hinter der Raumadresse.</p>{/if}
  {/if}
  {#snippet fuss()}<span class="klein leise" data-version={version}>Version {version}</span><button class="knopf leise" type="button" onclick={schliessen}>Weiterspielen</button>{/snippet}
</Fenster>

<style>
  .menueliste {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .reihum {
    display: flex;
    flex-wrap: wrap;
    gap: 0 1.5rem;
  }
  .wohnorte {
    display: flex;
    flex-wrap: wrap;
    gap: 0 2.4rem;
    margin: 0;
  }
  .wohnort {
    display: flex;
    gap: 0 0.8rem;
  }
  .wohnort dt {
    flex: none;
    padding: 0.05rem 0;
    color: var(--tinte-leise);
  }
  .wohnort dd {
    margin: 0;
  }
  .orte {
    columns: 14rem;
    column-gap: 1.4rem;
    margin-top: 1rem;
    padding-top: 0.8rem;
    border-top: 1px solid var(--linie);
  }
  .orte > section {
    break-inside: avoid;
    padding-bottom: 0.9rem;
  }
  /* Ein langer Ort bestimmte sonst allein die Höhe, und rechts blieben Spalten leer */
  .orte > .lang {
    break-inside: auto;
  }
  .orte h3 {
    break-after: avoid;
  }
  .orte h3 {
    margin: 0;
  }
  .ort,
  .eintrag {
    border: 0;
    background: none;
    padding: 0.05rem 0;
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
  .musikregler {
    width: 10rem;
    margin-left: var(--a3);
    accent-color: var(--moos);
  }
  .einstellung {
    display: flex;
    align-items: center;
  }
  .tutorial-zeile .knopf {
    margin-left: 0.6rem;
  }
  @media (hover: none) and (pointer: coarse) {
    .eintrag,
    .ort,
    .wohnort dt {
      padding: 0.45rem 0;
    }
  }
</style>
