<!--
  Ei-Fenster (Bruthaus): die Eier eines Geleges nebeneinander (gleiche Eltern, gleiche Legewoche) – alles, was
  `eiInfo` zeigt: Schale (ohne Gerät lesbar), Schierlampe (Geschlecht, Schlupfchance, Element), Besonderheit,
  Zuchtziele des Standards, Gene je Gerät (Pigmentprisma, Musterlinse, Skelettspiegel), Potenzial (Knochenleuchte) und
  Erbkrankheiten (Blutprobenkasten). Fehlt ein Gerät, nennt die Zeile, welches Gerät den Bereich öffnen würde.
  Je Ei steht die Entscheidung im Kopf der Spalte unter dem Bild: selbst ausbrüten oder an einen Halter geben, danach
  was daraus wurde. Der Kopf bleibt beim Scrollen stehen, das Bild wird dabei kleiner (Haken: `data-ei-kopf`,
  `data-ei-spalte`, `data-ei-entschieden`).
  Kein Ei wird verworfen – was nicht zu Hause brütet, schlüpft bei einem Halter (Schlupfbrief).
-->
<script lang="ts">
  import {
    BRUT, ERBKRANKHEITEN, type EiInfo, GERAET_LOCI, GERAETE, type GeraetId, LEISTUNGSATTRIBUTE, bruteAus, eiInfo,
    eiPreis, gibEiAb, halterFuerEi, type LocusId, pruefeAusbrueten, pruefeEiAbgabe,
    WUNSCHZIEL_ART_NAME, wunschText, wunschziele, wunschzielStandEi,
  } from '@drachen/kern';
  import { WUNSCHZIEL_ZEICHEN } from '../lib/wunschziele.ts';
  import { tick, untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import EiBild from '../lib/komponenten/EiBild.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { type InfoSchluessel, genZusatz } from '../lib/katalog.ts';
  import { aufTelefon } from '../lib/geraet.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { gelegeVon, ohneZuchtzieleText, schaleText } from '../lib/zucht.ts';
  import { anzahl, attributName, datumText, formatAnteil, formatGold } from '../lib/texte.ts';

  interface Props {
    eiId: string;
    schliessen: () => void;
  }

  let { eiId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  /** Das Gelege beim Öffnen (Eier, die währenddessen an einen Halter gehen, bleiben als Spalte stehen). */
  const anfang = untrack(() => gelegeVon(spiel.stand, eiId));
  /** Abgegebene Eier dieses Fensters: an wen („Name in Ort“). */
  let abgegeben = $state<Record<string, string>>({});
  const spalten = $derived(anfang.map((alt) => ({ id: alt.id, info: s.eier[alt.id] ? eiInfo(s, alt.id) : alt, da: s.eier[alt.id] !== undefined })));
  const erstes = $derived(spalten.find((x) => x.da)?.info ?? anfang[0]);
  const mehrere = anfang.length > 1;
  let nurUnterschiede = $state(anfang.length > 1);

  /** Höhe des Eibilds (px): oben groß, im stehenden Kopf klein. */
  /** Smartphone quer: Das Bild steht neben Name und Knöpfen, der Kopf wird niedriger (ADR 0066). */
  const BILD = aufTelefon() ? 76 : mehrere ? 104 : 140;
  const BILD_KLEIN = 44;
  let kopf = $state<HTMLElement | null>(null);
  // Tastatur und Bild-ab: Nichts, was angesprungen wird, soll unter dem stehenden Kopf liegen
  $effect(() => {
    const k = kopf;
    const koerper = k?.closest<HTMLElement>('[data-schnitt]');
    if (!k || !koerper) return;
    const beob = new ResizeObserver(() => (koerper.style.scrollPaddingTop = `${Math.ceil(k.getBoundingClientRect().height) - (BILD - BILD_KLEIN)}px`));
    beob.observe(k);
    // Firefox scrollt zu einem halb verdeckten Ziel nicht von selbst
    const beiFokus = (e: FocusEvent): void => {
      const ziel = e.target as HTMLElement;
      if (!k.contains(ziel) && ziel.closest('table') && ziel.getBoundingClientRect().top < k.getBoundingClientRect().bottom) {
        ziel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    };
    koerper.addEventListener('focusin', beiFokus);
    return () => {
      beob.disconnect();
      koerper.removeEventListener('focusin', beiFokus);
    };
  });

  const schierlampe = $derived(s.geraete.includes('schierlampe'));
  const amEi = $derived(new Set<GeraetId>(erstes?.geraete ?? []));

  /** Was das Fenster zeigt, wenn ein Gerät (noch) nicht ins Ei schaut: was fehlt, in einem Satz. */
  function fehlt(g: GeraetId): string | null {
    if (amEi.has(g)) return null;
    const def = GERAETE[g];
    if (!schierlampe && s.geraete.includes(g)) return 'Schierlampe fehlt.';
    if (!schierlampe) return `${def.name} und Schierlampe fehlen.`;
    return `${def.name} fehlt.`;
  }

  interface Zeile {
    readonly name: string;
    /** Erklärung des Merkmals (Info-Zeichen). */
    readonly info?: InfoSchluessel;
    readonly zusatz?: string;
    readonly werte: readonly string[];
    /** Höchster Wert je Zeile (Potenzial): Index der Spalten mit Stern. */
    readonly beste?: readonly number[];
  }
  interface Abschnitt {
    readonly titel: string;
    readonly info?: InfoSchluessel;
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
  const wochen = (n: number): string => (n <= 0 ? 'am Wochenende' : `in ${anzahl(n, 'Woche', 'Wochen')}`);
  const KOPIEN = ['○○ fehlt', '●○ einmal', '●● reinerbig'] as const;
  const KRANK = { frei: 'frei', traeger: 'Träger', krank: 'erkrankt' } as const;

  /** Piktogramm je Gerät (vollständig über `GeraetId`, damit ein neues Gerät hier auffällt). */
  const GERAET_ZEICHEN = {
    messstand: 'waage',
    pigmentprisma: 'farbe',
    blutprobenkasten: 'herz',
    erbfolgeAbakus: 'wuerfel',
    schierlampe: 'auge',
    knochenleuchte: 'blitz',
    musterlinse: 'muster',
    skelettspiegel: 'haltung',
    elementarResonator: 'flamme',
    gemuetspendel: 'stern',
  } as const satisfies Readonly<Record<GeraetId, string>>;

  /** Genotyp-Geräte, die am Ei ihren Bereich zeigen (abgeleitet aus `GERAET_LOCI`). */
  const GEN_GERAETE = (Object.keys(GERAET_LOCI) as GeraetId[]).filter((g) => GERAETE[g].amEi && (GERAET_LOCI[g]?.length ?? 0) > 0);

  /** Wohin das Ei bei der Abgabe ginge und was sie einbringt, in Spielworten. */
  function halterBrief(eiId: string): string {
    const h = halterFuerEi(s, eiId);
    return `Geht an ${h.name} in ${h.ort}, Erlös ${formatGold(eiPreis(s, eiId))}. Du bekommst einen Brief, wenn es schlüpft.`;
  }

  /** Was aus dem Ei wurde (Kopf der Spalte, statt der Knöpfe); `null`: noch zu entscheiden. */
  function entschieden(e: EiInfo, da: boolean): string | null {
    if (!da) return abgegeben[e.id] ? `Ging an ${abgegeben[e.id]}` : 'Nicht mehr da';
    return e.zustand === 'nest' ? 'Liegt im Nest' : null;
  }

  function zustand(e: EiInfo, da: boolean): string {
    if (!da) return abgegeben[e.id] ? `an ${abgegeben[e.id]} abgegeben` : 'nicht mehr da';
    if (e.zustand === 'nest') return `im Nest bei ${e.brutmodus ? BRUT.modi[e.brutmodus].temperatur : '–'} °C, schlüpft ${e.schlupfWoche !== null ? wochen(e.schlupfWoche - s.woche) : '–'}`;
    return `in der Eierkiste, geht ${e.verfaelltWoche !== null ? wochen(e.verfaelltWoche - s.woche - 1) : 'bald'} an ${halterFuerEi(s, e.id).name}`;
  }

  const abschnitte = $derived.by((): Abschnitt[] => {
    const eier = spalten.map((x) => x.info);
    const liste: Abschnitt[] = [];
    liste.push({
      titel: 'Am Ei zu sehen', zeichen: 'ei', fehlt: null, filtern: false,
      zeilen: [
        { name: 'Zustand', info: 'eierkiste', werte: spalten.map((x) => zustand(x.info, x.da)) },
        ...(anfang.some((e) => e.zustand === 'gelagert') ? [{ name: 'Halter', info: 'halter' as const, werte: spalten.map((x) => (entschieden(x.info, x.da) === null ? halterBrief(x.id) : '–')) }] : []),
        { name: 'Schale', info: 'schale', werte: eier.map((e) => schaleText(e.aussehen)) },
        { name: 'Art', ...(eier.some((e) => e.mischung) ? { info: 'hybrid' as const } : {}), werte: eier.map((e) => (e.mischung ? `${e.art} · ${e.mischung}` : e.art)) },
      ],
    });
    liste.push({
      titel: 'Schierlampe', info: 'schierlampe', zeichen: 'auge', filtern: false,
      fehlt: schierlampe ? null : 'Schierlampe fehlt.',
      zeilen: schierlampe ? [
        { name: 'Geschlecht', werte: eier.map((e) => (!e.schierlampe ? '?' : e.schierlampe.genetischesGeschlecht === 'weiblich' ? '♀\uFE0E Weibchen' : e.schierlampe.umkehrWahrscheinlichkeit > 0 ? `♂\uFE0E Männchen – bei ${BRUT.modi[e.schierlampe.brutmodus].temperatur} °C zu ${formatAnteil(e.schierlampe.umkehrWahrscheinlichkeit)} ein Weibchen` : '♂\uFE0E Männchen')) },
        { name: 'Schlupfchance', info: 'schlupfchance', werte: eier.map((e) => (e.schierlampe ? `${formatAnteil(e.schierlampe.schlupfchance)} · Vitalität ${formatAnteil(e.schierlampe.vitalitaet)}` : '?')) },
        { name: 'Elementanlage', info: 'elementanlage', werte: eier.map((e) => e.schierlampe?.element.name ?? '?') },
        ...(eier.some((e) => e.besonderheit) ? [{ name: 'Besonderheit', werte: eier.map((e) => (e.besonderheit ? `★ ${e.besonderheit.name}: ${e.besonderheit.text}` : '–')) }] : []),
      ] : [],
    });
    const ziele = erstes?.zuchtziele ?? [];
    if (ziele.length === 0 && erstes) {
      // Mischlinge (und Arten ohne Idealstandard) haben keinen Rassestandard, also auch keine Zuchtziele.
      liste.push({
        titel: 'Zuchtziele', info: 'zuchtziel', zeichen: 'stern', filtern: false, zeilen: [], fehltZeichen: 'kreuz',
        fehlt: ohneZuchtzieleText(erstes.art, erstes.mischung),
      });
    }
    if (ziele.length) {
      liste.push({
        titel: 'Zuchtziele', info: 'zuchtziel', zeichen: 'stern', fehlt: null, filtern: true,
        zeilen: ziele.map((z, i) => ({
          name: z.name, zusatz: `Ideal: ${z.idealName}`,
          werte: eier.map((e) => {
            const k = e.zuchtziele[i]?.kopien;
            return k === null || k === undefined ? '?' : KOPIEN[Math.max(0, Math.min(2, k))]!;
          }),
        })),
      });
    }
    const eigene = spalten.map((x) => (x.da ? wunschzielStandEi(s, x.id) : null));
    const wuensche = wunschziele(s);
    if (wuensche.length > 0) {
      liste.push({
        titel: 'Eigene Zuchtziele', info: 'wunschziel', zeichen: 'stern', fehlt: null, filtern: false,
        zeilen: wuensche.map((z, i) => ({
          name: WUNSCHZIEL_ART_NAME[z.art], zusatz: wunschText(z),
          werte: eigene.map((e) => (e ? `${WUNSCHZIEL_ZEICHEN[e[i]!.stufe].zeichen} ${WUNSCHZIEL_ZEICHEN[e[i]!.stufe].text}` : '–')),
        })),
      });
    }
    for (const g of GEN_GERAETE) {
      const loci = [...new Map(eier.flatMap((e) => e.gene.filter((x) => x.geraet === g)).map((x) => [x.locus, x.name])).entries()];
      liste.push({
        titel: GERAETE[g].name, info: g, zeichen: GERAET_ZEICHEN[g], fehlt: fehlt(g), filtern: true,
        zeilen: loci.map(([locus, name]) => ({
          name,
          ...zeilenInfo(locus),
          werte: eier.map((e) => {
            const b = e.gene.find((x) => x.locus === locus);
            return b ? (b.auspraegung ? `${b.auspraegung} (${b.alleleNamen.join(' / ')})` : b.alleleNamen.join(' / ')) : '?';
          }),
        })),
      });
    }
    liste.push({
      titel: `Potenzial · ${GERAETE.knochenleuchte.name}`, info: 'potenzial', zeichen: 'blitz', fehlt: fehlt('knochenleuchte'), filtern: false,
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
      titel: `Erbkrankheiten · ${GERAETE.blutprobenkasten.name}`, info: 'erbkrankheit', zeichen: 'herz', fehlt: fehlt('blutprobenkasten'), filtern: true,
      zeilen: eier.some((e) => e.erbkrankheiten) ? ERBKRANKHEITEN.map((k) => ({ name: k.name, werte: eier.map((e) => (e.erbkrankheiten ? KRANK[e.erbkrankheiten[k.id]] : '?')) })) : [],
    });
    return liste;
  });

  /** Erklärung zu einer Gen-Zeile: verdeckte Gene (Lindwurm) bzw. die Zwischenform eines Gens (Stummelflügel). */
  function zeilenInfo(locus: LocusId): { info?: InfoSchluessel } {
    const info = spalten.map((x) => x.info.gene.find((g) => g.locus === locus)).map((g) => (g ? genZusatz(locus, g)?.info : null)).find((i) => i);
    return info ? { info } : {};
  }
  const gleich = (z: Zeile): boolean => z.werte.every((w) => w === z.werte[0]);
  const sichtbar = (a: Abschnitt): readonly Zeile[] => (nurUnterschiede && mehrere && a.filtern ? a.zeilen.filter((z) => !gleich(z)) : a.zeilen);

  /** Die Knöpfe sind weg: Der Fokus geht auf das, was dort jetzt steht; Tab führt von da zum nächsten Ei. */
  async function fokusNachEntscheidung(id: string): Promise<void> {
    await tick();
    kopf?.querySelector<HTMLElement>(`[data-ei-entschieden="${id}"]`)?.focus({ preventScroll: true });
  }

  function ausbrueten(id: string): void {
    spiel.tue((st) => bruteAus(st, id), 'Das Ei liegt jetzt im Nest.');
    void fokusNachEntscheidung(id);
  }

  function abgeben(id: string): void {
    const r = spiel.tueMit((st) => gibEiAb(st, id), (r) => `Das Ei ging an ${r.halter.name} in ${r.halter.ort}, Erlös ${formatGold(r.erloes)}.`);
    if (r) abgegeben = { ...abgegeben, [id]: `${r.halter.name} in ${r.halter.ort}` };
    void fokusNachEntscheidung(id);
  }
</script>

{#if anfang.length > 0 && erstes}
  <Fenster breite={anfang.length > 2 ? 'voll' : 'breit'} titel="{mehrere ? 'Gelege' : 'Ei'} von {rufname(erstes.mutter)} × {rufname(erstes.vater)}" untertitel="{mehrere ? `${anzahl(anfang.length, 'Ei', 'Eier')} · ` : ''}gelegt {datumText(erstes.gelegt).split(' · ')[0]}" onschliessen={schliessen}>
    {#if mehrere}
      <label class="schalter klein kopfzeile"><input type="checkbox" bind:checked={nurUnterschiede} /> <span>Nur Unterschiede zeigen</span></label>
    {/if}
    <table class="vergleich" class:drei={anfang.length > 2} style:--spalten={anfang.length} style:--namensspalte={anfang.length > 2 ? '9.5rem' : '13rem'} style:--bild="{BILD}px" style:--bild-klein="{BILD_KLEIN}px">
      <thead data-ei-kopf bind:this={kopf}>
        <tr>
          <th scope="col" class="leer"><span class="unsichtbar">Merkmal</span></th>
          {#each spalten as x, i (x.id)}
            {@const ergebnis = entschieden(x.info, x.da)}
            <th scope="col" class:gewaehlt={x.id === eiId && mehrere} aria-current={x.id === eiId && mehrere ? 'true' : undefined} data-ei-spalte={x.id}>
              <span class="ei-bild" class:weg={!x.da}><EiBild ei={x.info.aussehen} hoehe={BILD} alt="Ei {i + 1}: {schaleText(x.info.aussehen)}" /></span>
              <span class="ei-name">Ei {i + 1}</span>
              <span class="ei-entscheidung">
                {#if ergebnis !== null}
                  <span class="ei-ergebnis" tabindex="-1" data-ei-entschieden={x.id}><Piktogramm name={x.da ? 'ei' : 'person'} /> {ergebnis}</span>
                {:else}
                  <Aktionsknopf art={mehrere ? 'leise klein' : 'klein'} grund={pruefeAusbrueten(s, x.id)} onclick={() => ausbrueten(x.id)}><Piktogramm name="ei" /> Selbst ausbrüten</Aktionsknopf>
                  <Aktionsknopf art="leise klein" grund={pruefeEiAbgabe(s, x.id)} onclick={() => abgeben(x.id)}><Piktogramm name="person" /> An einen Halter</Aktionsknopf>
                {/if}
              </span>
            </th>
          {/each}
        </tr>
      </thead>
      {#each abschnitte as a (a.titel)}
        {@const zeilen = sichtbar(a)}
        <tbody>
          <tr class="abschnitt"><th scope="colgroup" colspan={anfang.length + 1}><Piktogramm name={a.zeichen} /> {a.titel}{#if a.info}<Info von={a.info} />{/if}</th></tr>
          {#if a.fehlt}
            <tr class="fehlt"><td colspan={anfang.length + 1}><Piktogramm name={a.fehltZeichen ?? 'kolben'} /> {a.fehlt}</td></tr>
          {:else if zeilen.length === 0 && a.zeilen.length > 0}
            <tr class="fehlt"><td colspan={anfang.length + 1}>Bei allen Eiern gleich.</td></tr>
          {/if}
          {#each zeilen as z (z.name)}
            <tr class:unterschied={mehrere && !gleich(z)}>
              <th scope="row">{z.name}{#if z.info}<Info von={z.info} />{/if}{#if z.zusatz}<span class="zusatz">{z.zusatz}</span>{/if}</th>
              {#each z.werte as w, i (i)}
                <td class:weg={!spalten[i]?.da} class:bester={z.beste?.includes(i)}>{#if z.beste?.includes(i)}<span class="stern" aria-label="höchster Wert">★ </span>{/if}{w}</td>
              {/each}
            </tr>
          {/each}
        </tbody>
      {/each}
    </table>
    {#snippet fuss()}
      <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'temperatur' })}><Piktogramm name="temperatur" /> Brut: {BRUT.modi[s.bruthaus.modus].kurz}</button>
      <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Ei" breite="schmal" onschliessen={schliessen}><p>Dieses Ei ist geschlüpft oder lebt bei einem Halter.</p></Fenster>
{/if}

<style>
  .kopfzeile {
    margin: 0 0 0.5rem;
  }
  .schalter {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    margin-bottom: 0.4rem;
  }
  /* Getrennte Ränder: Bei `collapse` blieben die Linien des stehenden Kopfs beim Scrollen zurück. Die Mindestbreite hält
     je Spalte einen Knopf; im schmalen Fenster scrollt der Körper samt Kopf waagrecht. */
  .vergleich {
    width: 100%;
    min-width: calc(var(--namensspalte) + var(--spalten) * 11.5rem);
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
    font-size: 0.92em;
    view-timeline: --gelege block;
    view-timeline-inset: 0px;
  }
  /* Der Kopf rückt beim Scrollen so weit nach oben hinaus, wie das Bild kleiner wird (`ei-schrumpfen`), und bleibt dann
     stehen. Seine Höhe ändert sich dabei nicht, der Inhalt darunter springt also nicht. Browser ohne Animation am
     Bildlauf schneiden das Bild stattdessen oben ab. Der Innenabstand des Fensterkörpers (0.75rem) zählt mit. */
  .vergleich thead {
    position: sticky;
    z-index: 3;
    top: calc(var(--bild-klein) - var(--bild) - 0.75rem);
    background: var(--papier);
  }
  .vergleich thead th.leer {
    width: var(--namensspalte);
  }
  .vergleich thead th {
    vertical-align: top;
    text-align: center;
    padding: 0 0.2rem 0.3rem;
    border-bottom: 2px solid rgb(110 80 40 / 0.35);
  }
  .vergleich thead th.gewaehlt {
    background: rgb(248 232 190 / 0.55);
    border-radius: 8px 8px 0 0;
  }
  .ei-bild {
    display: block;
    height: var(--bild);
    transform-origin: bottom;
    animation: ei-schrumpfen linear both;
    animation-timeline: --gelege;
    animation-range: exit-crossing 0% exit-crossing calc(var(--bild) - var(--bild-klein));
  }
  @keyframes ei-schrumpfen {
    to { transform: scale(calc(var(--bild-klein) / var(--bild))); }
  }
  .ei-entscheidung {
    container-type: inline-size;
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem;
    align-items: center;
    justify-content: center;
    min-height: 2.2rem;
  }
  /* Drei Eier bei großer Schrift: ohne Zeichen passen beide Knöpfe nebeneinander, der stehende Kopf bleibt flach */
  @container (max-width: 19rem) {
    .ei-entscheidung :global(.knopf) {
      padding-inline: 0;
    }
    .ei-entscheidung :global(.knopf svg) {
      display: none;
    }
  }
  .ei-ergebnis {
    font-weight: 400;
  }
  .ei-ergebnis :global(svg) {
    vertical-align: -0.2em;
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
  .vergleich tbody th[scope='row'] {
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
  /* Smartphone quer (ADR 0066) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .vergleich:not(.drei) .ei-bild {
      float: left;
      margin-right: 0.5rem;
    }
  }
</style>
