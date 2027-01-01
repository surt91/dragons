<!--
  Vergleich zweier Drachen (Steckbrief, Kinderstube): beide frei wählbar, darunter Zeile für Zeile Werte, Wesen und
  Zucht, Potenzial (Knochenleuchte), Leben und bekannte Gene. Der Haken steht beim klar höheren Wert (`hoeher`), beim
  Wesen nicht: Dort ist mehr nicht besser. Zeigt nur, was der Spieler weiß (`sichtbareInfo`).
-->
<script lang="ts">
  import {
    ERBKRANKHEITEN, LEISTUNGSATTRIBUTE, type SichtbareInfo, type WertAnzeige, sichtbareInfo, zuchtbuch, zuchtnotizbuch,
    wunschzielStand,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Wunschzielmarke from '../lib/komponenten/Wunschzielmarke.svelte';
  import ArtAngabe from '../lib/komponenten/ArtAngabe.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import WertBalken from '../lib/komponenten/WertBalken.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { alterText, attributName, formatAnteil, genKurz, geschlechtText, geschlechtZeichen, krankheitName, locusName, phaseName, traegerText, wertText } from '../lib/texte.ts';
  import { genVergleich, hoeher, vergleichbare, vergleichsVorschlag } from '../lib/vergleich.ts';
  import { beziehung, inzuchtEinesKindes, inzuchtStufe, ortText, partnerListe } from '../lib/zucht.ts';

  interface Props {
    drachenId: string;
    mit?: string;
    schliessen: () => void;
  }

  let { drachenId, mit, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const linie = $derived(zuchtbuch(s));
  const gruppen = $derived(vergleichbare(linie));
  const tiere = $derived(gruppen.flatMap((g) => g.tiere));
  let linksWahl = $state<string | undefined>(undefined);
  let rechtsWahl = $state<string | undefined>(undefined);
  const gibt = (id: string | undefined): boolean => tiere.some((e) => e.id === id);
  const linksId = $derived([linksWahl, drachenId].find(gibt) ?? tiere[0]?.id);
  const rechtsId = $derived([rechtsWahl, mit].find((id) => gibt(id) && id !== linksId) ?? (linksId ? vergleichsVorschlag(tiere, linksId) : undefined));

  const notizbuch = $derived(zuchtnotizbuch(s));
  const links = $derived(linksId ? sichtbareInfo(s, linksId, notizbuch) : undefined);
  const rechts = $derived(rechtsId ? sichtbareInfo(s, rechtsId, notizbuch) : undefined);

  /** Wählt links oder rechts; steht das Tier schon gegenüber, tauschen beide den Platz. */
  function waehle(seite: 'links' | 'rechts', id: string): void {
    const [l, r] = [linksId, rechtsId];
    if (seite === 'links') {
      linksWahl = id;
      rechtsWahl = id === r ? l : r;
    } else {
      rechtsWahl = id;
      linksWahl = id === l ? r : l;
    }
  }

  const ATTR = [...LEISTUNGSATTRIBUTE, 'glanz', 'symmetrie', 'praesentation'] as const;
  const WESEN = ['gelassenheit', 'mut', 'aggression', 'ehrgeiz', 'intelligenz'] as const;
  const ZUCHT = ['fruchtbarkeit', 'gelegegroesse', 'lebensdauer', 'brutpflege'] as const;

  const imStall = (id: string): boolean => tiere.some((e) => e.id === id && (e.ort === 'box' || e.ort === 'notunterbringung'));
  /** Verwandtschaft der beiden und, bei einem möglichen Paar, die Inzucht eines Kindes. */
  const paar = $derived.by(() => {
    if (!links || !rechts) return null;
    const verschieden = links.geschlecht !== rechts.geschlecht;
    const [m, v] = links.geschlecht === 'weiblich' ? [links.id, rechts.id] : [rechts.id, links.id];
    return {
      wort: beziehung(linie, links.id, rechts.id),
      kind: verschieden ? inzuchtEinesKindes(s, m, v) : null,
      // im Paarungsbuch wählbar; ob es gerade geht, sagt das Buch mit seinem Hinderungsgrund
      paarung: verschieden && imStall(m) && partnerListe(s).some((p) => p.id === v) ? { mutter: m, vater: v } : null,
    };
  });

  const gene = $derived(links && rechts ? genVergleich(links.genotyp, rechts.genotyp) : []);
  let gleicheZeigen = $state(false);
  const geneGezeigt = $derived(gleicheZeigen ? gene : gene.filter((g) => !g.gleich));
  const gleiche = $derived(gene.filter((g) => g.gleich).length);

  const krankheiten = (i: SichtbareInfo): string => {
    const bekannt = ERBKRANKHEITEN.filter((k) => i.traeger[k.id].art !== 'unbekannt').map((k) => `${krankheitName(k.id)}: ${traegerText(i.traeger[k.id])}`);
    return bekannt.length ? bekannt.join(' · ') : 'unbekannt';
  };
  const eigenheiten = (i: SichtbareInfo): string => {
    const namen = i.eigenheiten.bekannt.map((e) => e.name);
    if (!i.eigenheiten.festgelegt || i.eigenheiten.unbekannt > 0) namen.push(namen.length ? 'weitere unbekannt' : 'unbekannt');
    return namen.length ? namen.join(', ') : 'keine';
  };
  const LEBEN: readonly (readonly [string, (i: SichtbareInfo) => string])[] = [
    ['Alter', (i) => `${phaseName(i.lebensphase)}, ${alterText(i.alterWochen)}${i.zuchtreif ? ', zuchtreif' : ''}`],
    ['Bindung', (i) => `${i.bindung.name} (${i.bindung.wert})`],
    ['Vorhaben', (i) => i.vorhaben ?? 'keines'],
    ['Eigenheiten', eigenheiten],
    ['Inzucht', (i) => `${formatAnteil(i.inzucht)}, ${inzuchtStufe(i.inzucht).text}`],
    ['Erbkrankheiten', krankheiten],
  ];
</script>

{#snippet wertzelle(wert: WertAnzeige | null, besser: boolean)}
  <td class:besser>
    {#if wert}
      <span class="vg-wert">
        <WertBalken {wert} />
        <span class="vg-haken">{#if besser}<Piktogramm name="haken" /><span class="unsichtbar">höher</span>{/if}</span>
        <span class="ziffern">{wertText(wert)}</span>
      </span>
    {:else}<span class="leise">unbekannt</span>{/if}
  </td>
{/snippet}

{#snippet wertzeile(name: string, l: WertAnzeige | null, r: WertAnzeige | null, wertend: boolean)}
  {@const vorn = wertend && l && r ? hoeher(l, r) : null}
  <tr data-vergleich-zeile={name} data-hoeher={vorn}>
    <th scope="row">{name}</th>
    {@render wertzelle(l, vorn === 'links')}
    {@render wertzelle(r, vorn === 'rechts')}
  </tr>
{/snippet}

{#snippet kopf(seite: 'links' | 'rechts', info: SichtbareInfo)}
  {@const eintrag = linie.find((e) => e.id === info.id)}
  <div class="vg-kopf" data-vergleich-seite={seite}>
    <select aria-label={seite === 'links' ? 'Erster Drache' : 'Zweiter Drache'} value={info.id} onchange={(e) => waehle(seite, e.currentTarget.value)}>
      {#each gruppen as g (g.gruppe)}
        <optgroup label={g.gruppe}>
          {#each g.tiere as e (e.id)}<option value={e.id}>{geschlechtZeichen(e.geschlecht)} {e.rufname} – {e.art}</option>{/each}
        </optgroup>
      {/each}
    </select>
    <DrachenBild aussehen={info.aussehen} alt={info.rufname} breite={260} hoehe={130} />
    <p class="klein"><ArtAngabe artanteile={info.artanteile} /> · {geschlechtZeichen(info.geschlecht)} {geschlechtText(info.geschlecht)}{#if eintrag}{` · ${ortText(eintrag).text}`}{/if}</p>
    <Wunschzielmarke stand={wunschzielStand(s, info.aussehen)} info />
  </div>
{/snippet}

<Fenster breite="breit" titel="Vergleich" onschliessen={schliessen}>
  {#if links && rechts}
    <div class="vg-koepfe">
      <div class="klein vg-paar" data-vergleich-paar>
        {#if paar?.wort}<p>{rechts.rufname} ist {paar.wort} von {links.rufname}.</p>{/if}
        {#if paar && paar.kind !== null}<p>Inzucht eines Kindes<Info von="inzucht" />: <strong>{formatAnteil(paar.kind)}, {inzuchtStufe(paar.kind).text}</strong></p>{/if}
      </div>
      {@render kopf('links', links)}
      {@render kopf('rechts', rechts)}
    </div>
    <table class="tabelle vg-tabelle">
      <colgroup><col class="vg-namen" /><col /><col /></colgroup>
      <thead><tr><th scope="col">Werte<Info von="vergleich" /></th><th scope="col">{links.rufname}</th><th scope="col">{rechts.rufname}</th></tr></thead>
      <tbody>
        {#each ATTR as a (a)}{@render wertzeile(attributName(a), links.attribute[a], rechts.attribute[a], true)}{/each}
      </tbody>
      {#if links.potenzial || rechts.potenzial}
        <tbody data-vergleich-potenzial>
          <tr><th scope="rowgroup" colspan="3" class="vg-gruppe">Potenzial<Info von="potenzial" /></th></tr>
          {#each LEISTUNGSATTRIBUTE as a (a)}
            {@render wertzeile(attributName(a), links.potenzial ? { art: 'exakt', wert: links.potenzial[a] } : null, rechts.potenzial ? { art: 'exakt', wert: rechts.potenzial[a] } : null, true)}
          {/each}
        </tbody>
      {/if}
      <tbody>
        <tr><th scope="rowgroup" colspan="3" class="vg-gruppe">Wesen und Zucht<Info von="wesen" /></th></tr>
        {#each WESEN as w (w)}{@render wertzeile(attributName(w), links.wesen[w], rechts.wesen[w], false)}{/each}
        {#each ZUCHT as z (z)}{@render wertzeile(attributName(z), links.zucht[z], rechts.zucht[z], true)}{/each}
      </tbody>
      <tbody>
        <tr><th scope="rowgroup" colspan="3" class="vg-gruppe">Leben</th></tr>
        {#each LEBEN as [name, text] (name)}<tr><th scope="row">{name}</th><td>{text(links)}</td><td>{text(rechts)}</td></tr>{/each}
      </tbody>
      <tbody data-vergleich-gene>
        <tr>
          <th scope="rowgroup" colspan="3" class="vg-gruppe">Bekannte Gene<Info von="gene" />
            {#if gleiche > 0}<label class="schalter klein vg-schalter"><input type="checkbox" bind:checked={gleicheZeigen} /> <span>Gleiche zeigen ({gleiche})</span></label>{/if}
          </th>
        </tr>
        {#each geneGezeigt as g (g.locus)}
          <tr data-vergleich-gen={g.locus}>
            <th scope="row">{locusName(g.locus)}</th>
            {#each [g.links, g.rechts] as x, i (i)}
              <td>{#if x}{genKurz(g.locus, x)}{x.sicherheit < 1 ? ' (erschlossen)' : ''}{:else}<span class="leise">unbekannt</span>{/if}</td>
            {/each}
          </tr>
        {:else}
          <tr><td colspan="3" class="leise">{gene.length === 0 ? 'Noch kein Gen bekannt.' : 'Keine Unterschiede bekannt.'}</td></tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <p>Zum Vergleichen brauchst du zwei Drachen.</p>
  {/if}
  {#snippet fuss()}
    {#if paar?.paarung}
      {@const p = paar.paarung}
      <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'paarung', ...p })}><Piktogramm name="herz" /> Im Paarungsbuch</button>
    {/if}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  /* Köpfe und Tabelle teilen sich dieselben drei Spalten: Name, links, rechts */
  .vg-koepfe {
    display: grid;
    grid-template-columns: 11rem minmax(0, 1fr) minmax(0, 1fr);
    align-items: end;
    margin-bottom: var(--a3);
  }
  .vg-kopf {
    display: grid;
    gap: var(--a2);
    justify-items: center;
    padding-right: var(--a4);
  }
  .vg-kopf select {
    width: 100%;
  }
  .vg-kopf p,
  .vg-paar p {
    margin: 0;
  }
  .vg-paar {
    display: grid;
    gap: var(--a2);
    padding-right: var(--a3);
  }
  .vg-paar strong {
    white-space: nowrap;
  }
  .vg-tabelle {
    table-layout: fixed;
  }
  .vg-namen {
    width: 11rem;
  }
  .vg-gruppe {
    padding-top: var(--a4);
    font-family: var(--schrift-titel);
    font-size: 1.1em;
  }
  .vg-schalter {
    display: inline-flex;
    margin-left: var(--a4);
    font-family: var(--schrift-text);
    font-weight: 400;
  }
  .vg-wert {
    display: grid;
    grid-template-columns: minmax(4rem, 1fr) 1.2rem 6.5rem;
    gap: var(--a2);
    align-items: center;
    padding-right: var(--a4);
  }
  .besser .ziffern {
    font-weight: 700;
  }
  /* Smartphone quer (ADR 0066) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .vg-koepfe {
      grid-template-columns: 7rem minmax(0, 1fr) minmax(0, 1fr);
    }
    .vg-kopf {
      min-width: 0;
      grid-template-columns: minmax(0, 1fr);
    }
    .vg-kopf :global(.drachenbild),
    .vg-kopf :global(img) {
      max-width: 100%;
      height: auto;
    }
    .vg-namen {
      width: 7rem;
    }
    .vg-wert {
      grid-template-columns: minmax(2.5rem, 1fr) 1.2rem minmax(0, 6.5rem);
    }
  }
</style>
