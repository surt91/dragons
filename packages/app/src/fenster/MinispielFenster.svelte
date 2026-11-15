<!--
  Minispiel als eigene Szene (Ringvorführung, Flug- oder Bodenrennen, Zielschießen) für den selbst geführten Start eines
  Festtags. Die Minispiele werden erst hier nachgeladen (eigene Bundle-Teile, Code-Review F12). Das Ergebnis
  (Rennzeit, Punkte bzw. in der Schau p) geht an den Kern (`werteStartAus`); danach führt das Personal die übrigen Starts,
  und das Ergebnisfenster zeigt alle Starts des Festtags. Aufgabe, Bezug und das Feld der anderen Starter kommen aus der
  Startvorbereitung (ADR 0021). Adresszeile: `test=gut|mittel|schwach`, `halt=<s>` (Aufnahmen).
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import {
    ATTRIBUTE, type AttributId, type Rennklasse, type Startvorbereitung, rennart, startvorbereitung,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import type Ringvorfuehrung from '../minispiele/Ringvorfuehrung.svelte';
  import type Rennen from '../minispiele/Rennen.svelte';
  import type Zielschiessen from '../minispiele/Zielschiessen.svelte';
  import { type Leistungswerte, type MinispielErgebnis, istTestmodus } from '../minispiele/typen.ts';
  import { Ausstieg, ausstiegBereitstellen } from '../minispiele/ausstieg.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { navigation } from '../lib/navigation.svelte.ts';

  interface Props {
    startId: string;
    schliessen: () => void;
  }

  let { startId, schliessen }: Props = $props();
  // Solange das Spiel läuft, steht „Später antreten“ neben der Pause (ausstieg.svelte.ts) und das Fenster hat keinen Fuß
  const aus = ausstiegBereitstellen(new Ausstieg('Später antreten', () => schliessen()));
  // Die Vorbereitung beim Öffnen festhalten: nach dem Auswerten ist der Start nicht mehr offen
  const fest = untrack((): Startvorbereitung | null => {
    try {
      return startvorbereitung(spiel.stand, startId);
    } catch {
      return null;
    }
  });
  // Testmodus und Halt beim Öffnen festhalten: Das Minispiel kommt erst nach dem Nachladen, und bis dahin kann die
  // Adresse schon wieder ohne sie sein
  const abfrage = untrack(() => navigation.route.abfrage);
  const testmodus = istTestmodus(abfrage['test']) ? abfrage['test'] : undefined;
  const haltBei = abfrage['halt'] ? Number(abfrage['halt']) : undefined;
  const ATTRIBUT_IDS = new Set<string>(ATTRIBUTE.map((a) => a.id));
  const werte = (v: Startvorbereitung): Leistungswerte => Object.fromEntries(Object.entries(v.werte).filter(([k]) => ATTRIBUT_IDS.has(k))) as Partial<Record<AttributId, number>>;

  function seedFuer(id: string): number {
    let h = spiel.stand.zufall.seed >>> 0;
    for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    return h;
  }

  /** Das Minispiel der Disziplin, nachgeladen, mit dem, was es über die gemeinsamen Angaben hinaus braucht. */
  type Geladen =
    | { readonly disziplin: 'schau'; readonly Spiel: typeof Ringvorfuehrung }
    | { readonly disziplin: 'rennen'; readonly Spiel: typeof Rennen; readonly rennklasse: Rennklasse; readonly aufgabe: Extract<Startvorbereitung['aufgabe'], { disziplin: 'rennen' }> }
    | { readonly disziplin: 'zielschiessen'; readonly Spiel: typeof Zielschiessen; readonly aufgabe: Extract<Startvorbereitung['aufgabe'], { disziplin: 'zielschiessen' }> };

  async function laden(v: Startvorbereitung): Promise<Geladen> {
    const a = v.aufgabe;
    switch (a.disziplin) {
      case 'schau': return import('../minispiele/Ringvorfuehrung.svelte').then((m) => ({ disziplin: a.disziplin, Spiel: m.default }));
      case 'rennen': {
        const { rennklasse } = rennart(v.veranstaltung);
        return import('../minispiele/Rennen.svelte').then((m) => ({ disziplin: a.disziplin, Spiel: m.default, rennklasse, aufgabe: a }));
      }
      case 'zielschiessen': return import('../minispiele/Zielschiessen.svelte').then((m) => ({ disziplin: a.disziplin, Spiel: m.default, aufgabe: a }));
      default: return a satisfies never;
    }
  }
  const unbekannt = (g: never): string => `Kein Minispiel für ${String(g)}.`;
  // beim Öffnen festhalten wie die Vorbereitung (die Aufgabe braucht den offenen Start)
  const geladen = untrack(() => (fest && fest.fuehrung === 'selbst' ? laden(fest).catch((e: unknown) => {
    console.error(e);
    throw e;
  }) : null));

  function fertig(e: MinispielErgebnis): void {
    const v = fest;
    if (!v) return;
    setTimeout(() => oberflaeche.trageAus(v.start.festtag, { startId, ausfuehrung: e.ausfuehrung }), 900);
  }
</script>

{#snippet fuss()}<button class="knopf leise" type="button" onclick={aus.aktion}>{aus.text}</button>{/snippet}

{#if fest && fest.fuehrung === 'selbst'}
  <Fenster breite="voll" klasse="mit-minispiel" titel={fest.veranstaltung.name} untertitel="Start von {fest.drache.name}" fuss={aus.laeuft ? undefined : fuss} onschliessen={schliessen}>
    {#await geladen}
      <p class="leise">Wird vorbereitet …</p>
    {:then g}
      {#if !g}
        <p>Dieser Start ist nicht mehr offen.</p>
      {:else if g.disziplin === 'schau'}
        <g.Spiel aussehen={fest.drache.aussehen} werte={werte(fest)} seed={seedFuer(startId)} feld={fest.feld} drache={fest.drache.name} gestuet={spiel.stand.gestuet.name} wertung={fest.korridor ? { korridor: fest.korridor, basiswert: fest.basiswert, rauschen: fest.rauschen } : undefined} assistenz={fest.assistenzmodus} {testmodus} {haltBei} onergebnis={fertig} />
      {:else if g.disziplin === 'rennen'}
        <g.Spiel aussehen={fest.drache.aussehen} werte={werte(fest)} seed={seedFuer(startId)} feld={fest.feld} drache={fest.drache.name} gestuet={spiel.stand.gestuet.name} rennklasse={g.rennklasse} strecke={g.aufgabe.strecke} fahrwerte={g.aufgabe.fahrwerte} assistenz={fest.assistenzmodus} {testmodus} {haltBei} onergebnis={fertig} />
      {:else if g.disziplin === 'zielschiessen'}
        <g.Spiel aussehen={fest.drache.aussehen} werte={werte(fest)} seed={g.aufgabe.seed} feld={fest.feld} drache={fest.drache.name} gestuet={spiel.stand.gestuet.name} aufgabe={g.aufgabe.aufgabe} assistenz={fest.assistenzmodus} {testmodus} {haltBei} onergebnis={fertig} />
      {:else}
        <p>{unbekannt(g)}</p>
      {/if}
    {:catch fehler}
      <p role="alert">Das Minispiel ließ sich nicht laden: {fehler instanceof Error ? fehler.message : String(fehler)}</p>
    {/await}
  </Fenster>
{:else if fest}
  <Fenster titel="Start" breite="schmal" onschliessen={schliessen}><p>{fest.personal?.name ?? 'Das Personal'} führt diesen Start.</p></Fenster>
{:else}
  <Fenster titel="Start" breite="schmal" onschliessen={schliessen}><p>Dieser Start ist nicht mehr offen.</p></Fenster>
{/if}
