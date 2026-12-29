<!--
  Standardtafel (Kontor, Verbandshaus in der Stadt): der gezeichnete Idealdrache der Art (das `Aussehen` aus
  `rassestandard`), die Merkmale des Standards mit Ideal und Erbgang (Artmerkmale und Zuchtziele) und der Vergleich mit
  einem wählbaren eigenen Drachen – je Merkmal erfüllt, nah oder abweichend (Zeichen und Wort, nicht nur Farbe).
  Darunter die anerkannten Farbschläge der Art und der Stand der Dinge; Fortschritt und Anmeldung zeigt das Fenster
  „Farbschläge“.
-->
<script lang="ts">
  import {
    ARTEN, SPIEL_ARTEN, type SpielArt, anerkannteFarbschlaege, artBezeichnung, eigeneDrachen, farbschlagFortschritt,
    rassestandard, reineArt, standardArtVon, standardvergleich,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import ArtAngabe from '../lib/komponenten/ArtAngabe.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { datumText, formatAnteil } from '../lib/texte.ts';

  interface Props {
    artId?: SpielArt;
    drachenId?: string;
    schliessen: () => void;
  }

  let { artId, drachenId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const drachen = $derived(eigeneDrachen(s));
  /** Erste Tafel: die verlangte Art, sonst die des Drachen, sonst die der Gründer. */
  const start = (): SpielArt => {
    if (artId) return artId;
    const d = drachenId ? s.drachen[drachenId] : drachen[0];
    return (d ? standardArtVon(d.artanteile) : null) ?? 'funkendrache';
  };
  let art = $state<SpielArt>(start());
  const anfangsDrache = (): string => drachenId ?? '';
  let vergleichId = $state<string>(anfangsDrache());
  const std = $derived(rassestandard(art));
  const passend = $derived(drachen.filter((d) => standardArtVon(d.artanteile) === art));
  const gewaehlt = $derived(vergleichId && s.drachen[vergleichId] ? vergleichId : (passend[0]?.id ?? ''));
  const vergleich = $derived.by(() => {
    if (!gewaehlt) return null;
    try {
      return standardvergleich(s, gewaehlt, art);
    } catch {
      return null;
    }
  });
  const jeMerkmal = $derived(new Map((vergleich?.merkmale ?? []).map((m) => [m.merkmal, m])));
  const farbschlaege = $derived(anerkannteFarbschlaege(s, art));
  const fortschritt = $derived(farbschlagFortschritt(s).filter((f) => f.art === art && !f.anerkannt));
  const anmeldbar = $derived(fortschritt.filter((f) => f.bereit));
  const inReichweite = $derived(fortschritt.filter((f) => f.tiere.length > 0 || f.traeger > 0));
  const STUFE = { erfuellt: { zeichen: '✓', text: 'erfüllt' }, nah: { zeichen: '≈', text: 'nah' }, abweichend: { zeichen: '✗', text: 'weicht ab' } } as const;
  const ersterZiel = $derived(std.merkmale.findIndex((m) => m.zuchtziel));
  const ersterArt = $derived(std.merkmale.findIndex((m) => !m.zuchtziel));
  const ERBGANG_KURZ = { dominant: 'dominant', intermediaer: 'intermediär', rezessiv: 'rezessiv' } as const;
</script>

<Fenster breite="breit" titel="Standardtafel: {ARTEN[art].name}" untertitel={std.idealstandard ? 'Standard des Verbands' : 'vorläufiger Standard'} onschliessen={schliessen}>
  <div class="reiter" role="tablist" aria-label="Art">
    {#each SPIEL_ARTEN as a (a)}
      <button type="button" role="tab" aria-selected={art === a} onclick={() => { art = a; vergleichId = ''; }}>{ARTEN[a].name}</button>
    {/each}
  </div>

  <div class="bilder">
    <figure>
      <DrachenBild aussehen={std.ideal} alt="Der Idealdrache: {std.name} nach dem Standard" groesse="mittel" />
      <figcaption>Der Idealdrache<Info von="standard" /> · <ArtAngabe artanteile={reineArt(art)} artInfo /></figcaption>
    </figure>
    {#if vergleich && s.drachen[gewaehlt]}
      <figure>
        <DrachenBild aussehen={drachenAussehen(s, gewaehlt)} alt={kurzname(s.drachen[gewaehlt]!)} groesse="mittel" />
        <figcaption>{kurzname(s.drachen[gewaehlt]!)}: {formatAnteil(vergleich.standardtreue / 100)} Standardtreue<Info von="standardtreue" />, {vergleich.erfuellt} von {vergleich.zuchtziele} Zuchtzielen</figcaption>
      </figure>
    {/if}
  </div>

  <label class="feld vergleich"><span>Vergleichen mit</span>
    <select value={gewaehlt} onchange={(e) => (vergleichId = e.currentTarget.value)}>
      <option value="">– keinem Drachen –</option>
      {#each drachen as d (d.id)}<option value={d.id}>{kurzname(d)}, {artBezeichnung(d.artanteile)}</option>{/each}
    </select>
  </label>

  <table class="tabelle merkmale">
    <thead>
      <tr><th scope="col">Merkmal</th><th scope="col">Ideal</th><th scope="col">Erbgang<Info von="erbgang" /></th>{#if vergleich}<th scope="col">{kurzname(s.drachen[gewaehlt]!)}</th><th scope="col">Stand</th>{/if}</tr>
    </thead>
    <tbody>
      {#each std.merkmale as m, i (m.merkmal)}
        {@const v = jeMerkmal.get(m.merkmal)}
        <tr>
          <th scope="row">{m.name}{#if m.zuchtziel} <span class="abzeichen glut">Zuchtziel</span>{#if i === ersterZiel}<Info von="zuchtziel" />{/if}{:else} <span class="abzeichen">Artmerkmal</span>{#if i === ersterArt}<Info von="artmerkmal" />{/if}{/if}</th>
          <td>{m.ideal}</td>
          <td class="klein">{#if m.erbgang}{ERBGANG_KURZ[m.erbgang]}{:else}–{/if}</td>
          {#if vergleich}
            <td>{v?.wert ?? '?'}</td>
            <td class="stand {v?.stufe ?? ''}">{#if v}<span aria-hidden="true">{STUFE[v.stufe].zeichen}</span> {STUFE[v.stufe].text}{/if}</td>
          {/if}
        </tr>
      {/each}
    </tbody>
  </table>

  <h3><Piktogramm name="farbe" /> Anerkannte Farbschläge<Info von="farbschlag" /></h3>
  {#if farbschlaege.length === 0}<p class="leise klein">Noch keiner.</p>{/if}
  <ul class="klein">{#each farbschlaege as f (f.id)}<li><strong>{f.name}</strong> · {f.auspraegung} · anerkannt {datumText(f.woche)}</li>{/each}</ul>
  {#if anmeldbar.length > 0}
    <p class="anmeldung"><Piktogramm name="stern" /> <span>Nach deinem Wissen anmeldbar: <strong>{anmeldbar.map((f) => f.auspraegung).join(', ')}</strong>.</span></p>
  {:else if inReichweite.length > 0}
    <p class="klein">In Reichweite: {inReichweite.slice(0, 3).map((f) => `${f.auspraegung}: ${f.tiere.length} reinerbig, ${f.traeger} Träger`).join(' · ')}</p>
  {/if}
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'farbschlag', artId: art })}><Piktogramm name="farbe" /> Farbschläge{anmeldbar.length ? ` · ${anmeldbar.length} bereit` : ''}</button>
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .bilder {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    justify-content: center;
  }
  figure {
    margin: 0;
    display: grid;
    justify-items: center;
    gap: 0.2rem;
  }
  figcaption {
    font-size: var(--groesse-klein);
    font-style: italic;
  }
  .vergleich {
    display: flex;
    gap: 0.6rem;
    align-items: center;
    margin: 0.6rem 0;
  }
  .merkmale th[scope='row'] {
    font-weight: 600;
  }
  .merkmale th[scope='row'] .abzeichen {
    margin-left: 0.4rem;
  }
  .stand {
    white-space: nowrap;
    font-weight: 600;
  }
  .stand.erfuellt {
    color: var(--moos);
  }
  .stand.abweichend {
    color: var(--glut-tief);
  }
  .anmeldung {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    padding: 0.5rem 0.6rem;
    border-radius: 2px;
    background: rgb(248 232 190 / 0.6);
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
</style>
