<!--
  Rennen – Minispiel der Renn-Disziplin (Flugrennen).

  Schnittstelle (gemeinsam für alle Minispiele, siehe typen.ts):
    Eingabe  { aussehen, werte, seed, assistenz? }  (+ optional rivaleAussehen)
    Ausgabe  onergebnis({ p ∈ [0, 1], assistenz, teilwerte, dauer })

  Geschwindigkeit, Wendigkeit und Ausdauer bestimmen das Flugverhalten; p vergleicht die
  eigene Zeit mit Referenzläufen DESSELBEN Drachen (ADR 0002).
-->
<script lang="ts">
  import { type Aussehen, REFERENZ_AUSSEHEN } from '@drachen/kern';
  import Minispielrahmen from './Minispielrahmen.svelte';
  import RennSpiel from './rennen/RennSpiel.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { type Stellung, flugZyklus, mische } from '@drachen/darstellung';
  import { type SpielFigur, drachenSpielFigur, drachenSprite } from '../lib/drachenbilder.ts';
  import { formatProzent, formatSekunden, stufe } from '../lib/format.ts';
  import { type MinispielProps, wert } from './typen.ts';
  import { RENNEN, erzeugeStrecke, fahrwerteAus, referenzzeiten } from './rennen/logik.ts';
  import { FLUG_UHR_START, flugUhrStellen, flugZeit } from './rennen/flug.ts';
  import type { Sprite } from './rennen/zeichnen.ts';

  interface Props extends MinispielProps {
    /** Aussehen des Schrittmachers; Standard: ein Referenzdrache einer anderen Art. */
    rivaleAussehen?: Aussehen;
  }

  let { aussehen, werte, seed, assistenz = false, onergebnis, testmodus, haltBei, wiederholbar = false, rivaleAussehen }: Props = $props();

  const fahrwerte = $derived(fahrwerteAus(werte));
  const strecke = $derived(erzeugeStrecke(seed, fahrwerte));
  const referenz = $derived(assistenz ? null : referenzzeiten(strecke, fahrwerte));
  const gegner = $derived(
    rivaleAussehen ?? (aussehen.bauplan === 'himmel' ? REFERENZ_AUSSEHEN.wyvern : REFERENZ_AUSSEHEN.himmelsdrache),
  );

  const SPRITE = { breite: 200, hoehe: 128, dichte: 2 };
  /** Flugfigur, über Flügelschlag und Gleiten auf 200 Einheiten Breite eingepasst. */
  const FLUG = { passend: { breite: 200, hoehe: 400 }, dichte: 2 };
  /** Übergang zwischen Schlag und Gleiten (Sekunden). */
  const BLENDE = 0.3;
  let sprite = $state<Sprite | null>(null);
  let rivale = $state<Sprite | null>(null);
  let geladen = $state(false);

  /**
   * Papierfigur als Sprite: Die Flugphase des Rennens treibt den Flügelschlag (eine Phase = ein Schlag bzw. ohne Flügel
   * eine Welle); Gleiten hält die Flügel in der Gleitstellung, der Wechsel wird kurz überblendet.
   */
  function alsSprite(sf: SpielFigur): Sprite {
    const g = sf.figur.glieder;
    const fluegel = g.schlagRuhe !== null, zyklus = flugZyklus(g);
    let uhr = FLUG_UHR_START, gleitet = false, wechsel = -Infinity;
    let alt: Stellung | null = null, letzte: Stellung | null = null;
    return {
      bild: sf.bild.canvas,
      breite: sf.bild.breite,
      hoehe: sf.bild.hoehe,
      figur: {
        anker: [sf.bild.anker[0] / sf.bild.breite, sf.bild.anker[1] / sf.bild.hoehe],
        gleitet: fluegel,
        zeichne(ctx, flug, zeit) {
          uhr = flugUhrStellen(uhr, flug.phase);
          const neu = fluegel && flug.gleiten;
          if (neu !== gleitet) {
            gleitet = neu;
            wechsel = zeit;
            alt = letzte;
          }
          let p = gleitet ? sf.stellung('gleiten', zeit) : sf.stellung('fliegen', flugZeit(uhr, zyklus));
          const u = (zeit - wechsel) / BLENDE;
          if (alt && u >= 0 && u < 1) p = mische(alt, p, u * u * (3 - 2 * u));
          letzte = p;
          sf.zeichne(ctx, p);
        },
      },
    };
  }

  /** Drache als Flugfigur; misslingt sie, ein ruhendes Bild wie bisher. */
  function laden(a: Aussehen): Promise<Sprite> {
    // Standbild: im Gleiten (mit Flügeln), sonst am Beginn der Welle
    const stand = { bewegung: a.fluegel > 0.05 ? 'gleiten' : 'fliegen', t: 0 } as const;
    return drachenSpielFigur(a, { ...FLUG, bewegungen: ['fliegen', 'gleiten'], stand }).then(alsSprite, () =>
      drachenSprite(a, SPRITE).then((bild) => ({ bild, breite: SPRITE.breite, hoehe: SPRITE.hoehe })),
    );
  }

  $effect(() => {
    if (assistenz) return;
    let aktuell = true;
    geladen = false;
    Promise.allSettled([laden(aussehen), laden(gegner)]).then(([eigen, fremd]) => {
      if (!aktuell) return;
      sprite = eigen.status === 'fulfilled' ? eigen.value : null;
      rivale = fremd.status === 'fulfilled' ? fremd.value : null;
      geladen = true;
    });
    return () => {
      aktuell = false;
    };
  });

  const eigenschaften = $derived([
    { name: 'Geschwindigkeit', wert: wert(werte, 'geschwindigkeit') },
    { name: 'Wendigkeit', wert: wert(werte, 'wendigkeit') },
    { name: 'Ausdauer', wert: wert(werte, 'ausdauer') },
  ]);
