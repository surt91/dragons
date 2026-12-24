<!--
  Paarungsbuch (Pult im Bruthaus): Mutter aus den eigenen Weibchen, Vater aus eigenen Männchen, Rückdeckern aus dem
  Zuchtbuch und den Deckrüden des Verbands (Deckkatalog). Vorschau (Kreuzbarkeit, Gelegechance, Eier, Inzucht,
  Gebühr), Prognose des Erbfolge-Abakus und die Nachwuchs-Vorschau als Bilder; Verpaaren mit Hinderungsgrund. Nach
  einem Gelege öffnet sich der Vergleich der neuen Eier.
-->
<script lang="ts">
  import {
    type PartnerArt, type Verpaarungsvorschau, belegteBoxen, istZuchtreif, kapazitaet, lebensphase, istUnterwegs, pruefeVerpaarung, stallDrachen,
    verpaarungsvorschau,
    wunschzielStand,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import PaarVorschau from './PaarVorschau.svelte';
  import PrognoseTeil from './PrognoseTeil.svelte';
  import Buchseite from '../lib/komponenten/Buchseite.svelte';
  import NachwuchsTeil from './NachwuchsTeil.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import Wunschzielmarke from '../lib/komponenten/Wunschzielmarke.svelte';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { PARTNER_GRUPPE, nachwuchsAnteile, partnerListe } from '../lib/zucht.ts';
  import { anzahl, phaseName } from '../lib/texte.ts';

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
  const PARTNER_INFO: Readonly<Record<PartnerArt, InfoSchluessel | null>> = { eigen: null, rueckdeckung: 'rueckdeckung', deckrued: 'deckruede' };

  function verpaaren(): void {
    if (mutterId && vaterId) oberflaeche.verpaare(mutterId, vaterId);
  }
</script>

<Fenster art="buch" breite="breit" klasse="seitenweise" titel="Paarungsbuch" onschliessen={schliessen}>
  {#if weibchen.length === 0 || partner.length === 0}
    <p>{weibchen.length === 0 ? 'Kein Weibchen im Stall.' : 'Kein Partner für eine Verpaarung.'}<Info von="verpaarung" /></p>
  {:else}
    <!-- linke Seite: Mutter und mögliche Kinder (ohne Scrollen zu sehen); rechte Seite: Vater, Aussichten und die
         lange Prognose, die als einzige weiterläuft. Zwei feste Seiten statt
         Spaltenfluss, damit nichts mitten in einem Bild oder einer Zeile umbricht -->
    <div class="seiten">
      <Buchseite name="Mutter und mögliche Kinder">
        <div class="elter">
          <label class="feld"><span>Mutter</span>
            <select value={mutterId} onchange={(e) => (mutterWahl = e.currentTarget.value)}>
              {#each weibchen as d (d.id)}<option value={d.id}>{kurzname(d)} – {phaseName(lebensphase(d, s.woche))}{istZuchtreif(d, s.woche) ? '' : ', nicht zuchtreif'}{istUnterwegs(s, d.id) ? ', unterwegs' : ''}</option>{/each}
            </select>
          </label>
          <div class="bildplatz">{#if mutterId}<DrachenBild aussehen={drachenAussehen(s, mutterId)} alt="Mutter" breite={240} hoehe={90} grund="keiner" />{/if}</div>
          {#if mutterId}<Wunschzielmarke stand={wunschzielStand(s, drachenAussehen(s, mutterId))} info />{/if}
        </div>
        {#if vorschau}
          <p class="klein"><Piktogramm name="ei" /> Frei: {anzahl(vorschau.freieNester, 'Nest', 'Nester')}, {anzahl(boxenFrei, 'Box', 'Boxen')} · danach Legepause<Info von="legepause" /></p>
        {/if}
        <h3><Piktogramm name="drache" /> Mögliche Kinder<Info von="erbfolgeAbakus" /></h3>
        <NachwuchsTeil {mutterId} {vaterId} breite={170} hoehe={96} />
      </Buchseite>
      <Buchseite name="Vater, Aussichten und Prognose">
        <div class="elter">
          <label class="feld"><span>Vater{#if vater}<span class="gruppe klein leise">{PARTNER_GRUPPE[vater.art]}{#if PARTNER_INFO[vater.art]}<Info von={PARTNER_INFO[vater.art]!} />{/if}</span>{/if}</span>
            <select value={vaterId} onchange={(e) => (vaterWahl = e.currentTarget.value)}>
              {#each gruppen as [art, liste] (art)}
                <optgroup label={PARTNER_GRUPPE[art]}>
                  {#each liste as p (p.id)}<option value={p.id}>{p.name} – {p.zusatz}</option>{/each}
                </optgroup>
              {/each}
            </select>
          </label>
          <div class="bildplatz">{#if vater}<DrachenBild aussehen={vater.aussehen} alt="Vater: {vater.name}" breite={240} hoehe={90} grund="keiner" />{/if}</div>
          {#if vater}<Wunschzielmarke stand={wunschzielStand(s, vater.aussehen)} />{/if}
        </div>
        {#if vorschau && mutterId && vaterId}<PaarVorschau {vorschau} nachwuchs={nachwuchsAnteile(s, mutterId, vaterId)} mutter={s.drachen[mutterId]?.artanteile ?? null} />{/if}
        <h3><Piktogramm name="kolben" /> Prognose</h3>
        <PrognoseTeil {mutterId} {vaterId} />
      </Buchseite>
    </div>
  {/if}
  {#snippet fuss()}
    <Aktionsknopf art="gross" grund={!vorschau ? 'Kein Paar gewählt.' : vorschau.grund} onclick={verpaaren}><Piktogramm name="herz" /> Verpaaren</Aktionsknopf>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'deckkatalog', ...(mutterId ? { mutter: mutterId } : {}) })}><Piktogramm name="buch" /> Deckkatalog</button>
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  /* Mutter auf der linken, Vater auf der rechten Seite des Buchs; der Falz trennt sie */
  .elter {
    display: grid;
    gap: 0.35rem;
    justify-items: center;
  }
  .elter .feld {
    justify-self: stretch;
  }
  .elter select {
    width: 100%;
  }
  /* beide Bilder gleich hoch, damit die Seiten auf einer Linie weiterlaufen */
  .bildplatz {
    height: 90px;
  }
  .gruppe {
    margin-left: 0.6em;
    font-style: normal;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .seiten h3:first-of-type {
    margin-top: 0.6rem;
  }
  /* Aussichten als knappe Zeilen (Bezeichnung links, Wert rechts) */
  .seiten :global(dl.vorschau) {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.15rem;
    margin: 0.4rem 0;
  }
  .seiten :global(dl.vorschau > div) {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    column-gap: 0.8rem;
    padding: 0.06rem 0.55rem;
  }
  .seiten :global(.kinder ~ p) {
    margin: 0.15rem 0 0;
  }
  /* Prognose in kleiner Schrift, hängend eingezogen hinter dem Punkt */
  .seiten :global(.loci) {
    font-size: var(--groesse-klein);
  }
</style>
