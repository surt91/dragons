<!--
  Fenster über der leicht abgedunkelten Bühne im Stil „Zuchtbuch“ (design/grafik/papiertheater-umsetzung.md 5.3).
  Fensterarten (Träger):
  - blatt: Geschäftspapier für Listen, Formulare, Werkzeuge, Einstellungen; schmal als Karteikarte ohne Randlinie
  - pergament: Briefe, Einladungen, Urkunden (BriefFenster setzt amtliche Briefe auf Briefpapier mit Kopf)
  - buch: aufgeschlagenes Buch mit Leineneinband (Steckbrief, Zuchtbuch, Handbuch, Notizbuch, Kataloge)
  Mit `portraet` wird es ein Dialog: links das Porträt der Figur, rechts Text und Antworten. Titel stehen in
  Kapitälchen, außer sie enthalten „ß“. Scrollt der Inhalt, zeigt der Körper das an: kräftigere Bildlaufleiste und ein
  Verblassen an der Kante, hinter der es weitergeht (keine halb angeschnittene Zeile ohne Hinweis).
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { kapKlasse } from '../lib/komponenten/kapitaelchen.ts';
  import { schnittkante } from '../lib/komponenten/schnittkante.ts';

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

  // Scrollzustand des Körpers. Läuft der Inhalt unten weiter, endet der Körper über der ersten Zeile, die sonst halb
  // angeschnitten wäre (Abstand `rest` darunter bleibt leeres Papier), und unter ihm steht „weiter unten ▾“.
  // Beim Scrollen bleibt die Höhe stehen, damit das Fenster nicht springt; neu gemessen wird bei Größenänderungen.
  let koerper = $state<HTMLElement | null>(null);
  let mehrOben = $state(false);
  let mehrUnten = $state(false);
  let ueberlauf = $state(false);
  let rest = $state(0);
  let hinweis = $state<HTMLElement | null>(null);
  let geplant = 0;
  let neuSchneiden = false;
  function messen(schneiden = true): void {
    neuSchneiden ||= schneiden;
    if (!koerper || geplant) return;
    geplant = requestAnimationFrame(() => {
      geplant = 0;
      const k = koerper;
      if (!k) return;
      if (neuSchneiden) {
        neuSchneiden = false;
        const streifen = ueberlauf ? (hinweis?.offsetHeight ?? 0) : 0;
        // Höhe, die der Körper ohne Schnitt und ohne Hinweis hätte
        const voll = k.clientHeight + rest + streifen;
        ueberlauf = k.scrollHeight > voll + 2;
        if (!ueberlauf) rest = 0;
        else {
          const hinweisHoehe = 1.5 * parseFloat(getComputedStyle(document.documentElement).fontSize);
          const innenOben = k.getBoundingClientRect().top + k.clientTop;
          const grenze = innenOben + voll - hinweisHoehe;
          rest = Math.max(0, Math.round(grenze - schnittkante(k, grenze)));
        }
      }
      mehrOben = k.scrollTop > 2;
      mehrUnten = k.scrollTop + k.clientHeight < k.scrollHeight - 2;
    });
  }
  $effect(() => {
    const k = koerper;
    if (!k) return;
    messen();
    const beob = new ResizeObserver(() => messen());
    beob.observe(k);
    for (const kind of k.children) beob.observe(kind);
    const inhalt = k.querySelector('.fenster-inhalt');
    const mut = inhalt ? new MutationObserver(() => messen()) : null;
    if (inhalt) mut!.observe(inhalt, { childList: true, subtree: true });
    // nachgeladene Bilder und Schriften verschieben Zeilen, ohne dass sich die Größe des Körpers ändert
    const geladen = (): void => messen();
    k.addEventListener('load', geladen, true);
    void document.fonts?.ready.then(geladen);
    return () => {
      cancelAnimationFrame(geplant);
      geplant = 0;
      beob.disconnect();
      mut?.disconnect();
      k.removeEventListener('load', geladen, true);
    };
  });
</script>

<div class="fenster {art} {breite} {klasse}" role="dialog" aria-modal="true" aria-labelledby="{id}-titel">
  <header class="fenster-kopf">
    {#if briefkopf}<div class="briefkopf">{@render briefkopf()}</div>{/if}
    <h2 id="{id}-titel" class={kapKlasse(titel)} tabindex="-1" data-fenstertitel>{titel}</h2>
    {#if untertitel}<p class="untertitel">{untertitel}</p>{/if}
    <button type="button" class="schliessen" aria-label="Schließen (Esc)" title="Schließen (Esc)" onclick={onschliessen}><span aria-hidden="true">×</span></button>
  </header>
  <div class="fenster-koerper" class:mit-portraet={portraet !== undefined} class:mehr-oben={mehrOben} class:mehr-unten={mehrUnten} style:margin-bottom={rest ? `${rest}px` : undefined} bind:this={koerper} onscroll={() => messen(false)}>
    {#if portraet}<aside class="portraet-spalte">{@render portraet()}</aside>{/if}
    <div class="fenster-inhalt">{@render children()}</div>
  </div>
  {#if ueberlauf}<div class="mehr-hinweis" class:sichtbar={mehrUnten} aria-hidden="true" bind:this={hinweis}>weiter unten ▾</div>{/if}
  {#if fuss}<footer class="fenster-fuss">{@render fuss()}</footer>{/if}
</div>
