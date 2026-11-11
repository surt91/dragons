<!-- Pokalschrank (Kontor): alle Pokale und Rosetten (Meisterschaften mit Stern), nach Drachen und Veranstaltung; Weg zur Jahreswertung. -->
<script lang="ts">
  import { pokale } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Requisite from '../buehne/Requisite.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const alle = $derived([...pokale(spiel.stand)].reverse());
</script>

<Fenster titel="Pokalschrank" untertitel="{alle.length} Auszeichnungen" onschliessen={schliessen}>
  {#if alle.length === 0}
    <p class="leise">Noch leer. Pokale (Sieg) und Rosetten (2. und 3. Platz) gibt es an den Festtagen – genannt wird am Anschlagbrett in der Stadt.</p>
  {:else}
    <ul class="liste-schlicht">
      {#each alle as p, i (i)}
        <li class="zeile">
          <Requisite requisit={p.art === 'gold' ? { typ: 'pokal', stufe: 'gold' } : { typ: 'rosette', stufe: p.art }} b={34} h={48} />
          <span><strong>{p.drache}</strong>: Platz {p.platz} bei „{p.veranstaltung}“{#if p.meisterschaft} <span class="abzeichen glut"><span aria-hidden="true">★</span> Meisterschaft</span>{/if}<br /><span class="klein leise">{p.disziplin === 'schau' ? 'Schau' : 'Rennen'} · {datumText(p.woche)}</span></span>
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreswertung' })}>Jahreswertung der Gestüte</button>
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .zeile {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.8rem;
    align-items: center;
  }
</style>
