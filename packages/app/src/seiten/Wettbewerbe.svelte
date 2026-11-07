<!--
  Wettbewerbe: Kalender, Veranstaltungen der Woche, Nennung (Limit, `pruefeStart`), je Start
  selbst spielen (Minispiel mit `startvorbereitung`) oder Coach – danach `werteStartAus` und das
  Ergebnis mit Rangliste und Korridor-Erklärung (ADR 0002).
-->
<script lang="ts">
  import {
    ATTRIBUTE, type AttributId, LIGEN, NENNUNGSLIMIT, STRECKENPROFILE, type StartErgebnis, type Startvorbereitung,
    artBezeichnung, bereiteStartVor, kalenderVorschau, pruefeStart, stallDrachen, startvorbereitung, veranstaltung,
    veranstaltungenInWoche, werteStartAus,
  } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Ringvorfuehrung from '../minispiele/Ringvorfuehrung.svelte';
  import Rennen from '../minispiele/Rennen.svelte';
  import { type Leistungswerte, type MinispielErgebnis, istTestmodus } from '../minispiele/typen.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { link } from '../lib/navigation.svelte.ts';
  import { attributName, datumText, formatEins, formatGold } from '../lib/texte.ts';
  import { formatP } from '../lib/format.ts';

  interface Props {
    abfrage?: Record<string, string>;
  }

  let { abfrage = {} }: Props = $props();
  const testmodus = $derived(istTestmodus(abfrage['test']) ? abfrage['test'] : undefined);
  const haltBei = $derived(abfrage['halt'] ? Number(abfrage['halt']) : undefined);

  const s = $derived(spiel.stand);
  const dieseWoche = $derived(veranstaltungenInWoche(s.woche));
  const vorschau = $derived(kalenderVorschau(s, 9).filter((v) => v.woche > s.woche));
  const drachen = $derived(stallDrachen(s));
  const assistenz = $derived(s.einstellungen.assistenzmodus);

  let wahl = $state<Record<string, string>>({});
  const gewaehlt = (vId: string): string | undefined =>
    wahl[vId] ?? drachen.find((d) => pruefeStart(s, vId, d.id) === null)?.id ?? drachen[0]?.id;

  let spielt = $state.raw<Startvorbereitung | null>(null);
  let ergebnis = $state.raw<{ ergebnis: StartErgebnis; vorbereitung: Startvorbereitung } | null>(null);
  let bereich = $state<HTMLElement | null>(null);

  const ATTRIBUT_IDS = new Set<string>(ATTRIBUTE.map((a) => a.id));
  /** Minispielwerte: nur echte Attribute (z. B. Gelassenheit, Geschwindigkeit). */
  function minispielWerte(v: Startvorbereitung): Leistungswerte {
    return Object.fromEntries(Object.entries(v.werte).filter(([k]) => ATTRIBUT_IDS.has(k))) as Partial<Record<AttributId, number>>;
  }

  function seedFuer(startId: string): number {
    let h = s.zufall.seed >>> 0;
    for (const c of startId) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    return h;
  }

  function oben(): void {
    queueMicrotask(() => {
      bereich?.scrollIntoView({ block: 'start' });
      bereich?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    });
  }

  function nennen(vId: string): void {
    const dId = gewaehlt(vId);
    if (!dId) return;
    spiel.tueMit(
      (st) => bereiteStartVor(st, vId, dId),
      (r) => `${r.vorbereitung.drache.name} ist genannt (Startgebühr ${formatGold(r.vorbereitung.veranstaltung.startgebuehr)}).`,
    );
  }

  function selbstSpielen(startId: string): void {
    try {
      spielt = startvorbereitung(s, startId);
      ergebnis = null;
      oben();
    } catch (e) {
      spiel.melde((e as Error).message, 'fehler');
    }
  }

  function auswerten(startId: string, p: number | 'coach'): void {
    let vorbereitung: Startvorbereitung;
    try {
      vorbereitung = startvorbereitung(s, startId);
    } catch (e) {
      spiel.melde((e as Error).message, 'fehler');
      return;
    }
    const r = spiel.tueMit((st) => werteStartAus(st, startId, p));
    spielt = null;
    if (r) {
      ergebnis = { ergebnis: r.ergebnis, vorbereitung };
      oben();
    }
  }

  function minispielFertig(e: MinispielErgebnis): void {
    if (spielt) auswerten(spielt.start.id, e.p);
  }

  const quelleText = (e: StartErgebnis, v: Startvorbereitung): string =>
    e.quelleP === 'coach' ? `${v.coach?.name ?? 'Coach'} (Coach)` : e.quelleP === 'assistenz' ? 'Assistenzmodus' : 'selbst gespielt';

  const beschreibung = (vId: string): string => {
    const v = veranstaltung(vId);
    if (v.disziplin === 'rennen') {
      const g = STRECKENPROFILE[v.strecke ?? 'sprint'].gewichte;
      return `Rennen · zählt ${Object.entries(g).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).map(([k]) => attributName(k)).join(', ')}`;
    }
    return `Schau · bewertet Standardtreue, Symmetrie, Glanz und Gelassenheit`;
  };
