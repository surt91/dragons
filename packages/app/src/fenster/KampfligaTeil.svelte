<!--
  Kampfliga am Anschlagbrett (ADR 0033, ADR 0034): Tabelle und Spielplan des laufenden Jahres in der gewählten Liga.
  Der Spielplan nennt je Spieltag Festtag, Ringregel und Gegner (mit Aushängeschild und Züchter) und dazwischen das
  Kampfturnier in Woche 11 zur Meisterschaft (`turnierStatusImJahr`).
-->
<script lang="ts">
  import {
    FESTTAGE, LIGAAUSGANG_NAMEN, LIGEN, type Liga, RINGREGELN, baenderStand, kalender, ligatabelle, spielplan,
    type SpielplanEintrag, turnierStatusImJahr,
  } from '@drachen/kern';
  import AushaengeschildMarke from '../lib/komponenten/AushaengeschildMarke.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import LigaTabelle from '../lib/komponenten/LigaTabelle.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';

  let { liga }: { liga: Liga } = $props();
  const s = $derived(spiel.stand);
  const jahr = $derived(kalender(s.woche).jahr);
  const tabelle = $derived(ligatabelle(s, liga, jahr));
  const plan = $derived(spielplan(s, liga, jahr));
  const turnier = $derived(turnierStatusImJahr(s, liga, jahr));
  type Zeile =
    | { readonly art: 'spieltag'; readonly x: SpielplanEintrag }
    | { readonly art: 'turnier'; readonly woche: number; readonly name: string }
    | { readonly art: 'ruhetag'; readonly woche: number; readonly name: string };
  /** Festtage neben dem Spielplan: das K.-o.-Kampfturnier in Woche 11 bzw. freie Festtage. */
  const sondertage = FESTTAGE.flatMap((f): readonly Zeile[] => {
    switch (f.kampf) {
      case 'spieltag': return [];
      case 'turnier': return [{ art: 'turnier', woche: f.wocheImJahr, name: f.name }];
      case 'frei': return [{ art: 'ruhetag', woche: f.wocheImJahr, name: f.name }];
      default: return f.kampf satisfies never;
    }
  });
  const zeilen = $derived<Zeile[]>([
    ...plan.map((x): Zeile => ({ art: 'spieltag', x })),
    ...sondertage,
  ].sort((a, b) => (a.art === 'spieltag' ? a.x.wocheImJahr : a.woche) - (b.art === 'spieltag' ? b.x.wocheImJahr : b.woche)));

  function turnierAusgang(wocheImJahr: number): string {
    if (turnier) return `Sieger: ${turnier.sieger.name}${turnier.eigen ? ' (du)' : ''}`;
    if (kalender(s.woche).wocheImJahr === wocheImJahr) return 'diese Woche';
    return '';
  }

  function ausgang(x: SpielplanEintrag): string {
    switch (x.zustand) {
      case 'gespielt': {
        const e = x.ergebnis!;
        const b = e.baender ? baenderStand(e.baender) : null;
        return `${LIGAAUSGANG_NAMEN[e.ausgang]}${b ? ` ${b.gewonnen} : ${b.verloren}` : ''}`;
      }
      case 'offen': return 'diese Woche';
      case 'ohneUns': return 'nicht angetreten';
      case 'kommt': return '';
      default: return x.zustand satisfies never;
    }
  }
</script>

<section class="kampfliga-teil" data-kampfliga={liga} aria-label="Kampfliga {LIGEN[liga].bezeichnung}">
  <h3><Piktogramm name="kampf" /> Kampfliga · {LIGEN[liga].bezeichnung}<Info von="kampfliga" /> <span class="klein leise">Jahr {jahr}, {tabelle.gewertet} von {tabelle.spieltage} Spieltagen</span></h3>
  <div class="kampfliga-spalten">
    <LigaTabelle {tabelle} titel="Tabelle der Kampfliga, {LIGEN[liga].bezeichnung}" />
    <ol class="kampfliga-plan klein" data-spielplan={liga} aria-label="Spielplan">
      {#each zeilen as z (z.art === 'spieltag' ? z.x.veranstaltungId : `${z.art}-${z.woche}`)}
        {#if z.art === 'spieltag'}
          {@const x = z.x}
          <li class="kampfliga-tag" data-spieltag={x.spieltag} data-zustand={x.zustand} class:kampfliga-heute={x.zustand === 'offen'}>
            <span class="kampfliga-wann">W{x.wocheImJahr}</span>
            <span class="kampfliga-wer">
              {#if x.gegner.aushaengeschild}<AushaengeschildMarke rivale={x.gegner.aushaengeschild.rivale} imJahr={x.gegner.aushaengeschild.imJahr} kopf={22} />{:else}<strong>{x.gegner.name}</strong>{/if}
              <span class="leise">{x.gegner.gestuet} · {RINGREGELN[x.ringregel].name}</span>
            </span>
            <span class="kampfliga-ausgang" data-ausgang={x.ergebnis?.ausgang ?? ''}>{ausgang(x)}</span>
          </li>
        {:else if z.art === 'turnier'}
          <li class="kampfliga-tag kampfliga-turnier" data-turniertag={z.woche} class:kampfliga-heute={kalender(s.woche).wocheImJahr === z.woche}>
            <span class="kampfliga-wann">W{z.woche}</span>
            <span class="kampfliga-wer"><strong>{LIGEN[liga].kampfturnier}</strong><Info von="kampfturnier" /> <span class="leise">· {z.name}</span></span>
            <span class="kampfliga-ausgang">{turnierAusgang(z.woche)}</span>
          </li>
        {:else}
          <li class="kampfliga-tag kampfliga-ruhe" data-ruhetag={z.woche}>
            <span class="kampfliga-wann">W{z.woche}</span>
            <span class="kampfliga-wer leise">{z.name}: kein Ligakampf</span>
            <span class="kampfliga-ausgang"></span>
          </li>
        {/if}
      {/each}
    </ol>
  </div>
</section>

<style>
  .kampfliga-teil {
    margin-top: 0.8rem;
    padding: 0.5rem 0.8rem 0.6rem;
    background: rgb(255 250 238 / 0.55);
    border: 1px solid rgb(110 80 40 / 0.35);
    box-shadow: 2px 3px 0 rgb(110 80 40 / 0.2);
  }
  .kampfliga-teil h3 {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    align-items: baseline;
    margin: 0 0 0.4rem;
    font-size: 1.05rem;
  }
  .kampfliga-spalten {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr));
    gap: 0.5rem 1.2rem;
    align-items: start;
  }
  .kampfliga-plan {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.1rem;
  }
  .kampfliga-tag {
    display: grid;
    grid-template-columns: 2.6em minmax(0, 1fr) auto;
    gap: 0.4rem;
    align-items: center;
    padding: 0.1rem 0.3rem;
    border-bottom: 1px solid rgb(60 90 150 / 0.22);
  }
  .kampfliga-wer {
    display: flex;
    flex-wrap: wrap;
    gap: 0.1rem 0.5rem;
    align-items: center;
    min-width: 0;
  }
  .kampfliga-heute {
    background: rgb(232 200 120 / 0.35);
  }
  .kampfliga-ausgang {
    font-weight: 600;
    white-space: nowrap;
  }
  .kampfliga-ruhe {
    font-style: italic;
  }
</style>