</script>

<Minispielrahmen titel="Flugrennen" info="flugrennen" startText="Rennen starten" {assistenz} automatisch={testmodus !== undefined} bereit={geladen} {wiederholbar} {onergebnis}>
  {#snippet vorschau()}
    <DrachenBild {aussehen} alt="Dein Drache am Start" groesse="mittel" />
  {/snippet}
  {#snippet anleitung()}
    <ul>
      <li><kbd>↑</kbd> <kbd>↓</kbd> oder ziehen: steuern</li>
      <li><kbd>Leertaste</kbd> halten: sprinten</li>
      <li>Tore: {strecke.tore.length}, verpasst je {formatSekunden(RENNEN.torStrafe)} Strafe</li>
    </ul>
    <p class="klein leise">
      Dein Drache:
      {#each eigenschaften as e, i (e.name)}{i > 0 ? ' · ' : ''}{e.name} {stufe(e.wert).name}{/each}
    </p>
  {/snippet}
  {#snippet spiel(beenden)}
    {#if referenz}
      <RennSpiel {strecke} {fahrwerte} {referenz} {sprite} {rivale} {seed} {testmodus} {haltBei} onfertig={beenden} />
    {/if}
  {/snippet}
  {#snippet details(e)}
    <dl class="steckbrief">
      <dt>Zeit</dt>
      <dd>
        {formatSekunden(e.teilwerte['zeit'] ?? 0)}
        {#if (e.teilwerte['strafzeit'] ?? 0) > 0}(inkl. {formatSekunden(e.teilwerte['strafzeit'] ?? 0)} Strafzeit){/if}
      </dd>
      <dt>Bezug</dt>
      <dd>sauber ohne Taktik {formatSekunden(e.teilwerte['sauber'] ?? 0)} (p = 0,30) · Referenz {formatSekunden(e.teilwerte['ideal'] ?? 0)} (p = 1)</dd>
      <dt>Tore</dt>
      <dd>{formatProzent(e.teilwerte['tore'] ?? 0)}</dd>
      <dt>Taktik</dt>
      <dd>
        Sprint {formatSekunden(e.teilwerte['sprint'] ?? 0)} · Windschatten {formatSekunden(e.teilwerte['windschatten'] ?? 0)} · Thermik
        {formatSekunden(e.teilwerte['thermik'] ?? 0)}
      </dd>
    </dl>
  {/snippet}
</Minispielrahmen>
