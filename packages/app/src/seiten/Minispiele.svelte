<!--
  Entwicklerseite: alle Minispiele mit den eigenen Drachen oder den Referenzarten ausprobieren,
  Ergebnis ansehen (Rennzeit, Punkte, Richterpunkte). Wertet keine Starts aus (dafür: Wettbewerbe), deshalb ohne Gegnerfeld.
  Wird erst bei Bedarf geladen.

  URL-Parameter (hinter dem Hash, z. B. #/minispiele?spiel=rennen&drache=ref:wyvern&seed=7):
  - spiel=schau|rennen|bodenrennen|scheiben|weite|kruege, drache=<Drachen-Id> oder ref:<ArtId>, seed=<Zahl>
    (Zielschießen: Ziele und Wind aus dem Seed, der Wind nach der Jahreszeit des Spielstands)
  - assistenz=1 – Assistenzmodus (sofort p = 0,5)
  - test=gut|mittel|schwach – simulierte Eingaben, startet sofort
  - halt=<Sekunden> – im Testmodus bei dieser Spielzeit anhalten (Bildschirmfotos)
-->
<script lang="ts">
  import {
    type ArtId, type Aussehen, type AttributId, ARTEN, type Disziplin, type Rennklasse, REFERENZ_AUSSEHEN, type Zielbahn, type Zielschiessaufgabe,
    auspraegung, aussehenVon, ergebnisText, phaenotypVon, rennlauf, rennwert, stallDrachen, zielfuehrung, zielscheiben, zielwind,
  } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Ringvorfuehrung from '../minispiele/Ringvorfuehrung.svelte';
  import Rennen from '../minispiele/Rennen.svelte';
  import Zielschiessen from '../minispiele/Zielschiessen.svelte';
  import { spiel as spielstand } from '../lib/spiel.svelte.ts';
  import { attributName } from '../lib/texte.ts';
  import { formatP } from '../lib/format.ts';
  import { type MinispielErgebnis, type Testmodus, istTestmodus } from '../minispiele/typen.ts';

  interface Props {
    abfrage: Record<string, string>;
  }

  let { abfrage }: Props = $props();

  /**
   * Welches Minispiel mit welcher Klasse bzw. Zielbahn: je Disziplin, was sie zusätzlich wählt. Die Tabelle ist über
   * `Disziplin` vollständig, eine neue Disziplin meldet hier und in der Auswahl unten einen Typfehler.
   */
  type JeDisziplin<T extends Record<Disziplin, object>> = T;
  type SpielartZusatz = JeDisziplin<{ schau: object; rennen: { readonly rennklasse: Rennklasse }; zielschiessen: { readonly bahn: Zielbahn } }>;
  type Spielart = { [D in Disziplin]: { readonly disziplin: D } & SpielartZusatz[D] }[Disziplin];
  const ZIEL_REGLER: readonly AttributId[] = ['praezision', 'gelassenheit', 'odemKraft', 'odemReichweite', 'wendigkeit', 'ausdauer'];
  const SPIELE = {
    schau: { name: 'Ringvorführung (Schau)', art: { disziplin: 'schau' }, regler: ['gelassenheit', 'mut'] },
    rennen: { name: 'Flugrennen', art: { disziplin: 'rennen', rennklasse: 'flug' }, regler: rennlauf.RENN_EIGENSCHAFTEN.flug },
    bodenrennen: { name: 'Bodenrennen', art: { disziplin: 'rennen', rennklasse: 'boden' }, regler: rennlauf.RENN_EIGENSCHAFTEN.boden },
    scheiben: { name: 'Zielschießen: Scheiben', art: { disziplin: 'zielschiessen', bahn: 'scheiben' }, regler: ZIEL_REGLER },
    weite: { name: 'Zielschießen: Weitziele', art: { disziplin: 'zielschiessen', bahn: 'weite' }, regler: ZIEL_REGLER },
    kruege: { name: 'Zielschießen: Tonkrüge', art: { disziplin: 'zielschiessen', bahn: 'kruege' }, regler: ZIEL_REGLER },
  } as const satisfies Record<string, { name: string; art: Spielart; regler: readonly AttributId[] }>;
  type Spiel = keyof typeof SPIELE;
  const SPIEL_IDS = Object.keys(SPIELE) as Spiel[];
  const istSpiel = (x: string | undefined): x is Spiel => x !== undefined && x in SPIELE;

  const unbekannt = (art: never): string => `Kein Minispiel für ${JSON.stringify(art)}.`;

  /** Strecke (Sprint) und Fahrwerte ohne Start: Rennwert aus den Reglern wie im Kern. */
  function probeRennen(klasse: Rennklasse, s: number, w: Partial<Record<AttributId, number>>) {
    const x = (id: AttributId) => w[id] ?? 50;
    const rw = rennwert({ geschwindigkeit: x('geschwindigkeit'), wendigkeit: x('wendigkeit'), ausdauer: x('ausdauer'), masse: 30, staerke: x('staerke'), panzerung: x('panzerung') }, 'sprint', klasse);
    return { strecke: rennlauf.erzeugeStrecke(s, 'sprint'), fahrwerte: rennlauf.fahrwerte(w, rw, klasse) };
  }

  /** Aufgabe des Zielschießens ohne Start: Ziele und Wind aus dem Seed, Führung aus den Reglern. */
  function probeAufgabe(bahn: Zielbahn, s: number, w: Partial<Record<AttributId, number>>): Zielschiessaufgabe {
    const v = { id: `probe-${bahn}-${s}`, zielbahn: bahn, woche: spielstand.stand.woche };
    const x = (id: AttributId) => w[id] ?? 50;
    return {
      bahn, ziele: zielscheiben(s, v), wind: zielwind(s, v),
      fuehrung: zielfuehrung({
        praezision: x('praezision'), gelassenheit: x('gelassenheit'), odemKraft: x('odemKraft'), odemReichweite: x('odemReichweite'),
        wendigkeit: x('wendigkeit'), ausdauer: x('ausdauer'),
      }),
    };
  }

  interface Auswahl {
    id: string;
    name: string;
    aussehen: Aussehen;
    werte: Partial<Record<AttributId, number>>;
  }

  /** Eigene Drachen (mit ihren Werten) und die Referenzarten (mittlere Werte). */
  const auswahl = $derived.by((): Auswahl[] => {
    const st = spielstand.stand;
    const eigene = stallDrachen(st).map((d) => {
      const ph = phaenotypVon(d);
      const a = auspraegung(d, st.woche, ph);
      return {
        id: d.id,
        name: d.name,
        aussehen: aussehenVon(d, st.woche, ph),
        werte: {
          geschwindigkeit: a.geschwindigkeit, wendigkeit: a.wendigkeit, ausdauer: a.ausdauer, staerke: a.staerke, panzerung: a.panzerung,
          praezision: a.praezision, odemKraft: a.odemKraft, odemReichweite: a.odemReichweite,
          gelassenheit: ph.potenzial.gelassenheit, mut: ph.potenzial.mut,
        },
      };
    });
    const referenz = (Object.keys(REFERENZ_AUSSEHEN) as ArtId[]).map((art) => ({
      id: `ref:${art}`,
      name: `${ARTEN[art].name} (Referenz)`,
      aussehen: REFERENZ_AUSSEHEN[art],
      werte: {
        geschwindigkeit: 50, wendigkeit: 50, ausdauer: 50, staerke: 50, panzerung: 50, praezision: 50, odemKraft: 50, odemReichweite: 50,
        gelassenheit: 50, mut: 50,
      },
    }));
    return [...eigene, ...referenz];
  });
  const finde = (id: string | undefined): Auswahl => auswahl.find((x) => x.id === id) ?? auswahl[0]!;

  // Startwerte aus der URL (einmalig übernommen)
  const start = (() => {
    const a = abfrage;
    return {
      spiel: istSpiel(a['spiel']) ? a['spiel'] : 'schau',
      drache: finde(a['drache']).id,
      seed: Number.isFinite(Number(a['seed'])) && a['seed'] ? Number(a['seed']) : 1,
      assistenz: a['assistenz'] === '1' ? true : a['assistenz'] === '0' ? false : undefined,
      test: istTestmodus(a['test']) ? a['test'] : undefined,
      halt: a['halt'] && Number.isFinite(Number(a['halt'])) ? Number(a['halt']) : undefined,
    };
  })();

  let spiel = $state<Spiel>(start.spiel);
  let drachenId = $state(start.drache);
  let seed = $state(start.seed);
  let assistenzLokal = $state<boolean | undefined>(start.assistenz);
  const testmodus: Testmodus | undefined = start.test;
  const haltBei: number | undefined = start.halt;
  let neuladen = $state(0);

  const drache = $derived(finde(drachenId));
  let werte = $state<Partial<Record<AttributId, number>>>({ ...finde(start.drache).werte });
  const assistenz = $derived(assistenzLokal ?? spielstand.stand.einstellungen.assistenzmodus);

  /** Beim Drachenwechsel die Werte des neuen Drachen übernehmen. */
  function drachenWechsel(id: string): void {
    werte = { ...finde(id).werte };
  }

  interface Eintrag {
    nr: number;
    id: Spiel;
    spiel: string;
    drache: string;
    ergebnis: MinispielErgebnis;
  }
  let protokoll = $state<Eintrag[]>([]);
  let nr = 0;

  function ergebnis(e: MinispielErgebnis): void {
    nr++;
    protokoll = [{ nr, id: spiel, spiel: SPIELE[spiel].name, drache: drache.name, ergebnis: e }, ...protokoll].slice(0, 12);
  }

  const schluessel = $derived(`${spiel}|${drachenId}|${seed}|${assistenz}|${neuladen}|${JSON.stringify(werte)}`);
</script>

<Seitenkopf titel="Minispiele ausprobieren" symbol="wuerfel">
  <p>Entwicklerseite: alle Spiele mit deinen Drachen testen, ohne Start; p ist die Lage im Leistungskorridor.</p>
</Seitenkopf>

<div class="aufbau">
  <aside class="stapel seitenleiste">
    <form class="blatt stapel" onsubmit={(e) => e.preventDefault()} aria-label="Einstellungen für das Minispiel">
      <fieldset>
        <legend>Spiel</legend>
        <div class="stapel eng">
          {#each SPIEL_IDS as id (id)}
            <label class="schalter"><input type="radio" name="spiel" value={id} bind:group={spiel} /> <span>{SPIELE[id].name}</span></label>
          {/each}
        </div>
      </fieldset>

      <label class="feld">
        <span>Drache</span>
        <select bind:value={drachenId} onchange={(e) => drachenWechsel(e.currentTarget.value)}>
          {#each auswahl as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
        </select>
      </label>

      {#each SPIELE[spiel].regler as id (id)}
        <label class="feld">
          <span class="regler-kopf">{attributName(id)} <output class="ziffern">{werte[id] ?? 50}</output></span>
          <input type="range" min="0" max="100" step="1" bind:value={() => werte[id] ?? 50, (v) => (werte[id] = v)} />
        </label>
      {/each}

      <label class="feld">
        <span>Seed</span>
        <input type="number" min="0" step="1" bind:value={seed} />
      </label>

      <label class="schalter">
        <input type="checkbox" bind:checked={() => assistenz, (v) => (assistenzLokal = v)} />
        <span>Assistenzmodus <span class="leise klein">(sofort p = 0,5)</span></span>
      </label>

      <button class="knopf leise" type="button" onclick={() => neuladen++}><Piktogramm name="neu" /> Spiel neu laden</button>
      {#if testmodus}
        <p class="abzeichen see">Testmodus: {testmodus}{haltBei !== undefined ? `, Halt bei ${haltBei} s` : ''}</p>
      {/if}
    </form>

    <section class="blatt protokoll" aria-labelledby="protokoll-titel" aria-live="polite">
      <h2 id="protokoll-titel" class="zier">Ergebnisse</h2>
      {#if protokoll.length === 0}
        <p class="leise">Noch keine Ergebnisse.</p>
      {:else}
        <ol>
          {#each protokoll as e (e.nr)}
            <li>
              <strong class="ziffern">{e.ergebnis.ergebnis === null ? 'Assistenz' : ergebnisText(SPIELE[e.id].art.disziplin, e.ergebnis.ergebnis)}</strong>
              <span class="leise klein">
                {typeof e.ergebnis.ausfuehrung === 'number' ? `p = ${formatP(e.ergebnis.ausfuehrung)} · ` : ''}{e.spiel} · {e.drache}
              </span>
            </li>
          {/each}
        </ol>
      {/if}
    </section>
  </aside>

  <div class="spielflaeche">
    {#key schluessel}
      {@const art: Spielart = SPIELE[spiel].art}
      {#if art.disziplin === 'schau'}
        <Ringvorfuehrung aussehen={drache.aussehen} {werte} {seed} {assistenz} {testmodus} {haltBei} wiederholbar onergebnis={ergebnis} />
      {:else if art.disziplin === 'rennen'}
        {@const r = probeRennen(art.rennklasse, seed, werte)}
        <Rennen aussehen={drache.aussehen} {werte} {seed} rennklasse={art.rennklasse} strecke={r.strecke} fahrwerte={r.fahrwerte} {assistenz} {testmodus} {haltBei} wiederholbar onergebnis={ergebnis} />
      {:else if art.disziplin === 'zielschiessen'}
        <Zielschiessen aussehen={drache.aussehen} {werte} {seed} aufgabe={probeAufgabe(art.bahn, seed, werte)} {assistenz} {testmodus} {haltBei} wiederholbar onergebnis={ergebnis} />
      {:else}
        <p>{unbekannt(art)}</p>
      {/if}
    {/key}
  </div>
</div>

<style>
  .aufbau {
    display: grid;
    grid-template-columns: 18.5rem minmax(0, 1fr);
    gap: var(--a5);
    align-items: start;
  }
  @media (max-width: 980px) {
    .aufbau {
      grid-template-columns: 1fr;
    }
    .spielflaeche {
      order: -1;
    }
  }
  .seitenleiste,
  .spielflaeche {
    min-width: 0;
  }
  .seitenleiste .blatt {
    padding: var(--a4);
  }
  .seitenleiste select,
  .seitenleiste input[type='number'] {
    width: 100%;
    min-width: 0;
  }
  .stapel.eng {
    gap: var(--a2);
  }
  fieldset {
    border: 0;
    padding: 0;
  }
  legend {
    padding: 0;
    margin-bottom: var(--a2);
    font-size: var(--groesse-text);
    font-family: var(--schrift-text);
  }
  .regler-kopf {
    display: flex;
    justify-content: space-between;
  }
  .protokoll ol {
    margin: 0;
    padding-left: 1.4rem;
    display: grid;
    gap: var(--a2);
  }
  .protokoll li {
    display: grid;
  }
  .protokoll h2 {
    font-size: var(--groesse-h3);
  }
</style>
