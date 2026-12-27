<!--
  Eine Buchseite, die für sich scrollt (z. B. Paarungsbuch): Eine kurze Seite hängt nicht von der langen Seite gegenüber
  ab. Läuft die Seite weiter, zeigt es ihr unteres Ende (Schnittrand.svelte).
  Das Fenster dazu trägt die Klasse `seitenweise` (spiel.css), damit der Körper selbst nicht scrollt.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { BILDLAUF_LEER, type Bildlauf, bildlaufBeobachten } from './bildlauf.ts';
  import Schnittrand from './Schnittrand.svelte';

  let { name, children }: { name: string; children: Snippet } = $props();
  let fluss = $state<HTMLElement | null>(null);
  let bildlauf = $state<Bildlauf>(BILDLAUF_LEER);
  $effect(() => {
    const f = fluss;
    if (!f) return;
    return bildlaufBeobachten(f, (b) => (bildlauf = b));
  });
</script>

<section class="buchseite" aria-label={name}>
  <div class="buchseite-fluss" class:mehr-oben={bildlauf.mehrOben} class:mehr-unten={bildlauf.mehrUnten} data-schnitt bind:this={fluss}>
    {@render children()}
  </div>
  <Schnittrand {bildlauf} />
</section>
