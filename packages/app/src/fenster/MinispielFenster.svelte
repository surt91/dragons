<!--
  Minispiel als eigene Szene (Ringvorführung, Flug- oder Bodenrennen, Zielschießen, Kampf) für den selbst geführten Start eines
  Festtags. Die Minispiele werden erst hier nachgeladen (`minispiele/laden.ts`, eigene Bundle-Teile, Code-Review F12). Das Ergebnis
  (Rennzeit, Punkte bzw. in der Schau p) geht an den Kern (`werteStartAus`); wartet noch ein
  Start, bleibt das Ergebnis bis zum Knopfdruck stehen. Danach führt das Personal die übrigen Starts, und das
  Ergebnisfenster zeigt alle Starts des Festtags. Aufgabe, Bezug und das Feld der anderen Starter kommen aus der
  Startvorbereitung (ADR 0021). Adresszeile: `test=gut|mittel|schwach`, `halt=<s>` (Aufnahmen).
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import {
    ARTEN, type Startvorbereitung, TURNIERRUNDE, kalender, pruefeAntreten, startvorbereitung, treteAn,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import { startEinsatz, startWerte } from './start-einsatz.ts';
  import Info from '../lib/komponenten/Info.svelte';
  import TurnierBaumTeil from '../lib/komponenten/TurnierBaumTeil.svelte';
  import Minispiel from '../minispiele/Minispiel.svelte';
  import { type MinispielErgebnis, istTestmodus } from '../minispiele/typen.ts';
  import { Ausstieg, ausstiegBereitstellen } from '../minispiele/ausstieg.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { type Startausgang, oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { navigation } from '../lib/navigation.svelte.ts';

  interface Props {
    startId: string;
    schliessen: () => void;
  }

  let { startId, schliessen }: Props = $props();
  /** Der Lauf ist zu Ende: Das Fenster bleibt, bis es weitergeht. */
  let gewertet = $state(false);
  /** Was die Wertung ergab; `null`, solange sie aussteht. */
  let ausgang: Startausgang | null = null;
  /** Das Ergebnis bleibt stehen, weil noch ein Start wartet. */
  let steht = $state(false);
  // Vor dem Lauf führt „Später antreten“ ohne Folgen hinaus. Läuft er, zählt er (kein zweiter Versuch): Dann steht
  // „Aufgeben“ neben der Pause (ausstieg.svelte.ts), und das Fenster hat keinen Fuß
  const aus = ausstiegBereitstellen(new Ausstieg('Später antreten', () => { if (steht && fest) weiter(fest); else if (!gewertet) schliessen(); }, {
    frage: 'Der Lauf zählt dann als schwacher Lauf.',
    beginn: () => { if (pruefeAntreten(spiel.stand, startId) === null) spiel.tue((st) => treteAn(st, startId)); },
    aufgeben: () => { if (fest) werteAufgegeben(fest); },
  }));
  const ladeVorbereitung = (id: string): Startvorbereitung | null => {
    try {
      return startvorbereitung(spiel.stand, id);
    } catch {
      return null;
    }
  };
  // Die Vorbereitung beim Öffnen festhalten: nach dem letzten Auswerten ist der Start nicht mehr offen
  let fest = $state<Startvorbereitung | null>(untrack(() => ladeVorbereitung(startId)));
  let turnierKampf = $state<boolean>(!untrack(() => fest?.start.turnier));
  // Testmodus und Halt beim Öffnen festhalten: Das Minispiel kommt erst nach dem Nachladen, und bis dahin kann die
  // Adresse schon wieder ohne sie sein
  const abfrage = untrack(() => navigation.route.abfrage);
  const testmodus = istTestmodus(abfrage['test']) ? abfrage['test'] : undefined;
  const haltBei = abfrage['halt'] ? Number(abfrage['halt']) : undefined;

  $effect(() => {
    if (!fest?.start.turnier || turnierKampf || testmodus === undefined) return;
    if (haltBei !== undefined) {
      turnierKampf = true;
      return;
    }
    const timer = setTimeout(() => { turnierKampf = true; }, 150);
    return () => clearTimeout(timer);
  });

  /** Wertet den Lauf gleich (wer jetzt neu lädt, verliert nichts). Wartet noch ein Start, bleibt das Ergebnis stehen, bis man weitergeht (im Assistenzmodus gibt es nichts zu sehen). */
  function fertig(e: MinispielErgebnis): void {
    const v = fest;
    if (!v) return;
    gewertet = true;
    ausgang = oberflaeche.werteStart(startId, e.ausfuehrung);
    if (!e.assistenz && !ausgang?.weiter && oberflaeche.startWartet(v.start.festtag)) steht = true;
    else setTimeout(() => weiter(v), 900);
  }

  /** Wertet einen Lauf ohne Ergebnis (aufgegeben oder abgebrochen) und geht gleich weiter. */
  function werteAufgegeben(v: Startvorbereitung): void {
    ausgang = oberflaeche.werteStart(startId, 'aufgegeben');
    weiter(v);
  }

  /** Nach dem Werten: die nächste Turnierrunde, der nächste Start oder die Ergebnisse. */
  function weiter(v: Startvorbereitung): void {
    if (!ausgang?.weiter) {
      oberflaeche.festtagWeiter(v.start.festtag, ausgang?.momente ?? []);
      return;
    }
    aus.endet();
    gewertet = false;
    ausgang = null;
    fest = ladeVorbereitung(startId);
    turnierKampf = false;
  }
</script>

{#snippet fuss()}
  <button class="knopf leise" type="button" onclick={() => aus.verlassen()}>{aus.text}</button>
  {@render aus.start?.()}
{/snippet}

{#snippet fussWeiter()}
  <button class="knopf" type="button" onclick={() => aus.verlassen()} data-naechster-start>Zum nächsten Start</button>
{/snippet}

{#if fest?.start.angetreten}
  {@const v = fest}
  <Fenster breite="schmal" titel={v.veranstaltung.name} untertitel="Start von {v.drache.name}" onschliessen={schliessen}>
    <p data-abgebrochen>Abgebrochen: Der Lauf zählt als schwacher Lauf.<Info von="abgebrochen" /></p>
    {#snippet fuss()}<button class="knopf" type="button" onclick={() => werteAufgegeben(v)} data-abgebrochen-werten>Lauf werten</button>{/snippet}
  </Fenster>
{:else if fest && fest.fuehrung === 'selbst'}
  {#if fest.start.turnier && !turnierKampf}
    {@const t = fest.start.turnier}
    {@const geg = fest.kampfgegner}
    <Fenster breite="breit" titel={fest.veranstaltung.name} untertitel="{TURNIERRUNDE[t.runde].name} · Start von {fest.drache.name}" onschliessen={schliessen}>
      <div class="turnier-uebersicht" data-turnier-ansicht={t.runde}>
        <p class="turnier-hinweis">
          <strong>{TURNIERRUNDE[t.runde].name}</strong><Info von="kampfturnier" />
          {#if geg} · gegen <strong>{geg.name}</strong> <span class="leise">({ARTEN[geg.art].name} · {geg.gestuet})</span>{/if}
        </p>
        <TurnierBaumTeil teilnehmer={t.teilnehmer} spiele={t.spiele} aktiveRunde={t.runde} />
      </div>
      {#snippet fuss()}
        <button class="knopf leise" type="button" onclick={schliessen}>Später antreten</button>
        <button class="knopf" type="button" data-turnier-weiter onclick={() => { turnierKampf = true; }}>
          {TURNIERRUNDE[t.runde].name} starten
        </button>
      {/snippet}
    </Fenster>
  {:else}
    <Fenster breite="voll" klasse="mit-minispiel" fuellend={aus.fuellt} titel={fest.veranstaltung.name} untertitel="Start von {fest.drache.name}" fuss={steht ? fussWeiter : aus.laeuft || gewertet ? undefined : fuss} onschliessen={() => aus.verlassen()}>
      {#key fest.start.turnier?.runde ?? 'einzel'}
        <Minispiel einsatz={startEinsatz(fest, spiel.stand.zufall.seed, fertig)} jahreszeit={kalender(fest.veranstaltung.woche).jahreszeit} aussehen={fest.drache.aussehen} werte={startWerte(fest)} feld={fest.feld} drache={fest.drache.name} gestuet={spiel.stand.gestuet.name} assistenz={fest.assistenzmodus} {testmodus} {haltBei} />
      {/key}
    </Fenster>
  {/if}
{:else if fest}
  <Fenster titel="Start" breite="schmal" onschliessen={schliessen}><p>{fest.personal?.name ?? 'Das Personal'} führt diesen Start.</p></Fenster>
{:else}
  <Fenster titel="Start" breite="schmal" onschliessen={schliessen}><p>Dieser Start ist nicht mehr offen.</p></Fenster>
{/if}

<style>
  .turnier-uebersicht {
    display: grid;
    gap: 0.7rem;
  }
  .turnier-hinweis {
    margin: 0;
  }
</style>
