<!--
  Bücherregal im Kontor (Buch): Zuchtnotizbuch mit erschlossenen Genotypen, eigene Zuchtziele (ADR 0048) und die Ahnengalerie der verabschiedeten
  Drachen (Rahmen nach Titeln, Lebensbuch zum Nachlesen). Die Rivalen stehen seit ADR 0030 im Aktenschrank.
-->
<script lang="ts">
  import { type LocusId, ahnengalerie, titelName, zuchtnotizbuch } from '@drachen/kern';
  import type { NotizbuchReiter } from '../lib/fenster.ts';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import WunschzieleTeil from './WunschzieleTeil.svelte';
  import Register from '../lib/komponenten/Register.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText, formatAnteil, genotypText, locusName } from '../lib/texte.ts';

  interface Props {
    reiter?: NotizbuchReiter;
    schliessen: () => void;
  }

  let { reiter: start = 'notizbuch', schliessen }: Props = $props();
  let reiter = $state<NotizbuchReiter>('notizbuch');
  const REITER = [
    { id: 'notizbuch', name: 'Zuchtnotizbuch', symbol: 'notizbuch' },
    { id: 'ziele', name: 'Eigene Zuchtziele', symbol: 'stern' },
    { id: 'ahnen', name: 'Ahnengalerie', symbol: 'ahnen' },
  ] as const satisfies readonly { id: NotizbuchReiter; name: string; symbol: string }[];
  const TITEL = { notizbuch: 'Zuchtnotizbuch', ziele: 'Eigene Zuchtziele', ahnen: 'Ahnengalerie' } as const satisfies Record<NotizbuchReiter, string>;
  $effect.pre(() => {
    reiter = start;
  });
  const s = $derived(spiel.stand);
  const notizen = $derived(
    Object.entries(zuchtnotizbuch(s)).flatMap(([id, loci]) =>
      (Object.entries(loci) as [LocusId, (typeof loci)[string]][])
        .filter(([, g]) => g.quelle === 'erschlossen')
        .map(([locus, g]) => ({ id, name: s.drachen[id]?.name ?? id, locus, g })),
    ),
  );
  const albino = $derived(notizen.some((n) => n.locus === 'ALB' && n.g.allele.includes('a') && n.g.allele.includes('A')));
  const ahnen = $derived(ahnengalerie(s));
</script>

<Fenster art="buch" breite="breit" titel={TITEL[reiter]} onschliessen={schliessen}>
  <Register name="Bücher im Regal" eintraege={REITER} gewaehlt={reiter} onwaehle={(id) => (reiter = id)} />
  {#if reiter === 'notizbuch'}
    <h3 class="erste">Erschlossene Gene<Info von="zuchtnotizbuch" /></h3>
    {#if albino}<p class="klein"><Piktogramm name="haken" /> Das Lehrgen ist gelöst: Die Albino-Träger sind erkannt.</p>{/if}
    {#if notizen.length === 0}
      <p class="leise">Noch keine Einträge.</p>
    {:else}
      <!-- Blockliste aus Zeilenblöcken statt <table>, damit auch Firefox im zweispaltigen Buchsatz über beide Seiten umbricht -->
      <ul class="notiz-tabelle" role="table" aria-label="Erschlossene Gene">
        <li class="notiz-zeile notiz-kopf" role="row">
          <span role="columnheader">Drache</span>
          <span role="columnheader">Gen</span>
          <span role="columnheader">Genotyp</span>
          <span role="columnheader">Sicherheit</span>
        </li>
        {#each notizen as n (`${n.id}-${n.locus}`)}
          <li class="notiz-zeile" role="row">
            <span class="notiz-drache" role="rowheader">{n.name}</span>
            <span role="cell">{locusName(n.locus)}</span>
            <span class="notiz-genotyp" role="cell">
              <span>{genotypText(n.locus, n.g)}</span>
              <span class="klein leise">{n.g.grund}</span>
            </span>
            <span role="cell">{n.g.sicherheit >= 1 ? 'sicher' : formatAnteil(n.g.sicherheit)}</span>
          </li>
        {/each}
      </ul>
    {/if}
  {:else if reiter === 'ziele'}
    <WunschzieleTeil />
  {:else if reiter === 'ahnen' && ahnen.length === 0}
    <p class="leise">Noch hängt hier kein Porträt.<Info von="ahnengalerie" /></p>
  {:else if reiter === 'ahnen'}
    <h3 class="erste">Verabschiedet<Info von="ahnengalerie" /></h3>
    <ul class="ahnen">
      {#each ahnen as a (a.drachenId)}
        <li class="ahne {a.rahmen}">
          <strong>{a.name}</strong>
          <span class="klein">{datumText(a.geschluepft).split(' · ')[0]} – {datumText(a.verabschiedet).split(' · ')[0]}</span>
          <span class="klein">{a.siege} Siege{a.titel.length ? ` · ${a.titel.map(titelName).join(', ')}` : ''}</span>
          <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'steckbrief', drachenId: a.drachenId, reiter: 'lebensbuch' })}>Lebensbuch</button>
        </li>
      {/each}
    </ul>
  {:else}
    {reiter satisfies never}
  {/if}
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Zurück ins Regal</button>{/snippet}
</Fenster>

<style>
  .erste {
    margin-top: 0;
  }
  /* Kontobuch-Liste aus Zeilenblöcken (display: block auf der Liste für mehrspaltigen Umbruch in Firefox und Chromium) */
  .notiz-tabelle {
    display: block;
    list-style: none;
    margin: 0;
    padding: 0;
    break-inside: auto;
    font-size: 0.97em;
    font-variant-numeric: tabular-nums lining-nums;
  }
  .notiz-zeile {
    display: grid;
    grid-template-columns: minmax(4.5rem, 1.15fr) minmax(4rem, 0.9fr) minmax(6rem, 1.55fr) auto;
    column-gap: 0.55rem;
    align-items: start;
    padding: 0.22rem 0 0.26rem;
    border-bottom: 1px solid var(--linie);
    break-inside: avoid;
  }
  .notiz-zeile > * {
    min-width: 0;
    overflow-wrap: break-word;
  }
  .notiz-kopf {
    align-items: end;
    color: var(--tinte-leise);
    font: italic 400 0.94em/1.3 var(--schrift-titel);
    border-bottom: 1.5px solid var(--tinte);
    break-after: avoid;
  }
  .notiz-drache {
    font-weight: 600;
  }
  .notiz-genotyp {
    display: grid;
  }
  .ahnen {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
    gap: 1rem;
  }
  .ahne {
    display: grid;
    gap: 0.3rem;
    justify-items: center;
    padding: 0.8rem;
    text-align: center;
    border-radius: 2px;
    background: rgb(255 250 238 / 0.6);
    box-shadow: 0 0 0 5px #8a5c2a, 0 0 0 7px #3a2410;
  }
  .ahne.silber {
    box-shadow: 0 0 0 5px #c4ccd4, 0 0 0 7px #4a525a;
  }
  .ahne.gold {
    box-shadow: 0 0 0 5px #e2b23c, 0 0 0 7px #6a4a10;
  }
  /* Smartphone quer (ADR 0066) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    /* zwei Zeilen je Eintrag: Drache und Gen, darunter Genotyp und Sicherheit */
    .notiz-zeile {
      grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    }
  }
</style>
