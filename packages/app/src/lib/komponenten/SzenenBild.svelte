<!--
  SzenenBild (ADR 0032): 3:2-Ausflugskulisse mit dem eigenen Drachen davor – je nach Bild als ganze Papierfigur
  (`ganz`), als großer Vordergrund-Anschnitt von Kopf und Hals (`nah`) oder reine Kulisse (`ohne`), an der freien
  Bildseite, die `SZENENBILD_LAGE` für das gezeigte Bild festlegt (Nachtrag 2026-12-07: nie vor dem Hauptmotiv).
  Die Kulisse ist ein Bedarfsbild (`vorladen: 'bedarf'`) und wird beim Öffnen gezielt nachgeladen.
  Haken: `data-szenenbild` (Manifest-Schlüssel der Kulisse), `data-szenen-drache` (`ganz` | `nah` | `ohne`),
  `data-szenen-seite` (`links` | `rechts`, ohne Drachen leer).
-->
<script lang="ts">
  import type { Aussehen } from '@drachen/kern';
  import { bildAuftrag } from '../bild-auftrag.svelte.ts';
  import { drachenRaumBild, drachenRaumBildSofort } from '../drachenbilder.ts';
  import { ladeBedarfsbilder } from '../vorladen/laden.ts';
  import { SZENEN_LAGEN, type SzenenDrache, type SzenenLage, szenenbildFigur, szenenbildLage } from '../../raeume/ausfluege.ts';
  import { bildUrl } from '../../raeume/bildquellen.ts';
  import type { BildId } from '../../raeume/typen.ts';
  import DrachenBild from './DrachenBild.svelte';

  interface Props {
    bildId: BildId;
    aussehen: Aussehen;
    alt: string;
    /** Größe relativ zum erwachsenen Tier (0–1); Jungtiere stehen kleiner vor der Kulisse. */
    skala?: number;
    /** Lage des Drachen für Bilder außerhalb der Ausflüge; sonst aus `SZENENBILD_LAGE`. */
    platz?: SzenenLage;
  }

  let { bildId, aussehen, alt, skala = 1, platz }: Props = $props();

  /** Darstellung und freie Seite gehören zum gezeigten Bild (`SZENENBILD_LAGE`), die Größe ebenso (`SZENENBILD_FIGUR`). */
  const lage = $derived(SZENEN_LAGEN[platz ?? szenenbildLage(bildId)]);
  const darstellung: SzenenDrache = $derived(lage.drache);
  const seite = $derived(lage.seite);
  const figur = $derived(szenenbildFigur(bildId));

  const dichte = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  const NAH_MASSE = { breite: 260, hoehe: 280 } as const;
  const skalaBegrenzt = $derived(Math.max(0.65, Math.min(1, skala)));

  /** Vollständigkeitsprüfung über alle Darstellungsarten (App-Regel 12). */
  const KULISSE_ALT_ZEIGEN = { ganz: false, nah: false, ohne: true } as const satisfies Readonly<Record<SzenenDrache, boolean>>;

  const nahAuftrag = bildAuftrag(() => {
    if (darstellung !== 'nah') return { sofort: () => '', laden: async () => '' };
    const o = { massstab: 1, dichte, portraet: NAH_MASSE, teilesatz: 'lebend' as const };
    return {
      sofort: () => drachenRaumBildSofort(aussehen, o)?.url ?? null,
      laden: () => drachenRaumBild(aussehen, o).then((b) => b.url),
    };
  });

  $effect(() => {
    void ladeBedarfsbilder([bildId]);
  });
</script>

<figure class="szenenbild" data-szenenbild={bildId} data-szenen-drache={darstellung} data-szenen-seite={seite ?? ''}>
  <img class="kulisse" src={bildUrl(bildId)} alt={KULISSE_ALT_ZEIGEN[darstellung] ? alt : ''} draggable="false" />
  {#if darstellung === 'ganz'}
    <div
      class="figur"
      class:rechts={seite === 'rechts'}
      style:--skala={skalaBegrenzt}
      style:--groesse={figur.groesse}
      style:left={seite === 'rechts' ? null : `${figur.rand}%`}
      style:right={seite === 'rechts' ? `${figur.rand}%` : null}
    >
      <DrachenBild {aussehen} {alt} breite={480} hoehe={360} grund="keiner" bodenschatten={true} aufBoden={true} />
    </div>
  {:else if darstellung === 'nah'}
    <div class="figur-nah" class:rechts={seite === 'rechts'} style:--skala={skalaBegrenzt} data-bild={nahAuftrag.stand}>
      {#if nahAuftrag.stand === 'fertig' && nahAuftrag.wert}
        <img
          class="nah-bild"
          src={nahAuftrag.wert}
          {alt}
          width={NAH_MASSE.breite}
          height={NAH_MASSE.hoehe}
          draggable="false"
        />
      {/if}
    </div>
  {/if}
</figure>

<style>
  .szenenbild {
    position: relative;
    margin: 0;
    width: 100%;
    aspect-ratio: 3 / 2;
    overflow: hidden;
    border: 1px solid var(--rand);
    border-radius: var(--rund-klein);
    background: var(--pergament-tief);
    box-shadow: 0 2px 8px rgb(60 40 15 / 0.16);
  }
  .kulisse {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    user-select: none;
  }
  .figur {
    position: absolute;
    bottom: 2%;
    width: calc(44% * var(--skala, 1) * var(--groesse, 1));
    pointer-events: none;
    filter: drop-shadow(0 3px 4px rgb(45 32 16 / 0.3));
  }
  /* Die Figur füllt ihre Spalte, auch über die Malgröße hinaus (große Bildschirme, vergrößerte Szenen). */
  .figur :global(.drachenbild) {
    width: 100%;
  }
  .figur-nah {
    position: absolute;
    left: 0;
    bottom: 0;
    width: calc(36% * var(--skala, 1));
    aspect-ratio: 260 / 280;
    pointer-events: none;
    filter: drop-shadow(2px 3px 5px rgb(45 32 16 / 0.34));
  }
  /* Rechts stehend blickt der Drache gespiegelt ins Bild hinein. */
  .figur.rechts,
  .figur-nah.rechts {
    transform: scaleX(-1);
  }
  .figur-nah.rechts {
    left: auto;
    right: 0;
  }
  .nah-bild {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: left bottom;
    user-select: none;
  }
</style>
