<!--
  Dem Personal beim Führen zuschauen (ADR 0067): ein vom Personal geführter Start eines Festtags.
  Gezeigt wird genau der Lauf, den der Kern wertet (`personalLauf`). Gewertet wird er, sobald die Bühne erscheint:
  Wer abbricht oder neu lädt, ändert daran nichts. „Zum Ergebnis“ kürzt jederzeit ab.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { type Personal, type Startvorbereitung, ARTEN, TURNIERRUNDE, kalender, personalLauf, startvorbereitung } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import { startEinsatz, startWerte } from './start-einsatz.ts';
  import { personBild } from './hilfen.ts';
  import Info from '../lib/komponenten/Info.svelte';
  import TurnierBaumTeil from '../lib/komponenten/TurnierBaumTeil.svelte';
  import Minispiel from '../minispiele/Minispiel.svelte';
  import type { Einsatz } from '../minispiele/laden.ts';
  import { Ausstieg, ausstiegBereitstellen } from '../minispiele/ausstieg.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { type Startausgang, oberflaeche } from '../lib/oberflaeche.svelte.ts';

  interface Props {
    startId: string;
    schliessen: () => void;
  }

  let { startId, schliessen }: Props = $props();

  interface Auftritt {
    readonly v: Startvorbereitung;
    readonly personal: Personal;
    readonly p: number;
    readonly seed: number;
  }
  const lade = (): Auftritt | null => {
    try {
      return { v: startvorbereitung(spiel.stand, startId), ...personalLauf(spiel.stand, startId) };
    } catch {
      return null;
    }
  };
  // Beim Öffnen festhalten: Nach dem Werten ist der Start nicht mehr offen
  let fest = $state.raw<Auftritt | null>(untrack(lade));
  let baum = $state(untrack(() => fest?.v.start.turnier !== undefined));
  /** Was die Wertung ergab; `null`, solange der Lauf nicht begonnen hat. */
  let ausgang = $state.raw<Startausgang | null>(null);
  let wartet: ReturnType<typeof setTimeout> | undefined;
  /** Der Lauf ist vorbei und der nächste Start wartet: Das Ergebnis bleibt stehen, bis man weitergeht. */
  let steht = $state(false);
  const aus = ausstiegBereitstellen(new Ausstieg('Zum Ergebnis', abkuerzen));

  $effect(() => {
    if (aus.laeuft) untrack(() => { ausgang ??= oberflaeche.werteStart(startId, 'coach'); });
  });
  $effect(() => () => clearTimeout(wartet));

  /** „Zum Ergebnis“: im Turnier zur nächsten Runde, sonst ohne weiteres Zuschauen zu den Ergebnissen des Festtags. */
  function abkuerzen(): void {
    if (!fest || !ausgang || ausgang.weiter) return weiter();
    clearTimeout(wartet);
    oberflaeche.festtagWeiter(fest.v.start.festtag, ausgang.momente, false);
  }

  /** Ende des Laufs: Wartet noch ein Start, geht es erst auf Knopfdruck weiter, sonst von selbst. */
  function zuEnde(): void {
    if (fest && ausgang && !ausgang.weiter && oberflaeche.startWartet(fest.v.start.festtag)) steht = true;
    else wartet = setTimeout(weiter, 1800);
  }

  /** Zur nächsten Turnierrunde, zum nächsten Start oder zu den Ergebnissen. */
  function weiter(): void {
    clearTimeout(wartet);
    const v = fest?.v;
    if (!v) return;
    if (!ausgang) oberflaeche.trageAus(v.start.festtag);
    else if (ausgang.weiter) {
      aus.endet();
      ausgang = null;
      fest = lade();
      baum = true;
    } else oberflaeche.festtagWeiter(v.start.festtag, ausgang.momente);
  }

  const einsatz = ({ v, personal, p, seed }: Auftritt): Einsatz => startEinsatz(
    v, spiel.stand.zufall.seed, zuEnde, { name: personal.name, bild: personBild(personal), p, seed },
  );
</script>

{#snippet fuss()}
  <button class="knopf leise" type="button" onclick={() => aus.verlassen()} data-zum-ergebnis>{aus.text}</button>
  {@render aus.start?.()}
{/snippet}

{#snippet fussWeiter()}
  <button class="knopf" type="button" onclick={weiter} data-naechster-start>Zum nächsten Start</button>
{/snippet}

{#if fest}
  {@const { v, personal } = fest}
  {@const e = einsatz(fest)}
  {@const t = v.start.turnier}
  {#if t && baum}
    <Fenster breite="breit" titel={v.veranstaltung.name} untertitel="{TURNIERRUNDE[t.runde].name} · {personal.name} führt {v.drache.name}" onschliessen={schliessen}>
      <div class="zuschau-turnier" data-turnier-ansicht={t.runde}>
        <p>
          <strong>{TURNIERRUNDE[t.runde].name}</strong><Info von="kampfturnier" />
          {#if v.kampfgegner} · gegen <strong>{v.kampfgegner.name}</strong> <span class="leise">({ARTEN[v.kampfgegner.art].name} · {v.kampfgegner.gestuet})</span>{/if}
        </p>
        <TurnierBaumTeil teilnehmer={t.teilnehmer} spiele={t.spiele} aktiveRunde={t.runde} />
      </div>
      {#snippet fuss()}
        <button class="knopf leise" type="button" onclick={weiter} data-zum-ergebnis>Zum Ergebnis</button>
        <button class="knopf" type="button" data-turnier-weiter onclick={() => { baum = false; }}>{TURNIERRUNDE[t.runde].name} ansehen</button>
      {/snippet}
    </Fenster>
  {:else}
    <Fenster breite="voll" klasse="mit-minispiel" fuellend={aus.fuellt} titel={v.veranstaltung.name} untertitel="{personal.name} führt {v.drache.name}" fuss={steht ? fussWeiter : aus.laeuft || ausgang ? undefined : fuss} onschliessen={() => (ausgang ? weiter() : schliessen())}>
      {#key t?.runde}
        <Minispiel einsatz={e} jahreszeit={kalender(v.veranstaltung.woche).jahreszeit} aussehen={v.drache.aussehen} werte={startWerte(v)} feld={v.feld} drache={v.drache.name} gestuet={spiel.stand.gestuet.name} />
      {/key}
    </Fenster>
  {/if}
{:else}
  <Fenster titel="Start" breite="schmal" onschliessen={schliessen}><p>Dieser Start ist nicht mehr offen.</p></Fenster>
{/if}

<style>
  .zuschau-turnier {
    display: grid;
    gap: 0.7rem;
  }
  .zuschau-turnier p {
    margin: 0;
  }
</style>
