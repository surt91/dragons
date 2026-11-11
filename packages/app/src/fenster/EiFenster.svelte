<!--
  Ei-Fenster (Bruthaus): die Eier eines Geleges nebeneinander (gleiche Eltern, gleiche Legewoche) – alles, was
  `eiInfo` zeigt: Schale (ohne Gerät lesbar), Schierlampe (Geschlecht, Schlupfchance, Element), Besonderheit,
  Zuchtziele des Standards, Gene je Gerät (Pigmentprisma, Musterlinse, Skelettspiegel), Potenzial (Knochenleuchte) und
  Erbkrankheiten (Blutprobenkasten). Fehlt ein Gerät, nennt die Zeile, welches Gerät den Bereich öffnen würde.
  Je Ei die Entscheidung: selbst ausbrüten oder an einen Halter geben (im Nest: Brutpflege als besonderer Tag).
  Kein Ei wird verworfen – was nicht zu Hause brütet, schlüpft bei einem Halter (Schlupfbrief).
-->
<script lang="ts">
  import {
    BRUT, BRUTPFLEGE_TAG, ERBKRANKHEITEN, type EiInfo, GERAETE, type GeraetId, LEISTUNGSATTRIBUTE, besondereTage, bruteAus, eiInfo,
    eiPreis, gibEiAb, pflegeBrut, pruefeAusbrueten, pruefeBrutpflege, pruefeEiAbgabe,
  } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import EiBild from '../lib/komponenten/EiBild.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { gelegeVon, schaleText } from '../lib/zucht.ts';
  import { attributName, datumText, formatAnteil, formatGold } from '../lib/texte.ts';

  interface Props {
    eiId: string;
    schliessen: () => void;
  }

  let { eiId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  /** Das Gelege beim Öffnen (Eier, die währenddessen an einen Halter gehen, bleiben als Spalte stehen). */
  const anfang = untrack(() => gelegeVon(spiel.stand, eiId));
  /** Abgegebene Eier dieses Fensters: an wen. */
  let abgegeben = $state<Record<string, string>>({});
  const spalten = $derived(anfang.map((alt) => ({ id: alt.id, info: s.eier[alt.id] ? eiInfo(s, alt.id) : alt, da: s.eier[alt.id] !== undefined })));
  const erstes = $derived(spalten.find((x) => x.da)?.info ?? anfang[0]);
  const tage = $derived(besondereTage(s));
  const mehrere = anfang.length > 1;
  let nurUnterschiede = $state(anfang.length > 1);

  const schierlampe = $derived(s.geraete.includes('schierlampe'));
  const amEi = $derived(new Set<GeraetId>(erstes?.geraete ?? []));

  /** Was das Fenster zeigt, wenn ein Gerät (noch) nicht ins Ei schaut. */
  function fehlt(g: GeraetId): string | null {
    if (amEi.has(g)) return null;
    const def = GERAETE[g];
    if (!schierlampe && s.geraete.includes(g)) return `${def.name} steht im Labor – ins Ei schaut es erst mit der Schierlampe (${formatGold(GERAETE.schierlampe.preis)}).`;
    if (!schierlampe) return `${def.name} (${formatGold(def.preis)}) und Schierlampe (${formatGold(GERAETE.schierlampe.preis)}) zeigen hier: ${def.zeigt}.`;
    return `Das zeigt der ${def.name} (${formatGold(def.preis)} beim Feinmechaniker): ${def.zeigt}.`;
  }

  interface Zeile {
    readonly name: string;
    readonly zusatz?: string;
    readonly werte: readonly string[];
    /** Höchster Wert je Zeile (Potenzial): Index der Spalten mit Stern. */
    readonly beste?: readonly number[];
  }
  interface Abschnitt {
    readonly titel: string;
    readonly zeichen: string;
    readonly zeilen: readonly Zeile[];
    readonly fehlt: string | null;
    /** Zeichen vor `fehlt` (Standard: Laborkolben – „fehlt ein Gerät“). */
    readonly fehltZeichen?: string;
    /** Darf „nur Unterschiede“ hier Zeilen ausblenden? */
    readonly filtern: boolean;
  }

  /** Rufname eines Elternteils (aus `EiInfo`, auch für Deckrüden und Halter-Tiere). */
  const rufname = (v: { rufname: string }): string => v.rufname;
  const wochen = (n: number): string => (n <= 0 ? 'am Wochenende' : `in ${n} ${n === 1 ? 'Woche' : 'Wochen'}`);
  const KOPIEN = ['○○ fehlt', '●○ einmal', '●● reinerbig'] as const;
  const KRANK = { frei: 'frei', traeger: 'Träger', krank: 'erkrankt' } as const;

  function zustand(e: EiInfo, da: boolean): string {
    if (!da) return abgegeben[e.id] ?? 'nicht mehr da';
    if (e.zustand === 'nest') return `im Nest bei ${e.bruttemperatur} °C, schlüpft ${e.schlupfWoche !== null ? wochen(e.schlupfWoche - s.woche) : '–'}`;
    return `in der Eierkiste, geht ${e.verfaelltWoche !== null ? wochen(e.verfaelltWoche - s.woche - 1) : 'bald'} an einen Halter`;
  }

  const abschnitte = $derived.by((): Abschnitt[] => {
    const eier = spalten.map((x) => x.info);
    const liste: Abschnitt[] = [];
    liste.push({
      titel: 'Am Ei zu sehen', zeichen: 'ei', fehlt: null, filtern: false,
      zeilen: [
        { name: 'Zustand', werte: spalten.map((x) => zustand(x.info, x.da)) },
        { name: 'Schale', zusatz: 'ohne Gerät lesbar', werte: eier.map((e) => schaleText(e.aussehen)) },
        { name: 'Art', zusatz: 'aus den Eltern', werte: eier.map((e) => e.art) },
        ...(eier.some((e) => e.brutpflege > 0) ? [{ name: 'Brutpflege', werte: eier.map((e) => (e.brutpflege > 0 ? `${Math.round(e.brutpflege / BRUTPFLEGE_TAG.einheiten)} Tag(e)` : '–')) }] : []),
      ],
    });
    liste.push({
      titel: 'Schierlampe', zeichen: 'auge', filtern: false,
      fehlt: schierlampe ? null : `Die Schierlampe (${formatGold(GERAETE.schierlampe.preis)}, auf dem Wandbord) zeigt Geschlecht, Vitalität und Elementanlage – und öffnet das Ei für die Laborgeräte.`,
      zeilen: schierlampe ? [
        { name: 'Geschlecht', werte: eier.map((e) => (!e.schierlampe ? '?' : e.schierlampe.genetischesGeschlecht === 'weiblich' ? '♀ Weibchen' : e.schierlampe.umkehrWahrscheinlichkeit > 0 ? `♂ Männchen – bei ${e.schierlampe.temperatur} °C zu ${formatAnteil(e.schierlampe.umkehrWahrscheinlichkeit)} ein Weibchen` : '♂ Männchen')) },
        { name: 'Schlupfchance', zusatz: 'bei der Temperatur', werte: eier.map((e) => (e.schierlampe ? `${formatAnteil(e.schierlampe.schlupfchance)} (Vitalität ${formatAnteil(e.schierlampe.vitalitaet)})` : '?')) },
        { name: 'Elementanlage', werte: eier.map((e) => e.schierlampe?.element.name ?? '?') },
        ...(eier.some((e) => e.besonderheit) ? [{ name: 'Besonderheit', werte: eier.map((e) => (e.besonderheit ? `★ ${e.besonderheit.name}: ${e.besonderheit.text}` : '–')) }] : []),
      ] : [],
    });
    const ziele = erstes?.zuchtziele ?? [];
    if (ziele.length === 0 && erstes) {
      // Mischlinge (und Arten ohne Idealstandard) haben keinen Rassestandard, also auch keine Zuchtziele.
      liste.push({
        titel: 'Zuchtziele des Standards', zeichen: 'stern', filtern: false, zeilen: [], fehltZeichen: 'info',
        fehlt: erstes.standardArt === null && erstes.art.startsWith('Mischling')
          ? `Keine Zuchtziele: Ein ${erstes.art} hat keinen eigenen Rassestandard. In der Schau startet er in der offenen Klasse; Zuchtziele gibt es für reinrassige Funkendrachen, Glutdrachen und Wyvern.`
          : `Keine Zuchtziele: Für ${erstes.art} gibt es noch keinen Rassestandard.`,
      });
    }
    if (ziele.length) {
      liste.push({
        titel: 'Zuchtziele des Standards', zeichen: 'stern', fehlt: null, filtern: true,
        zeilen: ziele.map((z, i) => ({
          name: z.name, zusatz: `Ideal: ${z.idealName}`,
          werte: eier.map((e) => {
            const k = e.zuchtziele[i]?.kopien;
            return k === null || k === undefined ? '?' : KOPIEN[Math.max(0, Math.min(2, k))]!;
          }),
        })),
      });
    }
    for (const g of ['pigmentprisma', 'musterlinse', 'skelettspiegel'] as const) {
      const loci = [...new Map(eier.flatMap((e) => e.gene.filter((x) => x.geraet === g)).map((x) => [x.locus, x.name])).entries()];
      liste.push({
        titel: GERAETE[g].name, zeichen: g === 'pigmentprisma' ? 'farbe' : g === 'musterlinse' ? 'muster' : 'haltung', fehlt: fehlt(g), filtern: true,
        zeilen: loci.map(([locus, name]) => ({
          name,
          werte: eier.map((e) => {
            const b = e.gene.find((x) => x.locus === locus);
            return b ? (b.auspraegung ? `${b.auspraegung} (${b.alleleNamen.join(' / ')})` : b.alleleNamen.join(' / ')) : '?';
          }),
        })),
      });
    }
    liste.push({
      titel: `Potenzial (${GERAETE.knochenleuchte.name})`, zeichen: 'blitz', fehlt: fehlt('knochenleuchte'), filtern: false,
      zeilen: eier.some((e) => e.potenzial) ? LEISTUNGSATTRIBUTE.map((a) => {
        const werte = eier.map((e) => e.potenzial?.[a] ?? null);
        const hoechst = Math.max(...werte.map((w) => w ?? -1));
        return {
          name: attributName(a), werte: werte.map((w) => (w === null ? '?' : String(Math.round(w)))),
          beste: mehrere ? werte.flatMap((w, i) => (w !== null && Math.round(w) === Math.round(hoechst) ? [i] : [])) : [],
        };
      }) : [],
    });
    liste.push({
      titel: `Erbkrankheiten (${GERAETE.blutprobenkasten.name})`, zeichen: 'herz', fehlt: fehlt('blutprobenkasten'), filtern: true,
      zeilen: eier.some((e) => e.erbkrankheiten) ? ERBKRANKHEITEN.map((k) => ({ name: k.name, werte: eier.map((e) => (e.erbkrankheiten ? KRANK[e.erbkrankheiten[k.id]] : '?')) })) : [],
    });
    return liste;
  });

  const gleich = (z: Zeile): boolean => z.werte.every((w) => w === z.werte[0]);
  const sichtbar = (a: Abschnitt): readonly Zeile[] => (nurUnterschiede && mehrere && a.filtern ? a.zeilen.filter((z) => !gleich(z)) : a.zeilen);

  function brutpflege(id: string): void {
    const r = spiel.tueMit((st) => pflegeBrut(st, id));
    if (r) oberflaeche.oeffne({ art: 'tag', ergebnis: r.ergebnis });
  }
  function abgeben(id: string): void {
    const r = spiel.tueMit((st) => gibEiAb(st, id), (r) => `Das Ei ging an ${r.halter.name} in ${r.halter.ort} (${formatGold(r.erloes)}). Schlüpft es, kommt ein Schlupfbrief.`);
    if (r) abgegeben = { ...abgegeben, [id]: `an ${r.halter.name} in ${r.halter.ort} abgegeben` };
  }
</script>

{#if anfang.length > 0 && erstes}
  <Fenster breite={anfang.length > 2 ? 'voll' : 'breit'} titel="{mehrere ? 'Gelege' : 'Ei'} von {rufname(erstes.mutter)} × {rufname(erstes.vater)}" untertitel="{mehrere ? `${anfang.length} Eier · ` : ''}gelegt {datumText(erstes.gelegt).split(' · ')[0]}" onschliessen={schliessen}>
    <p class="klein einleitung">
      <Piktogramm name="info" />
      <span>Kein Ei wird verworfen: Was du nicht selbst ausbrütest, schlüpft bei einem Halter – du bekommst einen Schlupfbrief mit Bild. Ungebrütete Eier gehen nach {BRUT.lagerWochen} Wochen von selbst an einen Halter.</span>
    </p>
    {#if mehrere}
      <label class="schalter klein"><input type="checkbox" bind:checked={nurUnterschiede} /> <span>Nur Zeilen zeigen, in denen sich die Eier unterscheiden</span></label>
    {/if}
    <div class="vergleich-rahmen">
      <table class="vergleich" style:--spalten={anfang.length}>
        <thead>
          <tr>
            <th scope="col" class="leer"><span class="unsichtbar">Merkmal</span></th>
            {#each spalten as x, i (x.id)}
              <th scope="col" class:gewaehlt={x.id === eiId} class:weg={!x.da}>
                <EiBild ei={x.info.aussehen} hoehe={mehrere ? 104 : 140} alt="Ei {i + 1}: {schaleText(x.info.aussehen)}" />
                <span class="ei-name">Ei {i + 1}{x.id === eiId && mehrere ? ' (angeklickt)' : ''}</span>
              </th>
            {/each}
          </tr>
        </thead>
        {#each abschnitte as a (a.titel)}
          {@const zeilen = sichtbar(a)}
          <tbody>
            <tr class="abschnitt"><th scope="colgroup" colspan={anfang.length + 1}><Piktogramm name={a.zeichen} /> {a.titel}</th></tr>
            {#if a.fehlt}
              <tr class="fehlt"><td colspan={anfang.length + 1}><Piktogramm name={a.fehltZeichen ?? 'kolben'} /> {a.fehlt}</td></tr>
            {:else if zeilen.length === 0 && a.zeilen.length > 0}
              <tr class="fehlt"><td colspan={anfang.length + 1}>Bei allen Eiern gleich.</td></tr>
            {/if}
            {#each zeilen as z (z.name)}
              <tr class:unterschied={mehrere && !gleich(z)}>
                <th scope="row">{z.name}{#if z.zusatz}<span class="zusatz">{z.zusatz}</span>{/if}</th>
                {#each z.werte as w, i (i)}
                  <td class:weg={!spalten[i]?.da} class:bester={z.beste?.includes(i)}>{#if z.beste?.includes(i)}<span class="stern" aria-label="höchster Wert">★ </span>{/if}{w}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        {/each}
        <tfoot>
          <tr>
            <th scope="row">Entscheidung</th>
            {#each spalten as x (x.id)}
              <td class="entscheidung">
                {#if !x.da}
                  <span class="klein leise">{abgegeben[x.id] ?? 'versorgt'}</span>
                {:else if x.info.zustand === 'gelagert'}
                  <Aktionsknopf art="klein" grund={pruefeAusbrueten(s, x.id)} onclick={() => spiel.tue((st) => bruteAus(st, x.id), 'Das Ei liegt jetzt im Nest.')}><Piktogramm name="ei" /> Selbst ausbrüten</Aktionsknopf>
                  <Aktionsknopf art="leise klein" grund={pruefeEiAbgabe(s, x.id)} onclick={() => abgeben(x.id)}><Piktogramm name="person" /> An einen Halter ({formatGold(eiPreis(s, x.id))})</Aktionsknopf>
                {:else}
                  <Aktionsknopf art="klein" grund={pruefeBrutpflege(s, x.id)} onclick={() => brutpflege(x.id)}><Piktogramm name="herz" /> Brutpflege (noch {tage.uebrig} {tage.uebrig === 1 ? 'Tag' : 'Tage'})</Aktionsknopf>
                {/if}
              </td>
            {/each}
          </tr>
        </tfoot>
      </table>
    </div>
    <p class="klein leise">Die Temperatur beim Einlegen bestimmt Brutdauer, Schlupfchance und – ab 32 °C – das Geschlecht. Was die Geräte im Ei zeigen, bleibt bekannt, auch wenn das Tier bei einem Halter schlüpft.</p>
    {#snippet fuss()}
      <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'temperatur' })}><Piktogramm name="temperatur" /> Temperatur ({s.bruthaus.temperatur} °C)</button>
      <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Ei" breite="schmal" onschliessen={schliessen}><p>Dieses Ei gibt es nicht mehr – es ist geschlüpft oder ging an einen Halter.</p></Fenster>
{/if}

<style>
  .einleitung {
    display: flex;
    gap: 0.4rem;
    align-items: flex-start;
    margin: 0 0 0.5rem;
  }
  .schalter {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    margin-bottom: 0.4rem;
  }
  .vergleich-rahmen {
    overflow-x: auto;
  }
  .vergleich {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    font-size: 0.92em;
  }
  .vergleich thead th.leer {
    width: 13rem;
  }
  .vergleich thead th {
    vertical-align: bottom;
    text-align: center;
    padding: 0.2rem 0.4rem 0.4rem;
    border-bottom: 2px solid rgb(110 80 40 / 0.35);
  }
  .vergleich thead th.gewaehlt {
    background: rgb(255 236 180 / 0.55);
    border-radius: 8px 8px 0 0;
  }
  .ei-name {
    display: block;
    font-weight: 700;
  }
  .weg {
    opacity: 0.55;
  }
  .abschnitt th {
    padding: 0.7rem 0 0.2rem;
    text-align: left;
    font: 600 1.02rem var(--schrift-titel);
    color: var(--tinte);
  }
  .abschnitt :global(svg) {
    vertical-align: -0.2em;
  }
  .vergleich tbody th[scope='row'],
  .vergleich tfoot th {
    text-align: left;
    font-weight: 600;
    padding: 0.25rem 0.6rem 0.25rem 0;
    vertical-align: top;
  }
  .zusatz {
    display: block;
    font-weight: 400;
    font-size: 0.82em;
    color: var(--tinte-leise);
  }
  .vergleich td {
    padding: 0.25rem 0.4rem;
    vertical-align: top;
    border-bottom: 1px solid rgb(110 80 40 / 0.16);
    overflow-wrap: anywhere;
  }
  tr.unterschied td {
    background: rgb(255 246 214 / 0.55);
  }
  td.bester {
    font-weight: 700;
  }
  .stern {
    color: var(--gold-tief);
  }
  tr.fehlt td {
    color: var(--tinte-leise);
    font-style: italic;
    font-size: 0.92em;
    border-bottom: 1px dashed rgb(110 80 40 / 0.3);
  }
  .entscheidung {
    display: table-cell;
    padding-top: 0.6rem !important;
    border-bottom: 0 !important;
  }
  .entscheidung :global(.aktion) {
    margin: 0 0 0.35rem;
    display: grid;
  }
  tfoot th {
    padding-top: 0.6rem !important;
  }
</style>
