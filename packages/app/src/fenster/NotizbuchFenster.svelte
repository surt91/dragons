<!--
  Bücherregal im Kontor (Buch): Zuchtnotizbuch mit erschlossenen Genotypen und die Ahnengalerie der verabschiedeten
  Drachen (Rahmen nach Titeln, Lebensbuch zum Nachlesen).
-->
<script lang="ts">
  import { type LocusId, ahnengalerie, zuchtnotizbuch } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText, formatAnteil, genotypText, locusName } from '../lib/texte.ts';

  interface Props {
    reiter?: 'notizbuch' | 'ahnen';
    schliessen: () => void;
  }

  let { reiter: start = 'notizbuch', schliessen }: Props = $props();
  let reiter = $state<'notizbuch' | 'ahnen'>('notizbuch');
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

<Fenster art="buch" breite="breit" titel={reiter === 'ahnen' ? 'Ahnengalerie' : 'Zuchtnotizbuch'} onschliessen={schliessen}>
  <div class="reiter" role="tablist" aria-label="Bücher im Regal">
    <button type="button" role="tab" aria-selected={reiter === 'notizbuch'} onclick={() => (reiter = 'notizbuch')}>Zuchtnotizbuch</button>
    <button type="button" role="tab" aria-selected={reiter === 'ahnen'} onclick={() => (reiter = 'ahnen')}>Ahnengalerie</button>
  </div>
  {#if reiter === 'notizbuch'}
    <p class="klein leise">Das Notizbuch erschließt Merkmalsgene aus sichtbaren rezessiven Merkmalen, Nachkommen mit rezessivem Merkmal und Testverpaarungen mit bekannt reinerbigen Partnern.</p>
    {#if albino}<p class="hinweis klein"><Piktogramm name="haken" /> <span>Das Lehrgen ist gelöst: Die Albino-Träger (A/a) sind erkannt.</span></p>{/if}
    {#if notizen.length === 0}
      <p class="leise">Noch keine Einträge. Schlüpft ein Albino, schließt das Notizbuch: Beide Eltern tragen das Albino-Gen.</p>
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
  {:else if ahnen.length === 0}
    <p class="leise">Noch hängt hier kein Porträt. Am Ende eines langen Lebens fliegt ein Drache ein letztes Mal zur Drachenruh – dann bekommt er hier seinen Platz.</p>
  {:else}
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
    border-radius: 6px;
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
