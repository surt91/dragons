<!--
  Laufendes Zielschießen: feste Simulationsschritte (logik.ts), Zeichnen per Canvas 2D (zeichnen.ts), Eingaben über
  Tastatur (Pfeile zielen, Umschalt fein, Leertaste halten zum Laden), Maus/Touch (zeigen zielt, gedrückt halten lädt)
  und einen Knopf zum Laden. Escape pausiert.
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { DISZIPLIN_NAMEN } from '@drachen/kern';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert } from '../../lib/einstellungen.svelte.ts';
  import { Spielschleife, canvasAnpassen } from '../spielschleife.ts';
  import type { MinispielErgebnis, Testmodus } from '../typen.ts';
  import {
    BREITE, HOEHE, type Eingabe, type Referenz, type Schuetze, type Stand, ZIELSCHIESSEN_SPIEL, type Zustand, erzeugeSchuetze, punkte,
    restzeit, schritt, startZustand, werteAus, BAHN_REGEL,
  } from './logik.ts';
  import { ZIEL_KULISSE } from './kulisse.ts';
  import { type Schuetzenfigur, zeichneZielschiessen } from './zeichnen.ts';
  import { windText } from './texte.ts';
  import { formatEins } from '../../lib/texte.ts';

  interface Props {
    stand: Stand;
    referenz: Referenz;
    figur: Schuetzenfigur | null;
    seed: number;
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let { stand, referenz, figur, seed, testmodus, haltBei, onfertig }: Props = $props();
  const k = $derived(ZIEL_KULISSE[stand.aufgabe.bahn]);
  const zeitJeZiel = $derived(BAHN_REGEL[stand.aufgabe.bahn].zeitJeZiel);

  const COUNTDOWN = 1.5;

  let canvas = $state<HTMLCanvasElement | null>(null);
  let wurzel = $state<HTMLDivElement | null>(null);
  let pausiert = $state(false);
  let ansage = $state('');
  let anzeige = $state({ ziel: 1, punkte: 0, treffer: 0, ladung: 0, voll: false, rest: 1, phase: 'schwenk' as Zustand['phase'] });

  let z: Zustand = untrack(() => startZustand(stand));
  const schuetze: Schuetze | null = untrack(() => (testmodus ? erzeugeSchuetze(testmodus, stand, seed) : null));
  const tasten = { links: false, rechts: false, hoch: false, runter: false, fein: false, laden: false };
  let knopfLaden = false;
  let zeigerLaden = false;
  let zeiger: [number, number] | null = null;
  let banner: { text: string; bis: number } | null = null;
  let fertigSeit: number | null = null;
  let gemeldet = false;
  let schleife: Spielschleife;

  function eingabe(): Eingabe {
    if (schuetze) return schuetze(z);
    return {
      zeigerX: zeiger?.[0] ?? null, zeigerY: zeiger?.[1] ?? null,
      dx: (tasten.rechts ? 1 : 0) - (tasten.links ? 1 : 0), dy: (tasten.runter ? 1 : 0) - (tasten.hoch ? 1 : 0),
      fein: tasten.fein, laden: tasten.laden || knopfLaden || zeigerLaden,
    };
  }

  /** Ansage und Banner nach einem Ereignis (neuer Schuss, Verpuffen). */
  function melden(vorher: Zustand, spielzeit: number): void {
    if (z.verpufft > vorher.verpufft) {
      banner = { text: 'Verpufft!', bis: spielzeit + 1.2 };
      ansage = 'Die Ladung ist verpufft. Loslassen und neu laden.';
    }
    if (z.phase === 'treffer' && vorher.phase === 'flug') {
      const s = z.schuesse.at(-1)!;
      const text = s.zersprungen ? 'Zersprungen!' : s.art === 'treffer' ? (BAHN_REGEL[stand.aufgabe.bahn].wertung === 'krug' ? 'Nur ein Sprung' : `Treffer – ${ring(s.abstand)}`) : 'Daneben';
      banner = { text, bis: spielzeit + ZIELSCHIESSEN_SPIEL.trefferZeit };
      ansage = `${k.ziel} ${s.ziel + 1}: ${text}.`;
    }
    if (z.schuesse.length > vorher.schuesse.length && z.schuesse.at(-1)!.art === 'zeit') {
      banner = { text: 'Zeit um', bis: spielzeit + 1.2 };
      ansage = `${k.ziel} ${z.schuesse.at(-1)!.ziel + 1}: Die Zeit ist um.`;
    }
    if (z.phase === 'zielen' && vorher.phase === 'schwenk') ansage = `${k.ziel} ${z.ziel + 1} von ${stand.aufgabe.ziele.length}.`;
  }

  /** Ring der Scheibe aus dem Abstand zur Mitte: 10 innen bis 1 außen. */
  const ring = (abstand: number): string => `Ring ${Math.max(1, Math.min(10, 10 - Math.floor(abstand * 10)))}`;

  function bild(spielzeit: number): void {
    const zeit = spielzeit - COUNTDOWN;
    let schritte = 0;
    while (z.phase !== 'fertig' && z.t + ZIELSCHIESSEN_SPIEL.dt <= zeit && schritte < 600) {
      const vorher = z;
      z = schritt(stand, z, eingabe());
      melden(vorher, spielzeit);
      schritte++;
    }
    if (z.phase === 'fertig' && fertigSeit === null) {
      fertigSeit = spielzeit;
      banner = { text: 'Geschafft!', bis: Infinity };
      ansage = 'Alle Schüsse abgegeben.';
    }
    anzeige = {
      ziel: Math.min(stand.aufgabe.ziele.length, z.ziel + 1),
      punkte: punkte(z),
      treffer: z.schuesse.filter((x) => x.art === 'treffer').length,
      ladung: z.ladung,
      voll: z.vollSeit !== null,
      rest: z.phase === 'fertig' ? 0 : restzeit(stand, z) / zeitJeZiel,
      phase: z.phase,
    };
    if (banner && spielzeit > banner.bis) banner = null;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        zeichneZielschiessen(ctx, canvasAnpassen(canvas, BREITE), {
          stand, zustand: z, zeit, figur, bewegung: !bewegungReduziert(), banner: zeit < 0 ? 'Bereit …' : (banner?.text ?? null),
        });
      }
    }
    if (fertigSeit !== null && spielzeit - fertigSeit > 1 && !gemeldet) {
      gemeldet = true;
      schleife.stoppen();
      const a = werteAus(stand, z, referenz);
      onfertig({ p: a.p, assistenz: false, dauer: z.t, teilwerte: a.teilwerte });
    }
  }

  function pauseUmschalten(): void {
    if (gemeldet) return;
    if (schleife.pausiert) {
      schleife.fortsetzen();
      pausiert = false;
      wurzel?.focus({ preventScroll: true });
    } else {
      schleife.pausieren();
      pausiert = true;
    }
  }

  function taste(e: KeyboardEvent, gedrueckt: boolean): void {
    const t = e.key;
    if (gedrueckt && (t === 'Escape' || t === 'p' || t === 'P')) {
      e.preventDefault();
      if (!e.repeat) pauseUmschalten();
      return;
    }
    if (t === 'ArrowLeft' || t === 'a' || t === 'A') tasten.links = gedrueckt;
    else if (t === 'ArrowRight' || t === 'd' || t === 'D') tasten.rechts = gedrueckt;
    else if (t === 'ArrowUp' || t === 'w' || t === 'W') tasten.hoch = gedrueckt;
    else if (t === 'ArrowDown' || t === 's' || t === 'S') tasten.runter = gedrueckt;
    else if (t === 'Shift') tasten.fein = gedrueckt;
    else if (t === ' ' || t === 'Enter') tasten.laden = gedrueckt;
    else return;
    // Tasten übernehmen das Zielen wieder vom Zeiger
    if (gedrueckt && t !== ' ' && t !== 'Enter' && t !== 'Shift') zeiger = null;
    e.preventDefault();
  }

  /** Zeigerposition → logische Pixel. */
  function weltPunkt(e: PointerEvent): [number, number] {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * BREITE, ((e.clientY - r.top) / r.height) * HOEHE];
  }

  function loesen(): void {
    tasten.links = tasten.rechts = tasten.hoch = tasten.runter = tasten.fein = tasten.laden = false;
    knopfLaden = zeigerLaden = false;
  }

  onMount(() => {
    schleife = new Spielschleife(bild, haltBei !== undefined ? haltBei + COUNTDOWN : undefined);
    schleife.starten();
    wurzel?.focus({ preventScroll: true });
    const sichtbarkeit = (): void => {
      if (document.hidden && !schleife.pausiert) pauseUmschalten();
    };
    document.addEventListener('visibilitychange', sichtbarkeit);
    window.addEventListener('blur', loesen);
    return () => {
      schleife.stoppen();
      document.removeEventListener('visibilitychange', sichtbarkeit);
      window.removeEventListener('blur', loesen);
    };
  });

  const breite = (x: number): string => `${(Math.max(0, Math.min(1, x)) * 100).toFixed(1)}%`;
