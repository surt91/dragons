<!--
  Drache: Steckbrief mit allem, was der Spieler sehen kann (`sichtbareInfo`): Werte nach Messstand
  bzw. Wissenschaftlern, bekannte Gene, Stammbaum, Inzucht, Plan und Verkauf.
-->
<script lang="ts">
  import {
    ERBKRANKHEITEN, GERAETE, LEISTUNGSATTRIBUTE, type LocusId, aussehenVon, stallDrachen, sichtbareInfo, veranstaltung,
    verkaufeDrache, verkaufspreis, weisePlanZu, zuchtnotizbuch,
  } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import WertZeile from '../lib/komponenten/WertZeile.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { link } from '../lib/navigation.svelte.ts';
  import {
    alterText, attributName, formatAnteil, formatGold, genotypText, geschlechtText, geschlechtZeichen, groessenFaktor,
    krankheitName, locusName, phaseName, quelleText, traegerText, zertifikatText,
  } from '../lib/texte.ts';

  interface Props {
    id?: string;
  }

  let { id }: Props = $props();

  const s = $derived(spiel.stand);
  const eigene = $derived(stallDrachen(s));
  const drachenId = $derived(id && s.drachen[id] ? id : eigene[0]?.id);
  const roh = $derived(drachenId ? s.drachen[drachenId] : undefined);
  const notizbuch = $derived(zuchtnotizbuch(s));
  const info = $derived(drachenId ? sichtbareInfo(s, drachenId, notizbuch) : undefined);
  const imStall = $derived(info?.status === 'stall');
  const preis = $derived(imStall && drachenId ? verkaufspreis(s, drachenId) : 0);
  const genannt = $derived(drachenId ? s.wettbewerb.offeneStarts.some((x) => x.drachenId === drachenId) : false);
  const genotypen = $derived(info ? (Object.entries(info.genotyp) as [LocusId, (typeof info.genotyp)[string]][]) : []);

  const WESEN = ['gelassenheit', 'mut', 'aggression', 'ehrgeiz', 'intelligenz'] as const;
  const ZUCHT = ['fruchtbarkeit', 'gelegegroesse', 'lebensdauer', 'brutpflege'] as const;
  const ATTR = [...LEISTUNGSATTRIBUTE, 'glanz', 'symmetrie'] as const;

  let verkaufFragen = $state(false);

  function planWaehlen(wert: string): void {
    if (!drachenId) return;
    const planId = wert === '' ? null : wert;
    spiel.tue((st) => weisePlanZu(st, planId, [drachenId]), 'Plan zugewiesen.');
  }

  function verkaufen(): void {
    if (!drachenId) return;
    verkaufFragen = false;
    spiel.tueMit(
      (st) => verkaufeDrache(st, drachenId),
      (r) => `${info?.name} verkauft für ${formatGold(r.erloes)}${r.rufAenderung ? ` (Ruf ${r.rufAenderung > 0 ? '+' : ''}${r.rufAenderung})` : ''}.`,
    );
  }
</script>

