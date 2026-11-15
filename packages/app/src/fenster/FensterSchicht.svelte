<!--
  Fensterschicht über der abgedunkelten Bühne: zeigt das oberste Fenster des Stapels. Esc schließt (App),
  ein Klick neben das Fenster ebenso. Beim Öffnen wandert der Fokus auf den Fenstertitel, beim Schließen zurück.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import AusbauFenster from './AusbauFenster.svelte';
  import BauplaeneFenster from './BauplaeneFenster.svelte';
  import HinweisFenster from './HinweisFenster.svelte';
  import SteckbriefFenster from './SteckbriefFenster.svelte';
  import ZuwendungFenster from './ZuwendungFenster.svelte';
  import NameFenster from './NameFenster.svelte';
  import FutterplanFenster from './FutterplanFenster.svelte';
  import PlaeneFenster from './PlaeneFenster.svelte';
  import JahreszeitFenster from './JahreszeitFenster.svelte';
  import HaltFenster from './HaltFenster.svelte';
  import WeiterFragenFenster from './WeiterFragenFenster.svelte';
  import AusflugFenster from './AusflugFenster.svelte';
  import TechnikFenster from './TechnikFenster.svelte';
  import TagFenster from './TagFenster.svelte';
  import BindungsmomentFenster from './BindungsmomentFenster.svelte';
  import KinderstubeFenster from './KinderstubeFenster.svelte';
  import StandardtafelFenster from './StandardtafelFenster.svelte';
  import JahreswertungFenster from './JahreswertungFenster.svelte';
  import EiFenster from './EiFenster.svelte';
  import EierkisteFenster from './EierkisteFenster.svelte';
  import TemperaturFenster from './TemperaturFenster.svelte';
  import PaarungFenster from './PaarungFenster.svelte';
  import GeraetFenster from './GeraetFenster.svelte';
  import GeraeteFenster from './GeraeteFenster.svelte';
  import ZuchtbuchFenster from './ZuchtbuchFenster.svelte';
  import DeckkatalogFenster from './DeckkatalogFenster.svelte';
  import FarbschlagFenster from './FarbschlagFenster.svelte';
  import VerbandshausFenster from './VerbandshausFenster.svelte';
  import SpielstaendeFenster from './SpielstaendeFenster.svelte';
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
  import HandbuchFenster from './HandbuchFenster.svelte';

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

  /** Briefe mit Bindungsmoment erscheinen als eigene Szene. */
  const istMoment = (briefId: string): boolean => spiel.stand.post.find((b) => b.id === briefId)?.art === 'bindungsmoment';

  function daneben(e: MouseEvent): void {
    if (e.target === e.currentTarget && f?.art !== 'minispiel') schliessen();
  }
</script>

