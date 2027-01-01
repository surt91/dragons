<!--
  Einlage des Trophäenzimmers (ADR 0026): Stücke und Erinnerungen direkt im Raum umstellen. Das Raumbild zeigt keine
  leeren Plätze; freie Plätze erscheinen hier nur
  - beim Zeigen: auf einen freien Platz (Hover) oder auf ein Möbel (dann alle seine freien Plätze, auch mit dem Fokus
    der Tastatur über die Liste „Dinge im Raum“),
  - beim Ziehen und solange ein Stück gewählt ist: alle möglichen Plätze (aus dem Kern), der Platz unter dem Zeiger
    mit dem Umriss des Stücks.
  Wege (Maus, Finger, Stift; Zeigerereignisse, lib/ziehen.ts):
  - Ein Stück im Schrank, in der Vitrine oder auf einem Ehrenplatz ziehen und an einem möglichen Platz, auf der Truhe
    oder in der Leiste der Truhe ablegen; eine Erinnerung von Rahmen zu Rahmen oder auf den Schubladenschrank ziehen.
  - Antippen und Antippen: ein Stück antippen (gewählt; die Leiste der Truhe geht auf), dann einen Platz antippen.
  - Einen freien Platz antippen: Die passende Leiste geht auf (Truhe bzw. Schubladenschrank); ein Stück darin antippen
    stellt bzw. hängt es dorthin.
  - Truhe bzw. Schubladenschrank anklicken öffnet ihre Leiste am rechten Rand (sie verdeckt den Raum nicht; der Blick
    lässt sich daneben weiter schieben); aus ihr zieht man Stücke in den Raum.
  All das nur im Modus „Umräumen“ (Schalter oben links, Spieltest 2, Nr. 25). Sonst ist ein Klick auf ein Stück eine
  Frage: Es öffnet sich groß mit seiner Geschichte (Fenster `stueck`), eine Erinnerung ebenso; Plätze, Leisten und
  Ziehen gibt es dann nicht.
  Die Tastatur geht über die Liste „Dinge im Raum“ der Bühne in die Fenster (Einräumen, Truhe, Schubladenschrank).
  Haken: `data-tz-einlage` (mit `data-tz-modus`: ansehen | umraeumen), `data-tz-bearbeiten` (Schalter), `data-ablage` (lib/trophaeenzimmer.ts `ablageText`) mit `data-frei`, `data-moeglich`,
  `data-sichtbar`, `data-ziel`; `data-griff` (Schlüssel) mit `data-gewaehlt`; `data-tz-leiste` (Art) mit `data-eintrag`
  (Schlüssel) und `data-passt`; `data-tz-ziehbild`.
