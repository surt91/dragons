<!--
  Minispiel als eigene Szene (Ringvorführung, Flug- oder Bodenrennen, Zielschießen, Kampf) für den selbst geführten Start eines
  Festtags. Die Minispiele werden erst hier nachgeladen (`minispiele/laden.ts`, eigene Bundle-Teile, Code-Review F12). Das Ergebnis
  (Rennzeit, Punkte bzw. in der Schau p) geht an den Kern (`werteStartAus`); danach führt das Personal die übrigen Starts,
  und das Ergebnisfenster zeigt alle Starts des Festtags. Aufgabe, Bezug und das Feld der anderen Starter kommen aus der
  Startvorbereitung (ADR 0021). Adresszeile: `test=gut|mittel|schwach`, `halt=<s>` (Aufnahmen).
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import {
    ARTEN, ATTRIBUTE, type AttributId, REFERENZ_AUSSEHEN, type Startvorbereitung, TURNIERRUNDE,
    aushaengeschilderImFeld, gestuetsName, kalender, pruefeAntreten, rennart, startvorbereitung, treteAn, type Ausfuehrung,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import TurnierBaumTeil from '../lib/komponenten/TurnierBaumTeil.svelte';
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
  /** Der Lauf ist zu Ende und wird gleich gewertet: Das Fenster bleibt so lange. */
  let gewertet = $state(false);
  // Vor dem Lauf führt „Später antreten“ ohne Folgen hinaus. Läuft er, zählt er (kein zweiter Versuch): Dann steht
  // „Aufgeben“ neben der Pause (ausstieg.svelte.ts), und das Fenster hat keinen Fuß
  const aus = ausstiegBereitstellen(new Ausstieg('Später antreten', () => { if (!gewertet) schliessen(); }, {
    frage: 'Der Lauf zählt dann als schwacher Lauf.',
    beginn: () => { if (pruefeAntreten(spiel.stand, startId) === null) spiel.tue((st) => treteAn(st, startId)); },
    aufgeben: () => { if (fest) werteAus(fest, 'aufgegeben'); },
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
  const ATTRIBUT_IDS = new Set<string>(ATTRIBUTE.map((a) => a.id));
  const werte = (v: Startvorbereitung): Leistungswerte => Object.fromEntries(Object.entries(v.werte).filter(([k]) => ATTRIBUT_IDS.has(k))) as Partial<Record<AttributId, number>>;

  $effect(() => {
    if (!fest?.start.turnier || turnierKampf || testmodus === undefined) return;
    if (haltBei !== undefined) {
      turnierKampf = true;
      return;
    }
    const timer = setTimeout(() => { turnierKampf = true; }, 150);
    return () => clearTimeout(timer);
  });

  function seedFuer(id: string): number {
    let h = spiel.stand.zufall.seed >>> 0;
    for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    return h;
  }

  /** Was das Minispiel aus der Aufgabe des Starts bekommt. */
  function einsatz(v: Startvorbereitung): Einsatz {
    const a = v.aufgabe;
    const onergebnis = fertig;
    const rundenSuffix = v.start.turnier ? `|${v.start.turnier.runde}` : '';
    switch (a.disziplin) {
      case 'schau': {
        const schilder = a.gegnerFeld ? aushaengeschilderImFeld(spiel.stand.zufall.seed, v.veranstaltung) : [];
        const schauGegner = a.gegnerFeld?.map((g) => {
          const schild = schilder.find((s) => s.gestuet === g.gestuet);
          const platz = v.feld.find((f) => gestuetsName(f) === g.gestuet);
          return {
            ...g,
            name: platz?.name ?? g.name,
            aussehen: schild?.imJahr.aussehen ?? REFERENZ_AUSSEHEN[g.art],
          };
        });
        return {
          spiel: a.disziplin, seed: seedFuer(startId), richterKennung: seedFuer(`${v.start.festtag}|${v.start.veranstaltungId}`),
          schauformat: a.schauformat,
          ...(schauGegner ? { schauGegner } : {}),
          wertung: v.schau ? { ...v.schau, werte: v.werte } : undefined, onergebnis,
        };
      }
      case 'rennen': {
        const schilder = a.gegnerFeld ? aushaengeschilderImFeld(spiel.stand.zufall.seed, v.veranstaltung) : [];
        const gegnerFeld = a.gegnerFeld?.map((g) => {
          const schild = schilder.find((s) => s.gestuet === g.gestuet);
          const platz = v.feld.find((f) => gestuetsName(f) === g.gestuet);
          return {
            ...g,
            name: platz?.name ?? g.name,
            aussehen: schild?.imJahr.aussehen ?? REFERENZ_AUSSEHEN[g.art],
          };
        });
        return { spiel: a.disziplin, seed: seedFuer(startId), rennklasse: rennart(v.veranstaltung).rennklasse, strecke: a.strecke, fahrwerte: a.fahrwerte, ...(gegnerFeld ? { gegnerFeld } : {}), onergebnis };
      }
      case 'zielschiessen': {
        const schilder = a.gegnerFeld ? aushaengeschilderImFeld(spiel.stand.zufall.seed, v.veranstaltung) : [];
        const schiessGegner = a.gegnerFeld?.map((g) => {
          const schild = schilder.find((s) => s.gestuet === g.gestuet);
          const platz = v.feld.find((f) => gestuetsName(f) === g.gestuet);
          return {
            ...g,
            name: platz?.name ?? g.name,
            aussehen: schild?.imJahr.aussehen ?? REFERENZ_AUSSEHEN[g.art],
          };
        });
        return {
          spiel: a.disziplin, seed: a.seed, aufgabe: a.aufgabe, schiessformat: a.schiessformat,
          ...(schiessGegner ? { schiessGegner } : {}), onergebnis,
        };
      }
      case 'kampf': return { spiel: a.disziplin, seed: a.aufgabe.seed, aufgabe: a.aufgabe, gegner: kampfGegner(a.gegner, v.kampfgegner), richterKennung: seedFuer(`${v.start.festtag}|${v.start.veranstaltungId}${rundenSuffix}`), onergebnis };
      default: return a satisfies never;
    }
  }

  function fertig(e: MinispielErgebnis): void {
    const v = fest;
    if (!v) return;
    gewertet = true;
    setTimeout(() => werteAus(v, e.ausfuehrung), 900);
  }

  /** Gibt den Lauf an den Kern; danach folgen die nächste Turnierrunde, der nächste eigene Start oder die Ergebnisse. */
  function werteAus(v: Startvorbereitung, ausfuehrung: Ausfuehrung): void {
    if (!v.start.turnier) {
      oberflaeche.trageAus(v.start.festtag, { startId, ausfuehrung });
      return;
    }
    if (oberflaeche.werteTurnierRunde(v.start.festtag, startId, ausfuehrung)) {
      aus.endet();
      gewertet = false;
      fest = ladeVorbereitung(startId);
      turnierKampf = false;
    }
  }
</script>

{#snippet fuss()}
  <button class="knopf leise" type="button" onclick={() => aus.verlassen()}>{aus.text}</button>
  {@render aus.start?.()}
{/snippet}

{#if fest?.start.angetreten}
  {@const v = fest}
  <Fenster breite="schmal" titel={v.veranstaltung.name} untertitel="Start von {v.drache.name}" onschliessen={schliessen}>
    <p data-abgebrochen>Abgebrochen: Der Lauf zählt als schwacher Lauf.<Info von="abgebrochen" /></p>
    {#snippet fuss()}<button class="knopf" type="button" onclick={() => werteAus(v, 'aufgegeben')} data-abgebrochen-werten>Lauf werten</button>{/snippet}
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
    <Fenster breite="voll" klasse="mit-minispiel" fuellend={aus.fuellt} titel={fest.veranstaltung.name} untertitel="Start von {fest.drache.name}" fuss={aus.laeuft || gewertet ? undefined : fuss} onschliessen={() => aus.verlassen()}>
      {#key fest.start.turnier?.runde ?? 'einzel'}
        <Minispiel einsatz={einsatz(fest)} jahreszeit={kalender(fest.veranstaltung.woche).jahreszeit} aussehen={fest.drache.aussehen} werte={werte(fest)} feld={fest.feld} drache={fest.drache.name} gestuet={spiel.stand.gestuet.name} assistenz={fest.assistenzmodus} {testmodus} {haltBei} />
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
