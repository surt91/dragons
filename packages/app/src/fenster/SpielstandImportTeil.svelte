<!--
  Vorschau und Sicherheitsabfrage beim Import eines Spielstands aus einer Datei (Menü, Spielstände, Einstieg, Gründung):
  zeigt Wappen, Gestütsname, Datum, Schwierigkeitsgrad, Bestand und enthaltene Atelier-Bilder, bevor der laufende Stand
  überschrieben wird. Bietet an, diesen zuerst als Datei zu sichern oder den neuen als weiteres Gestüt anzulegen (ADR 0050).
-->
<script lang="ts">
  import { SCHWIERIGKEIT_NAME } from '@drachen/kern';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import WappenBild from '../lib/komponenten/WappenBild.svelte';
  import { speichereAlsDatei, uebernehmeSpielstandPaket } from '../lib/datei.ts';
  import { uebernimmAlsWeiteres, weiteresGestuetGrund } from '../lib/gestuete.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { type GelesenesPaket, paketVorschau } from '../lib/spielstand-paket.ts';
  import { anzahl, datumText, formatGold } from '../lib/texte.ts';

  interface Props {
    paket: GelesenesPaket;
    dateiname?: string;
    /** Erststart ohne eigenen gespielten Stand: keine Überschreib-Warnung, kein „Erst sichern“. */
    ohneAktuellenStand?: boolean;
    onabbrechen: () => void;
    ongeladen: () => void;
  }

  let { paket, dateiname, ohneAktuellenStand = false, onabbrechen, ongeladen }: Props = $props();
  const v = $derived(paketVorschau(paket));
  const mitWarnung = $derived(!ohneAktuellenStand);

  let gesichert = $state(false);
  let sichert = $state(false);
  let laedt = $state(false);

  const exportDatum = new Intl.DateTimeFormat('de-DE', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  function formatExport(iso: string | null): string | null {
    if (!iso) return null;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : `${exportDatum.format(d)} Uhr`;
  }

  const gesichertText = $derived(formatExport(v.exportiertAm));
  const atelierTeile = $derived([
    ...(v.portraets > 0 ? [anzahl(v.portraets, 'Drachen-Porträt', 'Drachen-Porträts')] : []),
    ...(v.dekoRaeume > 0 ? [`${anzahl(v.dekoRaeume, 'umdekorierter Raum', 'umdekorierte Räume')} (${anzahl(v.dekoFassungen, 'Entwurf', 'Entwürfe')})`] : []),
  ]);

  async function sichern(): Promise<void> {
    sichert = true;
    try {
      if (await speichereAlsDatei()) gesichert = true;
    } finally {
      sichert = false;
    }
  }

  /** Gelingt es, lädt die Seite mit dem neuen Gestüt neu. */
  async function alsWeiteres(): Promise<void> {
    laedt = true;
    laedt = await uebernimmAlsWeiteres(paket);
  }

  async function bestaetigen(): Promise<void> {
    laedt = true;
    try {
      if (await uebernehmeSpielstandPaket(paket, gesichert)) ongeladen();
    } finally {
      laedt = false;
    }
  }
</script>

<div class="import-vorschau" role="alertdialog" aria-labelledby="import-vorschau-titel" data-import-vorschau>
  <div class="import-kopf">
    <WappenBild wappen={v.wappen} groesse="3rem" />
    <div>
      <h3 id="import-vorschau-titel"><Piktogramm name="laden" /> Gestüt „{v.gestuetName}“ laden?</h3>
      <p class="klein leise">
        {#if v.zuechter}{v.zuechter} · {/if}{datumText(v.woche)} · {SCHWIERIGKEIT_NAME[v.grad]}
        {#if dateiname} · {dateiname}{/if}
      </p>
    </div>
  </div>

  <ul class="liste-schlicht import-fakten">
    <li><strong>Bestand:</strong> {anzahl(v.drachen, 'Drache', 'Drachen')}, {anzahl(v.eier, 'Ei', 'Eier')} · {formatGold(v.gold)} · Ruf {v.ruf}</li>
    {#if v.format === 'paket'}
      {#if atelierTeile.length > 0}
        <li data-import-atelier><strong>Atelier im Paket:</strong> {atelierTeile.join(', ')}</li>
      {:else}
        <li class="klein leise" data-import-atelier>Vollpaket ohne Atelier-Bilder (lokale Atelier-Bilder werden zurückgesetzt).</li>
      {/if}
    {:else}
      <li class="klein leise" data-import-atelier>Älteres Dateiformat ohne Atelier-Paket; vorhandene lokale Atelier-Bilder bleiben erhalten.</li>
    {/if}
    {#if gesichertText}
      <li class="klein leise">Gesichert am {gesichertText}</li>
    {/if}
  </ul>

  {#if mitWarnung}
    <p class="import-warnung">
      <Piktogramm name="warnung" /> Dein aktueller Stand <strong>{spiel.stand.gestuet.name}, {datumText(spiel.stand.woche)}</strong> wird ersetzt.
    </p>
  {/if}

  <div class="reihe">
    {#if mitWarnung && !spiel.demo}
      <button class="knopf leise" type="button" disabled={sichert || laedt} onclick={sichern} data-import-sichern>
        <Piktogramm name="herunterladen" /> {sichert ? 'Wird gesichert …' : gesichert ? 'Noch einmal sichern' : 'Erst sichern'}
      </button>
    {/if}
    {#if mitWarnung && spiel.speichert}
      <span data-import-weiteres><Aktionsknopf grund={laedt ? 'Wird geladen …' : weiteresGestuetGrund()} onclick={alsWeiteres}><Piktogramm name="plus" /> Als weiteres Gestüt</Aktionsknopf></span>
    {/if}
    <button class="knopf" class:leise={mitWarnung && spiel.speichert} class:moos={mitWarnung && !spiel.speichert} type="button" disabled={laedt} onclick={bestaetigen} data-import-bestaetigen>
      <Piktogramm name="laden" /> {laedt ? 'Wird geladen …' : mitWarnung ? 'Laden und ersetzen' : 'Spielstand laden'}
    </button>
    <button class="knopf leise" type="button" disabled={laedt} onclick={onabbrechen} data-import-abbrechen>Abbrechen</button>
  </div>
  {#if gesichert}<p class="klein"><Piktogramm name="haken" /> Aktueller Stand gesichert.</p>{/if}
</div>

<style>
  .import-vorschau {
    display: grid;
    gap: 0.6rem;
    padding: 0.75rem 0.95rem 0.85rem;
    border-radius: 2px;
    background: rgb(248 232 190 / 0.78);
    box-shadow: inset 0 0 0 2px var(--rote-tinte);
  }
  .import-kopf {
    display: flex;
    gap: 0.75rem;
    align-items: center;
  }
  .import-kopf h3,
  .import-kopf p,
  .import-warnung {
    margin: 0;
  }
  .import-kopf h3 {
    display: flex;
    gap: 0.35rem;
    align-items: center;
  }
  .import-fakten {
    display: grid;
    gap: 0.25rem;
    margin: 0;
  }
  .import-warnung {
    display: flex;
    gap: 0.35rem;
    align-items: baseline;
    flex-wrap: wrap;
  }
</style>
