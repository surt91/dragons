<!--
  Laufendes Zielschießen: feste Simulationsschritte (`schiessstand` im Kern), Zeichnen per Canvas 2D (zeichnen.ts), Eingaben über
  Tastatur (Pfeile zielen, Umschalt fein, Leertaste halten zum Laden), Maus/Touch (zeigen zielt, gedrückt halten lädt)
  und einen Knopf zum Laden. Escape pausiert.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import {
    DISZIPLIN_NAMEN, type Platzierung, SCHIESSSTAND, SCHIESSSTAND_BREITE, SCHIESSSTAND_HOEHE, ergebnisText, platzUnter, schiessstand,
  } from '@drachen/kern';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert } from '../../lib/einstellungen.svelte.ts';
  import Spielbuehne from '../Spielbuehne.svelte';
  import { Spielschleife, canvasAnpassen } from '../spielschleife.svelte.ts';
  import type { MinispielErgebnis, Testmodus } from '../typen.ts';
  import { type ZielGestalt, zielBenennung } from './kulisse.ts';
  import { type Meldung, type Schuetzenfigur, zeichneZielschiessen } from './zeichnen.ts';
  import { MELDUNG, schussText, windText } from './texte.ts';
  import type { BildId } from '../../raeume/typen.ts';

  interface Props {
    stand: schiessstand.Stand;
    /** Die anderen Starter mit ihren Punkten (für „auf Platz …“). */
    feld: readonly Platzierung[];
    figur: Schuetzenfigur | null;
    seed: number;
    /** Optionale gemalte 16:9-Kulisse (z. B. Abenteuer-Probe). */
    kulisseBild?: BildId | null;
    /** Ohne Festtags-Wimpelkette über dem oberen Rand (Abenteuer-Proben). */
    ohneWimpel?: boolean;
    /** Wie die Ziele aussehen (Zielbahn oder Dornenranken der Ranken-Probe). */
    gestalt?: ZielGestalt;
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let { stand, feld, figur, seed, kulisseBild = null, ohneWimpel = false, gestalt = 'bahn', testmodus, haltBei, onfertig }: Props = $props();
  const k = $derived(zielBenennung(stand.aufgabe.bahn, gestalt));

  const COUNTDOWN = 1.5;

  let canvas = $state<HTMLCanvasElement | null>(null);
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
  const schleife = new Spielschleife(bild, { vorlauf: COUNTDOWN, haltBei: untrack(() => haltBei) });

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
          stand, zustand: z, zeit, figur, bewegung: !bewegungReduziert(), meldung: zeit < 0 ? MELDUNG.bereit : (banner?.meldung ?? null), kulisseBild, ohneWimpel, gestalt,
        });
      }
    }
    if (fertigSeit !== null && spielzeit - fertigSeit > 1 && !schleife.beendet) {
      schleife.beenden();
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

  function taste(e: KeyboardEvent, gedrueckt: boolean): void {
    const t = e.key;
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

  const breite = (x: number): string => `${(Math.max(0, Math.min(1, x)) * 100).toFixed(1)}%`;
</script>

<!-- Über der Leinwand kein Mauszeiger: Das Fadenkreuz zeigt den Einschlag, ein zweiter Zeiger daneben verwirrt nur. -->

<Spielbuehne
  {schleife}
  minispiel="zielschiessen"
  beschreibung="{DISZIPLIN_NAMEN.zielschiessen}. Pfeiltasten zielen, Umschalt zielt fein, Leertaste halten lädt, loslassen schießt, Escape pausiert."
  bild={k.bild}
  {ansage}
  bind:leinwand={canvas}
  mauszeiger="var(--zeiger-verborgen)"
  format={{ breite: SCHIESSSTAND_BREITE, hoehe: SCHIESSSTAND_HOEHE }}
  zeiger={{
    onpointermove: (e) => (zeiger = weltPunkt(e)),
    onpointerdown: (e) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      zeiger = weltPunkt(e);
      zeigerLaden = true;
    },
    onpointerup: () => (zeigerLaden = false),
    onpointercancel: () => (zeigerLaden = false),
  }}
  ontaste={taste}
  onloesen={loesen}
  data-phase={anzeige.phase}
>
  {#snippet oben(pause)}
    <div class="zeit">
      <Piktogramm name="uhr" titel="Zeit für dieses Ziel" />
      <span class="sand" class:knapp={anzeige.rest < 0.25}><span style:width={breite(anzeige.rest)}></span></span>
      <span class="abzeichen"><Piktogramm name="wind" /> {windText(stand.aufgabe.wind)}</span>
      <span class="abzeichen glut" data-punkte={anzeige.punkte}><Piktogramm name="stern" /> {ergebnisText('zielschiessen', anzeige.punkte)}</span>
      {#if feld.length > 0}<span class="abzeichen see" data-stand-im-feld>jetzt Platz {platzUnter('zielschiessen', anzeige.punkte, feld.map((g) => g.ergebnis))}</span>{/if}
      {@render pause()}
    </div>
  {/snippet}

  {#snippet unten()}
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
  {/snippet}
</Spielbuehne>

<style>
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
