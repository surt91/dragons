<!--
  Beim Zuschauen an der Stelle der Kommandos: der Coach im Bild und die Zeile „Arenameister Bruno führt“. So ist klar,
  dass nicht der Spieler führt. Haken: `data-coach-fuehrt`.
-->
<script lang="ts">
  import { bild as bildEintrag, gibtBild } from '../../raeume/bilder.ts';
  import { bildUrl } from '../../raeume/bildquellen.ts';
  import { PORTRAET_RAHMEN, portraetAusschnitt } from '../../raeume/portraets.ts';
  import type { Kampfcoach } from './coach.ts';

  /** `spalte`: untereinander in der Spalte neben der Bühne, sonst nebeneinander im Band darunter. */
  let { coach, drache, spalte = false }: { coach: Kampfcoach; drache: string; spalte?: boolean } = $props();
  const lage = $derived(coach.bild?.startsWith('portraets/') && gibtBild(coach.bild)
    ? { url: bildUrl(coach.bild), ...portraetAusschnitt(coach.bild, bildEintrag(coach.bild)) } : null);
  const prozent = (x: number): string => `${(x * 100).toFixed(2)}%`;
</script>

<div class="coachbild" class:spalte data-coach-fuehrt>
  {#if lage}
    <div class="coachbild-rahmen" style:aspect-ratio="{PORTRAET_RAHMEN.breite} / {PORTRAET_RAHMEN.hoehe}">
      <img src={lage.url} alt="" style:width={prozent(lage.breite)} style:left={prozent(lage.links)} style:top={prozent(lage.oben)} />
    </div>
  {/if}
  <p><strong>{coach.name} führt</strong><br /><span class="klein">Du schaust {drache} zu.</span></p>
</div>

<style>
  .coachbild {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--a2) var(--a3);
  }
  .coachbild p {
    margin: 0;
  }
  .coachbild.spalte {
    flex-direction: column;
    text-align: center;
  }
  .coachbild-rahmen {
    position: relative;
    flex: none;
    width: 4.2rem;
    overflow: hidden;
    border: var(--rand);
    border-radius: var(--rund-klein);
    background: var(--pergament);
  }
  .spalte .coachbild-rahmen {
    width: 7rem;
  }
  /* Smartphone: In beiden Kampfarten steht er in der schmalen Spalte rechts neben dem Bild */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .coachbild {
      flex-direction: column;
      gap: var(--a1);
      text-align: center;
    }
  }
  .coachbild-rahmen img {
    position: absolute;
    max-width: none;
    height: auto;
  }
</style>
