<!--
  Paarungsbuch (Pult im Bruthaus): Mutter aus den eigenen Weibchen, Vater aus eigenen Männchen, Rückdeckern aus dem
  Zuchtbuch und den Deckrüden des Verbands (Deckkatalog). Vorschau (Kreuzbarkeit, Gelegechance, Eier, Inzucht,
  Gebühr), Prognose des Erbfolge-Abakus und die Nachwuchs-Vorschau als Bilder; Verpaaren mit Hinderungsgrund. Nach
  einem Gelege öffnet sich der Vergleich der neuen Eier.
-->
<script lang="ts">
  import {
    type PartnerArt, type Verpaarungsvorschau, belegteBoxen, istZuchtreif, kapazitaet, lebensphase, pruefeVerpaarung, stallDrachen,
    verpaarungsvorschau,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import PaarVorschau from './PaarVorschau.svelte';
  import PrognoseTeil from './PrognoseTeil.svelte';
  import NachwuchsTeil from './NachwuchsTeil.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { PARTNER_GRUPPE, partnerListe } from '../lib/zucht.ts';
  import { datumText, phaseName } from '../lib/texte.ts';

  interface Props {
    mutter?: string;
    vater?: string;
    schliessen: () => void;
  }

  let { mutter: mutterStart, vater: vaterStart, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const weibchen = $derived(stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && lebensphase(d, s.woche) !== 'schluepfling' && !d.kinderstube));
  const partner = $derived(partnerListe(s));
  const gruppen = $derived((['eigen', 'rueckdeckung', 'deckrued'] as PartnerArt[]).map((a) => [a, partner.filter((p) => p.art === a)] as const).filter(([, l]) => l.length > 0));
  let mutterWahl = $state<string | undefined>(undefined);
  let vaterWahl = $state<string | undefined>(undefined);
  /** Voreinstellung der Mutter: übergeben, sonst das erste Weibchen, das jetzt mit einem Partner könnte. */
  const mutterId = $derived(
    [mutterWahl, mutterStart].find((x) => x && weibchen.some((d) => d.id === x))
      ?? weibchen.find((d) => partner.some((p) => pruefeVerpaarung(s, d.id, p.id) === null))?.id
      ?? weibchen.find((d) => istZuchtreif(d, s.woche))?.id ?? weibchen[0]?.id,
  );
  /** Voreinstellung des Vaters: übergeben, sonst der erste Partner, mit dem es jetzt ginge, sonst der erste. */
  const vaterId = $derived(
    [vaterWahl, vaterStart].find((x) => x && partner.some((p) => p.id === x))
      ?? (mutterId ? partner.find((p) => pruefeVerpaarung(s, mutterId, p.id) === null)?.id : undefined)
      ?? partner[0]?.id,
  );
  const vater = $derived(partner.find((p) => p.id === vaterId));
  const vorschau = $derived.by((): Verpaarungsvorschau | null => {
    if (!mutterId || !vaterId) return null;
    try {
      return verpaarungsvorschau(s, mutterId, vaterId);
    } catch {
      return null;
    }
  });
  const boxenFrei = $derived(kapazitaet(s, 'stall') - belegteBoxen(s));
  const legepause = (id: string): string => {
    const d = s.drachen[id];
    if (!d || d.letztesGelege === null) return '';
    return ` (letztes Gelege ${datumText(d.letztesGelege).split(' · ')[0]})`;
  };

  function verpaaren(): void {
    if (mutterId && vaterId) oberflaeche.verpaare(mutterId, vaterId);
  }
</script>

<Fenster art="buch" breite="breit" titel="Paarungsbuch" onschliessen={schliessen}>
  {#if weibchen.length === 0 || partner.length === 0}
    <p>Für eine Verpaarung brauchst du ein Weibchen im Stall und einen Partner: ein eigenes Männchen, einen Rückdecker aus dem Zuchtbuch oder einen Deckrüden aus dem Deckkatalog des Verbands.</p>
  {:else}
    <div class="paar">
      <div class="elter">
        <label class="feld"><span>Mutter</span>
          <select value={mutterId} onchange={(e) => (mutterWahl = e.currentTarget.value)}>
            {#each weibchen as d (d.id)}<option value={d.id}>{kurzname(d)} – {phaseName(lebensphase(d, s.woche))}{istZuchtreif(d, s.woche) ? '' : ' (nicht zuchtreif)'}</option>{/each}
          </select>
        </label>
        {#if mutterId}<DrachenBild aussehen={drachenAussehen(s, mutterId)} alt="Mutter" breite={300} hoehe={170} grund="keiner" />{/if}
      </div>
      <div class="mal" aria-hidden="true">×</div>
      <div class="elter">
        <label class="feld"><span>Vater</span>
          <select value={vaterId} onchange={(e) => (vaterWahl = e.currentTarget.value)}>
            {#each gruppen as [art, liste] (art)}
              <optgroup label={PARTNER_GRUPPE[art]}>
                {#each liste as p (p.id)}<option value={p.id}>{p.name} – {p.zusatz}</option>{/each}
              </optgroup>
            {/each}
          </select>
        </label>
        {#if vater}<DrachenBild aussehen={vater.aussehen} alt="Vater: {vater.name}" breite={300} hoehe={170} grund="keiner" />{/if}
        {#if vater}<span class="klein leise">{PARTNER_GRUPPE[vater.art]}</span>{/if}
      </div>
    </div>
    {#if vorschau}
      <PaarVorschau {vorschau} />
      <p class="hinweis klein">
        <Piktogramm name="ei" />
        <span>Die Eier kommen ungebrütet in die Eierkiste; im Ei-Fenster vergleichst du sie und wählst, welches du selbst ausbrütest – die übrigen schlüpfen bei Haltern. {vorschau.freieNester} Nester und {boxenFrei} Boxen sind frei. Nach einem Gelege legt ein Weibchen zwölf Wochen nicht{mutterId ? legepause(mutterId) : ''}.</span>
      </p>
    {/if}
    <h3><Piktogramm name="drache" /> Mögliche Kinder</h3>
    <NachwuchsTeil {mutterId} {vaterId} />
    <h3><Piktogramm name="kolben" /> Prognose</h3>
    <PrognoseTeil {mutterId} {vaterId} />
  {/if}
  {#snippet fuss()}
    <Aktionsknopf art="gross" grund={!vorschau ? 'Bitte ein Paar wählen.' : vorschau.grund} onclick={verpaaren}><Piktogramm name="herz" /> Verpaaren</Aktionsknopf>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'deckkatalog', ...(mutterId ? { mutter: mutterId } : {}) })}><Piktogramm name="buch" /> Deckkatalog</button>
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .paar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    gap: 1rem;
    align-items: center;
  }
  .elter {
    display: grid;
    gap: 0.5rem;
    justify-items: center;
  }
  .elter .feld {
    justify-self: stretch;
  }
  .elter select {
    width: 100%;
  }
  .mal {
    font-family: var(--schrift-titel);
    font-size: 3rem;
    color: var(--glut);
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
</style>
