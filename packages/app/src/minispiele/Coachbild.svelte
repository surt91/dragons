<!--
  Beim Zuschauen an der Stelle der Kommandos: der Coach im Bild und die Zeile „Arenameister Bruno führt“. So ist klar,
  dass nicht der Spieler führt. Haken: `data-coach-fuehrt`.
-->
<script lang="ts">
  import { bild as bildEintrag, gibtBild } from '../raeume/bilder.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import { PORTRAET_RAHMEN, portraetAusschnitt } from '../raeume/portraets.ts';
  import type { Coach } from './coach.ts';

  /** `band`: nebeneinander unter der Bühne; `spalte`: untereinander daneben; `zeile`: flach, wo sonst eine Reihe Knöpfe steht. */
  let { coach, drache, art = 'band' }: { coach: Coach; drache: string; art?: 'band' | 'spalte' | 'zeile' } = $props();
  const lage = $derived(coach.bild?.startsWith('portraets/') && gibtBild(coach.bild)
    ? { url: bildUrl(coach.bild), ...portraetAusschnitt(coach.bild, bildEintrag(coach.bild)) } : null);
  const prozent = (x: number): string => `${(x * 100).toFixed(2)}%`;
</script>

<div class="coachbild {art}" data-coach-fuehrt>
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
  /* So hoch wie die Knöpfe, die hier sonst stehen: Das Bild springt nicht */
  .coachbild.zeile {
    flex-direction: row;
    height: var(--spielbuehne-zeile);
    text-align: left;
    line-height: 1.2;
  }
  .zeile .coachbild-rahmen {
    width: auto;
    height: 100%;
  }
  /* Smartphone: Überall steht er in der schmalen Spalte rechts neben dem Bild */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .coachbild,
    .coachbild.zeile {
      flex-direction: column;
      gap: var(--a1);
      height: auto;
      text-align: center;
    }
    .zeile .coachbild-rahmen {
      width: 4.2rem;
      height: auto;
    }
  }
  .coachbild-rahmen img {
    position: absolute;
    max-width: none;
    height: auto;
  }
</style>
