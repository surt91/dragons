<!--
  Zucht: Paar wählen (Vorschau, Prognose, Hinderungsgründe), Brutkammer mit Temperatur und Eiern,
  Zuchtnotizbuch mit erschlossenen Genotypen.
-->
<script lang="ts">
  import {
    BRUT, GERAETE, KOSTEN, type LocusId, belegteStallplaetze, type Prognose, type Verpaarungsvorschau, aussehenVon, brutdauer, brutkammerInfo,
    hatGeraet, istZuchtreif, lebensphase, prognose, setzeBruttemperatur, stallDrachen, umkehrWahrscheinlichkeit,
    verpaareDrachen, verpaarungsvorschau, zuchtnotizbuch,
  } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { link } from '../lib/navigation.svelte.ts';
  import { datumText, formatAnteil, formatGold, genotypText, groessenFaktor, locusName, phaseName } from '../lib/texte.ts';

  interface Props {
    abfrage?: Record<string, string>;
  }

  let { abfrage = {} }: Props = $props();

  const s = $derived(spiel.stand);
  const weibchen = $derived(stallDrachen(s).filter((d) => d.geschlecht === 'weiblich'));
  const maennchen = $derived(stallDrachen(s).filter((d) => d.geschlecht === 'maennlich'));
  const reif = (d: (typeof weibchen)[number]) => istZuchtreif(lebensphase(d, s.woche));

  // Vorauswahl: aus der Adresse, sonst das erste zuchtreife Tier
  let mutterWahl = $state<string | undefined>(undefined);
  let vaterWahl = $state<string | undefined>(undefined);
  const mutterId = $derived(
    [mutterWahl, abfrage['mutter']].find((x) => x && weibchen.some((d) => d.id === x)) ?? weibchen.find(reif)?.id ?? weibchen[0]?.id,
  );
  const vaterId = $derived(
    [vaterWahl, abfrage['vater']].find((x) => x && maennchen.some((d) => d.id === x)) ?? maennchen.find(reif)?.id ?? maennchen[0]?.id,
  );
  const mutter = $derived(mutterId ? s.drachen[mutterId] : undefined);
  const vater = $derived(vaterId ? s.drachen[vaterId] : undefined);

  const vorschau = $derived.by((): Verpaarungsvorschau | null => {
    if (!mutterId || !vaterId) return null;
    try {
      return verpaarungsvorschau(s, mutterId, vaterId);
    } catch {
      return null;
    }
  });
  const abakus = $derived(hatGeraet(s, 'erbfolgeAbakus'));

  // Stallplätze: Jungtiere belegen ab der Jungdrachen-Phase einen Platz
  const belegt = $derived(belegteStallplaetze(s));
  const kommende = $derived(
    Object.keys(s.eier).length + stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'schluepfling').length,
  );
  const fehlendePlaetze = $derived(vorschau ? belegt + kommende + vorschau.eier.max - s.gestuet.stallplaetze : 0);
  const progn = $derived.by((): Prognose | null => (abakus && mutterId && vaterId ? prognose(s, mutterId, vaterId) : null));

  const KREUZUNG: Record<string, string> = {
    gleich: 'gleiche Art', nah: 'nah verwandt', mittel: 'mittel verwandt', fern: 'fern verwandt', ritual: 'nur mit Ritual',
  };

  function verpaaren(): void {
    if (!mutterId || !vaterId) return;
    spiel.tueMit((st) => verpaareDrachen(st, mutterId, vaterId), (r) => r.ergebnis.text);
  }

  // Brutkammer
  const eier = $derived(brutkammerInfo(s));
  let temperatur = $state<number | null>(null);
  const tAnzeige = $derived(temperatur ?? s.brutkammer.temperatur);
  const optimal = $derived(tAnzeige >= BRUT.optimalMin && tAnzeige <= BRUT.optimalMax);

  function temperaturSetzen(): void {
    if (temperatur === null) return;
    const t = temperatur;
    if (spiel.tue((st) => setzeBruttemperatur(st, t), `Brutkammer auf ${t} °C gestellt.`)) temperatur = null;
  }

  // Zuchtnotizbuch: nur erschlossene Einträge
  const notizen = $derived(
    Object.entries(zuchtnotizbuch(s)).flatMap(([id, loci]) =>
      (Object.entries(loci) as [LocusId, (typeof loci)[string]][])
        .filter(([, g]) => g.quelle === 'erschlossen')
        .map(([locus, g]) => ({ id, name: s.drachen[id]?.name ?? id, locus, g, eigen: s.drachen[id]?.status === 'stall' })),
    ),
  );
  const albinoHinweis = $derived(notizen.some((n) => n.locus === 'ALB' && n.g.allele.includes('a') && n.g.allele.includes('A')));
