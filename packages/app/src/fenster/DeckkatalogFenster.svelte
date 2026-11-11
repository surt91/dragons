<!--
  Deckkatalog des Verbands (Verbandshaus in der Stadt, Paarungsbuch): die fremden Deckrüden der Jahreszeit mit Bild,
  Zertifikaten, Standardtreue nach dem Standard der Stute und Deckgebühr (`deckkatalog` – kein Genom), dazu die
  eigenen Rückdecker aus dem Zuchtbuch mit dem verbleibenden Kontingent. Wahl eines eigenen Weibchens,
  Verpaarungsvorschau und Verpaaren; die Nachwuchs-Vorschau zeigt das Paarungsbuch.
-->
<script lang="ts">
  import {
    ARTEN, type ArtId, JAHRESZEIT_NAMEN, RUECKDECKUNG, SLICE_ARTEN, type Verpaarungsvorschau, deckkatalog, hauptart, istZuchtreif, kalender,
    lebensphase, pruefeVerpaarung, sichtbareInfo, stallDrachen, vergleicheAussehen, verpaarungsvorschau, zuchtbuch,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import PaarVorschau from './PaarVorschau.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { rueckdeckungenUebrig } from '../lib/zucht.ts';
  import { alterText, datumText, formatAnteil, formatGold, zertifikatText } from '../lib/texte.ts';

  interface Props {
    mutter?: string;
    schliessen: () => void;
  }

  let { mutter: mutterStart, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const weibchen = $derived(stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && lebensphase(d, s.woche) !== 'schluepfling' && !d.kinderstube));
  const katalog = $derived(deckkatalog(s));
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
    const h = d ? hauptart(d.artanteile) : null;
    return h && SLICE_ARTEN.includes(h) ? h : null;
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
  const artVon = (id: string): ArtId | null => {
    const h = hauptart(s.drachen[id]?.artanteile ?? {});
    return h && SLICE_ARTEN.includes(h) ? h : null;
  };
  /**
   * Standardtreue eines Rüden nach dem Standard seiner eigenen Art (`DeckruedInfo.artId`; nur das Aussehen zählt);
   * gehört er nicht zur Art der Stute, sagt der Text es dazu.
   */
  function standard(aussehen: Parameters<typeof vergleicheAussehen>[0], artId: ArtId | null): string | null {
    const art = (artId && SLICE_ARTEN.includes(artId) ? artId : null) ?? standardArt;
    if (!art) return null;
    const v = vergleicheAussehen(aussehen, art);
    const fremd = standardArt && art !== standardArt ? ` – andere Art als ${mutterInfo?.rufname ?? 'die Stute'}` : '';
    return `${formatAnteil(v.standardtreue / 100)} Standardtreue, ${v.erfuellt} von ${v.zuchtziele} Zuchtzielen (${ARTEN[art].name})${fremd}`;
  }
  function verpaaren(): void {
    if (!mutterId || !ruede) return;
    if (oberflaeche.verpaare(mutterId, ruede)) ruede = undefined;
  }
  const grund = $derived(!mutterId ? 'Kein eigenes Weibchen im Stall.' : !ruede ? 'Bitte einen Rüden wählen.' : (vorschau?.grund ?? pruefeVerpaarung(s, mutterId, ruede)));
</script>

<Fenster art="buch" breite="voll" titel="Deckkatalog des Verbands" untertitel="{JAHRESZEIT_NAMEN[k.jahreszeit]}, Jahr {k.jahr}{bis ? ` · gilt bis Woche ${bis.wocheImJahr}` : ''}" onschliessen={schliessen}>
  <div class="seiten">
    <section class="seite">
      <h3><Piktogramm name="herz" /> Deine Stute</h3>
      {#if weibchen.length === 0}
        <p>Du hast kein Weibchen im Stall. Beim Drachenhändler in der Stadt gibt es Nachschub.</p>
      {:else}
        <label class="feld"><span>Weibchen</span>
          <select value={mutterId} onchange={(e) => (mutterWahl = e.currentTarget.value)}>
            {#each weibchen as d (d.id)}<option value={d.id}>{kurzname(d)}{istZuchtreif(d, s.woche) ? '' : ' (nicht zuchtreif)'}</option>{/each}
          </select>
        </label>
        {#if mutterId && mutterInfo}
          <div class="stute">
            <DrachenKopf aussehen={drachenAussehen(s, mutterId)} groesse={64} />
            <p class="klein">{mutterInfo.art} · {alterText(mutterInfo.alterWochen)}{mutterInfo.zuchtreif ? '' : ', noch nicht zuchtreif'}{mutterInfo.legepauseBis !== null && mutterInfo.legepauseBis > s.woche ? ` · Legepause bis ${datumText(mutterInfo.legepauseBis).split(' · ')[0]}` : ''}</p>
          </div>
        {/if}
      {/if}

      <div class="paar">
        <h3><Piktogramm name="stern" /> Gewählt: {gewaehltName || '–'}</h3>
        {#if vorschau}
          <PaarVorschau {vorschau} />
        {:else}
          <p class="klein leise">Wähle rechts einen Rüden – hier erscheinen Kreuzbarkeit, Inzucht und die Chance auf ein Gelege.</p>
        {/if}
        <div class="reihe">
          <Aktionsknopf art="gross" {grund} onclick={verpaaren}><Piktogramm name="herz" /> Verpaaren</Aktionsknopf>
          {#if mutterId && ruede}<button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'paarung', mutter: mutterId, vater: ruede })}><Piktogramm name="kolben" /> Nachwuchs im Paarungsbuch ansehen</button>{/if}
        </div>
      </div>
      <p class="klein leise">Sichtbar sind nur Aussehen und Zertifikate. Die Gebühr ist nur bei einem Gelege fällig; das Gelege liegt immer zu Hause. Jeder Rüde deckt einmal je Jahreszeit; nach dem ersten Gelege steht er im Stammbaum deiner Linie.</p>

      <h3><Piktogramm name="buch" /> Eigene Rückdecker <span class="leise klein">(noch {rueckdeckungenUebrig(s)} von {RUECKDECKUNG.jeJahr} in diesem Jahr, je {formatGold(RUECKDECKUNG.gebuehr)})</span></h3>
      {#if rueck.length === 0}
        <p class="klein leise">Keiner. Eingetragene, zuchtreife Männchen bei Haltern können ein Weibchen in deinem Stall decken – trage sie im Zuchtbuch ein.</p>
      {:else}
        <div class="rueden">
          {#each rueck as r (r.id)}
            <button type="button" class="ruede klein-karte" class:gewaehlt={ruede === r.id} aria-pressed={ruede === r.id} onclick={() => (ruede = ruede === r.id ? undefined : r.id)}>
              <DrachenKopf aussehen={r.aussehen} groesse={56} />
              <span><strong>{r.rufname}</strong><br /><span class="klein">bei {r.halter?.name ?? 'einem Halter'}, {alterText(r.alterWochen)}</span>
                {#if standard(r.aussehen, artVon(r.id))}<br /><span class="klein leise">{standard(r.aussehen, artVon(r.id))}</span>{/if}</span>
            </button>
          {/each}
        </div>
      {/if}
    </section>

    <section class="seite">
      <h3><Piktogramm name="stall" /> Deckrüden der Jahreszeit</h3>
      {#if katalog.length === 0}
        <p class="leise">Diese Jahreszeit bietet der Verband keine Rüden an.</p>
      {/if}
      <div class="rueden">
        {#each katalog as d (d.id)}
          <article class="ruede" class:gewaehlt={ruede === d.id} class:genutzt={d.genutzt}>
            <DrachenBild aussehen={d.aussehen} alt="{d.rufname}, {d.art}" breite={230} hoehe={148} grund="keiner" />
            <div class="text">
              <strong>{d.name}</strong>
              <span class="klein">{d.art} · {alterText(d.alterWochen)}</span>
              {#if standard(d.aussehen, d.artId)}<span class="klein leise">{standard(d.aussehen, d.artId)}</span>{/if}
              <ul class="liste-schlicht klein zert">
                {#each d.zertifikate as z, i (i)}<li><Piktogramm name="haken" /> {zertifikatText(z)}</li>{/each}
                {#if d.zertifikate.length === 0}<li class="leise">ohne Zertifikat</li>{/if}
              </ul>
              <span class="gebuehr"><Piktogramm name="muenze" /> Deckgebühr <strong>{formatGold(d.gebuehr)}</strong></span>
              {#if d.genutzt}<span class="abzeichen">hat diese Jahreszeit schon gedeckt</span>{/if}
              <button type="button" class="knopf klein" class:leise={ruede !== d.id} aria-pressed={ruede === d.id} disabled={d.genutzt} onclick={() => (ruede = ruede === d.id ? undefined : d.id)}>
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
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'paarung', ...(mutterId ? { mutter: mutterId } : {}) })}>Paarungsbuch</button>
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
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
    border-radius: 8px;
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
    border-radius: 8px;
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
  .ruede.genutzt {
    opacity: 0.7;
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
