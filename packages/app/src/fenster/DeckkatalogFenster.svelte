<!--
  Deckkatalog des Verbands (Verbandshaus in der Stadt, Paarungsbuch): die fremden Deckrüden der Jahreszeit mit Bild,
  Zertifikaten, Standardtreue nach dem Standard der Stute und Deckgebühr (`deckkatalog` – kein Genom), dazu die
  eigenen Rückdecker aus dem Zuchtbuch mit dem verbleibenden Kontingent. Wahl eines eigenen Weibchens,
  Verpaarungsvorschau und Verpaaren; die Nachwuchs-Vorschau zeigt das Paarungsbuch.
-->
<script lang="ts">
  import {
    ARTEN, type ArtId, JAHRESZEIT_NAMEN, RUECKDECKUNG, type SpielArt, type Verpaarungsvorschau, deckkatalog, deckrechteVon, istSpielArt, istZuchtreif, kalender,
    lebensphase, pruefeVerpaarung, sichtbareInfo, stallDrachen, standardArtVon, vergleicheAussehen, verpaarungsvorschau, zuchtbuch,
    wunschzielStand,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import PaarVorschau from './PaarVorschau.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Wunschzielmarke from '../lib/komponenten/Wunschzielmarke.svelte';
  import ArtAngabe from '../lib/komponenten/ArtAngabe.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { nachwuchsAnteile, rueckdeckungenUebrig, seltenZuerst } from '../lib/zucht.ts';
  import { alterText, datumText, formatAnteil, formatGold, zertifikatText } from '../lib/texte.ts';

  interface Props {
    mutter?: string;
    schliessen: () => void;
  }

  let { mutter: mutterStart, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const weibchen = $derived(stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && lebensphase(d, s.woche) !== 'schluepfling' && !d.kinderstube));
  const katalog = $derived(seltenZuerst(deckkatalog(s), (d) => d.artanteile));
  const freieDeckrechte = $derived(deckrechteVon(s));
  const rueck = $derived(zuchtbuch(s).filter((e) => e.rueckdecker));
  let mutterWahl = $state<string | undefined>(undefined);
  let ruede = $state<string | undefined>(undefined);
  /** Voreinstellung: das übergebene Weibchen, sonst das erste, das jetzt mit einem Rüden des Katalogs könnte. */
  const mutterId = $derived(
    [mutterWahl, mutterStart].find((x) => x && weibchen.some((d) => d.id === x))
      ?? weibchen.find((d) => katalog.some((k) => pruefeVerpaarung(s, d.id, k.id) === null))?.id
      ?? weibchen.find((d) => istZuchtreif(d, s.woche))?.id ?? weibchen[0]?.id,
  );
  const mutterInfo = $derived(mutterId ? sichtbareInfo(s, mutterId) : undefined);
  const standardArt = $derived.by(() => {
    const d = mutterId ? s.drachen[mutterId] : undefined;
    return d ? standardArtVon(d.artanteile) : null;
  });
  const vorschau = $derived.by((): Verpaarungsvorschau | null => {
    if (!mutterId || !ruede) return null;
    try {
      return verpaarungsvorschau(s, mutterId, ruede);
    } catch {
      return null;
    }
  });
  const k = $derived(kalender(s.woche));
  const bis = $derived(katalog[0] ? kalender(katalog[0].bisWoche - 1) : null);
  const gewaehltName = $derived(katalog.find((x) => x.id === ruede)?.rufname ?? rueck.find((x) => x.id === ruede)?.rufname ?? '');

  /** Art eines Rückdeckers aus der eigenen Linie (Hauptart); Mischlinge haben keinen eigenen Standard. */
  const artVon = (id: string): SpielArt | null => standardArtVon(s.drachen[id]?.artanteile ?? {});
  /**
   * Standardtreue eines Rüden nach dem Standard seiner eigenen Art (`DeckruedInfo.artId`; nur das Aussehen zählt);
   * gehört er nicht zur Art der Stute, sagt der Text es dazu.
   */
  function standard(aussehen: Parameters<typeof vergleicheAussehen>[0], artId: ArtId | null): string | null {
    const art = (istSpielArt(artId) ? artId : null) ?? standardArt;
    if (!art) return null;
    const v = vergleicheAussehen(aussehen, art);
    const fremd = standardArt && art !== standardArt ? ` · andere Art als ${mutterInfo?.rufname ?? 'das Weibchen'}` : '';
    return `${formatAnteil(v.standardtreue / 100)} Standardtreue · ${v.erfuellt} von ${v.zuchtziele} Zuchtzielen · ${ARTEN[art].name}${fremd}`;
  }
  function verpaaren(): void {
    if (!mutterId || !ruede) return;
    if (oberflaeche.verpaare(mutterId, ruede)) ruede = undefined;
  }
  const grund = $derived(!mutterId ? 'Kein eigenes Weibchen im Stall.' : !ruede ? 'Kein Rüde gewählt.' : (vorschau?.grund ?? pruefeVerpaarung(s, mutterId, ruede)));
</script>

<Fenster art="buch" breite="voll" titel="Deckkatalog des Verbands" untertitel="{JAHRESZEIT_NAMEN[k.jahreszeit]}, Jahr {k.jahr}{bis ? ` · bis Woche ${bis.wocheImJahr}` : ''}" onschliessen={schliessen}>
  <div class="seiten">
    <section class="seite">
      <h3><Piktogramm name="herz" /> Dein Weibchen</h3>
      {#if weibchen.length === 0}
        <p>Kein Weibchen im Stall.</p>
      {:else}
        <label class="feld"><span>Weibchen</span>
          <select value={mutterId} onchange={(e) => (mutterWahl = e.currentTarget.value)}>
            {#each weibchen as d (d.id)}<option value={d.id}>{kurzname(d)}{istZuchtreif(d, s.woche) ? '' : ', nicht zuchtreif'}</option>{/each}
          </select>
        </label>
        {#if mutterId && mutterInfo}
          <div class="stute">
            <DrachenKopf aussehen={drachenAussehen(s, mutterId)} groesse={64} />
            <p class="klein"><ArtAngabe artanteile={mutterInfo.artanteile} /> · {alterText(mutterInfo.alterWochen)}{mutterInfo.zuchtreif ? '' : ', noch nicht zuchtreif'}{#if mutterInfo.legepauseBis !== null && mutterInfo.legepauseBis > s.woche} · Legepause<Info von="legepause" /> bis {datumText(mutterInfo.legepauseBis).split(' · ')[0]}{/if}</p>
          </div>
        {/if}
      {/if}

      <div class="paar" data-paarwahl>
        <h3><Piktogramm name="stern" /> Gewählt: {gewaehltName || '–'}</h3>
        {#if vorschau}
          <PaarVorschau {vorschau} nachwuchs={mutterId && ruede ? nachwuchsAnteile(s, mutterId, ruede) : null} mutter={mutterId ? (s.drachen[mutterId]?.artanteile ?? null) : null} />
        {:else}
          <p class="klein leise">Wähle rechts einen Rüden.</p>
        {/if}
        <div class="reihe">
          <Aktionsknopf art="leise gross" {grund} onclick={verpaaren}><Piktogramm name="herz" /> Verpaaren</Aktionsknopf>
          {#if mutterId && ruede}<button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'paarung', mutter: mutterId, vater: ruede })}><Piktogramm name="kolben" /> Nachwuchs ansehen</button>{/if}
        </div>
      </div>

      <h3><Piktogramm name="buch" /> Eigene Rückdecker<Info von="rueckdeckung" /> <span class="leise klein">noch {rueckdeckungenUebrig(s)} von {RUECKDECKUNG.jeJahr} · je {formatGold(RUECKDECKUNG.gebuehr)}</span></h3>
      {#if rueck.length === 0}
        <p class="klein leise">Keiner; trage dafür Männchen bei Haltern im Zuchtbuch ein.</p>
      {:else}
        <div class="rueden">
          {#each rueck as r (r.id)}
            <button type="button" class="ruede klein-karte" class:gewaehlt={ruede === r.id} aria-pressed={ruede === r.id} onclick={() => (ruede = ruede === r.id ? undefined : r.id)}>
              <DrachenKopf aussehen={r.aussehen} groesse={56} />
              <span><strong>{r.rufname}</strong><br /><span class="klein">bei {r.halter?.name ?? 'einem Halter'}, {alterText(r.alterWochen)}</span>
                {#if standard(r.aussehen, artVon(r.id))}<br /><span class="klein leise">{standard(r.aussehen, artVon(r.id))}</span>{/if}
                <br /><Wunschzielmarke stand={wunschzielStand(s, r.aussehen)} kurz /></span>
            </button>
          {/each}
        </div>
      {/if}
    </section>

    <section class="seite">
      <h3><Piktogramm name="stall" /> Deckrüden der Jahreszeit<Info von="deckruede" />{#if freieDeckrechte > 0} <span class="abzeichen moos" data-deckrechte>{freieDeckrechte === 1 ? '1 freies Deckrecht' : `${freieDeckrechte} freie Deckrechte`}</span>{/if}</h3>
      {#if katalog.length === 0}
        <p class="leise">Diese Jahreszeit bietet der Verband keine Rüden an.</p>
      {/if}
      <div class="rueden">
        {#each katalog as d, i (d.id)}
          <article class="ruede" data-deckruede class:gewaehlt={ruede === d.id} class:genutzt={d.genutzt}>
            <DrachenBild aussehen={d.aussehen} alt="{d.rufname}, {d.art}" breite={230} hoehe={148} grund="keiner" />
            <div class="text">
              <strong>{d.name}</strong>
              <span class="klein"><ArtAngabe artanteile={d.artanteile} /> · {alterText(d.alterWochen)}</span>
              {#if standard(d.aussehen, d.artId)}<span class="klein leise">{standard(d.aussehen, d.artId)}{#if i === 0}<Info von="standardtreue" />{/if}</span>{/if}
              <Wunschzielmarke stand={wunschzielStand(s, d.aussehen)} />
              <ul class="liste-schlicht klein zert">
                {#each d.zertifikate as z, j (j)}<li><Piktogramm name="haken" /> {zertifikatText(z)}{#if i === 0 && j === 0}<Info von="zertifikat" />{/if}</li>{/each}
                {#if d.zertifikate.length === 0}<li class="leise">ohne Zertifikat</li>{/if}
              </ul>
              <span class="gebuehr"><Piktogramm name="muenze" /> Deckgebühr{#if i === 0}<Info von="deckgebuehr" />{/if} <strong>{freieDeckrechte > 0 ? '0 Gold (Deckrecht)' : formatGold(d.gebuehr)}</strong></span>
              {#if d.genutzt}<span class="abzeichen">hat schon gedeckt</span>{/if}
              <button type="button" class="knopf umschalter klein" aria-pressed={ruede === d.id} disabled={d.genutzt} onclick={() => (ruede = ruede === d.id ? undefined : d.id)}>
                {ruede === d.id ? '✓ gewählt' : 'Wählen'}
              </button>
            </div>
          </article>
        {/each}
      </div>
    </section>
  </div>
  {#snippet fuss()}
    <Aktionsknopf {grund} onclick={verpaaren}><Piktogramm name="herz" /> Verpaaren</Aktionsknopf>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'paarung', ...(mutterId ? { mutter: mutterId } : {}), ...(ruede ? { vater: ruede } : {}) })}>Paarungsbuch</button>
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .seiten {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    column-gap: 3rem;
    align-items: start;
  }
  .seite {
    min-width: 0;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    flex-wrap: wrap;
  }
  h3:first-child {
    margin-top: 0;
  }
  .feld {
    display: flex;
    gap: 0.6rem;
    align-items: center;
  }
  .stute {
    display: flex;
    gap: 0.7rem;
    align-items: center;
    margin-top: 0.5rem;
  }
  .stute p {
    margin: 0;
  }
  .paar {
    margin: 0.8rem 0;
    padding: 0.4rem 0.8rem 0.8rem;
    border-radius: 2px;
    background: rgb(255 246 220 / 0.7);
    box-shadow: inset 0 0 0 1px rgb(110 80 40 / 0.3);
  }
  .rueden {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
    gap: 0.6rem;
  }
  .ruede {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.6rem;
    align-items: center;
    padding: 0.5rem;
    border: 1px solid rgb(110 80 40 / 0.3);
    border-radius: 2px;
    background: rgb(255 250 238 / 0.65);
    text-align: left;
    font: inherit;
    color: var(--tinte);
  }
  article.ruede {
    grid-template-columns: 1fr;
    justify-items: center;
  }
  button.ruede {
    cursor: var(--zeiger-benutzen);
  }
  .ruede.gewaehlt {
    border-color: var(--glut);
    box-shadow: inset 0 0 0 2px var(--glut);
    background: #fff6e0;
  }
  /* schon genutzt: Karte und Bild blasser, die Schrift bleibt lesbar (≥ 4,5 : 1) */
  .ruede.genutzt {
    background: rgb(235 225 205 / 0.6);
  }
  .ruede.genutzt :global(.drachenbild) {
    opacity: 0.65;
    filter: grayscale(0.4);
  }
  .text {
    display: grid;
    gap: 0.15rem;
    justify-items: start;
    width: 100%;
  }
  .zert {
    gap: 0.1rem;
  }
  .gebuehr :global(svg) {
    vertical-align: -0.2em;
  }
</style>