</script>

<!-- Spielfläche: nimmt Tastatureingaben entgegen (role=application). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  class="zielschiessen"
  bind:this={wurzel}
  tabindex="0"
  role="application"
  aria-roledescription="Minispiel"
  aria-label="{DISZIPLIN_NAMEN.zielschiessen}. Pfeiltasten zielen, Umschalt zielt fein, Leertaste halten lädt, loslassen schießt, Escape pausiert."
  data-minispiel="zielschiessen"
  data-phase={anzeige.phase}
  onkeydown={(e) => taste(e, true)}
  onkeyup={(e) => taste(e, false)}
  onfocusout={(e) => {
    if (!wurzel?.contains(e.relatedTarget as Node | null)) loesen();
  }}
>
  <div class="anzeigen">
    <div class="ladung">
      <span class="anzeigename"><Piktogramm name="blitz" /> Ladung</span>
      <span class="ladebalken" class:voll={anzeige.voll}><span class="fuellung" style:width={breite(anzeige.ladung)}></span></span>
    </div>
    <div class="werte ziffern">
      <span class="abzeichen"><Piktogramm name="zielscheibe" /> {k.ziel} {anzeige.ziel} von {stand.aufgabe.ziele.length}</span>
      <span class="abzeichen moos"><Piktogramm name="haken" /> {anzeige.treffer} Treffer · {formatEins(anzeige.punkte)} Punkte</span>
      <span class="abzeichen"><Piktogramm name="wind" /> {windText(stand.aufgabe.wind)}</span>
    </div>
  </div>
  <div class="zeit">
    <Piktogramm name="uhr" titel="Zeit für dieses Ziel" />
    <span class="sand" class:knapp={anzeige.rest < 0.25}><span style:width={breite(anzeige.rest)}></span></span>
    <button class="knopf leise klein" type="button" onclick={pauseUmschalten} aria-pressed={pausiert}>
      <Piktogramm name={pausiert ? 'start' : 'pause'} />
      {pausiert ? 'Weiter' : 'Pause'}
    </button>
  </div>

  <div class="buehne">
    <p class="unsichtbar">Bild: {k.bild}</p>
    <canvas
      bind:this={canvas}
      aria-hidden="true"
      onpointermove={(e) => (zeiger = weltPunkt(e))}
      onpointerdown={(e) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        zeiger = weltPunkt(e);
        zeigerLaden = true;
      }}
      onpointerup={() => (zeigerLaden = false)}
      onpointercancel={() => (zeigerLaden = false)}
    ></canvas>
    {#if pausiert}
      <div class="pause">
        <p><strong>Pausiert</strong></p>
        <button class="knopf" type="button" onclick={pauseUmschalten}><Piktogramm name="start" /> Weiter</button>
      </div>
    {/if}
  </div>

  <div class="steuerung">
    <button
      type="button"
      class="knopf gross laden"
      tabindex="-1"
      onpointerdown={(e) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        knopfLaden = true;
      }}
      onpointerup={() => (knopfLaden = false)}
      onpointercancel={() => (knopfLaden = false)}
      onlostpointercapture={() => (knopfLaden = false)}
    >
      <Piktogramm name="blitz" /> Halten zum Laden
    </button>
    <p class="klein leise tipp">
      Zielen mit der Maus oder <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> (<kbd>Umschalt</kbd> fein) · <kbd>Leertaste</kbd> oder Maustaste halten lädt, loslassen schießt
    </p>
  </div>

  <div class="unsichtbar" aria-live="polite">{ansage}</div>
