<!--
  Trophäen (Pokalschrank im Kontor): alle Stücke, gleiche als Stapel mit Anzahl, Einzelstücke zuerst. Ausgestellte sind
  markiert; ein Klick stellt ein Stück ins Regal oder nimmt es heraus (bis `TROPHAEEN.regalPlaetze`). „Automatisch“
  stellt wieder die wertvollsten aus. Weg zur Jahreswertung.
-->
<script lang="ts">
  import { TROPHAEEN, type Trophaee, ausgestellteTrophaeen, stelleTrophaeenAus, trophaeen, trophaeenGewaehlt } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Requisite from '../buehne/Requisite.svelte';
  import { trophaeenRequisit } from '../raeume/kontor.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const alle = $derived(trophaeen(spiel.stand));
  const ausgestellt = $derived(new Set(ausgestellteTrophaeen(spiel.stand).map((t) => t.schluessel)));
  const gewaehlt = $derived(trophaeenGewaehlt(spiel.stand));
  const voll = $derived(ausgestellt.size >= TROPHAEEN.regalPlaetze);

  function umschalten(t: Trophaee): void {
    const wahl = ausgestellt.has(t.schluessel) ? [...ausgestellt].filter((k) => k !== t.schluessel) : [...ausgestellt, t.schluessel];
    spiel.tue((s) => stelleTrophaeenAus(s, wahl));
  }

  function wer(t: Trophaee): string {
    if (t.drachen.length === 0) return datumText(t.woche);
    const namen = t.drachen.length > 2 ? `${t.drachen.slice(0, 2).join(', ')} und andere` : t.drachen.join(' und ');
    return namen;
  }
</script>

<Fenster titel="Trophäen" untertitel="{ausgestellt.size} von {TROPHAEEN.regalPlaetze} im Regal" breite="breit" onschliessen={schliessen}>
  {#if alle.length === 0}
    <p class="leise">Noch leer: Trophäen gibt es an Festtagen<Info von="festtag" />.</p>
  {:else}
    <p class="klein leise">{gewaehlt ? 'Deine Auswahl steht im Regal.' : 'Die wertvollsten stehen im Regal.'}</p>
    <div class="stuecke">
      {#each alle as t (t.schluessel)}
        {@const drin = ausgestellt.has(t.schluessel)}
        <button
          type="button" class="stueck" class:drin aria-pressed={drin} disabled={!drin && voll}
          title={drin ? 'Aus dem Regal nehmen' : voll ? 'Das Regal ist voll.' : 'Ins Regal stellen'}
          onclick={() => umschalten(t)}
        >
          <span class="figur"><Requisite requisit={trophaeenRequisit(t)} b={40} h={66} /></span>
          <span class="name">{t.name}</span>
          <span class="klein leise">{t.anzahl > 1 ? `${t.anzahl}-mal: ` : ''}{wer(t)}</span>
          {#if drin}<span class="marke abzeichen glut">Im Regal</span>{/if}
        </button>
      {/each}
    </div>
  {/if}
  {#snippet fuss()}
    <button class="knopf leise" type="button" disabled={!gewaehlt} onclick={() => spiel.tue((s) => stelleTrophaeenAus(s, null))}>Automatisch</button>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreswertung' })}>Jahreswertung</button>
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .stuecke {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
    gap: 0.5rem;
    margin-top: 0.4rem;
  }
  .stueck {
    position: relative;
    display: grid;
    grid-template-columns: auto 1fr;
    grid-template-rows: auto auto 1fr;
    column-gap: 0.55rem;
    align-items: start;
    text-align: left;
    padding: 0.4rem 0.5rem;
    border-radius: 2px;
    border: 1px solid rgb(110 80 40 / 0.3);
    background: rgb(255 250 238 / 0.35);
    color: inherit;
    font: inherit;
    cursor: var(--zeiger-benutzen);
  }
  .stueck:hover:not(:disabled) {
    background: rgb(255 244 210 / 0.7);
  }
  .stueck:disabled {
    cursor: var(--zeiger-gesperrt);
    opacity: 0.6;
  }
  .stueck.drin {
    border: 2px solid var(--glut);
    background: rgb(255 240 200 / 0.7);
  }
  .figur {
    grid-row: 1 / span 3;
  }
  .name {
    font-weight: 700;
    line-height: 1.15;
  }
  .marke {
    justify-self: start;
    align-self: end;
    margin-top: 0.2rem;
  }
</style>