-->
<script lang="ts">
  import {
    type AusstellstueckInfo, type ErinnerungInfo, type Rasterlage, moeglicheLagen, trophaeenzimmer,
  } from '@drachen/kern';
  import type { EinlageProps } from '../einlagen.ts';
  import ErinnerungBild from '../../lib/komponenten/ErinnerungBild.svelte';
  import StueckBild from '../../lib/komponenten/StueckBild.svelte';
  import { oberflaeche } from '../../lib/oberflaeche.svelte.ts';
  import { spiel } from '../../lib/spiel.svelte.ts';
  import {
    type Ablage, type Quelle, RASTER, type Raster, ablageAus, ablageText, bedeckteFelder, gleicheAblage, gleicheLage, lageFuerFeld,
    legeAb, moeglicheAblagen, pruefeAblage, quelleInfo,
  } from '../../lib/trophaeenzimmer.ts';
  import { ziehbar } from '../../lib/ziehen.ts';
  import { PODEST, WANDPLATZ, feldRechteck } from '../../raeume/daten/trophaeenzimmer.ts';
  import { polygonRahmen } from '../../raeume/geometrie.ts';
  import { LEISTE_MASSSTAB, stueckMass, stueckText } from '../../raeume/trophaeen.ts';
  import { rahmenGroesse, salonPlaetze, stueckFuss } from '../../raeume/trophaeenzimmer.ts';

  let { szene, blick, sicht, aktiv }: EinlageProps = $props();

  type Leiste = 'truhe' | 'schubladenschrank';
  const LEISTE_TITEL = { truhe: 'Truhe', schubladenschrank: 'Schubladenschrank' } as const satisfies Record<Leiste, string>;
  const LEISTE_ZURUECK = { truhe: 'In die Truhe legen', schubladenschrank: 'Abnehmen' } as const satisfies Record<Leiste, string>;
  const LEISTE_LEER = { truhe: 'Die Truhe ist leer.', schubladenschrank: 'Die Schubladen sind leer.' } as const satisfies Record<Leiste, string>;

  /** Die Leiste, aus der etwas an diese Ablage kommt bzw. in die etwas von dort zurückgeht. */
  function leisteFuer(a: Ablage): Leiste {
    switch (a.art) {
      case 'raster': case 'ehrenplatz': case 'wandplatz': case 'truhe': return 'truhe';
      case 'rahmen': case 'schubladenschrank': return 'schubladenschrank';
      default: return a satisfies never;
    }
  }

  /** Einträge einer Leiste: was in der Truhe bzw. im Schubladenschrank liegt. */
  type Eintrag =
    | { readonly quelle: Quelle; readonly art: 'stueck'; readonly stueck: AusstellstueckInfo }
    | { readonly quelle: Quelle; readonly art: 'erinnerung'; readonly erinnerung: ErinnerungInfo };
  function eintraege(art: Leiste): Eintrag[] {
    switch (art) {
      case 'truhe': return z.truhe.map((x) => ({ quelle: { art: 'stueck', schluessel: x.schluessel }, art: 'stueck', stueck: x }));
      case 'schubladenschrank': return z.schubladenschrank.map((e) => ({ quelle: { art: 'erinnerung', schluessel: e.schluessel }, art: 'erinnerung', erinnerung: e }));
      default: return art satisfies never;
    }
  }
  /** Breite der Leiste am rechten Rand (Bühnenpixel). */
  const LEISTE_BREITE = 340;

  const s = $derived(spiel.stand);
  const z = $derived(trophaeenzimmer(s));
  const v = $derived(szene.variante);

  /** Modus „Umräumen“: nur dann lassen sich Stücke wählen, ziehen und ablegen; sonst zeigt ein Klick das Stück. */
  let bearbeiten = $state(false);
  /** Gewähltes Stück bzw. gewählte Erinnerung (Antippen, Ziehen). */
  let gewaehlt = $state<Quelle | null>(null);
  /** Laufendes Ziehen: Lage des Zeigers in Bühnenpixeln des Ausschnitts. */
  let ziehen = $state<{ x: number; y: number } | null>(null);
  /** Ablage unter dem Zeiger beim Ziehen (schon zur möglichen Lage aufgelöst). */
  let unter = $state<Ablage | null>(null);
  let leiste = $state<Leiste | null>(null);
  /** Freier Platz, den der Spieler angetippt hat: Ein Stück aus der Leiste kommt dorthin. */
  let ziel = $state<Ablage | null>(null);
  let wurzel = $state<HTMLElement | null>(null);

  const moeglich = $derived(gewaehlt ? moeglicheAblagen(s, gewaehlt) : []);
  const gewaehltInfo = $derived(gewaehlt ? quelleInfo(s, gewaehlt) : null);
  /** Hält das Spiel die Wahl nicht mehr (Stück weg), endet sie. */
  $effect(() => {
    if (gewaehlt && !gewaehltInfo) gewaehlt = null;
  });

  // ------------------------------------------------------------------ Plätze

  interface Platz {
    readonly ablage: Ablage;
    readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number;
    /** Hotspot der Szene, bei dessen Zeigen der freie Platz erscheint. */
    readonly moebel: string;
    readonly frei: boolean;
  }

  function stueckAuf(moebel: Raster, l: Rasterlage): AusstellstueckInfo | undefined {
    return z[moebel].stuecke.find((x) => x.ort?.ort === moebel && bedeckteFelder(x.ort.lage, x.groesse).some((f) => gleicheLage(f, l)));
  }

  const plaetze = $derived.by((): Platz[] => {
    const liste: Platz[] = [];
    for (const moebel of RASTER) {
      const a = v.anker[moebel];
      if (!a) continue;
      const mass = z[moebel].mass;
      for (let zeile = 0; zeile < mass.zeilen; zeile++) {
        for (let spalte = 0; spalte < mass.spalten; spalte++) {
          const lage = { spalte, zeile };
          const r = feldRechteck(moebel, mass, a, lage, { breite: 1, hoehe: 1 });
          liste.push({ ablage: { art: 'raster', moebel, lage }, ...r, moebel, frei: !stueckAuf(moebel, lage) });
        }
      }
    }
    z.ehrenplaetze.forEach((st, platz) => {
      const a = v.anker[`ehrenplatz-${platz + 1}`];
      if (!a) return;
      const b = PODEST.breite + 30;
      liste.push({ ablage: { art: 'ehrenplatz', platz }, x0: a.x - b / 2, x1: a.x + b / 2, y0: a.y - 250, y1: a.y + 16, moebel: `ehrenplatz-${platz + 1}`, frei: st === null });
    });
    z.wandplaetze.forEach((st, platz) => {
      const a = v.anker[`wandplatz-${platz + 1}`];
      if (!a) return;
      liste.push({
        ablage: { art: 'wandplatz', platz },
        x0: a.x - WANDPLATZ.breite / 2, x1: a.x + WANDPLATZ.breite / 2, y0: a.y - WANDPLATZ.hoehe, y1: a.y,
        moebel: `wandplatz-${platz + 1}`, frei: st === null,
      });
    });
    const salon = salonPlaetze(v, z.rahmen);
    z.rahmen.forEach((e, platz) => {
      const p = salon.get(platz);
      if (!p) return;
      liste.push({ ablage: { art: 'rahmen', platz }, x0: p.x - p.b / 2, x1: p.x + p.b / 2, y0: p.y - p.h, y1: p.y, moebel: 'schubladenschrank', frei: e === null });
    });
    return liste;
  });

  /** Lager im Raum: Truhe und Schubladenschrank (Ablage und Klick öffnet ihre Leiste). */
  const lager = $derived(
    (['truhe', 'schubladenschrank'] as const).flatMap((art) => {
      const f = v.flaechen[art];
      return f ? [{ art, ...polygonRahmen(f) }] : [];
    }),
  );

  // ------------------------------------------------------------------ Griffe

  interface Griff {
    readonly quelle: Quelle;
    readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number;
    readonly text: string;
  }

  const griffe = $derived.by((): Griff[] => {
    const liste: Griff[] = [];
    for (const st of [...z.pokalschrank.stuecke, ...z.vitrine.stuecke, ...z.ehrenplaetze.flatMap((x) => (x ? [x] : [])), ...z.wandplaetze.flatMap((x) => (x ? [x] : []))]) {
      const f = stueckFuss(v, z, st);
      if (!f) continue;
      const m = stueckMass(st);
      const b = Math.max(m.b, 44), h = Math.max(m.h, 44);
      liste.push({ quelle: { art: 'stueck', schluessel: st.schluessel }, x0: f.x - b / 2, x1: f.x + b / 2, y0: f.y - h, y1: f.y + 4, text: stueckText(st) });
    }
    const salon = salonPlaetze(v, z.rahmen);
    z.rahmen.forEach((e, platz) => {
      const p = salon.get(platz);
      if (!e || !p) return;
      liste.push({ quelle: { art: 'erinnerung', schluessel: e.schluessel }, x0: p.x - p.b / 2, x1: p.x + p.b / 2, y0: p.y - p.h, y1: p.y, text: `${e.artName}: ${e.titel}` });
    });
    return liste;
  });

  // ------------------------------------------------------------------ Sichtbarkeit

  const gleicheQuelle = (a: Quelle | null, b: Quelle | null): boolean => a !== null && b !== null && a.art === b.art && a.schluessel === b.schluessel;

  /** Ob eine Ablage zu den möglichen der Wahl gehört; ein Rasterfeld, wenn eine mögliche Lage es bedeckt. */
  function istMoeglich(a: Ablage): boolean {
    if (a.art !== 'raster') return moeglich.some((m) => gleicheAblage(m, a));
    const g = gewaehltInfo?.art === 'stueck' ? gewaehltInfo.info.groesse : { breite: 1, hoehe: 1 };
    return moeglich.some((m) => m.art === 'raster' && m.moebel === a.moebel && bedeckteFelder(m.lage, g).some((f) => gleicheLage(f, a.lage)));
  }

  /** Felder, die das gewählte Stück an der Ablage unter dem Zeiger bedecken würde (Umriss). */
  const umriss = $derived.by((): Ablage[] => {
    if (!unter || unter.art !== 'raster' || gewaehltInfo?.art !== 'stueck') return unter ? [unter] : [];
    const { moebel } = unter;
    return bedeckteFelder(unter.lage, gewaehltInfo.info.groesse).map((lage) => ({ art: 'raster', moebel, lage }));
  });

  function sichtbar(p: Platz): boolean {
    if (gewaehlt) return istMoeglich(p.ablage);
    return p.frei && aktiv?.art === 'flaeche' && aktiv.id === p.moebel;
  }

  // ------------------------------------------------------------------ Handeln

  /** Löst eine Ablage auf: ein Rasterfeld zur möglichen Lage des Stücks, die es bedeckt. */
  function aufgeloest(q: Quelle, a: Ablage): Ablage {
    if (a.art !== 'raster') return a;
    const x = quelleInfo(s, q);
    if (x?.art !== 'stueck') return a;
    return { ...a, lage: lageFuerFeld(moeglicheLagen(s, x.info.stueck, a.moebel), a.lage, x.info.groesse) };
  }

  function lege(q: Quelle, roh: Ablage): void {
    const a = aufgeloest(q, roh);
    const grund = pruefeAblage(s, q, a);
    if (grund) {
      oberflaeche.status = grund;
      return;
    }
    if (spiel.tue((st) => legeAb(st, q, a))) {
      gewaehlt = null;
      ziel = null;
      oberflaeche.status = null;
    }
  }

  function waehle(q: Quelle | null): void {
    gewaehlt = gleicheQuelle(gewaehlt, q) ? null : q;
    ziel = null;
    // gewählt: die passende Leiste geht auf (dorthin zurücklegen)
    if (gewaehlt) leiste = leisteFuer(gewaehlt.art === 'stueck' ? { art: 'truhe' } : { art: 'schubladenschrank' });
  }

  function platzKlick(e: MouseEvent, p: Platz): void {
    e.stopPropagation();
    if (gewaehlt) {
      lege(gewaehlt, p.ablage);
      return;
    }
    ziel = p.ablage;
    leiste = leisteFuer(p.ablage);
  }

  function lagerKlick(e: MouseEvent, art: Leiste): void {
    e.stopPropagation();
    if (gewaehlt && pruefeAblage(s, gewaehlt, { art }) === null) {
      lege(gewaehlt, { art });
      return;
    }
    leiste = leiste === art ? null : art;
    ziel = null;
  }

  function eintragKlick(q: Quelle): void {
    if (ziel) {
      lege(q, ziel);
      return;
    }
    waehle(q);
  }

  /** Lage in Bühnenpixeln des Ausschnitts zu Bildschirmkoordinaten. */
  function lokal(cx: number, cy: number): { x: number; y: number } {
    const r = wurzel?.getBoundingClientRect();
    if (!r || !r.width) return { x: cx, y: cy };
    const m = r.width / sicht;
    return { x: (cx - r.left) / m, y: (cy - r.top) / m };
  }

  function schalteBearbeiten(): void {
    bearbeiten = !bearbeiten;
    gewaehlt = null;
    leiste = null;
    ziel = null;
    oberflaeche.status = null;
  }

  /** Klick auf ein Stück oder eine Erinnerung: im Modus „Umräumen“ wählen, sonst groß ansehen. */
  function griffKlick(e: MouseEvent, q: Quelle): void {
    e.stopPropagation();
    if (bearbeiten && !(q.art === 'erinnerung' && !gewaehlt)) {
      waehle(q);
      return;
    }
    switch (q.art) {
      case 'stueck': oberflaeche.oeffne({ art: 'stueck', schluessel: q.schluessel }); break;
      case 'erinnerung': oberflaeche.oeffne({ art: 'erinnerung', platz: z.rahmen.findIndex((r) => r?.schluessel === q.schluessel) }); break;
      default: q satisfies never;
    }
  }

  function ziehOptionen(q: Quelle) {
    return {
      aktiv: bearbeiten,
      beginn: (cx: number, cy: number) => {
        gewaehlt = q;
        ziel = null;
        ziehen = lokal(cx, cy);
      },
      bewegung: (cx: number, cy: number, el: HTMLElement | null) => {
        ziehen = lokal(cx, cy);
        const roh = ablageAus(el?.dataset['ablage']);
        unter = roh ? aufgeloest(q, roh) : null;
        const grund = unter ? pruefeAblage(s, q, unter) : null;
        oberflaeche.status = unter ? (grund ?? 'Hier ablegen') : null;
      },
      ende: (el: HTMLElement | null) => {
        const roh = ablageAus(el?.dataset['ablage']);
        ziehen = null;
        unter = null;
        if (roh) lege(q, roh);
        else gewaehlt = null;
      },
    };
  }

  function taste(e: KeyboardEvent): void {
    if (e.key !== 'Escape' || oberflaeche.oben || (!gewaehlt && !leiste)) return;
    e.preventDefault();
    e.stopPropagation();
    if (gewaehlt) gewaehlt = null;
    else leiste = null;
    ziel = null;
  }

  const zielPasst = (q: Quelle): boolean => !ziel || pruefeAblage(s, q, aufgeloest(q, ziel)) === null;
  const ziehStueck = $derived(gewaehltInfo);
