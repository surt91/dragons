<!--
  Fenster über der abgedunkelten Bühne, im Stil der 90er. Rahmenarten:
  - pergament: Dokumente (Steckbrief, Ausbau, Ei)
  - holz: Werkzeuge (Futterplan, Thermometer, Geräte, Minispiele)
  - buch: Zuchtbuch, Lebensbuch, Notizbuch, Ahnengalerie
  - brief: Ereignisse (Bericht über den Zeitraum, Urkunde, Bindungsmoment, Post)
  Mit `portraet` wird es ein Dialog: links das Porträt der Figur, rechts Text und Antworten.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    art?: 'pergament' | 'holz' | 'buch' | 'brief';
    titel: string;
    untertitel?: string;
    breite?: 'schmal' | 'mittel' | 'breit' | 'voll';
    portraet?: Snippet;
    fuss?: Snippet;
    children: Snippet;
    onschliessen: () => void;
  }

  let { art = 'pergament', titel, untertitel, breite = 'mittel', portraet, fuss, children, onschliessen }: Props = $props();
  const id = `fenster-${Math.random().toString(36).slice(2, 9)}`;
</script>

<div class="fenster {art} {breite}" role="dialog" aria-modal="true" aria-labelledby="{id}-titel">
  <header class="fenster-kopf">
    <h2 id="{id}-titel" tabindex="-1" data-fenstertitel>{titel}</h2>
    {#if untertitel}<p class="untertitel">{untertitel}</p>{/if}
    <button type="button" class="schliessen" aria-label="Schließen (Esc)" title="Schließen (Esc)" onclick={onschliessen}>×</button>
  </header>
  <div class="fenster-koerper" class:mit-portraet={portraet !== undefined}>
    {#if portraet}<aside class="portraet-spalte">{@render portraet()}</aside>{/if}
    <div class="fenster-inhalt">{@render children()}</div>
  </div>
  {#if fuss}<footer class="fenster-fuss">{@render fuss()}</footer>{/if}
</div>
