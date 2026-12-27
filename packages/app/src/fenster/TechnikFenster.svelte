<!--
  Technik üben (besonderer Tag; Sattel in der Boxansicht, Plan der Jahreszeit, Zuwendung): alle Techniken je Disziplin
  mit Fortschritt (ein Tag = ein Drittel des Wegs, mit Mentor die Hälfte: `t.tage`), gelernt bzw. begonnen,
  Anwendungsfall, Üben und Vergessen (höchstens vier begonnene oder gelernte Techniken je Drache, ein laufender
  Lehrauftrag belegt einen Platz; Vergessen kostet keinen Tag). Meistertechniken (ADR 0022) übt man nicht: Sie zeigen ihre
  Wirkung im Minispiel und führen zum Trainingsplatz, wo ein Coach sie lehrt; läuft ein Lehrauftrag, steht sein
  Fortschritt hier. Was man üben kann, steht zuerst. Kann der Drache gerade gar nicht üben, steht der Grund oben; das Fenster bleibt trotzdem nutzbar.
-->
<script lang="ts">
  import {
    DISZIPLINEN, DISZIPLIN_NAMEN, RENNKLASSEN, RENNKLASSE_REIHENFOLGE, TECHNIK, type TechnikInfo, type TechnikLernart, belegteTechnikPlaetze,
    besondereTage, lehrauftraege, pruefeTechnikUeben, pruefeVergessen, technikInfo, uebeTechnik, vergesseTechnik,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { RENN_KULISSE } from '../minispiele/rennen/kulisse.ts';
  import { DISZIPLIN_ANZEIGE } from '../lib/disziplinen.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { anzahl } from '../lib/texte.ts';
  import { kurzname } from '../raeume/hilfen.ts';

  interface Props {
    drachenId: string;
    schliessen: () => void;
  }

  let { drachenId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const d = $derived(s.drachen[drachenId]);
  const liste = $derived(d ? technikInfo(s, drachenId) : []);
  const tage = $derived(besondereTage(s));
  const aktiv = $derived(d ? belegteTechnikPlaetze(s, d) : 0);
  const grund = $derived(pruefeTechnikUeben(s, drachenId));
  const auftrag = $derived(lehrauftraege(s).find((a) => a.drachenId === drachenId));
  /** Abzeichen je Lernart (Kampftechniken aus besonderen Tagen tragen keins) und Reihenfolge: Übbare Techniken stehen vor den Meistertechniken. */
  const LERNART = {
    uebung: { abzeichen: null, rang: 0 },
    lehrauftrag: { abzeichen: { text: 'Meistertechnik', info: 'meistertechnik' }, rang: 1 },
  } as const satisfies Readonly<Record<TechnikLernart, { abzeichen: { text: string; info: InfoSchluessel } | null; rang: number }>>;
  const unbekannt = (art: never): string => `Unbekannte Lernart ${String(art)}`;
  /**
   * Gruppen: je Rennklasse die Renntechniken (Flug, Boden), dann je Disziplin die übrigen (Schau, Zielschießen;
   * Renntechniken ohne Rennklasse unter dem Rennen), damit keine verloren geht. Gruppen mit übbaren Techniken stehen vorn. Gesperrte zeigen den Grund des Kerns (`pruefeTechnik`).
   */
  const nachLernart = (a: TechnikInfo, b: TechnikInfo): number => LERNART[a.lernart].rang - LERNART[b.lernart].rang;
  const gruppenRang = (g: { readonly techniken: readonly TechnikInfo[] }): number => Math.min(...g.techniken.map((t) => LERNART[t.lernart].rang));
  const gruppen = $derived.by(() => {
    const jeKlasse = RENNKLASSE_REIHENFOLGE.map((k) => ({
      schluessel: k as string, titel: RENNKLASSEN[k].name, zeichen: DISZIPLIN_ANZEIGE.rennen.piktogramm, info: RENN_KULISSE[k].technikInfo,
      techniken: liste.filter((t) => t.disziplin === 'rennen' && t.rennklasse === k).sort(nachLernart),
    }));
    const jeDisziplin = DISZIPLINEN.map((dz) => ({
      schluessel: dz as string, titel: DISZIPLIN_NAMEN[dz], zeichen: DISZIPLIN_ANZEIGE[dz].piktogramm, info: DISZIPLIN_ANZEIGE[dz].technikInfo,
      techniken: liste.filter((t) => t.disziplin === dz && t.rennklasse === null).sort(nachLernart),
    }));
    return [...jeKlasse, ...jeDisziplin].filter((g) => g.techniken.length > 0).sort((a, b) => gruppenRang(a) - gruppenRang(b));
  });
  /** Das Info-Zeichen der Meistertechnik steht nur beim ersten Vorkommen im Fenster. */
  const ersteMeister = $derived(gruppen.flatMap((g) => g.techniken).find((t) => LERNART[t.lernart].abzeichen !== null)?.id);
  let vergessenFragen = $state<string | null>(null);

  function ueben(t: TechnikInfo): void {
    const r = spiel.tueMit((st) => uebeTechnik(st, drachenId, t.id));
    if (r) oberflaeche.ersetze({ art: 'tag', ergebnis: r.ergebnis });
  }
  /** Meistertechniken lehrt ein Coach am Trainingsplatz: dorthin gehen (die Fenster schließen sich). */
  function zumTrainingsplatz(): void {
    oberflaeche.betrete('trainingsplatz');
  }
  function vergessen(t: TechnikInfo): void {
    vergessenFragen = null;
    spiel.tue((st) => vergesseTechnik(st, drachenId, t.id), `${d ? kurzname(d) : 'Der Drache'} hat ${t.name} vergessen.`);
  }
</script>

{#if d}
  <Fenster breite="breit" titel="Technik üben: {kurzname(d)}" untertitel="{anzahl(tage.uebrig, 'besonderer Tag', 'besondere Tage')} übrig" onschliessen={schliessen}>
    <p class="klein">{aktiv} von {TECHNIK.maxAktiv} Techniken begonnen oder gelernt<Info von="technikUeben" />.</p>
    {#if grund}<p data-technik-grund><Piktogramm name="warnung" /> {grund}</p>{/if}
    {#if auftrag}<p class="klein" data-lehrauftrag-hinweis>{auftrag.coach} lehrt {auftrag.technik}, {auftrag.wochen} von {auftrag.gesamt} Wochen<Info von="lehrauftrag" />.</p>{/if}
    <div class="zwei-spalten gruppen">
      {#each gruppen as g (g.schluessel)}
        <section data-techniken={g.schluessel}>
          <h3><Piktogramm name={g.zeichen} /> {g.titel}{#if g.info}<Info von={g.info} />{/if}</h3>
          <div class="liste-schlicht karten">
            {#each g.techniken as t (t.id)}
              <article class="technik" class:gelernt={t.gelernt} data-technik={t.id} data-lernart={t.lernart} data-gelernt={t.gelernt ? 'ja' : 'nein'}>
                <div class="kopf">
                  <strong>{t.name}</strong>
                  {#if t.gelernt}<span class="abzeichen moos"><Piktogramm name="haken" /> gelernt</span>
                  {:else if t.aktiv}<span class="abzeichen see">begonnen</span>
                  {:else if auftrag?.technikId === t.id}<span class="abzeichen see">wird gelehrt</span>{/if}
                </div>
                {#if LERNART[t.lernart].abzeichen}
                  {@const abzeichen = LERNART[t.lernart].abzeichen!}<p class="klein"><span class="abzeichen glut">{abzeichen.text}</span>{#if ersteMeister === t.id}<Info von={abzeichen.info} />{/if}</p>
                {/if}
                <p class="klein leise">Wirkt bei: {t.anwendungText}</p>
                {#if t.wirkungText}<p class="klein">{t.wirkungText}</p>{/if}
                <div class="reihe">
                  {#if t.lernart === 'uebung'}
                    <div class="fortschritt" role="img" aria-label="{t.fortschritt} von {t.tage} Tagen geübt">
                      {#each Array.from({ length: t.tage }, (_, i) => i) as i (i)}<i class:voll={i < t.fortschritt}></i>{/each}
                      <span class="klein">{t.fortschritt} von {t.tage} Tagen</span>
                    </div>
                    {#if t.mentor && !t.gelernt}<span class="klein">Mentor: {t.mentor}<Info von="mentor" /></span>{/if}
                    {#if !t.gelernt}<Aktionsknopf art="leise klein" grund={t.grund} onclick={() => ueben(t)}>Üben (1 Tag)</Aktionsknopf>{/if}
                  {:else if t.lernart === 'lehrauftrag'}
                    {#if !t.gelernt && auftrag?.technikId !== t.id}<button class="knopf klein leise" type="button" data-zum-trainingsplatz onclick={zumTrainingsplatz}>Zum Trainingsplatz</button>{/if}
                  {:else}
                    <span>{unbekannt(t.lernart)}</span>
                  {/if}
                  {#if t.aktiv}
                    {#if vergessenFragen === t.id}
                      <span class="klein">{t.name} wirklich vergessen?</span>
                      <button class="knopf moos klein" type="button" onclick={() => vergessen(t)}>Ja, vergessen</button>
                      <button class="knopf leise klein" type="button" onclick={() => (vergessenFragen = null)}>Nein</button>
                    {:else}
                      <Aktionsknopf art="leise klein" grund={pruefeVergessen(s, drachenId, t.id)} onclick={() => (vergessenFragen = t.id)}>Vergessen</Aktionsknopf>
                    {/if}
                  {/if}
                </div>
              </article>
            {/each}
          </div>
        </section>
      {/each}
    </div>
    {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Fertig</button>{/snippet}
  </Fenster>
{:else}
  <Fenster titel="Technik üben" breite="schmal" onschliessen={schliessen}><p>Diesen Drachen gibt es nicht im Gestüt.</p></Fenster>
{/if}

<style>
  /* je Rennklasse und Disziplin eine Spalte; mit dem Kampf sind es fünf Gruppen, die fünfte bricht um */
  .gruppen {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
    gap: 0.8rem;
  }
  /* Karten einer Gruppe stehen getrennt, sonst liegen ihre Ränder doppelt aneinander */
  .karten {
    display: grid;
    gap: 0.5rem;
  }
  .technik {
    display: grid;
    gap: 0.3rem;
    padding: 0.55rem 0.7rem;
    border-radius: 2px;
    background: rgb(255 250 238 / 0.45);
    border: 1px solid rgb(110 80 40 / 0.25);
  }
  .technik.gelernt {
    border-color: var(--moos);
  }
  .technik p {
    margin: 0;
  }
  .kopf {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
  .fortschritt {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .fortschritt i {
    width: 1.6rem;
    height: 0.65rem;
    border-radius: 3px;
    border: 1px solid var(--tinte-leise);
    background: transparent;
  }
  .fortschritt i.voll {
    background: var(--moos);
    border-color: var(--moos);
  }
  .fortschritt span {
    margin-left: 0.4rem;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
</style>
