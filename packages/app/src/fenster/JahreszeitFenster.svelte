<!--
  Plan der Jahreszeit (Wandkalender, Schiefertafel, Leiste, Taste J; öffnet sich beim Halt zu Beginn jeder Jahreszeit):
  die fünf Schwerpunkte der Zuwendung – je Drache und Tätigkeit (Training Rennen bzw. Schau, Pflegen, Spielen) mit
  + und − verteilt –, Hinweise auf frei gewordene Schwerpunkte, die besonderen Tage der Jahreszeit und die Bestätigung.
  Die Schwerpunkte wirken jede Woche, bis man sie umstellt. Futter- und Trainingspläne bleiben eigene Fenster.
-->
<script lang="ts">
  import {
    type MoeglicherSchwerpunkt, type Schwerpunkt, bestaetigeZuwendung, bindungsstufeDef, eigeneDrachen, kalender, lebensphase,
    moeglicheZuwendung, schwerpunktText, setzeSchwerpunkt, zuwendungsplan,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { kurzname } from '../raeume/hilfen.ts';
  import { jahreszeitName, phaseName } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const plan = $derived(zuwendungsplan(s));
  const datum = $derived(kalender(s.woche));
  const tage = $derived(plan.besondereTage);
  const drachen = $derived(eigeneDrachen(s).map((d) => ({ d, moeglich: moeglicheZuwendung(s, d.id).schwerpunkte })));
  const eierImNest = $derived(Object.values(s.eier).filter((e) => e.zustand === 'nest'));
  const freierPlatz = $derived(plan.plaetze.find((p) => !p.schwerpunkt)?.platz);
  const restWochen = $derived(tage.letzteWoche - s.woche + 1);
  const SPALTEN = ['Training Rennen', 'Training Schau', 'Pflegen', 'Spielen'] as const;

  const gleich = (a: Schwerpunkt, b: Schwerpunkt) => a.ziel === b.ziel && a.taetigkeit === b.taetigkeit && (a.disziplin ?? null) === (b.disziplin ?? null);

  function plus(m: MoeglicherSchwerpunkt, name: string): void {
    if (freierPlatz === undefined) return;
    spiel.tue((st) => setzeSchwerpunkt(st, freierPlatz, m.schwerpunkt), `${name}: ${m.name} eingeplant.`);
  }
  function minus(sp: Schwerpunkt): void {
    const p = [...plan.plaetze].reverse().find((x) => x.schwerpunkt && gleich(x.schwerpunkt, sp));
    if (p) spiel.tue((st) => setzeSchwerpunkt(st, p.platz, null));
  }
  const plusGrund = (m: MoeglicherSchwerpunkt): string | null => m.grund ?? (freierPlatz === undefined ? 'Alle fünf Schwerpunkte sind vergeben – nimm erst einen heraus.' : null);

  function bestaetigen(): void {
    spiel.tue((st) => bestaetigeZuwendung(st), `Plan für den ${jahreszeitName(plan.jahreszeit)} bestätigt.`);
    schliessen();
  }
</script>

<Fenster
  art="pergament"
  breite="breit"
  titel="Plan der Jahreszeit"
  untertitel="{jahreszeitName(plan.jahreszeit)}, Jahr {datum.jahr} · {plan.bestaetigt ? 'bestätigt' : 'noch nicht bestätigt'}"
  onschliessen={schliessen}
>
  <p class="klein">
    Fünf <strong>Schwerpunkte</strong> deiner Zuwendung wirken jede Woche dieser Jahreszeit, bis du sie umstellst. Mehrere für denselben
    Drachen wirken etwas schwächer. Futter, Stall und Training nach Plan übernimmt das Personal.
  </p>

  {#each plan.hinweise as h (h.platz)}
    <p class="hinweis"><Piktogramm name="info" /> <span>Ein Schwerpunkt ist frei geworden: {h.grund} (vorher {h.name}: {schwerpunktText(h.vorher)}).</span></p>
  {/each}

  <ol class="plaetze" aria-label="Die fünf Schwerpunkte">
    {#each plan.plaetze as p (p.platz)}
      <li class:frei={!p.schwerpunkt} class:wirkt-nicht={p.grund !== null}>
        <span class="nummer" aria-hidden="true">{p.platz + 1}</span>
        <span class="text">{p.schwerpunkt ? p.text : 'frei'}{#if p.grund}<span class="unsichtbar"> – wirkt gerade nicht: {p.grund}</span>{/if}</span>
        {#if p.grund}<span class="warnung" title={p.grund} aria-hidden="true"><Piktogramm name="warnung" /></span>{/if}
        {#if p.schwerpunkt}
          <button class="weg" type="button" title="Schwerpunkt {p.platz + 1} freigeben" onclick={() => spiel.tue((st) => setzeSchwerpunkt(st, p.platz, null))}>
            <span aria-hidden="true">×</span><span class="unsichtbar">Schwerpunkt {p.platz + 1} freigeben</span>
          </button>
        {/if}
      </li>
    {/each}
  </ol>
  {#each plan.plaetze.filter((p) => p.grund) as p (p.platz)}
    <p class="klein"><Piktogramm name="warnung" /> {p.text} wirkt gerade nicht: {p.grund}</p>
  {/each}

  <table class="tabelle verteilung">
    <thead>
      <tr><th scope="col">Drache</th>{#each SPALTEN as sp (sp)}<th scope="col">{sp}</th>{/each}<th scope="col"><span class="unsichtbar">Besondere Tage</span></th></tr>
    </thead>
    <tbody>
      {#each drachen as { d, moeglich } (d.id)}
        <tr>
          <th scope="row">
            {kurzname(d)}
            <span class="klein leise meta">{d.status === 'ruhestand' ? 'Ruhestand' : phaseName(lebensphase(d, s.woche))}{d.kinderstube ? ' · Kinderstube' : ''} · {bindungsstufeDef(d.bindung).name}</span>
          </th>
          {#each moeglich as m (m.name)}
            <td>
              {#if m.grund && m.imPlan === 0}
                <span class="leise" title={m.grund}>–<span class="unsichtbar">{m.name} für {kurzname(d)} geht nicht: {m.grund}</span></span>
              {:else}
                <span class="zaehler">
                  <button class="knopf leise klein rund" type="button" disabled={m.imPlan === 0} aria-label="{m.name} für {kurzname(d)}: einen weniger" onclick={() => minus(m.schwerpunkt)}>−</button>
                  <strong class="ziffern" aria-label="{m.imPlan} × {m.name}">{m.imPlan}</strong>
                  <button
                    class="knopf leise klein rund"
                    type="button"
                    disabled={plusGrund(m) !== null}
                    title={plusGrund(m) ?? `${m.name} für ${kurzname(d)} einplanen`}
                    aria-label="{m.name} für {kurzname(d)}: einen mehr{plusGrund(m) ? ` (geht nicht: ${plusGrund(m)})` : ''}"
                    onclick={() => plus(m, kurzname(d))}
                  >+</button>
                </span>
              {/if}
            </td>
          {/each}
          <td>
            <button class="knopf leise klein" type="button" title="Besondere Tage und Zuwendung für {kurzname(d)}" onclick={() => oberflaeche.oeffne({ art: 'zuwendung', zielId: d.id })}>
              <Piktogramm name="stern" /> Tage
            </button>
          </td>
        </tr>
      {/each}
    </tbody>
  </table>

  <h3><Piktogramm name="stern" /> Besondere Tage</h3>
  <p>
    Noch <strong>{tage.uebrig} von {tage.gesamt}</strong> in diesem {jahreszeitName(tage.jahreszeit)} –
    {restWochen <= 1 ? 'sie verfallen am Ende dieser Woche.' : `sie verfallen in ${restWochen} Wochen (nach Woche ${kalender(tage.letzteWoche).wocheImJahr}).`}
    Einzusetzen in der Box eines Drachen (Ausflug, Technik üben, Schauvorbereitung) oder am Ei (Brutpflege).
  </p>
  {#if tage.genutzt.length > 0}
    <ul class="klein">{#each tage.genutzt as t, i (i)}<li>Woche {kalender(t.woche).wocheImJahr}: {t.text}</li>{/each}</ul>
  {/if}
  {#if eierImNest.length > 0}
    <p class="reihe klein">
      {#each eierImNest as e (e.id)}
        <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'ei', eiId: e.id })}><Piktogramm name="ei" /> Ei von {s.drachen[e.mutter]?.rufname ?? '?'}</button>
      {/each}
    </p>
  {/if}

  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'plaene' })}><Piktogramm name="futter" /> Futter- und Trainingspläne</button>
    {#if plan.bestaetigt}
      <button class="knopf" type="button" onclick={schliessen}>Fertig</button>
    {:else}
      <button class="knopf moos" type="button" onclick={bestaetigen}><Piktogramm name="haken" /> Plan bestätigen</button>
    {/if}
  {/snippet}
</Fenster>

<style>
  .plaetze {
    list-style: none;
    margin: 0.6rem 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.5rem;
  }
  .plaetze li {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    min-height: 2.6rem;
    padding: 0.3rem 0.4rem;
    border-radius: 6px;
    border: 2px solid var(--gold-tief);
    background: rgb(255 236 180 / 0.75);
    font-size: 0.92em;
    font-weight: 600;
  }
  .plaetze li.frei {
    border-style: dashed;
    background: rgb(255 250 238 / 0.3);
    font-weight: 400;
    font-style: italic;
    color: var(--tinte-leise);
  }
  .plaetze li.wirkt-nicht {
    border-style: dotted;
  }
  .nummer {
    flex: none;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--tinte);
    color: var(--papier-hell);
    font-size: 0.8rem;
    font-style: normal;
  }
  .text {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
    line-height: 1.2;
  }
  .warnung {
    color: var(--glut-tief);
  }
  .weg {
    flex: none;
    border: 0;
    background: none;
    font-size: 1.3rem;
    line-height: 1;
    color: var(--tinte-leise);
    cursor: var(--zeiger-benutzen);
  }
  .weg:hover {
    color: var(--glut-tief);
  }
  .verteilung th[scope='row'] {
    font-weight: 700;
  }
  .meta {
    display: block;
    font-weight: 400;
  }
  .verteilung td {
    vertical-align: middle;
  }
  .zaehler {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
  }
  .zaehler strong {
    min-width: 1ch;
    text-align: center;
  }
  .rund {
    min-width: 2rem;
    min-height: 2rem !important;
    padding: 0;
    font-size: 1.1rem;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
</style>
