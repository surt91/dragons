<!--
  Gerät (Labor, Bruthaus): ohne Gerät der Kauf am Stellplatz (Preis, Stellplätze, Prüfgrund); mit Gerät seine Ansicht –
  Messstand: exakte Werte, Pigmentprisma: Farbgene, Blutprobenkasten: Trägerstatus, Erbfolge-Abakus: Prognose,
  Schierlampe: Blick in die Eier.
-->
<script lang="ts">
  import {
    ERBKRANKHEITEN, GERAETE, type GeraetId, LEISTUNGSATTRIBUTE, type LocusId, PIGMENT_LOCI, belegteStellplaetze, bruthausInfo,
    eigeneDrachen, istZuchtreif, kapazitaet, kaufeGeraet, pruefeGeraetekauf, sichtbareInfo, zuchtnotizbuch,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import PrognoseTeil from './PrognoseTeil.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import EiBild from '../lib/komponenten/EiBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { gibtBild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { LABOR_GERAETE } from '../raeume/labor.ts';
  import { kurzname } from '../raeume/hilfen.ts';
  import { attributName, formatAnteil, formatGold, genotypText, locusName, traegerText, wertText } from '../lib/texte.ts';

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
    schierlampe: 'Im Bruthaus werden Geschlecht, Vitalität und Elementanlage jedes Eis sichtbar.',
  };
  const zeigeLocus = (info: (typeof drachen)[number]['info'], l: LocusId): string => {
    const g = info.genotyp[l];
    return g ? genotypText(l, g) : '?';
  };
</script>

<Fenster art="holz" breite={vorhanden ? 'breit' : 'mittel'} titel={def.name} untertitel="zeigt {def.zeigt}" onschliessen={schliessen}>
  <div class="kopf">
    {#if gibtBild(bild)}<img src={bildUrl(bild)} alt="" />{/if}
    <div>
      <p>{WIRKUNG[geraet]}</p>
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
    {:else if geraet === 'erbfolgeAbakus'}
      <div class="reihe">
        <label class="feld"><span>Mutter</span><select bind:value={mutter}><option value={undefined}>– wählen –</option>{#each weibchen as d (d.id)}<option value={d.id}>{kurzname(d)}</option>{/each}</select></label>
        <label class="feld"><span>Vater</span><select bind:value={vater}><option value={undefined}>– wählen –</option>{#each maennchen as d (d.id)}<option value={d.id}>{kurzname(d)}</option>{/each}</select></label>
      </div>
      <PrognoseTeil mutterId={mutter ?? weibchen[0]?.id} vaterId={vater ?? maennchen[0]?.id} />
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
