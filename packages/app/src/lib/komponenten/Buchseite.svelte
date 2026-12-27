<!--
  Eine Buchseite, die für sich scrollt (z. B. Paarungsbuch): Eine kurze Seite hängt nicht von der langen Seite gegenüber
  ab. Läuft die Seite weiter, zeigt es ihr unteres Ende (Schnittrand.svelte).
  Das Fenster dazu trägt die Klasse `seitenweise` (spiel.css), damit der Körper selbst nicht scrollt.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { SCHNITT_LEER, type Schnittzustand, schnittBeobachten } from './schnittkante.ts';
  import Schnittrand from './Schnittrand.svelte';

  let { name, children }: { name: string; children: Snippet } = $props();
  let fluss = $state<HTMLElement | null>(null);
  let zustand = $state<Schnittzustand>(SCHNITT_LEER);
  $effect(() => {
    const f = fluss;
    if (!f) return;
    return schnittBeobachten(f, (z) => (zustand = z));
  });
</script>

<section class="buchseite" aria-label={name}>
  <div class="buchseite-fluss" class:mehr-oben={zustand.mehrOben} class:mehr-unten={zustand.mehrUnten} data-schnitt="spalte" bind:this={fluss}>
    {@render children()}
  </div>
  <Schnittrand {zustand} />
</section>
