<!--
  Laufendes Rennen: feste Simulationsschritte (logik.ts), Zeichnen per Canvas 2D,
  Eingaben über Tastatur, Maus/Touch (Höhe ziehen) und Knöpfe.
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert } from '../../lib/einstellungen.svelte.ts';
  import { formatSekunden } from '../../lib/format.ts';
  import { Spielschleife, canvasAnpassen } from '../spielschleife.ts';
  import type { MinispielErgebnis, Testmodus } from '../typen.ts';
  import {
    type Fahrwerte,
    type Pilot,
    RENNEN,
    type RennEingabe,
    type RennZustand,
    type Strecke,
    erzeugePilot,
    linienHoehe,
    schritt,
    startZustand,
    rennzeit as rennzeitVon,
    rivaleTempo,
    verpassteTore,
  } from './logik.ts';
  import { type Platzierung, type Rennklasse, ergebnisText, platzUnter } from '@drachen/kern';
  import { BREITE, HOEHE, type Sprite, WELT_MASSSTAB, zeichneRennen } from './zeichnen.ts';
  import { RENN_KULISSE } from './kulisse.ts';
  import { FLUG_START, type FlugAnimation, flugSchritt, schlagTakt } from './flug.ts';

  interface Props {
    strecke: Strecke;
    fahrwerte: Fahrwerte;
    /** Die anderen Starter mit ihrer Rennzeit: Marken auf der Streckenleiste. */
    feld: readonly Platzierung[];
    sprite: Sprite | null;
    rivale: Sprite | null;
    seed: number;
    /** Flug- oder Bodenrennen: Kulisse und Benennung. */
    rennklasse: Rennklasse;
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let { strecke, fahrwerte, feld, sprite, rivale, seed, rennklasse, testmodus, haltBei, onfertig }: Props = $props();
  const k = $derived(RENN_KULISSE[rennklasse]);

  const COUNTDOWN = 3;

  let canvas = $state<HTMLCanvasElement | null>(null);
  let wurzel = $state<HTMLDivElement | null>(null);
  let pausiert = $state(false);
  /** Beim Halt (`haltBei`) stehen geblieben: Haken `data-angehalten` für Aufnahmen und Prüfungen. */
  let angehalten = $state(false);
  let ansage = $state('');

  // Anzeige (reaktiv, aus dem Simulationszustand abgeleitet)
  let anzeige = $state({
    zeit: 0, uhr: 0, energie: 1, tempo: 1, fortschritt: 0, tore: 0, verpasst: 0,
    sprint: false, windschatten: false, thermik: false, erschoepft: false,
  });

  // Simulation (nicht reaktiv)
  let z: RennZustand = untrack(() => startZustand(strecke, fahrwerte));
  const pilot: Pilot | null = untrack(() => (testmodus ? erzeugePilot(testmodus, strecke, fahrwerte, seed) : null));
  const tasten = { hoch: false, runter: false, sprint: false };
  let knopfSprint = false;
  let zeigerY: number | null = null;
  let fertigSeit: number | null = null;
  // Flügelschlag (nur Darstellung): Phase je Drache, mit der Bildzeit weitergeführt
  let flugEigen: FlugAnimation = FLUG_START;
  let flugRivale: FlugAnimation = { phase: 0.5, gleiten: false };
  let letzteSpielzeit: number | null = null;
  let gemeldet = false;
  let schleife: Spielschleife;

  function eingabe(): RennEingabe {
    if (pilot) return pilot(z);
    return { hoch: tasten.hoch, runter: tasten.runter, sprint: tasten.sprint || knopfSprint, zielY: zeigerY };
  }

  function bild(spielzeit: number): void {
    const rennzeit = spielzeit - COUNTDOWN;
    // Feste Schritte bis zur aktuellen Zeit; die Obergrenze (10 s) schützt nur vor Endlosschleifen
    let schritte = 0;
    while (!z.fertig && z.t + RENNEN.dt <= rennzeit && schritte < 600) {
      const vorherTore = z.tore.length;
      z = schritt(z, eingabe(), strecke, fahrwerte);
      schritte++;
      if (z.tore.length > vorherTore) {
        const ergebnis = z.tore.at(-1);
        ansage = ergebnis === 'durch' ? `${k.tor} ${z.tore.length} geschafft.` : `${k.tor} ${z.tore.length} verpasst – Strafzeit.`;
      }
    }
    if (z.fertig && fertigSeit === null) {
      fertigSeit = spielzeit;
      ansage = 'Im Ziel!';
    }

    // Flügelschlag: Takt aus dem Flugzustand (Sprint und Steigen schneller, Thermik und Sinken gleiten)
    const dt = letzteSpielzeit === null ? 0 : Math.max(0, Math.min(0.1, spielzeit - letzteSpielzeit));
    letzteSpielzeit = spielzeit;
    const imRennen = rennzeit >= 0 && !z.fertig;
    const eigenTakt = imRennen
      ? schlagTakt({ vy: z.vy, sprintet: z.sprintet, erschoepft: z.erschoepft, thermik: z.thermik, windschatten: z.windschatten }, fahrwerte)
      : { frequenz: 1.6, gleiten: false };
    flugEigen = flugSchritt(flugEigen, eigenTakt, dt, sprite?.figur?.gleitet === true);
    const rivaleVy = ((linienHoehe(strecke, z.rivaleX + 5) - linienHoehe(strecke, z.rivaleX - 5)) / 10) * rivaleTempo(fahrwerte);
    const rivaleTakt = schlagTakt({ vy: rivaleVy, sprintet: false, erschoepft: false, thermik: false, windschatten: false }, fahrwerte);
    flugRivale = flugSchritt(flugRivale, rivaleTakt, dt, rivale?.figur?.gleitet === true);

    anzeige = {
      zeit: Math.max(0, z.t),
      // Die Uhr zeigt die Rennzeit: gelaufene Zeit plus Strafzeit; im Ziel genau die Zeit der Rangliste.
      uhr: z.fertig ? rennzeitVon(z) : Math.max(0, z.t) + RENNEN.torStrafe * verpassteTore(z),
      energie: z.energie / fahrwerte.energieMax,
      tempo: z.tempo / fahrwerte.reise,
      fortschritt: Math.min(1, z.x / strecke.laenge),
      tore: z.tore.length - verpassteTore(z),
      verpasst: verpassteTore(z),
      sprint: z.sprintet,
      windschatten: z.windschatten,
      thermik: z.thermik,
      erschoepft: z.erschoepft,
    };

    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        zeichneRennen(ctx, canvasAnpassen(canvas, BREITE), {
          zeit: rennzeit,
          zustand: z,
          strecke,
          reise: fahrwerte.reise,
          sprite,
          rivale,
          bewegung: !bewegungReduziert(),
          banner: z.fertig ? `Ziel! ${ergebnisText('rennen', rennzeitVon(z))}` : null,
          flug: { eigen: flugEigen, rivale: flugRivale },
          rennklasse,
        });
      }
    }

    if (fertigSeit !== null && spielzeit - fertigSeit > 1.2 && !gemeldet) {
      gemeldet = true;
      schleife.stoppen();
      const zeit = rennzeitVon(z);
      const durch = z.tore.filter((t) => t === 'durch').length;
      onfertig({
        ausfuehrung: { zeit },
        ergebnis: zeit,
        assistenz: false,
        dauer: z.zielzeit ?? z.t,
        teilwerte: {
          tore: strecke.tore.length ? durch / strecke.tore.length : 1, strafzeit: RENNEN.torStrafe * verpassteTore(z),
          sprint: z.zeitSprint, windschatten: z.zeitWindschatten, thermik: z.zeitThermik,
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
    const k = e.key;
    if (gedrueckt && (k === 'Escape' || k === 'p' || k === 'P')) {
      e.preventDefault();
      if (!e.repeat) pauseUmschalten();
      return;
    }
    if (k === 'ArrowUp' || k === 'w' || k === 'W') tasten.hoch = gedrueckt;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') tasten.runter = gedrueckt;
    else if (k === ' ' || k === 'Shift') tasten.sprint = gedrueckt;
    else return;
    e.preventDefault();
  }

  /** Zeigerposition → Welthöhe. */
  function weltY(e: PointerEvent): number {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return ((e.clientY - r.top) / r.height) * (HOEHE / WELT_MASSSTAB);
  }

  onMount(() => {
    schleife = new Spielschleife(bild, haltBei !== undefined ? haltBei + COUNTDOWN : undefined, () => (angehalten = true));
    schleife.starten();
    wurzel?.focus({ preventScroll: true });
    const sichtbarkeit = (): void => {
      if (document.hidden && !schleife.pausiert) pauseUmschalten();
    };
    // Tasten lösen, wenn der Fokus das Spiel verlässt (sonst „klemmt“ z. B. der Sprint)
    const loesen = (): void => {
      tasten.hoch = tasten.runter = tasten.sprint = false;
      knopfSprint = false;
    };
    document.addEventListener('visibilitychange', sichtbarkeit);
    window.addEventListener('blur', loesen);
    return () => {
      schleife.stoppen();
      document.removeEventListener('visibilitychange', sichtbarkeit);
      window.removeEventListener('blur', loesen);
    };
  });

  /**
   * Marken der Gegner: Wo wäre jeder bei der jetzigen Zeit, wenn er gleichmäßig flöge? Wer seine Marke vor sich hat, ist
   * schneller unterwegs. Die Hochrechnung „auf Kurs für Platz …“ nimmt das bisherige Tempo bis ins Ziel.
   */
  // Nur das Podest bekommt eine Marke, sonst drängen sich die Wimpel; die Hochrechnung nennt den Platz im ganzen Feld.
  const marken = $derived(feld.slice(0, 3).map((g, i) => ({ name: g.name, platz: i + 1, anteil: Math.min(1, anzeige.zeit / Math.max(0.1, g.ergebnis)) })));
  const kurs = $derived(
    anzeige.fortschritt > 0.1 && anzeige.fortschritt < 1 && feld.length > 0
      ? platzUnter('rennen', anzeige.zeit / anzeige.fortschritt + RENNEN.torStrafe * anzeige.verpasst, feld.map((g) => g.ergebnis))
      : null,
  );

  /** Anzeige „93 %“ */
  const prozent = (x: number): string => `${Math.round(x * 100)} %`;
  /** CSS-Breite „93%“ */
  const breite = (x: number): string => `${(Math.max(0, Math.min(1, x)) * 100).toFixed(1)}%`;
  const halten = (setzen: (an: boolean) => void) => ({
    onpointerdown: (e: PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setzen(true);
    },
    onpointerup: () => setzen(false),
    onpointercancel: () => setzen(false),
    onlostpointercapture: () => setzen(false),
  });
</script>

<!-- Spielfläche: nimmt Tastatureingaben entgegen (role=application). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  class="rennen"
  bind:this={wurzel}
  tabindex="0"
  role="application"
  aria-roledescription="Minispiel"
  aria-label="Rennen. Pfeiltasten hoch und runter steuern, Leertaste sprintet, Escape pausiert."
  data-minispiel="rennen"
  data-angehalten={angehalten ? 'ja' : undefined}
  onkeydown={(e) => taste(e, true)}
  onkeyup={(e) => taste(e, false)}
  onfocusout={(e) => {
    if (!wurzel?.contains(e.relatedTarget as Node | null)) tasten.hoch = tasten.runter = tasten.sprint = false;
  }}
>
  <div class="anzeigen">
    <div class="energie">
      <span class="anzeigename"><Piktogramm name="blitz" /> Ausdauer</span>
      <span class="energiebalken" class:niedrig={anzeige.energie < 0.2}>
        <span class="fuellung" style:width={breite(anzeige.energie)}></span>
      </span>
      <span class="ziffern wert">{prozent(anzeige.energie)}</span>
    </div>
    <div class="werte ziffern">
      <span class="abzeichen uhr" data-uhr><Piktogramm name="uhr" /> {ergebnisText('rennen', anzeige.uhr)}</span>
      {#if kurs !== null}<span class="abzeichen see" data-kurs>auf Kurs für Platz {kurs}</span>{/if}
      <span class="abzeichen moos"><Piktogramm name="haken" /> {anzeige.tore} / {strecke.tore.length} {k.tore}</span>
      {#if anzeige.verpasst > 0}
        <span class="abzeichen glut"><Piktogramm name="kreuz" /> {anzeige.verpasst} verpasst (+{formatSekunden(anzeige.verpasst * RENNEN.torStrafe)})</span>
      {/if}
      <span class="abzeichen">Tempo {prozent(anzeige.tempo)}</span>
    </div>
    <button class="knopf leise klein" type="button" onclick={pauseUmschalten} aria-pressed={pausiert}>
      <Piktogramm name={pausiert ? 'start' : 'pause'} />
      {pausiert ? 'Weiter' : 'Pause'}
    </button>
  </div>

  <div class="zustaende" aria-hidden="true">
    <span class="zustand" class:an={anzeige.sprint}><Piktogramm name="blitz" /> {k.sprint}</span>
    <span class="zustand" class:an={anzeige.windschatten}><Piktogramm name="wind" /> {k.windschatten}</span>
    <span class="zustand" class:an={anzeige.thermik}><Piktogramm name="thermik" /> {k.thermik}</span>
    <span class="zustand warnung" class:an={anzeige.erschoepft}><Piktogramm name="kreuz" /> Erschöpft</span>
    <span class="fortschritt" title="Strecke">
      <span style:width={breite(anzeige.fortschritt)}></span>
      {#each marken as m (m.name)}
        <span class="marke" class:vorn={m.anteil > anzeige.fortschritt} style:left={breite(m.anteil)} title="{m.platz}. {m.name}" data-marke={m.platz}>{m.platz}</span>
      {/each}
    </span>
  </div>

  <div class="buehne">
    <p class="unsichtbar">Bild: {k.bild}</p>
    <!-- Zeigerziel für Maus und Touch; Tastatur steuert über die Spielfläche -->
    <canvas
      bind:this={canvas}
      aria-hidden="true"
      onpointerdown={(e) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        zeigerY = weltY(e);
      }}
      onpointermove={(e) => {
        if (zeigerY !== null) zeigerY = weltY(e);
      }}
      onpointerup={() => (zeigerY = null)}
      onpointercancel={() => (zeigerY = null)}
    ></canvas>
    {#if pausiert}
      <div class="pause">
        <p><strong>Pausiert</strong></p>
        <button class="knopf" type="button" onclick={pauseUmschalten}><Piktogramm name="start" /> Weiter</button>
      </div>
    {/if}
  </div>

  <div class="steuerung">
    <button type="button" class="knopf leise" tabindex="-1" {...halten((an) => (tasten.hoch = an))}>
      <Piktogramm name="pfeilHoch" /> {k.hoch}
    </button>
    <button type="button" class="knopf leise" tabindex="-1" {...halten((an) => (tasten.runter = an))}>
      <Piktogramm name="pfeilRunter" /> {k.runter}
    </button>
    <button type="button" class="knopf gross sprint" tabindex="-1" {...halten((an) => (knopfSprint = an))}>
      <Piktogramm name="blitz" /> {k.sprint} halten
    </button>
    <p class="klein leise tipp">
      <kbd>↑</kbd> <kbd>↓</kbd> steuern · <kbd>Leertaste</kbd> {k.sprint} · oder im Bild ziehen
    </p>
  </div>

  <div class="unsichtbar" aria-live="polite">{ansage}</div>
</div>

<style>
  .rennen {
    display: grid;
    gap: var(--a2);
    padding: var(--a3);
    border-radius: var(--rund-gross);
    background: var(--pergament);
    border: var(--rand);
    box-shadow: var(--schatten);
  }
  .rennen:focus-visible {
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
  .energie {
    display: flex;
    align-items: center;
    gap: var(--a2);
    flex: 1 1 16rem;
    font-weight: 650;
  }
  .anzeigename {
    display: inline-flex;
    gap: 0.3em;
    align-items: center;
  }
  .energiebalken {
    position: relative;
    flex: 1;
    height: 1rem;
    border-radius: 999px;
    border: 1px solid rgb(90 62 30 / 0.5);
    background: rgb(255 255 255 / 0.6);
    overflow: hidden;
  }
  .fuellung {
    position: absolute;
    inset: 0 auto 0 0;
    background: linear-gradient(90deg, var(--gold), var(--glut));
    transition: width 0.1s linear;
  }
  .energiebalken.niedrig {
    border-color: var(--fehler);
    border-width: 2px;
  }
  .wert {
    min-width: 3.4rem;
    text-align: right;
  }
  .werte {
    display: flex;
    gap: var(--a2);
    flex-wrap: wrap;
  }
  .zustaende {
    display: flex;
    gap: var(--a2);
    flex-wrap: wrap;
    align-items: center;
  }
  .zustand {
    display: inline-flex;
    align-items: center;
    gap: 0.3em;
    padding: 0.1rem 0.6rem;
    border-radius: 999px;
    border: 1px dashed rgb(90 62 30 / 0.35);
    /* aus, aber lesbar (WCAG 4,5 : 1): durchgestrichen und gestrichelt statt blass */
    color: var(--tinte-leise);
    font-size: var(--groesse-klein);
    font-weight: 600;
    text-decoration: line-through;
    text-decoration-color: rgb(91 73 54 / 0.35);
  }
  .zustand.an {
    border-style: solid;
    border-color: var(--see);
    background: var(--see-hauch);
    color: #183e4b;
    text-decoration: none;
  }
  .zustand.warnung.an {
    border-color: var(--fehler);
    background: var(--fehler-hauch);
    color: var(--fehler);
  }
  .fortschritt {
    position: relative;
    flex: 1 1 12rem;
    height: 0.6rem;
    margin-top: 0.6rem;
    border-radius: 999px;
    background: rgb(90 62 30 / 0.15);
  }
  .fortschritt > span:first-child {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: var(--moos);
  }
  /* Marke eines Gegners: kleiner Papierwimpel mit seinem Platz in der Rangliste */
  .fortschritt .marke {
    position: absolute;
    bottom: 0.25rem;
    transform: translateX(-50%);
    min-width: 1.05rem;
    padding: 0 0.15rem;
    font-family: var(--schrift-ziffern);
    font-size: 0.7rem;
    line-height: 1.05rem;
    text-align: center;
    color: var(--tinte);
    background: var(--papier-hell);
    border: 1px solid var(--holz-tief);
    clip-path: polygon(0 0, 100% 0, 100% 75%, 50% 100%, 0 75%);
    transition: left 0.1s linear;
  }
  .fortschritt .marke.vorn {
    background: var(--glut-hauch);
  }
  .buehne {
    position: relative;
    /* Bühne so begrenzen, dass Anzeigen und Steuerung mit auf den Bildschirm passen */
    width: min(100%, max(30rem, calc((100svh - 28rem) * 16 / 9)));
    justify-self: center;
  }
  canvas {
    width: 100%;
    aspect-ratio: 960 / 540;
    border-radius: var(--rund);
    border: 2px solid rgb(90 62 30 / 0.45);
    background: #ecdfc4;
    touch-action: none;
    cursor: var(--zeiger-hoehe);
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
  .sprint {
    flex: 1 1 12rem;
  }
  .tipp {
    margin: 0;
    flex-basis: 100%;
  }
</style>
