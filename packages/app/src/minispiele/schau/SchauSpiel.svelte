<!--
  Laufende Ringvorführung: Bildschleife, Eingaben (Tastatur, Maus, Touch), Testmodus.
  Die Wertung steckt vollständig in logik.ts; hier wird nur gesammelt und angezeigt. Nach jeder Runde hält der Richter
  das Schild mit ihren Punkten hoch, und ein Countdown zählt bis zum nächsten Takt (`wertungspause`, Haken
  `data-schau-pause` mit `data-countdown`).
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert, einstellungen } from '../../lib/einstellungen.svelte.ts';
  import { stufe } from '../../lib/format.ts';
  import Spielbuehne from '../Spielbuehne.svelte';
  import { Spielschleife, canvasAnpassen } from '../spielschleife.svelte.ts';
  import { Taktgeber } from '../ton.ts';
  import type { MinispielErgebnis, Testmodus } from '../typen.ts';
  import {
    MERKMAL_INFO,
    type Programm,
    SCHAU,
    type SchauMerkmal,
    type Treffer,
    momentQualitaet,
    pNachRunde,
    rundenEnde,
    rundenZahl,
    simuliereEingaben,
    werteRhythmusAus,
    werteSchauAus,
    erscheinungsphase,
    wertungspause,
  } from './logik.ts';
  import { type SchauTeil, ergebnisText } from '@drachen/kern';
  import Tafel from '../Tafel.svelte';
  import { BREITE, ERSCHEINUNG_TEIL, HOEHE, type RichterBild, type Sprite, punkteText, richterSatz, zeichneSchau } from './zeichnen.ts';

  interface Props {
    programm: Programm;
    sprite: Sprite | null;
    /** Gemalte Figur des Richters; `null`, solange sie lädt (dann steht nur das Pult da). */
    richterBild: RichterBild | null;
    seed: number;
    /** Richterpunkte bei einer Leistung p (`schauErgebnis` des Kerns). */
    punkteBei: (p: number) => number;
    /** Erscheinung in Teilen (`schauTeilpunkte`); der Richter zeigt sie vor der ersten Runde einzeln. */
    erscheinungTeile?: readonly { readonly teil: SchauTeil; readonly punkte: number }[];
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let { programm, sprite, richterBild, seed, punkteBei, erscheinungTeile = [], testmodus, haltBei, onfertig }: Props = $props();

  let canvas = $state<HTMLCanvasElement | null>(null);

  // Spielstand (für die Anzeige reaktiv)
  let zeit = $state(0);
  let momentIndex = $state(-1);
  let wahlen = $state<(SchauMerkmal | null | undefined)[]>([]);
  let trefferAnzahl = $state(0);
  let fehltritte = $state(0);
  let ansage = $state('');
  /**
   * Stand der Richterpunkte nach jeder fertigen Runde (ADR 0021): Die Erscheinung ist das Ergebnis bei p = 0, jede Runde
   * bringt den Zuwachs bis dahin. So ergibt die Summe genau das Ergebnis in der Rangliste.
   */
  const erscheinung = untrack(() => punkteBei(0));
  let stande = $state<number[]>([]);
  const gesamt = $derived(stande.at(-1) ?? erscheinung);
  /** Zuwachs je fertiger Runde – das Schild, das der Richter in der Wertungspause hochhält. */
  const rundenPunkte = $derived(stande.map((x, r) => x - (stande[r - 1] ?? erscheinung)));
  /** Die Gesamttafel erscheint erst, wenn der Richter die Erscheinung verkündet und sein Schild gesenkt hat. */
  const erscheinungVerkuendet = $derived(zeit >= programm.erscheinung.ende);
  /** Zuletzt angesagter Schritt der Erscheinung (Teil-Index, `-1` für die Summe), damit jede Ansage einmal kommt. */
  let erscheinungAngesagt: number | null = null;

  // Nicht reaktiv: Daten für die Bildschleife
  const druecke: number[] = [];
  let treffer = new Map<number, Treffer>();
  let rueckmeldung: { text: string; zeit: number; gut: boolean } | null = null;
  let stolpernSeit = -10;
  let wahlInfo: { merkmal: SchauMerkmal; zeit: number; qualitaet: number } | null = null;
  let geprueftBis = 0;
  let tonBis = 0;

  const { richter } = untrack(() => programm);
  const vorlieben = Object.entries(richter.vorlieben).sort((a, b) => b[1] - a[1]) as [SchauMerkmal, number][];
  const mag = vorlieben.slice(0, 2).map(([m]) => MERKMAL_INFO[m].name);
  const magNicht = MERKMAL_INFO[vorlieben.at(-1)![0]].name;

  const sim = untrack(() => (testmodus ? simuliereEingaben(programm, testmodus, seed) : null));
  let simDruck = 0;

  const schleife = new Spielschleife(bild, { haltBei: untrack(() => haltBei) });
  let taktgeber: Taktgeber;

  const aktuellerMoment = $derived(momentIndex >= 0 ? programm.momente[momentIndex] : undefined);
  const wahlOffen = $derived(
    aktuellerMoment !== undefined && wahlen[momentIndex] === undefined && zeit < aktuellerMoment.beginn + aktuellerMoment.dauer,
  );
  const restzeit = $derived(aktuellerMoment ? Math.max(0, aktuellerMoment.beginn + aktuellerMoment.dauer - zeit) : 0);
  const abschnitt = $derived(Math.min(SCHAU.abschnitte, programm.abschnitte.filter((a) => zeit >= a.beginn - 0.01).length));
  /** Pause nach einer Runde: Der Richter hält das Schild hoch; ganze Sekunden bis zum nächsten Takt. */
  const pause = $derived(wertungspause(programm, zeit));
  const countdown = $derived(pause ? Math.ceil(pause.rest - 1e-6) : null);

  function imLaufabschnitt(t: number): boolean {
    return programm.abschnitte.some((a) => t >= a.beginn - SCHAU.fenster && t <= a.ende + SCHAU.fenster);
  }

  function takt(zeitstempel?: number): void {
    if (schleife.beendet || schleife.pausiert) return;
    const t = schleife.spielzeit(zeitstempel);
    if (!imLaufabschnitt(t) || wahlOffen) return;
    druecke.push(t);
    const vorher = treffer.size;
    const auswertung = werteRhythmusAus(programm.schlaege, druecke);
    treffer = new Map(auswertung.treffer.map((x) => [x.schlag, x]));
    trefferAnzahl = auswertung.treffer.length;
    fehltritte = auswertung.fehltritte;
    // Der neue Druck ist der späteste; frühere Zuordnungen ändern sich dadurch nicht.
    const neu = auswertung.treffer.find((x) => Math.abs(programm.schlaege[x.schlag]! + x.abweichung - t) < 1e-6);
    if (neu && treffer.size > vorher) {
      rueckmeldung = { text: neu.name, zeit: t, gut: neu.punkte >= 0.75 };
      if (neu.punkte >= 0.75) taktgeber.klick(0, 'treffer');
    } else {
      rueckmeldung = { text: 'Daneben', zeit: t, gut: false };
      stolpernSeit = t;
    }
  }

  /** Wahl im aktuellen Moment; `spielzeit` direkt angeben (Testmodus) oder aus dem Zeitstempel. */
  function waehlen(merkmal: SchauMerkmal, zeitstempel?: number, spielzeit?: number): void {
    const m = aktuellerMoment;
    if (!m || schleife.beendet || schleife.pausiert || wahlen[momentIndex] !== undefined) return;
    const t = spielzeit ?? schleife.spielzeit(zeitstempel);
    if (t > m.beginn + m.dauer) return;
    wahlen[momentIndex] = merkmal;
    const qualitaet = momentQualitaet(m, merkmal, programm.richter, programm.staerken);
    wahlInfo = { merkmal, zeit: t, qualitaet };
    ansage = `${MERKMAL_INFO[merkmal].name} gezeigt. ${programm.richter.name}: ${richterSatz(qualitaet)}`;
  }

  function tasten(e: KeyboardEvent, gedrueckt: boolean): void {
    if (!gedrueckt || e.repeat || schleife.pausiert) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'j' || e.key === 'f') {
      e.preventDefault();
      takt(e.timeStamp);
      return;
    }
    const nummer = Number(e.key);
    const m = aktuellerMoment;
    if (m && nummer >= 1 && nummer <= m.optionen.length) {
      e.preventDefault();
      waehlen(m.optionen[nummer - 1]!, e.timeStamp);
    }
  }

  function bild(t: number): void {
    zeit = t;

    // Testmodus: simulierte Eingaben einspielen
    if (sim) {
      while (simDruck < sim.druecke.length && sim.druecke[simDruck]! <= t) {
        const d = sim.druecke[simDruck++]!;
        if (imLaufabschnitt(d)) druecke.push(d);
      }
      const auswertung = werteRhythmusAus(programm.schlaege, druecke);
      treffer = new Map(auswertung.treffer.map((x) => [x.schlag, x]));
      trefferAnzahl = auswertung.treffer.length;
      fehltritte = auswertung.fehltritte;
      const letzter = auswertung.treffer.at(-1);
      if (letzter) {
        const tt = programm.schlaege[letzter.schlag]! + letzter.abweichung;
        if (t - tt < 0.7) rueckmeldung = { text: letzter.name, zeit: tt, gut: letzter.punkte >= 0.75 };
      }
    }

    // Erscheinung: Der Richter sagt, was er bewertet, und hebt das Schild
    const ersch = erscheinungsphase(programm, t);
    const schritt = ersch ? (ersch.schritt.art === 'teil' ? ersch.schritt.teil : -1) : null;
    if (schritt !== null && schritt !== erscheinungAngesagt) {
      erscheinungAngesagt = schritt;
      const teil = schritt >= 0 ? erscheinungTeile[schritt] : undefined;
      ansage = teil
        ? `${programm.richter.name}: ${ERSCHEINUNG_TEIL[teil.teil].name} – ${punkteText(teil.punkte)} Punkte.`
        : `${programm.richter.name}: Erscheinung ${punkteText(erscheinung)} Punkte. Gleich geht es los.`;
      taktgeber.klick(0, 'moment');
    }

    // Momente
    const neuerMoment = programm.momente.findIndex((m) => t >= m.beginn && t < m.beginn + m.dauer + SCHAU.momentPause);
    if (neuerMoment !== momentIndex) {
      momentIndex = neuerMoment;
      if (neuerMoment >= 0) {
        wahlInfo = null;
        const m = programm.momente[neuerMoment]!;
        ansage = `Präsentation ${neuerMoment + 1} von ${programm.momente.length}: ${programm.richter.name} achtet auf ${MERKMAL_INFO[m.blick].name}. Wähle mit 1 bis ${m.optionen.length}.`;
        taktgeber.klick(0, 'moment');
      }
    }
    const m = programm.momente[momentIndex];
    const simZeit = sim?.wahlZeiten[momentIndex];
    if (m && sim && simZeit !== undefined && wahlen[momentIndex] === undefined && t >= simZeit) {
      const w = sim.wahlen[momentIndex];
      // mit der geplanten Zeit wählen, auch wenn das Bild später kommt
      if (w) waehlen(w, undefined, simZeit);
    }
    if (m && wahlen[momentIndex] === undefined && t >= m.beginn + m.dauer) {
      wahlen[momentIndex] = null;
      ansage = 'Zeit abgelaufen – nichts gezeigt.';
    }

    // Verpasste Schritte lassen den Drachen stolpern
    for (const [i, s] of programm.schlaege.entries()) {
      const grenze = s + SCHAU.fenster;
      if (grenze > geprueftBis && grenze <= t && !treffer.has(i)) stolpernSeit = grenze;
    }
    geprueftBis = t;

    // Taktgeräusch etwas vorausplanen
    for (const s of programm.schlaege) {
      if (s > tonBis && s <= t + 0.12) {
        taktgeber.klick(s - t);
        tonBis = s;
      }
    }

    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        zeichneSchau(ctx, canvasAnpassen(canvas, BREITE), {
          zeit: t,
          programm,
          sprite,
          treffer,
          rueckmeldung,
          stolpernSeit,
          moment: momentIndex,
          wahl: wahlInfo,
          bewegung: !bewegungReduziert(),
          richterBild,
          erscheinung: { teile: erscheinungTeile, summe: erscheinung },
          rundenPunkte,
        });
      }
    }

    // Runde vorbei: Der Richter hält die Punkte hoch.
    while (stande.length < rundenZahl(programm) && t >= rundenEnde(programm, stande.length)) {
      const r = stande.length;
      stande = [...stande, punkteBei(pNachRunde(programm, druecke, wahlen.map((x) => x ?? null), r))];
      const weiter = r + 1 < rundenZahl(programm) ? ` Weiter in ${Math.round(SCHAU.wertungPause)} Sekunden.` : '';
      ansage = `${programm.richter.name}: Runde ${r + 1} bringt ${punkteText(stande[r]! - (stande[r - 1] ?? erscheinung), true)} Punkte.${weiter}`;
    }
    if (t >= programm.ende && !schleife.beendet) {
      schleife.beenden();
      const a = werteSchauAus(programm, druecke, wahlen.map((w) => w ?? null));
      onfertig({
        ausfuehrung: a.p,
        ergebnis: punkteBei(a.p),
        assistenz: false,
        dauer: programm.ende,
        teilwerte: {
          rhythmus: a.rhythmus.qualitaet,
          praesentation: a.praesentation,
          treffer: a.rhythmus.treffer.length,
          schritte: programm.schlaege.length,
          fehltritte: a.rhythmus.fehltritte,
        },
      });
    }
  }

  onMount(() => {
    taktgeber = new Taktgeber(einstellungen.ton && !testmodus);
    return () => taktgeber.schliessen();
  });

  const sterne = (wert: number): string => {
    const s = stufe(wert * 100).stufe;
    return '★'.repeat(s) + '☆'.repeat(5 - s);
  };
