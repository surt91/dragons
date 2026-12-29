<!-- Kurzer Hinweis (Bauplatz, freie Box), optional mit einem Weg in einen Raum. -->
<script lang="ts">
  import Fenster from './Fenster.svelte';
  import type { RaumId } from '../lib/fenster.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';

  interface Props {
    titel: string;
    text: string;
    ziel?: RaumId;
    zielText?: string;
    schliessen: () => void;
  }

  let { titel, text, ziel, zielText, schliessen }: Props = $props();
</script>

<Fenster {titel} breite="schmal" onschliessen={schliessen}>
  <p>{text}</p>
  {#snippet fuss()}
    {#if ziel}<button class="knopf" type="button" onclick={() => oberflaeche.betrete(ziel)}>{zielText ?? 'Hingehen'}</button>{/if}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>
