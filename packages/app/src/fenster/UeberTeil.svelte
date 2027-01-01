<!-- Menü, Reiter „Über das Spiel“: womit es entstanden ist und die Lizenzen von Schriften und Technik (lib/mitwirkung.ts). -->
<script lang="ts">
  import { BEITRAEGE, LIZENZEN, QUELLTEXT, type Lizenz } from '../lib/mitwirkung.ts';
  import { aufzaehlung } from '../lib/texte.ts';
</script>

{#snippet lizenz(titel: string, l: Lizenz)}
  <dt>{titel}</dt>
  <dd>
    {aufzaehlung(l.gilt)}
    <details class="klein">
      <summary>{l.name}</summary>
      <pre class="lizenztext" lang="en">{l.text}</pre>
    </details>
  </dd>
{/snippet}

<p>Bilder, Stimmen, Geräusche und Musik sind mit künstlicher Intelligenz erzeugt und von Hand ausgewählt.</p>
<dl class="steckbrief" data-mitwirkung>
  {#each BEITRAEGE as b (b.bereich)}
    <dt>{b.bereich}</dt>
    <dd>{b.womit}{#if b.dazu}<br /><span class="klein leise">{b.dazu}</span>{/if}</dd>
  {/each}
  <dt>Quelltext</dt>
  <dd>
    <a href={QUELLTEXT.adresse} target="_blank" rel="noopener">{QUELLTEXT.adresse.replace('https://', '')}</a>, {QUELLTEXT.lizenz}
    <br /><span class="klein leise">{QUELLTEXT.ausnahme}</span>
  </dd>
  {@render lizenz('Schriften', LIZENZEN.schriften)}
  {@render lizenz('Technik', LIZENZEN.technik)}
</dl>

<style>
  .lizenztext {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font: inherit;
    font-weight: 400;
  }
</style>
