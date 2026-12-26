<!--
  Steckbrief (Boxansicht, Namensschild, Porträt) als Buch: Reiter Steckbrief (Werte, Wesen, Bindung, Eigenheiten,
  Vorlieben, Zustand, Verkauf, Vermittlung an einen Halter, Ruhestand), Lebensbuch, Gene und Abstammung (mit Weg ins
  Zuchtbuch). Zeigt nur, was der Spieler sehen kann (`sichtbareInfo`).
-->
<script module lang="ts">
  import type { WerteVergleich } from '../lib/texte.ts';
  /** Gewählte Sicht auf die Werte; bleibt beim Wechsel zwischen Drachen erhalten. */
  let werteSicht = $state<'werte' | WerteVergleich>('werte');
</script>

<script lang="ts">
  import {
    bestleistungen, type EhrengastBedingung, type EhrengastSchritt, ehrengastWeg, ehrentitel, laufbahn, lehrauftraege, startAusgangText, trainingsplatz, trainingsstand, DISZIPLIN_NAMEN, TRAINING,
    BESCHAEFTIGUNGEN, ERBKRANKHEITEN, FUTTER, LEISTUNGSATTRIBUTE, type BeinameId, type HortQuelle, type LocusId, pruefeBeinameWahl, pruefeRuhestand,
    pruefeVermittlung, pruefeVerkauf, schickeInRuhestand, schonungsGrund, unterwegs, sichtbareInfo, technikInfo, veranstaltung, verkaufeDrache, verkaufspreis, verkaufsRuf, vermittleDrache, vermittlungspreis,
    waehleBeiname, zuchtnotizbuch,
    wunschzielStand,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import WertZeile from '../lib/komponenten/WertZeile.svelte';
  import TrainingsListe from '../lib/komponenten/TrainingsListe.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Register from '../lib/komponenten/Register.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { gibtBild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import Wunschzielmarke from '../lib/komponenten/Wunschzielmarke.svelte';
  import ArtAngabe from '../lib/komponenten/ArtAngabe.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import type { SteckbriefReiter } from '../lib/fenster.ts';
  import { genZusatz } from '../lib/katalog.ts';
  import {
    alterText, attributName, bestleistungOrt, bestleistungText, datumText, formatAnteil, formatEins, formatGold, genotypText, rufText, verkauftText, geschlechtText, geschlechtZeichen, krankheitName,
    locusName, phaseName, quelleText, traegerText, zertifikatText,
  } from '../lib/texte.ts';

  interface Props {
    drachenId: string;
    reiter?: SteckbriefReiter;
    schliessen: () => void;
  }

  let { drachenId, reiter: start = 'steckbrief', schliessen }: Props = $props();
  let reiter = $state<SteckbriefReiter>('steckbrief');
  $effect.pre(() => {
    reiter = start;
  });

  const s = $derived(spiel.stand);
  /** Titel, die der Drache heute trägt (Meister bis zur nächsten Meisterschaft derselben Disziplin und Liga, Champion), der wichtigste zuerst (Spieltest 2, Nr. 20). */
  const titel = $derived(ehrentitel(s, drachenId));
  const info = $derived(s.drachen[drachenId] ? sichtbareInfo(s, drachenId, zuchtnotizbuch(s)) : undefined);
  /** Frühere (abgelaufene) Titel aus `d.titel`, die nicht mehr aktiv in `ehrentitel` stehen (Spieltest 2, Nr. 20). */
  const fruehereTitel = $derived(info ? info.titel.filter((t) => !titel.includes(t)) : []);
  /** Begonnene und gelernte Techniken mit den Übungstagen des Kerns (mit Mentor weniger). */
  const techniken = $derived(info ? technikInfo(s, drachenId).filter((t) => t.aktiv) : []);
  const imStall = $derived(info?.status === 'stall');
  /** Training dieses Drachen (ADR 0039), nur im Stall; Lehrauftrag eines Coaches, falls einer läuft. */
  const training = $derived(trainingsstand(s).filter((z) => z.drachenId === drachenId));
  const lauf = $derived(laufbahn(s, drachenId));
  /** Weg zur Einladung als Ehrengast der Königlichen Liga (ADR 0047). */
  const ehrengast = $derived(s.drachen[drachenId] ? ehrengastWeg(s, s.drachen[drachenId]!) : null);
  const EHRENGAST_SCHRITT = {
    seelenband: () => 'Seelenband erreicht',
    hort: (x: EhrengastSchritt) => `${x.ist} von ${x.soll} Stücken im Hort`,
    starts: (x: EhrengastSchritt) => `${x.ist} von ${x.soll} Starts`,
    erfolg: (x: EhrengastSchritt) => (x.erfuellt ? 'Siege oder Meisterschaft ab der Regionalliga' : `${x.ist} von ${x.soll} Siegen ab der Regionalliga, oder eine Meisterschaft`),
  } as const satisfies Record<EhrengastBedingung, (x: EhrengastSchritt) => string>;
  const besten = $derived(bestleistungen(s, drachenId));
  const lehrauftrag = $derived(lehrauftraege(s).find((a) => a.drachenId === drachenId) ?? null);
  /** Attribute, die das gewählte Training hebt, stärkstes Gewicht zuerst. */
  const trainiert = $derived.by(() => {
    const x = training[0]?.disziplin;
    if (!x) return [];
    const attribute = (Object.entries(TRAINING[x].attribute) as [(typeof ATTR)[number], number][]).sort((a, b) => b[1] - a[1]).map(([a]) => a);
    return TRAINING[x].praesentation > 0 ? ['praesentation' as const, ...attribute] : attribute;
  });
  /** Auf Expedition: wohin und bis wann (der Kern sperrt Zuwendung, Verkauf, Vermittlung, Ruhestand). */
  const fort = $derived(unterwegs(s).find((x) => x.drachenId === drachenId) ?? null);
  /** Nach einer Blessur geschont (der Kern sperrt Start, Training und Expedition). */
  const schonung = $derived(schonungsGrund(s, drachenId));
  const genotypen = $derived(info ? (Object.entries(info.genotyp) as [LocusId, (typeof info.genotyp)[string]][]) : []);
  let verkaufFragen = $state(false);
  let vermittelnFragen = $state(false);
  /** Lebt im Gestüt (Stall, Nest, Kinderstube, Wiese): Vermittlung an einen Halter möglich (Prüfung im Kern). */
  const imGestuet = $derived(info?.ort === 'box' || info?.ort === 'notunterbringung' || info?.ort === 'bruthaus' || info?.ort === 'kinderstube' || info?.ort === 'sonnenwiese');

  const WESEN = ['gelassenheit', 'mut', 'aggression', 'ehrgeiz', 'intelligenz'] as const;
  const ZUCHT = ['fruchtbarkeit', 'gelegegroesse', 'lebensdauer', 'brutpflege'] as const;
  const ATTR = [...LEISTUNGSATTRIBUTE, 'glanz', 'symmetrie', 'praesentation'] as const;
  const REITER: { id: SteckbriefReiter; name: string; symbol: string }[] = [
    { id: 'steckbrief', name: 'Steckbrief', symbol: 'steckbrief' },
    { id: 'laufbahn', name: 'Laufbahn', symbol: 'pokal' },
    { id: 'lebensbuch', name: 'Lebensbuch', symbol: 'buch' },
    { id: 'hort', name: 'Hort', symbol: 'muenze' },
    { id: 'gene', name: 'Gene', symbol: 'gene' },
    { id: 'abstammung', name: 'Abstammung', symbol: 'stammbaum' },
  ];
  function hortBildSchluessel(q: HortQuelle): string {
    switch (q.art) {
      case 'andenken': return `hort/${q.id}`;
      case 'gluecksbringer': return `hort/glueck-${q.id}`;
      case 'fundstueck': return `trophaeenzimmer/fundstueck-${q.id}`;
      default: return q satisfies never;
    }
  }
  type WerteSicht = 'werte' | WerteVergleich;
  const WERTE_SICHTEN = {
    werte: { name: 'Werte' },
    art: { name: 'Art' },
    potenzial: { name: 'Potenzial' },
  } as const satisfies Readonly<Record<WerteSicht, { name: string }>>;
  /** Potenzial nur, wenn der Kern es zeigt (Knochenleuchte); sonst fällt die Sicht auf die Werte zurück. */
  const sicht = $derived<WerteSicht>(werteSicht === 'potenzial' && !info?.potenzial ? 'werte' : werteSicht);
  const istLeistung = (a: string): a is (typeof LEISTUNGSATTRIBUTE)[number] => (LEISTUNGSATTRIBUTE as readonly string[]).includes(a);
  function vergleichFuer(a: (typeof ATTR)[number]): { art: WerteVergleich; bezug: number } | null {
    if (!info || !istLeistung(a)) return null;
    switch (sicht) {
      case 'werte': return null;
      case 'art': return info.artmass ? { art: 'art', bezug: info.artmass[a] } : null;
      case 'potenzial': return info.potenzial ? { art: 'potenzial', bezug: info.potenzial[a] } : null;
      default: { const nie: never = sicht; return nie; }
    }
  }
  /** Woher die Werte stammen – ein Zustand in einem Satz. */
  const WERTQUELLE: Record<string, string> = { messung: 'Genau gemessen.', schaetzung: 'Geschätzt vom Talentspäher.', stufen: 'Grobe Stufen, ohne Messstand.' };
  const beschaeftigung = (b: string | null): string => (b ? (BESCHAEFTIGUNGEN as Record<string, { name: string } | undefined>)[b]?.name ?? b : '?');
  const futter = (f: string | null): string => (f ? FUTTER[f as keyof typeof FUTTER]?.name ?? f : '?');

  function vermitteln(): void {
    vermittelnFragen = false;
    const name = info?.rufname;
    const r = spiel.tueMit((st) => vermittleDrache(st, drachenId), (r) => `${name} lebt jetzt bei ${r.halter.name} in ${r.halter.ort} (${formatGold(r.erloes)}${r.rufAenderung > 0 ? `, Ruf +${r.rufAenderung}` : ''}).`);
    if (r) oberflaeche.betrete('stall');
  }

  function verkaufen(): void {
    verkaufFragen = false;
    const name = info?.rufname ?? 'Der Drache';
    const r = spiel.tueMit((st) => verkaufeDrache(st, drachenId), (r) => verkauftText(name, r));
    if (r) oberflaeche.betrete('stall');
  }
  function beinameWaehlen(id: BeinameId): void {
    spiel.tue((st) => waehleBeiname(st, drachenId, id));
  }
</script>

{#if info}
  <Fenster art="buch" breite="breit" titel={info.beiname ? `${info.name}, ${info.beiname}` : info.name} untertitel="{REITER.find((r) => r.id === reiter)?.name} · {info.art} · {geschlechtZeichen(info.geschlecht)} {geschlechtText(info.geschlecht)} · {phaseName(info.lebensphase)}, {alterText(info.alterWochen)}" onschliessen={schliessen}>
    {#if titel.length > 0}<p class="sb-ehrentitel" data-ehrentitel><Piktogramm name="pokal" /> {titel.join(' · ')}<Info von="meisterschaft" /></p>{/if}
    <Register name="Seiten des Steckbriefs" eintraege={REITER} gewaehlt={reiter} onwaehle={(id) => (reiter = id)} />

    {#if reiter === 'steckbrief'}
      <p class="klein art"><ArtAngabe artanteile={info.artanteile} artInfo /></p>
      <Wunschzielmarke stand={wunschzielStand(s, info.aussehen)} info />
      {#if info.beiname}
        <p class="klein sb-beiname" data-beiname>
          Beiname<Info von="beiname" />:
          {#if info.beinamen.length > 1 && pruefeBeinameWahl(s, drachenId, info.beinamen[0]!.id) === null}
            <select
              class="sb-beiname-wahl"
              data-beiname-auswahl
              aria-label="Aktiven Beinamen wählen"
              value={info.beinameId ?? ''}
              onchange={(e) => beinameWaehlen(e.currentTarget.value as BeinameId)}
            >
              {#each info.beinamen as b (b.id)}
                <option value={b.id}>{b.name}</option>
              {/each}
            </select>
          {:else}
            <strong>{info.beiname}</strong>
          {/if}
        </p>
      {/if}
      {#if fort}<p class="unterwegs" data-unterwegs={fort.expedition}><Piktogramm name="karte" /> Unterwegs: {fort.name}. {fort.zurueckText}<Info von="expedition" /></p>{/if}
      {#if schonung}<p class="unterwegs" data-schonung><Piktogramm name="verband" /> {schonung}<Info von="blessur" /></p>{/if}
      <div class="zwei-spalten">
        <section>
          <h3>Bindung<Info von="bindung" /></h3>
          <WertZeile name="Stufe: {info.bindung.name}" wert={{ art: 'exakt', wert: info.bindung.wert }} />
          <p class="klein">{info.bindung.naechsteStufeAb !== null ? `Nächste Stufe ab ${info.bindung.naechsteStufeAb}.` : 'Seelenband, die höchste Stufe.'}</p>
          <p class="klein">Stimmung<Info von="stimmung" />: <strong>{info.stimmung.name}</strong></p>
          <p class="klein">Schwerpunkte<Info von="schwerpunkt" />: <strong>{info.schwerpunkte.length ? info.schwerpunkte.join(', ') : 'keiner'}</strong>{info.reitbar ? ' · lässt sich reiten' : ''}{info.begleiter ? ' · begleitet dich auf dem Hof' : ''}</p>
          <h3>Eigenheiten<Info von="eigenheit" /></h3>
          {#if !info.eigenheiten.festgelegt}
            <p class="klein leise">Noch unbekannt.</p>
          {:else}
            <ul class="liste-schlicht">
              {#each info.eigenheiten.bekannt as e (e.id)}<li><strong>{e.name}</strong> – {e.beschreibung}{#if e.wirkung}<br /><span class="klein leise">{e.wirkung}</span>{/if}</li>{/each}
              {#if info.eigenheiten.unbekannt > 0}<li class="leise">{info.eigenheiten.unbekannt} noch unbekannt</li>{/if}
            </ul>
          {/if}
          <h3>Vorlieben<Info von="vorlieben" /></h3>
          <p class="klein">Lieblingsfutter: <strong>{futter(info.vorlieben.lieblingsfutter)}</strong> · Abneigung: <strong>{futter(info.vorlieben.abneigung)}</strong> · Lieblingsbeschäftigung: <strong>{beschaeftigung(info.vorlieben.beschaeftigung)}</strong></p>
          {#if info.zustand.erschoepft || info.zustand.uebergewicht || info.zustand.endgroesseGemindert || info.erkrankungen.length}
            <h3>Zustand</h3>
            <ul class="liste-schlicht klein">
              {#if info.zustand.erschoepft}<li><Piktogramm name="warnung" /> {info.zustand.erschoepfungStufe === 'erschoepft' ? 'erschöpft' : 'etwas müde'}<Info von="erschoepfung" /></li>{/if}
              {#if info.zustand.uebergewicht}<li><Piktogramm name="warnung" /> übergewichtig<Info von="uebergewicht" /></li>{/if}
              {#if info.zustand.endgroesseGemindert}<li><Piktogramm name="warnung" /> Endgröße durch Mangel gemindert<Info von="versorgung" /></li>{/if}
              {#each info.erkrankungen as k (k)}<li><Piktogramm name="warnung" /> erkrankt: {krankheitName(k)}<Info von="erbkrankheit" /></li>{/each}
            </ul>
          {/if}
        </section>
        <section>
          <h3>Werte<Info von="werte" /></h3>
          <div class="reihe sb-werte-sicht" role="group" aria-label="Werte vergleichen" data-werte-sicht={sicht}>
            {#each Object.entries(WERTE_SICHTEN) as [id, x] (id)}
              {@const gesperrt = id === 'potenzial' && !info.potenzial}
              <button
                type="button"
                class="knopf klein"
                class:leise={sicht !== id}
                aria-pressed={sicht === id}
                disabled={gesperrt}
                title={gesperrt ? 'Erst mit der Knochenleuchte' : undefined}
                onclick={() => (werteSicht = id as WerteSicht)}
                data-werte-sicht-wahl={id}
              >{x.name}</button>
            {/each}
            {#if sicht !== 'werte'}<Info von={sicht === 'art' ? 'artmass' : 'potenzial'} />{/if}
          </div>
          <!-- ein Raster über Werte, Wesen und Zucht: alle Balken beginnen und enden auf derselben Linie -->
          <div class="werte wertraster" data-wertraster>
            {#each ATTR as a (a)}<WertZeile name={attributName(a)} wert={info.attribute[a]} vergleich={info.potenzial && istLeistung(a) ? { art: 'potenzial', bezug: info.potenzial[a] } : null} />{/each}
            <p class="klein leise">{WERTQUELLE[info.quellen.attribute] ?? WERTQUELLE['stufen']}</p>
            <h3>Wesen und Zucht<Info von="wesen" /></h3>
            {#each WESEN as w (w)}<WertZeile name={attributName(w)} wert={info.wesen[w]} />{/each}
            {#each ZUCHT as z (z)}<WertZeile name={attributName(z)} wert={info.zucht[z]} />{/each}
          </div>
          {#if info.zuchtreif}<p class="klein">Zuchtreif<Info von="zuchtreif" />{#if info.legepauseBis !== null}, Legepause<Info von="legepause" /> bis {datumText(info.legepauseBis)}{/if}</p>{/if}
        </section>
      </div>
      <div class="reihe aktionen">
        {#if !fort && (info.ort === 'box' || info.ort === 'notunterbringung' || info.ort === 'bruthaus' || info.ort === 'kinderstube' || info.ort === 'sonnenwiese')}
          <button class="knopf" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuwendung', zielId: drachenId })}><Piktogramm name="herz" /> Zuwendung</button>
        {/if}
        {#if info.ort !== null}
          <button class="knopf leise" type="button" data-vergleichen onclick={() => oberflaeche.oeffne({ art: 'vergleich', drachenId })}><Piktogramm name="waage" /> Vergleichen</button>
        {/if}
        {#if imStall && info.plan}
          <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'futterplan', drachenId })}><Piktogramm name="futter" /> Plan: {info.plan.name}</button>
        {/if}
        {#if imStall}
          <Aktionsknopf art="leise" grund={pruefeRuhestand(s, drachenId)} onclick={() => spiel.tue((st) => schickeInRuhestand(st, drachenId), `${info.rufname} zieht auf die Sonnenwiese.`)}>In den Ruhestand</Aktionsknopf>
          {#if verkaufFragen}
            <span class="reihe" role="group" aria-label="Verkauf bestätigen">
              <span>{info.rufname} für {formatGold(verkaufspreis(s, drachenId))} verkaufen?{#if verkaufsRuf(s, drachenId) !== 0} <span data-verkauf-ruf>({rufText(verkaufsRuf(s, drachenId))})</span>{/if}</span>
              <button class="knopf" type="button" onclick={verkaufen}>Ja</button>
              <button class="knopf leise" type="button" onclick={() => (verkaufFragen = false)}>Nein</button>
            </span>
          {:else}
            <Aktionsknopf art="leise" grund={pruefeVerkauf(s, drachenId)} onclick={() => (verkaufFragen = true)}>
              <Piktogramm name="waage" /> Verkaufen · {formatGold(verkaufspreis(s, drachenId))}
            </Aktionsknopf>
          {/if}
        {/if}
        {#if imGestuet}
          {#if vermittelnFragen}
            <span class="reihe" role="group" aria-label="Vermittlung bestätigen">
              <span>{info.rufname} für {formatGold(vermittlungspreis(s, drachenId))} vermitteln?</span>
              <button class="knopf" type="button" onclick={vermitteln}>Ja</button>
              <button class="knopf leise" type="button" onclick={() => (vermittelnFragen = false)}>Nein</button>
            </span>
          {:else}
            <Aktionsknopf art="leise" grund={pruefeVermittlung(s, drachenId)} onclick={() => (vermittelnFragen = true)}>
              <Piktogramm name="person" /> Vermitteln · {formatGold(vermittlungspreis(s, drachenId))}
            </Aktionsknopf><Info von="vermitteln" />
          {/if}
        {/if}
        {#if info.ort === 'halter'}
          <span class="klein">Lebt {info.halter ? `bei ${info.halter.name} in ${info.halter.ort}` : 'bei einem Halter'}.</span>
          <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuchtbuch', drachenId })}><Piktogramm name="buch" /> Im Zuchtbuch</button>
        {/if}
      </div>
    {:else if reiter === 'laufbahn'}
      <div class="zwei-spalten">
        <section data-laufbahn-training>
          <h3>Training<Info von="training" /></h3>
          {#if !trainingsplatz(s).sichtbar}
            <p class="klein" data-laufbahn-ohne-anlage>Training gibt es ab der ersten Anlage am Trainingsplatz.</p>
            <div class="reihe"><button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'bauplaene' })}>Baupläne</button></div>
          {:else if training.length > 0}
            <TrainingsListe zeilen={training} />
            {#if trainiert.length > 0}
              <p class="klein leise">Hebt bis zum Potenzial:</p>
              <div class="werte wertraster">
                {#each trainiert as a (a)}<WertZeile name={attributName(a)} wert={info.attribute[a]} vergleich={info.potenzial && istLeistung(a) ? { art: 'potenzial', bezug: info.potenzial[a] } : null} />{/each}
              </div>
            {/if}
          {:else}
            <p class="klein leise">Nur Drachen im Stall trainieren.</p>
          {/if}
          <h3>Techniken<Info von="technik" /></h3>
          {#if techniken.length === 0 && !lehrauftrag}
            <p class="klein leise">Noch keine Technik.</p>
          {:else}
            <ul class="liste-schlicht klein">
              {#each techniken as t (t.id)}<li>{#if t.gelernt}<Piktogramm name="haken" /> <strong>{t.name}</strong>{:else}{t.name} · geübt {t.fortschritt} von {t.tage} Tagen{/if}</li>{/each}
              {#if lehrauftrag}<li data-laufbahn-lehrauftrag>{lehrauftrag.coach} lehrt {lehrauftrag.technik} · Woche {lehrauftrag.wochen} von {lehrauftrag.gesamt}<Info von="lehrauftrag" /></li>{/if}
            </ul>
          {/if}
        </section>
        <section>
      <section data-laufbahn>
        <h3>Erfahrung<Info von="erfahrung" /></h3>
        <table class="tabelle laufbahn-tabelle">
          <thead><tr><th scope="col">Disziplin</th><th scope="col">Stufe</th><th scope="col">Wirkung</th><th scope="col">Starts</th><th scope="col">Siege</th><th scope="col">Bestleistung<Info von="bestleistung" /></th></tr></thead>
          <tbody>
            {#each lauf.disziplinen as x (x.disziplin)}
              <tr data-laufbahn-disziplin={x.disziplin} title={x.stufe.naechsteAb !== null ? `Erfahrung ${x.erfahrung}, nächste Stufe ab ${x.stufe.naechsteAb}` : `Erfahrung ${x.erfahrung}`}>
                <th scope="row">{DISZIPLIN_NAMEN[x.disziplin]}</th>
                <td>{x.stufe.name}</td>
                <td>+{formatEins(x.stufe.bonusProzent)}&nbsp;%</td>
                <td>{x.starts}</td>
                <td>{x.siege}</td>
                <td data-bestleistung={x.disziplin} title={bestleistungOrt(besten[x.disziplin])}>{bestleistungText(x.disziplin, besten[x.disziplin])}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </section>
          {#if ehrengast && (imStall || ehrengast.eingeladen !== null)}
            <h3>Ehrengast der Königlichen Liga<Info von="ehrengast" /></h3>
            {#if ehrengast.eingeladen !== null}
              <p class="klein" data-ehrengast="eingeladen"><Piktogramm name="haken" /> Eingeladen seit {datumText(ehrengast.eingeladen).split(' · ')[0]}</p>
            {:else}
              <ul class="liste-schlicht klein" data-ehrengast="offen">
                {#each ehrengast.schritte as x (x.art)}<li class:leise={!x.erfuellt}><Piktogramm name={x.erfuellt ? 'haken' : 'uhr'} /> {x.art === 'seelenband' && !x.erfuellt ? 'Seelenband fehlt noch' : EHRENGAST_SCHRITT[x.art](x)}</li>{/each}
              </ul>
            {/if}
          {/if}
          {#if fruehereTitel.length > 0}
            <h3>Frühere Titel</h3>
            <ul class="liste-schlicht klein">{#each fruehereTitel as t (t)}<li class="leise"><Piktogramm name="pokal" /> {t}</li>{/each}</ul>
          {/if}
      {#if info.ergebnisse.length > 0}
        <h3>Wettbewerbe</h3>
        <ul class="liste-schlicht klein">
          {#each info.ergebnisse as e (e.startId)}<li><Piktogramm name="pokal" /> {e.veranstaltung}: {startAusgangText(e)}{e.preisgeld > 0 ? ` · ${formatGold(e.preisgeld)}` : ''}</li>{/each}
        </ul>
      {/if}
        </section>
      </div>
    {:else if reiter === 'lebensbuch'}
      {#if info.hort.anzahl > 0}
        <p class="klein" data-hort-groesse={info.hort.groesse}>
          <strong>Hort<Info von="hort" />:</strong> {info.hort.stuecke.join(' · ')}
          <button type="button" class="link-knopf" onclick={() => (reiter = 'hort')}>Alle Stücke ansehen</button>
        </p>
      {/if}
      {#if info.lebensbuch.length === 0}
        <p class="leise">Noch keine Einträge.</p>
      {:else}
        <ol class="lebensbuch">
          {#each [...info.lebensbuch].reverse() as e, i (i)}<li><span class="wann">{datumText(e.woche).split(' · ')[0]}</span> <span class="was">{e.text}</span></li>{/each}
        </ol>
      {/if}
    {:else if reiter === 'hort'}
      <div class="hort-seite" data-hort-groesse={info.hort.groesse}>
        <h3>Hort<Info von="hort" /></h3>
        {#if info.hort.eintraege.length === 0}
          <p class="leise">Noch keine Andenken gesammelt.</p>
        {:else}
          <ul class="hort-gitter">
            {#each info.hort.eintraege as e, i (i)}
              {@const schluessel = hortBildSchluessel(e.quelle)}
              <li class="hort-karte" data-hort-stueck={`${e.quelle.art}:${e.quelle.id}`}>
                <div class="hort-bildrahmen">
                  {#if gibtBild(schluessel)}
                    <img src={bildUrl(schluessel)} alt={e.name} draggable="false" />
                  {/if}
                </div>
                <span class="hort-name">{e.name}</span>
                {#if e.woche !== undefined}
                  <span class="wann">{datumText(e.woche).split(' · ')[0]}</span>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {:else if reiter === 'gene'}
      <div class="zwei-spalten">
        <section>
          <h3>Bekannte Gene<Info von="gene" /></h3>
          {#if genotypen.length === 0}
            <p class="leise">Noch kein Gen bekannt.</p>
          {:else}
            <table class="tabelle">
              <thead><tr><th scope="col">Gen</th><th scope="col">Genotyp</th><th scope="col">Quelle</th><th scope="col">Sicherheit</th></tr></thead>
              <tbody>
                {#each genotypen as [locus, g] (locus)}
                  {@const zusatz = genZusatz(locus, g)}
                  <tr><th scope="row">{#if g.sicherheit >= 1 && info.ort !== null}<button type="button" class="sb-spur" title="Spur im Stammbaum" data-merkmalsspur={locus} onclick={() => oberflaeche.oeffne({ art: 'zuchtbuch', drachenId, merkmal: locus })}>{locusName(locus)}</button>{:else}{locusName(locus)}{/if}</th><td>{genotypText(locus, g)}{#if zusatz}<br /><span class="klein" data-gen-zusatz>{zusatz.text}{#if zusatz.info}<Info von={zusatz.info} />{/if}</span>{/if}</td><td title={g.grund}>{quelleText(g.quelle)}</td><td>{g.sicherheit >= 1 ? 'sicher' : formatAnteil(g.sicherheit)}</td></tr>
                {/each}
              </tbody>
            </table>
          {/if}
        </section>
        <section>
          <h3>Erbkrankheiten<Info von="erbkrankheit" /></h3>
          <ul class="liste-schlicht klein">{#each ERBKRANKHEITEN as k (k.id)}<li><strong>{k.name}:</strong> {traegerText(info.traeger[k.id])}</li>{/each}</ul>
          {#if info.zertifikate.length > 0}
            <h3>Zertifikate<Info von="zertifikat" /></h3>
            <ul class="liste-schlicht klein">{#each info.zertifikate as z, i (i)}<li><Piktogramm name="haken" /> {zertifikatText(z)}</li>{/each}</ul>
          {/if}
        </section>
      </div>
    {:else}
      <div class="stammbaum">
        <div class="knoten selbst">{info.name}</div>
        {#each [info.eltern.mutter, info.eltern.vater] as e, i (i)}
          <div class="knoten elter" style:grid-row="{i * 2 + 1} / span 2"><span class="rolle">{i === 0 ? 'Mutter' : 'Vater'}</span>{e?.name ?? 'unbekannt (Gründer)'}</div>
        {/each}
        {#each info.grosseltern as g, i (i)}
          <div class="knoten grosselter" style:grid-row={i + 1}><span class="rolle">{['Mutter der Mutter', 'Vater der Mutter', 'Mutter des Vaters', 'Vater des Vaters'][i]}</span>{g?.name ?? 'unbekannt'}</div>
        {/each}
      </div>
      <p class="klein">Inzucht<Info von="inzucht" />: <strong>{formatAnteil(info.inzucht)}</strong></p>
      <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuchtbuch', drachenId })}><Piktogramm name="buch" /> Linie im Zuchtbuch</button>
      <p class="klein leise">Kennzeichen {info.kennzeichen}{info.ort ? ` · wohnt: ${{ box: 'im Stall', notunterbringung: 'in der Notunterbringung', bruthaus: 'im Bruthaus', kinderstube: 'in der Kinderstube', sonnenwiese: 'auf der Sonnenwiese', halter: info.halter ? `bei ${info.halter.name} in ${info.halter.ort}` : 'bei einem Halter' }[info.ort]}` : ''}</p>
    {/if}
  </Fenster>
{:else}
  <Fenster titel="Steckbrief" breite="schmal" onschliessen={schliessen}><p>Diesen Drachen gibt es nicht.</p></Fenster>
{/if}

<style>
  .sb-ehrentitel {
    margin: 0 0 var(--a2);
    font-family: var(--schrift-titel);
    font-size: 1.15em;
    color: var(--tinte);
  }
  .sb-werte-sicht {
    gap: var(--a2);
    align-items: center;
    margin-bottom: var(--a2);
  }
  .werte {
    display: grid;
    gap: 0.35rem;
  }
  /* Spalten für Name, Balken und Zahl über alle Zeilen (WertZeile ordnet sich als subgrid ein) */
  .wertraster {
    grid-template-columns: max-content minmax(5rem, 1fr) max-content;
    column-gap: var(--a3);
  }
  .wertraster > :global(:not([data-wertzeile])) {
    grid-column: 1 / -1;
  }
  .unterwegs {
    font-weight: 600;
    color: var(--glut-tief);
  }
  .aktionen {
    margin-top: 1.2rem;
    padding-top: 0.8rem;
    border-top: 1px solid rgb(110 80 40 / 0.3);
  }
  /* Lebensbuch: zwei echte Spalten je Eintrag (Datum | Text), Folgezeilen bündig mit dem Text; im Buch läuft die
     Liste von der linken auf die rechte Seite */
  .lebensbuch {
    list-style: none;
    padding: 0;
    margin: 0;
    break-inside: auto;
  }
  .lebensbuch li {
    display: grid;
    grid-template-columns: 7.4rem minmax(0, 1fr);
    column-gap: 0.6rem;
    align-items: baseline;
    padding: 0.2rem 0 0.26rem;
    border-bottom: 1px solid var(--linie);
    break-inside: avoid;
  }
  .wann {
    color: var(--tinte-leise);
    font-size: var(--groesse-klein);
  }
  .stammbaum {
    display: grid;
    grid-template-columns: 1fr 1.1fr 1.3fr;
    grid-template-rows: repeat(4, auto);
    gap: 0.5rem 0.75rem;
    margin-bottom: 0.75rem;
  }
  .knoten {
    display: grid;
    align-content: center;
    padding: 0.5rem 0.75rem;
    border-radius: var(--rund-klein);
    border: 1px solid rgb(110 80 40 / 0.3);
    background: rgb(255 250 238 / 0.7);
    font-size: var(--groesse-klein);
    font-weight: 600;
  }
  .selbst {
    grid-column: 1;
    grid-row: 1 / span 4;
    background: var(--glut-hauch);
  }
  .elter {
    grid-column: 2;
  }
  .grosselter {
    grid-column: 3;
  }
  .rolle {
    font-weight: 400;
    color: var(--tinte-leise);
    font-size: 0.8rem;
  }
  .hort-gitter {
    list-style: none;
    padding: 0;
    margin: 0.5rem 0 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
    gap: 0.7rem;
  }
  .hort-karte {
    display: grid;
    grid-template-rows: 6.5rem auto auto;
    justify-items: center;
    align-items: start;
    gap: 0.3rem;
    padding: 0.55rem 0.5rem;
    border-radius: var(--rund-klein);
    border: 1px solid var(--linie);
    background: var(--karte);
    text-align: center;
    break-inside: avoid;
  }
  .hort-bildrahmen {
    width: 6.5rem;
    height: 6.5rem;
    display: grid;
    place-items: center;
  }
  .hort-bildrahmen img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }
  .hort-name {
    font-size: var(--groesse-klein);
    line-height: 1.25;
  }
  .sb-beiname {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
  }
  .sb-beiname-wahl {
    font: inherit;
    font-weight: 600;
    color: var(--tinte);
    background: var(--karte);
    border: 1px solid var(--linie);
    border-radius: var(--rund-klein);
    padding: 0.15rem 0.45rem;
    cursor: var(--zeiger-hand);
  }
  .sb-spur {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    text-align: left;
    color: var(--glut-tief);
    text-decoration: underline;
    cursor: var(--zeiger-benutzen);
  }
  .link-knopf {
    background: none;
    border: none;
    padding: 0;
    margin-left: 0.4rem;
    color: var(--glut);
    text-decoration: underline;
    cursor: var(--zeiger-hand);
    font: inherit;
  }
</style>
