<!--
  Ausflug (besonderer Tag, aus der Boxansicht): erst die Reisekarte mit den Zielen (Wald, Küste, Bergsee, Ruinen; im
  Flug ab „Verbunden“ weitere), dann die Szene mit zwei Wahlmöglichkeiten. Die Wahl führt zum Ergebnis (Text und
  Wirkungen). Solange sie aussteht, gehen „Weiter“ und weitere besondere Tage nicht – die Szene bleibt auch nach dem
  Schließen bzw. Laden erhalten.
-->
<script lang="ts">
  import { ausflugsziele, beginneAusflug, besondereTage, laufenderAusflug, pruefeAusflugswahl, waehleImAusflug } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { briefAbsaetze } from './hilfen.ts';

  interface Props {
    drachenId: string;
    schliessen: () => void;
  }

  let { drachenId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const szene = $derived(laufenderAusflug(s));
  /** Während einer Szene gilt ihr Drache (auch wenn das Fenster für einen anderen geöffnet wurde). */
  const id = $derived(szene?.drachenId ?? drachenId);
  const d = $derived(s.drachen[id]);
  const ziele = $derived(d ? ausflugsziele(s, id) : []);
  const tage = $derived(besondereTage(s));

  function los(zielId: string): void {
    spiel.tueMit((st) => beginneAusflug(st, id, zielId));
  }
  function waehle(wahl: number): void {
    const r = spiel.tueMit((st) => waehleImAusflug(st, wahl));
    if (r) oberflaeche.ersetze({ art: 'tag', ergebnis: r.ergebnis });
  }
</script>

{#if d}
  <Fenster
    art="pergament"
    breite="breit"
    titel={szene ? szene.titel : `Ausflug mit ${kurzname(d)}`}
    untertitel={szene ? `${szene.name} · ${szene.ziel.name}${szene.ziel.reiten ? ' (im Flug)' : ''}` : `Reisekarte · noch ${tage.uebrig} besondere ${tage.uebrig === 1 ? 'Tag' : 'Tage'} übrig`}
    onschliessen={schliessen}
  >
    <div class="aufbau">
      <DrachenBild aussehen={drachenAussehen(s, d.id)} alt={d.rufname} groesse="klein" />
      <div>
        {#if szene}
          {#each briefAbsaetze(szene.text) as a, i (i)}
            {#if a.art === 'absatz'}<p class="szenentext">{a.text}</p>{:else}<ul>{#each a.punkte as p, k (k)}<li>{p}</li>{/each}</ul>{/if}
          {/each}
          <h3>Was tust du?</h3>
          <div class="wahl">
            {#each szene.wahl as w (w.index)}
              <Aktionsknopf grund={pruefeAusflugswahl(s, w.index)} onclick={() => waehle(w.index)}>
                <span class="wahl-text"><strong>{w.index === 0 ? 'A' : 'B'}</strong> {w.text}</span>
              </Aktionsknopf>
            {/each}
          </div>
        {:else}
          <p>Wohin soll es mit {kurzname(d)} gehen? Ein Ausflug verbraucht einen besonderen Tag. Unterwegs zeigt {d.geschlecht === 'weiblich' ? 'sie' : 'er'} oft, was in {d.geschlecht === 'weiblich' ? 'ihr' : 'ihm'} steckt.</p>
          <ul class="liste-schlicht ziele">
            {#each ziele as z (z.id)}
              <li class:gesperrt={z.grund !== null}>
                <span class="symbol"><Piktogramm name={z.reiten ? 'fluegel' : 'gestuet'} groesse="1.5rem" /></span>
                <span>
                  <strong>{z.name}</strong>{#if z.reiten} <span class="abzeichen see"><Piktogramm name="fluegel" /> im Flug</span>{/if}<br />
                  <span class="klein">{z.beschreibung}</span>
                </span>
                <Aktionsknopf art="klein" grund={z.grund} onclick={() => los(z.id)}>Aufbrechen</Aktionsknopf>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </div>
    {#snippet fuss()}
      {#if szene}
        <span class="klein">Die Szene wartet auf deine Wahl – vorher läuft die Zeit nicht weiter.</span>
        <button class="knopf leise" type="button" onclick={schliessen}>Später entscheiden</button>
      {:else}
        <button class="knopf leise" type="button" onclick={schliessen}>Doch nicht</button>
      {/if}
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Ausflug" breite="schmal" onschliessen={schliessen}><p>Diesen Drachen gibt es nicht im Gestüt.</p></Fenster>
{/if}

<style>
  .aufbau {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1.4rem;
    align-items: start;
  }
  .szenentext {
    max-width: 62ch;
    font-family: var(--schrift-titel);
    font-variation-settings: 'SOFT' 100;
    font-size: 1.05em;
  }
  .wahl {
    display: grid;
    gap: 0.6rem;
  }
  .wahl :global(.knopf) {
    text-align: left;
    justify-content: flex-start;
    white-space: normal;
    height: auto;
    padding-block: 0.5rem;
  }
  .wahl-text strong {
    margin-right: 0.4rem;
  }
  .ziele li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.8rem;
    align-items: center;
    padding: 0.45rem 0.6rem;
    border-radius: 8px;
    background: rgb(255 250 238 / 0.45);
  }
  .ziele li.gesperrt {
    background: rgb(255 250 238 / 0.2);
  }
  .symbol {
    color: var(--see);
  }
</style>
