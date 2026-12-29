<!--
  Ergebnis eines besonderen Tags (Ausflug, Technik üben): kurze Szene mit Text und
  Wirkungen. Hat der Tag einen Bindungsmoment ausgelöst, führt „Weiter“ zu seiner Szene. Verlangte die Wahl eines
  Ausflugs eine Probe, steht ihr Ausgang darüber (aus dem Kern: gelungen oder nicht, Ergebnis und Schwelle bzw. die
  Grabungsstelle); eine misslungene Probe lässt sich beim nächsten Ausflug dorthin wiederholen. Geht der Ausflug am
  selben Tag mit einer Folgeszene weiter (ADR 0032, `laufenderAusflug`), führt „Weiter“ zu ihr. Hat der Ausflug ein
  Gerücht gebracht, steht jedes neue unter dem Text (Spieltest 2, Nr. 30; `data-geruecht`).
-->
<script lang="ts">
  import { type AusflugErgebnis, type ProbenErgebnis, type TagErgebnis, ergebnisText, laufenderAusflug } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import EiBild from '../lib/komponenten/EiBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { feldName } from '../minispiele/kartelesen/ansicht.ts';
  import { PROBEN_ANSICHT, probenInfo } from '../minispiele/proben.ts';
  import { zieleAusgang } from '../minispiele/zielschiessen/texte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen } from '../raeume/hilfen.ts';
  import { eiAussehen } from '@drachen/kern';
  import { briefAbsaetze } from './hilfen.ts';

  interface Props {
    ergebnis: TagErgebnis;
    /** Einzelheiten nach einem Ausflug (Ausgang der Probe, neu gehörtes Gerücht …). */
    ausflug?: AusflugErgebnis;
    schliessen: () => void;
  }

  let { ergebnis: e, ausflug, schliessen }: Props = $props();
  const probe = $derived(ausflug?.probe ?? null);
  const geruechte = $derived(ausflug?.geruechte ?? []);

  /** Was zur Probe zu lesen ist: Ergebnis und Schwelle in der Einheit der Disziplin bzw. die Grabungsstelle. */
  function probenZeile(p: ProbenErgebnis): string {
    const wer = p.allein ? 'Allein' : 'Selbst';
    switch (p.art) {
      case 'disziplin':
        switch (p.mass) {
          case 'ergebnis': return `${wer}: ${ergebnisText(p.disziplin, p.ergebnis)} · zu schlagen: ${ergebnisText(p.disziplin, p.schwelle)}`;
          case 'ziele': return `${wer}: ${zieleAusgang(PROBEN_ANSICHT[p.kulisse].ziele, p.ergebnis, p.schwelle)}`;
          default: return p.mass satisfies never;
        }
      case 'karte': return `${wer} gegraben bei ${feldName(p.gegraben)}`;
      case 'aufgegeben': return 'Aufgegeben';
      default: return p satisfies never;
    }
  }
  const s = $derived(spiel.stand);
  const drache = $derived(s.drachen[e.zielId]);
  const ei = $derived(s.eier[e.zielId]);
  const moment = $derived(e.bindungsmomente[0]);
  /** Die Folgeszene desselben Tags, falls der Ausflug weitergeht. */
  const fortsetzung = $derived(laufenderAusflug(s));

  function weiter(): void {
    if (moment) oberflaeche.ersetze({ art: 'bindungsmoment', briefId: moment.id });
    else if (fortsetzung) oberflaeche.ersetze({ art: 'ausflug', drachenId: fortsetzung.drachenId });
    else schliessen();
  }
</script>

<Fenster titel={e.titel} untertitel="Ein besonderer Tag" aufnahmen={ausflug?.aufnahmen} onschliessen={weiter}>
  <div class="szene">
    {#if drache}
      <DrachenBild aussehen={drachenAussehen(s, drache.id)} alt={drache.rufname} groesse="klein" />
    {:else if ei}
      <EiBild ei={eiAussehen(ei)} hoehe={120} alt="Das Ei im Nest" />
    {/if}
    <div>
      {#each briefAbsaetze(e.text) as a, i (i)}
        {#if a.art === 'absatz'}<p>{a.text}</p>{:else}<ul>{#each a.punkte as p, k (k)}<li>{p}</li>{/each}</ul>{/if}
      {/each}
      {#each geruechte as geruecht (geruecht)}
        <blockquote class="tag-geruecht" data-geruecht><span class="klein">Gerücht<Info von="geruecht" /></span> {geruecht}</blockquote>
      {/each}
    </div>
  </div>
  {#if probe}
    <div class="probe" data-probe-ergebnis={probe.gelungen ? 'gelungen' : 'misslungen'}>
      <h3>{probe.name}: {probe.gelungen ? 'gelungen' : 'misslungen'}<Info von={probenInfo(probe)} /></h3>
      <p class="klein">{probenZeile(probe)}</p>
      {#if !probe.gelungen}<p class="klein" data-nochmal>Beim nächsten Ausflug dorthin kannst du es wieder versuchen.</p>{/if}
    </div>
  {/if}
  {#if e.wirkungen.length > 0}
    <h3>Was der Tag gebracht hat</h3>
    <ul class="liste-schlicht wirkungen" data-wirkungen>
      {#each e.wirkungen as w, i (i)}<li><Piktogramm name="haken" /> <span>{w}</span></li>{/each}
    </ul>
  {/if}
  {#snippet fuss()}
    {#if moment}
      <button class="knopf" type="button" onclick={weiter}><Piktogramm name="herzVoll" /> Weiter zum Moment</button>
    {:else if fortsetzung}
      <button class="knopf" type="button" onclick={weiter} data-folgeszene>Weiter</button>
    {:else}
      <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
    {/if}
  {/snippet}
</Fenster>

<style>
  .szene {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1.2rem;
    align-items: center;
  }
  .szene p {
    margin: 0 0 0.6rem;
    max-width: 58ch;
  }
  .tag-geruecht {
    margin: 0.2rem 0 0.6rem;
    padding: 0.3rem 0.7rem;
    border-left: 3px solid var(--gold-tief);
    background: var(--wasch);
    font-style: italic;
    max-width: 58ch;
  }
  .tag-geruecht .klein {
    font-style: normal;
    display: block;
    color: var(--tinte-leise);
  }
  .probe {
    margin-top: 0.8rem;
    padding: 0.4rem 0.7rem;
    border-left: 3px solid var(--moos);
    background: var(--wasch);
  }
  .probe[data-probe-ergebnis='misslungen'] {
    border-left-color: var(--rote-tinte);
  }
  .probe h3,
  .probe p {
    margin: 0.1rem 0;
  }
  .wirkungen li {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .wirkungen :global(svg) {
    color: var(--moos);
  }
</style>