{#if !info || !roh}
  <Seitenkopf titel="Drache" symbol="drache">
    <p>In deinem Gestüt lebt gerade kein Drache. Auf dem Markt gibt es Nachschub.</p>
  </Seitenkopf>
  <p><a class="knopf" href={link('markt')}>Zum Markt</a></p>
{:else}
  <Seitenkopf titel={info.name} symbol="drache">
    <p>
      {info.art} · {geschlechtZeichen(info.geschlecht)} {geschlechtText(info.geschlecht)} · {phaseName(info.lebensphase)},
      {alterText(info.alterWochen)}
      {#if !imStall}<span class="abzeichen glut">verkauft – bleibt im Zuchtbuch</span>{/if}
    </p>
  </Seitenkopf>

  <div class="aufbau">
    <div class="stapel">
      <div class="blatt bild">
        <DrachenBild aussehen={info.aussehen} alt="{info.name}, {info.art}" groesse="gross" skala={groessenFaktor(roh, s.woche)} />
      </div>

      {#if info.titel.length > 0 || info.zustand.erschoepft || info.zustand.uebergewicht || info.zustand.endgroesseGemindert || info.erkrankungen.length > 0}
        <section class="blatt" aria-labelledby="zustand-titel">
          <h2 id="zustand-titel" class="zier">Titel und Zustand</h2>
          <ul class="merkmale">
            {#each info.titel as t (t)}<li><Piktogramm name="pokal" /> {t}</li>{/each}
            {#if info.zustand.erschoepft}<li><Piktogramm name="warnung" /> erschöpft – eine Woche ohne Training hilft</li>{/if}
            {#if info.zustand.uebergewicht}<li><Piktogramm name="warnung" /> Übergewicht – weniger Protein und Fett</li>{/if}
            {#if info.zustand.endgroesseGemindert}<li><Piktogramm name="warnung" /> Endgröße durch Mangel im Wachstum gemindert</li>{/if}
            {#each info.erkrankungen as k (k)}<li><Piktogramm name="warnung" /> erkrankt: {krankheitName(k)}</li>{/each}
          </ul>
        </section>
      {/if}

      <section class="blatt" aria-labelledby="abstammung-titel">
        <h2 id="abstammung-titel" class="zier">Abstammung</h2>
        <div class="stammbaum">
          <div class="knoten selbst">{info.name}</div>
          {#each [info.eltern.mutter, info.eltern.vater] as e, i (i)}
            <div class="knoten elter" style:grid-row="{i * 2 + 1} / span 2">
              <span class="rolle">{i === 0 ? 'Mutter' : 'Vater'}</span>
              {#if e}<a href={link('drache', e.id)}>{e.name}</a>{:else}<span class="leise">unbekannt (Gründer)</span>{/if}
            </div>
          {/each}
          {#each info.grosseltern as g, i (i)}
            <div class="knoten grosselter" style:grid-row={i + 1}>
              <span class="rolle">{['Mutter der Mutter', 'Vater der Mutter', 'Mutter des Vaters', 'Vater des Vaters'][i]}</span>
              {#if g}<a href={link('drache', g.id)}>{g.name}</a>{:else}<span class="leise">unbekannt</span>{/if}
            </div>
          {/each}
        </div>
        <p class="klein">
          Inzuchtkoeffizient: <strong>{formatAnteil(info.inzucht)}</strong>
          <span class="leise">– Anteil reinerbiger Gene durch gemeinsame Vorfahren. Hohe Werte schwächen Gesundheit und Symmetrie.</span>
        </p>
      </section>

      {#if info.ergebnisse.length > 0}
        <section class="blatt" aria-labelledby="ergebnisse-titel">
          <h2 id="ergebnisse-titel" class="zier">Wettbewerbe</h2>
          <ul class="merkmale">
            {#each info.ergebnisse as e (e.startId)}
              <li>
                <Piktogramm name="pokal" />
                {veranstaltung(e.veranstaltungId).name}: Platz {e.platz} von {e.teilnehmer}
                {e.preisgeld > 0 ? `· ${formatGold(e.preisgeld)}` : ''}
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    </div>

    <div class="stapel">
      <section class="blatt" aria-labelledby="werte-titel">
        <h2 id="werte-titel" class="zier">Werte</h2>
        <div class="werte">
          {#each ATTR as a (a)}<WertZeile name={attributName(a)} wert={info.attribute[a]} />{/each}
        </div>
        <p class="hinweis klein quelle">
          <Piktogramm name="info" />
          <span>
            {#if info.quellen.attribute === 'messung'}
              Exakt gemessen (Messstand oder Talentspäher-Expertin).
            {:else if info.quellen.attribute === 'schaetzung'}
              Spannen vom Talentspäher. Exakte Werte liefert der <a href={link('labor')}>Messstand</a> ({formatGold(GERAETE.messstand.preis)}) oder eine Expertin.
            {:else}
              Ohne Messgeräte siehst du fünf Stufen. Genaue Zahlen zeigt der <a href={link('labor')}>Messstand</a>
              ({formatGold(GERAETE.messstand.preis)}); ein Talentspäher schätzt Spannen, eine Expertin misst exakt.
            {/if}
          </span>
        </p>
      </section>

      <section class="blatt" aria-labelledby="wesen-titel">
        <h2 id="wesen-titel" class="zier">Wesen und Zucht</h2>
        <div class="werte">
          {#each WESEN as w (w)}<WertZeile name={attributName(w)} wert={info.wesen[w]} />{/each}
          <WertZeile name="Bindung ({info.bindung.name})" wert={{ art: 'exakt', wert: info.bindung.wert }} />
          {#each ZUCHT as z (z)}<WertZeile name={attributName(z)} wert={info.zucht[z]} />{/each}
        </div>
        <p class="klein leise">Wesen und Zuchtwerte zeigt das Spiel in fünf Stufen.</p>
      </section>

      {#if imStall && info.plan}
        <section class="blatt" aria-labelledby="plan-titel">
          <h2 id="plan-titel" class="zier">Futter und Training</h2>
          <label class="feld">
            <span>Plan</span>
            <select value={info.plan.standard ? '' : info.plan.id} onchange={(e) => planWaehlen(e.currentTarget.value)}>
              <option value="">Standardplan der Lebensphase ({info.plan.standard ? info.plan.name : s.plaene[s.standardPlaene[info.lebensphase]]?.name})</option>
              {#each Object.values(s.plaene) as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
            </select>
          </label>
          <p class="klein"><a href={link('plaene')}>Pläne ansehen und bearbeiten</a></p>
        </section>

        <section class="blatt" aria-labelledby="verkauf-titel">
          <h2 id="verkauf-titel" class="zier">Verkaufen</h2>
          <p>Der Händler zahlt derzeit <strong>{formatGold(preis)}</strong>.</p>
          {#if verkaufFragen}
            <div class="reihe" role="group" aria-label="Verkauf bestätigen">
              <span>{info.name} wirklich verkaufen?</span>
              <button class="knopf" type="button" onclick={verkaufen}>Ja, verkaufen</button>
              <button class="knopf leise" type="button" onclick={() => (verkaufFragen = false)}>Abbrechen</button>
            </div>
          {:else}
            <Aktionsknopf art="leise" grund={genannt ? `${info.name} ist für einen Wettbewerb genannt.` : null} onclick={() => (verkaufFragen = true)}>
              <Piktogramm name="waage" /> Verkaufen …
            </Aktionsknopf>
          {/if}
        </section>
      {/if}
    </div>
  </div>

  <section class="blatt genetik" aria-labelledby="genetik-titel">
    <h2 id="genetik-titel" class="zier">Genetik</h2>
    <div class="spalten">
      <div>
        <h3>Bekannte Gene</h3>
        {#if genotypen.length === 0}
          <p class="leise">Noch kein Gen bekannt („?“).</p>
        {:else}
          <table class="tabelle">
            <thead><tr><th scope="col">Gen</th><th scope="col">Genotyp</th><th scope="col">Quelle</th><th scope="col">Sicherheit</th></tr></thead>
            <tbody>
              {#each genotypen as [locus, g] (locus)}
                <tr>
                  <th scope="row">{locusName(locus)}</th>
                  <td>{genotypText(locus, g)}</td>
                  <td title={g.grund}>{quelleText(g.quelle)}<span class="unsichtbar"> ({g.grund})</span></td>
                  <td class="ziffern">{g.sicherheit >= 1 ? 'sicher' : `wahrscheinlich (${formatAnteil(g.sicherheit)})`}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        {/if}
        <p class="klein leise">
          Alle übrigen Gene sind unbekannt („?“). Das <a href={link('labor')}>Pigmentprisma</a> zeigt Farbgene; das
          <a href={link('zucht')}>Zuchtnotizbuch</a> erschließt Merkmalsgene aus sichtbaren Merkmalen und Nachkommen.
        </p>
      </div>
      <div>
        <h3>Erbkrankheiten</h3>
        <ul class="merkmale">
          {#each ERBKRANKHEITEN as k (k.id)}
            <li><strong>{k.name}:</strong> {traegerText(info.traeger[k.id])}</li>
          {/each}
        </ul>
        {#if info.quellen.traeger === 'keine'}
          <p class="klein leise">Den Trägerstatus zeigt der <a href={link('labor')}>Blutprobenkasten</a> oder eine Tierärztin.</p>
        {/if}
        {#if info.zertifikate.length > 0}
          <h3>Zertifikate</h3>
          <ul class="merkmale">{#each info.zertifikate as z, i (i)}<li><Piktogramm name="haken" /> {zertifikatText(z)}</li>{/each}</ul>
        {/if}
      </div>
    </div>
  </section>

  {#if eigene.length > 1}
    <nav class="andere" aria-label="Andere Drachen">
      <h2 class="zier">Weitere Drachen</h2>
      <ul>
        {#each eigene.filter((d) => d.id !== drachenId) as d (d.id)}
          <li>
            <a href={link('drache', d.id)} class="blatt eng">
              <DrachenBild aussehen={aussehenVon(d, s.woche)} alt="" groesse="mini" skala={groessenFaktor(d, s.woche)} />
              <span>{d.name}</span>
            </a>
          </li>
        {/each}
      </ul>
    </nav>
  {/if}
{/if}

<style>
  .aufbau {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: var(--a5);
    align-items: start;
    margin-bottom: var(--a5);
  }
  @media (max-width: 960px) {
    .aufbau {
      grid-template-columns: 1fr;
    }
  }
  .bild {
    display: grid;
    place-items: center;
  }
  .werte {
    display: grid;
    gap: var(--a2);
  }
  h2 {
    font-size: var(--groesse-h3);
  }
  h3 {
    font-size: var(--groesse-gross);
    margin: var(--a2) 0;
  }
  .quelle {
    margin: var(--a3) 0 0;
  }
  .merkmale {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--a1);
  }
  .merkmale li {
    display: flex;
    gap: var(--a2);
    align-items: baseline;
  }
  .stammbaum {
    display: grid;
    grid-template-columns: 1fr 1.1fr 1.3fr;
    grid-template-rows: repeat(4, auto);
    gap: var(--a2) var(--a3);
    margin-bottom: var(--a3);
  }
  .knoten {
    display: grid;
    align-content: center;
    padding: var(--a2) var(--a3);
    border-radius: var(--rund-klein);
    border: 1px solid rgb(110 80 40 / 0.3);
    background: rgb(255 250 238 / 0.7);
    font-size: var(--groesse-klein);
    font-weight: 600;
  }
  .selbst {
    grid-column: 1;
    grid-row: 1 / span 4;
    background: var(--glut-hauch);
    border-color: rgb(168 64 28 / 0.45);
  }
  .elter {
    grid-column: 2;
  }
  .grosselter {
    grid-column: 3;
  }
  .rolle {
    font-weight: 400;
    color: var(--tinte-leise);
    font-size: 0.8rem;
  }
  .genetik .spalten {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    gap: var(--a5);
  }
  @media (max-width: 860px) {
    .genetik .spalten {
      grid-template-columns: 1fr;
    }
  }
  .tabelle {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--groesse-klein);
  }
  .tabelle th,
  .tabelle td {
    text-align: left;
    padding: 0.35rem 0.5rem 0.35rem 0;
    border-bottom: 1px solid rgb(110 80 40 / 0.18);
    vertical-align: top;
  }
  .tabelle thead th {
    color: var(--tinte-leise);
    font-weight: 600;
  }
  .andere {
    margin-top: var(--a6);
  }
  .andere ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
    gap: var(--a3);
  }
  .andere a {
    display: grid;
    justify-items: center;
    gap: var(--a1);
    color: var(--tinte);
    text-decoration: none;
    font-weight: 600;
    text-align: center;
  }
  .andere a:hover span {
    text-decoration: underline;
  }
</style>
