<!--
  Namensgebung (Namensschild): Schlüpflinge bekommen ihren ersten Namen, andere können umbenannt werden.
  Eigene Zucht und Gründer tragen den Zwingernamen („Funkel vom Aschenhorst“).
-->
<script lang="ts">
  import { benenneDrache, namensvorschlaege, pruefeName } from '@drachen/kern';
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
  const grund = $derived(name.trim() ? pruefeName(spiel.stand, drachenId, name.trim()) : 'Noch kein Name.');
  const vorschlaege = $derived(d ? namensvorschlaege(spiel.stand, drachenId) : []);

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
      {#if d.benannt}<p>Heißt jetzt <strong>{d.name}</strong>.</p>
      {:else}<p><strong>{d.kennzeichen}</strong> braucht einen Rufnamen.</p>{/if}
    </div>
    <form onsubmit={(e) => { e.preventDefault(); if (!grund) benennen(); }}>
      <label class="feld">
        <span>Rufname</span>
        <!-- svelte-ignore a11y_autofocus -->
        <input type="text" bind:value={name} maxlength="20" autocomplete="off" autofocus />
      </label>
      <p class="klein namensgrund" role="status" data-name-grund>{name.trim() ? grund ?? '' : ''}</p>
      {#if vorschlaege.length}
        <p class="reihe klein">Vorschläge: {#each vorschlaege as v (v)}<button type="button" class="knopf leise klein" onclick={() => (name = v)}>{v}</button>{/each}</p>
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
  /* Der Platz bleibt frei, damit beim Tippen nichts springt */
  .namensgrund {
    min-height: 1lh;
    margin: 0.2rem 0 0;
    color: var(--rote-tinte);
  }
</style>
