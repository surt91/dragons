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
  import { drachenSprite } from '../lib/drachenbilder.ts';
  import { formatProzent, formatSekunden, stufe } from '../lib/format.ts';
  import { type MinispielProps, wert } from './typen.ts';
  import { RENNEN, erzeugeStrecke, fahrwerteAus, referenzzeiten } from './rennen/logik.ts';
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
  let sprite = $state<Sprite | null>(null);
  let rivale = $state<Sprite | null>(null);
  let geladen = $state(false);

  $effect(() => {
    if (assistenz) return;
    let aktuell = true;
    geladen = false;
    Promise.allSettled([drachenSprite(aussehen, SPRITE), drachenSprite(gegner, SPRITE)]).then(([eigen, fremd]) => {
      if (!aktuell) return;
      sprite = eigen.status === 'fulfilled' ? { bild: eigen.value, breite: SPRITE.breite, hoehe: SPRITE.hoehe } : null;
      rivale = fremd.status === 'fulfilled' ? { bild: fremd.value, breite: SPRITE.breite, hoehe: SPRITE.hoehe } : null;
      geladen = true;
    });
    return () => {
      aktuell = false;
    };
  });

  const eigenschaften = $derived([
    { name: 'Geschwindigkeit', wirkung: 'Reise- und Sprinttempo', wert: wert(werte, 'geschwindigkeit') },
    { name: 'Wendigkeit', wirkung: 'Steigen und Sinken', wert: wert(werte, 'wendigkeit') },
    { name: 'Ausdauer', wirkung: 'Energievorrat und Erholung', wert: wert(werte, 'ausdauer') },
  ]);
</script>

<Minispielrahmen titel="Flugrennen" startText="Rennen starten" {assistenz} automatisch={testmodus !== undefined} bereit={geladen} {wiederholbar} {onergebnis}>
  {#snippet vorschau()}
    <DrachenBild {aussehen} alt="Dein Drache am Start" groesse="mittel" />
  {/snippet}
  {#snippet anleitung()}
    <p>Fliege durch alle {strecke.tore.length} Tore und teile deine Kräfte klug ein.</p>
    <ul>
      <li><strong>Steuern:</strong> <kbd>↑</kbd>/<kbd>↓</kbd> (oder <kbd>W</kbd>/<kbd>S</kbd>), mit Maus oder Finger im Bild ziehen.</li>
      <li><strong>Sprint:</strong> <kbd>Leertaste</kbd> halten. Kostet Ausdauer; ist sie leer, ist dein Drache kurz erschöpft.</li>
      <li><strong>Thermik</strong> füllt die Ausdauer auf. Im <strong>Windschatten</strong> des Schrittmachers wirst du mitgezogen und sprintest günstiger – einholen musst du ihn aber selbst.</li>
      <li>Verpasste Tore kosten {formatSekunden(RENNEN.torStrafe)} Strafzeit.</li>
    </ul>
    <p class="klein leise">
      Dein Drache:
      {#each eigenschaften as e, i (e.name)}{i > 0 ? ' · ' : ''}{e.name} {stufe(e.wert).name} ({e.wirkung}){/each}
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