</script>

<svelte:window onkeydowncapture={taste} />

<div class="tz-einlage" data-tz-einlage data-tz-modus={bearbeiten ? 'umraeumen' : 'ansehen'} bind:this={wurzel} class:tz-waehlt={gewaehlt !== null} class:tz-bearbeiten={bearbeiten}>
  <div class="tz-welt" style:width="{szene.breite}px" style:transform="translateX({-blick}px)">
    {#if bearbeiten}
    {#each plaetze as p (ablageText(p.ablage))}
      {@const sicht_ = sichtbar(p)}
      {@const hier = umriss.some((u) => gleicheAblage(u, p.ablage)) || gleicheAblage(ziel, p.ablage)}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Tastatur: Liste „Dinge im Raum“) -->
      <div
        class="tz-platz tz-{p.ablage.art}"
        class:tz-frei={p.frei}
        class:tz-oben={gewaehlt !== null && istMoeglich(p.ablage)}
        class:tz-sichtbar={sicht_}
        class:tz-ziel={hier}
        style:left="{p.x0}px"
        style:top="{p.y0}px"
        style:width="{p.x1 - p.x0}px"
        style:height="{p.y1 - p.y0}px"
        data-ablage={ablageText(p.ablage)}
        data-frei={p.frei ? '' : undefined}
        data-moeglich={gewaehlt && istMoeglich(p.ablage) ? '' : undefined}
        data-sichtbar={sicht_ ? '' : undefined}
        data-ziel={hier ? '' : undefined}
        onclick={(e) => platzKlick(e, p)}
        onpointerenter={() => {
          if (!ziehen && p.frei) oberflaeche.status = gewaehlt ? (pruefeAblage(s, gewaehlt, aufgeloest(gewaehlt, p.ablage)) ?? 'Hierher stellen') : 'Freier Platz';
        }}
      ></div>
    {/each}
    {#each lager as l (l.art)}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Tastatur: Liste „Dinge im Raum“) -->
      <div
        class="tz-lager"
        class:tz-ziel={unter?.art === l.art}
        style:left="{l.x0}px"
        style:top="{l.y0}px"
        style:width="{l.x1 - l.x0}px"
        style:height="{l.y1 - l.y0}px"
        data-ablage={l.art}
        onclick={(e) => lagerKlick(e, l.art)}
      ></div>
    {/each}
    {/if}
    {#each griffe as g (`${g.quelle.art}:${g.quelle.schluessel}`)}
      {@const an = gleicheQuelle(gewaehlt, g.quelle)}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Tastatur: Liste „Dinge im Raum“) -->
      <div
        class="tz-griff"
        class:tz-gewaehlt={an}
        style:left="{g.x0}px"
        style:top="{g.y0}px"
        style:width="{g.x1 - g.x0}px"
        style:height="{g.y1 - g.y0}px"
        data-griff={g.quelle.schluessel}
        data-kein-wischen={bearbeiten ? '' : undefined}
        data-gewaehlt={an ? '' : undefined}
        use:ziehbar={ziehOptionen(g.quelle)}
        onclick={(e) => griffKlick(e, g.quelle)}
      ></div>
    {/each}
  </div>

  <button type="button" class="knopf umschalter klein tz-schalter" aria-pressed={bearbeiten} data-tz-bearbeiten data-kein-rand onclick={schalteBearbeiten}>Umräumen</button>

  {#if bearbeiten && leiste}
    {@const art = leiste}
    <aside class="tz-leiste" style:width="{LEISTE_BREITE}px" data-tz-leiste={art} data-ablage={art} data-kein-rand aria-label={LEISTE_TITEL[art]}>
      <header class="tz-leiste-kopf">
        <h2>{LEISTE_TITEL[art]}</h2>
        <button type="button" class="knopf leise klein" onclick={() => oberflaeche.oeffne({ art })}>Liste</button>
        <button type="button" class="knopf leise klein" aria-label="Leiste schließen" onclick={() => { leiste = null; ziel = null; gewaehlt = null; }}>×</button>
      </header>
      {#if gewaehlt && pruefeAblage(s, gewaehlt, { art }) === null}
        <button type="button" class="knopf leise klein tz-zuruecklegen" onclick={() => gewaehlt && lege(gewaehlt, { art })}>
          {LEISTE_ZURUECK[art]}
        </button>
      {/if}
      {#if ziel}
        <p class="tz-hinweis">Wähle, was dorthin soll.</p>
      {/if}
      <ul class="tz-leiste-liste" data-tz-liste>
        {#each eintraege(art) as x (x.quelle.schluessel)}
          {@render eintrag(x)}
        {:else}
          <li class="tz-hinweis">{LEISTE_LEER[art]}</li>
        {/each}
      </ul>
    </aside>
  {/if}

  {#if ziehen && ziehStueck}
    <div class="tz-ziehbild" data-tz-ziehbild style:left="{ziehen.x}px" style:top="{ziehen.y}px" aria-hidden="true">
      {#if ziehStueck.art === 'stueck'}
        <StueckBild stueck={ziehStueck.info} massstab={1} />
      {:else}
        <ErinnerungBild erinnerung={ziehStueck.info} breite={rahmenGroesse().b} />
      {/if}
    </div>
  {/if}
</div>

{#snippet eintrag(x: Eintrag)}
  {@const passt = zielPasst(x.quelle)}
  {@const an = gleicheQuelle(gewaehlt, x.quelle)}
  <li>
    <button
      type="button"
      class="tz-eintrag"
      class:tz-gewaehlt={an}
      data-eintrag={x.quelle.schluessel}
      data-passt={passt ? 'ja' : 'nein'}
      aria-pressed={an}
      use:ziehbar={ziehOptionen(x.quelle)}
      onclick={() => eintragKlick(x.quelle)}
    >
      {#if x.art === 'stueck'}
        <StueckBild stueck={x.stueck} massstab={LEISTE_MASSSTAB} />
        <span class="tz-eintrag-name">{stueckText(x.stueck)}</span>
      {:else}
        <ErinnerungBild erinnerung={x.erinnerung} breite={64} />
        <span class="tz-eintrag-name">{x.erinnerung.gedenktafel ? 'Gedenktafel · ' : ''}{x.erinnerung.titel}</span>
      {/if}
    </button>
  </li>
{/snippet}

<style>
  .tz-einlage {
    position: absolute;
    inset: 0;
    z-index: 5;
    overflow: hidden;
    pointer-events: none;
    font-family: var(--schrift-text);
  }
  .tz-welt {
    position: absolute;
    inset: 0 auto 0 0;
  }
  .tz-platz,
  .tz-lager,
  .tz-griff {
    position: absolute;
    pointer-events: auto;
    box-sizing: border-box;
  }
  .tz-griff {
    z-index: 2;
    cursor: var(--zeiger-ansehen);
  }
  .tz-bearbeiten .tz-griff {
    touch-action: none;
    cursor: var(--zeiger-benutzen);
  }
  .tz-schalter {
    position: absolute;
    top: 76px;
    left: 64px;
    pointer-events: auto;
  }
  /* nie unter der Lesegrenze der Bühne (Buehne.svelte) */
  .knopf.tz-schalter,
  .knopf.tz-zuruecklegen {
    font-size: max(0.94em, var(--schrift-mindestens, 0px));
  }
  .tz-schalter[aria-pressed='true'] {
    box-shadow: 0 0 0 3px var(--gold);
  }
  .tz-platz {
    z-index: 1;
    border-radius: 6px;
    cursor: var(--zeiger-benutzen);
  }
  /* belegte Plätze sind nur beim Ziehen Ziel (dann unter den Griffen); freie zeigen sich beim Zeigen */
  .tz-platz:not(.tz-frei):not(.tz-oben) {
    pointer-events: none;
  }
  .tz-waehlt .tz-platz.tz-oben {
    z-index: 3;
  }
  .tz-platz.tz-frei:hover,
  .tz-platz.tz-sichtbar {
    background: var(--platz-moeglich);
    box-shadow: inset 0 0 0 2px var(--platz-moeglich-rand);
  }
  .tz-platz.tz-ziel {
    background: var(--platz-vorschau);
    box-shadow: inset 0 0 0 3px var(--platz-moeglich-rand);
  }
  /* Ehrenplatz: ein Lichtschein auf dem Podest; Rahmenplatz: ein gestrichelter Rahmen */
  .tz-platz.tz-ehrenplatz {
    background: none !important;
    box-shadow: none !important;
  }
  .tz-platz.tz-ehrenplatz.tz-frei:hover::after,
  .tz-platz.tz-ehrenplatz.tz-sichtbar::after,
  .tz-platz.tz-ehrenplatz.tz-ziel::after {
    content: '';
    position: absolute;
    left: 15%;
    right: 15%;
    bottom: 0;
    height: 34px;
    border-radius: 50%;
    background: var(--platz-vorschau);
    box-shadow: 0 0 18px 6px var(--platz-moeglich-rand);
  }
  .tz-platz.tz-rahmen.tz-frei:hover,
  .tz-platz.tz-rahmen.tz-sichtbar,
  .tz-platz.tz-rahmen.tz-ziel,
  .tz-platz.tz-wandplatz.tz-frei:hover,
  .tz-platz.tz-wandplatz.tz-sichtbar,
  .tz-platz.tz-wandplatz.tz-ziel {
    box-shadow: none;
    outline: 3px dashed var(--platz-moeglich-rand);
    outline-offset: -6px;
  }
  .tz-lager {
    z-index: 1;
    cursor: var(--zeiger-benutzen);
  }
  .tz-lager.tz-ziel {
    background: var(--platz-moeglich);
    box-shadow: inset 0 0 0 3px var(--platz-moeglich-rand);
  }
  .tz-griff.tz-gewaehlt {
    border-radius: 8px;
    box-shadow: 0 0 0 3px var(--gold), 0 0 16px 4px var(--platz-moeglich-rand);
  }
  /* die offene Leiste deckt das Pfeilschild nicht ganz: solange weg damit */
  :global(.raumbuehne:has([data-tz-leiste]) > .buehne-pfeil.rechts) {
    visibility: hidden;
  }
  .tz-leiste {
    position: absolute;
    top: 76px;
    right: 14px;
    bottom: 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    pointer-events: auto;
    border: 10px solid transparent;
    border-image: var(--etikett-hell) 62 fill / 10px stretch;
    filter: var(--schatten-etikett);
    color: var(--tinte);
    /* rem: folgt der Einstellung „große Schrift“ (die Bühne skaliert als Ganzes dazu) */
    font-size: 1.35rem;
  }
  .tz-leiste-kopf {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .tz-leiste-kopf h2 {
    flex: 1 1 100%;
    margin: 0;
    font: 400 1.6rem/1.1 var(--schrift-titel);
  }
  .tz-leiste-liste {
    flex: 1;
    overflow-y: auto;
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    align-content: start;
    gap: 6px;
  }
  .tz-eintrag {
    display: flex;
    align-items: flex-end;
    gap: 10px;
    width: 100%;
    padding: 6px;
    border: 2px solid transparent;
    border-radius: 6px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    touch-action: none;
    cursor: var(--zeiger-benutzen);
  }
  .tz-eintrag:hover {
    background: var(--wasch);
  }
  .tz-eintrag[data-passt='nein'] {
    opacity: 0.45;
  }
  .tz-eintrag.tz-gewaehlt {
    border-color: var(--gold);
    background: var(--platz-moeglich);
  }
  .tz-eintrag-name {
    flex: 1;
    align-self: center;
    line-height: 1.2;
  }
  .tz-hinweis {
    margin: 0;
    font-style: italic;
    color: var(--tinte-leise);
  }
  .tz-zuruecklegen {
    align-self: stretch;
  }
  .tz-ziehbild {
    position: absolute;
    z-index: 10;
    transform: translate(-50%, -85%);
    pointer-events: none;
    opacity: 0.9;
    filter: drop-shadow(0 8px 8px rgb(0 0 0 / 0.4));
  }
</style>
