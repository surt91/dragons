<!--
  Technik üben (besonderer Tag, aus der Boxansicht über den Sattel): alle Techniken je Disziplin mit Fortschritt
  (ein Tag = ein Drittel des Wegs), gelernt bzw. begonnen, Anwendungsfall, Üben und Vergessen (höchstens vier
  begonnene oder gelernte Techniken je Drache; Vergessen kostet keinen Tag).
-->
<script lang="ts">
  import {
    DISZIPLINEN, DISZIPLIN_NAMEN, RENNKLASSEN, RENNKLASSE_REIHENFOLGE, TECHNIK, type TechnikInfo, besondereTage, pruefeVergessen, technikInfo,
    uebeTechnik, vergesseTechnik,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { RENN_KULISSE } from '../minispiele/rennen/kulisse.ts';
  import { DISZIPLIN_ANZEIGE } from '../lib/disziplinen.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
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
  const aktiv = $derived(liste.filter((t) => t.aktiv).length);
  /**
   * Gruppen: je Rennklasse die Renntechniken (Flug, Boden), dann je Disziplin die übrigen (Schau, Zielschießen;
   * Renntechniken ohne Rennklasse unter dem Rennen), damit keine verloren geht. Gesperrte zeigen den Grund des Kerns (`pruefeTechnik`).
   */
  const gruppen = $derived.by(() => {
    const jeKlasse = RENNKLASSE_REIHENFOLGE.map((k) => ({
      schluessel: k as string, titel: RENNKLASSEN[k].name, zeichen: DISZIPLIN_ANZEIGE.rennen.piktogramm, info: RENN_KULISSE[k].technikInfo,
      techniken: liste.filter((t) => t.disziplin === 'rennen' && t.rennklasse === k),
    }));
    const jeDisziplin = DISZIPLINEN.map((dz) => ({
      schluessel: dz as string, titel: DISZIPLIN_NAMEN[dz], zeichen: DISZIPLIN_ANZEIGE[dz].piktogramm, info: DISZIPLIN_ANZEIGE[dz].technikInfo,
      techniken: liste.filter((t) => t.disziplin === dz && t.rennklasse === null),
    }));
    return [...jeKlasse, ...jeDisziplin].filter((g) => g.techniken.length > 0);
  });
  let vergessenFragen = $state<string | null>(null);

  function ueben(t: TechnikInfo): void {
    const r = spiel.tueMit((st) => uebeTechnik(st, drachenId, t.id));
    if (r) oberflaeche.ersetze({ art: 'tag', ergebnis: r.ergebnis });
  }
  function vergessen(t: TechnikInfo): void {
    vergessenFragen = null;
    spiel.tue((st) => vergesseTechnik(st, drachenId, t.id), `${d ? kurzname(d) : 'Der Drache'} hat ${t.name} vergessen.`);
  }
</script>

{#if d}
  <Fenster breite="breit" titel="Technik üben: {kurzname(d)}" untertitel="{tage.uebrig} besondere {tage.uebrig === 1 ? 'Tag' : 'Tage'} übrig" onschliessen={schliessen}>
    <p class="klein">{aktiv} von {TECHNIK.maxAktiv} Techniken begonnen oder gelernt<Info von="technikUeben" />.</p>
    <div class="zwei-spalten gruppen">
      {#each gruppen as g (g.schluessel)}
        <section data-techniken={g.schluessel}>
          <h3><Piktogramm name={g.zeichen} /> {g.titel}{#if g.info}<Info von={g.info} />{/if}</h3>
          <div class="liste-schlicht">
            {#each g.techniken as t (t.id)}
              <article class="technik" class:gelernt={t.gelernt}>
                <div class="kopf">
                  <strong>{t.name}</strong>
                  {#if t.gelernt}<span class="abzeichen moos"><Piktogramm name="haken" /> gelernt</span>
                  {:else if t.aktiv}<span class="abzeichen see">begonnen</span>{/if}
                </div>
                <p class="klein leise">Wirkt bei: {t.anwendungText}</p>
                <div class="fortschritt" role="img" aria-label="{t.fortschritt} von {t.tage} Tagen geübt">
                  {#each Array.from({ length: t.tage }, (_, i) => i) as i (i)}<i class:voll={i < t.fortschritt}></i>{/each}
                  <span class="klein">{t.fortschritt} von {t.tage} Tagen</span>
                </div>
                <div class="reihe">
                  {#if !t.gelernt}<Aktionsknopf art="klein" grund={t.grund} onclick={() => ueben(t)}>Üben (1 Tag)</Aktionsknopf>{/if}
                  {#if t.aktiv}
                    {#if vergessenFragen === t.id}
                      <span class="klein">{t.name} wirklich vergessen?</span>
                      <button class="knopf klein" type="button" onclick={() => vergessen(t)}>Ja, vergessen</button>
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
    {#snippet fuss()}<button class="knopf" type="button" onclick={schliessen}>Fertig</button>{/snippet}
  </Fenster>
{:else}
  <Fenster titel="Technik üben" breite="schmal" onschliessen={schliessen}><p>Diesen Drachen gibt es nicht im Gestüt.</p></Fenster>
{/if}

<style>
  /* je Rennklasse und Disziplin eine Spalte: vier Gruppen nebeneinander */
  .gruppen {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
    gap: 0.8rem;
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
