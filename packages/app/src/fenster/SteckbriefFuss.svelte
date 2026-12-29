<!--
  Fuß des Steckbriefs, auf allen Seiten des Registers gleich: links das Alltägliche (Zuwendung, Futterplan, Vergleichen, Foto),
  rechts „Abgeben …“ und „Schließen“. Hinter „Abgeben …“ stehen an Ort und Stelle Ruhestand, Vermitteln und Verkaufen,
  dahinter die Rückfrage. Den Schritt hält das Fenster (`schritt`), damit Esc und × ihn einzeln zurückgehen können.
  Haken: `data-steckbrief-fuss` (Schritt), `data-abgabe` (Weg).
-->
<script module lang="ts">
  /** Die Wege; jeder ist endgültig und fragt erst nach. */
  type Abgabefrage = 'ruhestand' | 'vermitteln' | 'verkaufen';
  /** Wie weit „Abgeben …“ ist: zu, die Auswahl der Wege oder die Rückfrage zu einem davon. */
  export type Abgabeschritt = 'zu' | 'auswahl' | Abgabefrage;

  /** Ein Schritt zurück; `null` = es ist keiner offen. */
  export function schrittZurueck(schritt: Abgabeschritt): Abgabeschritt | null {
    switch (schritt) {
      case 'zu': return null;
      case 'auswahl': return 'zu';
      case 'ruhestand':
      case 'vermitteln':
      case 'verkaufen': return 'auswahl';
      default: return schritt satisfies never;
    }
  }
</script>

<script lang="ts">
  import {
    halterFuerVermittlung, pruefeFotoDrache, pruefeRuhestand, pruefeVermittlung, pruefeVerkauf, schickeInRuhestand, type SichtbareInfo, unterwegs,
    verkaufeDrache, verkaufspreis, verkaufsRuf, vermittleDrache, vermittlungspreis,
  } from '@drachen/kern';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Rueckfrage from '../lib/komponenten/Rueckfrage.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { RUHESTAND_FOLGE, formatGold, rufText, verkauftText } from '../lib/texte.ts';

  interface Props {
    drachenId: string;
    info: SichtbareInfo;
    schritt: Abgabeschritt;
  }
  let { drachenId, info, schritt = $bindable() }: Props = $props();

  const s = $derived(spiel.stand);
  const imStall = $derived(info.status === 'stall');
  /** Lebt im Gestüt (Stall, Nest, Kinderstube, Wiese), auch wenn er gerade unterwegs ist. */
  const imGestuet = $derived(info.ort !== null && info.ort !== 'halter');
  const fort = $derived(unterwegs(s).some((x) => x.drachenId === drachenId));

  function inRuhestand(): void {
    if (spiel.tue((st) => schickeInRuhestand(st, drachenId), `${info.rufname} zieht auf die Sonnenwiese.`)) schritt = 'zu';
    else schritt = 'auswahl';
  }
  function vermitteln(): void {
    const name = info.rufname;
    const r = spiel.tueMit((st) => vermittleDrache(st, drachenId), (r) => `${name} lebt jetzt bei ${r.halter.name} in ${r.halter.ort} (${formatGold(r.erloes)}${r.rufAenderung > 0 ? `, Ruf +${r.rufAenderung}` : ''}).`);
    if (r) oberflaeche.betrete('stall');
    else schritt = 'auswahl';
  }
  function verkaufen(): void {
    const name = info.rufname;
    const r = spiel.tueMit((st) => verkaufeDrache(st, drachenId), (r) => verkauftText(name, r));
    if (r) oberflaeche.betrete('stall');
    else schritt = 'auswahl';
  }

  interface Fragetext { readonly frage: string; readonly folge: string; readonly ja: string; readonly tun: () => void }
  /** Erst beim Fragen gelesen: Preis und Halter gibt es nur für eigene Drachen. */
  const FRAGEN = {
    ruhestand: () => ({ frage: `${info.rufname} in den Ruhestand schicken?`, folge: RUHESTAND_FOLGE, ja: 'Ja, in den Ruhestand', tun: inRuhestand }),
    vermitteln: () => {
      const halter = halterFuerVermittlung(s, drachenId);
      return { frage: `${info.rufname} für ${formatGold(vermittlungspreis(s, drachenId))} vermitteln?`, folge: `Lebt dann bei ${halter.name} in ${halter.ort}.`, ja: 'Ja, vermitteln', tun: vermitteln };
    },
    verkaufen: () => {
      const ruf = verkaufsRuf(s, drachenId);
      return { frage: `${info.rufname} für ${formatGold(verkaufspreis(s, drachenId))} verkaufen?`, folge: `Du hörst nichts mehr von ${info.rufname}${ruf !== 0 ? ` (${rufText(ruf)})` : ''}.`, ja: 'Ja, verkaufen', tun: verkaufen };
    },
  } as const satisfies Record<Abgabefrage, () => Fragetext>;

  // Jeder Schritt tauscht die Knöpfe aus: Der Fokus geht vorwärts auf den ungefährlichen Knopf, zurück auf den, von dem man kam
  let fuss = $state<HTMLElement | null>(null);
  let vorher: Abgabeschritt = 'zu';
  $effect(() => {
    if (schritt === vorher) return;
    const zurueck = schrittZurueck(vorher) === schritt;
    const ziel = !zurueck ? '[data-abgabe-zurueck]' : schritt === 'zu' ? '[data-abgeben]' : `[data-abgabe="${vorher}"] button`;
    vorher = schritt;
    fuss?.querySelector<HTMLElement>(ziel)?.focus({ preventScroll: true });
  });
