<!--
  Zielschießen – Minispiel der Disziplin Zielschießen (ADR 0018) auf einer der drei Zielbahnen (Scheiben, Weitziele,
  Tonkrüge; Kulisse und Benennung in zielschiessen/kulisse.ts).

  Schnittstelle (gemeinsam für alle Minispiele, siehe typen.ts):
    Eingabe  { aussehen, werte, seed, assistenz? } und die Aufgabe des Kerns (`zielschiessAufgabe`: Zielbahn, Ziele,
             Wind, Führung des Drachen)
    Ausgabe  onergebnis({ p ∈ [0, 1], assistenz, teilwerte, dauer })

  Der Drache steht als Papierfigur am Stand und speit beim Schuss Feuer (Bewegung `feuerspucken` der Darstellung);
  p vergleicht die Punkte mit Referenzschützen DESSELBEN Drachen auf derselben Aufgabe (ADR 0002).
-->
<script lang="ts">
  import type { Zielschiessaufgabe } from '@drachen/kern';
  import { mische } from '@drachen/darstellung';
  import Minispielrahmen from './Minispielrahmen.svelte';
  import ZielSpiel from './zielschiessen/ZielSpiel.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { type SpielFigur, drachenSpielFigur } from '../lib/drachenbilder.ts';
  import { type MinispielProps, P_SAUBER } from './typen.ts';
  import { formatP } from '../lib/format.ts';
  import { formatEins } from '../lib/texte.ts';
  import { BAHN_REGEL, type Zustand, erzeugeStand, referenz as berechneReferenz } from './zielschiessen/logik.ts';
  import { ZIEL_KULISSE } from './zielschiessen/kulisse.ts';
  import { FIGUR_RAHMEN, type Schuetzenfigur } from './zielschiessen/zeichnen.ts';
  import { fuehrungText, windText } from './zielschiessen/texte.ts';

  interface Props extends MinispielProps {
    /** Aufgabe des Kerns für diesen Start (`zielschiessAufgabe`). */
    aufgabe: Zielschiessaufgabe;
  }

  let { aussehen, seed, assistenz = false, onergebnis, testmodus, haltBei, wiederholbar = false, aufgabe }: Props = $props();

  const kulisse = $derived(ZIEL_KULISSE[aufgabe.bahn]);
  const stand = $derived(erzeugeStand(aufgabe, seed));
  const referenz = $derived(assistenz ? null : berechneReferenz(stand));

  /** Zeiten in der Bewegung `feuerspucken`: Einatmen bis 1,2 s, Flamme ab 1,4 s, voll bei etwa 1,8 s. */
  const EINATMEN = 1.2, SPUCKEN = 1.4, SPUCKEN_VOLL = 2.2, ZURUECK = 0.6;
  let figur = $state<Schuetzenfigur | null>(null);
  let geladen = $state(false);

  /** Stellung des Drachen in einer Phase des Spiels. */
  function alsFigur(sf: SpielFigur): Schuetzenfigur {
    const spucken = (z: Zustand) => sf.stellung('feuerspucken', Math.min(SPUCKEN_VOLL, SPUCKEN + (z.t - z.phaseSeit) * 1.6));
    return {
      breite: sf.bild.breite,
      hoehe: sf.bild.hoehe,
      mund: sf.flamme(sf.stellung('feuerspucken', SPUCKEN_VOLL))?.mund ?? null,
      zeichne(ctx, z, zeit) {
        const ruhe = sf.stellung('ruhe', Math.max(0, zeit));
        switch (z.phase) {
          case 'laden':
            sf.zeichne(ctx, sf.stellung('feuerspucken', EINATMEN * z.ladung));
            break;
          case 'flug':
            sf.zeichne(ctx, spucken(z));
            break;
          case 'treffer': {
            const u = Math.min(1, (z.t - z.phaseSeit) / ZURUECK);
            sf.zeichne(ctx, mische(sf.stellung('feuerspucken', SPUCKEN_VOLL), ruhe, u * u * (3 - 2 * u)));
            break;
          }
          case 'schwenk':
          case 'zielen':
          case 'fertig':
            sf.zeichne(ctx, ruhe);
            break;
          default:
            z.phase satisfies never;
        }
      },
    };
  }

  $effect(() => {
    if (assistenz) return;
    let aktuell = true;
    geladen = false;
    drachenSpielFigur(aussehen, { bewegungen: ['ruhe', 'feuerspucken'], stand: { bewegung: 'ruhe', t: 0 }, passend: { breite: FIGUR_RAHMEN.breite, hoehe: FIGUR_RAHMEN.hoehe }, dichte: 2 })
      .then(alsFigur, () => null)
      .then((f) => {
        if (!aktuell) return;
        figur = f;
        geladen = true;
      });
    return () => {
      aktuell = false;
    };
  });
</script>

<Minispielrahmen titel={kulisse.titel} info="schiessstand" startText="Schießen beginnen" {assistenz} automatisch={testmodus !== undefined} bereit={geladen} {wiederholbar} {onergebnis}>
  {#snippet vorschau()}
    <DrachenBild {aussehen} alt="Dein Drache am Schießstand" groesse="mittel" />
  {/snippet}
  {#snippet anleitung()}
    <ul>
      <li>Zielen mit Maus oder Pfeiltasten – das Kreuz zeigt den Einschlag.</li>
      <li>Maustaste oder <kbd>Leertaste</kbd> halten lädt, loslassen schießt.</li>
      <li>Am besten loslassen, wenn das Kreuz ruhig steht.</li>
    </ul>
    <p><strong>{kulisse.hinweis}</strong></p>
    <p class="klein leise" data-bahn={aufgabe.bahn}>
      {aufgabe.ziele.length} {kulisse.ziele}, je {formatEins(BAHN_REGEL[aufgabe.bahn].zeitJeZiel)} Sekunden · {windText(aufgabe.wind)}
    </p>
    <p class="klein leise">
      Dein Drache:
      {#each fuehrungText(aufgabe.fuehrung) as e, i (e.name)}{i > 0 ? ' · ' : ''}{e.name} {e.wert}{/each}
    </p>
  {/snippet}
  {#snippet spiel(beenden)}
    {#if referenz}
      <ZielSpiel {stand} {referenz} {figur} {seed} {testmodus} {haltBei} onfertig={beenden} />
    {/if}
  {/snippet}
  {#snippet details(e)}
    <dl class="steckbrief">
      <dt>Treffer</dt>
      <dd>{e.teilwerte['treffer'] ?? 0} von {e.teilwerte['ziele'] ?? 0}{#if BAHN_REGEL[aufgabe.bahn].wertung === 'krug'}{' · '}zersprungen {e.teilwerte['zersprungen'] ?? 0}{/if}</dd>
      <dt>Punkte</dt>
      <dd>{formatEins(e.teilwerte['punkte'] ?? 0)} · Bezug: sauber {formatEins(e.teilwerte['sauber'] ?? 0)} (p = {formatP(P_SAUBER)}), bestmöglich {formatEins(e.teilwerte['ideal'] ?? 0)} (p = 1)</dd>
      {#if (e.teilwerte['verpufft'] ?? 0) > 0}<dt>Verpufft</dt><dd>{e.teilwerte['verpufft']}</dd>{/if}
    </dl>
  {/snippet}
</Minispielrahmen>