</script>

<div bind:this={bereich} class="anker"></div>

{#if spielt}
  <Seitenkopf titel={spielt.veranstaltung.name} symbol="pokal">
    <p>
      Start von <strong>{spielt.drache.name}</strong>. Basiswert {formatEins(spielt.basiswert)}, Leistungskorridor
      {formatEins(spielt.korridor.min)}–{formatEins(spielt.korridor.max)}. Das Minispiel bestimmt nur die Lage im Korridor.
    </p>
    {#snippet aktion()}
      <button class="knopf leise" type="button" onclick={() => (spielt = null)}>Später spielen</button>
    {/snippet}
  </Seitenkopf>
  {#key spielt.start.id}
    {#if spielt.veranstaltung.disziplin === 'schau'}
      <Ringvorfuehrung
        aussehen={spielt.drache.aussehen}
        werte={minispielWerte(spielt)}
        seed={seedFuer(spielt.start.id)}
        assistenz={assistenz}
        {testmodus}
        {haltBei}
        onergebnis={minispielFertig}
      />
    {:else}
      <Rennen
        aussehen={spielt.drache.aussehen}
        werte={minispielWerte(spielt)}
        seed={seedFuer(spielt.start.id)}
        assistenz={assistenz}
        {testmodus}
        {haltBei}
        onergebnis={minispielFertig}
      />
    {/if}
  {/key}
{:else if ergebnis}
  {@const e = ergebnis.ergebnis}
  {@const v = ergebnis.vorbereitung}
  {@const anteil = (e.ergebnis - v.korridor.min) / Math.max(0.1, v.korridor.max - v.korridor.min)}
  <Seitenkopf titel="Platz {e.platz} von {e.teilnehmer}" symbol="pokal">
    <p>{v.drache.name} bei „{v.veranstaltung.name}“.</p>
    {#snippet aktion()}
      <button class="knopf" type="button" onclick={() => (ergebnis = null)}>Zurück zu den Wettbewerben</button>
    {/snippet}
  </Seitenkopf>
  <div class="ergebnis-aufbau">
    <section class="blatt pergament" aria-labelledby="korridor-titel">
      <h2 id="korridor-titel" class="zier" tabindex="-1">So kam das Ergebnis zustande</h2>
      <DrachenBild aussehen={v.drache.aussehen} alt={v.drache.name} groesse="mittel" />
      <ol class="erklaerung">
        <li>Dein Basiswert: <strong>{formatEins(v.basiswert)}</strong> – berechnet allein aus dem Drachen.</li>
        <li>Daraus der Leistungskorridor: <strong>{formatEins(v.korridor.min)} bis {formatEins(v.korridor.max)}</strong>.</li>
        <li>Dein p = <strong>{formatP(e.p)}</strong> ({quelleText(e, v)}) legt das Ergebnis im Korridor fest: <strong>{formatEins(e.ergebnis)}</strong>.</li>
      </ol>
      <div class="korridor" aria-hidden="true">
        <span class="marke" style:left="{Math.max(0, Math.min(1, anteil)) * 100}%"></span>
      </div>
      <div class="enden klein leise" aria-hidden="true"><span>{formatEins(v.korridor.min)}</span><span>{formatEins(v.korridor.max)}</span></div>
      <p class="reihe">
        <span class="abzeichen glut"><Piktogramm name="muenze" /> {e.preisgeld > 0 ? `+${formatGold(e.preisgeld)}` : 'kein Preisgeld'}</span>
        <span class="abzeichen see"><Piktogramm name="stern" /> Ruf {e.rufAenderung > 0 ? `+${e.rufAenderung}` : 'unverändert'}</span>
      </p>
    </section>
    <section class="blatt" aria-labelledby="rangliste-titel">
      <h2 id="rangliste-titel" class="zier">Rangliste</h2>
      <table class="tabelle">
        <thead><tr><th scope="col">Platz</th><th scope="col">Drache</th><th scope="col">Gestüt</th><th scope="col">Ergebnis</th></tr></thead>
        <tbody>
          {#each e.rangliste as r, i (i)}
            <tr class:eigen={r.eigen}>
              <td class="ziffern">{i + 1}.</td>
              <th scope="row">{r.name}{#if r.eigen}<span class="abzeichen moos dein">dein Drache</span>{/if}</th>
              <td>{r.gestuet}</td>
              <td class="ziffern">{formatEins(r.ergebnis)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>
  </div>
{:else}
  <Seitenkopf titel="Wettbewerbe" symbol="pokal">
    <p>
      Höchstens {NENNUNGSLIMIT} Starts je Veranstaltung. Pro Start spielst du selbst oder schickst den Coach. Die Zucht
      bestimmt den Korridor, dein Können die Lage darin.
    </p>
  </Seitenkopf>

  {#if assistenz}
    <p class="hinweis">
      <Piktogramm name="info" />
      <span>Assistenzmodus ist an: Beim Selbstspielen zählt fest p = 0,5. <a href={link('einstellungen')}>Einstellungen</a></span>
    </p>
  {/if}

  <section aria-labelledby="woche-titel" class="woche">
    <h2 id="woche-titel" class="zier">Diese Woche · {datumText(s.woche)}</h2>
    {#if dieseWoche.length === 0}
      <p class="leise">Diese Woche finden keine Wettbewerbe statt. Der Kalender unten zeigt die nächsten Termine.</p>
    {/if}
    {#each dieseWoche as v (v.id)}
      {@const offene = s.wettbewerb.offeneStarts.filter((x) => x.veranstaltungId === v.id)}
      {@const fertige = s.wettbewerb.ergebnisse.filter((x) => x.veranstaltungId === v.id)}
      {@const dId = gewaehlt(v.id)}
      <article class="blatt veranstaltung">
        <header>
          <h3><Piktogramm name={v.disziplin === 'schau' ? 'pokal' : 'wind'} /> {v.name}</h3>
          <p class="reihe klein">
            <span class="abzeichen">{LIGEN[v.liga].name}-Liga</span>
            <span class="abzeichen">Startgebühr {formatGold(v.startgebuehr)}</span>
            <span class="abzeichen glut">Preisgeld {v.preisgeld.map((x) => formatGold(x)).join(' / ')}</span>
            <span class="abzeichen see">Nennungen {offene.length + fertige.length} von {NENNUNGSLIMIT}</span>
          </p>
          <p class="leise klein">{beschreibung(v.id)}</p>
        </header>

        {#if drachen.length > 0}
          <div class="nennung">
            <label class="feld">
              <span>Drache nennen</span>
              <select value={dId} onchange={(e) => (wahl[v.id] = e.currentTarget.value)}>
                {#each drachen as d (d.id)}
                  <option value={d.id}>{d.name} ({artBezeichnung(d.artanteile)}){pruefeStart(s, v.id, d.id) ? ' – nicht möglich' : ''}</option>
                {/each}
              </select>
            </label>
            <Aktionsknopf grund={dId ? pruefeStart(s, v.id, dId) : 'Kein Drache gewählt.'} onclick={() => nennen(v.id)}>
              <Piktogramm name="plus" /> Nennen
            </Aktionsknopf>
          </div>
        {/if}

        {#each offene as start (start.id)}
          {@const vb = startvorbereitung(s, start.id)}
          <div class="start">
            <DrachenBild aussehen={vb.drache.aussehen} alt="" groesse="mini" />
            <div>
              <strong>{vb.drache.name}</strong>
              <p class="klein leise">Basiswert {formatEins(vb.basiswert)} · Korridor {formatEins(vb.korridor.min)}–{formatEins(vb.korridor.max)}</p>
            </div>
            <div class="reihe">
              <button class="knopf" type="button" onclick={() => selbstSpielen(start.id)}>
                <Piktogramm name="start" /> Selbst spielen
              </button>
              <Aktionsknopf art="leise" grund={vb.coach ? null : 'Kein Coach angestellt.'} onclick={() => auswerten(start.id, 'coach')}>
                <Piktogramm name="person" />
                {vb.coach ? `${vb.coach.name} schicken (p ≈ ${formatP(vb.coach.erwartungP)})` : 'Coach schicken'}
              </Aktionsknopf>
            </div>
          </div>
        {/each}

        {#each fertige as e (e.startId)}
          <p class="fertig">
            <Piktogramm name="haken" />
            {s.drachen[e.drachenId]?.name}: Platz {e.platz} von {e.teilnehmer}{e.preisgeld > 0 ? `, ${formatGold(e.preisgeld)}` : ''}
            (p = {formatP(e.p)})
          </p>
        {/each}
      </article>
    {/each}
  </section>

  <div class="zweispaltig">
    <section class="blatt" aria-labelledby="kalender-titel">
      <h2 id="kalender-titel" class="zier"><Piktogramm name="kalender" /> Kalender</h2>
      {#if vorschau.length === 0}
        <p class="leise">In den nächsten Wochen ist nichts geplant.</p>
      {:else}
        <ul class="kalender">
          {#each vorschau as v (v.id)}
            <li>
              <span class="wann">in {v.woche - s.woche} Wo.<br /><span class="klein leise">{datumText(v.woche).split(' · ')[0]}</span></span>
              <span>
                <strong>{v.name}</strong><br />
                <span class="klein leise">
                  {LIGEN[v.liga].name}-Liga · Gebühr {formatGold(v.startgebuehr)} · Sieg {formatGold(v.preisgeld[0] ?? 0)}
                  {v.rufMindestens > s.gestuet.ruf ? ` · braucht Ruf ${v.rufMindestens}` : ''}
                </span>
              </span>
            </li>
          {/each}
        </ul>
      {/if}
    </section>

    <section class="blatt" aria-labelledby="bisher-titel">
      <h2 id="bisher-titel" class="zier">Bisherige Ergebnisse</h2>
      {#if s.wettbewerb.ergebnisse.length === 0}
        <p class="leise">Noch keine Starts.</p>
      {:else}
        <ul class="kalender">
          {#each [...s.wettbewerb.ergebnisse].reverse().slice(0, 8) as e (e.startId)}
            <li>
              <span class="wann ziffern">Platz {e.platz}</span>
              <span>
                <strong>{s.drachen[e.drachenId]?.name}</strong> · {veranstaltung(e.veranstaltungId).name}<br />
                <span class="klein leise">p = {formatP(e.p)} ({e.quelleP === 'coach' ? 'Coach' : e.quelleP === 'assistenz' ? 'Assistenz' : 'selbst'}){e.preisgeld > 0 ? ` · ${formatGold(e.preisgeld)}` : ''}</span>
              </span>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  </div>
{/if}

<style>
  .anker {
    scroll-margin-top: 1rem;
  }
  .woche {
    display: grid;
    gap: var(--a4);
    margin-bottom: var(--a5);
  }
  .veranstaltung {
    display: grid;
    gap: var(--a3);
  }
  .veranstaltung h3 {
    margin: 0;
    display: flex;
    gap: var(--a2);
    align-items: center;
  }
  .veranstaltung header p {
    margin: var(--a1) 0 0;
  }
  .nennung {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a3);
    align-items: end;
  }
  .nennung .feld {
    min-width: 16rem;
  }
  .start {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: var(--a3);
    align-items: center;
    padding: var(--a3);
    border-radius: var(--rund);
    background: rgb(236 220 185 / 0.45);
    border: 1px solid rgb(110 80 40 / 0.25);
  }
  @media (max-width: 760px) {
    .start {
      grid-template-columns: 1fr;
    }
  }
  .start p {
    margin: 0;
  }
  .fertig {
    display: flex;
    gap: var(--a2);
    align-items: center;
    margin: 0;
    color: #2f4419;
  }
  .zweispaltig {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--a5);
    align-items: start;
  }
  @media (max-width: 900px) {
    .zweispaltig {
      grid-template-columns: 1fr;
    }
  }
  .kalender {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--a3);
  }
  .kalender li {
    display: grid;
    grid-template-columns: 6.5rem 1fr;
    gap: var(--a3);
  }
  .wann {
    font-weight: 700;
  }
  .ergebnis-aufbau {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    gap: var(--a5);
    align-items: start;
  }
  @media (max-width: 900px) {
    .ergebnis-aufbau {
      grid-template-columns: 1fr;
    }
  }
  .ergebnis-aufbau h2 {
    margin: 0 0 var(--a3);
  }
  .erklaerung {
    padding-left: 1.3rem;
    display: grid;
    gap: var(--a2);
  }
  .korridor {
    position: relative;
    height: 1.1rem;
    border-radius: 999px;
    border: 1px solid rgb(90 62 30 / 0.45);
    background: linear-gradient(90deg, #e9d3a8, #f3e6c8 50%, #e9d3a8);
  }
  .marke {
    position: absolute;
    top: 50%;
    width: 1.4rem;
    height: 1.4rem;
    transform: translate(-50%, -50%) rotate(45deg);
    background: var(--glut);
    border: 2px solid var(--papier-hell);
    border-radius: 3px;
  }
  .enden {
    display: flex;
    justify-content: space-between;
    margin-bottom: var(--a3);
  }
  .tabelle {
    width: 100%;
    border-collapse: collapse;
  }
  .tabelle th,
  .tabelle td {
    text-align: left;
    padding: 0.4rem 0.5rem 0.4rem 0;
    border-bottom: 1px solid rgb(110 80 40 / 0.18);
  }
  .tabelle thead th {
    color: var(--tinte-leise);
    font-size: var(--groesse-klein);
  }
  .tabelle tr.eigen {
    background: var(--moos-hauch);
    font-weight: 700;
  }
  .dein {
    margin-left: var(--a2);
  }
</style>
