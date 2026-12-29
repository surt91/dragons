<!--
  Laufende Ringvorführung: Bildschleife, Eingaben (Tastatur, Maus, Touch), Testmodus.
  Die Wertung steckt vollständig in logik.ts; hier wird nur gesammelt und angezeigt. Nach jeder Runde hält der Richter
  das Schild mit ihren Punkten hoch, und ein Countdown zählt bis zum nächsten Takt (`wertungspause`, Haken
  `data-schau-pause` mit `data-countdown`).
-->
<script lang="ts">
  import EigenMarke from '../../lib/komponenten/EigenMarke.svelte';
  import { onMount, untrack } from 'svelte';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert, einstellungen } from '../../lib/einstellungen.svelte.ts';
  import { formatSekunden, stufe } from '../../lib/format.ts';
  import { aufTelefon } from '../../lib/geraet.ts';
  import Spielbuehne from '../Spielbuehne.svelte';
  import { ausstieg } from '../ausstieg.svelte.ts';
  import { Spielflaeche, Spielschleife } from '../spielschleife.svelte.ts';
  import { Taktgeber } from '../ton.ts';
  import type { BildId } from '../../raeume/typen.ts';
  import type { MinispielErgebnis, Testmodus } from '../typen.ts';
  import {
    type Programm,
    type RichterFigur,
    SCHAU_ABLAUF,
    type SchauMerkmal,
    type Treffer,
    gremiumMomentQualitaet,
    pNachRunde,
    richterQualitaeten,
    richterTafelPunkte,
    rundenEnde,
    rundenZahl,
    simuliereEingaben,
    werteRhythmusAus,
    werteSchauAus,
    erscheinungsphase,
    wertungspause,
    coachEingaben,
    imLaufabschnitt,
  } from './logik.ts';
  import { MERKMAL_INFO } from './merkmale.ts';
  import Coachbild from '../Coachbild.svelte';
  import type { Coach } from '../coach.ts';
  import { type SchauTeil, SCHAUFORMAT, ergebnisText } from '@drachen/kern';
  import Tafel from '../Tafel.svelte';
  import { BREITE, ERSCHEINUNG_TEIL, HOEHE, type Sprite, punkteText, richterSatz, zeichneSchau } from './zeichnen.ts';
  import type { RichterBild } from '../richterpult.ts';

  export interface SchauSpielGegner {
    readonly name: string;
    readonly gestuet: string;
    readonly vorrunde: number;
    readonly ergebnis: number;
    readonly sprite: Sprite | null;
  }

  interface Props {
    programm: Programm;
    /** Gemalte 16:9-Kulisse: der Schauring der Jahreszeit. */
    kulisseBild: BildId;
    sprite: Sprite | null;
    /** Gemalte Figur des Richters; `null`, solange sie lädt (dann steht nur das Pult da). */
    richterBild: RichterBild | null;
    /** Gemalte Figuren je Richterrolle für das Dreier-Gremium (C10, ADR 0043). */
    richterBilder?: Partial<Record<RichterFigur, RichterBild>>;
    /** Gegner der Schaumeisterschaft für Vorrunden-Cut und Finalring (C10, ADR 0043). */
    schauGegner?: readonly SchauSpielGegner[];
    /** Name des eigenen Drachen (für Zwischenstand und Finalring-Tafel). */
    dracheName?: string;
    seed: number;
    /** Richterpunkte bei einer Leistung p (`schauErgebnis` des Kerns). */
    punkteBei: (p: number) => number;
    /** Erscheinung in Teilen (`schauTeilpunkte`); der Richter zeigt sie vor der ersten Runde einzeln. */
    erscheinungTeile?: readonly { readonly teil: SchauTeil; readonly punkte: number }[];
    /** Dem Personal zuschauen: Dann führt es, und Eingaben zählen nicht. */
    coach: Coach | undefined;
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let {
    programm, kulisseBild, sprite, richterBild, richterBilder, schauGegner = [], dracheName = 'Dein Drache', seed, punkteBei, erscheinungTeile = [], coach, testmodus, haltBei, onfertig,
  }: Props = $props();

  /** Himmel über Zylinder und Schildern des Richters, Sand unter der Taktleiste (zeichnen.ts). */
  const BEDECKBAR = { oben: 20, unten: 12 };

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
  /** Einzel-Punktetafeln der drei Richter je fertiger Runde (C10, ADR 0043). */
  let gremiumRundenPunkte = $state<number[][]>([]);
  /** Zwischenstand-Tafel nach der Vorrunde (C10, ADR 0043): Cut auf die Top 3. */
  const istMeisterschaft = untrack(() => programm.schauformat === 'meisterschaft' && schauGegner.length > 0);
  const finalistenZahl = untrack(() => SCHAUFORMAT[programm.schauformat].finalisten);
  let cutOffen = $state(false);
  let cutErledigt = $state(false);
  let imFinalring = $state(false);
  let cutZeilen = $state<{ readonly name: string; readonly gestuet: string; readonly punkte: number; readonly eigen: boolean }[]>([]);
  let qualifiziert = $state(false);
  let finalGegnerListe = $state<SchauSpielGegner[]>([]);
  /** Live-Stand der Top 3 im Finalring: Gegner rücken nach Runde 3 und 4 auf ihr Endergebnis vor. */
  const finalRingStand = $derived.by(() => {
    if (!imFinalring) return [];
    const schritt = Math.max(0, stande.length - programm.vorrunden);
    const anteil = schritt >= 2 ? 1 : schritt === 1 ? 0.5 : 0;
    const zeilen = [
      { name: dracheName, punkte: gesamt, eigen: true },
      ...finalGegnerListe.map((g) => ({
        name: g.name,
        punkte: Math.round((g.vorrunde + (g.ergebnis - g.vorrunde) * anteil) * 10) / 10,
        eigen: false,
      })),
    ];
    return zeilen.sort((a, b) => b.punkte - a.punkte);
  });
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
  let wahlQualitaeten: number[] = [];
  let geprueftBis = 0;
  let tonBis = 0;

  const { richter, gremium } = untrack(() => programm);
  const vorliebenVon = (r: typeof richter) => {
    const sortiert = Object.entries(r.vorlieben).sort((a, b) => b[1] - a[1]) as [SchauMerkmal, number][];
    return {
      mag: sortiert.slice(0, 2).map(([m]) => MERKMAL_INFO[m].name),
      magNicht: MERKMAL_INFO[sortiert.at(-1)![0]].name,
    };
  };
  const { mag, magNicht } = vorliebenVon(richter);

  const sim = untrack(() => (coach ? coachEingaben(programm, coach.p, coach.seed) : testmodus ? simuliereEingaben(programm, testmodus, seed) : null));
  let simDruck = 0;

  const aus = ausstieg();
  const schleife = new Spielschleife(bild, { haltBei: untrack(() => haltBei) });
  const flaeche = new Spielflaeche(BREITE);
  let taktgeber: Taktgeber;

  const aktuellerMoment = $derived(momentIndex >= 0 ? programm.momente[momentIndex] : undefined);
  const wahlOffen = $derived(
    aktuellerMoment !== undefined && wahlen[momentIndex] === undefined && zeit < aktuellerMoment.beginn + aktuellerMoment.dauer,
  );
  const restzeit = $derived(aktuellerMoment ? Math.max(0, aktuellerMoment.beginn + aktuellerMoment.dauer - zeit) : 0);
  const abschnitt = $derived(Math.min(SCHAU_ABLAUF.abschnitte, programm.abschnitte.filter((a) => zeit >= a.beginn - 0.01).length));
  /** Pause nach einer Runde: Der Richter hält das Schild hoch; ganze Sekunden bis zum nächsten Takt. */
  const pause = $derived(wertungspause(programm, zeit));
  const countdown = $derived(pause ? Math.ceil(pause.rest - 1e-6) : null);

  function takt(zeitstempel?: number): void {
    if (coach || schleife.beendet || schleife.pausiert) return;
    const t = schleife.spielzeit(zeitstempel);
    if (!imLaufabschnitt(programm, t) || wahlOffen) return;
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

  /** Wahl im aktuellen Moment; `spielzeit` direkt angeben (Zuschauen, Testmodus) oder aus dem Zeitstempel. */
  function waehlen(merkmal: SchauMerkmal, zeitstempel?: number, spielzeit?: number): void {
    const m = aktuellerMoment;
    if (coach && spielzeit === undefined) return;
    if (!m || schleife.beendet || schleife.pausiert || wahlen[momentIndex] !== undefined) return;
    const t = spielzeit ?? schleife.spielzeit(zeitstempel);
    if (t > m.beginn + m.dauer) return;
    wahlen[momentIndex] = merkmal;
    wahlQualitaeten = richterQualitaeten(m, merkmal, programm.gremium, programm.staerken);
    const qualitaet = gremiumMomentQualitaet(m, merkmal, programm.gremium, programm.staerken);
    wahlInfo = { merkmal, zeit: t, qualitaet };
    const wer = programm.gremium.length > 1 ? 'Das Gremium' : programm.richter.name;
    ansage = `${MERKMAL_INFO[merkmal].name} gezeigt. ${wer}: ${richterSatz(qualitaet)}`;
  }

  /** Nach der Zwischenwertung: in den Finalring oder, ausgeschieden, zum Ergebnis. */
  function nachCut(): void {
    if (qualifiziert) inFinalring();
    else vorrundeBeenden();
  }
  // „Weiter“ im Band und Esc lösen die Pause: Dann geht es auch hinter der Zwischenwertung weiter
  $effect(() => {
    if (cutOffen && !schleife.pausiert) untrack(nachCut);
  });
  // Die Zwischenwertung kommt mitten im Lauf: Ihr Knopf bekommt den Fokus, damit Eingabe und Leertaste ihn auslösen
  let cutKnopf = $state<HTMLButtonElement | null>(null);
  $effect(() => cutKnopf?.focus({ preventScroll: true }));

  /** Nach der Vorrunde in den gemeinsamen Finalring der Top 3 wechseln (C10, ADR 0043). */
  function inFinalring(): void {
    cutOffen = false;
    cutErledigt = true;
    imFinalring = true;
    ansage = `Finalring der besten drei! Tritt mit ${finalGegnerListe.map((g) => g.name).join(' und ')} zur Großen Kür an.`;
    schleife.fortsetzen();
  }

  /** Nach dem Ausscheiden im Vorrunden-Cut die Schau mit dem Vorrundenstand beenden (C10, ADR 0043). */
  function vorrundeBeenden(): void {
    cutOffen = false;
    cutErledigt = true;
    schleife.beenden();
    const r = programm.vorrunden - 1;
    const p = pNachRunde(programm, druecke, wahlen.map((w) => w ?? null), r);
    const a = werteSchauAus(programm, druecke, wahlen.map((w) => w ?? null));
    onfertig({
      ausfuehrung: p,
      ergebnis: punkteBei(p),
      assistenz: false,
      dauer: rundenEnde(programm, r),
      teilwerte: {
        rhythmus: a.rhythmus.qualitaet,
        praesentation: a.praesentation,
        treffer: a.rhythmus.treffer.length,
        schritte: programm.schlaege.length,
        fehltritte: a.rhythmus.fehltritte,
      },
    });
  }

  function tasten(e: KeyboardEvent, gedrueckt: boolean): void {
    // In der Pause gehören Eingabe und Leertaste den Knöpfen; nur eine noch gehaltene Taste löst dort nichts aus
    if (schleife.pausiert && gedrueckt && e.repeat && (e.key === ' ' || e.key === 'Enter')) e.preventDefault();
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

    // Zuschauen und Testmodus: simulierte Eingaben einspielen
    if (sim) {
      while (simDruck < sim.druecke.length && sim.druecke[simDruck]! <= t) {
        const d = sim.druecke[simDruck++]!;
        if (imLaufabschnitt(programm, d)) druecke.push(d);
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
    const neuerMoment = programm.momente.findIndex((m) => t >= m.beginn && t < m.beginn + m.dauer + SCHAU_ABLAUF.momentPause);
    if (neuerMoment !== momentIndex) {
      momentIndex = neuerMoment;
      if (neuerMoment >= 0) {
        wahlInfo = null;
        const m = programm.momente[neuerMoment]!;
        ansage = `Präsentation ${neuerMoment + 1} von ${programm.momente.length}: ${programm.richter.name} achtet auf ${MERKMAL_INFO[m.blick].name}.${coach ? '' : ` Wähle mit 1 bis ${m.optionen.length}.`}`;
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
      const grenze = s + SCHAU_ABLAUF.fenster;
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
        zeichneSchau(ctx, flaeche.massstab(canvas, t > 1 && !schleife.pausiert), {
          zeit: t,
          programm,
          kulisseBild,
          sprite,
          treffer,
          rueckmeldung,
          stolpernSeit,
          moment: momentIndex,
          wahl: wahlInfo,
          bewegung: !bewegungReduziert(),
          richterBild,
          richterBilder,
          erscheinung: { teile: erscheinungTeile, summe: erscheinung },
          rundenPunkte,
          gremiumRundenPunkte,
          wahlQualitaeten,
          finalGegner: imFinalring ? finalGegnerListe.map((g) => ({ name: g.name, sprite: g.sprite })) : undefined,
        });
      }
    }

    // Runde vorbei: Der Richter (bzw. das Gremium) hält die Punkte hoch.
    while (stande.length < rundenZahl(programm) && t >= rundenEnde(programm, stande.length)) {
      const r = stande.length;
      const neu = punkteBei(pNachRunde(programm, druecke, wahlen.map((x) => x ?? null), r));
      const zuwachs = neu - (stande[r - 1] ?? erscheinung);
      stande = [...stande, neu];
      const mRunde = programm.momente[r];
      const qs = mRunde ? richterQualitaeten(mRunde, wahlen[r] ?? null, programm.gremium, programm.staerken) : programm.gremium.map(() => 0.5);
      gremiumRundenPunkte = [...gremiumRundenPunkte, richterTafelPunkte(zuwachs, qs)];
      const weiter = r + 1 < rundenZahl(programm) ? ` Weiter in ${Math.round(SCHAU_ABLAUF.wertungPause)} Sekunden.` : '';
      const wer = programm.gremium.length > 1 ? 'Das Gremium' : programm.richter.name;
      ansage = `${wer}: Runde ${r + 1} bringt ${punkteText(zuwachs, true)} Punkte.${weiter}`;
    }

    // Schaumeisterschaft (C10, ADR 0043): Am Ende der Vorrunde (Runde 2) folgt der Cut auf die Top 3. Erst die Übersicht,
    // dann läuft die Wertungspause mit dem Countdown bis zum ersten Takt des Finalrings.
    const cutZeit = programm.vorrunden < rundenZahl(programm) ? rundenEnde(programm, programm.vorrunden - 1) : undefined;
    if (istMeisterschaft && !cutErledigt && !cutOffen && cutZeit !== undefined && t >= cutZeit) {
      const eigenVor = stande[programm.vorrunden - 1] ?? gesamt;
      const alle = [
        { name: dracheName, gestuet: 'Dein Gestüt', punkte: eigenVor, eigen: true },
        ...schauGegner.map((g) => ({ name: g.name, gestuet: g.gestuet, punkte: g.vorrunde, eigen: false })),
      ].sort((a, b) => b.punkte - a.punkte);
      cutZeilen = alle;
      const platz = alle.findIndex((z) => z.eigen) + 1;
      qualifiziert = platz > 0 && platz <= finalistenZahl;
      finalGegnerListe = [...schauGegner].sort((a, b) => b.vorrunde - a.vorrunde).slice(0, Math.max(0, finalistenZahl - 1));
      cutOffen = true;
      schleife.pausieren();
      ansage = qualifiziert
        ? `Vorrunde beendet: Platz ${platz}! ${coach ? `${dracheName} zieht` : 'Du ziehst'} in den Finalring der besten ${finalistenZahl} ein.`
        : `Vorrunde beendet: Platz ${platz}. Leider nicht unter den besten ${finalistenZahl}.`;
      if (testmodus && (haltBei === undefined || haltBei > cutZeit + 2)) {
        setTimeout(() => {
          if (cutOffen) nachCut();
        }, 60);
      }
      return;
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
  beschreibung={coach
    ? `Ringvorführung: ${coach.name} führt ${dracheName}, du schaust zu. Escape pausiert.`
    : 'Ringvorführung. Leertaste im Takt drücken, in Präsentationen 1 bis 3 wählen, Escape pausiert.'}
  bild="Schauring mit {programm.richter.name} am Pult; unten die Taktleiste mit herannahenden Krallenabdrücken."
  {ansage}
  bind:leinwand={canvas}
  mauszeiger="var(--zeiger-benutzen)"
  format={{ breite: BREITE, hoehe: HOEHE }}
  grund="var(--leinwand-ring)"
  abstand="var(--a3)"
  fuellend={BEDECKBAR}
  zeiger={{
    onpointerdown: (e) => {
      e.preventDefault();
      takt(e.timeStamp);
    },
  }}
  ontaste={tasten}
  data-takte={trefferAnzahl + fehltritte}
>
  {#snippet oben(pause)}
    <div class="kopfzeile">
      <div class="richter">
        {#if gremium.length > 1}
          <strong class="gremium-titel">Richtergremium ({gremium.length})</strong>
          <span class="vorlieben gremium-leiste">
            {#each gremium as r (r.name)}
              {@const v = vorliebenVon(r)}
              <span><strong>{r.name.replace(/^Richter(in)? /, '')}:</strong> {v.mag[0]}</span>
            {/each}
          </span>
        {:else}
          <strong>{richter.name}</strong>
          {#if richter.bekannt}
            <span class="vorlieben">
              <span><Piktogramm name="herzVoll" titel="mag" /> {mag.join(', ')}</span>
              <span><Piktogramm name="kreuz" titel="mag nicht" /> {magNicht}</span>
            </span>
          {:else}
            <span class="leise">Vorlieben unbekannt</span>
          {/if}
        {/if}
      </div>
      <div class="stand ziffern" aria-live="off">
        {#if istMeisterschaft}
          <span class="abzeichen" data-schau-phase={imFinalring ? 'finalring' : 'vorrunde'}>
            {imFinalring ? `Finalring · Kür ${Math.max(1, abschnitt - programm.vorrunden)} von ${SCHAU_ABLAUF.abschnitte - programm.vorrunden}` : `Vorrunde ${Math.max(1, abschnitt)} von ${programm.vorrunden}`}
          </span>
        {:else}
          <span class="abzeichen">Abschnitt {Math.max(1, abschnitt)} von {SCHAU_ABLAUF.abschnitte}</span>
        {/if}
        <span class="abzeichen moos"><Piktogramm name="haken" /> {trefferAnzahl} / {programm.schlaege.length}</span>
        {#if fehltritte > 0}<span class="abzeichen glut"><Piktogramm name="kreuz" /> {fehltritte}</span>{/if}
      </div>
      {@render pause()}
    </div>
  {/snippet}

  {#snippet ueberlagerung()}
    {#if imFinalring && finalRingStand.length > 0}
      <div class="finalring-stand" data-finalring-stand>
        <strong>Finalring · Top 3</strong>
        <ol class="ziffern">
          {#each finalRingStand as f, idx (f.name)}
            <li class:eigen={f.eigen}>
              <span class="finalist">{idx + 1}. {#if f.eigen}<EigenMarke />{/if}{f.name}</span>
              <span>{aufTelefon() ? punkteText(f.punkte) : ergebnisText('schau', f.punkte)}</span>
            </li>
          {/each}
        </ol>
      </div>
    {/if}
    <div class="richtertafeln" data-richterpunkte={gesamt} data-runde-punkte={rundenPunkte.at(-1) ?? null}>
      <!-- Im Finalring stehen die eigenen Punkte schon in der Rangliste; auf dem Smartphone läge die Tafel über der Sprechblase -->
      {#if erscheinungVerkuendet && !(imFinalring && aufTelefon())}
        <Tafel titel={stande.length === 0 ? 'Erscheinung' : 'Gesamt'} wert={ergebnisText('schau', gesamt)} haken="gesamt" />
      {/if}
    </div>
    {#if cutOffen && !aus?.fragt}
      <div class="schau-cut-schicht" data-schau-cut={qualifiziert ? 'weiter' : 'ausgeschieden'}>
        <div class="schau-cut-karte">
          <h3>Vorrunde beendet · Cut der besten {finalistenZahl}</h3>
          <ol class="cut-liste ziffern">
            {#each cutZeilen as z, idx (z.name + z.gestuet)}
              <li class:eigen={z.eigen} class:cut-grenze={idx === finalistenZahl - 1} class:raus={idx >= finalistenZahl}>
                <span class="cut-platz">{idx + 1}.</span>
                <span class="cut-name">{#if z.eigen}<EigenMarke />{/if}{z.name} <small class="leise">({z.gestuet})</small></span>
                <strong>{ergebnisText('schau', z.punkte)}</strong>
              </li>
            {/each}
          </ol>
          {#if qualifiziert}
            <p>{coach ? `${dracheName} steht` : 'Du stehst'} im <strong>Finalring</strong> gegen {finalGegnerListe.map((g) => g.name).join(' und ')}!</p>
            <button type="button" class="knopf haupt" data-finalring-start bind:this={cutKnopf} onclick={inFinalring}>In den Finalring</button>
          {:else}
            <p>Die besten {finalistenZahl} ziehen in den Finalring ein – {coach ? 'die' : 'deine'} Vorführung endet nach der Vorrunde.</p>
            <button type="button" class="knopf haupt" data-schau-beenden bind:this={cutKnopf} onclick={vorrundeBeenden}>Wertung abschließen</button>
          {/if}
        </div>
      </div>
    {/if}
  {/snippet}

  {#snippet unten()}
    <div class="steuerung">
      {#if aktuellerMoment && (wahlOffen || wahlen[momentIndex])}
        <div class="praesentation" role="group" aria-labelledby="praes-titel">
          <div id="praes-titel" class="frage">
            <span class="frage-text">
              <strong>{coach ? `${coach.name} wählt` : 'Was zeigst du?'}</strong>
              <span>Achtet auf: <strong>{MERKMAL_INFO[aktuellerMoment.blick].name}</strong></span>
            </span>
            <span class="abzeichen ziffern" class:abgelaufen={!wahlOffen}><Piktogramm name="uhr" /> {formatSekunden(restzeit)}</span>
          </div>
          <div class="optionen">
            {#each aktuellerMoment.optionen as option, i (option)}
              {@const info = MERKMAL_INFO[option]}
              {@const gewaehlt = wahlen[momentIndex] === option}
              <button
                type="button"
                class="option"
                data-option={option}
                class:gewaehlt
                disabled={!wahlOffen || coach !== undefined}
                aria-pressed={gewaehlt}
                onclick={(e) => waehlen(option, e.timeStamp)}
              >
                <kbd>{i + 1}</kbd>
                <Piktogramm name={info.symbol} groesse="1.5rem" />
                <span class="option-text">
                  <strong>{info.name}</strong>
                  {#if gewaehlt}
                    <span class="klein gezeigt"><Piktogramm name="haken" /> gezeigt</span>
                  {:else}
                    <span class="klein leise">{info.geste}</span>
                  {/if}
                </span>
                <span class="klein sterne" aria-hidden="true">{sterne(programm.staerken[option])}</span>
                <span class="unsichtbar">Stärke: {stufe(programm.staerken[option] * 100).name}</span>
              </button>
            {/each}
          </div>
        </div>
      {:else if pause && countdown !== null}
        <div class="schau-pause" data-schau-pause={pause.runde + 1} data-countdown={pause.naechsterTakt ? countdown : null} aria-hidden="true">
          <span>{programm.richter.name} zeigt die Punkte für Runde {pause.runde + 1}.</span>
          {#if pause.naechsterTakt}<strong class="ziffern">Weiter in {countdown}</strong>{/if}
        </div>
      {:else if coach}
        <Coachbild {coach} drache={dracheName} art="zeile" />
      {:else}
        <button
          type="button"
          class="knopf takt"
          tabindex="-1"
          disabled={schleife.pausiert}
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
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: var(--a3);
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
    top: calc(var(--a2) + var(--spielbuehne-bedeckt-oben, 0%));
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
    font-size: var(--groesse-gross);
  }
  .schau-pause strong {
    font-family: var(--schrift-titel);
    font-size: 1.6rem;
  }
  /* Takt, Präsentation und Wertungspause wechseln sich ab und sind alle eine Zeile hoch, damit das Bild nicht springt */
  .steuerung {
    min-height: var(--spielbuehne-zeile);
    display: grid;
    align-items: center;
  }
  .takt {
    justify-self: center;
    height: var(--spielbuehne-zeile);
    touch-action: manipulation;
  }
  .takt kbd {
    color: var(--tinte);
  }
  .praesentation {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--a2) var(--a3);
    align-items: center;
  }
  .frage {
    display: flex;
    align-items: center;
    gap: var(--a3);
  }
  .frage-text {
    display: grid;
    line-height: 1.15;
  }
  /* Nach der Wahl verschwindet die Uhr; ihr Platz bleibt, damit die Knöpfe nicht wandern */
  .abgelaufen {
    visibility: hidden;
  }
  .optionen {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
    gap: var(--a2);
  }
  .option {
    display: flex;
    align-items: center;
    gap: var(--a2);
    padding: 0 var(--a2);
    text-align: left;
    border-radius: var(--rund);
    border: var(--rand-kraeftig);
    background: var(--papier-hell);
    box-shadow: inset 0 -3px 0 rgb(90 62 30 / 0.25);
    cursor: var(--zeiger-benutzen);
    min-height: var(--spielbuehne-zeile);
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
    box-shadow: inset 0 0 0 2px var(--moos);
    background: var(--moos-hauch);
  }
  .option-text {
    display: flex;
    flex: 1;
    align-items: baseline;
    gap: 0 var(--a2);
    line-height: 1.2;
  }
  .gezeigt {
    color: var(--moos);
  }
  /* Schmalere Fläche oder große Schrift: die Geste unter dem Namen, in derselben Höhe */
  @container (max-width: 78rem) {
    .option-text {
      flex-direction: column;
    }
  }
  /* Noch schmaler: die Frage in einer Zeile über den Wahlen */
  @container (max-width: 62rem) {
    .steuerung {
      min-height: calc(var(--spielbuehne-zeile) + 2.2rem);
    }
    .praesentation {
      grid-template-columns: minmax(0, 1fr);
    }
    .frage-text {
      display: flex;
      gap: var(--a3);
    }
  }
  .sterne {
    color: var(--gold-tief);
    letter-spacing: 0.05em;
  }
  .gremium-leiste {
    gap: var(--a2);
  }
  .gremium-leiste span:first-child {
    color: var(--tinte);
  }
  .finalring-stand {
    position: absolute;
    top: calc(var(--a2) + var(--spielbuehne-bedeckt-oben, 0%));
    left: var(--a2);
    background: rgb(251 246 234 / 0.92);
    border: var(--rand-kraeftig);
    border-radius: var(--rund);
    padding: var(--a2) var(--a3);
    font-size: var(--groesse-klein);
    pointer-events: none;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.25rem;
    /* Links neben dem Schild des ersten Richters im Gremium (`GREMIUM_X`); lange Namen schieben die Punkte in eine zweite Zeile */
    min-width: 10rem;
    max-width: max(10rem, 20%);
  }
  .finalring-stand ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.15rem;
  }
  .finalring-stand li {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 var(--a3);
  }
  .finalring-stand li > :last-child {
    margin-left: auto;
  }
  .finalring-stand li.eigen {
    font-weight: 700;
    color: var(--glut-tief);
  }
  .schau-cut-schicht {
    position: absolute;
    inset: 0;
    background: rgb(42 31 22 / 0.65);
    display: grid;
    place-items: center;
    padding: var(--a4);
    z-index: 4;
  }
  .schau-cut-karte {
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
  .schau-cut-karte h3 {
    margin: 0;
    font-family: var(--schrift-titel);
  }
  .schau-cut-karte p {
    margin: 0;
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
    .kopfzeile {
      flex-wrap: nowrap;
    }
    .richter,
    .vorlieben {
      flex-wrap: nowrap;
      white-space: nowrap;
    }
    .stand {
      flex-wrap: nowrap;
      white-space: nowrap;
    }
    /* Die drei Namen sagen es schon; so passen Phase, Treffer und Pause daneben */
    .gremium-titel {
      display: none;
    }
    .gremium-leiste {
      font-size: 0.8rem;
    }
    /* Kleiner, damit sie rechts neben Pult und Sprechblase passt */
    .richtertafeln {
      --groesse-klein: 1.2rem;
      zoom: 0.62;
    }
    /* Je Drache eine Zeile: So bleibt das Namensschild des Gegners am linken Bahnrand frei */
    .finalring-stand {
      min-width: 0;
      max-width: 9rem;
      padding: var(--a1) var(--a2);
      gap: 0;
      font-size: max(11px, 0.74rem);
      line-height: 1.2;
    }
    .finalring-stand li {
      flex-wrap: nowrap;
      gap: var(--a2);
    }
    .finalist {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .steuerung {
      grid-template-columns: minmax(0, 1fr);
    }
    .takt {
      justify-self: stretch;
      height: 7rem;
    }
    .praesentation,
    .optionen {
      grid-template-columns: minmax(0, 1fr);
    }
    /* Die Sterne unter die Geste, neben ihr ist kein Platz */
    .option {
      flex-wrap: wrap;
      gap: 0 var(--a2);
      padding-block: 2px 5px;
      line-height: 1.1;
    }
    .option .option-text > .leise {
      display: none;
    }
    .praesentation .frage {
      flex-wrap: wrap;
    }
    .praesentation .frage-text {
      display: grid;
      gap: 0;
    }
  }
</style>
