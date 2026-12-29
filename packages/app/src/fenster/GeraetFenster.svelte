<!--
  Gerät (Labor, Bruthaus): ohne Gerät der Kauf am Stellplatz (Preis, Stellplätze, Prüfgrund); mit Gerät seine Ansicht –
  Messstand: exakte Werte, Pigmentprisma: Farbgene, Blutprobenkasten: Trägerstatus, Erbfolge-Abakus: Prognose,
  Knochenleuchte: Potenzial der Leistungsattribute, Musterlinse: Mustergene, Skelettspiegel: Bauplan- und Kopfgene
  (auch verdeckte), Schierlampe: Blick in die Eier. Geräte, die Gene lesen, zeigen mit der Schierlampe ihren Bereich
  schon im Ei. Fehlt das gemalte Bild, steht ein gezeichneter Platzhalter da.
-->
<script lang="ts">
  import {
    ELEMENT_LOCI, ERBKRANKHEITEN, GERAETE, type GeraetId, LEISTUNGSATTRIBUTE, type LocusId, MUSTER_LOCI, PIGMENT_LOCI, SKELETT_LOCI, WESEN_LOCI,
    belegteStellplaetze, bruthausInfo, eigeneDrachen, geraetPreis, istZuchtreif, kapazitaet, kaufeGeraet, pruefeGeraetekauf, sichtbareInfo, zuchtnotizbuch,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import PrognoseTeil from './PrognoseTeil.svelte';
  import NachwuchsTeil from './NachwuchsTeil.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import EiBild from '../lib/komponenten/EiBild.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Requisite from '../buehne/Requisite.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { gibtBild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { LABOR_GERAETE } from '../raeume/labor.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { anzahl, attributName, formatAnteil, formatGold, genKurz, genotypText, locusName, traegerText, wertText } from '../lib/texte.ts';

  interface Props {
    geraet: GeraetId;
    schliessen: () => void;
  }

  type GeraetAnsicht =
    | { readonly art: 'messstand'; readonly bereich: string; readonly breite: 'breit' | 'voll' }
    | { readonly art: 'blutprobenkasten'; readonly bereich: string; readonly breite: 'breit' | 'voll' }
    | { readonly art: 'knochenleuchte'; readonly bereich: string; readonly breite: 'breit' | 'voll' }
    | { readonly art: 'abakus'; readonly bereich: string; readonly breite: 'breit' | 'voll' }
    | { readonly art: 'schierlampe'; readonly bereich: string; readonly breite: 'breit' | 'voll' }
    | {
      readonly art: 'gene';
      readonly bereich: string;
      readonly breite: 'breit' | 'voll';
      readonly kurz: boolean;
      readonly mitKopf: boolean;
      readonly gruppen: readonly { readonly titel?: string; readonly loci: readonly LocusId[] }[];
    };

  /** Skelettspiegel: Bauplan und Kopf als zwei Tabellen (sonst zu breit). */
  const KOPF_LOCI: readonly LocusId[] = ['HEAD', 'HORN', 'SNOUT', 'CREST'];
  const BAUPLAN_LOCI: readonly LocusId[] = (SKELETT_LOCI as readonly LocusId[]).filter((l) => !KOPF_LOCI.includes(l));

  /** Ansicht, Breite und Bereichs-Beschriftung je Gerät (vollständig über `GeraetId`). */
  const GERAET_ANSICHT = {
    messstand: { art: 'messstand', bereich: 'Werte', breite: 'voll' },
    pigmentprisma: { art: 'gene', bereich: 'Farbgene', breite: 'breit', kurz: false, mitKopf: false, gruppen: [{ loci: PIGMENT_LOCI }] },
    blutprobenkasten: { art: 'blutprobenkasten', bereich: 'Erbkrankheiten', breite: 'breit' },
    knochenleuchte: { art: 'knochenleuchte', bereich: 'Potenzial', breite: 'voll' },
    musterlinse: { art: 'gene', bereich: 'Mustergene', breite: 'breit', kurz: true, mitKopf: true, gruppen: [{ loci: MUSTER_LOCI }] },
    skelettspiegel: {
      art: 'gene', bereich: 'Körperbau und Kopf', breite: 'breit', kurz: true, mitKopf: true,
      gruppen: [{ titel: 'Bauplan', loci: BAUPLAN_LOCI }, { titel: 'Kopf', loci: KOPF_LOCI }],
    },
    elementarResonator: {
      art: 'gene', bereich: 'Element und Drüse', breite: 'breit', kurz: false, mitKopf: true,
      gruppen: [{ loci: ELEMENT_LOCI }],
    },
    gemuetspendel: {
      art: 'gene', bereich: 'Wesensgene', breite: 'voll', kurz: true, mitKopf: true,
      gruppen: [{ loci: WESEN_LOCI }],
    },
    erbfolgeAbakus: { art: 'abakus', bereich: 'mögliche Kinder', breite: 'breit' },
    schierlampe: { art: 'schierlampe', bereich: 'Eier im Bruthaus', breite: 'breit' },
  } as const satisfies Readonly<Record<GeraetId, GeraetAnsicht>>;

  function unmoeglich(x: never): never {
    throw new Error(`Unbekannte Geräteansicht: ${JSON.stringify(x)}`);
  }

  let { geraet, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const def = $derived(GERAETE[geraet]);
  const ansicht = $derived<GeraetAnsicht>(GERAET_ANSICHT[geraet]);
  const vorhanden = $derived(s.geraete.includes(geraet));
  const bild = $derived(geraet === 'schierlampe' ? 'labor/schierlampe' : LABOR_GERAETE[geraet].bild);
  const notizbuch = $derived(zuchtnotizbuch(s));
  const drachen = $derived(eigeneDrachen(s).map((d) => ({ d, info: sichtbareInfo(s, d.id, notizbuch) })));
  const weibchen = $derived(eigeneDrachen(s).filter((d) => d.geschlecht === 'weiblich' && istZuchtreif(d, s.woche)));
  const maennchen = $derived(eigeneDrachen(s).filter((d) => d.geschlecht === 'maennlich' && istZuchtreif(d, s.woche)));
  let mutter = $state<string | undefined>(undefined);
  let vater = $state<string | undefined>(undefined);
  const zeigeLocus = (info: (typeof drachen)[number]['info'], l: LocusId, kurz = false): string => {
    const g = info.genotyp[l];
    return g ? (kurz ? genKurz(l, g) : genotypText(l, g)) : '?';
  };
  const eierImBruthaus = $derived(bruthausInfo(s).eier.length);
</script>

<Fenster breite={!vorhanden ? 'mittel' : ansicht.breite} titel={def.name} onschliessen={schliessen}>
  <div class="kopf">
    {#if gibtBild(bild)}<img src={bildUrl(bild)} alt="" />{:else}<span class="platzhalter" aria-hidden="true"><Requisite requisit={{ typ: 'geraet', name: def.name }} b={150} h={110} /></span>{/if}
    <div>
      <p><strong>{def.name}</strong><Info von={geraet} />{#if vorhanden}{' '}zeigt: {ansicht.bereich}{/if}</p>
      {#if def.amEi && geraet !== 'schierlampe'}<p class="klein">Am Ei<Info von="bereich" />: {s.geraete.includes('schierlampe') ? `${anzahl(eierImBruthaus, 'Ei', 'Eier')} im Bruthaus` : 'nur mit Schierlampe'}</p>{/if}
      {#if !vorhanden}
        <p>Preis <strong>{formatGold(geraetPreis(s, geraet))}</strong>{#if def.ort === 'labor'} · {anzahl(def.stellplaetze, 'Stellplatz', 'Stellplätze')}<Info von="stellplatz" />, {kapazitaet(s, 'labor') - belegteStellplaetze(s)} frei{:else} · steht im Bruthaus{/if}</p>
      {/if}
    </div>
  </div>

  {#if vorhanden}
    {#if ansicht.art === 'messstand'}
      <table class="tabelle">
        <thead><tr><th scope="col">Drache</th>{#each LEISTUNGSATTRIBUTE.slice(0, 8) as a (a)}<th scope="col">{attributName(a)}</th>{/each}</tr></thead>
        <tbody>{#each drachen as { d, info } (d.id)}<tr><th scope="row">{kurzname(d)}</th>{#each LEISTUNGSATTRIBUTE.slice(0, 8) as a (a)}<td class="ziffern">{wertText(info.attribute[a])}</td>{/each}</tr>{/each}</tbody>
      </table>
    {:else if ansicht.art === 'gene'}
      {#each ansicht.gruppen as gruppe (gruppe.titel ?? geraet)}
        {#if gruppe.titel}<h3>{gruppe.titel}</h3>{/if}
        <table class="tabelle">
          <thead><tr><th scope="col">Drache</th>{#each gruppe.loci as l (l)}<th scope="col">{locusName(l)}</th>{/each}</tr></thead>
          <tbody>
            {#each drachen as { d, info } (d.id)}
              <tr>
                <th scope="row">{#if ansicht.mitKopf}<span class="tier"><DrachenKopf aussehen={drachenAussehen(s, d.id)} groesse={32} /> {kurzname(d)}</span>{:else}{kurzname(d)}{/if}</th>
                {#each gruppe.loci as l (l)}<td>{zeigeLocus(info, l, ansicht.kurz)}</td>{/each}
              </tr>
            {/each}
          </tbody>
        </table>
      {/each}
    {:else if ansicht.art === 'blutprobenkasten'}
      <table class="tabelle">
        <thead><tr><th scope="col">Drache</th>{#each ERBKRANKHEITEN as k (k.id)}<th scope="col">{k.name}</th>{/each}</tr></thead>
        <tbody>{#each drachen as { d, info } (d.id)}<tr><th scope="row">{kurzname(d)}</th>{#each ERBKRANKHEITEN as k (k.id)}<td>{traegerText(info.traeger[k.id])}</td>{/each}</tr>{/each}</tbody>
      </table>
    {:else if ansicht.art === 'knochenleuchte'}
      <table class="tabelle">
        <thead><tr><th scope="col">Drache</th>{#each LEISTUNGSATTRIBUTE as a (a)}<th scope="col">{attributName(a)}</th>{/each}</tr></thead>
        <tbody>
          {#each drachen as { d, info } (d.id)}
            <tr>
              <th scope="row"><span class="tier"><DrachenKopf aussehen={drachenAussehen(s, d.id)} groesse={32} /> {kurzname(d)}</span></th>
              {#each LEISTUNGSATTRIBUTE as a (a)}<td class="ziffern">{info.potenzial ? Math.round(info.potenzial[a]) : '?'}</td>{/each}
            </tr>
          {/each}
        </tbody>
      </table>
    {:else if ansicht.art === 'abakus'}
      <div class="reihe">
        <label class="feld"><span>Mutter</span><select bind:value={mutter}><option value={undefined}>– wählen –</option>{#each weibchen as d (d.id)}<option value={d.id}>{kurzname(d)}</option>{/each}</select></label>
        <label class="feld"><span>Vater</span><select bind:value={vater}><option value={undefined}>– wählen –</option>{#each maennchen as d (d.id)}<option value={d.id}>{kurzname(d)}</option>{/each}</select></label>
      </div>
      <PrognoseTeil mutterId={mutter ?? weibchen[0]?.id} vaterId={vater ?? maennchen[0]?.id} />
      <NachwuchsTeil mutterId={mutter ?? weibchen[0]?.id} vaterId={vater ?? maennchen[0]?.id} />
      <p class="klein leise">Fremde Partner wählst du im Paarungsbuch.</p>
    {:else if ansicht.art === 'schierlampe'}
      {@const eier = bruthausInfo(s).eier}
      {#if eier.length === 0}
        <p class="leise">Gerade liegen keine Eier im Bruthaus.</p>
      {:else}
        <ul class="liste-schlicht">
          {#each eier as e (e.id)}
            <li class="ei">
              <EiBild ei={e.aussehen} hoehe={60} />
              <span><strong>{e.mutter.name} × {e.vater.name}</strong>{#if e.schierlampe}<br />{e.schierlampe.genetischesGeschlecht === 'weiblich' ? 'Weibchen' : 'Männchen'}, Schlupfchance {formatAnteil(e.schierlampe.schlupfchance)}, Element {e.schierlampe.element.name}{/if}</span>
            </li>
          {/each}
        </ul>
      {/if}
    {:else}
      {unmoeglich(ansicht)}
    {/if}
  {/if}
  {#snippet fuss()}
    {#if !vorhanden}
      <Aktionsknopf grund={pruefeGeraetekauf(s, geraet)} onclick={() => spiel.tue((st) => kaufeGeraet(st, geraet), `${def.name} ist aufgestellt.`)}>Kaufen · {formatGold(geraetPreis(s, geraet))}</Aktionsknopf>
    {/if}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .kopf {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1.2rem;
    align-items: center;
    margin-bottom: 0.8rem;
  }
  .kopf img {
    max-height: 9rem;
    max-width: 9rem;
    filter: drop-shadow(2px 4px 4px rgb(60 30 0 / 0.4));
  }
  .platzhalter {
    display: grid;
    place-items: center;
    width: 9rem;
  }
  .tier {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
    white-space: nowrap;
  }
  .ei {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.8rem;
    align-items: center;
  }
  .tabelle {
    font-size: 0.88em;
  }
</style>
