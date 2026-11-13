<!--
  Ringvorführung – Minispiel der Schau.

  Schnittstelle (gemeinsam für alle Minispiele, siehe typen.ts):
    Eingabe  { aussehen, werte, seed, assistenz? }  (+ optional richter, staerken)
    Ausgabe  onergebnis({ p ∈ [0, 1], assistenz, teilwerte, dauer })

  Das Spiel misst nur die Ausführung relativ zum eigenen Drachen (ADR 0002).
-->
<script lang="ts">
  import Minispielrahmen from './Minispielrahmen.svelte';
  import SchauSpiel from './schau/SchauSpiel.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { mische } from '@drachen/darstellung';
  import { type SpielFigur, drachenSpielFigur, drachenSprite } from '../lib/drachenbilder.ts';
  import { formatProzent } from '../lib/format.ts';
  import type { MinispielProps } from './typen.ts';
  import { type Richter, type Staerken, erzeugeProgramm } from './schau/logik.ts';
  import type { Sprite } from './schau/zeichnen.ts';

  interface Props extends MinispielProps {
    /** Richter der Veranstaltung; ohne Angabe aus dem Seed erzeugt. */
    richter?: Richter;
    /** Stärken des Drachen (0–1); ohne Angabe vorläufig aus dem Aussehen geschätzt. */
    staerken?: Staerken;
  }

  let { aussehen, werte, seed, assistenz = false, onergebnis, testmodus, haltBei, wiederholbar = false, richter, staerken }: Props = $props();

  const programm = $derived(erzeugeProgramm({ aussehen, werte, seed, richter, staerken }));
  const unruheText = $derived(
    programm.unruhe < 0.2 ? 'gelassen' : programm.unruhe < 0.5 ? 'etwas unruhig' : programm.unruhe < 0.8 ? 'unruhig' : 'sehr unruhig',
  );

  const SPRITE_GROESSE = { breite: 300, hoehe: 192 };
  /** Dauer eines Gangzyklus der Figur (Sekunden) – ein Zyklus je Schritt der Vorführung. */
  const GANG = 1.1;
  let sprite = $state<Sprite | null>(null);
  let spriteFehler = $state(false);

  /** Papierfigur als Sprite: geht im Takt der Schritte, steht im Moment in der Ringmitte (überblendet). */
  function alsSprite(sf: SpielFigur): Sprite {
    return {
      bild: sf.bild.canvas,
      breite: sf.bild.breite,
      hoehe: sf.bild.hoehe,
      figur: {
        boden: [sf.bild.boden[0] / sf.bild.breite, sf.bild.boden[1] / sf.bild.hoehe],
        zeichne(ctx, schritt, stehen, zeit) {
          const gehen = sf.stellung('gehen', schritt * GANG), ruhe = sf.stellung('ruhe', zeit);
          sf.zeichne(ctx, stehen <= 0 ? gehen : stehen >= 1 ? ruhe : mische(gehen, ruhe, stehen));
        },
      },
    };
  }

  /** Drache als Standfigur; misslingt sie, ein ruhendes Bild wie bisher. */
  function laden(): Promise<Sprite> {
    return drachenSpielFigur(aussehen, { bewegungen: ['gehen', 'ruhe'], stand: { bewegung: 'ruhe', t: 0 }, passend: SPRITE_GROESSE, dichte: 2 })
      .then(alsSprite, () => drachenSprite(aussehen, { ...SPRITE_GROESSE, dichte: 2 }).then((bild) => ({ bild, ...SPRITE_GROESSE })));
  }

  $effect(() => {
    if (assistenz) return;
    let aktuell = true;
    sprite = null;
    laden().then(
      (s) => {
        if (aktuell) sprite = s;
      },
      () => {
        // Ohne WebGL läuft das Spiel trotzdem, nur ohne Drachenbild
        if (aktuell) spriteFehler = true;
      },
    );
    return () => {
      aktuell = false;
    };
  });
</script>

<Minispielrahmen
  titel="Ringvorführung"
  info="ringvorfuehrung"
  startText="Vorführung beginnen"
  {assistenz}
  automatisch={testmodus !== undefined}
  bereit={sprite !== null || spriteFehler}
  {wiederholbar}
  {onergebnis}
>
  {#snippet vorschau()}
    <DrachenBild {aussehen} alt="Dein Drache vor der Vorführung" groesse="mittel" />
  {/snippet}
  {#snippet anleitung()}
    <ul>
      <li><kbd>Leertaste</kbd>: im Takt laufen</li>
      <li><kbd>1</kbd> bis <kbd>3</kbd>: wählen, was du zeigst</li>
      <li>Dein Drache: <strong>{unruheText}</strong></li>
      <li>Richter: {programm.richter.name}</li>
      <li>Dauer: etwa {Math.round(programm.ende)} Sekunden</li>
    </ul>
  {/snippet}
  {#snippet spiel(beenden)}
    <SchauSpiel {programm} {sprite} {seed} {testmodus} {haltBei} onfertig={beenden} />
  {/snippet}
  {#snippet details(e)}
    <dl class="steckbrief">
      <dt>Rhythmus</dt>
      <dd>{formatProzent(e.teilwerte['rhythmus'] ?? 0)} ({e.teilwerte['treffer']} von {e.teilwerte['schritte']} Schritten, {e.teilwerte['fehltritte']} Fehltritte)</dd>
      <dt>Präsentation</dt>
      <dd>{formatProzent(e.teilwerte['praesentation'] ?? 0)}</dd>
    </dl>
  {/snippet}
</Minispielrahmen>
