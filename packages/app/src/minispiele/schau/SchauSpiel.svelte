<!--
  Laufende Ringvorführung: Bildschleife, Eingaben (Tastatur, Maus, Touch), Testmodus.
  Die Wertung steckt vollständig in logik.ts; hier wird nur gesammelt und angezeigt.
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert, einstellungen } from '../../lib/einstellungen.svelte.ts';
  import { stufe } from '../../lib/format.ts';
  import { Spielschleife, canvasAnpassen } from '../spielschleife.ts';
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
  } from './logik.ts';
  import { ergebnisText } from '@drachen/kern';
  import Tafel from '../Tafel.svelte';
  import { BREITE, HOEHE, type Sprite, richterSatz, zeichneSchau } from './zeichnen.ts';

  interface Props {
    programm: Programm;
    sprite: Sprite | null;
    seed: number;
    /** Richterpunkte bei einer Leistung p (`schauErgebnis` des Kerns). */
    punkteBei: (p: number) => number;
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let { programm, sprite, seed, punkteBei, testmodus, haltBei, onfertig }: Props = $props();

  let canvas = $state<HTMLCanvasElement | null>(null);
  let wurzel = $state<HTMLDivElement | null>(null);

  // Spielstand (für die Anzeige reaktiv)
  let zeit = $state(0);
  let pausiert = $state(false);
  /** Beim Halt (`haltBei`) stehen geblieben: Haken `data-angehalten` für Aufnahmen und Prüfungen. */
  let angehalten = $state(false);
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
  const letzteRunde = $derived(stande.length > 0 ? stande.at(-1)! - (stande.at(-2) ?? erscheinung) : null);
  const zehntel = (x: number): string => `${x < -0.05 ? '−' : '+'}${Math.abs(x).toFixed(1).replace('.', ',')}`;

  // Nicht reaktiv: Daten für die Bildschleife
  const druecke: number[] = [];
  let treffer = new Map<number, Treffer>();
  let rueckmeldung: { text: string; zeit: number; gut: boolean } | null = null;
  let stolpernSeit = -10;
  let wahlInfo: { merkmal: SchauMerkmal; zeit: number; qualitaet: number } | null = null;
  let geprueftBis = 0;
  let tonBis = 0;
  let fertig = false;

  const { richter } = untrack(() => programm);
  const vorlieben = Object.entries(richter.vorlieben).sort((a, b) => b[1] - a[1]) as [SchauMerkmal, number][];
  const mag = vorlieben.slice(0, 2).map(([m]) => MERKMAL_INFO[m].name);
  const magNicht = MERKMAL_INFO[vorlieben.at(-1)![0]].name;

  const sim = untrack(() => (testmodus ? simuliereEingaben(programm, testmodus, seed) : null));
  let simDruck = 0;

  let schleife: Spielschleife;
  let taktgeber: Taktgeber;

  const aktuellerMoment = $derived(momentIndex >= 0 ? programm.momente[momentIndex] : undefined);
  const wahlOffen = $derived(
    aktuellerMoment !== undefined && wahlen[momentIndex] === undefined && zeit < aktuellerMoment.beginn + aktuellerMoment.dauer,
  );
  const restzeit = $derived(aktuellerMoment ? Math.max(0, aktuellerMoment.beginn + aktuellerMoment.dauer - zeit) : 0);
  const abschnitt = $derived(Math.min(SCHAU.abschnitte, programm.abschnitte.filter((a) => zeit >= a.beginn - 0.01).length));

  function imLaufabschnitt(t: number): boolean {
    return programm.abschnitte.some((a) => t >= a.beginn - SCHAU.fenster && t <= a.ende + SCHAU.fenster);
  }

  function takt(zeitstempel?: number): void {
    if (fertig || pausiert) return;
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
    if (!m || fertig || pausiert || wahlen[momentIndex] !== undefined) return;
    const t = spielzeit ?? schleife.spielzeit(zeitstempel);
    if (t > m.beginn + m.dauer) return;
    wahlen[momentIndex] = merkmal;
    const qualitaet = momentQualitaet(m, merkmal, programm.richter, programm.staerken);
    wahlInfo = { merkmal, zeit: t, qualitaet };
    ansage = `${MERKMAL_INFO[merkmal].name} gezeigt. ${programm.richter.name}: ${richterSatz(qualitaet)}`;
  }

  function pauseUmschalten(): void {
    if (fertig) return;
    if (schleife.pausiert) {
      schleife.fortsetzen();
      pausiert = false;
      wurzel?.focus({ preventScroll: true });
    } else {
      schleife.pausieren();
      pausiert = true;
    }
  }

  function tasten(e: KeyboardEvent): void {
    if (e.repeat) return;
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      pauseUmschalten();
      return;
    }
    if (pausiert) return;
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
        });
      }
    }

    // Runde vorbei: Der Richter hält die Punkte hoch.
    while (stande.length < rundenZahl(programm) && t >= rundenEnde(programm, stande.length)) {
      const r = stande.length;
      stande = [...stande, punkteBei(pNachRunde(programm, druecke, wahlen.map((x) => x ?? null), r))];
      ansage = `${programm.richter.name}: Runde ${r + 1} bringt ${zehntel(stande[r]! - (stande[r - 1] ?? erscheinung))} Punkte.`;
    }
    if (t >= programm.ende && !fertig) {
      fertig = true;
      schleife.stoppen();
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
    schleife = new Spielschleife(bild, haltBei, () => (angehalten = true));
    schleife.starten();
    wurzel?.focus({ preventScroll: true });
    const sichtbarkeit = (): void => {
      if (document.hidden && !schleife.pausiert && !fertig) pauseUmschalten();
    };
    document.addEventListener('visibilitychange', sichtbarkeit);
    return () => {
      schleife.stoppen();
      taktgeber.schliessen();
      document.removeEventListener('visibilitychange', sichtbarkeit);
    };
  });

  const sterne = (wert: number): string => {
    const s = stufe(wert * 100).stufe;
    return '★'.repeat(s) + '☆'.repeat(5 - s);
  };
