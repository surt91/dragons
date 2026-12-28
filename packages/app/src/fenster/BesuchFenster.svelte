<!--
  Besuch auf dem Gestüt (ADR 0054), von der Pinnwand oder aus dem Brief: Wer kommt, was er sehen möchte und welche
  Drachen passen. Nach dem Zeigen steht hier der Moment mit dem Drachen und dem, was er bewirkt hat. Regeln, Gründe und
  Texte kommen aus dem Kern (`besuchInfo`, `zeigeBesuch`, `sageBesuchAb`).
  Haken: `data-besuch` (Status), `data-besuch-anlass`, `data-besuch-kandidat`, `data-besuch-moment`.
-->
<script lang="ts">
  import { type BesuchsGast, besuchInfo, kalender, sageBesuchAb, zeigeBesuch } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { drachenAussehen } from '../raeume/hilfen.ts';
  import { gibtBild } from '../raeume/bilder.ts';
  import { zuechterBild } from './hilfen.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const b = $derived(besuchInfo(s));
  /** Porträt des Gasts; ohne Bild (Dorfkinder, `design/grafik/bilder-offen.md`) bleibt der Rahmen ganz weg. */
  const bildVon = (gast: BesuchsGast): string | undefined =>
    gast === 'dorfkinder' ? (gibtBild('portraets/dorfkinder') ? 'portraets/dorfkinder' : undefined) : zuechterBild(gast);
  const bild = $derived(b ? bildVon(b.gast) : undefined);

  function absagen(): void {
    if (spiel.tue(sageBesuchAb, 'Der Besuch ist abgesagt.')) schliessen();
  }
</script>

{#snippet gastPortraet()}{#if b}<Portraet name={b.name} rolle={b.rolle} {bild} />{/if}{/snippet}

{#if b}
  <Fenster titel="Besuch" untertitel={bild ? undefined : b.name} portraet={bild ? gastPortraet : undefined} aufnahmen={b.status === 'gezeigt' ? b.moment?.aufnahmen : b.status === 'offen' ? b.anlass.aufnahmen : undefined} onschliessen={schliessen}>
    <div class="besuch" data-besuch={b.status}>
      {#if b.status === 'offen'}
        <p data-besuch-anlass>{b.anlass.text}</p>
        <p class="besuch-wunsch">„Zeigst du {b.rivale ? 'mir' : 'uns'} {b.wunsch}?“</p>
        <p class="klein"><Piktogramm name="uhr" /> {b.bis === s.woche ? 'Nur noch diese Woche' : `Bis Woche ${kalender(b.bis).wocheImJahr}`}<Info von="besuch" /></p>
        {#if b.kandidaten.length > 0}
          <ul class="besuch-kandidaten">
            {#each b.kandidaten as k (k.drachenId)}
              <li data-besuch-kandidat={k.drachenId}>
                <DrachenKopf aussehen={drachenAussehen(s, k.drachenId)} groesse={44} />
                <span><strong>{k.name}</strong><br /><span class="klein leise">{k.art}</span></span>
                <Aktionsknopf art="leise" grund={k.grund} onclick={() => spiel.tue((st) => zeigeBesuch(st, k.drachenId))}>Zeigen</Aktionsknopf>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="leise">Gerade passt keiner deiner Drachen.</p>
        {/if}
      {:else if b.status === 'gezeigt'}
        {#if b.moment}
          <figure class="besuch-moment" data-besuch-moment={b.moment.drachenId}>
            <DrachenBild aussehen={drachenAussehen(s, b.moment.drachenId)} alt={b.moment.name} groesse="mittel" grund="aquarell" />
          </figure>
          <p>{b.moment.text}</p>
          <ul class="besuch-folgen klein">
            {#each b.moment.folgen as f (f)}<li><Piktogramm name="herz" /> {f}</li>{/each}
          </ul>
        {:else}
          <p class="leise">Der Besuch ist zufrieden heimgekehrt.</p>
        {/if}
      {:else if b.status === 'abgesagt'}
        <p class="leise">Der Besuch ist abgesagt.</p>
      {:else if b.status === 'verstrichen'}
        <p class="leise">Der Besuch ist weitergezogen.</p>
      {:else}
        {b.status satisfies never}
      {/if}
    </div>
    {#snippet fuss()}
      {#if b.status === 'offen'}<button class="knopf leise" type="button" data-besuch-absagen onclick={absagen}>Absagen</button>{/if}
      <button class="knopf leise" type="button" onclick={schliessen}>{b.status === 'offen' ? 'Später' : 'Schließen'}</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Besuch" breite="schmal" onschliessen={schliessen}><p class="leise" data-besuch="keiner">Gerade ist kein Besuch da.</p></Fenster>
{/if}

<style>
  .besuch {
    display: grid;
    gap: 0.6rem;
  }
  .besuch p {
    margin: 0;
  }
  .besuch-wunsch {
    font-family: var(--schrift-titel);
    font-size: 1.15em;
    font-style: italic;
  }
  .besuch-kandidaten,
  .besuch-folgen {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.4rem;
  }
  .besuch-kandidaten li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.6rem;
    align-items: center;
    padding: 0.3rem 0.5rem;
    background: var(--papier-hell);
    border: 1px solid var(--rand-fein);
  }
  .besuch-moment {
    margin: 0;
    justify-self: center;
  }
</style>
