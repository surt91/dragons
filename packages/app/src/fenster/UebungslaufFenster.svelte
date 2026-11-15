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
    ATTRIBUTE, type AttributId, type Uebungslauf, type Uebungsziel, aussehenVon, ergebnisText, ordnung, pruefeUebungslauf, uebungsErgebnis, uebungslauf,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import type Ringvorfuehrung from '../minispiele/Ringvorfuehrung.svelte';
  import type Rennen from '../minispiele/Rennen.svelte';
  import type Zielschiessen from '../minispiele/Zielschiessen.svelte';
  import { type Leistungswerte, type MinispielErgebnis, istTestmodus } from '../minispiele/typen.ts';
  import { Ausstieg, ausstiegBereitstellen } from '../minispiele/ausstieg.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { navigation } from '../lib/navigation.svelte.ts';
  import { uebungszielName } from '../lib/trainingsplatz.ts';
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

  /** Das Minispiel der Disziplin, nachgeladen. */
  type Geladen =
    | { readonly disziplin: 'schau'; readonly Spiel: typeof Ringvorfuehrung }
    | { readonly disziplin: 'rennen'; readonly Spiel: typeof Rennen }
    | { readonly disziplin: 'zielschiessen'; readonly Spiel: typeof Zielschiessen };

  function laden(z: Uebungsziel): Promise<Geladen> {
    switch (z.disziplin) {
      case 'schau': return import('../minispiele/Ringvorfuehrung.svelte').then((m) => ({ disziplin: z.disziplin, Spiel: m.default }));
      case 'rennen': return import('../minispiele/Rennen.svelte').then((m) => ({ disziplin: z.disziplin, Spiel: m.default }));
      case 'zielschiessen': return import('../minispiele/Zielschiessen.svelte').then((m) => ({ disziplin: z.disziplin, Spiel: m.default }));
      default: return z satisfies never;
    }
  }
  const geladen = untrack(() => (grund ? null : laden(ziel).catch((e: unknown) => {
    console.error(e);
    throw e;
  })));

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
  {#if fertig}<button class="knopf" type="button" onclick={nochEinmal} data-noch-einmal>Noch einmal</button>{/if}
  <button class="knopf leise" type="button" onclick={schliessen}>Fertig</button>
{/snippet}

{#if lauf && drache && aussehen}
  <Fenster breite="voll" klasse="mit-minispiel" {titel}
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
      {#await geladen}
        <p class="leise">Wird vorbereitet …</p>
      {:then g}
        {#if !g}
          <p>Dieser Übungslauf geht nicht.</p>
        {:else}
          {#key nr}
            {@const a = lauf.aufgabe}
            {#if g.disziplin === 'schau' && a.disziplin === 'schau' && lauf.korridor}
              <g.Spiel {aussehen} werte={werte(lauf)} seed={nr + 1} drache={kurzname(drache)} wertung={{ korridor: lauf.korridor, basiswert: lauf.basiswert, rauschen: 0 }} {testmodus} {haltBei} onergebnis={(e) => gespielt(lauf, e)} />
            {:else if g.disziplin === 'rennen' && a.disziplin === 'rennen' && lauf.rennklasse}
              <g.Spiel {aussehen} werte={werte(lauf)} seed={nr + 1} drache={kurzname(drache)} rennklasse={lauf.rennklasse} strecke={a.strecke} fahrwerte={a.fahrwerte} {testmodus} {haltBei} onergebnis={(e) => gespielt(lauf, e)} />
            {:else if g.disziplin === 'zielschiessen' && a.disziplin === 'zielschiessen'}
              <g.Spiel {aussehen} werte={werte(lauf)} seed={a.seed} drache={kurzname(drache)} aufgabe={a.aufgabe} {testmodus} {haltBei} onergebnis={(e) => gespielt(lauf, e)} />
            {:else}
              <p>Dieser Übungslauf geht nicht.</p>
            {/if}
          {/key}
        {/if}
      {:catch fehler}
        <p role="alert">Das Minispiel ließ sich nicht laden: {fehler instanceof Error ? fehler.message : String(fehler)}</p>
      {/await}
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