</script>

<Seitenkopf titel="Zucht" symbol="ei">
  <p>Wähle ein Paar, stelle die Brutkammer ein und verfolge im Zuchtnotizbuch, was du über die Gene gelernt hast.</p>
</Seitenkopf>

<section class="blatt paarung" aria-labelledby="paar-titel">
  <h2 id="paar-titel" class="zier">Paar wählen</h2>
  <div class="paar">
    <div class="elter">
      <label class="feld">
        <span>Mutter</span>
        <select value={mutterId} onchange={(e) => (mutterWahl = e.currentTarget.value)}>
          {#each weibchen as d (d.id)}
            <option value={d.id}>{d.name} – {phaseName(lebensphase(d, s.woche))}{reif(d) ? '' : ' (nicht zuchtreif)'}</option>
          {/each}
        </select>
      </label>
      {#if mutter}<DrachenBild aussehen={aussehenVon(mutter, s.woche)} alt="Mutter: {mutter.name}" breite={340} hoehe={200} skala={groessenFaktor(mutter, s.woche)} />{/if}
    </div>
    <div class="mal" aria-hidden="true">×</div>
    <div class="elter">
      <label class="feld">
        <span>Vater</span>
        <select value={vaterId} onchange={(e) => (vaterWahl = e.currentTarget.value)}>
          {#each maennchen as d (d.id)}
            <option value={d.id}>{d.name} – {phaseName(lebensphase(d, s.woche))}{reif(d) ? '' : ' (nicht zuchtreif)'}</option>
          {/each}
        </select>
      </label>
      {#if vater}<DrachenBild aussehen={aussehenVon(vater, s.woche)} alt="Vater: {vater.name}" breite={340} hoehe={200} skala={groessenFaktor(vater, s.woche)} />{/if}
    </div>
  </div>

  {#if vorschau}
    <dl class="vorschau">
      <div><dt>Verwandtschaft der Arten</dt><dd>{KREUZUNG[vorschau.kreuzbarkeit.stufe] ?? vorschau.kreuzbarkeit.stufe}</dd></div>
      <div><dt>Chance auf ein Gelege</dt><dd>{formatAnteil(vorschau.gelegeChance)}</dd></div>
      <div><dt>Eier je Gelege</dt><dd>{vorschau.eier.min}–{vorschau.eier.max}</dd></div>
      <div><dt>Inzucht der Jungen</dt><dd>{formatAnteil(vorschau.inzucht)}</dd></div>
    </dl>
    <p class="hinweis klein" class:warnung={fehlendePlaetze > 0}>
      <Piktogramm name={fehlendePlaetze > 0 ? 'warnung' : 'stall'} />
      <span>
        Stall: {belegt} von {s.gestuet.stallplaetze} Plätzen belegt{kommende > 0 ? `, ${kommende} Jungtiere unterwegs` : ''}.
        Jungtiere brauchen ab der Jungdrachen-Phase (2 Wochen nach dem Schlupf) einen Platz.
        {#if fehlendePlaetze > 0}
          <strong>Für bis zu {fehlendePlaetze} {fehlendePlaetze === 1 ? 'Tier fehlt' : 'Tiere fehlen'} ein Platz</strong> – jedes kostet
          {formatGold(KOSTEN.notunterbringung)} Notunterbringung je Woche. Plätze baust du auf dem <a href={link('markt')}>Markt</a>.
        {/if}
      </span>
    </p>
    {#if vorschau.kreuzbarkeit.nachwuchsFruchtbarkeit < 1}
      <p class="hinweis klein"><Piktogramm name="warnung" /> <span>Mischlinge aus dieser Kreuzung sind weniger fruchtbar ({formatAnteil(vorschau.kreuzbarkeit.nachwuchsFruchtbarkeit)}).</span></p>
    {/if}
  {:else if weibchen.length === 0 || maennchen.length === 0}
    <p class="leise">Für eine Verpaarung brauchst du ein Weibchen und ein Männchen.</p>
  {/if}

  <div class="reihe">
    <Aktionsknopf art="gross" grund={!vorschau ? 'Bitte ein Paar wählen.' : vorschau.grund} onclick={verpaaren}>
      <Piktogramm name="herz" /> Verpaaren
    </Aktionsknopf>
  </div>

  <div class="prognose">
    <h3><Piktogramm name="kolben" /> Prognose</h3>
    {#if !abakus}
      <p class="leise klein">
        Wahrscheinlichkeiten für den Nachwuchs zeigt der <a href={link('labor')}>Erbfolge-Abakus</a>
        ({formatGold(GERAETE.erbfolgeAbakus.preis)}) – und zwar nur für Gene, die du bei beiden Eltern kennst.
      </p>
    {:else if progn}
      {#if progn.loci.length === 0}
        <p class="leise klein">Bei diesem Paar ist noch kein Gen beider Eltern bekannt – die Prognose bleibt „?“.</p>
      {:else}
        <ul class="loci">
          {#each progn.loci as l (l.locus)}
            <li>
              <strong>{l.name}:</strong>
              {l.phaenotypen.map((p) => `${p.auspraegung} ${formatAnteil(p.anteil)}`).join(' · ') ||
                l.genotypen.map((g) => `${g.genotyp} ${formatAnteil(g.anteil)}`).join(' · ')}
              {#if l.unsicher}<span class="abzeichen">unsicher</span>{/if}
            </li>
          {/each}
        </ul>
      {/if}
      <p class="leise klein">{progn.unbekannteLoci.length} weitere Gene sind bei mindestens einem Elternteil unbekannt („?“).</p>
    {/if}
  </div>
</section>

<div class="zweispaltig">
  <section class="blatt pergament" aria-labelledby="brut-titel">
    <h2 id="brut-titel" class="zier"><Piktogramm name="temperatur" /> Brutkammer</h2>
    <label class="feld">
      <span class="regler-kopf">Temperatur <output class="ziffern">{tAnzeige} °C</output></span>
      <input
        type="range"
        min={BRUT.temperaturMin}
        max={BRUT.temperaturMax}
        step="1"
        value={tAnzeige}
        oninput={(e) => (temperatur = Number(e.currentTarget.value))}
        onchange={temperaturSetzen}
        aria-describedby="brut-wirkung"
      />
    </label>
    <ul id="brut-wirkung" class="wirkung klein">
      <li><Piktogramm name="uhr" /> Brutdauer: {brutdauer(tAnzeige)} {brutdauer(tAnzeige) === 1 ? 'Woche' : 'Wochen'}</li>
      <li>
        <Piktogramm name={optimal ? 'haken' : 'warnung'} />
        Schlupfchance {optimal ? 'normal' : 'vermindert'} (am besten {BRUT.optimalMin}–{BRUT.optimalMax} °C)
      </li>
      <li>
        <Piktogramm name="ei" />
        Geschlecht: {umkehrWahrscheinlichkeit(tAnzeige) > 0
          ? `etwa ${formatAnteil(umkehrWahrscheinlichkeit(tAnzeige))} der männlichen Embryonen werden zu Weibchen`
          : 'wie vererbt (keine Temperatur-Umkehr)'}
      </li>
    </ul>
    <p class="klein leise">
      Die Temperatur gilt für neu gelegte Eier. Das Geschlecht einzelner Eier zeigt erst eine Schierlampe (noch nicht im Spiel).
    </p>

    <h3>Eier ({eier.length})</h3>
    {#if eier.length === 0}
      <p class="leise">Die Brutkammer ist leer.</p>
    {:else}
      <ul class="eier">
        {#each eier as e (e.id)}
          <li>
            <span class="ei" aria-hidden="true"></span>
            <span>
              <strong>{s.drachen[e.mutter]?.name ?? e.mutter} × {s.drachen[e.vater]?.name ?? e.vater}</strong><br />
              <span class="klein leise">
                gelegt {datumText(e.gelegt)} bei {e.bruttemperatur} °C ·
                {e.schlupfWoche - s.woche <= 0 ? 'schlüpft am Wochenende' : `schlüpft in ${e.schlupfWoche - s.woche} ${e.schlupfWoche - s.woche === 1 ? 'Woche' : 'Wochen'}`}
              </span>
            </span>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section class="blatt" aria-labelledby="notizbuch-titel">
    <h2 id="notizbuch-titel" class="zier"><Piktogramm name="buch" /> Zuchtnotizbuch</h2>
    <p class="klein leise">
      Das Notizbuch erschließt Merkmalsgene: sichtbare rezessive Merkmale, Nachkommen mit rezessivem Merkmal und
      Testverpaarungen mit bekannt reinerbigen Partnern.
    </p>
    {#if albinoHinweis}
      <p class="hinweis klein"><Piktogramm name="haken" /> <span>Das Lehrgen ist gelöst: Albino-Träger (A/a) sind erkannt.</span></p>
    {/if}
    {#if notizen.length === 0}
      <p class="leise">Noch keine Einträge.</p>
    {:else}
      <table class="tabelle">
        <thead><tr><th scope="col">Drache</th><th scope="col">Gen</th><th scope="col">Genotyp</th><th scope="col">Sicherheit</th></tr></thead>
        <tbody>
          {#each notizen as n (`${n.id}-${n.locus}`)}
            <tr>
              <th scope="row">{#if n.eigen}<a href={link('drache', n.id)}>{n.name}</a>{:else}{n.name}{/if}</th>
              <td>{locusName(n.locus)}</td>
              <td>{genotypText(n.locus, n.g)}<br /><span class="klein leise">{n.g.grund}</span></td>
              <td class="ziffern">{n.g.sicherheit >= 1 ? 'sicher' : formatAnteil(n.g.sicherheit)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </section>
</div>

<style>
  .paarung {
    display: grid;
    gap: var(--a4);
    margin-bottom: var(--a5);
  }
  h2 {
    margin: 0;
  }
  h3 {
    font-size: var(--groesse-gross);
    margin: var(--a3) 0 var(--a2);
    display: flex;
    gap: var(--a2);
    align-items: center;
  }
  .paar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    gap: var(--a4);
    align-items: center;
  }
  @media (max-width: 760px) {
    .paar {
      grid-template-columns: 1fr;
    }
  }
  .elter {
    display: grid;
    gap: var(--a3);
    justify-items: center;
  }
  .elter .feld {
    justify-self: stretch;
  }
  .mal {
    font-family: var(--schrift-titel);
    font-size: 3rem;
    color: var(--glut);
    text-align: center;
  }
  .vorschau {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    gap: var(--a3);
    margin: 0;
  }
  .vorschau div {
    padding: var(--a2) var(--a3);
    border-radius: var(--rund-klein);
    background: rgb(236 220 185 / 0.5);
  }
  .vorschau dt {
    font-size: var(--groesse-klein);
    color: var(--tinte-leise);
  }
  .vorschau dd {
    margin: 0;
    font-weight: 700;
    font-size: 1.15rem;
  }
  .hinweis {
    margin: 0;
  }
  .hinweis.warnung {
    border-color: var(--fehler);
    background: #fdf1ec;
  }
  .hinweis.warnung > :global(svg) {
    color: var(--fehler);
  }
  .loci {
    margin: 0;
    padding-left: 1.2rem;
  }
  .zweispaltig {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
    gap: var(--a5);
    align-items: start;
  }
  @media (max-width: 900px) {
    .zweispaltig {
      grid-template-columns: 1fr;
    }
  }
  .regler-kopf {
    display: flex;
    justify-content: space-between;
  }
  .wirkung {
    list-style: none;
    padding: 0;
    margin: var(--a3) 0;
    display: grid;
    gap: var(--a1);
  }
  .wirkung li {
    display: flex;
    gap: var(--a2);
    align-items: center;
  }
  .eier {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--a3);
  }
  .eier li {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--a3);
    align-items: center;
  }
  .ei {
    width: 2.1rem;
    height: 2.7rem;
    border-radius: 50% 50% 46% 46% / 60% 60% 40% 40%;
    background: linear-gradient(160deg, var(--papier-hell), var(--pergament-tief));
    box-shadow: inset -4px -6px 0 rgb(140 100 50 / 0.18), var(--schatten);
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
  }
</style>
