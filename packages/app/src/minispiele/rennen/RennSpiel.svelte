<!--
  Laufendes Rennen: feste Simulationsschritte (`rennlauf` im Kern), Zeichnen per Canvas 2D,
  Eingaben über Tastatur, Maus/Touch (Höhe ziehen) und Knöpfe.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert } from '../../lib/einstellungen.svelte.ts';
  import { formatSekunden } from '../../lib/format.ts';
  import Spielbuehne from '../Spielbuehne.svelte';
  import { Spielschleife, canvasAnpassen } from '../spielschleife.svelte.ts';
  import type { MinispielErgebnis, Testmodus } from '../typen.ts';
  import { type Platzierung, RENNLAUF, type Rennklasse, SCHRITTMACHER, STRECKENHILFEN, ergebnisText, platzUnter, rennlauf } from '@drachen/kern';
  import { BREITE, type FeldgegnerBild, HOEHE, type Sprite, WELT_MASSSTAB, zeichneRennen } from './zeichnen.ts';
  import { RENN_KULISSE, type RennHindernis } from './kulisse.ts';
  import { FLUG_START, type FlugAnimation, flugSchritt, schlagTakt } from './flug.ts';
  import type { BildId } from '../../raeume/typen.ts';
  import type { EbenenSatz } from './ebenen.ts';

  export interface FeldGegnerStart {
    readonly name: string;
    readonly gestuet: string;
    readonly fahrwerte: rennlauf.Fahrwerte;
    readonly fuehrung: number;
    readonly seed: number;
    readonly startY: number;
    readonly sprite: Sprite | null;
  }

  interface Props {
    strecke: rennlauf.Strecke;
    fahrwerte: rennlauf.Fahrwerte;
    /** Die anderen Starter mit ihrer Rennzeit: Marken auf der Streckenleiste (im Zeitrennen). */
    feld: readonly Platzierung[];
    /** Im Feldrennen (C8): alle Gegner mit Fahrwerten, Führung, Seed und Sprite für den Live-Flug. */
    gegnerFeld?: readonly FeldGegnerStart[];
    sprite: Sprite | null;
    rivale: Sprite | null;
    seed: number;
    /** Flug- oder Bodenrennen: Kulisse und Benennung. */
    rennklasse: Rennklasse;
    /** Gemalte Parallax-Ebenen der Strecke (Festtag je Rennklasse oder Ort der Renn-Probe). */
    ebenen: EbenenSatz;
    /** Stehende 16:9-Kulisse einer Renn-Probe ohne eigenen Ebenen-Satz (Übergang bis P8b). */
    kulisseBild?: BildId | null;
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let { strecke, fahrwerte, feld, gegnerFeld = [], sprite, rivale, seed, rennklasse, ebenen, kulisseBild = null, testmodus, haltBei, onfertig }: Props = $props();
  const k = $derived(RENN_KULISSE[rennklasse]);
  /** Ohne Schrittmacher (Renn-Proben, Feldrennen) gibt es keinen Windschatten, also auch keine Anzeige dafür. */
  const mitSchrittmacher = $derived(SCHRITTMACHER[strecke.schrittmacher].windschatten);
  /** Thermik bzw. Sonnensteine liegen nur auf Strecken mit Hilfen (die Nebelschlucht hat keine, Q2). */
  const mitHilfen = $derived(STRECKENHILFEN[strecke.hilfen].hilfen);
  const istFeldrennen = $derived(gegnerFeld.length > 0);

  const COUNTDOWN = 3;
  const TIEFEN = [-0.85, -0.58, -0.34, -0.14, 0.22, 0.48, 0.74] as const;

  let canvas = $state<HTMLCanvasElement | null>(null);
  let ansage = $state('');

  // Anzeige (reaktiv, aus dem Simulationszustand abgeleitet)
  let anzeige = $state({
    zeit: 0, uhr: 0, energie: 1, tempo: 1, fortschritt: 0, tore: 0, verpasst: 0, gestreift: 0,
    sprint: false, windschatten: false, thermik: false, erschoepft: false,
    feldPlatz: null as number | null,
    feldPunkte: [] as { readonly name: string; readonly anteil: number; readonly platz: number }[],
  });

  // Simulation (nicht reaktiv)
  let z: rennlauf.RennZustand = untrack(() => rennlauf.startZustand(strecke, fahrwerte));
  const gegnerLaeufe = untrack(() =>
    gegnerFeld.map((g, i) => ({
      ...g,
      tiefe: TIEFEN[i % TIEFEN.length]!,
      zustand: rennlauf.startZustand(strecke, g.fahrwerte, g.startY),
      pilot: rennlauf.erzeugeGegnerPilot(strecke, g.fahrwerte, g.fuehrung, g.seed, g.startY),
      flug: { phase: (i * 0.27) % 1, gleiten: false } as FlugAnimation,
    })),
  );
  const pilot: rennlauf.Pilot | null = untrack(() => (testmodus ? rennlauf.erzeugePilot(testmodus, strecke, fahrwerte, seed) : null));
  const tasten = { hoch: false, runter: false, sprint: false };
  let knopfSprint = false;
  let zeigerY: number | null = null;
  let fertigSeit: number | null = null;
  // Flügelschlag (nur Darstellung): Phase je Drache, mit der Bildzeit weitergeführt
  let flugEigen: FlugAnimation = FLUG_START;
  let flugRivale: FlugAnimation = { phase: 0.5, gleiten: false };
  let letzteSpielzeit: number | null = null;
  const schleife = new Spielschleife(bild, { vorlauf: COUNTDOWN, haltBei: untrack(() => haltBei) });

  function eingabe(): rennlauf.RennEingabe {
    if (pilot) return pilot(z);
    return { hoch: tasten.hoch, runter: tasten.runter, sprint: tasten.sprint || knopfSprint, zielY: zeigerY };
  }

  function bild(spielzeit: number): void {
    const rennzeit = spielzeit - COUNTDOWN;
    // Feste Schritte bis zur aktuellen Zeit; die Obergrenze (10 s) schützt nur vor Endlosschleifen
    let schritte = 0;
    while (!z.fertig && z.t + RENNLAUF.dt <= rennzeit && schritte < 600) {
      const vorherTore = z.tore.length;
      const vorherGestreift = z.gestreift.length;
      z = rennlauf.schritt(z, eingabe(), strecke, fahrwerte);
      schritte++;
      if (z.tore.length > vorherTore) {
        const tor = RENN_KULISSE.flug.hindernis.tor;
        ansage = z.tore.at(-1) === 'durch' ? `${tor} ${z.tore.length} geschafft.` : `${tor} ${z.tore.length} verpasst – Strafzeit.`;
      }
      if (z.gestreift.length > vorherGestreift) ansage = `${RENN_KULISSE.boden.hindernis.brocken} gestreift – kurz gestolpert.`;
    }
    // Im Feldrennen (C8): alle Gegner synchron in denselben festen Zeitschritten simulieren
    for (const g of gegnerLaeufe) {
      let gSchritte = 0;
      while (!g.zustand.fertig && g.zustand.t + RENNLAUF.dt <= rennzeit && gSchritte < 600) {
        g.zustand = rennlauf.schritt(g.zustand, g.pilot(g.zustand), strecke, g.fahrwerte);
        gSchritte++;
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
    const rivaleVy = ((rennlauf.linienHoehe(strecke, z.rivaleX + 5) - rennlauf.linienHoehe(strecke, z.rivaleX - 5)) / 10) * rennlauf.rivaleTempo(fahrwerte);
    const rivaleTakt = schlagTakt({ vy: rivaleVy, sprintet: false, erschoepft: false, thermik: false, windschatten: false }, fahrwerte);
    flugRivale = flugSchritt(flugRivale, rivaleTakt, dt, rivale?.figur?.gleitet === true);

    const feldgegner: FeldgegnerBild[] = gegnerLaeufe.map((g) => {
      const gImRennen = rennzeit >= 0 && !g.zustand.fertig;
      const takt = gImRennen
        ? schlagTakt({ vy: g.zustand.vy, sprintet: g.zustand.sprintet, erschoepft: g.zustand.erschoepft, thermik: g.zustand.thermik, windschatten: false }, g.fahrwerte)
        : { frequenz: 1.6, gleiten: false };
      g.flug = flugSchritt(g.flug, takt, dt, g.sprite?.figur?.gleitet === true);
      return { name: g.name, zustand: g.zustand, sprite: g.sprite, flug: g.flug, tiefe: g.tiefe };
    });

    // Live-Platzierung im Feldrennen (C8)
    let feldPlatz: number | null = null;
    let feldPunkte: { readonly name: string; readonly anteil: number; readonly platz: number }[] = [];
    if (gegnerLaeufe.length > 0) {
      const rangWert = (st: rennlauf.RennZustand): number => (st.fertig ? 1e9 - rennlauf.rennzeit(st) : st.x);
      const alle = [
        { eigen: true, name: '', anteil: Math.min(1, z.x / strecke.laenge), wert: rangWert(z) },
        ...gegnerLaeufe.map((g) => ({ eigen: false, name: g.name, anteil: Math.min(1, g.zustand.x / strecke.laenge), wert: rangWert(g.zustand) })),
      ].sort((a, b) => b.wert - a.wert);
      feldPlatz = alle.findIndex((x) => x.eigen) + 1;
      feldPunkte = alle
        .map((x, idx) => ({ ...x, platz: idx + 1 }))
        .filter((x) => !x.eigen)
        .map(({ name, anteil, platz }) => ({ name, anteil, platz }));
    }

    anzeige = {
      zeit: Math.max(0, z.t),
      // Die Uhr zeigt die Rennzeit: gelaufene Zeit plus Strafzeit; im Ziel genau die Zeit der Rangliste.
      uhr: z.fertig ? rennlauf.rennzeit(z) : Math.max(0, z.t) + RENNLAUF.torStrafe * rennlauf.verpassteTore(z),
      energie: z.energie / fahrwerte.energieMax,
      tempo: z.tempo / fahrwerte.reise,
      fortschritt: Math.min(1, z.x / strecke.laenge),
      tore: z.tore.length - rennlauf.verpassteTore(z),
      verpasst: rennlauf.verpassteTore(z),
      gestreift: z.gestreift.length,
      sprint: z.sprintet,
      windschatten: z.windschatten,
      thermik: z.thermik,
      erschoepft: z.erschoepft,
      feldPlatz,
      feldPunkte,
    };

    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        zeichneRennen(ctx, canvasAnpassen(canvas, BREITE), {
          zeit: rennzeit,
          zustand: z,
          strecke,
          reise: fahrwerte.reise,
          ebenen,
          kulisseBild,
          sprite,
          rivale,
          bewegung: !bewegungReduziert(),
          banner: z.fertig ? `Ziel! ${ergebnisText('rennen', rennlauf.rennzeit(z))}` : null,
          flug: { eigen: flugEigen, rivale: flugRivale },
          ...(feldgegner.length > 0 ? { feldgegner } : {}),
        });
      }
    }

    if (fertigSeit !== null && spielzeit - fertigSeit > 1.2 && !schleife.beendet) {
      schleife.beenden();
      const zeit = rennlauf.rennzeit(z);
      onfertig({
        ausfuehrung: { zeit },
        ergebnis: zeit,
        assistenz: false,
        dauer: z.zielzeit ?? z.t,
        teilwerte: { ...hindernisWerte(k.hindernis), sprint: z.zeitSprint, windschatten: z.zeitWindschatten, thermik: z.zeitThermik },
      });
    }
  }

  /** Teilwerte der Auswertung je Hindernisart: Tore und Strafzeit im Flug, Gelände am Boden (ADR 0044). */
  function hindernisWerte(h: RennHindernis): Record<string, number> {
    switch (h.art) {
      case 'tore': {
        const durch = z.tore.filter((t) => t === 'durch').length;
        return { tore: strecke.tore.length ? durch / strecke.tore.length : 1, strafzeit: RENNLAUF.torStrafe * rennlauf.verpassteTore(z) };
      }
      case 'gelaende': return { gestreift: z.gestreift.length, platte: z.zeitPlatte, geroell: z.zeitGeroell };
      default: return h satisfies never;
    }
  }

  /** Abzeichen der laufenden Anzeige je Hindernisart. */
  function hindernisAbzeichen(h: RennHindernis, a: typeof anzeige): { readonly art: 'moos' | 'glut'; readonly symbol: 'haken' | 'kreuz'; readonly text: string }[] {
    switch (h.art) {
      // Ohne Tore (Renn-Proben, P1) kein Abzeichen: Es zählt nur die Zeit.
      case 'tore': return strecke.tore.length === 0 ? [] : [
        { art: 'moos', symbol: 'haken', text: `${a.tore} / ${strecke.tore.length} ${h.tore}` },
        ...(a.verpasst > 0 ? [{ art: 'glut' as const, symbol: 'kreuz' as const, text: `${a.verpasst} verpasst (+${formatSekunden(a.verpasst * RENNLAUF.torStrafe)})` }] : []),
      ];
      case 'gelaende': return a.gestreift === 0
        ? [{ art: 'moos', symbol: 'haken', text: 'saubere Linie' }]
        : [{ art: 'glut', symbol: 'kreuz', text: `${a.gestreift} ${h.brocken} gestreift` }];
      default: return h satisfies never;
    }
  }

  function taste(e: KeyboardEvent, gedrueckt: boolean): void {
    const k = e.key;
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

  /** Tasten lösen, wenn der Fokus das Spiel verlässt (sonst „klemmt“ z. B. der Sprint). */
  function loesen(): void {
    tasten.hoch = tasten.runter = tasten.sprint = false;
    knopfSprint = false;
  }

  /**
   * Marken der Gegner: Wo wäre jeder bei der jetzigen Zeit, wenn er gleichmäßig flöge? Wer seine Marke vor sich hat, ist
   * schneller unterwegs. Die Hochrechnung „auf Kurs für Platz …“ nimmt das bisherige Tempo bis ins Ziel.
   */
  // Nur das Podest bekommt eine Marke, sonst drängen sich die Wimpel; die Hochrechnung nennt den Platz im ganzen Feld.
  const marken = $derived(feld.slice(0, 3).map((g, i) => ({ name: g.name, platz: i + 1, anteil: Math.min(1, anzeige.zeit / Math.max(0.1, g.ergebnis)) })));
  const kurs = $derived(
    anzeige.fortschritt > 0.1 && anzeige.fortschritt < 1 && feld.length > 0
      ? platzUnter('rennen', anzeige.zeit / anzeige.fortschritt + RENNLAUF.torStrafe * anzeige.verpasst, feld.map((g) => g.ergebnis))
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

<Spielbuehne
  {schleife}
  minispiel="rennen"
  beschreibung="Rennen. Pfeiltasten hoch und runter steuern, Leertaste sprintet, Escape pausiert."
  bild={k.bild[strecke.schrittmacher][strecke.hilfen]}
  {ansage}
  bind:leinwand={canvas}
  mauszeiger="var(--zeiger-hoehe)"
  format={{ breite: BREITE, hoehe: HOEHE }}
  zeiger={{
    onpointerdown: (e) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      zeigerY = weltY(e);
    },
    onpointermove: (e) => {
      if (zeigerY !== null) zeigerY = weltY(e);
    },
    onpointerup: () => (zeigerY = null),
    onpointercancel: () => (zeigerY = null),
  }}
  ontaste={taste}
  onloesen={loesen}
>
  {#snippet oben(pause)}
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
        {#if istFeldrennen && anzeige.feldPlatz !== null}
          <span class="abzeichen see" data-kurs>Platz {anzeige.feldPlatz} / {gegnerFeld.length + 1}</span>
        {:else if kurs !== null}
          <span class="abzeichen see" data-kurs>auf Kurs für Platz {kurs}</span>
        {/if}
        {#each hindernisAbzeichen(k.hindernis, anzeige) as h (h.text)}
          <span class="abzeichen {h.art}" data-hindernis><Piktogramm name={h.symbol} /> {h.text}</span>
        {/each}
        <span class="abzeichen">Tempo {prozent(anzeige.tempo)}</span>
      </div>
      {@render pause()}
    </div>

    <div class="zustaende" aria-hidden="true">
      <span class="zustand" class:an={anzeige.sprint}><Piktogramm name="blitz" /> {k.sprint}</span>
      {#if mitSchrittmacher}<span class="zustand" class:an={anzeige.windschatten}><Piktogramm name="wind" /> {k.windschatten}</span>{/if}
      {#if mitHilfen}<span class="zustand" class:an={anzeige.thermik}><Piktogramm name="thermik" /> {k.thermik}</span>{/if}
      <span class="zustand warnung" class:an={anzeige.erschoepft}><Piktogramm name="kreuz" /> Erschöpft</span>
      <span class="fortschritt" title="Strecke">
        <span style:width={breite(anzeige.fortschritt)}></span>
        {#if istFeldrennen}
          {#each anzeige.feldPunkte as m (m.name)}
            <span class="marke" class:vorn={m.anteil > anzeige.fortschritt} style:left={breite(m.anteil)} title="{m.platz}. {m.name}" data-marke={m.platz}>{m.platz}</span>
          {/each}
        {:else}
          {#each marken as m (m.name)}
            <span class="marke" class:vorn={m.anteil > anzeige.fortschritt} style:left={breite(m.anteil)} title="{m.platz}. {m.name}" data-marke={m.platz}>{m.platz}</span>
          {/each}
        {/if}
      </span>
    </div>
  {/snippet}

  {#snippet unten()}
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
  {/snippet}
</Spielbuehne>

<style>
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
