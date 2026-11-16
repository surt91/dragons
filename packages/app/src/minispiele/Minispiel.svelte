<!--
  Bettet das Minispiel eines Einsatzes ein (Start, Übungslauf, Entwicklerseite): lädt es beim Einbinden einmal nach
  (`laden.ts`) und gibt ihm das Gemeinsame mit. Ein neuer Einsatz braucht ein neues Einbinden (`{#key}` beim Aufrufer).
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { type Einsatz, type Gemeinsam, ladeMinispiel } from './laden.ts';

  interface Props extends Gemeinsam {
    einsatz: Einsatz;
  }

  let { einsatz, ...gemeinsam }: Props = $props();
  const geladen = untrack(() => ladeMinispiel(einsatz).catch((e: unknown) => {
    console.error(e);
    throw e;
  }));
</script>

{#await geladen}
  <p class="leise">Wird vorbereitet …</p>
{:then binde}
  {@const a = binde(gemeinsam)}
  <a.komponente {...a.eigenschaften} />
{:catch fehler}
  <p role="alert">Das Minispiel ließ sich nicht laden: {fehler instanceof Error ? fehler.message : String(fehler)}</p>
{/await}
