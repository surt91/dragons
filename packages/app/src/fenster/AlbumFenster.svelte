<!--
  Fotoalbum (ADR 0063): links das aufgeschlagene Foto mit Bildunterschrift, rechts die Abzüge, neueste zuerst, zum
  Blättern. Jedes Foto lässt sich als Bilddatei herunterladen oder mit Rückfrage herausnehmen. Die Bilder malt die App
  aus den Rezepten des Kerns. Haken: `data-album` (Anzahl), `data-album-leer`, `data-album-foto` (Abzug), `data-album-gross`,
  `data-album-herunterladen`, `data-album-entfernen`, `data-album-blaettern`.
-->
<script lang="ts">
  import { type Foto, album, entferneFoto, fotoAnsicht, pruefeFotoDrache } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Buchseite from '../lib/komponenten/Buchseite.svelte';
  import FotoBild from '../lib/komponenten/FotoBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Rueckfrage from '../lib/komponenten/Rueckfrage.svelte';
  import { bieteAn } from '../lib/datei.ts';
  import { FORMATE, fotoAlsDatei, fotoDateiname } from '../lib/foto.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { wocheText } from '../lib/texte.ts';

  let { fotoId, schliessen }: { fotoId?: string; schliessen: () => void } = $props();

  const JE_SEITE = 6;
  const s = $derived(spiel.stand);
  const fotos: readonly Foto[] = $derived([...album(s)].reverse());
  let gewaehlt = $state<string | null>(null);
  /** Aufgeschlagen ist das gewählte, sonst das übergebene, sonst das neueste Foto. */
  const foto = $derived([gewaehlt, fotoId].map((id) => fotos.find((f) => f.id === id)).find((f) => f) ?? fotos[0] ?? null);
  const gross = $derived(foto && fotoAnsicht(s, foto));
  const seiten = $derived(Math.max(1, Math.ceil(fotos.length / JE_SEITE)));
  let geblaettert = $state<number | null>(null);
  const seite = $derived(Math.min(seiten - 1, geblaettert ?? (foto ? Math.floor(fotos.indexOf(foto) / JE_SEITE) : 0)));
  let fragt = $state(false);
  let laedt = $state(false);

  function waehle(f: Foto): void {
    gewaehlt = f.id;
    geblaettert = seite;
    fragt = false;
  }
  function entfernen(): void {
    if (foto && spiel.tue((st) => entferneFoto(st, foto.id), 'Das Foto ist aus dem Album genommen.')) gewaehlt = null;
    fragt = false;
  }
  async function herunterladen(): Promise<void> {
    if (!gross) return;
    laedt = true;
    try {
      bieteAn(fotoDateiname(gross.name, gross.foto.woche), await fotoAlsDatei(gross));
    } catch (e) {
      console.error(e);
      spiel.melde(e instanceof Error ? e.message : String(e), 'fehler');
    } finally {
      laedt = false;
    }
  }
  const zumFokus = (el: HTMLElement): void => el.focus({ preventScroll: true });
</script>

