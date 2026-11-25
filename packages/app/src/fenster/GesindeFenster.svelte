<!-- Gesindebörse in der Stadt: Bewerbungen (einstellen mit Handgeld) und das eigene Personal. -->
<script lang="ts">
  import { type Personal, personalAbwesend, personalKandidaten, personalStatus, stellePersonalEin } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { type InfoSchluessel } from '../lib/katalog.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { anzahl } from '../raeume/hilfen.ts';
  import { rolleText, stufeText, wirkungText } from './hilfen.ts';
  import { formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const kandidaten = $derived(personalKandidaten(s));

  const ROLLE_INFO = {
    coach: 'coach',
    wissenschaftler: 'wissenschaftler',
    kundschafter: 'kundschafterin',
  } as const satisfies Record<Personal['rolle'], InfoSchluessel>;
</script>

<Fenster breite="breit" titel="Gesindebörse" onschliessen={schliessen}>
  {#snippet portraet()}<Portraet bild="portraets/vermittlerin" name="Vermittlerin Agathe" rolle="Gesindebörse" farbe="#5a3a6e" />{/snippet}
  <p class="rede">„Coaches führen Eure Starts, Gelehrte sehen, was Euch verborgen bleibt.“</p>
  <h3>Bewerbungen</h3>
  {#if kandidaten.length === 0}
    <p class="leise">Gerade sucht niemand eine Stelle.</p>
  {:else}
    <ul class="liste-schlicht">
      {#each kandidaten as k, i (k.id)}
        {@const infoVon = ROLLE_INFO[k.rolle]}
        {@const zeigeInfo = kandidaten.findIndex((x) => ROLLE_INFO[x.rolle] === infoVon) === i}
        <li class="zeile">
          <span><strong>{k.name}</strong> · {rolleText(k)}{#if zeigeInfo}<Info von={infoVon} />{/if}<br /><span class="klein">{stufeText(k)}{k.maxStufe > k.stufe ? `, bis ${k.maxStufe}` : ''} · {formatGold(k.gehalt)} je Woche · Handgeld {formatGold(k.handgeld)}</span><br /><span class="klein leise">{wirkungText(k)}</span></span>
          <Aktionsknopf art="klein" grund={s.gestuet.geld < k.handgeld ? `Es fehlen ${formatGold(k.handgeld - s.gestuet.geld)}.` : null} onclick={() => spiel.tue((st) => stellePersonalEin(st, k.id), `${k.name} ist eingestellt.`)}>Einstellen</Aktionsknopf>
        </li>
      {/each}
    </ul>
  {/if}
  <h3>Dein Personal<Info von="personal" /></h3>
  <ul class="liste-schlicht">
    {#each s.personal as p (p.id)}
      {@const status = personalStatus(s, p.id)}
      <li class="zeile">
        <span><strong>{p.name}</strong> · {rolleText(p)} · {stufeText(p)} · {formatGold(p.gehalt)} je Woche{#if personalAbwesend(s, p) && status?.fortbildung}<br /><span class="klein leise" data-fortbildung="laeuft">Auf Fortbildung, noch {anzahl(status.fortbildung.restWochen, 'Woche', 'Wochen')}</span>{/if}</span>
        <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'person', personalId: p.id })}>Gespräch</button>
      </li>
    {/each}
  </ul>
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Auf Wiedersehen</button>{/snippet}
</Fenster>

<style>
  .rede {
    font-family: var(--schrift-titel);
    font-style: italic;
  }
  .zeile {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.8rem;
    align-items: start;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid rgb(110 80 40 / 0.2);
  }
</style>
