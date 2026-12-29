<!--
  Übungslauf an einer Anlage des Trainingsplatzes (ADR 0022): das Minispiel der Disziplin mit dem eigenen Drachen auf
  der gewählten Strecke bzw. Zielbahn, im selben Rahmen wie ein Start (Minispielrahmen, Spielbühne), aber ohne
  Gegnerfeld und ohne Einordnung. Aufgabe und Bezug liefert der Kern (`uebungslauf`), das Ergebnis wertet er aus
  (`uebungsErgebnis`); der Spielstand ändert sich nicht. „Noch einmal“ spielt einen neuen Lauf (andere Strecke bzw.
  andere Ziele), „Fertig“ schließt. Adresszeile: `test=gut|mittel|schwach`, `halt=<s>` (Aufnahmen und Prüfungen).
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import {
    ATTRIBUTE, type AttributId, type Uebungslauf, type Uebungsziel, aussehenVon, ergebnisText, kalender, ordnung, pruefeUebungslauf, uebungsErgebnis, uebungslauf,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Minispiel from '../minispiele/Minispiel.svelte';
  import type { Einsatz } from '../minispiele/laden.ts';
  import { type Leistungswerte, type MinispielErgebnis, istTestmodus } from '../minispiele/typen.ts';
  import { Ausstieg, ausstiegBereitstellen } from '../minispiele/ausstieg.svelte.ts';
  import { kampfGegner } from '../minispiele/kampf/gegner.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { navigation } from '../lib/navigation.svelte.ts';
  import { uebungsgegnerVon, uebungszielName } from '../lib/trainingsplatz.ts';
  import { kurzname } from '../raeume/hilfen.ts';

  interface Props {
    drachenId: string;
    ziel: Uebungsziel;
    schliessen: () => void;
  }

  let { drachenId, ziel, schliessen }: Props = $props();
  // Solange das Spiel läuft, steht „Aufhören“ neben der Pause (ausstieg.svelte.ts) und das Fenster hat keinen Fuß
  const aus = ausstiegBereitstellen(new Ausstieg('Aufhören', () => schliessen()));
  const abfrage = untrack(() => navigation.route.abfrage);
  const testmodus = istTestmodus(abfrage['test']) ? abfrage['test'] : undefined;
  const haltBei = abfrage['halt'] ? Number(abfrage['halt']) : undefined;
  const ATTRIBUT_IDS = new Set<string>(ATTRIBUTE.map((a) => a.id));
  const werte = (l: Uebungslauf): Leistungswerte => Object.fromEntries(Object.entries(l.werte).filter(([k]) => ATTRIBUT_IDS.has(k))) as Partial<Record<AttributId, number>>;

  /** Nummer des Laufs: Jeder neue Lauf hat eine andere Strecke bzw. andere Ziele. */
  let nr = $state(0);
  const grund = untrack(() => pruefeUebungslauf(spiel.stand, drachenId, ziel));
  const drache = untrack(() => spiel.stand.drachen[drachenId]);
  // Der Lauf hängt nur an seiner Nummer; der Spielstand ändert sich während des Übens nicht
  const lauf = $derived.by(() => {
    const n = nr;
    return grund ? null : untrack(() => uebungslauf(spiel.stand, drachenId, ziel, n));
  });
  /** Eigene Ergebnisse dieser Sitzung (nicht gespeichert). */
  let ergebnisse = $state<number[]>([]);
  let fertig = $state(false);
  const aussehen = untrack(() => (drache ? aussehenVon(drache, spiel.stand.woche) : null));
  /** Im Übungskampf steht der eigene Gegner mit seinem Aussehen im Ring (Spieltest 2, Nr. 29). */
  const gegnerAussehen = untrack(() => {
    const id = uebungsgegnerVon(ziel);
    const g = id ? spiel.stand.drachen[id] : undefined;
    return g ? aussehenVon(g, spiel.stand.woche) : null;
  });

  /** Was das Minispiel aus der Aufgabe des Laufs bekommt; `null`, wenn dem Lauf dafür etwas fehlt. */
  function einsatz(l: Uebungslauf, seed: number): Einsatz | null {
    const a = l.aufgabe;
    const onergebnis = (x: MinispielErgebnis) => gespielt(l, x);
    switch (a.disziplin) {
      case 'schau': return l.korridor ? { spiel: a.disziplin, seed, wertung: { korridor: l.korridor, basiswert: l.basiswert, rauschen: 0, werte: l.werte }, onergebnis } : null;
      case 'rennen': return l.rennklasse ? { spiel: a.disziplin, seed, rennklasse: l.rennklasse, strecke: a.strecke, fahrwerte: a.fahrwerte, onergebnis } : null;
      case 'zielschiessen': return { spiel: a.disziplin, seed: a.seed, aufgabe: a.aufgabe, onergebnis };
      case 'kampf': return { spiel: a.disziplin, seed: a.aufgabe.seed, aufgabe: a.aufgabe, gegner: { ...kampfGegner(a.gegner), aussehen: gegnerAussehen ?? kampfGegner(a.gegner).aussehen }, onergebnis };
      default: return a satisfies never;
    }
  }

  function gespielt(l: Uebungslauf, e: MinispielErgebnis): void {
    if (typeof e.ausfuehrung === 'string') return;
    ergebnisse = [...ergebnisse, uebungsErgebnis(l, e.ausfuehrung).ergebnis];
    fertig = true;
  }
  function nochEinmal(): void {
    fertig = false;
    nr++;
  }
  /** Bester eigener Lauf dieser Sitzung (die Reihenfolge der Disziplin kommt aus dem Kern). */
  const bestes = $derived(ergebnisse.map((ergebnis) => ({ ergebnis })).sort(ordnung(ziel.disziplin))[0]?.ergebnis ?? null);
  /** Meistertechniken, die in diesem Lauf wirken, mit ihrer Wirkung auf das Minispiel (aus dem Kern). */
  const meister = $derived(lauf ? lauf.einfluesse.filter((e): e is typeof e & { handhabung: string } => e.handhabung !== undefined) : []);
  const titel = $derived(`Übungslauf: ${uebungszielName(ziel)}`);
</script>

{#snippet fuss()}
  {#if ergebnisse.length > 1}<span class="klein" data-laeufe>Deine Läufe: {ergebnisse.map((x) => ergebnisText(ziel.disziplin, x)).join(' · ')}</span>{/if}
  <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Fertig</button>
  {#if fertig}<button class="knopf" type="button" onclick={nochEinmal} data-noch-einmal>Noch einmal</button>{/if}
  {@render aus.start?.()}
{/snippet}

{#if lauf && drache && aussehen}
  <Fenster breite="voll" klasse="mit-minispiel" fuellend={aus.fuellt} {titel}
    untertitel="{kurzname(drache)}{bestes !== null ? ` · bester Lauf ${ergebnisText(ziel.disziplin, bestes)}` : ''}"
    fuss={aus.laeuft ? undefined : fuss} onschliessen={schliessen}>
    <div class="uebungslauf" data-uebungslauf={nr}>
      <!-- immer da (auch leer), damit das Spiel in der zweiten Zeile die Höhe füllt -->
      <div class="meister-wirkung">
        {#if !aus.laeuft && meister.length > 0}
          <p class="klein" data-meister-wirkung>
            {#each meister as m, i (m.text)}{i > 0 ? ' · ' : ''}{m.text}: {m.handhabung}{/each}<Info von="meistertechnik" />
          </p>
        {/if}
      </div>
      {#key nr}
        {@const e = einsatz(lauf, nr + 1)}
        {#if e}
          <Minispiel einsatz={e} jahreszeit={kalender(spiel.stand.woche).jahreszeit} {aussehen} werte={werte(lauf)} drache={kurzname(drache)} {testmodus} {haltBei} />
        {:else}
          <p>Dieser Übungslauf geht nicht.</p>
        {/if}
      {/key}
    </div>
  </Fenster>
{:else}
  <Fenster titel="Übungslauf" breite="schmal" onschliessen={schliessen}><p>{grund ?? 'Diesen Drachen gibt es nicht im Gestüt.'}</p></Fenster>
{/if}

<style>
  /* Die Wirkung der Meistertechnik steht oben, das Spiel füllt den Rest (wie im Minispielfenster) */
  .uebungslauf {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
  }
  .meister-wirkung p {
    margin: 0 0 var(--a2);
  }
</style>
