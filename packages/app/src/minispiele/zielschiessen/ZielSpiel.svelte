<!--
  Laufendes Zielschießen: feste Simulationsschritte (`schiessstand` im Kern), Zeichnen per Canvas 2D (zeichnen.ts), Eingaben über
  Tastatur (Pfeile zielen, Umschalt fein, Leertaste halten zum Laden), Maus/Touch (zeigen zielt, gedrückt halten lädt)
  und einen Knopf zum Laden. Escape pausiert.
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { DISZIPLIN_NAMEN, ergebnisText, type Platzierung, platzUnter, schiessstand, SCHIESSSTAND, SCHIESSSTAND_BREITE, SCHIESSSTAND_HOEHE } from '@drachen/kern';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert } from '../../lib/einstellungen.svelte.ts';
  import { Spielschleife, canvasAnpassen } from '../spielschleife.ts';
  import type { MinispielErgebnis, Testmodus } from '../typen.ts';
  import { ZIEL_KULISSE } from './kulisse.ts';
  import { type Meldung, type Schuetzenfigur, zeichneZielschiessen } from './zeichnen.ts';
  import { MELDUNG, schussText, windText } from './texte.ts';

  interface Props {
    stand: schiessstand.Stand;
    /** Die anderen Starter mit ihren Punkten (für „auf Platz …“). */
    feld: readonly Platzierung[];
    figur: Schuetzenfigur | null;
    seed: number;
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let { stand, feld, figur, seed, testmodus, haltBei, onfertig }: Props = $props();
  const k = $derived(ZIEL_KULISSE[stand.aufgabe.bahn]);

  const COUNTDOWN = 1.5;

  let canvas = $state<HTMLCanvasElement | null>(null);
  let wurzel = $state<HTMLDivElement | null>(null);
  let pausiert = $state(false);
  /** Beim Halt (`haltBei`) stehen geblieben: Haken `data-angehalten` für Aufnahmen und Prüfungen. */
  let angehalten = $state(false);
  let ansage = $state('');
  let anzeige = $state({ rest: 1, phase: 'schwenk' as schiessstand.Zustand['phase'], punkte: 0 });

  let z: schiessstand.Zustand = untrack(() => schiessstand.startZustand(stand));
  const schuetze: schiessstand.Schuetze | null = untrack(() => (testmodus ? schiessstand.erzeugeSchuetze(testmodus, stand, seed) : null));
  const tasten = { links: false, rechts: false, hoch: false, runter: false, fein: false, laden: false };
  let knopfLaden = false;
  let zeigerLaden = false;
  let zeiger: [number, number] | null = null;
  let banner: { meldung: Meldung; bis: number } | null = null;
  let fertigSeit: number | null = null;
  let gemeldet = false;
  let schleife: Spielschleife;

  function eingabe(): schiessstand.Eingabe {
    if (schuetze) return schuetze(z);
    return {
      zeigerX: zeiger?.[0] ?? null, zeigerY: zeiger?.[1] ?? null,
      dx: (tasten.rechts ? 1 : 0) - (tasten.links ? 1 : 0), dy: (tasten.runter ? 1 : 0) - (tasten.hoch ? 1 : 0),
      fein: tasten.fein, laden: tasten.laden || knopfLaden || zeigerLaden,
    };
  }

  /** Ansage und Banner nach einem Ereignis (neuer Schuss, Verpuffen). */
  function melden(vorher: schiessstand.Zustand, spielzeit: number): void {
    if (z.verpufft > vorher.verpufft) {
      banner = { meldung: MELDUNG.verpufft, bis: spielzeit + 1.6 };
      ansage = 'Die Ladung ist verpufft. Loslassen und neu laden.';
    }
    const neu = z.schuesse.length > vorher.schuesse.length ? z.schuesse.at(-1)! : null;
    // Ausgang erst beim Einschlag zeigen (der Feuerball fliegt noch), „Zeit um“ sofort
    const ausgang = z.phase === 'treffer' && vorher.phase === 'flug' ? z.schuesse.at(-1)! : neu?.art === 'zeit' ? neu : null;
    if (ausgang) {
      const m = schussText(stand, ausgang);
      banner = { meldung: m, bis: spielzeit + SCHIESSSTAND.trefferZeit };
      ansage = `${k.ziel} ${ausgang.ziel + 1}: ${m.titel.replace(/[.!]$/, '')}.${m.grund ? ` ${m.grund}` : ''}`;
    }
    if (z.phase === 'zielen' && vorher.phase === 'schwenk') ansage = `${k.ziel} ${z.ziel + 1} von ${stand.aufgabe.ziele.length}.`;
  }

  function bild(spielzeit: number): void {
    const zeit = spielzeit - COUNTDOWN;
    let schritte = 0;
    while (z.phase !== 'fertig' && z.t + SCHIESSSTAND.dt <= zeit && schritte < 600) {
      const vorher = z;
      z = schiessstand.schritt(stand, z, eingabe());
      melden(vorher, spielzeit);
      schritte++;
    }
    if (z.phase === 'fertig' && fertigSeit === null) {
      fertigSeit = spielzeit;
      banner = { meldung: { titel: `Geschafft! ${ergebnisText('zielschiessen', schiessstand.punkte(z))}`, grund: null }, bis: Infinity };
      ansage = 'Alle Schüsse abgegeben.';
    }
    anzeige = {
      rest: z.phase === 'fertig' ? 0 : schiessstand.restzeit(stand, z) / schiessstand.zeitFuer(stand, Math.min(z.ziel, stand.lagen.length - 1)),
      phase: z.phase,
      // Gezählt wird beim Einschlag, wie auf dem Schussbrett.
      punkte: schiessstand.punkte({ schuesse: z.phase === 'flug' ? z.schuesse.slice(0, -1) : z.schuesse }),
    };
    if (banner && spielzeit > banner.bis) banner = null;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        zeichneZielschiessen(ctx, canvasAnpassen(canvas, SCHIESSSTAND_BREITE), {
          stand, zustand: z, zeit, figur, bewegung: !bewegungReduziert(), meldung: zeit < 0 ? MELDUNG.bereit : (banner?.meldung ?? null),
        });
      }
    }
    if (fertigSeit !== null && spielzeit - fertigSeit > 1 && !gemeldet) {
      gemeldet = true;
      schleife.stoppen();
      const summe = schiessstand.punkte(z);
      onfertig({
        ausfuehrung: { punkte: summe }, ergebnis: summe, assistenz: false, dauer: z.t,
        teilwerte: {
          treffer: z.schuesse.filter((x) => x.art === 'treffer').length, ziele: stand.aufgabe.ziele.length,
          zersprungen: z.schuesse.filter((x) => x.zersprungen).length, verpufft: z.verpufft,
        },
      });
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

  /** Zeigerposition → logische Pixel (ohne den Rand der Leinwand, wie beim Zeichnen). */
  function weltPunkt(e: PointerEvent): [number, number] {
    const c = e.currentTarget as HTMLElement;
    const r = c.getBoundingClientRect();
    const x = e.clientX - r.left - c.clientLeft, y = e.clientY - r.top - c.clientTop;
    return [(x / c.clientWidth) * SCHIESSSTAND_BREITE, (y / c.clientHeight) * SCHIESSSTAND_HOEHE];
  }

  function loesen(): void {
    tasten.links = tasten.rechts = tasten.hoch = tasten.runter = tasten.fein = tasten.laden = false;
    knopfLaden = zeigerLaden = false;
  }

  onMount(() => {
    schleife = new Spielschleife(bild, haltBei !== undefined ? haltBei + COUNTDOWN : undefined, () => (angehalten = true));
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
  data-angehalten={angehalten ? 'ja' : undefined}
  onkeydown={(e) => taste(e, true)}
  onkeyup={(e) => taste(e, false)}
  onfocusout={(e) => {
    if (!wurzel?.contains(e.relatedTarget as Node | null)) loesen();
  }}
>
  <div class="zeit">
    <Piktogramm name="uhr" titel="Zeit für dieses Ziel" />
    <span class="sand" class:knapp={anzeige.rest < 0.25}><span style:width={breite(anzeige.rest)}></span></span>
    <span class="abzeichen"><Piktogramm name="wind" /> {windText(stand.aufgabe.wind)}</span>
    <span class="abzeichen glut" data-punkte={anzeige.punkte}><Piktogramm name="stern" /> {ergebnisText('zielschiessen', anzeige.punkte)}</span>
    {#if feld.length > 0}<span class="abzeichen see" data-stand-im-feld>jetzt Platz {platzUnter('zielschiessen', anzeige.punkte, feld.map((g) => g.ergebnis))}</span>{/if}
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
    /* Das Fadenkreuz zeigt den Einschlag; ein zweiter Zeiger daneben verwirrt nur. */
    cursor: var(--zeiger-verborgen);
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
