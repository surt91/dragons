<!--
  Eine Erinnerung an der Wand groß (Trophäenzimmer, ADR 0023): Bild im Rahmen, Art, Titel, Datum und ihr Text aus dem
  Kern (`ErinnerungInfo.text`: Szene des Bindungsmoments, Lebensbuch-Eintrag des Ausflugs, Brief …). Geht es um einen
  Drachen, stehen seine Siege darunter und ein Verweis ins Zuchtbuch. Abnehmen legt sie in den Schubladenschrank,
  Umhängen in einen anderen freien Rahmen.
  Haken: `data-erinnerung-gross` (Schlüssel), `data-erinnerung-text`, `data-umhaengen` (Platz).
-->
<script lang="ts">
  import { erinnerungen, groessteErfolge, haengeAuf, nimmAb, pruefeAbnehmen, pruefeAufhaengen, trophaeenzimmer } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import ErinnerungBild from '../lib/komponenten/ErinnerungBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText } from '../lib/texte.ts';

  interface Props {
    platz: number;
    schliessen: () => void;
  }

  let { platz, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const e = $derived(trophaeenzimmer(s).rahmen[platz] ?? null);
  /** Rahmen, in die sie umgehängt werden kann (der Kern prüft jeden). */
  const frei = $derived(e ? trophaeenzimmer(s).rahmen.map((_, i) => i).filter((i) => i !== platz && pruefeAufhaengen(s, e.erinnerung, i) === null) : []);
  /** Die größten Erfolge des Drachen, um den es geht (bis zu drei Siege, aus dem Kern). */
  const siege = $derived(e?.drachenId ? groessteErfolge(s, e.drachenId) : []);
  const absaetze = $derived((e?.text ?? '').split(/\n+/).filter((t) => t.trim() !== ''));

  function abnehmen(): void {
    if (spiel.tue((st) => nimmAb(st, platz))) schliessen();
  }

  function umhaengen(ziel: number): void {
    if (!e) return;
    const k = e.schluessel;
    if (spiel.tue((st) => haengeAuf(st, e.erinnerung, ziel))) {
      const neu = erinnerungen(spiel.stand).find((x) => x.schluessel === k)?.platz;
      if (neu !== null && neu !== undefined) oberflaeche.ersetze({ art: 'erinnerung', platz: neu });
    }
  }
</script>

{#if e}
  <Fenster titel={e.titel} untertitel={e.woche !== null ? `${e.artName} · ${datumText(e.woche)}` : e.artName} breite="mittel" onschliessen={schliessen}>
    <div class="erinnerung-gross" data-erinnerung-gross={e.schluessel}>
      <ErinnerungBild erinnerung={e} breite={200} />
      <div class="erinnerung-text">
        {#if e.gedenktafel}<p class="klein leise">Gedenktafel<Info von="gedenktafel" /></p>{/if}
        {#each absaetze as t, i (i)}<p data-erinnerung-text>{t}</p>{/each}
        {#if siege.length > 0}
          <h3>Siege</h3>
          <ul class="liste-schlicht">
            {#each siege as p (p.veranstaltungId)}<li>{p.veranstaltung} <span class="klein leise">· {datumText(p.woche)}</span></li>{/each}
          </ul>
        {/if}
        {#if e.drachenId}
          <div class="reihe">
            <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuchtbuch', drachenId: e.drachenId! })}>Im Zuchtbuch</button>
          </div>
        {/if}
        {#if frei.length > 0}
          <h3>Umhängen</h3>
          <div class="reihe erinnerung-umhaengen">
            {#each frei as i (i)}
              <button class="knopf leise klein" type="button" data-umhaengen={i} onclick={() => umhaengen(i)}>Rahmen {i + 1}</button>
            {/each}
          </div>
        {/if}
      </div>
    </div>
    {#snippet fuss()}
      <Aktionsknopf art="leise" grund={pruefeAbnehmen(s, platz)} onclick={abnehmen}>Abnehmen</Aktionsknopf>
      <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Leerer Rahmen" breite="schmal" onschliessen={schliessen}>
    <p>In diesem Rahmen hängt nichts.</p>
    {#snippet fuss()}
      <button class="knopf" type="button" onclick={() => oberflaeche.oeffne({ art: 'schubladenschrank', platz })}>Etwas aufhängen</button>
      <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
    {/snippet}
  </Fenster>
{/if}

<style>
  .erinnerung-gross {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--a5);
    align-items: start;
  }
  .erinnerung-text p {
    margin: 0 0 var(--a2);
  }
  .erinnerung-text h3 {
    margin: var(--a3) 0 var(--a1);
  }
  @media (max-width: 40rem) {
    .erinnerung-gross {
      grid-template-columns: 1fr;
    }
  }
</style>