{#if f}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Esc schließt über die App) -->
  <div class="fensterschicht" data-fensterschicht bind:this={schicht} onclick={daneben}>
    {#key JSON.stringify(f)}
      {#if f.art === 'ausbau'}<AusbauFenster gebaeude={f.gebaeude} {schliessen} />
      {:else if f.art === 'bauplaene'}<BauplaeneFenster {schliessen} />
      {:else if f.art === 'freieBox'}<HinweisFenster titel="Freie Box" text="Neue Drachen gibt es bei der Drachenhändlerin in der Stadt." ziel="stadt" zielText="Zur Stadt" {schliessen} />
      {:else if f.art === 'steckbrief'}<SteckbriefFenster drachenId={f.drachenId} reiter={f.reiter} {schliessen} />
      {:else if f.art === 'zuwendung'}<ZuwendungFenster zielId={f.zielId} taetigkeit={f.taetigkeit} {schliessen} />
      {:else if f.art === 'name'}<NameFenster drachenId={f.drachenId} {schliessen} />
      {:else if f.art === 'futterplan'}<FutterplanFenster drachenId={f.drachenId} {schliessen} />
      {:else if f.art === 'plaene'}<PlaeneFenster {schliessen} />
      {:else if f.art === 'jahreszeit'}<JahreszeitFenster {schliessen} />
      {:else if f.art === 'halt'}<HaltFenster {schliessen} />
      {:else if f.art === 'weiterFragen'}<WeiterFragenFenster einzel={f.einzel} {schliessen} />
      {:else if f.art === 'ausflug'}<AusflugFenster drachenId={f.drachenId} {schliessen} />
      {:else if f.art === 'technik'}<TechnikFenster drachenId={f.drachenId} {schliessen} />
      {:else if f.art === 'tag'}<TagFenster ergebnis={f.ergebnis} {schliessen} />
      {:else if f.art === 'bindungsmoment'}<BindungsmomentFenster briefId={f.briefId} {schliessen} />
      {:else if f.art === 'kinderstube'}<KinderstubeFenster drachenId={f.drachenId} {schliessen} />
      {:else if f.art === 'standardtafel'}<StandardtafelFenster artId={f.artId} drachenId={f.drachenId} {schliessen} />
      {:else if f.art === 'jahreswertung'}<JahreswertungFenster {schliessen} />
      {:else if f.art === 'ei'}<EiFenster eiId={f.eiId} {schliessen} />
      {:else if f.art === 'eierkiste'}<EierkisteFenster {schliessen} />
      {:else if f.art === 'temperatur'}<TemperaturFenster {schliessen} />
      {:else if f.art === 'paarung'}<PaarungFenster mutter={f.mutter} vater={f.vater} {schliessen} />
      {:else if f.art === 'geraet'}<GeraetFenster geraet={f.geraet} {schliessen} />
      {:else if f.art === 'geraete'}<GeraeteFenster {schliessen} />
      {:else if f.art === 'zuchtbuch'}<ZuchtbuchFenster drachenId={f.drachenId} reiter={f.reiter} {schliessen} />
      {:else if f.art === 'deckkatalog'}<DeckkatalogFenster mutter={f.mutter} {schliessen} />
      {:else if f.art === 'farbschlag'}<FarbschlagFenster artId={f.artId} {schliessen} />
      {:else if f.art === 'verbandshaus'}<VerbandshausFenster {schliessen} />
      {:else if f.art === 'spielstaende'}<SpielstaendeFenster {schliessen} />
      {:else if f.art === 'person'}<PersonFenster personalId={f.personalId} {schliessen} />
      {:else if f.art === 'gesinde'}<GesindeFenster {schliessen} />
      {:else if f.art === 'haendler'}<HaendlerFenster {schliessen} />
      {:else if f.art === 'geraetehaendler'}<GeraetehaendlerFenster {schliessen} />
      {:else if f.art === 'anschlagbrett'}<AnschlagbrettFenster {schliessen} />
      {:else if f.art === 'minispiel'}<MinispielFenster startId={f.startId} {schliessen} />
      {:else if f.art === 'ergebnis'}<ErgebnisFenster festtagId={f.festtagId} korridore={f.korridore} {schliessen} />
      {:else if f.art === 'post'}<PostFenster {schliessen} />
      {:else if f.art === 'brief' && istMoment(f.briefId)}<BindungsmomentFenster briefId={f.briefId} {schliessen} />
      {:else if f.art === 'brief'}<BriefFenster briefId={f.briefId} {schliessen} />
      {:else if f.art === 'kalender'}<KalenderFenster {schliessen} />
      {:else if f.art === 'pokale'}<PokaleFenster {schliessen} />
      {:else if f.art === 'finanzen'}<FinanzenFenster {schliessen} />
      {:else if f.art === 'notizbuch'}<NotizbuchFenster reiter={f.reiter} {schliessen} />
      {:else if f.art === 'sonnenwiese'}<SonnenwieseFenster {schliessen} />
      {:else if f.art === 'menue'}<MenueFenster {schliessen} />
      {:else if f.art === 'einstieg'}<EinstiegFenster {schliessen} />
      {:else if f.art === 'handbuch'}<HandbuchFenster eintrag={f.eintrag} {schliessen} />
      {/if}
    {/key}
  </div>
{/if}
