<!--
  Gestütschronik (ADR 0052): je abgeschlossenem Jahr eine Doppelseite. Links Zahlen des Jahres, Geburten und Abschiede,
  rechts das Bild des Jahres (Szenenbild eines ersten Mals mit dem Drachen, der dabei war), die Momente und die größten
  ersten Plätze. Geblättert wird über den Seitenkopf. Punkte und Ränge der Gestüte stehen in der Jahreswertung (Knopf im
  Fuß). Alles kommt aus `chronik` im Kern. Zu erreichen im Menü, aus der Jahreswertung und über die Pinnwand.
  Haken: `data-chronik` (Jahr), `data-chronik-leer`, `data-chronik-blaettern` (`zurueck` | `vor`), `data-chronik-moment` (Art),
  `data-chronik-unvollstaendig`.
-->
<script lang="ts">
  import { type AhnenEintrag, type ChronikBild, type ChronikMoment, chronik, chronikJahre } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Buchseite from '../lib/komponenten/Buchseite.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import SzenenBild from '../lib/komponenten/SzenenBild.svelte';
  import { DISZIPLIN_ANZEIGE } from '../lib/disziplinen.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { anzahl, groessenFaktor, mitVorzeichen, wocheText } from '../lib/texte.ts';
  import { ausflugSzeneBild, szenenbildInWoche } from '../raeume/ausfluege.ts';

  let { jahr: jahrStart, schliessen }: { jahr?: number; schliessen: () => void } = $props();

  const s = $derived(spiel.stand);
  const jahre = $derived(chronikJahre(s));
  let gewaehlt = $state<number | null>(null);
  /** Aufgeschlagen ist das gewählte, sonst das übergebene, sonst das jüngste Jahr. */
  const jahr = $derived([gewaehlt, jahrStart].find((j) => j != null && jahre.includes(j)) ?? jahre.at(-1) ?? null);
  const seite = $derived(jahr === null ? null : chronik(s, jahr));

  const RAHMEN = { holz: 'Holzrahmen', silber: 'Silberrahmen', gold: 'Goldrahmen' } as const satisfies Readonly<Record<AhnenEintrag['rahmen'], string>>;

  function kulisse(b: ChronikBild) {
    const grund = ausflugSzeneBild(b.szene, b.ziel);
    return grund ? szenenbildInWoche(grund, b.woche) : null;
  }
  /** Größe der Figur: wie groß der Drache damals war. */
  function skala(b: ChronikBild): number {
    const d = s.drachen[b.drache.id];
    return d ? groessenFaktor(d, b.woche) / Math.max(0.01, d.endgroesse) : 1;
  }
</script>

