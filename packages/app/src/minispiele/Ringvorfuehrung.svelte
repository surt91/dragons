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
  import { drachenSprite } from '../lib/drachenbilder.ts';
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
  let sprite = $state<Sprite | null>(null);
  let spriteFehler = $state(false);

  $effect(() => {
    if (assistenz) return;
    let aktuell = true;
    sprite = null;
    drachenSprite(aussehen, { ...SPRITE_GROESSE, dichte: 2 }).then(
      (bild) => {
        if (aktuell) sprite = { bild, ...SPRITE_GROESSE };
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
    <p>Führe deinen Drachen im Takt durch den Ring und zeige dem Richter seine besten Seiten.</p>
    <ul>
      <li>
        <strong>Ringlauf:</strong> Drücke <kbd>Leertaste</kbd> (oder tippe auf „Takt“), wenn ein Pfotenabdruck die Marke
        erreicht. Dein Drache ist <strong>{unruheText}</strong> – je unruhiger, desto ungleichmäßiger der Schritt.
      </li>
      <li>
        <strong>Präsentation:</strong> Viermal wählst du mit <kbd>1</kbd>–<kbd>3</kbd>, was du zeigst. Gut ist, was dein
        Drache kann, was {programm.richter.name} mag und worauf sie oder er gerade achtet.
      </li>
      <li>Dauer: etwa {Math.round(programm.ende)} Sekunden.</li>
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
