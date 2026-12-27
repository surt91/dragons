<!--
  Ein Gestüt in der Liste „Deine Gestüte“ (ADR 0050): Name, Datum, „zuletzt gespielt“; öffnen, umbenennen, als Datei
  sichern und mit Rückfrage löschen. Haken: `data-gestuet-…` je Knopf.
-->
<script lang="ts">
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { speichereAlsDatei } from '../lib/datei.ts';
  import { type GestuetEintrag, alsDatei, benenne, loesche, oeffne } from '../lib/gestuete.ts';
  import { PLATZ_NAME_HOECHSTENS } from '../lib/plaetze.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { datumText } from '../lib/texte.ts';

  interface Props {
    eintrag: GestuetEintrag;
    /** An irgendeinem Gestüt läuft gerade etwas: Knöpfe gesperrt. */
    beschaeftigt: boolean;
    /** Führt eine Aktion aus und sperrt solange die ganze Liste. */
    tue: (aktion: () => Promise<boolean>) => Promise<boolean>;
    /** Die Liste neu laden. */
    geaendert: () => Promise<void>;
  }
  let { eintrag: e, beschaeftigt, tue, geaendert }: Props = $props();

  let frage = $state<'umbenennen' | 'loeschen' | null>(null);
  let neuerName = $state('');
  /** In der Löschfrage als Datei gesichert. */
  let gesichert = $state(false);

  const zeit = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  function frageNach(art: 'umbenennen' | 'loeschen'): void {
    neuerName = e.titel;
    gesichert = false;
    frage = art;
  }

  async function umbenennen(): Promise<void> {
    const name = neuerName.trim() === e.gestuet ? '' : neuerName;
    if (!(await tue(() => benenne(e.id, name)))) return;
    frage = null;
    await geaendert();
  }

  async function endgueltigLoeschen(): Promise<void> {
    if (!(await tue(() => loesche(e, gesichert)))) return;
    frage = null;
    spiel.melde(`„${e.titel}“ ist gelöscht.`, 'erfolg');
    await geaendert();
  }

  async function sichern(): Promise<void> {
    if (await tue(() => (e.offen ? speichereAlsDatei() : alsDatei(e)))) gesichert = true;
  }
</script>

<div class="gestuete-zeile">
  <span>
    <strong>{e.titel}</strong>
    {#if e.offen}<span class="abzeichen moos"><Piktogramm name="haken" /> offen</span>{/if}
    {#if e.stern !== null}<span class="abzeichen" data-gestuet-stern><Piktogramm name="stern" /> {e.stern}<span class="unsichtbar"> geschafft</span></span>{/if}
    <br />
    <span class="klein">
      {#if e.unlesbar}<Piktogramm name="warnung" /> Der Spielstand lässt sich nicht laden.
      {:else}{#if e.name !== null && e.gestuet !== null}Gestüt {e.gestuet} ·{' '}{/if}{e.woche === null ? '' : datumText(e.woche)}{/if}
    </span>
    {#if e.gespielt !== null && !e.offen}<span class="klein leise"> · zuletzt gespielt {zeit.format(e.gespielt)} Uhr</span>{/if}
  </span>
  <span class="reihe">
    {#if !e.offen && !e.unlesbar}
      <button class="knopf leise klein" type="button" disabled={beschaeftigt} onclick={() => tue(() => oeffne(e.id))} aria-label="{e.titel} öffnen" data-gestuet-oeffnen><Piktogramm name="start" /> Öffnen</button>
    {/if}
    {#if spiel.speichert}
      <button class="knopf leise klein" type="button" disabled={beschaeftigt} onclick={() => frageNach('umbenennen')} aria-label="{e.titel} umbenennen" data-gestuet-umbenennen><Piktogramm name="stift" /> Umbenennen</button>
    {/if}
    <button class="knopf leise klein" type="button" disabled={beschaeftigt} onclick={() => sichern()} aria-label="{e.titel} als Datei speichern" data-gestuet-datei><Piktogramm name="herunterladen" /> Datei</button>
    {#if !e.offen}
      <button class="knopf leise klein" type="button" disabled={beschaeftigt} onclick={() => frageNach('loeschen')} aria-label="{e.titel} löschen" data-gestuet-loeschen><Piktogramm name="papierkorb" /> Löschen …</button>
    {/if}
  </span>
</div>
{#if frage === 'umbenennen'}
  <form class="reihe" onsubmit={(ev) => { ev.preventDefault(); void umbenennen(); }}>
    <label class="feld"><span>Name in der Liste</span>
      <input type="text" bind:value={neuerName} maxlength={PLATZ_NAME_HOECHSTENS} data-gestuet-name /></label>
    <button class="knopf leise klein" type="submit" disabled={beschaeftigt}>Übernehmen</button>
    <button class="knopf leise klein" type="button" onclick={() => (frage = null)}>Abbrechen</button>
  </form>
{:else if frage === 'loeschen'}
  <div class="gestuete-frage" role="alertdialog" aria-labelledby="gestuete-frage-titel" data-gestuet-frage>
    <h3 id="gestuete-frage-titel"><Piktogramm name="warnung" /> „{e.titel}“ wirklich löschen?</h3>
    <p>Atelier-Bilder und Sicherungen gehen verloren, der letzte Stand bleibt als Sicherung.</p>
    <div class="reihe">
      <button class="knopf leise" type="button" disabled={beschaeftigt} onclick={() => sichern()}><Piktogramm name="herunterladen" /> Erst sichern</button>
      <button class="knopf moos" type="button" disabled={beschaeftigt} onclick={() => endgueltigLoeschen()} data-gestuet-loeschen-ja><Piktogramm name="papierkorb" /> Gestüt löschen</button>
      <button class="knopf leise" type="button" onclick={() => (frage = null)}>Abbrechen</button>
    </div>
    {#if gesichert}<p class="klein"><Piktogramm name="haken" /> Als Datei gespeichert.</p>{/if}
  </div>
{/if}

<style>
  .gestuete-zeile {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3);
    align-items: center;
    justify-content: space-between;
  }
  .gestuete-frage {
    padding: var(--a3);
    border: 2px solid var(--rote-tinte);
    border-radius: 2px;
  }
  .gestuete-frage h3 {
    display: flex;
    gap: var(--a2);
    align-items: center;
    margin-top: 0;
  }
</style>
