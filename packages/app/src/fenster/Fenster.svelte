<!--
  Fenster über der leicht abgedunkelten Bühne im Stil „Zuchtbuch“ (design/grafik/papiertheater-umsetzung.md 5.3).
  Fensterarten (Träger):
  - blatt: Geschäftspapier für Listen, Formulare, Werkzeuge, Einstellungen; schmal als Karteikarte ohne Randlinie
  - pergament: Briefe, Einladungen, Urkunden (BriefFenster setzt amtliche Briefe auf Briefpapier mit Kopf)
  - buch: aufgeschlagenes Buch mit Leineneinband (Steckbrief, Zuchtbuch, Handbuch, Notizbuch, Kataloge)
  Mit `portraet` wird es ein Dialog: links das Porträt der Figur, rechts Text und Antworten. Titel stehen in
  Kapitälchen, außer sie enthalten „ß“. Scrollt der Inhalt, zeigt der Körper das an: kräftigere Bildlaufleiste und
  „weiter unten ▾“; unten blendet er ins Papier aus (Schnittrand.svelte).
  `onschliessen` meldet das Fenster beim Aufbau an (`oberflaeche.meldeSchliessweg`): Schließkreuz, Esc und Klick daneben
  gehen alle über `oberflaeche.schliesseOberstes` und tun deshalb dasselbe. Hat das Fenster einen ungespeicherten Entwurf
  (`oberflaeche.meldeEntwurf`), steht dann statt des Fußes die Frage „Entwurf verwerfen?“, der Rest ruht. Haken: `data-entwurf-frage`.
  Hat der Inhalt Sprachaufnahmen (`aufnahmen`), liest das Fenster sie vor; der Knopf im Kopf schaltet das Vorlesen
  dauerhaft um (`einstellungen.stimmen`), nicht nur hier. Haken: `data-stimmknopf` (an, aus).
-->
<script lang="ts">
  import { onMount, tick, type Snippet } from 'svelte';
  import Rueckfrage from '../lib/komponenten/Rueckfrage.svelte';
  import { kapKlasse } from '../lib/komponenten/kapitaelchen.ts';
  import { BILDLAUF_LEER, type Bildlauf, bildlaufBeobachten } from '../lib/komponenten/bildlauf.ts';
  import Schnittrand from '../lib/komponenten/Schnittrand.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { einstellungen } from '../lib/einstellungen.svelte.ts';
  import { fensterSchluessel } from '../lib/fenster.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { vorleser } from '../lib/vorleser.ts';

  type Fensterart = 'blatt' | 'pergament' | 'buch';

  interface Props {
    art?: Fensterart;
    /** Zusätzliche Klassen am Fenster (z. B. Briefpapier `amtlich`). */
    klasse?: string;
    titel: string;
    untertitel?: string;
    breite?: 'schmal' | 'mittel' | 'breit' | 'voll';
    portraet?: Snippet;
    /** Der Inhalt füllt gerade den ganzen Bildschirm (laufendes Minispiel, ADR 0058): Vom Rahmen bleibt nur das Schließkreuz. */
    fuellend?: boolean;
    /** Gedruckter Briefkopf über dem Titel (amtliches Briefpapier). */
    briefkopf?: Snippet;
    /** Knöpfe neben dem Titel (Steckbrief: zum vorigen und nächsten Drachen). */
    titelknoepfe?: Snippet;
    /** Sprachaufnahmen des Inhalts: Das Fenster liest sie beim Öffnen vor und zeigt den Knopf zum Stummschalten. */
    aufnahmen?: readonly string[];
    fuss?: Snippet;
    children: Snippet;
    /** Was beim Schließen geschieht, gleich auf welchem Weg (×, Esc, Klick daneben). */
    onschliessen: () => void;
  }

  let { art = 'blatt', klasse = '', titel, untertitel, breite = 'mittel', fuellend = false, portraet, briefkopf, titelknoepfe, aufnahmen = [], fuss, children, onschliessen }: Props = $props();
  const id = `fenster-${Math.random().toString(36).slice(2, 9)}`;

  onMount(() => oberflaeche.meldeSchliessweg(() => onschliessen()));
  $effect(() => {
    if (fuellend) return oberflaeche.meldeFuellend();
  });

  // Die Frage „Entwurf verwerfen?“ gehört dem obersten Fenster; der Fokus liegt auf dem ungefährlichen Knopf und kehrt danach zurück
  const eigener = oberflaeche.oben ? fensterSchluessel(oberflaeche.oben) : null;
  /** Liegt dieses Fenster oben? Darunter steht es verborgen weiter (`oberflaeche.aufgebaut`). */
  const liegtOben = $derived(oberflaeche.oben !== undefined && fensterSchluessel(oberflaeche.oben) === eigener);
  const frage = $derived(liegtOben ? oberflaeche.verwerfenFrage : null);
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

  // Vorlesen beim Öffnen und sobald etwas Neues dasteht (vorleser.ts, ADR 0059); ein Fenster darüber bricht es ab
  const oeffnung: object = oberflaeche.oben ?? {};
  const zuLesen = $derived(aufnahmen.join(' '));
  $effect(() => {
    if (zuLesen === '' || !liegtOben) return;
    if (einstellungen.stimmen) return vorleser.lies(zuLesen.split(' '), oeffnung);
    vorleser.vergiss(oeffnung);
  });

  // Bildlauf des Körpers: ob oben und unten noch Inhalt folgt (bildlauf.ts, Schnittrand.svelte)
  let koerper = $state<HTMLElement | null>(null);
  let bildlauf = $state<Bildlauf>(BILDLAUF_LEER);
  $effect(() => {
    const k = koerper;
    if (!k) return;
    return bildlaufBeobachten(k, (b) => (bildlauf = b));
  });
