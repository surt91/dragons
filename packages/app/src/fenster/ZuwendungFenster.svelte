<!--
  Zuwendung für einen Drachen (Klick auf den Drachen in der Box, Kinderstube, Steckbrief): ob ihm das Vorhaben der
  Jahreszeit gilt, und die besonderen Tage – Ausflug (Reisekarte) und Technik üben – mit Hinderungsgrund.
-->
<script lang="ts">
  import {
    type BesondererTagArt, besondereTage, jahreszeitplan, kalender, laufenderAusflug, moeglicheTage, vorhabenFuer,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { kurzname } from '../raeume/hilfen.ts';

  interface Props {
    zielId: string;
    schliessen: () => void;
  }

  let { zielId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const d = $derived(s.drachen[zielId]);
  const name = $derived(d ? kurzname(d) : 'das Ei');
  const moeglich = $derived(moeglicheTage(s, zielId));
  const plan = $derived(jahreszeitplan(s));
  const vorhaben = $derived(vorhabenFuer(s, zielId));
  const tage = $derived(besondereTage(s));
  /** Ein begonnener Ausflug (etwa nach dem Neuladen mitten darin) lässt sich hier fortsetzen, auch der eines anderen Drachen. */
  const unterwegs = $derived(laufenderAusflug(s));
  const SYMBOL: Readonly<Record<BesondererTagArt, string>> = {
    technik: 'blitz', ausflug: 'fluegel',
  };

  function tag(art: BesondererTagArt): void {
    switch (art) {
      case 'ausflug':
        oberflaeche.oeffne({ art: 'ausflug', drachenId: unterwegs?.drachenId ?? zielId });
        break;
      case 'technik':
        oberflaeche.oeffne({ art: 'technik', drachenId: zielId });
        break;
      default:
        art satisfies never;
    }
  }
  /** Führt der Knopf statt zu einem neuen Tag zurück in den begonnenen Ausflug? */
  function fortsetzbar(art: BesondererTagArt): boolean {
    switch (art) {
      case 'ausflug':
        return unterwegs !== null;
      case 'technik':
        return false;
      default:
        return art satisfies never;
    }
  }
  const TAG_INFO: Readonly<Record<BesondererTagArt, InfoSchluessel>> = {
    ausflug: 'ausflug', technik: 'technikUeben',
  };
  const tagKnopf: Readonly<Record<BesondererTagArt, string>> = {
    ausflug: 'Ziel wählen', technik: 'Techniken',
  };
</script>

<Fenster titel="Zuwendung für {name}" untertitel="noch {tage.uebrig} von {tage.gesamt} besonderen Tagen" onschliessen={schliessen}>
  <p class="erste klein">Vorhaben<Info von="vorhaben" />: <strong>{vorhaben ?? (plan.vorhaben ? 'gilt gerade nicht diesem Drachen' : 'noch keines gewählt')}</strong></p>

  <h3>Besondere Tage<Info von="besondererTag" /> <span class="klein leise">bis Woche {kalender(tage.letzteWoche).wocheImJahr}</span></h3>
  <ul class="liste-schlicht taetigkeiten">
    {#each moeglich as t (t.art)}
      <li>
        <span class="symbol"><Piktogramm name={SYMBOL[t.art]} groesse="1.6rem" /></span>
        <span>
          <strong>{t.name}</strong><Info von={TAG_INFO[t.art]} />
          {#if t.grund}<br /><span class="klein grund" id="tag-grund-{t.art}">⚠&#xFE0E; {t.grund}</span>{/if}
        </span>
        <button class="knopf leise klein" type="button" disabled={t.grund !== null && !fortsetzbar(t.art)} aria-describedby={t.grund ? `tag-grund-${t.art}` : undefined} data-ausflug-fortsetzen={fortsetzbar(t.art) || undefined} onclick={() => tag(t.art)}>{fortsetzbar(t.art) ? 'Ausflug fortsetzen' : tagKnopf[t.art]}</button>
      </li>
    {/each}
  </ul>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreszeit' })}><Piktogramm name="kalender" /> Plan der Jahreszeit</button>
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Fertig</button>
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
    border-radius: 2px;
    background: rgb(255 250 238 / 0.4);
  }
  .symbol {
    color: var(--glut-tief);
  }
  .grund {
    color: var(--tinte-leise);
  }
</style>
