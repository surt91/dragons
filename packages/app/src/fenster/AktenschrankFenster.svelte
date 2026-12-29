<!--
  Aktenschrank im Kontor (ADR 0030): eine Schublade „Rivalen“ mit einer Mappe je Rivale, dem das Gestüt begegnet ist –
  Züchter, Aushängeschild, Bilanz; ein Klick öffnet sein Dossier. Wem das Gestüt noch nicht begegnet ist, der hat noch
  keine Akte: Dort liegt eine leere Mappe ohne Namen (vorläufig, abzunehmen). Weitere Schubladen (Kunden, Halter)
  kommen als weitere Abschnitte dazu. Alles kommt aus `rivalenAkten` im Kern.
  Haken: `data-aktenschrank`, `data-akte` (Kennung des Rivalen), `data-akte-leer`.
-->
<script lang="ts">
  import { LAUFBAHN, LIGEN, rivalenAkten } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { bilanzText } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const akten = $derived(rivalenAkten(spiel.stand));
</script>

<Fenster breite="breit" titel="Aktenschrank" onschliessen={schliessen}>
  <section class="akten-schublade" data-aktenschrank aria-labelledby="akten-rivalen">
    <h3 id="akten-rivalen"><Piktogramm name="person" /> Rivalen<Info von="dossier" /></h3>
    {#if akten.bekannt.length === 0}<p class="leise">Noch liegt hier keine Akte.</p>{/if}
    <ul class="akten-mappen">
      {#each akten.bekannt as k (k.id)}
        {@const a = k.aktuell}
        <li class="akten-mappe" data-akte={k.id}>
          <DrachenKopf aussehen={a.aussehen} groesse={56} />
          <span class="akten-text">
            <strong>{k.zuechterName}</strong>
            <span class="klein">{k.gestuet}</span>
            <span class="klein">Aushängeschild: {a.schild.name}, {LAUFBAHN[a.phase].name}, {LIGEN[a.liga].bezeichnung}</span>
            <span class="klein ziffern">{bilanzText(k.bilanz)}</span>
          </span>
          <button type="button" class="knopf leise klein" aria-label="Dossier: {k.zuechterName}" onclick={() => oberflaeche.oeffne({ art: 'rivale', rivaleId: k.id })}>Dossier</button>
        </li>
      {/each}
      {#each { length: akten.unbekannt } as _, i (i)}
        <li class="akten-mappe akten-leer" data-akte-leer>Noch nicht begegnet</li>
      {/each}
    </ul>
  </section>
  {#snippet fuss()}<button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .akten-schublade h3 {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    margin: 0 0 0.5rem;
  }
  .akten-mappen {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(19rem, 1fr));
    gap: 0.7rem;
  }
  .akten-mappe {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.7rem;
    align-items: center;
    min-height: 5.2rem;
    padding: 0.5rem 0.7rem;
    border-top: 6px solid var(--holz);
    background: var(--papier-pergament);
    box-shadow: var(--schatten-papier);
  }
  .akten-text {
    display: grid;
    gap: 0.1rem;
  }
  .akten-leer {
    display: grid;
    place-items: center;
    grid-template-columns: 1fr;
    border-top-color: var(--rand);
    background: var(--papier-hell);
    color: var(--tinte-leise);
    font-style: italic;
  }
</style>