<Fenster art="buch" breite="breit" klasse="seitenweise" titel="Fotoalbum" untertitel={s.gestuet.name} onschliessen={schliessen}>
  {#if !gross}
    <p data-album-leer>Fotos machst du im Steckbrief der Drachen<Info von="foto" />.</p>
  {:else}
    <div class="seiten" data-album={fotos.length}>
      <section class="album-gross" aria-label="Aufgeschlagenes Foto" data-album-gross={gross.foto.id}>
        <div class="album-rahmen" style:--verhaeltnis={FORMATE[gross.foto.einstellung.format].breite / FORMATE[gross.foto.einstellung.format].hoehe}>
          {#key gross.foto.id}<FotoBild ansicht={gross} />{/key}
        </div>
        <p class="album-text"><strong>{gross.name}</strong><br /><span class="klein leise">{gross.ort}, {wocheText(gross.foto.woche)}</span></p>
      </section>
      <Buchseite name="Alle Fotos">
        {#if seiten > 1}
          <div class="album-blaettern">
            <button type="button" class="knopf leise klein" aria-label="Neuere Fotos" data-album-blaettern="zurueck" disabled={seite === 0} onclick={() => (geblaettert = seite - 1)}><span aria-hidden="true">‹</span></button>
            <span class="ziffern">Seite {seite + 1} von {seiten}</span>
            <button type="button" class="knopf leise klein" aria-label="Ältere Fotos" data-album-blaettern="vor" disabled={seite === seiten - 1} onclick={() => (geblaettert = seite + 1)}><span aria-hidden="true">›</span></button>
          </div>
        {/if}
        <ul class="liste-schlicht album-abzuege">
          {#each fotos.slice(seite * JE_SEITE, (seite + 1) * JE_SEITE) as f (f.id)}
            {@const a = fotoAnsicht(s, f)}
            <li>
              <button type="button" class="album-abzug" aria-pressed={f.id === gross.foto.id} aria-label="{a.name}, {a.ort}, {wocheText(f.woche)}" data-album-foto={f.id} onclick={() => waehle(f)}>
                <span class="album-klein"><FotoBild ansicht={a} skala={0.35} /></span>
                <span class="klein">{a.name}</span>
              </button>
            </li>
          {/each}
        </ul>
      </Buchseite>
    </div>
  {/if}
  {#snippet fuss()}
    {#if gross && fragt}
      <Rueckfrage frage="Dieses Foto aus dem Album nehmen?" text="Es ist dann weg. Lade es vorher herunter, wenn du es behalten möchtest.">
        <button class="knopf moos" type="button" onclick={entfernen} data-album-entfernen-ja>Ja, herausnehmen</button>
        <button class="knopf leise" type="button" use:zumFokus onclick={() => (fragt = false)}>Nein</button>
      </Rueckfrage>
    {:else}
      <div class="fussseiten">
        <div>
          {#if gross}
            <button class="knopf" type="button" disabled={laedt} data-album-herunterladen onclick={herunterladen}><Piktogramm name="herunterladen" /> Herunterladen</button>
            <button class="knopf leise" type="button" data-album-entfernen onclick={() => (fragt = true)}><Piktogramm name="papierkorb" /> Herausnehmen</button>
          {/if}
        </div>
        <div>
          {#if gross && pruefeFotoDrache(s, gross.foto.drachenId) === null}
            <button class="knopf leise" type="button" data-album-neu onclick={() => oberflaeche.ersetze({ art: 'foto', drachenId: gross.foto.drachenId })}><Piktogramm name="foto" /> Neues Foto</button>
          {/if}
          <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
        </div>
      </div>
    {/if}
  {/snippet}
</Fenster>

<style>
  .album-gross {
    display: flex;
    flex-direction: column;
    gap: var(--a2);
    min-width: 0;
    /* feste Höhe: Das Buch springt nicht mit der Zahl der Abzüge */
    min-height: min(32rem, 62vh);
    container-type: size;
  }
  .album-rahmen {
    width: min(100cqw, (100cqh - 5rem) * var(--verhaeltnis));
    margin: 0 auto;
    padding: 0.4rem;
    background: var(--papier-hell);
    box-shadow: 0 1px 5px var(--gelaende-linie);
  }
  .album-text {
    text-align: center;
  }
  .album-blaettern {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--a3);
    margin-bottom: var(--a3);
  }
  .album-abzuege {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--a3);
  }
  .album-abzuege li {
    border: 0;
    padding: 0;
  }
  .album-abzug {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.2rem;
    width: 100%;
    padding: 0.35rem;
    border: 2px solid transparent;
    background: var(--papier-hell);
    box-shadow: 0 1px 4px var(--gelaende-linie);
    color: inherit;
    font: inherit;
    cursor: var(--zeiger-benutzen);
  }
  .album-abzug[aria-pressed='true'] {
    border-color: var(--rote-tinte);
  }
  /* alle Abzüge gleich hoch, gleich welches Format */
  .album-klein {
    position: relative;
    width: 100%;
    aspect-ratio: 3 / 2;
  }
  .album-klein :global(.foto-abzug) {
    position: absolute;
    inset: 0;
    height: 100%;
    margin: 0 auto;
  }
</style>
