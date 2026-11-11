<!--
  Nachwuchs-Vorschau des Erbfolge-Abakus als Bilder (Paarungsbuch): einige mögliche Kinder, gezeichnet nur aus Genen,
  die bei beiden Eltern bekannt sind (`nachwuchsVorschau`). Bereiche mit unbekannten Genen tragen ein Fragezeichen.
-->
<script lang="ts">
  import { ARTEN, GERAETE, type LocusId, type NachwuchsVorschau, hatGeraet, nachwuchsVorschau } from '@drachen/kern';
  import VorschauBild from '../lib/komponenten/VorschauBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { formatGold, geschlechtText, geschlechtZeichen, locusName } from '../lib/texte.ts';

  interface Props {
    mutterId: string | undefined;
    vaterId: string | undefined;
  }

  let { mutterId, vaterId }: Props = $props();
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
  <p class="leise klein">Mögliche Kinder zeichnet der Erbfolge-Abakus im Labor ({formatGold(GERAETE.erbfolgeAbakus.preis)}) – aus den Genen, die du bei beiden Eltern kennst.</p>
{:else if vorschau}
  <div class="kinder">
    {#each vorschau.kinder as k, i (i)}
      <figure class="kind">
        <VorschauBild aussehen={k.aussehen} unbekannt={vorschau.unbekannt} alt="Mögliches Kind {i + 1}, {geschlechtText(k.geschlecht)}" breite={210} hoehe={136} />
        <figcaption class="klein"><strong>{geschlechtZeichen(k.geschlecht)} {geschlechtText(k.geschlecht)}</strong>{#if text(k.auspraegungen)}<br /><span class="leise">{text(k.auspraegungen)}</span>{/if}</figcaption>
      </figure>
    {/each}
  </div>
  <p class="klein leise">
    {#if vorschau.bekannteLoci.length === 0}
      Noch kein Gen ist bei beiden Eltern bekannt – die Bilder zeigen einen typischen {ARTEN[vorschau.grundlage].name}.
    {:else}
      Gezogen aus {vorschau.bekannteLoci.length} bei beiden Eltern bekannten Genen.
    {/if}
    {#if vorschau.unbekannt.length > 0}Mit „?“: unbekannte Gene ({vorschau.unbekannt.map((b) => BEREICHE[b]).join(', ')}) – dort zeigt das Bild einen typischen {ARTEN[vorschau.grundlage].name}{vorschau.unbekannt.includes('farbe') ? '; die Farbe ist deshalb entfärbt' : ''}.{/if}
  </p>
{/if}

<style>
  .kinder {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
    justify-content: center;
  }
  .kind {
    margin: 0;
    width: 210px;
    display: grid;
    gap: 0.2rem;
    text-align: center;
  }
</style>
