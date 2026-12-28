<!--
  Nachwuchs-Vorschau des Erbfolge-Abakus als Bilder (Paarungsbuch): einige mögliche Kinder, gezeichnet nur aus Genen,
  die bei beiden Eltern bekannt sind (`nachwuchsVorschau`). Bereiche mit unbekannten Genen tragen ein Fragezeichen.
-->
<script lang="ts">
  import { ARTEN, type LocusId, type NachwuchsVorschau, hatGeraet, nachwuchsVorschau } from '@drachen/kern';
  import VorschauBild from '../lib/komponenten/VorschauBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { anzahl, geschlechtText, geschlechtZeichen, locusName } from '../lib/texte.ts';

  interface Props {
    mutterId: string | undefined;
    vaterId: string | undefined;
    /** Bildgröße eines Kindes; im Paarungsbuch kleiner, damit beide Seiten ohne Blättern passen */
    breite?: number;
    hoehe?: number;
  }

  let { mutterId, vaterId, breite = 210, hoehe = 136 }: Props = $props();
  const abakus = $derived(hatGeraet(spiel.stand, 'erbfolgeAbakus'));
  const vorschau = $derived.by((): NachwuchsVorschau | null => {
    if (!abakus || !mutterId || !vaterId) return null;
    try {
      return nachwuchsVorschau(spiel.stand, mutterId, vaterId);
    } catch {
      return null;
    }
  });
  const BEREICHE = { farbe: 'Farbe', muster: 'Muster', kopf: 'Kopf', koerper: 'Körper', fluegel: 'Flügel' } as const;
  const text = (a: Readonly<Record<LocusId, string | null>>): string => (Object.entries(a) as [LocusId, string | null][]).filter(([, w]) => w).map(([l, w]) => `${locusName(l)}: ${w}`).join(' · ');
</script>

{#if !abakus}
  <p class="leise klein">Erbfolge-Abakus fehlt.</p>
{:else if vorschau}
  <div class="kinder">
    {#each vorschau.kinder as k, i (i)}
      <figure class="kind" data-moegliches-kind style:width="{breite}px">
        <VorschauBild aussehen={k.aussehen} unbekannt={vorschau.unbekannt} alt="Mögliches Kind {i + 1}, {geschlechtText(k.geschlecht)}" {breite} {hoehe} />
        <figcaption class="klein"><strong>{geschlechtZeichen(k.geschlecht)} {geschlechtText(k.geschlecht)}</strong>{#if text(k.auspraegungen)}<details><summary>Gene</summary><span class="leise">{text(k.auspraegungen)}</span></details>{/if}</figcaption>
      </figure>
    {/each}
  </div>
  {#if vorschau.bekannteLoci.length === 0}
    <p class="klein leise">Noch kein Gen beider Eltern bekannt; die Bilder zeigen einen typischen {ARTEN[vorschau.grundlage].name}.</p>
  {:else}
    <p class="klein leise">Aus {anzahl(vorschau.bekannteLoci.length, 'Gen', 'Genen')}, {vorschau.bekannteLoci.length === 1 ? 'das' : 'die'} du bei beiden Eltern kennst.</p>
  {/if}
  {#if vorschau.unbekannt.length > 0}<p class="klein leise">„?“ heißt unbekannt: {vorschau.unbekannt.map((b) => BEREICHE[b]).join(', ')}.</p>{/if}
{/if}

<style>
  .kinder {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
    justify-content: center;
  }
  /* Geschlecht und „Gene“ auf einer Zeile; aufgeklappt stehen die Gene darunter */
  figcaption {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: baseline;
    column-gap: 0.6rem;
  }
  details[open] {
    flex-basis: 100%;
  }
  details {
    text-align: left;
  }
  summary {
    text-align: center;
    cursor: var(--zeiger-benutzen);
  }
  .kind {
    margin: 0;
    display: grid;
    gap: 0.2rem;
    text-align: center;
  }
</style>