</script>

<div class="fenster {art} {breite} {klasse}" data-fensterart={art} role="dialog" aria-modal="true" aria-labelledby="{id}-titel" bind:this={fensterEl}>
  <header class="fenster-kopf" inert={gefragt}>
    {#if briefkopf}<div class="briefkopf">{@render briefkopf()}</div>{/if}
    <h2 id="{id}-titel" class={[kapKlasse(titel), fuellend && 'unsichtbar']} tabindex="-1" data-fenstertitel>{titel}</h2>
    {#if titelknoepfe || zuLesen}
      <div class="titelknoepfe">
        {@render titelknoepfe?.()}
        {#if zuLesen}
          {@const hinweis = einstellungen.stimmen ? 'Vorlesen ausschalten' : 'Vorlesen einschalten'}
          <button type="button" class="stimmknopf tippflaeche" aria-label={hinweis} title={hinweis} data-stimmknopf={einstellungen.stimmen ? 'an' : 'aus'} onclick={() => (einstellungen.stimmen = !einstellungen.stimmen)}><Piktogramm name={einstellungen.stimmen ? 'stimme' : 'stumm'} /></button>
        {/if}
      </div>
    {/if}
    {#if untertitel}<p class="untertitel" class:unsichtbar={fuellend}>{untertitel}</p>{/if}
    <button type="button" class="schliessen tippflaeche" aria-label="Schließen (Esc)" title="Schließen (Esc)" onclick={() => oberflaeche.schliesseOberstes()}><span aria-hidden="true">×</span></button>
  </header>
  <div class="fenster-koerper" class:mit-portraet={portraet !== undefined} class:mehr-oben={bildlauf.mehrOben} class:mehr-unten={bildlauf.mehrUnten} data-schnitt inert={gefragt} bind:this={koerper}>
    {#if portraet}<aside class="portraet-spalte">{@render portraet()}</aside>{/if}
    <div class="fenster-inhalt" data-fensterinhalt>{@render children()}</div>
  </div>
  <Schnittrand {bildlauf} />
  {#if frage !== null}
    <div data-entwurf-frage>
      <Rueckfrage frage="Entwurf verwerfen?" text={frage}>
        <button class="knopf moos" type="button" onclick={() => oberflaeche.verwerfeEntwurf()}>Verwerfen</button>
        <button class="knopf leise" type="button" bind:this={sicherer} onclick={() => oberflaeche.behalteEntwurf()}>Weiter bearbeiten</button>
      </Rueckfrage>
    </div>
  {:else if fuss}<footer class="fenster-fuss">{@render fuss()}</footer>{/if}
</div>
