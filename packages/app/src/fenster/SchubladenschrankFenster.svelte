<!--
  Schubladenschrank im Trophäenzimmer (ADR 0023): oben die Rahmen der Erinnerungswand (einer ist gewählt), darunter
  alle Erinnerungen, die nicht hängen, nach Art. „Aufhängen“ hängt die Erinnerung in den gewählten Rahmen; ob das geht,
  sagt der Kern (`pruefeAufhaengen`); hängt dort schon etwas, wird getauscht (das Alte kommt in den Schubladenschrank).
  Aufbewahrte Briefe lassen sich freigeben, verstorbenen Drachen ohne Tafel eine
  Gedenktafel widmen. Das Spiel schlägt nichts vor: Die Liste ist nur nach Art und Alter geordnet (Kern).
  Haken: `data-schubladenschrank`, `data-rahmen` (Platz) mit `data-belegt` und `data-gewaehlt`, `data-erinnerung`
  (Schlüssel), `data-widmung` (Drache).
-->
<script lang="ts">
  import {
    ERINNERUNGSART, ERINNERUNGSARTEN, type ErinnerungInfo, type Spielstand, aufbewahrteBriefe, gibBriefFrei, haengeAuf, nimmAb,
    pruefeAbnehmen, pruefeAufhaengen, pruefeBriefFreigabe, pruefeWidmung, trophaeenzimmer, widmeGedenktafel,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import ErinnerungBild from '../lib/komponenten/ErinnerungBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText } from '../lib/texte.ts';

  interface Props {
    /** Vorgewählter Rahmen (Klick auf einen leeren Rahmen im Raum). */
    platz?: number;
    schliessen: () => void;
  }

  let { platz, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const zimmer = $derived(trophaeenzimmer(s));
  const briefe = $derived(aufbewahrteBriefe(s));
  /** Verstorbene Drachen, denen der Spieler eine Gedenktafel widmen kann (der Kern prüft). */
  const widmbar = $derived(s.ahnengalerie.filter((a) => pruefeWidmung(s, a.drachenId) === null));

  // svelte-ignore state_referenced_locally
  let wahl = $state<number | null>(platz ?? null);
  /** Gewählter Rahmen: der angeklickte, sonst der erste freie, sonst der erste. */
  const rahmen = $derived(wahl ?? Math.max(0, zimmer.rahmen.findIndex((r) => r === null)));

  /**
   * Hängt die Erinnerung in den gewählten Rahmen. Hängt dort schon etwas, wird getauscht: zwei Kern-Aktionen
   * hintereinander, das Alte kommt erst in den Schubladenschrank (nichts geht verloren).
   */
  const vorAufhaengen = (st: Spielstand): Spielstand => (pruefeAbnehmen(st, rahmen) === null ? nimmAb(st, rahmen) : st);

  /** Der Stand, an dem jede Zeile das Aufhängen prüft: einmal für alle. */
  const zumAufhaengen = $derived(vorAufhaengen(s));

  function aufhaengen(e: ErinnerungInfo): void {
    if (spiel.tue((st) => haengeAuf(vorAufhaengen(st), e.erinnerung, rahmen))) wahl = null;
  }

  const briefId = (e: ErinnerungInfo): string | null => (e.erinnerung.art === 'brief' ? e.erinnerung.briefId : null);
</script>

<Fenster titel="Schubladenschrank" untertitel="{zimmer.schubladenschrank.length} Erinnerungen" breite="breit" onschliessen={schliessen}>
  <div class="schrank-inhalt" data-schubladenschrank>
    <section>
      <h3>Erinnerungswand<Info von="erinnerungswand" /></h3>
      <div class="schrank-wand" role="radiogroup" aria-label="Rahmen wählen">
        {#each zimmer.rahmen as r, i (i)}
          <button
            type="button"
            class="schrank-rahmen"
            class:schrank-gewaehlt={i === rahmen}
            role="radio"
            aria-checked={i === rahmen}
            aria-label="Rahmen {i + 1}: {r ? r.titel : 'leer'}"
            data-rahmen={i}
            data-belegt={r ? '' : undefined}
            data-gewaehlt={i === rahmen ? '' : undefined}
            onclick={() => (wahl = i)}
            ondblclick={() => r && oberflaeche.oeffne({ art: 'erinnerung', platz: i })}
          >
            {#if r}
              <ErinnerungBild erinnerung={r} breite={52} />
            {:else}
              <span class="schrank-leer" aria-hidden="true"></span>
            {/if}
          </button>
        {/each}
      </div>
      {#if zimmer.rahmen[rahmen]}
        <p class="klein">
          Im Rahmen {rahmen + 1} hängt {zimmer.rahmen[rahmen]!.titel}.
          <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'erinnerung', platz: rahmen })}>Ansehen</button>
        </p>
      {:else}
        <p class="klein">Rahmen {rahmen + 1} ist frei.</p>
      {/if}
    </section>

    {#if zimmer.schubladenschrank.length === 0}
      <p class="leise">Die Schubladen sind leer.</p>
    {/if}
    {#each ERINNERUNGSARTEN as art (art)}
      {@const liste = zimmer.schubladenschrank.filter((e) => e.art === art)}
      {#if liste.length > 0}
        <section>
          <h3>{ERINNERUNGSART[art].name}{#if art === 'bildnis'}<span class="klein leise"> und Gedenktafeln<Info von="gedenktafel" /></span>{/if}</h3>
          <ul class="liste-schlicht schrank-liste">
            {#each liste as e (e.schluessel)}
              {@const brief = briefId(e)}
              <li class="schrank-zeile" data-erinnerung={e.schluessel}>
                <ErinnerungBild erinnerung={e} breite={44} />
                <span class="schrank-titel">
                  {#if e.gedenktafel}<span class="klein leise">Gedenktafel · </span>{/if}{e.titel}
                  {#if e.woche !== null}<br /><span class="klein leise">{datumText(e.woche)}</span>{/if}
                </span>
                <span class="schrank-knoepfe">
                  <Aktionsknopf art="leise klein" grund={pruefeAufhaengen(zumAufhaengen, e.erinnerung, rahmen)} onclick={() => aufhaengen(e)}>In Rahmen {rahmen + 1}</Aktionsknopf>
                  {#if brief && briefe.has(brief)}
                    <Aktionsknopf art="leise klein" grund={pruefeBriefFreigabe(s, brief)} onclick={() => spiel.tue((st) => gibBriefFrei(st, brief))}>Freigeben</Aktionsknopf>
                    <Info von="aufbewahrterBrief" />
                  {/if}
                </span>
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    {/each}

    {#if widmbar.length > 0}
      <section>
        <h3>Gedenktafel widmen</h3>
        <ul class="liste-schlicht schrank-liste">
          {#each widmbar as a (a.drachenId)}
            <li class="schrank-zeile" data-widmung={a.drachenId}>
              <span class="schrank-titel">{a.name}<br /><span class="klein leise">{datumText(a.verabschiedet)}</span></span>
              <Aktionsknopf art="leise klein" grund={pruefeWidmung(s, a.drachenId)} onclick={() => spiel.tue((st) => widmeGedenktafel(st, a.drachenId))}>Widmen</Aktionsknopf>
            </li>
          {/each}
        </ul>
      </section>
    {/if}
  </div>
  {#snippet fuss()}
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Fertig</button>
  {/snippet}
</Fenster>

<style>
  .schrank-inhalt {
    display: grid;
    gap: var(--a4);
  }
  .schrank-inhalt h3 {
    margin: 0 0 var(--a2);
  }
  .schrank-wand {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2);
  }
  .schrank-rahmen {
    display: grid;
    place-items: center;
    width: 66px;
    height: 80px;
    padding: 2px;
    border: 2px solid transparent;
    border-radius: var(--rund-klein);
    background: var(--tinte-hauch);
    cursor: var(--zeiger-benutzen);
  }
  .schrank-rahmen.schrank-gewaehlt {
    border-color: var(--gold);
    background: var(--platz-moeglich);
  }
  .schrank-leer {
    width: 44px;
    height: 56px;
    border: 2px dashed var(--tinte-leise);
    opacity: 0.5;
  }
  .schrank-liste {
    display: grid;
    gap: var(--a1);
  }
  .schrank-zeile {
    display: flex;
    align-items: center;
    gap: var(--a3);
  }
  .schrank-titel {
    flex: 1;
    line-height: 1.2;
  }
  .schrank-knoepfe {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2);
    align-items: center;
    justify-content: flex-end;
  }
</style>
