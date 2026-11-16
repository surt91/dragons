<!--
  Minispiel als eigene Szene (Ringvorführung, Flug- oder Bodenrennen, Zielschießen, Kampf) für den selbst geführten Start eines
  Festtags. Die Minispiele werden erst hier nachgeladen (`minispiele/laden.ts`, eigene Bundle-Teile, Code-Review F12). Das Ergebnis
  (Rennzeit, Punkte bzw. in der Schau p) geht an den Kern (`werteStartAus`); danach führt das Personal die übrigen Starts,
  und das Ergebnisfenster zeigt alle Starts des Festtags. Aufgabe, Bezug und das Feld der anderen Starter kommen aus der
  Startvorbereitung (ADR 0021). Adresszeile: `test=gut|mittel|schwach`, `halt=<s>` (Aufnahmen).
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { ATTRIBUTE, type AttributId, type Startvorbereitung, rennart, startvorbereitung } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Minispiel from '../minispiele/Minispiel.svelte';
  import type { Einsatz } from '../minispiele/laden.ts';
  import { type Leistungswerte, type MinispielErgebnis, istTestmodus } from '../minispiele/typen.ts';
  import { Ausstieg, ausstiegBereitstellen } from '../minispiele/ausstieg.svelte.ts';
  import { kampfGegner } from '../minispiele/kampf/gegner.ts';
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

  /** Was das Minispiel aus der Aufgabe des Starts bekommt. */
  function einsatz(v: Startvorbereitung): Einsatz {
    const a = v.aufgabe;
    const onergebnis = fertig;
    switch (a.disziplin) {
      case 'schau': return { spiel: a.disziplin, seed: seedFuer(startId), richterKennung: seedFuer(`${v.start.festtag}|${v.start.veranstaltungId}`), wertung: v.korridor ? { korridor: v.korridor, basiswert: v.basiswert, rauschen: v.rauschen } : undefined, onergebnis };
      case 'rennen': return { spiel: a.disziplin, seed: seedFuer(startId), rennklasse: rennart(v.veranstaltung).rennklasse, strecke: a.strecke, fahrwerte: a.fahrwerte, onergebnis };
      case 'zielschiessen': return { spiel: a.disziplin, seed: a.seed, aufgabe: a.aufgabe, onergebnis };
      case 'kampf': return { spiel: a.disziplin, seed: a.aufgabe.seed, aufgabe: a.aufgabe, gegner: kampfGegner(a.gegner, v.kampfgegner), richterKennung: seedFuer(`${v.start.festtag}|${v.start.veranstaltungId}`), onergebnis };
      default: return a satisfies never;
    }
  }

  function fertig(e: MinispielErgebnis): void {
    const v = fest;
    if (!v) return;
    setTimeout(() => oberflaeche.trageAus(v.start.festtag, { startId, ausfuehrung: e.ausfuehrung }), 900);
  }
</script>

{#snippet fuss()}<button class="knopf leise" type="button" onclick={aus.aktion}>{aus.text}</button>{/snippet}

{#if fest && fest.fuehrung === 'selbst'}
  <Fenster breite="voll" klasse="mit-minispiel" titel={fest.veranstaltung.name} untertitel="Start von {fest.drache.name}" fuss={aus.laeuft ? undefined : fuss} onschliessen={schliessen}>
    <Minispiel einsatz={einsatz(fest)} aussehen={fest.drache.aussehen} werte={werte(fest)} feld={fest.feld} drache={fest.drache.name} gestuet={spiel.stand.gestuet.name} assistenz={fest.assistenzmodus} {testmodus} {haltBei} />
  </Fenster>
{:else if fest}
  <Fenster titel="Start" breite="schmal" onschliessen={schliessen}><p>{fest.personal?.name ?? 'Das Personal'} führt diesen Start.</p></Fenster>
{:else}
  <Fenster titel="Start" breite="schmal" onschliessen={schliessen}><p>Dieser Start ist nicht mehr offen.</p></Fenster>
{/if}
