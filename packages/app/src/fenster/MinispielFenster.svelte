<!--
  Minispiel als eigene Szene (Ringvorführung bzw. Flug- oder Bodenrennen) für den selbst geführten Start eines Festtags. Das
  Ergebnis p geht an den Kern (`werteStartAus`); danach führt das Personal die übrigen Starts, und das Ergebnisfenster
  zeigt alle Starts des Festtags. Adresszeile: `test=gut|mittel|schwach`, `halt=<s>` (Aufnahmen).
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { ATTRIBUTE, type AttributId, type Startvorbereitung, rennart, startvorbereitung } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Ringvorfuehrung from '../minispiele/Ringvorfuehrung.svelte';
  import Rennen from '../minispiele/Rennen.svelte';
  import { type Leistungswerte, type MinispielErgebnis, istTestmodus } from '../minispiele/typen.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { navigation } from '../lib/navigation.svelte.ts';
  import { formatEins } from '../lib/texte.ts';

  interface Props {
    startId: string;
    schliessen: () => void;
  }

  let { startId, schliessen }: Props = $props();
  // Die Vorbereitung beim Öffnen festhalten: nach dem Auswerten ist der Start nicht mehr offen
  const fest = untrack((): Startvorbereitung | null => {
    try {
      return startvorbereitung(spiel.stand, startId);
    } catch {
      return null;
    }
  });
  const abfrage = $derived(navigation.route.abfrage);
  const testmodus = $derived(istTestmodus(abfrage['test']) ? abfrage['test'] : undefined);
  const haltBei = $derived(abfrage['halt'] ? Number(abfrage['halt']) : undefined);
  const ATTRIBUT_IDS = new Set<string>(ATTRIBUTE.map((a) => a.id));
  const werte = (v: Startvorbereitung): Leistungswerte => Object.fromEntries(Object.entries(v.werte).filter(([k]) => ATTRIBUT_IDS.has(k))) as Partial<Record<AttributId, number>>;

  function seedFuer(id: string): number {
    let h = spiel.stand.zufall.seed >>> 0;
    for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    return h;
  }

  function fertig(e: MinispielErgebnis): void {
    const v = fest;
    if (!v) return;
    setTimeout(() => oberflaeche.trageAus(v.start.festtag, { startId, p: e.p }), 900);
  }
</script>

{#if fest && fest.fuehrung === 'selbst'}
  <Fenster breite="voll" titel={fest.veranstaltung.name} untertitel="Start von {fest.drache.name}{fest.gemessen ? ` · Korridor ${formatEins(fest.korridor.min)}–${formatEins(fest.korridor.max)}` : ''}" onschliessen={schliessen}>
    {#if fest.veranstaltung.disziplin === 'schau'}
      <Ringvorfuehrung aussehen={fest.drache.aussehen} werte={werte(fest)} seed={seedFuer(startId)} assistenz={fest.assistenzmodus} {testmodus} {haltBei} onergebnis={fertig} />
    {:else}
      <Rennen aussehen={fest.drache.aussehen} werte={werte(fest)} seed={seedFuer(startId)} rennklasse={rennart(fest.veranstaltung).rennklasse} assistenz={fest.assistenzmodus} {testmodus} {haltBei} onergebnis={fertig} />
    {/if}
    {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Später antreten</button>{/snippet}
  </Fenster>
{:else if fest}
  <Fenster titel="Start" breite="schmal" onschliessen={schliessen}><p>{fest.personal?.name ?? 'Das Personal'} führt diesen Start.</p></Fenster>
{:else}
  <Fenster titel="Start" breite="schmal" onschliessen={schliessen}><p>Dieser Start ist nicht mehr offen.</p></Fenster>
{/if}
