<!--
  Werkbank mit Esse im Labor (design/systeme/abenteuer.md, „Werkbank“; ADR 0025): die Rezepte, deren Ausgangsgegenstand
  da ist, mit Zutaten (vorhanden oder nicht, woher), Gold, Zeit und – wo es Feuer braucht – der Wahl des Drachen an der
  Esse. „Fertigen“ fragt einmal nach, weil die Zutaten umgearbeitet werden. Darunter, was in Arbeit und was gefertigt
  ist. Alles kommt aus dem Kern (`werkbank`, `pruefeFertigen`, `fertige`); ohne Werkbank führt das Fenster zum Ausbau.
-->
<script lang="ts">
  import { fertige, pruefeFertigen, werkbank, type RezeptInfo } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText, formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();

  const s = $derived(spiel.stand);
  const info = $derived(werkbank(s));
  const offen = $derived(info.rezepte.filter((r) => r.zustand === 'offen'));
  const gefertigt = $derived(info.rezepte.filter((r) => r.zustand === 'gefertigt'));
  /** Gewählter Drache an der Esse je Rezept; ohne Wahl der erste, der sie gleich heiß genug heizt, sonst der erste, der sie überhaupt heizt. */
  let esseWahl = $state<Record<string, string>>({});
  const esseVon = (r: RezeptInfo): string | undefined =>
    r.esse ? (esseWahl[r.id] ?? r.esseDrachen.find((d) => d.grund === null && !d.langsam)?.drachenId
      ?? r.esseDrachen.find((d) => d.grund === null)?.drachenId ?? r.esseDrachen[0]?.drachenId) : undefined;
  /** Rezept, dessen Fertigen gerade nachgefragt wird. */
  let frage = $state<string | null>(null);

  function fertigen(r: RezeptInfo): void {
    frage = null;
    const drache = esseVon(r);
    spiel.tueMit((st) => fertige(st, r.id, drache), (x) => x.text);
  }
</script>

<Fenster titel="Werkbank" untertitel={info.gebaut ? 'Werkbank mit Esse' : 'Noch nicht gebaut'} breite="breit" onschliessen={schliessen}>
  {#if !info.gebaut}
    <p data-werkbank="ungebaut">Im Labor steht noch keine Werkbank<Info von="werkbank" />.</p>
  {:else}
    {#if info.inArbeit}
      <p class="in-arbeit" data-in-arbeit={info.inArbeit.rezept}><Piktogramm name="uhr" /> In Arbeit: {info.inArbeit.name}, fertig nächste Woche.</p>
    {/if}
    {#if offen.length === 0 && !info.inArbeit}
      <p class="leise" data-werkbank="leer">Gerade liegt nichts zum Fertigen bereit<Info von="werkbank" />.</p>
    {/if}
    {#each offen as r (r.id)}
      {@const drache = esseVon(r)}
      {@const grund = pruefeFertigen(s, r.id, drache)}
      <section class="rezept" data-rezept={r.id} data-bereit={grund === null ? '' : undefined}>
        <h3>{r.name}<Info von="werkbank" /></h3>
        <p class="erzaehlung">{r.text}</p>
        <ul class="liste-schlicht zutaten">
          {#each r.zutaten as z (z.id)}
            <li data-zutat={z.id} data-vorhanden={z.vorhanden ? 'ja' : 'nein'}>
              <span class="zeichen" class:fehlt={!z.vorhanden} aria-hidden="true">{z.vorhanden ? '✓' : '✗'}</span>
              <strong>{z.name}</strong>
              <span class="klein leise">{z.vorhanden ? 'vorhanden' : `fehlt, ${z.woher}`}</span>
            </li>
          {/each}
          {#if r.gold > 0}<li><span class="zeichen" aria-hidden="true"><Piktogramm name="muenze" /></span> {formatGold(r.gold)} für Zugekauftes</li>{/if}
          {#if r.wochen > 0}<li><span class="zeichen" aria-hidden="true"><Piktogramm name="uhr" /></span> fertig erst nächste Woche</li>{/if}
        </ul>
        {#if r.esse}
          <label class="feld"><span>An der Esse<Info von="esse" /></span>
            <select value={drache ?? ''} onchange={(e) => (esseWahl = { ...esseWahl, [r.id]: e.currentTarget.value })} data-wahl="esse">
              {#each r.esseDrachen as d (d.drachenId)}<option value={d.drachenId}>{d.name}{d.grund ? ' – kann nicht' : d.langsam ? ' – fertig erst nächste Woche' : ''}</option>{/each}
            </select>
          </label>
        {/if}
        <p class="ergebnis">Ergibt: <strong>{r.ergebnis.name}</strong></p>
        <div class="handlung">
          {#if frage === r.id}
            <span>Die Zutaten werden umgearbeitet. Fertigen?</span>
            <button class="knopf" type="button" data-fertigen-ja onclick={() => fertigen(r)}>Ja, fertigen</button>
            <button class="knopf leise" type="button" onclick={() => (frage = null)}>Nein</button>
          {:else}
            <Aktionsknopf {grund} onclick={() => (frage = r.id)}><Piktogramm name="stern" /> Fertigen …</Aktionsknopf>
          {/if}
        </div>
      </section>
    {/each}
    {#if gefertigt.length > 0}
      <h3>Gefertigt</h3>
      <ul class="liste-schlicht gefertigt" data-gefertigt>
        {#each gefertigt as r (r.id)}
          <li data-rezept-gefertigt={r.id}>
            <strong>{r.ergebnis.name}</strong>
            <span class="klein leise">{r.gefertigt ? datumText(r.gefertigt.woche) : ''}{r.gefertigt?.drache ? `, an der Esse ${r.gefertigt.drache}` : ''}</span>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
  {#snippet fuss()}
    {#if !info.gebaut}
      <button class="knopf" type="button" onclick={() => oberflaeche.oeffne({ art: 'ausbau', gebaeude: 'werkbank' })}>Werkbank bauen</button>
    {/if}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'abenteuerbuch' })}><Piktogramm name="buch" /> Abenteuerbuch</button>
    <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .rezept {
    display: grid;
    gap: var(--a2);
    padding: var(--a3) 0;
    border-top: 1px solid var(--tinte-hauch);
  }
  .rezept h3,
  .rezept p,
  .rezept ul {
    margin: 0;
  }
  .erzaehlung {
    font-family: var(--schrift-titel);
    font-style: italic;
  }
  .zutaten {
    display: grid;
    gap: 0.2rem;
  }
  .zutaten li {
    display: flex;
    gap: 0.5rem;
    align-items: baseline;
  }
  .zeichen {
    min-width: 1.2rem;
    color: var(--moos);
    font-weight: 700;
  }
  .zeichen.fehlt {
    color: var(--rote-tinte);
  }
  .handlung {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2);
    align-items: center;
  }
  .in-arbeit {
    font-weight: 600;
  }
  .gefertigt {
    display: grid;
    gap: 0.3rem;
  }
  .gefertigt li {
    display: grid;
  }
</style>
