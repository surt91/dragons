<!--
  Namensgebung (Namensschild): Schlüpflinge bekommen ihren ersten Namen, andere können umbenannt werden.
  Eigene Zucht und Gründer tragen den Zwingernamen („Funkel vom Aschenhorst“).
-->
<script lang="ts">
  import { benenneDrache, pruefeName } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';

  interface Props {
    drachenId: string;
    schliessen: () => void;
  }

  let { drachenId, schliessen }: Props = $props();
  const d = $derived(spiel.stand.drachen[drachenId]);
  let name = $state('');
  const grund = $derived(name.trim() ? pruefeName(spiel.stand, drachenId, name.trim()) : 'Bitte einen Namen eingeben.');
  const VORSCHLAEGE = ['Funkel', 'Glimmer', 'Asche', 'Zunder', 'Flocke', 'Kiesel', 'Nebel', 'Wirbel'];
  const frei = $derived(VORSCHLAEGE.filter((v) => pruefeName(spiel.stand, drachenId, v) === null).slice(0, 5));

  function benennen(): void {
    const n = name.trim();
    const erfolg = d?.benannt ? `${d.rufname} heißt jetzt ${n}.` : `Willkommen, ${n}!`;
    if (spiel.tue((s) => benenneDrache(s, drachenId, n), erfolg)) schliessen();
  }
</script>

{#if d}
  <Fenster titel={d.benannt ? `${kurzname(d)} umbenennen` : 'Namen geben'} breite="schmal" onschliessen={schliessen}>
    <div class="kopf">
      <DrachenBild aussehen={drachenAussehen(spiel.stand, drachenId)} alt="" groesse="klein" grund="keiner" />
      <p>
        {#if d.benannt}Derzeit heißt der Drache <strong>{d.name}</strong>. Das Lebensbuch merkt sich die Umbenennung.
        {:else}Der Schlüpfling <strong>{d.kennzeichen}</strong> braucht einen Rufnamen. Er gilt fürs ganze Leben und steht im Lebensbuch.{/if}
      </p>
    </div>
    <form onsubmit={(e) => { e.preventDefault(); if (!grund) benennen(); }}>
      <label class="feld">
        <span>Rufname</span>
        <!-- svelte-ignore a11y_autofocus -->
        <input type="text" bind:value={name} maxlength="20" autocomplete="off" autofocus />
      </label>
      {#if frei.length}
        <p class="reihe klein">Vorschläge: {#each frei as v (v)}<button type="button" class="knopf leise klein" onclick={() => (name = v)}>{v}</button>{/each}</p>
      {/if}
    </form>
    {#snippet fuss()}
      <Aktionsknopf grund={grund} onclick={benennen}>Namen geben</Aktionsknopf>
      <button class="knopf leise" type="button" onclick={schliessen}>Abbrechen</button>
    {/snippet}
  </Fenster>
{/if}

<style>
  .kopf {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1rem;
    align-items: center;
  }
</style>
