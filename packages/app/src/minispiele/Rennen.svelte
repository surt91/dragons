<!--
  Rennen – Minispiel der Renn-Disziplin, als Flugrennen oder Bodenrennen (`rennklasse`, ADR 0017): gleiche Mechanik,
  am Boden über den Felspfad mit Gang statt Flügelschlag (Kulisse und Benennung in rennen/kulisse.ts).

  Schnittstelle (gemeinsam für alle Minispiele, siehe typen.ts):
    Eingabe  { aussehen, werte, seed, assistenz? }  (+ optional rivaleAussehen)
    Ausgabe  onergebnis({ p ∈ [0, 1], assistenz, teilwerte, dauer })

  Geschwindigkeit, Wendigkeit und Ausdauer bestimmen das Flugverhalten; p vergleicht die
  eigene Zeit mit Referenzläufen DESSELBEN Drachen (ADR 0002).
-->
<script lang="ts">
  import { type AttributId, type Aussehen, REFERENZ_AUSSEHEN, type Rennklasse } from '@drachen/kern';
  import Minispielrahmen from './Minispielrahmen.svelte';
  import RennSpiel from './rennen/RennSpiel.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { GANGDAUER, type Stellung, flugZyklus, mische } from '@drachen/darstellung';
  import { type SpielFigur, drachenSpielFigur, drachenSprite } from '../lib/drachenbilder.ts';
  import { formatProzent, formatSekunden, stufe } from '../lib/format.ts';
  import { type MinispielProps, wert } from './typen.ts';
  import { attributName } from '../lib/texte.ts';
  import { RENNEN, erzeugeStrecke, fahrwerteAus, referenzzeiten } from './rennen/logik.ts';
  import { FLUG_UHR_START, flugUhrStellen, flugZeit } from './rennen/flug.ts';
  import type { Sprite } from './rennen/zeichnen.ts';
  import { RENN_KULISSE } from './rennen/kulisse.ts';

  interface Props extends MinispielProps {
    /** Aussehen des Schrittmachers; Standard: ein Referenzdrache einer anderen Art. */
    rivaleAussehen?: Aussehen;
    /** Flug- oder Bodenrennen (aus der Veranstaltung). */
    rennklasse?: Rennklasse;
  }

  let {
    aussehen, werte, seed, assistenz = false, onergebnis, testmodus, haltBei, wiederholbar = false, rivaleAussehen, rennklasse = 'flug',
  }: Props = $props();

  const kulisse = $derived(RENN_KULISSE[rennklasse]);
  const fahrwerte = $derived(fahrwerteAus(werte, rennklasse));
  const strecke = $derived(erzeugeStrecke(seed, fahrwerte));
  const referenz = $derived(assistenz ? null : referenzzeiten(strecke, fahrwerte));
  /** Schrittmacher: im Flugrennen ein Flieger einer anderen Art, am Boden ein Lindwurm. */
  const SCHRITTMACHER: Readonly<Record<Rennklasse, (a: Aussehen) => Aussehen>> = {
    flug: (a) => (a.bauplan === 'himmel' ? REFERENZ_AUSSEHEN.wyvern : REFERENZ_AUSSEHEN.himmelsdrache),
    boden: () => REFERENZ_AUSSEHEN.lindwurm,
  };
  const gegner = $derived(rivaleAussehen ?? SCHRITTMACHER[rennklasse](aussehen));

  const SPRITE = { breite: 200, hoehe: 128, dichte: 2 };
  /** Flugfigur, über Flügelschlag und Gleiten auf 200 Einheiten Breite eingepasst. */
  const FLUG = { passend: { breite: 200, hoehe: 400 }, dichte: 2 };
  /** Gangfigur am Boden: lange, flache Drachen (Lindwurm) brauchen einen breiten Rahmen. */
  const GANG = { passend: { breite: 300, hoehe: 180 }, dichte: 2 };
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

  /**
   * Papierfigur im Gang (Bodenrennen): Die Phase des Rennens treibt die Schritte (eine Phase = ein Gangzyklus, beim
   * Lindwurm eine Welle des Leibs); gleiten gibt es am Boden nicht.
   */
  function alsGangSprite(sf: SpielFigur): Sprite {
    let uhr = FLUG_UHR_START;
    return {
      bild: sf.bild.canvas,
      breite: sf.bild.breite,
      hoehe: sf.bild.hoehe,
      figur: {
        anker: [sf.bild.anker[0] / sf.bild.breite, sf.bild.anker[1] / sf.bild.hoehe],
        gleitet: false,
        zeichne(ctx, flug) {
          uhr = flugUhrStellen(uhr, flug.phase);
          sf.zeichne(ctx, sf.stellung('gehen', flugZeit(uhr, GANGDAUER)));
        },
      },
    };
  }

  /** Drache als Flug- bzw. Gangfigur; misslingt sie, ein ruhendes Bild wie bisher. */
  function laden(a: Aussehen): Promise<Sprite> {
    const ruhend = () => drachenSprite(a, SPRITE).then((bild) => ({ bild, breite: SPRITE.breite, hoehe: SPRITE.hoehe }));
    if (kulisse.figur === 'gang') {
      return drachenSpielFigur(a, { ...GANG, bewegungen: ['gehen'], stand: { bewegung: 'gehen', t: 0 } }).then(alsGangSprite, ruhend);
    }
    // Standbild: im Gleiten (mit Flügeln), sonst am Beginn der Welle
    const stand = { bewegung: a.fluegel > 0.05 ? 'gleiten' : 'fliegen', t: 0 } as const;
    return drachenSpielFigur(a, { ...FLUG, bewegungen: ['fliegen', 'gleiten'], stand }).then(alsSprite, ruhend);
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

  /** Was der Spieler über seinen Drachen liest – je Rennklasse die Werte, die das Fahrverhalten tragen. */
  const EIGENSCHAFTEN: Readonly<Record<Rennklasse, readonly AttributId[]>> = {
    flug: ['geschwindigkeit', 'wendigkeit', 'ausdauer'],
    boden: ['geschwindigkeit', 'staerke', 'wendigkeit', 'ausdauer', 'panzerung'],
  };
  const eigenschaften = $derived(EIGENSCHAFTEN[rennklasse].map((id) => ({ name: attributName(id), wert: wert(werte, id) })));
</script>

<Minispielrahmen titel={kulisse.titel} info={kulisse.info} startText="Rennen starten" {assistenz} automatisch={testmodus !== undefined} bereit={geladen} {wiederholbar} {onergebnis}>
  {#snippet vorschau()}
    <DrachenBild {aussehen} alt="Dein Drache am Start" groesse="mittel" />
  {/snippet}
  {#snippet anleitung()}
    <ul>
      <li><kbd>↑</kbd> <kbd>↓</kbd> oder ziehen: {kulisse.hoch.toLowerCase()} und {kulisse.runter.toLowerCase()}</li>
      <li><kbd>Leertaste</kbd> halten: {kulisse.sprint}</li>
      <li>{kulisse.tore}: {strecke.tore.length}, verpasst je {formatSekunden(RENNEN.torStrafe)} Strafe</li>
    </ul>
    <p class="klein leise">
      Dein Drache:
      {#each eigenschaften as e, i (e.name)}{i > 0 ? ' · ' : ''}{e.name} {stufe(e.wert).name}{/each}
    </p>
  {/snippet}
  {#snippet spiel(beenden)}
    {#if referenz}
      <RennSpiel {strecke} {fahrwerte} {referenz} {sprite} {rivale} {seed} {rennklasse} {testmodus} {haltBei} onfertig={beenden} />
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
        {kulisse.sprint} {formatSekunden(e.teilwerte['sprint'] ?? 0)} · {kulisse.windschatten} {formatSekunden(e.teilwerte['windschatten'] ?? 0)} · {kulisse.thermik}
        {formatSekunden(e.teilwerte['thermik'] ?? 0)}
      </dd>
    </dl>
  {/snippet}
</Minispielrahmen>
