<!--
  Eine Buchseite, die für sich scrollt (z. B. Paarungsbuch): Eine kurze Seite hängt nicht von der langen Seite gegenüber
  ab. Läuft die Seite weiter, endet sie über einer ganzen Zeile und unten steht „weiter unten ▾“ (schnittkante.ts).
  Das Fenster dazu trägt die Klasse `seitenweise` (spiel.css), damit der Körper selbst nicht scrollt.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { type Schnittzustand, schnittBeobachten } from './schnittkante.ts';

  let { name, children }: { name: string; children: Snippet } = $props();
  let fluss = $state<HTMLElement | null>(null);
  let zustand = $state<Schnittzustand>({ ueberlauf: false, rest: 0, abdeckung: [0, 0], mehrOben: false, mehrUnten: false });
  $effect(() => {
    const f = fluss;
    if (!f) return;
    return schnittBeobachten(f, (z) => (zustand = z));
  });
</script>

<section class="buchseite" aria-label={name}>
  <div class="buchseite-fluss" class:mehr-oben={zustand.mehrOben} class:mehr-unten={zustand.mehrUnten} style:margin-bottom={zustand.rest ? `${zustand.rest}px` : undefined} data-schnitt="spalte" bind:this={fluss}>
    {@render children()}
  </div>
  {#if zustand.ueberlauf}<div class="mehr-hinweis" class:sichtbar={zustand.mehrUnten} data-mehr-hinweis={zustand.mehrUnten ? 'sichtbar' : 'verborgen'} aria-hidden="true">weiter unten ▾</div>{/if}
</section>
