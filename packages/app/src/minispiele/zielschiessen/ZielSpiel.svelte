<!--
  Laufendes Zielschießen: Der Ablauf (Schritte des Schießstands, Etappen, Scheibenduell) steht als reine Funktionen in
  ablauf.ts; hier wird nur eingegeben und angezeigt. Zeichnen per Canvas 2D (zeichnen.ts), Eingaben über
  Tastatur (Pfeile zielen, Umschalt fein, Leertaste halten zum Laden), Maus (zeigen zielt, gedrückt halten lädt),
  Finger (Steuerknüppel im Bild zielt, ADR 0066) und einen Knopf zum Laden. Escape pausiert.
-->
<script lang="ts">
  import EigenMarke from '../../lib/komponenten/EigenMarke.svelte';
  import { untrack } from 'svelte';
  import {
    DISZIPLIN_NAMEN, type Platzierung, type ProbenMass, SCHIESSSTAND, SCHIESSSTAND_BREITE, SCHIESSSTAND_HOEHE, type SchiessGegner, besserAls,
    coachSchuetze, duellAusgang, ergebnisText, platzUnter, schiessstand,
  } from '@drachen/kern';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert } from '../../lib/einstellungen.svelte.ts';
  import { bedientPerFinger } from '../../lib/geraet.ts';
  import { spielklang } from '../../lib/spielklang.ts';
  import { zielKlaenge } from './klaenge.ts';
  import { fuellstand } from '../balken.ts';
  import Spielbuehne from '../Spielbuehne.svelte';
  import Coachbild from '../Coachbild.svelte';
  import SteuerknueppelBild from '../Steuerknueppel.svelte';
  import { Steuerknueppel } from '../steuerknueppel.svelte.ts';
  import type { Coach } from '../coach.ts';
  import { ausstieg } from '../ausstieg.svelte.ts';
  import { Spielflaeche, Spielschleife } from '../spielschleife.svelte.ts';
  import type { MinispielErgebnis, Testmodus } from '../typen.ts';
  import { STAND_AUSSTATTUNG, type ZielAusstattung, type ZielGestalt, zielBenennung } from './kulisse.ts';
  import { type DuellBild, type Meldung, type Schuetzenfigur, zeichneZielschiessen } from './zeichnen.ts';
  import { BEREIT, schussText, verpufftText, windText, zieleAusgang, zieleStehen } from './texte.ts';
  import {
    type Uebergang, type ZielAblauf, type Zielaufgabe, beginne, duellstand, eingeschlagen, istMeisterschaft as mitEtappen, nachCut, punkte, standzeit,
    weiter,
  } from './ablauf.ts';
  import type { BildId } from '../../raeume/typen.ts';

  export interface ZielSpielGegner extends SchiessGegner {
    readonly figur: Schuetzenfigur | null;
  }

  interface Props {
    stand: schiessstand.Stand;
    /** Die anderen Starter mit ihren Punkten (für „auf Platz …“). */
    feld: readonly Platzierung[];
    figur: Schuetzenfigur | null;
    /** Gegner der Zielschieß-Meisterschaft (C10, ADR 0043) für 3-Etappen-Cut und Scheibenduell. */
    schiessGegner?: readonly ZielSpielGegner[];
    /** Name des eigenen Drachen (für Cut-Tafeln und Finalduell). */
    dracheName?: string;
    seed: number;
    /** Optionale gemalte 16:9-Kulisse (z. B. Abenteuer-Probe). */
    kulisseBild?: BildId | null;
    /** Was vom Schießstand zu sehen ist: Wimpel, Wind-Anzeige, Brüstung (Abenteuer-Proben haben keine Wimpel). */
    ausstattung?: ZielAusstattung;
    /** Wie die Ziele aussehen (Zielbahn oder Dornenranken der Ranken-Probe). */
    gestalt?: ZielGestalt;
    /**
     * Probe im Abenteuer: woran sie sich misst (ADR 0045: `ziele` – alle Ziele müssen fallen) und bei Punkten die
     * Schwelle. Danach richtet sich die Meldung am Ende; ohne Probe beides weg.
     */
    probe?: { readonly mass: ProbenMass; readonly schwelle: number };
    /** Dem Personal zuschauen: Dann führt es, und Eingaben zählen nicht. */
    coach: Coach | undefined;
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let {
    stand: basisStand, feld, figur, schiessGegner = [], dracheName = 'Dein Drache', seed, kulisseBild = null, ausstattung = STAND_AUSSTATTUNG, gestalt = 'bahn', probe, coach, testmodus, haltBei, onfertig,
  }: Props = $props();
  /** Woran gemessen wird: Punkte (Wettbewerb, Punkte-Probe) oder alle Ziele (ADR 0045). */
  const mass: ProbenMass = untrack(() => probe?.mass ?? 'ergebnis');
  const COUNTDOWN = 1.5;
  /** So lange ist ein Schuss des Gegners im Duell zu sehen (s); im Testmodus kurz. */
  const GEGNER_DAUER = { spiel: 1.15, test: 0.25 } as const;
  const aufgabe = $derived<Zielaufgabe<ZielSpielGegner>>({
    stand: basisStand, drache: dracheName, gegner: schiessGegner, seed, vorlauf: COUNTDOWN, gegnerDauer: testmodus ? GEGNER_DAUER.test : GEGNER_DAUER.spiel,
  });
  let ab = $state.raw<ZielAblauf<ZielSpielGegner>>(untrack(() => beginne(aufgabe)));
  const stand = $derived(ab.stand);
  const istMeisterschaft = untrack(() => mitEtappen(aufgabe));
  const k = $derived(zielBenennung(stand.aufgabe.bahn, gestalt));
  /** Was die Uhr misst (Bildschirmleser). */
  const UHR_TITEL = { jeZiel: 'Zeit für dieses Ziel', gesamt: 'Zeit für alle Ziele' } as const satisfies Record<schiessstand.Zeitrahmen, string>;

  /**
   * Was das untere Band vom Bild bedecken darf (Einheiten der Leinwand): einen Streifen Boden unter dem Schussbrett. Oben
   * bleibt alles frei, denn gegen den Abfall hält die Hand weit über die hängenden Ranken und Laternen.
   */
  const BEDECKBAR = { oben: 0, unten: 4 } as const;
  const aus = ausstieg();

  let canvas = $state<HTMLCanvasElement | null>(null);
  let ansage = $state('');
  let anzeige = $state.raw({ rest: 1, phase: 'schwenk' as schiessstand.Zustand['phase'], punkte: 0, ziel: 0, offen: untrack(() => basisStand.lagen.length), kreuz: '' });

  let schuetze: schiessstand.Schuetze | null = untrack(() => (coach
    ? coachSchuetze(coach.p, basisStand, coach.seed)
    : testmodus ? schiessstand.erzeugeSchuetze(testmodus, basisStand, seed) : null));
  const tasten = { links: false, rechts: false, hoch: false, runter: false, fein: false, laden: false };
  let knopfLaden = false;
  let zeigerLaden = false;
  /** Womit zuletzt im Bild gezielt wurde; bis dahin gilt, was das Gerät hat. */
  let finger = $state(bedientPerFinger());
  /** Finger im Bild: Er schiebt das Kreuz, statt es zu verdecken. */
  const knueppel = new Steuerknueppel('frei');
  /** Der Umriss lädt ein, bis der Knüppel das erste Mal benutzt ist. */
  let knueppelBenutzt = $state(false);
  let zeiger: [number, number] | null = null;
  let banner: { meldung: Meldung; bis: number } | null = null;
  let fertigSeit: number | null = null;

  // Zielschieß-Meisterschaft (ADR 0043): zwei Etappen mit Zwischenwertung, dann das Scheibenduell
  const imDuell = $derived(ab.duell);
  const duell = $derived(duellstand(ab));

  const schleife = new Spielschleife(bild, { vorlauf: COUNTDOWN, haltBei: untrack(() => haltBei) });
  const flaeche = new Spielflaeche(SCHIESSSTAND_BREITE);

  function eingabe(z: schiessstand.Zustand): schiessstand.Eingabe {
    if (schuetze) return schuetze(z);
    const laden = tasten.laden || knopfLaden || zeigerLaden;
    const hub = knueppel.schub;
    if (hub) return { zeigerX: null, zeigerY: null, dx: hub.x, dy: hub.y, fein: false, laden };
    return {
      zeigerX: zeiger?.[0] ?? null, zeigerY: zeiger?.[1] ?? null,
      dx: (tasten.rechts ? 1 : 0) - (tasten.links ? 1 : 0), dy: (tasten.runter ? 1 : 0) - (tasten.hoch ? 1 : 0),
      fein: tasten.fein, laden,
    };
  }

  /** Ansage, wenn das Zielen beginnt: welches Ziel dran ist bzw. dass die Wahl frei ist. */
  function zielAnsage(z: schiessstand.Zustand): string {
    const rahmen = schiessstand.zeitrahmen(stand.aufgabe.aufstellung);
    switch (rahmen) {
      case 'jeZiel': return `${k.ziel} ${z.ziel + 1} von ${stand.aufgabe.ziele.length}.`;
      case 'gesamt': return `${stand.aufgabe.ziele.length} ${k.ziele}, in beliebiger Reihenfolge.`;
      default: return rahmen satisfies never;
    }
  }

  /** Ansage und Banner nach einem Ereignis (neuer Schuss, Verpuffen). */
  function melden({ vorher, nachher: z }: Uebergang, spielzeit: number): void {
    if (z.verpufft > vorher.verpufft) {
      const v = verpufftText(coach !== undefined);
      banner = { meldung: v.meldung, bis: spielzeit + 1.6 };
      ansage = v.ansage;
    }
    const neu = z.schuesse.length > vorher.schuesse.length ? z.schuesse.at(-1)! : null;
    // Ausgang erst beim Einschlag zeigen (der Feuerball fliegt noch), „Zeit um“ sofort
    const ausgang = z.phase === 'treffer' && vorher.phase === 'flug' ? z.schuesse.at(-1)! : neu?.art === 'zeit' ? neu : null;
    if (ausgang) {
      const m = schussText(stand, ausgang, mass, coach !== undefined);
      banner = { meldung: m, bis: spielzeit + SCHIESSSTAND.trefferZeit };
      ansage = `${k.ziel} ${ausgang.ziel + 1}: ${m.titel.replace(/[.!]$/, '')}.${m.grund ? ` ${m.grund}` : ''}`;
    }
    if (z.phase === 'zielen' && vorher.phase === 'schwenk') ansage = zielAnsage(z);
  }

  /** Oben neben der Uhr: in einer Probe „alle Ziele“, wie viele noch stehen; sonst `null` (dann die Punkte). */
  function stehenText(offen: number): string | null {
    switch (mass) {
      case 'ergebnis': return null;
      case 'ziele': return zieleStehen(gestalt, offen);
      default: return mass satisfies never;
    }
  }

  /**
   * Meldung am Ende: Ohne Probe zählen die Punkte; in einer Probe sagt sie den Ausgang so, wie der Kern ihn wertet –
   * bei Punkten an der Schwelle (`besserAls`), bei „alle Ziele“ an den gefallenen Zielen (ADR 0045).
   */
  function schlussMeldung(): Meldung {
    const { z } = ab;
    if (ab.duell) {
      const { gewonnen } = duellAusgang(z, ab.duell.gegner);
      return {
        titel: gewonnen ? `Duell gewonnen! ${duell.eigen} : ${duell.gegner}` : `Duell knapp verloren · ${duell.eigen} : ${duell.gegner}`,
        grund: ab.duell.stechen ? 'Im Stechschuss entschieden.' : null,
      };
    }
    const erreicht = ergebnisText('zielschiessen', schiessstand.punkte(z));
    if (!probe) return { titel: `Geschafft! ${erreicht}`, grund: null };
    switch (mass) {
      case 'ergebnis':
        return besserAls('zielschiessen', probe.schwelle, schiessstand.punkte(z))
          ? { titel: `Nicht geschafft: ${erreicht}`, grund: `Zu schlagen waren ${ergebnisText('zielschiessen', probe.schwelle)}.` }
          : { titel: `Geschafft! ${erreicht}`, grund: null };
      case 'ziele': {
        const offen = schiessstand.offeneZiele(stand, z).length;
        const text = zieleAusgang(gestalt, stand.lagen.length - offen, stand.lagen.length);
        return offen === 0 ? { titel: `Geschafft! ${text}.`, grund: null } : { titel: 'Nicht geschafft', grund: `${text}.` };
      }
      default: return mass satisfies never;
    }
  }

  /** Nach der Zwischenwertung: in die nächste Etappe, ins Duell oder, ausgeschieden, zum Ergebnis. */
  function weiterNachCut(): void {
    ab = nachCut(aufgabe, ab);
    if (ab.phase === 'fertig') {
      fertig();
      return;
    }
    if (ab.duell) ansage = `Großes Scheibenduell gegen ${ab.duell.gegner.name}! Beide starten bei 0:0.`;
    schleife.fortsetzen();
  }
  // „Weiter“ im Band und Esc lösen die Pause: Dann geht es auch hinter der Zwischenwertung weiter
  $effect(() => {
    if (ab.phase === 'cut' && !schleife.pausiert) untrack(weiterNachCut);
  });
  // Die Zwischenwertung kommt mitten im Lauf: Ihr Knopf bekommt den Fokus, damit Eingabe und Leertaste ihn auslösen
  let cutKnopf = $state<HTMLButtonElement | null>(null);
  $effect(() => cutKnopf?.focus({ preventScroll: true }));

  /** Die Zwischenwertung nach einer Etappe hat gerade begonnen. */
  function cutMelden(): void {
    const { platz, weiter: dabei } = ab.cut!;
    const etappe = ab.etappen;
    schleife.pausieren();
    ansage = dabei
      ? `Etappe ${etappe} geschafft: Platz ${platz}! ${coach ? `${dracheName} kommt` : 'Du kommst'} weiter.`
      : `Etappe ${etappe} beendet: Platz ${platz}. Leider ausgeschieden.`;
    if (testmodus && (haltBei === undefined || haltBei > ab.z.t + 2)) {
      setTimeout(() => {
        if (ab.phase === 'cut' && ab.etappen === etappe) weiterNachCut();
      }, 60);
    }
  }

  /** Der Lauf ist zu Ende: Ergebnis melden. */
  function fertig(): void {
    if (schleife.beendet) return;
    schleife.beenden();
    const { z } = ab;
    const summe = punkte(ab);
    const gefallen = schiessstand.gefalleneZiele(stand, z);
    const wertung = ((): Pick<MinispielErgebnis, 'ausfuehrung' | 'ergebnis'> => {
      switch (mass) {
        case 'ergebnis': return { ausfuehrung: { punkte: summe }, ergebnis: summe };
        case 'ziele': return { ausfuehrung: { gefallen }, ergebnis: gefallen };
        default: return mass satisfies never;
      }
    })();
    onfertig({
      ...wertung, assistenz: false, dauer: z.t,
      teilwerte: {
        treffer: z.schuesse.filter((x) => x.art === 'treffer').length, ziele: stand.aufgabe.ziele.length,
        zersprungen: z.schuesse.filter((x) => x.zersprungen).length, verpufft: z.verpufft,
      },
    });
  }

  /** Banner zum Schuss des Gegners im Duell und zum Stechen. */
  function duellMelden(vorher: ZielAblauf<ZielSpielGegner>, spielzeit: number): void {
    const d = ab.duell;
    if (!d || !vorher.duell) return;
    if (d.zug && !vorher.duell.zug) banner = { meldung: { titel: `${d.gegner.name} schießt …`, grund: null }, bis: spielzeit + aufgabe.gegnerDauer };
    const s = d.gefallen > vorher.duell.gefallen ? vorher.duell.zug?.schuss : undefined;
    if (s) banner = { meldung: { titel: `${d.gegner.name}: ${s.art === 'treffer' ? `Ring ${s.wert}!` : 'Daneben!'}`, grund: null }, bis: spielzeit + 1.3 };
    if (d.stechen && !vorher.duell.stechen) {
      if (coach) schuetze = coachSchuetze(coach.p, stand, coach.seed, true);
      else if (testmodus) schuetze = schiessstand.erzeugeSchuetze(testmodus, stand, seed ^ 0x57ec);
      banner = { meldung: { titel: `Gleichstand ${duell.eigen} : ${duell.gegner} – Stechschuss!`, grund: 'Wer näher an der Mitte liegt, gewinnt.' }, bis: spielzeit + 2.2 };
      ansage = `Gleichstand ${duell.eigen} zu ${duell.gegner}! Es folgt ein Stechschuss.`;
    }
  }

  function bild(spielzeit: number): void {
    const vorher = ab;
    const r = weiter(aufgabe, ab, spielzeit, eingabe);
    ab = r.ab;
    for (const u of r.uebergaenge) melden(u, spielzeit);
    spielklang.spiele(zielKlaenge(vorher, ab, r.uebergaenge));
    duellMelden(vorher, spielzeit);
    if (ab.phase === 'cut' && vorher.phase !== 'cut') cutMelden();
    if (ab.phase === 'fertig' && fertigSeit === null) {
      fertigSeit = spielzeit;
      const m = schlussMeldung();
      banner = { meldung: m, bis: Infinity };
      ansage = ab.duell
        ? (duellAusgang(ab.z, ab.duell.gegner).gewonnen ? 'Finalduell gewonnen!' : 'Finalduell beendet.')
        : `${m.titel}${m.grund ? ` ${m.grund}` : ''}`;
    }
    const { z } = ab;
    const gelandet = { schuesse: eingeschlagen(z) };
    anzeige = {
      rest: z.phase === 'fertig' ? 0 : schiessstand.restzeit(stand, z) / schiessstand.laufzeit(stand, z),
      phase: z.phase,
      // Gezählt wird beim Einschlag, wie auf dem Schussbrett.
      punkte: schiessstand.punkte(gelandet),
      ziel: z.ziel,
      offen: schiessstand.offeneZiele(stand, gelandet).length,
      kreuz: `${Math.round(z.x)} ${Math.round(z.y)}`,
    };
    if (banner && spielzeit > banner.bis) banner = null;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const zeit = standzeit(aufgabe, ab);
        const zug = ab.duell?.zug;
        const duellBild: DuellBild | null = ab.duell
          ? {
            gegnerFigur: ab.duell.gegner.figur,
            gegnerName: ab.duell.gegner.name,
            spuren: duell.spuren,
            gegnerFlug: zug
              ? { zielX: zug.schuss.x, zielY: zug.schuss.y, u: Math.min(1, (spielzeit - zug.ab) / aufgabe.gegnerDauer), art: zug.schuss.art }
              : null,
          }
          : null;
        zeichneZielschiessen(ctx, flaeche.massstab(canvas, zeit > 0 && !schleife.pausiert), {
          stand, zustand: z, zeit, figur, bewegung: !bewegungReduziert(), finger, zuschauen: coach !== undefined, meldung: zeit < 0 ? BEREIT : (banner?.meldung ?? null), kulisseBild, ausstattung, gestalt, duell: duellBild,
        });
      }
    }
    if (fertigSeit !== null && spielzeit - fertigSeit > 1) fertig();
  }

  function taste(e: KeyboardEvent, gedrueckt: boolean): void {
    const t = e.key;
    // In der Pause gehören Eingabe und Leertaste den Knöpfen; nur eine noch gehaltene Taste löst dort nichts aus
    const pause = schleife.pausiert;
    if (pause && gedrueckt) {
      if (e.repeat && (t === ' ' || t === 'Enter')) e.preventDefault();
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
    if (!pause) e.preventDefault();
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
    knueppel.loslassen();
  }

  function zeigerWeg(e: PointerEvent): void {
    if (e.pointerType === 'touch') knueppel.loslassen(e);
    else zeigerLaden = false;
  }

</script>

<!-- Über der Leinwand kein Mauszeiger: Das Fadenkreuz zeigt den Einschlag, ein zweiter Zeiger daneben verwirrt nur. -->

<Spielbuehne
  {schleife}
  minispiel="zielschiessen"
  beschreibung={coach
    ? `${DISZIPLIN_NAMEN.zielschiessen}: ${coach.name} führt ${dracheName}, du schaust zu. Escape pausiert.`
    : `${DISZIPLIN_NAMEN.zielschiessen}. Pfeiltasten zielen, Umschalt zielt fein, Leertaste halten lädt, loslassen schießt, Escape pausiert.`}
  bild={k.bild}
  {ansage}
  bind:leinwand={canvas}
  mauszeiger="var(--zeiger-verborgen)"
  format={{ breite: SCHIESSSTAND_BREITE, hoehe: SCHIESSSTAND_HOEHE }}
  fuellend={BEDECKBAR}
  zeiger={{
    onpointermove: (e) => {
      finger = e.pointerType === 'touch';
      if (finger) knueppel.bewegen(e);
      else zeiger = weltPunkt(e);
    },
    onpointerdown: (e) => {
      // Ein Finger zielt nur: Er kann nicht schweben, lüde also schon beim Zielen. Geladen wird am Knopf.
      finger = e.pointerType === 'touch';
      if (finger) {
        zeiger = null;
        knueppelBenutzt = true;
        knueppel.aufsetzen(e);
        return;
      }
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      zeiger = weltPunkt(e);
      zeigerLaden = true;
    },
    onpointerup: zeigerWeg,
    onpointercancel: zeigerWeg,
  }}
  ontaste={taste}
  onloesen={loesen}
  data-phase={anzeige.phase}
  data-kreuz={anzeige.kreuz}
>
  {#snippet oben(pause)}
    <div class="anzeigen">
      <span class="uhr" data-uhr>
        <Piktogramm name="uhr" titel={UHR_TITEL[schiessstand.zeitrahmen(stand.aufgabe.aufstellung)]} />
        <span class="sand" class:knapp={anzeige.rest < 0.25}><span style:transform={fuellstand(anzeige.rest)}></span></span>
      </span>
      {#if ausstattung.wind}<span class="abzeichen" data-wind><Piktogramm name="wind" /> {windText(stand.aufgabe.wind)}</span>{/if}
      {#if imDuell}
        <span class="abzeichen glut ziffern" data-duell-stand="{duell.eigen}:{duell.gegner}">
          {imDuell.stechen ? 'Stechen' : `Finale ${Math.min(3, Math.max(1, anzeige.ziel - 3))}/3`} · {coach ? dracheName : 'Du'} {duell.eigen} : {duell.gegner} <span class="gegnername">{imDuell.gegner.name}</span>
        </span>
      {:else}
        {#if stehenText(anzeige.offen) !== null}
          <span class="abzeichen glut" data-ziele-stehen={anzeige.offen}>{stehenText(anzeige.offen)}</span>
        {:else}
          <span class="abzeichen glut punkte ziffern" data-punkte={anzeige.punkte}><Piktogramm name="stern" /> {ergebnisText('zielschiessen', anzeige.punkte)}</span>
        {/if}
        {#if istMeisterschaft}
          <span class="abzeichen" data-schiess-etappe={anzeige.ziel < 2 ? 1 : 2}>
            {anzeige.ziel < 2 ? 'Etappe 1 · Weitziele' : 'Etappe 2 · Tonkrüge'}
          </span>
        {:else if feld.length > 0}
          <span class="abzeichen see ziffern" data-stand-im-feld>jetzt Platz {platzUnter('zielschiessen', anzeige.punkte, feld.map((g) => g.ergebnis))}</span>
        {/if}
      {/if}
      {@render pause()}
    </div>
  {/snippet}

  {#snippet ueberlagerung()}
    <SteuerknueppelBild {knueppel} einladen={finger && !coach && !testmodus && !knueppelBenutzt && ab.phase !== 'cut'} />
    {#if ab.phase === 'cut' && ab.cut && !aus?.fragt}
      <div class="schiess-cut-schicht" data-schiess-cut={ab.etappen}>
        <div class="schiess-cut-karte">
          <h3>Etappe {ab.etappen} beendet · Beste {ab.cut.grenze} weiter</h3>
          <ol class="cut-liste ziffern">
            {#each ab.cut.zeilen as zeile, idx (zeile.name + zeile.gestuet)}
              <li class:eigen={zeile.eigen} class:cut-grenze={idx === ab.cut.grenze - 1} class:raus={idx >= ab.cut.grenze}>
                <span>{idx + 1}.</span>
                <span>{#if zeile.eigen}<EigenMarke />{/if}{zeile.name} <small class="leise">({zeile.gestuet})</small></span>
                <strong>{ergebnisText('zielschiessen', zeile.punkte)}</strong>
              </li>
            {/each}
          </ol>
          {#if ab.cut.weiter}
            <button type="button" class="knopf haupt" data-etappe-weiter bind:this={cutKnopf} onclick={weiterNachCut}>
              {ab.etappen === 1 ? 'Zu den Tonkrügen' : 'Ins Scheibenduell'}
            </button>
          {:else}
            <button type="button" class="knopf haupt" data-schiess-beenden bind:this={cutKnopf} onclick={weiterNachCut}>Wertung abschließen</button>
          {/if}
        </div>
      </div>
    {/if}
  {/snippet}

  {#snippet unten()}
    <div class="steuerung">
      {#if coach}<Coachbild {coach} drache={dracheName} art="zeile" />{:else}
      <button
        type="button"
        class="knopf laden"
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
        <span class="nur-tasten">Maus oder <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> zielen, <kbd>Umschalt</kbd> fein · <kbd>Leertaste</kbd> oder Maustaste halten, loslassen schießt</span>
        <span class="nur-finger">Finger im Bild schieben zielt · loslassen schießt</span>
      </p>
      {/if}
    </div>
  {/snippet}
</Spielbuehne>

<style>
  /* Eine Zeile. Was im Lauf breiter wird, hat seinen Platz oder steht als Letztes vor dem freien Platz: Sanduhr und Wind
     rücken nie. */
  .anzeigen {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2);
    align-items: center;
    white-space: nowrap;
  }
  .anzeigen > :global(:last-child) {
    margin-left: auto;
  }
  .uhr {
    display: inline-flex;
    gap: var(--a2);
    align-items: center;
  }
  .sand {
    width: clamp(6rem, 18cqw, 28rem);
    height: 0.8rem;
    border-radius: 999px;
    background: rgb(90 62 30 / 0.15);
    overflow: hidden;
  }
  .sand span {
    display: block;
    height: 100%;
    background: var(--moos);
    transform-origin: left;
  }
  .sand.knapp span {
    background: var(--fehler);
  }
  /* Platz für „60 Punkte“, damit das Abzeichen daneben stehen bleibt */
  .punkte {
    min-width: 7.7rem;
  }
  /* Ein sehr langer Name wird gekürzt; ganz steht er auf dem Schild unter dem Gegner */
  .gegnername {
    display: inline-block;
    max-width: 12rem;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: bottom;
  }

  .steuerung {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2) var(--a3);
    align-items: center;
    justify-content: center;
  }
  .laden {
    height: var(--spielbuehne-zeile);
    touch-action: none;
    user-select: none;
  }
  .tipp {
    margin: 0;
    max-width: none;
  }
  .schiess-cut-schicht {
    position: absolute;
    inset: 0;
    background: rgb(42 31 22 / 0.65);
    display: grid;
    place-items: center;
    padding: var(--a4);
    z-index: 4;
  }
  .schiess-cut-karte {
    background: var(--papier-hell);
    border: var(--rand-kraeftig);
    border-radius: var(--rund);
    padding: var(--a4);
    max-width: 28rem;
    width: 100%;
    display: grid;
    gap: var(--a3);
    box-shadow: 0 12px 30px rgb(0 0 0 / 0.35);
  }
  .schiess-cut-karte h3 {
    margin: 0;
    font-family: var(--schrift-titel);
  }
  .cut-liste {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.25rem;
    font-size: var(--groesse-klein);
  }
  .cut-liste li {
    display: grid;
    grid-template-columns: 1.8rem 1fr auto;
    gap: var(--a2);
    padding: 0.2rem var(--a2);
    border-radius: 4px;
  }
  .cut-liste li.eigen {
    background: var(--moos-hauch);
    font-weight: 700;
  }
  .cut-liste li.cut-grenze {
    border-bottom: 2px dashed var(--glut);
    padding-bottom: 0.4rem;
    margin-bottom: 0.15rem;
  }
  .cut-liste li.raus {
    opacity: 0.68;
  }
  /* Smartphone quer (ADR 0066) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .anzeigen {
      flex-wrap: nowrap;
    }
    .sand {
      width: 4rem;
    }
    .punkte {
      min-width: 6rem;
    }
    .steuerung {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }
    .laden {
      height: 7rem;
    }
  }
</style>
