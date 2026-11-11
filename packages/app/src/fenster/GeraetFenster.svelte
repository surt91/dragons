<!--
  Gerät (Labor, Bruthaus): ohne Gerät der Kauf am Stellplatz (Preis, Stellplätze, Prüfgrund); mit Gerät seine Ansicht –
  Messstand: exakte Werte, Pigmentprisma: Farbgene, Blutprobenkasten: Trägerstatus, Erbfolge-Abakus: Prognose,
  Knochenleuchte: Potenzial der Leistungsattribute, Musterlinse: Mustergene, Skelettspiegel: Bauplan- und Kopfgene
  (auch verdeckte), Schierlampe: Blick in die Eier. Geräte, die Gene lesen, zeigen mit der Schierlampe ihren Bereich
  schon im Ei. Fehlt das gemalte Bild, steht ein gezeichneter Platzhalter da.
-->
<script lang="ts">
  import {
    ERBKRANKHEITEN, GERAETE, type GeraetId, LEISTUNGSATTRIBUTE, type LocusId, MUSTER_LOCI, PIGMENT_LOCI, SKELETT_LOCI, belegteStellplaetze,
    bruthausInfo, eigeneDrachen, istZuchtreif, kapazitaet, kaufeGeraet, pruefeGeraetekauf, sichtbareInfo, zuchtnotizbuch,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import PrognoseTeil from './PrognoseTeil.svelte';
  import NachwuchsTeil from './NachwuchsTeil.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import EiBild from '../lib/komponenten/EiBild.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Requisite from '../buehne/Requisite.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { gibtBild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { LABOR_GERAETE } from '../raeume/labor.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { attributName, formatAnteil, formatGold, genKurz, genotypText, locusName, traegerText, wertText } from '../lib/texte.ts';

  interface Props {
    geraet: GeraetId;
    schliessen: () => void;
  }

  let { geraet, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const def = $derived(GERAETE[geraet]);
  const vorhanden = $derived(s.geraete.includes(geraet));
  const bild = $derived(geraet === 'schierlampe' ? 'labor/schierlampe' : LABOR_GERAETE[geraet].bild);
  const notizbuch = $derived(zuchtnotizbuch(s));
  const drachen = $derived(eigeneDrachen(s).map((d) => ({ d, info: sichtbareInfo(s, d.id, notizbuch) })));
  const weibchen = $derived(eigeneDrachen(s).filter((d) => d.geschlecht === 'weiblich' && istZuchtreif(d, s.woche)));
  const maennchen = $derived(eigeneDrachen(s).filter((d) => d.geschlecht === 'maennlich' && istZuchtreif(d, s.woche)));
  let mutter = $state<string | undefined>(undefined);
  let vater = $state<string | undefined>(undefined);
  const WIRKUNG: Record<GeraetId, string> = {
    messstand: 'Steckbriefe zeigen exakte Zahlen statt fünf Stufen.',
    pigmentprisma: 'Farbgene erscheinen im Steckbrief und in der Prognose.',
    blutprobenkasten: 'Der Trägerstatus für Erbkrankheiten wird sichtbar.',
    erbfolgeAbakus: 'Das Paarungsbuch zeigt Wahrscheinlichkeiten für den Nachwuchs – nur für bekannte Gene.',
    schierlampe: 'Im Bruthaus werden Geschlecht, Vitalität und Elementanlage jedes Eis sichtbar – und die Laborgeräte zeigen ihren Bereich schon im Ei.',
    knochenleuchte: 'Steckbriefe zeigen das genetische Potenzial der Leistungsattribute – mit Schierlampe schon im Ei.',
    musterlinse: 'Die Mustergene (Mustertyp, Größe, Kontrast) erscheinen im Steckbrief und in der Prognose.',
    skelettspiegel: 'Bauplan- und Kopfgene werden sichtbar, auch verdeckte – Flügel, Rücken, Schwanz, Hörner, Schnauze, Kamm.',
  };
  const zeigeLocus = (info: (typeof drachen)[number]['info'], l: LocusId, kurz = false): string => {
    const g = info.genotyp[l];
    return g ? (kurz ? genKurz(l, g) : genotypText(l, g)) : '?';
  };
  /** Skelettspiegel: Bauplan und Kopf als zwei Tabellen (sonst zu breit). */
  const KOPF_LOCI: readonly LocusId[] = ['HEAD', 'HORN', 'SNOUT', 'CREST'];
  const BAUPLAN_LOCI = $derived((SKELETT_LOCI as readonly LocusId[]).filter((l) => !KOPF_LOCI.includes(l)));
  const eierImBruthaus = $derived(bruthausInfo(s).eier.length);
</script>

<Fenster art="holz" breite={!vorhanden ? 'mittel' : geraet === 'knochenleuchte' || geraet === 'messstand' ? 'voll' : 'breit'} titel={def.name} untertitel="zeigt {def.zeigt}" onschliessen={schliessen}>
  <div class="kopf">
    {#if gibtBild(bild)}<img src={bildUrl(bild)} alt="" />{:else}<span class="platzhalter" aria-hidden="true"><Requisite requisit={{ typ: 'geraet', name: def.name }} b={150} h={110} /></span>{/if}
    <div>
      <p>{WIRKUNG[geraet]}</p>
      {#if def.amEi && geraet !== 'schierlampe'}<p class="klein">Am Ei: {s.geraete.includes('schierlampe') ? `zeigt seinen Bereich mit der Schierlampe schon im Ei (${eierImBruthaus} ${eierImBruthaus === 1 ? 'Ei' : 'Eier'} im Bruthaus).` : 'mit der Schierlampe im Bruthaus zeigt es seinen Bereich schon im Ei.'}</p>{/if}
      <p class="klein leise">Geräte untersuchen jedes Tier im Gestüt automatisch; ein Einzelscannen gibt es nicht.</p>
      {#if !vorhanden}
        <p>Preis <strong>{formatGold(def.preis)}</strong>{def.ort === 'labor' ? ` · braucht ${def.stellplaetze} Stellplätze (${belegteStellplaetze(s)} von ${kapazitaet(s, 'labor')} belegt)` : ' · steht im Bruthaus'}.</p>
      {/if}
    </div>
  </div>

  {#if vorhanden}
    {#if geraet === 'messstand'}
      <table class="tabelle">
        <thead><tr><th scope="col">Drache</th>{#each LEISTUNGSATTRIBUTE.slice(0, 8) as a (a)}<th scope="col">{attributName(a)}</th>{/each}</tr></thead>
        <tbody>{#each drachen as { d, info } (d.id)}<tr><th scope="row">{kurzname(d)}</th>{#each LEISTUNGSATTRIBUTE.slice(0, 8) as a (a)}<td class="ziffern">{wertText(info.attribute[a])}</td>{/each}</tr>{/each}</tbody>
      </table>
    {:else if geraet === 'pigmentprisma'}
      <table class="tabelle">
        <thead><tr><th scope="col">Drache</th>{#each PIGMENT_LOCI as l (l)}<th scope="col">{locusName(l)}</th>{/each}</tr></thead>
        <tbody>{#each drachen as { d, info } (d.id)}<tr><th scope="row">{kurzname(d)}</th>{#each PIGMENT_LOCI as l (l)}<td>{zeigeLocus(info, l)}</td>{/each}</tr>{/each}</tbody>
      </table>
    {:else if geraet === 'blutprobenkasten'}
      <table class="tabelle">
        <thead><tr><th scope="col">Drache</th>{#each ERBKRANKHEITEN as k (k.id)}<th scope="col">{k.name}</th>{/each}</tr></thead>
        <tbody>{#each drachen as { d, info } (d.id)}<tr><th scope="row">{kurzname(d)}</th>{#each ERBKRANKHEITEN as k (k.id)}<td>{traegerText(info.traeger[k.id])}</td>{/each}</tr>{/each}</tbody>
      </table>
    {:else if geraet === 'knochenleuchte'}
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
      <p class="klein leise">Potenzial ist die genetische Obergrenze (0–100): Training und Futter holen höchstens so viel heraus. Ausprägung heute zeigt der Messstand.</p>
    {:else if geraet === 'musterlinse'}
      <table class="tabelle">
        <thead><tr><th scope="col">Drache</th>{#each MUSTER_LOCI as l (l)}<th scope="col">{locusName(l)}</th>{/each}</tr></thead>
        <tbody>{#each drachen as { d, info } (d.id)}<tr><th scope="row"><span class="tier"><DrachenKopf aussehen={drachenAussehen(s, d.id)} groesse={32} /> {kurzname(d)}</span></th>{#each MUSTER_LOCI as l (l)}<td>{zeigeLocus(info, l, true)}</td>{/each}</tr>{/each}</tbody>
      </table>
    {:else if geraet === 'skelettspiegel'}
      {#each [['Bauplan', BAUPLAN_LOCI], ['Kopf', KOPF_LOCI]] as const as [titel, loci] (titel)}
        <h3>{titel}</h3>
        <table class="tabelle">
          <thead><tr><th scope="col">Drache</th>{#each loci as l (l)}<th scope="col">{locusName(l)}</th>{/each}</tr></thead>
          <tbody>{#each drachen as { d, info } (d.id)}<tr><th scope="row"><span class="tier"><DrachenKopf aussehen={drachenAussehen(s, d.id)} groesse={32} /> {kurzname(d)}</span></th>{#each loci as l (l)}<td>{zeigeLocus(info, l, true)}</td>{/each}</tr>{/each}</tbody>
        </table>
      {/each}
      <p class="klein leise">Der Skelettspiegel zeigt auch verdeckte Anlagen – ein Träger sieht aus wie ein Nicht-Träger, hier steht er mit beiden Allelen.</p>
    {:else if geraet === 'erbfolgeAbakus'}
      <div class="reihe">
        <label class="feld"><span>Mutter</span><select bind:value={mutter}><option value={undefined}>– wählen –</option>{#each weibchen as d (d.id)}<option value={d.id}>{kurzname(d)}</option>{/each}</select></label>
        <label class="feld"><span>Vater</span><select bind:value={vater}><option value={undefined}>– wählen –</option>{#each maennchen as d (d.id)}<option value={d.id}>{kurzname(d)}</option>{/each}</select></label>
      </div>
      <PrognoseTeil mutterId={mutter ?? weibchen[0]?.id} vaterId={vater ?? maennchen[0]?.id} />
      <NachwuchsTeil mutterId={mutter ?? weibchen[0]?.id} vaterId={vater ?? maennchen[0]?.id} />
      <p class="klein leise">Mit Rückdeckern und Deckrüden rechnet das Paarungsbuch im Bruthaus.</p>
    {:else}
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
    {/if}
  {/if}
  {#snippet fuss()}
    {#if !vorhanden}
      <Aktionsknopf grund={pruefeGeraetekauf(s, geraet)} onclick={() => spiel.tue((st) => kaufeGeraet(st, geraet), `${def.name} ist aufgestellt.`)}>Kaufen und aufstellen ({formatGold(def.preis)})</Aktionsknopf>
    {/if}
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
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
