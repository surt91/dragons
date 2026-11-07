<!--
  Fensterschicht über der abgedunkelten Bühne: zeigt das oberste Fenster des Stapels. Esc schließt (App),
  ein Klick neben das Fenster ebenso. Beim Öffnen wandert der Fokus auf den Fenstertitel, beim Schließen zurück.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import AusbauFenster from './AusbauFenster.svelte';
  import HinweisFenster from './HinweisFenster.svelte';
  import SteckbriefFenster from './SteckbriefFenster.svelte';
  import ZuwendungFenster from './ZuwendungFenster.svelte';
  import NameFenster from './NameFenster.svelte';
  import FutterplanFenster from './FutterplanFenster.svelte';
  import WochenprogrammFenster from './WochenprogrammFenster.svelte';
  import EiFenster from './EiFenster.svelte';
  import EierkisteFenster from './EierkisteFenster.svelte';
  import TemperaturFenster from './TemperaturFenster.svelte';
  import PaarungFenster from './PaarungFenster.svelte';
  import GeraetFenster from './GeraetFenster.svelte';
  import GeraeteFenster from './GeraeteFenster.svelte';
  import StammbaumFenster from './StammbaumFenster.svelte';
  import PersonFenster from './PersonFenster.svelte';
  import GesindeFenster from './GesindeFenster.svelte';
  import HaendlerFenster from './HaendlerFenster.svelte';
  import GeraetehaendlerFenster from './GeraetehaendlerFenster.svelte';
  import AnschlagbrettFenster from './AnschlagbrettFenster.svelte';
  import MinispielFenster from './MinispielFenster.svelte';
  import ErgebnisFenster from './ErgebnisFenster.svelte';
  import PostFenster from './PostFenster.svelte';
  import BriefFenster from './BriefFenster.svelte';
  import KalenderFenster from './KalenderFenster.svelte';
  import PokaleFenster from './PokaleFenster.svelte';
  import FinanzenFenster from './FinanzenFenster.svelte';
  import NotizbuchFenster from './NotizbuchFenster.svelte';
  import SonnenwieseFenster from './SonnenwieseFenster.svelte';
  import MenueFenster from './MenueFenster.svelte';
  import EinstiegFenster from './EinstiegFenster.svelte';

  const f = $derived(oberflaeche.oben);
  const schliessen = (): void => oberflaeche.schliesse();
  let schicht = $state<HTMLElement | null>(null);
  let vorherFokus: HTMLElement | null = null;

  $effect(() => {
    const offen = f !== undefined;
    const schluessel = f ? JSON.stringify(f) : '';
    void schluessel;
    if (offen) {
      if (!vorherFokus) vorherFokus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      void tick().then(() => (schicht?.querySelector<HTMLElement>('[autofocus]') ?? schicht?.querySelector<HTMLElement>('[data-fenstertitel]'))?.focus({ preventScroll: true }));
    } else if (vorherFokus) {
      const ziel = vorherFokus;
      vorherFokus = null;
      if (ziel.isConnected) ziel.focus({ preventScroll: true });
    }
  });

  function daneben(e: MouseEvent): void {
    if (e.target === e.currentTarget && f?.art !== 'minispiel') schliessen();
  }
</script>

{#if f}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Esc schließt über die App) -->
  <div class="fensterschicht" bind:this={schicht} onclick={daneben}>
    {#key JSON.stringify(f)}
      {#if f.art === 'ausbau'}<AusbauFenster gebaeude={f.gebaeude} {schliessen} />
      {:else if f.art === 'bauplatz'}<HinweisFenster titel="Bauplatz: {f.name}" text={f.text} {schliessen} />
      {:else if f.art === 'freieBox'}<HinweisFenster titel="Freie Box" text="Diese Box ist frei. Neue Drachen gibt es beim Drachenhändler in der Stadt; Jungtiere aus dem Bruthaus ziehen ein, sobald sie Jungdrachen sind." ziel="stadt" zielText="Zur Stadt" {schliessen} />
      {:else if f.art === 'steckbrief'}<SteckbriefFenster drachenId={f.drachenId} reiter={f.reiter} {schliessen} />
      {:else if f.art === 'zuwendung'}<ZuwendungFenster zielId={f.zielId} taetigkeit={f.taetigkeit} {schliessen} />
      {:else if f.art === 'name'}<NameFenster drachenId={f.drachenId} {schliessen} />
      {:else if f.art === 'futterplan'}<FutterplanFenster drachenId={f.drachenId} {schliessen} />
      {:else if f.art === 'wochenprogramm'}<WochenprogrammFenster {schliessen} />
      {:else if f.art === 'ei'}<EiFenster eiId={f.eiId} {schliessen} />
      {:else if f.art === 'eierkiste'}<EierkisteFenster {schliessen} />
      {:else if f.art === 'temperatur'}<TemperaturFenster {schliessen} />
      {:else if f.art === 'paarung'}<PaarungFenster mutter={f.mutter} vater={f.vater} {schliessen} />
      {:else if f.art === 'geraet'}<GeraetFenster geraet={f.geraet} {schliessen} />
      {:else if f.art === 'geraete'}<GeraeteFenster {schliessen} />
      {:else if f.art === 'stammbaum'}<StammbaumFenster drachenId={f.drachenId} {schliessen} />
      {:else if f.art === 'person'}<PersonFenster personalId={f.personalId} {schliessen} />
      {:else if f.art === 'gesinde'}<GesindeFenster {schliessen} />
      {:else if f.art === 'haendler'}<HaendlerFenster {schliessen} />
      {:else if f.art === 'geraetehaendler'}<GeraetehaendlerFenster {schliessen} />
      {:else if f.art === 'anschlagbrett'}<AnschlagbrettFenster {schliessen} />
      {:else if f.art === 'minispiel'}<MinispielFenster startId={f.startId} {schliessen} />
      {:else if f.art === 'ergebnis'}<ErgebnisFenster ergebnis={f.ergebnis} vorbereitung={f.vorbereitung} {schliessen} />
      {:else if f.art === 'post'}<PostFenster {schliessen} />
      {:else if f.art === 'brief'}<BriefFenster briefId={f.briefId} {schliessen} />
      {:else if f.art === 'kalender'}<KalenderFenster {schliessen} />
      {:else if f.art === 'pokale'}<PokaleFenster {schliessen} />
      {:else if f.art === 'finanzen'}<FinanzenFenster {schliessen} />
      {:else if f.art === 'notizbuch'}<NotizbuchFenster reiter={f.reiter} {schliessen} />
      {:else if f.art === 'sonnenwiese'}<SonnenwieseFenster {schliessen} />
      {:else if f.art === 'menue'}<MenueFenster {schliessen} />
      {:else if f.art === 'einstieg'}<EinstiegFenster {schliessen} />
      {/if}
    {/key}
  </div>
{/if}
