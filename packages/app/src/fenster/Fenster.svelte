<!--
  Fenster über der leicht abgedunkelten Bühne im Stil „Zuchtbuch“ (design/grafik/papiertheater-umsetzung.md 5.3).
  Fensterarten (Träger):
  - blatt: Geschäftspapier für Listen, Formulare, Werkzeuge, Einstellungen; schmal als Karteikarte ohne Randlinie
  - pergament: Briefe, Einladungen, Urkunden (BriefFenster setzt amtliche Briefe auf Briefpapier mit Kopf)
  - buch: aufgeschlagenes Buch mit Leineneinband (Steckbrief, Zuchtbuch, Handbuch, Notizbuch, Kataloge)
  Mit `portraet` wird es ein Dialog: links das Porträt der Figur, rechts Text und Antworten. Titel stehen in
  Kapitälchen, außer sie enthalten „ß“.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { kapKlasse } from '../lib/komponenten/kapitaelchen.ts';

  interface Props {
    art?: 'blatt' | 'pergament' | 'buch';
    /** Zusätzliche Klassen am Fenster (z. B. Briefpapier `amtlich`). */
    klasse?: string;
    titel: string;
    untertitel?: string;
    breite?: 'schmal' | 'mittel' | 'breit' | 'voll';
    portraet?: Snippet;
    /** Gedruckter Briefkopf über dem Titel (amtliches Briefpapier). */
    briefkopf?: Snippet;
    fuss?: Snippet;
    children: Snippet;
    onschliessen: () => void;
  }

  let { art = 'blatt', klasse = '', titel, untertitel, breite = 'mittel', portraet, briefkopf, fuss, children, onschliessen }: Props = $props();
  const id = `fenster-${Math.random().toString(36).slice(2, 9)}`;
</script>

<div class="fenster {art} {breite} {klasse}" role="dialog" aria-modal="true" aria-labelledby="{id}-titel">
  <header class="fenster-kopf">
    {#if briefkopf}<div class="briefkopf">{@render briefkopf()}</div>{/if}
    <h2 id="{id}-titel" class={kapKlasse(titel)} tabindex="-1" data-fenstertitel>{titel}</h2>
    {#if untertitel}<p class="untertitel">{untertitel}</p>{/if}
    <button type="button" class="schliessen" aria-label="Schließen (Esc)" title="Schließen (Esc)" onclick={onschliessen}><span aria-hidden="true">×</span></button>
  </header>
  <div class="fenster-koerper" class:mit-portraet={portraet !== undefined}>
    {#if portraet}<aside class="portraet-spalte">{@render portraet()}</aside>{/if}
    <div class="fenster-inhalt">{@render children()}</div>
  </div>
  {#if fuss}<footer class="fenster-fuss">{@render fuss()}</footer>{/if}
</div>