</div>

<style>
  .zielschiessen {
    display: grid;
    gap: var(--a2);
    padding: var(--a3);
    border-radius: var(--rund-gross);
    background: var(--pergament);
    border: var(--rand);
    box-shadow: var(--schatten);
  }
  .zielschiessen:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 3px;
  }
  .anzeigen {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3);
    align-items: center;
    justify-content: space-between;
  }
  .ladung {
    display: flex;
    align-items: center;
    gap: var(--a2);
    flex: 1 1 14rem;
    font-weight: 650;
  }
  .anzeigename {
    display: inline-flex;
    gap: 0.3em;
    align-items: center;
  }
  .ladebalken {
    position: relative;
    flex: 1;
    height: 1rem;
    border-radius: 999px;
    border: 1px solid rgb(90 62 30 / 0.5);
    background: rgb(255 255 255 / 0.6);
    overflow: hidden;
  }
  .ladebalken.voll {
    border: 2px solid var(--glut-tief);
  }
  .fuellung {
    position: absolute;
    inset: 0 auto 0 0;
    background: linear-gradient(90deg, var(--gold), var(--glut));
  }
  .werte {
    display: flex;
    gap: var(--a2);
    flex-wrap: wrap;
  }
  .zeit {
    display: flex;
    align-items: center;
    gap: var(--a2);
  }
  .sand {
    flex: 1;
    height: 0.5rem;
    border-radius: 999px;
    background: rgb(90 62 30 / 0.15);
    overflow: hidden;
  }
  .sand span {
    display: block;
    height: 100%;
    background: var(--moos);
  }
  .sand.knapp span {
    background: var(--fehler);
  }
  .buehne {
    position: relative;
    width: min(100%, max(30rem, calc((100svh - 26rem) * 16 / 9)));
    justify-self: center;
  }
  canvas {
    width: 100%;
    aspect-ratio: 960 / 540;
    border-radius: var(--rund);
    border: 2px solid rgb(90 62 30 / 0.45);
    background: #ecdfc4;
    touch-action: none;
    cursor: var(--zeiger-ziel);
  }
  .pause {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: var(--a3);
    background: rgb(245 236 217 / 0.85);
    border-radius: var(--rund);
    font-size: var(--groesse-gross);
  }
  .steuerung {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3);
    align-items: center;
  }
  .steuerung button {
    touch-action: none;
    user-select: none;
  }
  .laden {
    flex: 0 1 16rem;
  }
  .tipp {
    margin: 0;
    flex: 1 1 20rem;
  }
</style>
