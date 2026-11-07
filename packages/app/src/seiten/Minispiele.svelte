<!--
  Entwicklerseite: beide Minispiele mit den Referenzdrachen ausprobieren, Ergebnis p ansehen.

  URL-Parameter (hinter dem Hash, z. B. #/minispiele?spiel=rennen&drache=wyvern&seed=7):
  - spiel=schau|rennen, drache=<ArtId>, seed=<Zahl>
  - assistenz=1 – Assistenzmodus (sofort p = 0,5)
  - test=gut|mittel|schwach – simulierte Eingaben, startet sofort
  - halt=<Sekunden> – im Testmodus bei dieser Spielzeit anhalten (Bildschirmfotos)
-->
<script lang="ts">
  import type { AttributId } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Ringvorfuehrung from '../minispiele/Ringvorfuehrung.svelte';
  import Rennen from '../minispiele/Rennen.svelte';
  import { BEISPIELDRACHEN, ATTRIBUT_NAMEN, beispieldrache } from '../lib/platzhalter.ts';
  import { einstellungen } from '../lib/einstellungen.svelte.ts';
  import { formatP } from '../lib/format.ts';
  import { type MinispielErgebnis, type Testmodus, istTestmodus, urteil } from '../minispiele/typen.ts';

  interface Props {
    abfrage: Record<string, string>;
  }

  let { abfrage }: Props = $props();

  type Spiel = 'schau' | 'rennen';
  const SPIELE: { id: Spiel; name: string }[] = [
    { id: 'schau', name: 'Ringvorführung (Schau)' },
    { id: 'rennen', name: 'Flugrennen' },
  ];
  const REGLER: Record<Spiel, AttributId[]> = {
    schau: ['gelassenheit', 'mut'],
    rennen: ['geschwindigkeit', 'wendigkeit', 'ausdauer'],
  };

  // Startwerte aus der URL (einmalig übernommen)
  const start = (() => {
    const a = abfrage;
    return {
      spiel: (a['spiel'] === 'rennen' ? 'rennen' : 'schau') as Spiel,
      drache: beispieldrache(a['drache']).id,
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

  const drache = $derived(beispieldrache(drachenId));
  let werte = $state<Partial<Record<AttributId, number>>>({ ...beispieldrache(start.drache).werte });
  const assistenz = $derived(assistenzLokal ?? einstellungen.assistenz);

  /** Beim Drachenwechsel die Beispielwerte des neuen Drachen übernehmen. */
  function drachenWechsel(id: string): void {
    werte = { ...beispieldrache(id).werte };
  }

  interface Eintrag {
    nr: number;
    spiel: string;
    drache: string;
    ergebnis: MinispielErgebnis;
  }
  let protokoll = $state<Eintrag[]>([]);
  let nr = 0;

  function ergebnis(e: MinispielErgebnis): void {
    nr++;
    protokoll = [{ nr, spiel: SPIELE.find((s) => s.id === spiel)!.name, drache: drache.name, ergebnis: e }, ...protokoll].slice(0, 12);
  }

  const schluessel = $derived(`${spiel}|${drachenId}|${seed}|${assistenz}|${neuladen}|${JSON.stringify(werte)}`);
</script>

<Seitenkopf titel="Minispiele ausprobieren" symbol="wuerfel">
  <p>Entwicklerseite: beide Spiele mit den Referenzdrachen testen; p ist die Lage im Leistungskorridor.</p>
</Seitenkopf>

<div class="aufbau">
  <aside class="stapel seitenleiste">
    <form class="blatt stapel" onsubmit={(e) => e.preventDefault()} aria-label="Einstellungen für das Minispiel">
      <fieldset>
        <legend>Spiel</legend>
        <div class="stapel eng">
          {#each SPIELE as s (s.id)}
            <label class="schalter"><input type="radio" name="spiel" value={s.id} bind:group={spiel} /> <span>{s.name}</span></label>
          {/each}
        </div>
      </fieldset>

      <label class="feld">
        <span>Drache</span>
        <select bind:value={drachenId} onchange={(e) => drachenWechsel(e.currentTarget.value)}>
          {#each BEISPIELDRACHEN as d (d.id)}<option value={d.id}>{d.name} ({d.artName})</option>{/each}
        </select>
      </label>

      {#each REGLER[spiel] as id (id)}
        <label class="feld">
          <span class="regler-kopf">{ATTRIBUT_NAMEN[id] ?? id} <output class="ziffern">{werte[id] ?? 50}</output></span>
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
              <strong class="ziffern">p = {formatP(e.ergebnis.p)}</strong>
              <span class="leise klein">
                {e.ergebnis.assistenz ? 'Assistenz' : urteil(e.ergebnis.p)} · {e.spiel} · {e.drache}
              </span>
            </li>
          {/each}
        </ol>
      {/if}
    </section>
  </aside>

  <div class="spielflaeche">
    {#key schluessel}
      {#if spiel === 'schau'}
        <Ringvorfuehrung aussehen={drache.aussehen} {werte} {seed} {assistenz} {testmodus} {haltBei} wiederholbar onergebnis={ergebnis} />
      {:else}
        <Rennen aussehen={drache.aussehen} {werte} {seed} {assistenz} {testmodus} {haltBei} wiederholbar onergebnis={ergebnis} />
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
