<!--
  Fenster über der leicht abgedunkelten Bühne im Stil „Zuchtbuch“ (design/grafik/papiertheater-umsetzung.md 5.3).
  Fensterarten (Träger):
  - blatt: Geschäftspapier für Listen, Formulare, Werkzeuge, Einstellungen; schmal als Karteikarte ohne Randlinie
  - pergament: Briefe, Einladungen, Urkunden (BriefFenster setzt amtliche Briefe auf Briefpapier mit Kopf)
  - buch: aufgeschlagenes Buch mit Leineneinband (Steckbrief, Zuchtbuch, Handbuch, Notizbuch, Kataloge)
  Mit `portraet` wird es ein Dialog: links das Porträt der Figur, rechts Text und Antworten. Titel stehen in
  Kapitälchen, außer sie enthalten „ß“. Scrollt der Inhalt, zeigt der Körper das an: kräftigere Bildlaufleiste und
  „weiter unten ▾“; die Sicht endet über einer ganzen Zeile, im Buch je Seite, mit `schnitt="spalten"` je markierter
  Spalte (`data-schnittspalte`, schnittkante.ts).
  `onschliessen` meldet das Fenster beim Aufbau an (`oberflaeche.meldeSchliessweg`): Schließkreuz, Esc und Klick daneben
  gehen alle über `oberflaeche.schliesseOberstes` und tun deshalb dasselbe. Hat das Fenster einen ungespeicherten Entwurf
  (`oberflaeche.meldeEntwurf`), steht dann statt des Fußes die Frage „Entwurf verwerfen?“, der Rest ruht. Haken: `data-entwurf-frage`.
-->
<script lang="ts">
  import { onMount, tick, type Snippet } from 'svelte';
  import Rueckfrage from '../lib/komponenten/Rueckfrage.svelte';
  import { kapKlasse } from '../lib/komponenten/kapitaelchen.ts';
  import { ABDECKEN, SCHNITT_LEER, type Schnittart, type Schnittzustand, schnittBeobachten } from '../lib/komponenten/schnittkante.ts';
  import { fensterSchluessel } from '../lib/fenster.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';

  type Fensterart = 'blatt' | 'pergament' | 'buch';
  /** Wie der Körper je Fensterart schneidet: Das Buch hat zwei Seiten (schnittkante.ts) */
  const SCHNITT = { blatt: 'spalte', pergament: 'spalte', buch: 'buch' } as const satisfies Record<Fensterart, Schnittart>;

  interface Props {
    art?: Fensterart;
    /** Zusätzliche Klassen am Fenster (z. B. Briefpapier `amtlich`). */
    klasse?: string;
    titel: string;
    untertitel?: string;
    breite?: 'schmal' | 'mittel' | 'breit' | 'voll';
    /** Anders schneiden als die Fensterart: `spalten`, wenn der Inhalt Spalten nebeneinander hat (`data-schnittspalte`) */
    schnitt?: Schnittart;
    portraet?: Snippet;
    /** Der Inhalt füllt gerade den ganzen Bildschirm (laufendes Minispiel, ADR 0058): Vom Rahmen bleibt nur das Schließkreuz. */
    fuellend?: boolean;
    /** Gedruckter Briefkopf über dem Titel (amtliches Briefpapier). */
    briefkopf?: Snippet;
    /** Knöpfe neben dem Titel (Steckbrief: zum vorigen und nächsten Drachen). */
    titelknoepfe?: Snippet;
    fuss?: Snippet;
    children: Snippet;
    /** Was beim Schließen geschieht, gleich auf welchem Weg (×, Esc, Klick daneben). */
    onschliessen: () => void;
  }

  let { art = 'blatt', klasse = '', titel, untertitel, breite = 'mittel', schnitt: schnittWahl, fuellend = false, portraet, briefkopf, titelknoepfe, fuss, children, onschliessen }: Props = $props();
  const id = `fenster-${Math.random().toString(36).slice(2, 9)}`;

  onMount(() => oberflaeche.meldeSchliessweg(() => onschliessen()));
  $effect(() => {
    if (fuellend) return oberflaeche.meldeFuellend();
  });

  // Die Frage „Entwurf verwerfen?“ gehört dem obersten Fenster; der Fokus liegt auf dem ungefährlichen Knopf und kehrt danach zurück
  const eigener = oberflaeche.oben ? fensterSchluessel(oberflaeche.oben) : null;
  const frage = $derived(oberflaeche.oben && fensterSchluessel(oberflaeche.oben) === eigener ? oberflaeche.verwerfenFrage : null);
  const gefragt = $derived(frage !== null);
  let fensterEl = $state<HTMLElement | null>(null);
  let sicherer = $state<HTMLButtonElement | null>(null);
  $effect.pre(() => {
    if (!gefragt) return;
    const vorher = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    void tick().then(() => sicherer?.focus());
    return () => {
      void tick().then(() => {
        const ziel = vorher?.isConnected && fensterEl?.contains(vorher) ? vorher : fensterEl?.querySelector<HTMLElement>('[data-fenstertitel]');
        ziel?.focus({ preventScroll: true });
      });
    };
  });

  // Scrollzustand des Körpers: Läuft der Inhalt unten weiter, endet die Sicht über einer ganzen Zeile (im Buch je
  // Spalte unter einer Abdeckung), darunter steht „weiter unten ▾“ (schnittkante.ts)
  const schnitt = $derived(schnittWahl ?? SCHNITT[art]);
  let koerper = $state<HTMLElement | null>(null);
  let zustand = $state<Schnittzustand>(SCHNITT_LEER);
  $effect(() => {
    const k = koerper;
    if (!k) return;
    return schnittBeobachten(k, (z) => (zustand = z), schnitt);
  });