</script>

<!-- Spielfläche: nimmt Tastatureingaben entgegen (role=application). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  class="schau"
  bind:this={wurzel}
  tabindex="0"
  role="application"
  aria-roledescription="Minispiel"
  aria-label="Ringvorführung. Leertaste im Takt drücken, in Präsentationen 1 bis 3 wählen, Escape pausiert."
  data-minispiel="schau"
  data-angehalten={angehalten ? 'ja' : undefined}
  onkeydown={tasten}
>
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
    <button class="knopf leise klein" type="button" onclick={pauseUmschalten} aria-pressed={pausiert}>
      <Piktogramm name={pausiert ? 'start' : 'pause'} />
      {pausiert ? 'Weiter' : 'Pause'}
    </button>
  </div>

  <div class="buehne">
    <p class="unsichtbar">
      Bild: Schauring mit {programm.richter.name} am Pult; unten die Taktleiste mit herannahenden Pfotenabdrücken.
    </p>
    <!-- Zeigerziel für Maus und Touch; Tastatur steuert über die Spielfläche -->
    <canvas
      bind:this={canvas}
      aria-hidden="true"
      onpointerdown={(e) => {
        e.preventDefault();
        takt(e.timeStamp);
      }}
    ></canvas>
    {#if pausiert}
      <div class="pause">
        <p><strong>Pausiert</strong></p>
        <button class="knopf" type="button" onclick={pauseUmschalten}><Piktogramm name="start" /> Weiter</button>
      </div>
    {/if}
    <div class="richtertafeln" data-richterpunkte={gesamt}>
      {#if letzteRunde !== null}
        {#key stande.length}
          <Tafel titel="Runde {stande.length}" wert={zehntel(letzteRunde)} ton="rot" stab hoch haken="runde" />
        {/key}
      {/if}
      <Tafel titel={stande.length === 0 ? 'Erscheinung' : 'Gesamt'} wert={ergebnisText('schau', gesamt)} haken="gesamt" />
    </div>
  </div>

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

  <div class="unsichtbar" aria-live="polite">{ansage}</div>
</div>

<style>
  .schau {
    display: grid;
    gap: var(--a3);
    padding: var(--a3);
    border-radius: var(--rund-gross);
    background: var(--pergament);
    border: var(--rand);
    box-shadow: var(--schatten);
  }
  .schau:focus-visible {
    outline: 3px solid var(--fokus);
    outline-offset: 3px;
  }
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
  .buehne {
    position: relative;
    /* Bühne so begrenzen, dass Anzeigen und Steuerung mit auf den Bildschirm passen */
    width: min(100%, max(30rem, calc((100svh - 28rem) * 16 / 9)));
    justify-self: center;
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
  canvas {
    width: 100%;
    aspect-ratio: 960 / 540;
    border-radius: var(--rund);
    border: 2px solid rgb(90 62 30 / 0.45);
    background: #e8cf9f;
    touch-action: none;
    cursor: var(--zeiger-benutzen);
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