{#snippet momentText(m: ChronikMoment)}
  <span><strong>{m.drache?.name ?? m.ueberschrift}</strong> <span class="klein leise">{m.drache ? `${m.ueberschrift}, ` : ''}{wocheText(m.woche)}</span></span>
  <span>{m.text}</span>
{/snippet}

<Fenster art="buch" breite="breit" klasse="seitenweise" titel="Gestütschronik" untertitel={jahr === null ? undefined : `${s.gestuet.name} im Jahr ${jahr}`} onschliessen={schliessen}>
  {#if seite === null}
    <p data-chronik-leer>Die erste Seite entsteht am Ende des Jahres<Info von="chronik" />.</p>
  {:else}
    <div class="seiten" data-chronik={seite.jahr}>
      <Buchseite name="Zahlen, Geburten und Abschiede">
        <div class="chronik-blaettern">
          <button type="button" class="knopf leise klein" data-chronik-blaettern="zurueck" aria-label="Ein Jahr zurück" disabled={!jahre.includes(seite.jahr - 1)} onclick={() => (gewaehlt = seite.jahr - 1)}><span aria-hidden="true">‹</span></button>
          <select aria-label="Jahr" value={seite.jahr} onchange={(ev) => (gewaehlt = Number(ev.currentTarget.value))}>
            {#each jahre as j (j)}<option value={j}>Jahr {j}</option>{/each}
          </select>
          <button type="button" class="knopf leise klein" data-chronik-blaettern="vor" aria-label="Ein Jahr vor" disabled={!jahre.includes(seite.jahr + 1)} onclick={() => (gewaehlt = seite.jahr + 1)}><span aria-hidden="true">›</span></button>
          <Info von="chronik" />
        </div>
        {#if !seite.vollstaendig}<p class="klein leise" data-chronik-unvollstaendig>Aus diesem Jahr ist nicht mehr alles bekannt.</p>{/if}
        <dl class="chronik-zahlen">
          <div><dt>Starts</dt><dd class="ziffern">{seite.wettbewerb.starts}</dd></div>
          <div><dt>Erste Plätze</dt><dd class="ziffern">{seite.wettbewerb.siege}</dd></div>
          <div><dt>Abgegeben</dt><dd class="ziffern">{seite.abgegeben}</dd></div>
          {#if seite.ruf.ende !== null}
            <div><dt>Ruf</dt><dd class="ziffern">{seite.ruf.ende}{#if seite.ruf.veraenderung}<span class="klein chronik-aenderung">({mitVorzeichen(seite.ruf.veraenderung)})</span>{/if}</dd></div>
          {/if}
        </dl>

        <h3><Piktogramm name="ei" /> Geburten</h3>
        <p>
          {#if seite.geburten.anzahl === 0}Keine am Hof{:else}{anzahl(seite.geburten.anzahl, 'Schlüpfling', 'Schlüpflinge')} am Hof{/if}{#if seite.geburten.beiHaltern > 0}, {seite.geburten.beiHaltern} bei Haltern{/if}.
        </p>
        {#if seite.geburten.tiere.length > 0}
          <ul class="liste-schlicht chronik-tiere">
            {#each seite.geburten.tiere as g (g.drachenId)}
              <li><DrachenKopf aussehen={g.aussehen} groesse={40} /><span><strong>{g.name}</strong><span class="klein leise">{g.art}, {wocheText(g.woche)}</span></span></li>
            {/each}
          </ul>
        {/if}

        <h3><Piktogramm name="ahnen" /> Abschiede</h3>
        {#if seite.abschiede.anzahl === 0}
          <p>Niemand ist zur Drachenruh geflogen.</p>
        {:else}
          <ul class="liste-schlicht chronik-tiere">
            {#each seite.abschiede.tiere as a (a.drachenId)}
              <li>{#if a.aussehen}<DrachenKopf aussehen={a.aussehen} groesse={40} gedaempft />{/if}<span><strong>{a.name}</strong><span class="klein leise">{anzahl(a.alterJahre, 'Jahr', 'Jahre')} alt, {anzahl(a.siege, 'Sieg', 'Siege')}, {RAHMEN[a.rahmen]}</span></span></li>
            {/each}
          </ul>
          {#if seite.abschiede.anzahl > seite.abschiede.tiere.length}<p class="klein leise">und {anzahl(seite.abschiede.anzahl - seite.abschiede.tiere.length, 'weiterer Drache', 'weitere Drachen')}</p>{/if}
        {/if}
      </Buchseite>

      <Buchseite name="Momente und erste Plätze">
        {#if seite.bild}
          {@const bild = kulisse(seite.bild)}
          <div class="chronik-bild" data-chronik-moment={seite.bild.art}>
            {#if bild}<SzenenBild bildId={bild} aussehen={seite.bild.drache.aussehen} alt={seite.bild.drache.name} skala={skala(seite.bild)} />{/if}
            <p class="chronik-moment">{@render momentText(seite.bild)}</p>
          </div>
        {/if}
        <h3><Piktogramm name="herz" /> Momente</h3>
        {#if seite.momente.length === 0 && !seite.bild}
          <p>Es war ein ruhiges Jahr.</p>
        {:else if seite.momente.length > 0}
          <ul class="liste-schlicht chronik-momente">
            {#each seite.momente as m, i (i)}
              <li data-chronik-moment={m.art}>
                {#if m.drache}<DrachenKopf aussehen={m.drache.aussehen} groesse={40} />{:else}<span class="chronik-zeichen"><Piktogramm name="stern" /></span>{/if}
                <span class="chronik-moment">{@render momentText(m)}</span>
              </li>
            {/each}
          </ul>
        {/if}
        <h3><Piktogramm name="pokal" /> Größte Erfolge</h3>
        {#if seite.wettbewerb.beste.length === 0}
          <p>Kein erster Platz in diesem Jahr.</p>
        {:else}
          <ul class="liste-schlicht chronik-siege">
            {#each seite.wettbewerb.beste as p, i (i)}
              <li><Piktogramm name={DISZIPLIN_ANZEIGE[p.disziplin].piktogramm} /> <span><strong>{p.drache}</strong>, {p.veranstaltung}</span></li>
            {/each}
          </ul>
        {/if}
      </Buchseite>
    </div>
  {/if}
  {#snippet fuss()}
    {#if jahr !== null}{@const j = jahr}<button class="knopf leise" type="button" onclick={() => oberflaeche.ersetze({ art: 'jahreswertung', jahr: j })}><Piktogramm name="pokal" /> Jahreswertung</button>{/if}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Zuklappen</button>
  {/snippet}
</Fenster>

<style>
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    margin: 0.55rem 0 0.15rem;
  }
  p {
    margin: 0.2rem 0;
  }
  .chronik-blaettern {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .chronik-blaettern select {
    font: 600 1.05em var(--schrift-titel);
    padding: 0.2rem 0.5rem;
    border: 1px solid var(--tinte-leise);
    border-radius: 3px;
    background: var(--papier-hell);
    color: var(--tinte);
  }
  .chronik-zahlen {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(5.5rem, 1fr));
    gap: 0.4rem 0.8rem;
    margin: 0.4rem 0 0;
    padding: 0.2rem 0;
    border-block: 1px solid var(--tinte-hauch);
  }
  .chronik-zahlen dt {
    font-size: var(--groesse-klein);
    color: var(--tinte-leise);
  }
  .chronik-zahlen dd {
    margin: 0;
    font-size: 1.25em;
  }
  .chronik-tiere {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
    gap: 0.2rem 0.8rem;
  }
  .chronik-tiere li,
  .chronik-momente li {
    display: grid;
    grid-template-columns: 46px 1fr;
    gap: 0.6rem;
    align-items: center;
    padding-block: 0.1rem;
    line-height: 1.3;
  }
  .chronik-tiere li > span:last-child,
  .chronik-moment {
    display: grid;
    align-content: center;
  }
  .chronik-bild {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    gap: 0.8rem;
  }
  .chronik-momente {
    display: grid;
    gap: 0.2rem;
  }
  .chronik-aenderung {
    margin-left: 0.3rem;
  }
  .chronik-zeichen {
    display: grid;
    place-items: center;
    font-size: 1.6em;
  }
  .chronik-siege li {
    display: flex;
    gap: 0.4rem;
    align-items: baseline;
    padding-block: 0.1rem;
    line-height: 1.3;
  }
  @media (hover: none) and (pointer: coarse) {
    .chronik-blaettern :global(.knopf) {
      min-width: 2.6rem;
    }
  }
</style>
