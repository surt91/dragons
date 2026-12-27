<!--
  Probe im laufenden Ausflug (ADR 0024, design/systeme/abenteuer.md „Proben, sparsam“): das Minispiel zur gewählten
  Möglichkeit – eine kurze Fassung von Rennen oder Zielschießen mit der Schwelle als Ziel, oder „Karte lesen“ an der
  Grabungsstelle. Die Aufgabe kommt aus dem Kern (`ausflugsProbe`), das Ergebnis geht mit der Wahl an ihn zurück
  (`waehleImAusflug`); danach ersetzt der Bericht des Tags das Fenster.

  Ein eigenes Fenster statt eines dritten Einsatzes im Start- oder Übungsfenster: Aufgabe, Abschluss und Rückweg sind
  andere (die Probe gehört zum Ausflug, nicht zu einem Festtag oder einer Anlage); gemeinsam sind nur Einbetten und
  Ausstieg (`Minispiel.svelte`, `ausstieg.svelte.ts`). Nicht wegklickbar (`WEGKLICKBAR`): „Zurück zur Wahl“ führt vor
  dem Lauf ohne Folgen zur Szene zurück. Läuft er, zählt er: Wer aufgibt, dem ist die Probe misslungen. Nur beim Karte
  lesen (ohne Zeit, nichts zeigt sich vor dem Graben) bleibt der Weg zurück offen. Adresszeile: `test=gut|mittel|schwach`, `halt=<s>` (Aufnahmen).
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import {
    type Ausfuehrung, type ProbeAufgabe, type ProbenAusfuehrung, REFERENZ_AUSSEHEN, auspraegung, ausflugsProbe, aussehenVon, kalender, laufenderAusflug,
    type WahlIndex, beginneProbe, pruefeProbenbeginn, waechterName, waehleImAusflug,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Minispiel from '../minispiele/Minispiel.svelte';
  import type { Einsatz } from '../minispiele/laden.ts';
  import { type MinispielErgebnis, istTestmodus } from '../minispiele/typen.ts';
  import { Ausstieg, type Ausstiegsfolgen, ausstiegBereitstellen } from '../minispiele/ausstieg.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { navigation } from '../lib/navigation.svelte.ts';
  import { kurzname } from '../raeume/hilfen.ts';

  interface Props {
    wahl: WahlIndex;
    schliessen: () => void;
  }

  let { wahl, schliessen }: Props = $props();

  // Szene, Drache und Aufgabe beim Öffnen festhalten: Nach der Wahl ist der Ausflug vorbei
  const fest = untrack(() => {
    const st = spiel.stand;
    const szene = laufenderAusflug(st);
    const d = szene ? st.drachen[szene.drachenId] : undefined;
    // Eine schon begonnene Probe hat keinen zweiten Versuch; die Szene wertet sie (AusflugFenster)
    const aufgabe = st.zuwendung.ausflug?.probeBegonnen === undefined ? ausflugsProbe(st, wahl) : null;
    return szene && d && aufgabe ? { szene, drache: d, aufgabe, aussehen: aussehenVon(d, st.woche), jahreszeit: kalender(st.woche).jahreszeit, werte: auspraegung(d, st.woche) } : null;
  });

  /** Zurück zur Szene: Die Wahl bleibt offen. */
  function zurueck(): void {
    if (fest) oberflaeche.ersetze({ art: 'ausflug', drachenId: fest.szene.drachenId });
    else schliessen();
  }
  /** Der Lauf ist zu Ende und wird gleich gewertet: Das Fenster bleibt so lange. */
  let gewertet = $state(false);
  /** Folgen eines begonnenen Laufs; Karte lesen hat keine. */
  const folgen: Ausstiegsfolgen | null = untrack(() => fest?.aufgabe.art === 'disziplin' ? {
    frage: fest.aufgabe.disziplin === 'kampf'
      ? 'Die Probe ist dann misslungen. Dein Drache schlägt sich allein durch und kann sich verletzen.'
      : 'Die Probe ist dann misslungen.',
    beginn: () => { if (pruefeProbenbeginn(spiel.stand, wahl) === null) spiel.tue((st) => beginneProbe(st, wahl)); },
    aufgeben: () => werteAus('aufgegeben'),
  } : null);
  // Solange das Spiel läuft, steht der Ausstieg neben der Pause und das Fenster hat keinen Fuß
  const aus = ausstiegBereitstellen(new Ausstieg('Zurück zur Wahl', () => { if (!gewertet) zurueck(); }, folgen));
  const abfrage = untrack(() => navigation.route.abfrage);
  const testmodus = istTestmodus(abfrage['test']) ? abfrage['test'] : undefined;
  const haltBei = abfrage['halt'] ? Number(abfrage['halt']) : undefined;

  /** Die Wahl mit dem Ausgang der Probe an den Kern; danach der Bericht des Tags an Stelle dieses Fensters. */
  function fertig(ausfuehrung: ProbenAusfuehrung): void {
    gewertet = true;
    setTimeout(() => werteAus(ausfuehrung), 900);
  }
  function werteAus(ausfuehrung: ProbenAusfuehrung): void {
    const r = spiel.tueMit((st) => waehleImAusflug(st, wahl, ausfuehrung));
    if (r) oberflaeche.ersetze({ art: 'tag', ergebnis: r.ergebnis, ausflug: r.ergebnis });
  }

  /** Ergebnis eines Wettbewerbsspiels: Rennzeit, Punkte, gefallene Ziele oder Kampfeingaben; ohne Spiel (Assistenzmodus) versucht es der Drache allein. Bänderkämpfe gibt es im Abenteuer nicht. */
  function alsProbe(a: Ausfuehrung): ProbenAusfuehrung {
    return typeof a === 'object' && !('zuege' in a) ? a : 'allein';
  }

  /** Gegner-Darstellung für die Kampfprobe am Steinkreis (ADR 0032). */
  const STEINKREIS_GEGNER = {
    name: 'Wilder Wyvern',
    gestuet: 'Nebelinseln',
    art: 'wyvern' as const,
    aussehen: REFERENZ_AUSSEHEN.wyvern,
    schild: null,
    massstab: 1,
    teilesatz: 'lebend' as const,
  };

  /** Gegner-Darstellung für das Finale gegen Grauschwinge in der Gruft (ADR 0032, Skelett-Teilesatz). */
  const GRAUSCHWINGE_GEGNER = {
    name: untrack(() => waechterName(spiel.stand)),
    gestuet: 'Ruinen',
    art: 'glutdrache' as const,
    teilesatz: 'skelett' as const,
    /** Doppelt so groß wie der eigene Drache (Auftraggeber 2026-12-08; das ausgestellte Skelett wäre noch größer). */
    massstab: 2,
    aussehen: {
      ...REFERENZ_AUSSEHEN.glutdrache,
      kopfTyp: 'schlank' as const,
      kopfLaenge: 78,
      kopfHoehe: 36,
      schnauze: 1.05,
      beinDicke: 0.78,
      hornLaenge: 0,
      kamm: 0,
      wangenStacheln: 0,
      rueckenTyp: 'keine' as const,
      rueckenGroesse: 0,
      schwanzSpitze: 'keine' as const,
      spitzenGroesse: 0,
      farbe: { h: 40, s: 0.18, l: 0.80 },
      bauch: { h: 42, s: 0.14, l: 0.85 },
      haut: { h: 40, s: 0.16, l: 0.80 },
      horn: { h: 38, s: 0.16, l: 0.74 },
      auge: { h: 205, s: 0.65, l: 0.78 },
      muster: { ...REFERENZ_AUSSEHEN.glutdrache.muster, kontrast: 0 },
      schillern: 0,
    },
    schild: null,
  };

  /** Was das Minispiel aus der Aufgabe der Probe bekommt. */
  function einsatz(a: ProbeAufgabe): Einsatz {
    const onergebnis = (e: MinispielErgebnis) => fertig(alsProbe(e.ausfuehrung));
    switch (a.art) {
      case 'karte': return { spiel: 'kartelesen', aufgabe: a.karte, quellen: a.quellen, onergebnis: (e) => fertig(e.ausfuehrung) };
      case 'disziplin': {
        const probe = { kulisse: a.kulisse, schwelle: a.schwelle };
        switch (a.disziplin) {
          case 'rennen':
            // Rennklasse aus der Strecke des Kerns (die Aufgabe legt sie fest, P1); der Seed lenkt im Rennen nur den
            // Testpiloten (Aufnahmen), die Strecke ist schon fest
            return { spiel: 'rennen', seed: a.versuch + 1, rennklasse: a.strecke.rennklasse, strecke: a.strecke, fahrwerte: a.fahrwerte, probe, onergebnis };
          case 'zielschiessen': return { spiel: 'zielschiessen', seed: a.seed, aufgabe: a.aufgabe, probe: { ...probe, mass: a.mass }, onergebnis };
          case 'kampf': return {
            spiel: 'kampf', seed: a.seed, aufgabe: a.aufgabe,
            gegner: a.kulisse === 'gruft' ? GRAUSCHWINGE_GEGNER : STEINKREIS_GEGNER, probe, onergebnis,
          };
          default: return a satisfies never;
        }
      }
      default: return a satisfies never;
    }
  }
</script>

{#snippet fuss()}
  <button class="knopf leise" type="button" onclick={() => aus.verlassen()}>{aus.text}</button>
  {@render aus.start?.()}
{/snippet}

{#if fest}
  <Fenster breite="voll" klasse="mit-minispiel" fuellend={aus.fuellt} titel={fest.szene.titel} untertitel="{fest.aufgabe.name} · {kurzname(fest.drache)} · {fest.szene.ziel.name}" fuss={aus.laeuft || gewertet ? undefined : fuss} onschliessen={() => aus.verlassen()}>
    <div class="probe-spiel" data-probe={fest.aufgabe.art} data-versuch={fest.aufgabe.versuch}>
      <Minispiel einsatz={einsatz(fest.aufgabe)} jahreszeit={fest.jahreszeit} aussehen={fest.aussehen} werte={fest.werte} drache={kurzname(fest.drache)} {testmodus} {haltBei} />
    </div>
  </Fenster>
{:else}
  <Fenster titel="Probe" breite="schmal" onschliessen={schliessen}><p>Gerade wartet keine Probe.</p></Fenster>
{/if}

<style>
  /* Das Spiel füllt die Höhe des Fensters (wie im Minispielfenster) */
  .probe-spiel {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
  }
</style>
