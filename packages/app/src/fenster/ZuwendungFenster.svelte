<!--
  Zuwendung für einen Drachen (Boxansicht: Drache, Bürste, Ball, Sattel; Kinderstube; Plan der Jahreszeit): seine
  Schwerpunkte der Jahreszeit (einplanen, herausnehmen) und die besonderen Tage – Ausflug (Reisekarte), Technik üben,
  Schauvorbereitung und Brutpflege – mit Hinderungsgrund. Der Gegenstand, über den man kam, hebt seine Tätigkeiten hervor
  (Bürste: Pflegen und Schauvorbereitung, Ball: Spielen und Ausflug, Sattel: Training und Technik).
-->
<script lang="ts">
  import {
    type BesondererTagArt, type MoeglicherSchwerpunkt, type Taetigkeit, bereiteSchauVor, besondereTage, festtag, kalender,
    moeglicheZuwendung, pflegeBrut, setzeSchwerpunkt, sichtbareInfo, zuwendungsplan,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { kurzname } from '../raeume/hilfen.ts';
  import { jahreszeitName } from '../lib/texte.ts';

  interface Props {
    zielId: string;
    taetigkeit?: Taetigkeit;
    schliessen: () => void;
  }

  let { zielId, taetigkeit, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const d = $derived(s.drachen[zielId]);
  const name = $derived(d ? kurzname(d) : 'das Ei');
  const moeglich = $derived(moeglicheZuwendung(s, zielId));
  const plan = $derived(zuwendungsplan(s));
  const tage = $derived(besondereTage(s));
  const info = $derived(d ? sichtbareInfo(s, zielId) : null);
  const freierPlatz = $derived(plan.plaetze.find((p) => !p.schwerpunkt)?.platz);
  const GRUPPE: Partial<Record<Taetigkeit, readonly Taetigkeit[]>> = {
    pflegen: ['pflegen', 'schauvorbereitung'], spielen: ['spielen', 'ausflug'], trainieren: ['trainieren', 'technik'],
    brutpflege: ['brutpflege'], ausflug: ['ausflug'], technik: ['technik'], schauvorbereitung: ['schauvorbereitung'],
  };
  const hervor = (t: Taetigkeit): boolean => !!taetigkeit && (GRUPPE[taetigkeit] ?? [taetigkeit]).includes(t);
  const SYMBOL: Readonly<Record<Taetigkeit, string>> = {
    trainieren: 'wind', pflegen: 'stern', spielen: 'herz', brutpflege: 'ei', technik: 'blitz', ausflug: 'fluegel', schauvorbereitung: 'pokal',
  };

  function plus(m: MoeglicherSchwerpunkt): void {
    if (freierPlatz === undefined) return;
    spiel.tue((st) => setzeSchwerpunkt(st, freierPlatz, m.schwerpunkt), `${m.name} für ${name} eingeplant – wirkt jede Woche.`);
  }
  function minus(m: MoeglicherSchwerpunkt): void {
    const sp = m.schwerpunkt;
    const p = [...plan.plaetze].reverse().find((x) => x.schwerpunkt && x.schwerpunkt.ziel === sp.ziel && x.schwerpunkt.taetigkeit === sp.taetigkeit && x.schwerpunkt.disziplin === sp.disziplin);
    if (p) spiel.tue((st) => setzeSchwerpunkt(st, p.platz, null));
  }
  const plusGrund = (m: MoeglicherSchwerpunkt): string | null => m.grund ?? (freierPlatz === undefined ? 'Alle fünf Schwerpunkte sind vergeben.' : null);

  function tag(art: BesondererTagArt): void {
    if (art === 'ausflug') oberflaeche.oeffne({ art: 'ausflug', drachenId: zielId });
    else if (art === 'technik') oberflaeche.oeffne({ art: 'technik', drachenId: zielId });
    else {
      const r = spiel.tueMit((st) => (art === 'schauvorbereitung' ? bereiteSchauVor(st, zielId) : pflegeBrut(st, zielId)));
      if (r) oberflaeche.oeffne({ art: 'tag', ergebnis: r.ergebnis });
    }
  }
  const SCHWERPUNKT_INFO: Partial<Record<Taetigkeit, InfoSchluessel>> = { trainieren: 'trainieren', pflegen: 'pflegen', spielen: 'spielen' };
  const TAG_INFO: Readonly<Record<BesondererTagArt, InfoSchluessel>> = {
    ausflug: 'ausflug', technik: 'technikUeben', schauvorbereitung: 'schauvorbereitung', brutpflege: 'brutpflege',
  };
  const tagKnopf: Readonly<Record<BesondererTagArt, string>> = {
    ausflug: 'Ziel wählen', technik: 'Techniken', schauvorbereitung: 'Vorbereiten', brutpflege: 'Pflegen',
  };
  const vorbereitung = $derived.by(() => {
    const v = info?.schauvorbereitung;
    if (!v) return null;
    try {
      return `${festtag(v.festtag).name}: ${v.tage} ${v.tage === 1 ? 'Tag' : 'Tage'} vorbereitet`;
    } catch {
      return null;
    }
  });
</script>

<Fenster titel="Zuwendung für {name}" untertitel="{plan.frei} von 5 Schwerpunkten frei · {tage.uebrig} besondere Tage übrig" art="holz" onschliessen={schliessen}>
  {#if moeglich.schwerpunkte.length > 0}
    <h3 class="erste">Schwerpunkte<Info von="schwerpunkt" /> <span class="klein leise">im {jahreszeitName(plan.jahreszeit)}</span></h3>
    {#if freierPlatz === undefined}<p class="klein"><Piktogramm name="warnung" /> Alle fünf vergeben: Nimm erst einen heraus.</p>{/if}
    <ul class="liste-schlicht taetigkeiten">
      {#each moeglich.schwerpunkte as m, i (m.name)}
        <li class:hervor={hervor(m.schwerpunkt.taetigkeit)}>
          <span class="symbol"><Piktogramm name={SYMBOL[m.schwerpunkt.taetigkeit]} groesse="1.6rem" /></span>
          <span>
            <strong>{m.name}</strong>{#if moeglich.schwerpunkte.findIndex((x) => x.schwerpunkt.taetigkeit === m.schwerpunkt.taetigkeit) === i}<Info von={SCHWERPUNKT_INFO[m.schwerpunkt.taetigkeit] ?? 'schwerpunkt'} />{/if}{#if m.imPlan > 0}<span class="abzeichen moos im-plan"><Piktogramm name="haken" /> {m.imPlan}× im Plan</span>{/if}
            {#if m.grund}<br /><span class="klein grund" id="sp-grund-{i}">⚠ {m.grund}</span>{/if}
          </span>
          <span class="reihe knoepfe">
            {#if m.imPlan > 0}<button class="knopf leise klein" type="button" onclick={() => minus(m)}>Herausnehmen</button>{/if}
            <button class="knopf klein" type="button" disabled={plusGrund(m) !== null} title={plusGrund(m) ?? undefined} aria-describedby={m.grund ? `sp-grund-${i}` : undefined} onclick={() => plus(m)}>Einplanen</button>
          </span>
        </li>
      {/each}
    </ul>
  {/if}

  <h3 class:erste={moeglich.schwerpunkte.length === 0}>Besondere Tage<Info von="besondererTag" /> <span class="klein leise">noch {tage.uebrig}, bis Woche {kalender(tage.letzteWoche).wocheImJahr}</span></h3>
  <ul class="liste-schlicht taetigkeiten">
    {#each moeglich.besondereTage as t (t.art)}
      <li class:hervor={hervor(t.art)}>
        <span class="symbol"><Piktogramm name={SYMBOL[t.art]} groesse="1.6rem" /></span>
        <span>
          <strong>{t.name}</strong><Info von={TAG_INFO[t.art]} />
          {#if t.art === 'schauvorbereitung' && vorbereitung}<br /><span class="klein"><Piktogramm name="haken" /> {vorbereitung}</span>{/if}
          {#if t.grund}<br /><span class="klein grund" id="tag-grund-{t.art}">⚠ {t.grund}</span>{/if}
        </span>
        <button class="knopf klein" type="button" disabled={t.grund !== null} aria-describedby={t.grund ? `tag-grund-${t.art}` : undefined} onclick={() => tag(t.art)}>{tagKnopf[t.art]}</button>
      </li>
    {/each}
  </ul>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreszeit' })}><Piktogramm name="kalender" /> Plan der Jahreszeit</button>
    <button class="knopf" type="button" onclick={schliessen}>Fertig</button>
  {/snippet}
</Fenster>

<style>
  .erste {
    margin-top: 0;
  }
  .taetigkeiten li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.8rem;
    align-items: center;
    padding: 0.5rem 0.6rem;
    border-radius: 8px;
    background: rgb(255 250 238 / 0.4);
  }
  .taetigkeiten li.hervor {
    background: rgb(255 236 180 / 0.85);
    box-shadow: inset 0 0 0 2px var(--gold);
  }
  .symbol {
    color: var(--glut-tief);
  }
  .knoepfe {
    flex-wrap: nowrap;
  }
  .im-plan {
    margin-left: 0.5rem;
  }
  .grund {
    color: var(--tinte-leise);
  }
</style>