</script>

<Spielbuehne
  {schleife}
  minispiel="schau"
  beschreibung="Ringvorführung. Leertaste im Takt drücken, in Präsentationen 1 bis 3 wählen, Escape pausiert."
  bild="Schauring mit {programm.richter.name} am Pult; unten die Taktleiste mit herannahenden Krallenabdrücken."
  {ansage}
  bind:leinwand={canvas}
  mauszeiger="var(--zeiger-benutzen)"
  format={{ breite: BREITE, hoehe: HOEHE }}
  grund="var(--leinwand-ring)"
  abstand="var(--a3)"
  zeiger={{
    onpointerdown: (e) => {
      e.preventDefault();
      takt(e.timeStamp);
    },
  }}
  ontaste={tasten}
>
  {#snippet oben(pause)}
    <div class="kopfzeile">
      <div class="richter">
        <strong>{richter.name}</strong>
        {#if richter.bekannt}
          <span class="vorlieben">
            <span><Piktogramm name="herzVoll" titel="mag" /> {mag.join(', ')}</span>
            <span><Piktogramm name="kreuz" titel="mag nicht" /> {magNicht}</span>
          </span>
        {:else}
          <span class="leise">Vorlieben unbekannt</span>
        {/if}
      </div>
      <div class="stand ziffern" aria-live="off">
        <span class="abzeichen">Abschnitt {Math.max(1, abschnitt)} von {SCHAU.abschnitte}</span>
        <span class="abzeichen moos"><Piktogramm name="haken" /> {trefferAnzahl} / {programm.schlaege.length}</span>
        {#if fehltritte > 0}<span class="abzeichen glut"><Piktogramm name="kreuz" /> {fehltritte}</span>{/if}
      </div>
      {@render pause()}
    </div>
  {/snippet}

  {#snippet ueberlagerung()}
    <div class="richtertafeln" data-richterpunkte={gesamt} data-runde-punkte={rundenPunkte.at(-1) ?? null}>
      {#if erscheinungVerkuendet}
        <Tafel titel={stande.length === 0 ? 'Erscheinung' : 'Gesamt'} wert={ergebnisText('schau', gesamt)} haken="gesamt" />
      {/if}
    </div>
  {/snippet}

  {#snippet unten()}
    <div class="steuerung">
      {#if aktuellerMoment && (wahlOffen || wahlen[momentIndex])}
        <div class="praesentation" role="group" aria-labelledby="praes-titel">
          <div id="praes-titel" class="frage">
            <strong>Was zeigst du?</strong>
            <span>{programm.richter.name} achtet auf <strong>{MERKMAL_INFO[aktuellerMoment.blick].name}</strong>.</span>
            {#if wahlOffen}<span class="abzeichen ziffern"><Piktogramm name="uhr" /> {restzeit.toFixed(1)} s</span>{/if}
          </div>
          <div class="optionen">
            {#each aktuellerMoment.optionen as option, i (option)}
              {@const info = MERKMAL_INFO[option]}
              {@const gewaehlt = wahlen[momentIndex] === option}
              <button
                type="button"
                class="option"
                class:gewaehlt
                disabled={!wahlOffen}
                aria-pressed={gewaehlt}
                onclick={(e) => waehlen(option, e.timeStamp)}
              >
                <kbd>{i + 1}</kbd>
                <Piktogramm name={info.symbol} groesse="1.8rem" />
                <span class="option-text">
                  <strong>{info.name}</strong>
                  <span class="klein leise">{info.geste}</span>
                  <span class="klein">
                    <span aria-hidden="true" class="sterne">{sterne(programm.staerken[option])}</span>
                    <span class="unsichtbar">Stärke:</span>
                    {stufe(programm.staerken[option] * 100).name}
                  </span>
                </span>
                {#if gewaehlt}<span class="abzeichen moos"><Piktogramm name="haken" /> gezeigt</span>{/if}
              </button>
            {/each}
          </div>
        </div>
      {:else if pause && countdown !== null}
        <div class="schau-pause" data-schau-pause={pause.runde + 1} data-countdown={pause.naechsterTakt ? countdown : null} aria-hidden="true">
          <span>{programm.richter.name} zeigt die Punkte für Runde {pause.runde + 1}.</span>
          {#if pause.naechsterTakt}<strong class="ziffern">Weiter in {countdown}</strong>{/if}
        </div>
      {:else}
        <button
          type="button"
          class="knopf gross takt"
          tabindex="-1"
          onpointerdown={(e) => {
            e.preventDefault();
            takt(e.timeStamp);
          }}
        >
          <Piktogramm name="note" />
          Takt <span class="klein"><kbd>Leertaste</kbd></span>
        </button>
      {/if}
    </div>
  {/snippet}
</Spielbuehne>

<style>
  .kopfzeile {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3);
    align-items: center;
    justify-content: space-between;
  }
  .richter {
    display: grid;
    gap: 0.1rem;
  }
  .vorlieben {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3);
    font-size: var(--groesse-klein);
  }
  .vorlieben span:first-child {
    color: var(--glut-tief);
  }
  .stand {
    display: flex;
    gap: var(--a2);
    flex-wrap: wrap;
  }
  /* Der Richter hält seine Tafel über den Ring (oben rechts in der Bühne) */
  .richtertafeln {
    position: absolute;
    top: var(--a2);
    right: var(--a2);
    display: flex;
    gap: var(--a2);
    align-items: flex-start;
    pointer-events: none;
  }
  .schau-pause {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3);
    align-items: center;
    justify-content: center;
    min-height: 4rem;
    font-size: var(--groesse-gross);
  }
  .schau-pause strong {
    font-family: var(--schrift-titel);
    font-size: 1.6rem;
  }
  .steuerung {
    min-height: 7.5rem;
    display: grid;
    align-items: center;
  }
  .takt {
    width: 100%;
    min-height: 4rem;
    touch-action: manipulation;
  }
  .takt kbd {
    color: var(--tinte);
  }
  .praesentation {
    display: grid;
    gap: var(--a2);
  }
  .frage {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3);
    align-items: center;
    margin: 0;
    max-width: none;
  }
  .optionen {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: var(--a3);
  }
  .option {
    display: flex;
    align-items: center;
    gap: var(--a3);
    padding: var(--a3);
    text-align: left;
    border-radius: var(--rund);
    border: var(--rand-kraeftig);
    background: var(--papier-hell);
    box-shadow: inset 0 -3px 0 rgb(90 62 30 / 0.25);
    cursor: var(--zeiger-benutzen);
    min-height: 4.2rem;
  }
  .option:hover:not(:disabled) {
    background: #fff;
    border-color: var(--glut);
  }
  .option:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }
  .option:disabled {
    cursor: var(--zeiger-pfeil);
    opacity: 0.7;
  }
  .option.gewaehlt {
    opacity: 1;
    border-color: var(--moos);
    border-width: 3px;
    background: var(--moos-hauch);
  }
  .option-text {
    display: grid;
    flex: 1;
  }
  .sterne {
    color: var(--gold-tief);
    letter-spacing: 0.05em;
  }
</style>
