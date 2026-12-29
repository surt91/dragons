<!--
  Ein Stück des Trophäenzimmers groß (Spieltest 2, Nr. 25): Trophäe oder Fundstück im Bild, wo es steht, und seine
  Geschichte – bei einer Trophäe jeder Gewinn mit Datum, Veranstaltung, Drache und Platz (`trophaeenHerkunft`), bei
  einem Fundstück, wann, woher und mit welchem Drachen es kam. Umstellen führt ins Einräumen bzw. in die Truhe.
  Haken: `data-stueck-gross` (Schlüssel), `data-gewinn` (je Gewinn).
-->
<script lang="ts">
  import { type Ausstellort, type FundstueckHerkunft, aufnahmen, ausstellbareStuecke, sprichSzene, trophaeenHerkunft } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import StueckBild from '../lib/komponenten/StueckBild.svelte';
  import type { FensterAuftrag } from '../lib/fenster.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { datumText } from '../lib/texte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { stueckText } from '../raeume/trophaeen.ts';

  interface Props {
    schluessel: string;
    schliessen: () => void;
  }

  let { schluessel, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const st = $derived(ausstellbareStuecke(s).find((x) => x.schluessel === schluessel) ?? null);
  const gewinne = $derived(st?.art === 'trophaee' ? trophaeenHerkunft(s, st.trophaee.schluessel) : []);

  const ORT_TEXT = {
    pokalschrank: 'Steht im Pokalschrank.',
    vitrine: 'Steht in der Vitrine.',
    ehrenplatz: 'Steht auf einem Ehrenplatz.',
    wandplatz: 'Hängt an einem Wandplatz.',
  } as const satisfies Record<Ausstellort, string>;

  const HERKUNFT_TEXT = {
    abenteuer: 'Aus einem Abenteuer',
    schatzsuche: 'Aus einer Schatzsuche',
    expedition: 'Von einer Expedition',
    werkbank: 'An der Werkbank gefertigt',
    brief: 'Mit der Post gekommen',
  } as const satisfies Record<FundstueckHerkunft, string>;

  /** Umstellen über die Fenster (Tastatur): ein Stück im Raster ins Einräumen seines Möbels, sonst in die Truhe. */
  const umstellen = $derived.by((): FensterAuftrag => {
    const o = st?.ort;
    if (!o) return { art: 'truhe' };
    switch (o.ort) {
      case 'pokalschrank': case 'vitrine': return { art: 'einraeumen', moebel: o.ort, stueck: schluessel };
      case 'ehrenplatz': case 'wandplatz': return { art: 'truhe' };
      default: return o satisfies never;
    }
  });
</script>

{#snippet drache(id: string | null, name: string | null)}
  {@const d = id ? s.drachen[id] : undefined}
  {#if d}
    <span class="sf-drache"><DrachenBild aussehen={drachenAussehen(s, d.id)} alt="" groesse="mini" grund="keiner" /> <strong>{kurzname(d)}</strong></span>
  {:else if name}
    <strong>{name}</strong>
  {/if}
{/snippet}

{#if st}
  <Fenster titel={stueckText(st)} untertitel={st.ort ? ORT_TEXT[st.ort.ort] : 'Liegt in der Truhe.'} breite="mittel" aufnahmen={st.art === 'trophaee' ? undefined : aufnahmen(sprichSzene(st.fundstueck.beschreibung))} onschliessen={schliessen}>
    <div class="sf-gross" data-stueck-gross={st.schluessel}>
      <div class="sf-buehne"><StueckBild stueck={st} massstab={1.5} /></div>
      <div>
        {#if st.art === 'trophaee'}
          <h3>Gewonnen</h3>
          <ul class="liste-schlicht sf-gewinne">
            {#each gewinne as g, i (i)}
              <li data-gewinn>
                <span>{g.anlass}</span>
                {#if g.drache}<span>{@render drache(g.drachenId, g.drache)}</span>{/if}
                <span class="klein leise">{#if g.platz !== null}Platz {g.platz} · {/if}{datumText(g.woche)}</span>
              </li>
            {/each}
          </ul>
        {:else}
          <p>{st.fundstueck.beschreibung}</p>
          <ul class="liste-schlicht sf-gewinne">
            <li data-gewinn>
              <span>{HERKUNFT_TEXT[st.fundstueck.herkunft]} · {st.fundstueck.seltenheitName}</span>
              <span>Gefunden von {@render drache(st.fundstueck.drachenId, st.fundstueck.drache)}</span>
              <span class="klein leise">{datumText(st.fundstueck.woche)}</span>
            </li>
          </ul>
        {/if}
      </div>
    </div>
    {#snippet fuss()}
      <button class="knopf leise" type="button" onclick={() => oberflaeche.ersetze(umstellen)}>Umstellen</button>
      <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Nicht mehr da" breite="schmal" onschliessen={schliessen}><p>Dieses Stück gibt es nicht mehr.</p></Fenster>
{/if}

<style>
  .sf-gross {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--a5);
    align-items: start;
  }
  .sf-buehne {
    display: flex;
    justify-content: center;
    align-items: flex-end;
    padding: var(--a3) var(--a4) 0;
    border-bottom: 3px solid var(--tinte-leise);
  }
  .sf-gross h3 {
    margin: 0 0 var(--a2);
  }
  .sf-gewinne li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--a1) var(--a3);
    padding: var(--a1) 0;
  }
  .sf-drache {
    display: inline-flex;
    align-items: center;
    gap: var(--a1);
  }
  @media (max-width: 40rem) {
    .sf-gross {
      grid-template-columns: 1fr;
    }
  }
</style>