</script>

<div class="fenster {art} {breite} {klasse}" data-fensterart={art} role="dialog" aria-modal="true" aria-labelledby="{id}-titel" bind:this={fensterEl}>
  <header class="fenster-kopf" inert={gefragt}>
    {#if briefkopf}<div class="briefkopf">{@render briefkopf()}</div>{/if}
    <h2 id="{id}-titel" class={[kapKlasse(titel), fuellend && 'unsichtbar']} tabindex="-1" data-fenstertitel>{titel}</h2>
    {#if titelknoepfe}<div class="titelknoepfe">{@render titelknoepfe()}</div>{/if}
    {#if untertitel}<p class="untertitel" class:unsichtbar={fuellend}>{untertitel}</p>{/if}
    <button type="button" class="schliessen" aria-label="Schließen (Esc)" title="Schließen (Esc)" onclick={() => oberflaeche.schliesseOberstes()}><span aria-hidden="true">×</span></button>
  </header>
  <div class="fenster-koerper" class:mit-portraet={portraet !== undefined} class:mehr-oben={zustand.mehrOben} class:mehr-unten={zustand.mehrUnten} style:margin-bottom={zustand.rest ? `${zustand.rest}px` : undefined} data-schnitt={schnitt} inert={gefragt} bind:this={koerper}>
    {#if portraet}<aside class="portraet-spalte">{@render portraet()}</aside>{/if}
    <div class="fenster-inhalt" data-fensterinhalt>{@render children()}</div>
    {#if ABDECKEN[schnitt]}
      <div class="schnitt-abdeckung" aria-hidden="true" data-schnittabdeckung>
        {#each zustand.abdeckung as d, i (i)}
          <span style:left="{d.links}px" style:width="{d.breite}px" style:height="{d.hoehe}px"></span>
        {/each}
      </div>
    {/if}
  </div>
  {#if zustand.ueberlauf}<div class="mehr-hinweis" class:sichtbar={zustand.mehrUnten} data-mehr-hinweis={zustand.mehrUnten ? 'sichtbar' : 'verborgen'} aria-hidden="true">weiter unten ▾</div>{/if}
  {#if frage !== null}
    <div data-entwurf-frage>
      <Rueckfrage frage="Entwurf verwerfen?" text={frage}>
        <button class="knopf moos" type="button" onclick={() => oberflaeche.verwerfeEntwurf()}>Verwerfen</button>
        <button class="knopf leise" type="button" bind:this={sicherer} onclick={() => oberflaeche.behalteEntwurf()}>Weiter bearbeiten</button>
      </Rueckfrage>
    </div>
  {:else if fuss}<footer class="fenster-fuss">{@render fuss()}</footer>{/if}
</div>
