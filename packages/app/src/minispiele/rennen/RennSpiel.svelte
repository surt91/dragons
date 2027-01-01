<!--
  Laufendes Rennen: feste Simulationsschritte (`rennlauf` im Kern), Zeichnen per Canvas 2D,
  Eingaben über Tastatur, Maus (Höhe ziehen), Steuerknüppel unter dem Finger und Knöpfe.
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert } from '../../lib/einstellungen.svelte.ts';
  import { formatSekunden } from '../../lib/format.ts';
  import { bedientPerFinger } from '../../lib/geraet.ts';
  import { spielklang } from '../../lib/spielklang.ts';
  import { fuellstand, verschoben } from '../balken.ts';
  import Spielbuehne from '../Spielbuehne.svelte';
  import Coachbild from '../Coachbild.svelte';
  import type { Coach } from '../coach.ts';
  import SteuerknueppelBild from '../Steuerknueppel.svelte';
  import { Steuerknueppel } from '../steuerknueppel.svelte.ts';
  import { Spielflaeche, Spielschleife } from '../spielschleife.svelte.ts';
  import type { MinispielErgebnis, Testmodus } from '../typen.ts';
  import { type Platzierung, RENNLAUF, type Rennklasse, SCHRITTMACHER, STRECKENHILFEN, ergebnisText, platzUnter, rennlauf } from '@drachen/kern';
  import { BREITE, type FeldgegnerBild, HOEHE, KMH_JE_PX, type Sprite, WELT_MASSSTAB, zeichneRennen } from './zeichnen.ts';
  import { RENN_KULISSE, type RennHindernis } from './kulisse.ts';
  import { FLUG_START, type FlugAnimation, flugSchritt, schlagTakt } from './flug.ts';
  import { bewegungsKlaenge, rennKlaenge } from './klaenge.ts';
  import type { BildId } from '../../raeume/typen.ts';
  import type { EbenenSatz } from './ebenen.ts';
  import type { Gegnerbilder } from './gegnerbilder.ts';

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
    /** Bilderfolgen der Gegner, vor dem Start begonnen. */
    gegnerbilder: Gegnerbilder;
    sprite: Sprite | null;
    rivale: Sprite | null;
    seed: number;
    /** Flug- oder Bodenrennen: Kulisse und Benennung. */
    rennklasse: Rennklasse;
    /** Gemalte Parallax-Ebenen der Strecke (Festtag je Rennklasse oder Ort der Renn-Probe). */
    ebenen: EbenenSatz;
    /** Stehende 16:9-Kulisse einer Renn-Probe ohne eigenen Ebenen-Satz (Übergang bis P8b). */
    kulisseBild?: BildId | null;
    /** Dem Personal zuschauen: Dann führt es, und Eingaben zählen nicht. */
    coach: Coach | undefined;
    drache: string;
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let { strecke, fahrwerte, feld, gegnerFeld = [], gegnerbilder, sprite, rivale, seed, rennklasse, ebenen, kulisseBild = null, coach, drache, testmodus, haltBei, onfertig }: Props = $props();
  const k = $derived(RENN_KULISSE[rennklasse]);
  /** Ohne Schrittmacher (Renn-Proben, Feldrennen) gibt es keinen Windschatten, also auch keine Anzeige dafür. */
  const mitSchrittmacher = $derived(SCHRITTMACHER[strecke.schrittmacher].windschatten);
  /** Thermik bzw. Sonnensteine liegen nur auf Strecken mit Hilfen (die Nebelschlucht hat keine, Q2). */
  const mitHilfen = $derived(STRECKENHILFEN[strecke.hilfen].hilfen);
  const istFeldrennen = $derived(gegnerFeld.length > 0);

  const COUNTDOWN = 3;
  /**
   * Was das untere Band vom Bild bedecken darf (Einheiten der Leinwand): Tore, Brocken und Thermik enden darüber, und
   * auch am tiefsten Punkt (`RENNLAUF.boden`) sieht man den Drachen bis zu den Füßen. Am oberen Rand liegt schon die
   * Streckenleiste.
   */
  const BEDECKBAR = { oben: 0, unten: 8 } as const;
  /** So lange steht ein Zustand mindestens (s), damit er auch dann lesbar ist, wenn er nur kurz galt. */
  const ZUSTAND_STEHT = 0.8;
  const TIEFEN = [-0.85, -0.58, -0.34, -0.14, 0.22, 0.48, 0.74] as const;

  let canvas = $state<HTMLCanvasElement | null>(null);
  let ansage = $state('');

  // Anzeige (reaktiv, aus dem Simulationszustand abgeleitet)
  let anzeige = $state.raw({
    zeit: 0, uhr: 0, energie: 1, hoehe: 0, tempo: 0, fortschritt: 0, tore: 0, verpasst: 0, gestreift: 0,
    zustaende: { sprint: false, windschatten: false, thermik: false, erschoepft: false },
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
  const pilot: rennlauf.Pilot | null = untrack(() => (coach
    ? rennlauf.erzeugeCoachPilot(coach.p, strecke, fahrwerte, coach.seed)
    : testmodus ? rennlauf.erzeugePilot(testmodus, strecke, fahrwerte, seed) : null));
  const tasten = { hoch: false, runter: false, sprint: false };
  let knopfSprint = false;
  let zeigerY: number | null = null;
  /** Finger im Bild: Es zählt, wie weit er geschoben wird, nicht wo er liegt (ADR 0066). */
  const knueppel = new Steuerknueppel('senkrecht');
  const perFinger = bedientPerFinger();
  let fertigSeit: number | null = null;
  /** Bis zu welcher Spielzeit jeder Zustand angezeigt wird. */
  const zustandBis = { sprint: 0, windschatten: 0, thermik: 0, erschoepft: 0 };
  // Flügelschlag (nur Darstellung): Phase je Drache, mit der Bildzeit weitergeführt
  let flugEigen: FlugAnimation = FLUG_START;
  let flugRivale: FlugAnimation = { phase: 0.5, gleiten: false };
  const flaeche = new Spielflaeche(BREITE);
  let letzteSpielzeit: number | null = null;
  const schleife = new Spielschleife(bild, { vorlauf: COUNTDOWN, haltBei: untrack(() => haltBei) });

  let sprintBis = -Infinity;
  /** Fahrtwind im Flugrennen; nach dem Ziel still, in der Pause auch dann, wenn kein Bild mehr kommt (Fenster verborgen). */
  const wind = spielklang.dauer('fahrtwind');
  onMount(() => () => wind.stoppe());
  $effect(() => {
    if (schleife.pausiert) wind.setze(0);
  });

  function eingabe(): rennlauf.RennEingabe {
    if (pilot) return pilot(z);
    const hub = knueppel.ausschlag;
    return { hoch: tasten.hoch, runter: tasten.runter, sprint: tasten.sprint || knopfSprint, zielY: hub === null ? zeigerY : rennlauf.hoehenziel(z, fahrwerte, hub) };
  }

  function bild(spielzeit: number): void {
    const rennzeit = spielzeit - COUNTDOWN;
    // Feste Schritte bis zur aktuellen Zeit; die Obergrenze (10 s) schützt nur vor Endlosschleifen
    let schritte = 0;
    const vorher = z;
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
    spielklang.spiele(rennKlaenge(vorher, z, sprintBis));
    if (z.sprintet) sprintBis = z.t;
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
    const flugVorher = flugEigen;
    const fluegel = sprite?.figur?.gleitet === true;
    flugEigen = flugSchritt(flugEigen, eigenTakt, dt, fluegel);
    if (imRennen) spielklang.spiele(bewegungsKlaenge(flugVorher, flugEigen, rennklasse, fluegel));
    if (rennklasse === 'flug') wind.setze(imRennen && !schleife.pausiert ? Math.min(1, (z.tempo / fahrwerte.reise) ** 2 / 2) : 0);
    const rivaleVy = ((rennlauf.linienHoehe(strecke, z.rivaleX + 5) - rennlauf.linienHoehe(strecke, z.rivaleX - 5)) / 10) * rennlauf.rivaleTempo(fahrwerte);
    const rivaleTakt = schlagTakt({ vy: rivaleVy, sprintet: false, erschoepft: false, thermik: false, windschatten: false }, fahrwerte);
    flugRivale = flugSchritt(flugRivale, rivaleTakt, dt, rivale?.figur?.gleitet === true);

    const feldgegner: FeldgegnerBild[] = gegnerLaeufe.map((g) => {
      const gImRennen = rennzeit >= 0 && !g.zustand.fertig;
      const takt = gImRennen
        ? schlagTakt({ vy: g.zustand.vy, sprintet: g.zustand.sprintet, erschoepft: g.zustand.erschoepft, thermik: g.zustand.thermik, windschatten: false }, g.fahrwerte)
        : { frequenz: 1.6, gleiten: false };
      g.flug = flugSchritt(g.flug, takt, dt, g.sprite?.figur?.gleitet === true);
      return { zustand: g.zustand, sprite: g.sprite, flug: g.flug, tiefe: g.tiefe };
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

    /** Gilt der Zustand, oder galt er eben noch? */
    const steht = (art: keyof typeof zustandBis, gilt: boolean): boolean => {
      if (imRennen && gilt) zustandBis[art] = spielzeit + ZUSTAND_STEHT;
      return spielzeit < zustandBis[art];
    };

    anzeige = {
      zeit: Math.max(0, z.t),
      // Die Uhr zeigt die Rennzeit: gelaufene Zeit plus Strafzeit; im Ziel genau die Zeit der Rangliste.
      uhr: z.fertig ? rennlauf.rennzeit(z) : Math.max(0, z.t) + RENNLAUF.torStrafe * rennlauf.verpassteTore(z),
      energie: z.energie / fahrwerte.energieMax,
      hoehe: z.y,
      tempo: z.tempo,
      fortschritt: Math.min(1, z.x / strecke.laenge),
      tore: z.tore.length - rennlauf.verpassteTore(z),
      verpasst: rennlauf.verpassteTore(z),
      gestreift: z.gestreift.length,
      zustaende: {
        sprint: steht('sprint', z.sprintet),
        windschatten: steht('windschatten', z.windschatten),
        thermik: steht('thermik', z.thermik),
        erschoepft: steht('erschoepft', z.erschoepft),
      },
      feldPlatz,
      feldPunkte,
    };

    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        zeichneRennen(ctx, flaeche.massstab(canvas, imRennen && !schleife.pausiert && gegnerbilder.fertig), {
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
          gegnerbilder,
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

  /** Abzeichen der laufenden Anzeige je Hindernisart; `zusatz` (die Strafzeit, die auch die Uhr zählt) entfällt auf schmaler Fläche. */
  function hindernisAbzeichen(h: RennHindernis, a: typeof anzeige): { readonly art: 'moos' | 'glut'; readonly symbol: 'haken' | 'kreuz'; readonly text: string; readonly zusatz?: string }[] {
    switch (h.art) {
      // Ohne Tore (Renn-Proben, P1) kein Abzeichen: Es zählt nur die Zeit.
      case 'tore': return strecke.tore.length === 0 ? [] : [
        { art: 'moos', symbol: 'haken', text: `${a.tore} / ${strecke.tore.length} ${h.tore}` },
        ...(a.verpasst > 0 ? [{ art: 'glut' as const, symbol: 'kreuz' as const, text: `${a.verpasst} verpasst`, zusatz: `(+${formatSekunden(a.verpasst * RENNLAUF.torStrafe)})` }] : []),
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

  function zeigerWeg(e: PointerEvent): void {
    if (e.pointerType === 'touch') knueppel.loslassen(e);
    else zeigerY = null;
  }

  /** Tasten lösen, wenn der Fokus das Spiel verlässt (sonst „klemmt“ z. B. der Sprint). */
  function loesen(): void {
    tasten.hoch = tasten.runter = tasten.sprint = false;
    knopfSprint = false;
    knueppel.loslassen();
  }

  /**
   * Marken der Gegner: Wo wäre jeder bei der jetzigen Zeit, wenn er gleichmäßig flöge? Wer seine Marke vor sich hat, ist
   * schneller unterwegs. Die Hochrechnung „auf Kurs für Platz …“ nimmt das bisherige Tempo bis ins Ziel.
   */
  // Nur das Podest bekommt eine Marke, sonst drängen sich die Wimpel; die Hochrechnung nennt den Platz im ganzen Feld.
  const marken = $derived(feld.slice(0, 3).map((g, i) => ({ name: g.name, platz: i + 1, anteil: Math.min(1, anzeige.zeit / Math.max(0.1, g.ergebnis)) })));
  /** Alle Marken der Streckenleiste: die Gegner im Feld, wo sie sind, sonst das Podest, wo es bei der jetzigen Zeit wäre. */
  const streckenmarken = $derived(istFeldrennen ? anzeige.feldPunkte : marken);
  const kurs = $derived(
    anzeige.fortschritt > 0.1 && anzeige.fortschritt < 1 && feld.length > 0
      ? platzUnter('rennen', anzeige.zeit / anzeige.fortschritt + RENNLAUF.torStrafe * anzeige.verpasst, feld.map((g) => g.ergebnis))
      : null,
  );

  /** Anzeige „93 %“ */
  const prozent = (x: number): string => `${Math.round(x * 100)} %`;
  /** CSS-Breite „93%“ */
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

{#snippet zustand(art: keyof typeof zustandBis, symbol: string, name: string)}
  <span class="zustand" class:an={anzeige.zustaende[art]} class:warnung={art === 'erschoepft'} data-zustand={art} data-an={anzeige.zustaende[art] ? '' : undefined}>
    <Piktogramm name={symbol} /> {name}
  </span>
{/snippet}

<Spielbuehne
  {schleife}
  minispiel="rennen"
  beschreibung={coach
    ? `Rennen: ${coach.name} führt ${drache}, du schaust zu. Escape pausiert.`
    : 'Rennen. Pfeiltasten hoch und runter steuern, Leertaste sprintet, Escape pausiert.'}
  bild={k.bild[strecke.schrittmacher][strecke.hilfen]}
  {ansage}
  bind:leinwand={canvas}
  mauszeiger="var(--zeiger-hoehe)"
  format={{ breite: BREITE, hoehe: HOEHE }}
  fuellend={BEDECKBAR}
  zeiger={{
    onpointerdown: (e) => {
      if (e.pointerType === 'touch') return knueppel.aufsetzen(e);
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      zeigerY = weltY(e);
    },
    onpointermove: (e) => {
      if (e.pointerType === 'touch') knueppel.bewegen(e);
      else if (zeigerY !== null) zeigerY = weltY(e);
    },
    onpointerup: zeigerWeg,
    onpointercancel: zeigerWeg,
    onlostpointercapture: zeigerWeg,
  }}
  ontaste={taste}
  data-hoehe={Math.round(anzeige.hoehe)}
  onloesen={loesen}
>
  {#snippet oben(pause)}
    <div class="anzeigen">
      <div class="energie">
        <span class="anzeigename"><Piktogramm name="blitz" /> Ausdauer</span>
        <span class="energiebalken" class:niedrig={anzeige.energie < 0.2}>
          <span class="fuellung" style:transform={fuellstand(anzeige.energie)}></span>
        </span>
        <span class="ziffern wert">{prozent(anzeige.energie)}</span>
      </div>
      <div class="werte ziffern">
        <span class="abzeichen uhr" data-uhr><Piktogramm name="uhr" /> <span class="laufzahl">{ergebnisText('rennen', anzeige.uhr)}</span></span>
        <span class="abzeichen tempo" title="Tempo"><span class="laufzahl">{Math.round(anzeige.tempo * KMH_JE_PX)} km/h</span></span>
        {#if istFeldrennen}
          {#if anzeige.feldPlatz !== null}<span class="abzeichen see" data-kurs>Platz {anzeige.feldPlatz} / {gegnerFeld.length + 1}</span>{/if}
        {:else if feld.length > 0}
          <!-- Der Platz bleibt frei, solange noch nichts hochzurechnen ist: Die Tore daneben rücken nicht -->
          <span class="abzeichen see kurs" class:offen={kurs === null} data-kurs={kurs === null ? undefined : ''}>auf Kurs für Platz {kurs ?? feld.length + 1}</span>
        {/if}
        {#each hindernisAbzeichen(k.hindernis, anzeige) as h (h.art)}
          <span class="abzeichen {h.art}" data-hindernis><Piktogramm name={h.symbol} /> {h.text}{#if h.zusatz} <span class="zusatz">{h.zusatz}</span>{/if}</span>
        {/each}
      </div>
      {@render pause()}
    </div>
  {/snippet}

  {#snippet ueberlagerung()}
    <div class="strecke" title="Strecke" aria-hidden="true" data-strecke>
      <span class="weg">
        <span class="geschafft" style:transform={fuellstand(anzeige.fortschritt)}></span>
        <span class="kantenlage" style:transform={verschoben(anzeige.fortschritt)}><span class="kante"></span></span>
      </span>
      {#each streckenmarken as m (m.name)}
        <span class="markenlage" style:transform={verschoben(m.anteil)}>
          <span class="marke" class:vorn={m.anteil > anzeige.fortschritt} title="{m.platz}. {m.name}" data-marke={m.platz}>{m.platz}</span>
        </span>
      {/each}
    </div>
    <!-- Hinter dem eigenen Drachen, wo nichts mehr kommt. Jeder Zustand hat seine feste Zeile. -->
    <div class="zustaende" aria-hidden="true">
      {@render zustand('sprint', 'blitz', k.sprint)}
      {#if mitSchrittmacher}{@render zustand('windschatten', 'wind', k.windschatten)}{/if}
      {#if mitHilfen}{@render zustand('thermik', 'thermik', k.thermik)}{/if}
      {@render zustand('erschoepft', 'kreuz', 'Erschöpft')}
    </div>
    <SteuerknueppelBild {knueppel} einladen={perFinger && !pilot && anzeige.zeit <= 0} />
  {/snippet}

  {#snippet unten()}
    <div class="steuerung">
      {#if coach}<Coachbild {coach} {drache} art="zeile" />{:else}
      <button type="button" class="knopf leise" tabindex="-1" {...halten((an) => (tasten.hoch = an))}>
        <Piktogramm name="pfeilHoch" /> {k.hoch}
      </button>
      <button type="button" class="knopf leise" tabindex="-1" {...halten((an) => (tasten.runter = an))}>
        <Piktogramm name="pfeilRunter" /> {k.runter}
      </button>
      <button type="button" class="knopf" tabindex="-1" {...halten((an) => (knopfSprint = an))}>
        <Piktogramm name="blitz" /> {k.sprint} halten
      </button>
      <p class="klein leise tipp">
        <span class="nur-tasten"><kbd>↑</kbd> <kbd>↓</kbd> steuern · <kbd>Leertaste</kbd> {k.sprint} · oder im Bild ziehen</span><span class="nur-finger">oder Daumen ins Bild legen und schieben</span>
      </p>
      {/if}
    </div>
  {/snippet}
</Spielbuehne>

<style>
  /* Eine Zeile. Was im Lauf dazukommt oder breiter wird (verpasste Tore), steht als Letztes vor dem freien Platz:
     Die übrigen Anzeigen rücken nicht. */
  .anzeigen {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2) var(--a3);
    align-items: center;
  }
  .anzeigen > :global(:last-child) {
    margin-left: auto;
  }
  .energie {
    display: flex;
    align-items: center;
    gap: var(--a2);
    font-weight: 650;
  }
  .anzeigename {
    display: inline-flex;
    gap: 0.3em;
    align-items: center;
  }
  .energiebalken {
    position: relative;
    width: clamp(6rem, 10.5cqw, 18rem);
    height: 1rem;
    border-radius: 999px;
    border: 1px solid rgb(90 62 30 / 0.5);
    background: rgb(255 255 255 / 0.6);
    overflow: hidden;
  }
  .fuellung {
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, var(--gold), var(--glut));
    transform-origin: left;
    transition: transform 0.1s linear;
  }
  .energiebalken.niedrig {
    border-color: var(--fehler);
    border-width: 2px;
  }
  .wert {
    min-width: 2.9rem;
    text-align: right;
  }
  .werte {
    display: flex;
    gap: var(--a2);
    flex-wrap: wrap;
    white-space: nowrap;
  }
  /* Platz für die längste Zahl (dreistellig), damit die Abzeichen daneben stehen bleiben */
  .uhr {
    --platz: 3.8em;
  }
  .tempo {
    --platz: 4.4em;
  }
  .kurs.offen {
    visibility: hidden;
  }
  /* Schmale Fläche oder große Schrift: Entbehrliches weicht, damit es bei einer Zeile bleibt */
  @container (max-width: 84rem) {
    .zusatz { display: none; }
  }
  @container (max-width: 78rem) {
    .tempo { display: none; }
  }

  /* Streckenleiste am oberen Bildrand; die Wimpel der Gegner hängen an ihr. Der höchste Flug bleibt darunter. */
  .strecke {
    position: absolute;
    inset: var(--spielbuehne-bedeckt-oben, 0%) 0 auto;
    height: 0.5rem;
    background: var(--papier-hell);
    border-bottom: 1px solid var(--holz-tief);
    pointer-events: none;
  }
  .weg {
    position: relative;
    display: block;
    height: 100%;
    overflow: hidden;
  }
  .geschafft {
    display: block;
    height: 100%;
    background: var(--moos);
    transform-origin: left;
  }
  /* Der Strich am Ende des Wegs wird verschoben statt mit der Füllung gestaucht */
  .kantenlage {
    position: absolute;
    inset: 0;
  }
  .kante {
    position: absolute;
    inset: 0 auto 0 -3px;
    width: 3px;
    background: var(--tinte);
  }
  /* So breit wie die Leiste und darauf verschoben: Ihr linker Rand ist der Ort der Marke */
  .markenlage {
    position: absolute;
    inset: 0;
    transition: transform 0.1s linear;
  }
  /* Marke eines Gegners: kleiner Papierwimpel mit seinem Platz in der Rangliste */
  .marke {
    position: absolute;
    top: 0.3rem;
    left: 0;
    transform: translateX(-50%);
    min-width: 1.15rem;
    padding: 1px 0.2rem 2px;
    font-family: var(--schrift-ziffern);
    font-size: 0.7rem;
    line-height: 1.05rem;
    text-align: center;
    color: var(--tinte);
    /* Rand als Wimpel in Holzfarbe unter dem Papier: Ein `border` fehlte an den schrägen Kanten */
    background: var(--holz-tief);
    clip-path: polygon(0 0, 100% 0, 100% 75%, 50% 100%, 0 75%);
    pointer-events: auto;
  }
  .marke::before {
    content: '';
    position: absolute;
    z-index: -1;
    inset: 1px 1px 1.4px;
    background: var(--papier-hell);
    clip-path: inherit;
  }
  .marke.vorn::before {
    background: var(--glut-hauch);
  }

  .zustaende {
    position: absolute;
    top: calc(1.9rem + var(--spielbuehne-bedeckt-oben, 0%));
    left: var(--a2);
    display: grid;
    gap: 0.3rem;
    justify-items: start;
    pointer-events: none;
  }
  .zustand {
    display: inline-flex;
    align-items: center;
    gap: 0.3em;
    padding: 0.1rem 0.6rem;
    border-radius: 999px;
    border: 1px solid var(--see);
    background: var(--see-hauch);
    color: #183e4b;
    font-size: var(--groesse-klein);
    font-weight: 600;
    visibility: hidden;
    opacity: 0;
    transition: opacity 0.15s ease-out, visibility 0.15s;
  }
  .zustand.warnung {
    border-color: var(--fehler);
    background: var(--fehler-hauch);
    color: var(--fehler);
  }
  .zustand.an {
    visibility: visible;
    opacity: 1;
  }
  :global([data-bewegung='wenig']) .zustand {
    transition: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .zustand { transition: none; }
  }

  .steuerung {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2) var(--a3);
    align-items: center;
    justify-content: center;
  }
  .steuerung button {
    height: var(--spielbuehne-zeile);
    touch-action: none;
    user-select: none;
  }
  .tipp {
    margin: 0;
  }
  /* Smartphone quer (ADR 0066) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .anzeigen,
    .werte {
      flex-wrap: nowrap;
      gap: var(--a2);
    }
    .energiebalken {
      width: 3.5rem;
    }
    .anzeigename {
      font-size: 0;
    }
    .anzeigename :global(svg) {
      font-size: 1rem;
    }
    .uhr {
      min-width: 5.6rem;
    }
    .steuerung {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }
    .steuerung .knopf {
      min-height: 4rem;
    }
  }
</style>
