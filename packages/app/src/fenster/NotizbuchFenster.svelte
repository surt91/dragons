<!--
  Bücherregal im Kontor (Buch): Zuchtnotizbuch mit erschlossenen Genotypen, die Ahnengalerie der verabschiedeten
  Drachen (Rahmen nach Titeln, Lebensbuch zum Nachlesen) und die Rivalen (ADR 0027): je Züchter sein Aushängeschild und
  die Bilanz, ein Klick öffnet die Rivalen-Karte. Die Rivalen stehen hier als Seite eines vorhandenen Buchs statt in
  einem eigenen Raum (vorläufig, abzunehmen).
-->
<script lang="ts">
  import { LAUFBAHN, LIGEN, type LocusId, ahnengalerie, rivalenUebersicht, zuchtnotizbuch } from '@drachen/kern';
  import type { NotizbuchReiter } from '../lib/fenster.ts';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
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
    { id: 'ahnen', name: 'Ahnengalerie', symbol: 'ahnen' },
    { id: 'rivalen', name: 'Rivalen', symbol: 'person' },
  ] as const satisfies readonly { id: NotizbuchReiter; name: string; symbol: string }[];
  const TITEL = { notizbuch: 'Zuchtnotizbuch', ahnen: 'Ahnengalerie', rivalen: 'Rivalen' } as const satisfies Record<NotizbuchReiter, string>;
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
  const rivalen = $derived(reiter === 'rivalen' ? rivalenUebersicht(s) : []);
</script>

<Fenster art="buch" breite="breit" titel={TITEL[reiter]} onschliessen={schliessen}>
  <Register name="Bücher im Regal" eintraege={REITER} gewaehlt={reiter} onwaehle={(id) => (reiter = id)} />
  {#if reiter === 'notizbuch'}
    <h3 class="erste">Erschlossene Gene<Info von="zuchtnotizbuch" /></h3>
    {#if albino}<p class="klein"><Piktogramm name="haken" /> Das Lehrgen ist gelöst: Die Albino-Träger sind erkannt.</p>{/if}
    {#if notizen.length === 0}
      <p class="leise">Noch keine Einträge.</p>
    {:else}
      <table class="tabelle">
        <thead><tr><th scope="col">Drache</th><th scope="col">Gen</th><th scope="col">Genotyp</th><th scope="col">Sicherheit</th></tr></thead>
        <tbody>
          {#each notizen as n (`${n.id}-${n.locus}`)}
            <tr><th scope="row">{n.name}</th><td>{locusName(n.locus)}</td><td>{genotypText(n.locus, n.g)}<br /><span class="klein leise">{n.g.grund}</span></td><td>{n.g.sicherheit >= 1 ? 'sicher' : formatAnteil(n.g.sicherheit)}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
  {:else if reiter === 'rivalen'}
    <h3 class="erste">Die Rivalen und ihre Aushängeschilder<Info von="rivalen" /></h3>
    <ul class="rivalen" data-rivalen>
      {#each rivalen as k (k.id)}
        {@const a = k.aktuell}
        <li data-rivale={k.id}>
          <div class="rivale-karte">
            <DrachenKopf aussehen={a.aussehen} groesse={64} />
            <span class="rivale-text">
              <strong>{k.zuechterName}</strong>
              <span class="klein">{k.gestuet} · {k.zuechter.rolle}</span>
              <span class="klein">Aushängeschild: <strong>{a.schild.name}</strong>, {LAUFBAHN[a.phase].name}, {LIGEN[a.liga].bezeichnung}</span>
              <span class="klein ziffern" data-bilanz>{k.bilanz.begegnungen === 0 ? 'Noch nicht begegnet' : `${k.bilanz.begegnungen} Begegnungen · ${k.bilanz.siege} Mal du vorn · ${k.bilanz.niederlagen} Mal er vorn`}</span>
            </span>
            <button type="button" class="knopf leise klein" aria-label="Rivalen-Karte: {k.zuechterName}" onclick={() => oberflaeche.oeffne({ art: 'rivale', rivaleId: k.id })}>Karte</button>
          </div>
        </li>
      {/each}
    </ul>
  {:else if ahnen.length === 0}
    <p class="leise">Noch hängt hier kein Porträt.<Info von="ahnengalerie" /></p>
  {:else}
    <h3 class="erste">Verabschiedet<Info von="ahnengalerie" /></h3>
    <ul class="ahnen">
      {#each ahnen as a (a.drachenId)}
        <li class="ahne {a.rahmen}">
          <strong>{a.name}</strong>
          <span class="klein">{datumText(a.geschluepft).split(' · ')[0]} – {datumText(a.verabschiedet).split(' · ')[0]}</span>
          <span class="klein">{a.siege} Siege{a.titel.length ? ` · ${a.titel.join(', ')}` : ''}</span>
          <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'steckbrief', drachenId: a.drachenId, reiter: 'lebensbuch' })}>Lebensbuch</button>
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Zurück ins Regal</button>{/snippet}
</Fenster>

<style>
  .erste {
    margin-top: 0;
  }
  .rivalen {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(21rem, 1fr));
    gap: 0.8rem;
  }
  /* eine Karte bricht nicht über den Falz des Buchs */
  .rivalen li {
    break-inside: avoid;
  }
  .rivale-karte {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.7rem;
    align-items: center;
    padding: 0.5rem 0.7rem;
    background: rgb(255 250 238 / 0.6);
    box-shadow: 0 0 0 1px rgb(110 80 40 / 0.45), 0 1px 2px rgb(40 25 10 / 0.25);
  }
  .rivale-text {
    display: grid;
    gap: 0.1rem;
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
</style>