</script>

<div class="fussseiten" role="group" aria-label={schritt === 'zu' ? 'Handlungen' : `${info.rufname} abgeben`} data-steckbrief-fuss={schritt} bind:this={fuss}>
  {#if schritt === 'zu'}
    <div>
      {#if imGestuet && !fort}
        <button class="knopf" type="button" data-zuwendung onclick={() => oberflaeche.oeffne({ art: 'zuwendung', zielId: drachenId })}><Piktogramm name="herz" /> Zuwendung</button>
      {/if}
      {#if imStall && info.plan}
        <button class="knopf leise" type="button" title="Futterplan: {info.plan.name}" onclick={() => oberflaeche.oeffne({ art: 'futterplan', drachenId })}><Piktogramm name="futter" /> <span class="sf-plan">Plan: {info.plan.name}</span></button>
      {/if}
      {#if info.ort !== null}
        <button class="knopf leise" type="button" data-vergleichen onclick={() => oberflaeche.oeffne({ art: 'vergleich', drachenId })}><Piktogramm name="waage" /> Vergleichen</button>
      {/if}
      {#if pruefeFotoDrache(s, drachenId) === null}
        <button class="knopf leise" type="button" data-fotografieren onclick={() => oberflaeche.oeffne({ art: 'foto', drachenId })}><Piktogramm name="foto" /> Foto</button>
      {/if}
    </div>
    <div>
      {#if imGestuet}<button class="knopf leise" type="button" data-abgeben onclick={() => (schritt = 'auswahl')}>Abgeben …</button>{/if}
      <button class="knopf leise wie-kreuz" type="button" onclick={() => oberflaeche.schliesseOberstes()}>Schließen</button>
    </div>
  {:else if schritt === 'auswahl'}
    <div>
      {#if imStall}
        <span data-abgabe="ruhestand"><Aktionsknopf art="leise" grund={pruefeRuhestand(s, drachenId)} onclick={() => (schritt = 'ruhestand')}>In den Ruhestand</Aktionsknopf></span>
      {/if}
      <span data-abgabe="vermitteln"><Aktionsknopf art="leise" grund={pruefeVermittlung(s, drachenId)} onclick={() => (schritt = 'vermitteln')}><Piktogramm name="person" /> Vermitteln · {formatGold(vermittlungspreis(s, drachenId))}</Aktionsknopf><Info von="vermitteln" /></span>
    </div>
    <div>
      {#if imStall}
        <span data-abgabe="verkaufen"><Aktionsknopf art="leise" grund={pruefeVerkauf(s, drachenId)} onclick={() => (schritt = 'verkaufen')}><Piktogramm name="waage" /> Verkaufen · {formatGold(verkaufspreis(s, drachenId))}</Aktionsknopf>{#if s.drachen[drachenId]?.hoechsterloes !== undefined}<Info von="wildfangReise" />{/if}</span>
      {/if}
      <button class="knopf leise" type="button" data-abgabe-zurueck onclick={() => (schritt = 'zu')}>Zurück</button>
    </div>
  {:else}
    {@const f = FRAGEN[schritt]()}
    <div class="sf-frage">
      <Rueckfrage frage={f.frage} text={f.folge}>
        <button class="knopf moos" type="button" onclick={f.tun}>{f.ja}</button>
        <button class="knopf leise" type="button" data-abgabe-zurueck onclick={() => (schritt = 'auswahl')}>Nein</button>
      </Rueckfrage>
    </div>
  {/if}
</div>

<style>
  /* Ein langer, selbst vergebener Planname wird gekürzt; ganz steht er im Titel des Knopfs */
  .sf-plan {
    max-width: 11em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sf-frage {
    grid-column: 2;
  }
</style>
