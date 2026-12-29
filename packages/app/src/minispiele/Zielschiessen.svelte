<!--
  Zielschießen – Minispiel der Disziplin Zielschießen (ADR 0018) auf einer der drei Zielbahnen (Scheiben, Weitziele,
  Tonkrüge; Kulisse und Benennung in zielschiessen/kulisse.ts).

  Schnittstelle (gemeinsam für alle Minispiele, siehe typen.ts):
    Eingabe  { aussehen, werte, seed, assistenz? } und die Aufgabe des Kerns (`zielschiessAufgabe`: Zielbahn, Ziele,
             Wind, Führung des Drachen)
    Ausgabe  onergebnis({ ausfuehrung: { punkte }, ergebnis: Punkte, assistenz, teilwerte, dauer }); in einer Probe
             „alle Ziele“ (ADR 0045) { ausfuehrung: { gefallen }, ergebnis: gefallene Ziele }

  Der Drache steht als Papierfigur am Stand und speit beim Schuss Feuer (Bewegung `feuerspucken` der Darstellung).
  Die Punkte sind die Wertung (ADR 0021): Jeder Schuss zählt seinen Ring, die anderen Starter stehen mit ihren Punkten fest.
-->
<script lang="ts">
  import { type Aussehen, BAHN_REGEL, PROBEN_KULISSEN, type SchiessGegner, type Schiessformat, type Zielschiessaufgabe, duellant, schiessstand } from '@drachen/kern';
  import { mische } from '@drachen/darstellung';
  import Minispielrahmen from './Minispielrahmen.svelte';
  import ZielSpiel, { type ZielSpielGegner } from './zielschiessen/ZielSpiel.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { type SpielFigur, drachenSpielFigur } from '../lib/drachenbilder.ts';
  import Info from '../lib/komponenten/Info.svelte';
  import { type MinispielErgebnis, type MinispielProps, type ZielProbe, assistenzErgebnis } from './typen.ts';
  import type { Coach } from './coach.ts';
  import { PROBEN_ANSICHT } from './proben.ts';
  import { festkulisse } from './festkulisse.ts';
  import { ladeKulisse } from './kulissenbild.ts';
  import { formatEins } from '../lib/texte.ts';
  import { STAND_AUSSTATTUNG, ZIEL_KULISSE, zielBenennung } from './zielschiessen/kulisse.ts';
  import { FIGUR_MALGROESSE, type Schuetzenfigur } from './zielschiessen/zeichnen.ts';
  import { fuehrungText, windText, zieleAuftrag, zieleAusgang } from './zielschiessen/texte.ts';

  export interface ZielschiessenGegner extends SchiessGegner {
    readonly aussehen: Aussehen;
  }

  interface Props extends MinispielProps {
    /** Aufgabe des Kerns für diesen Start (`zielschiessAufgabe`). */
    aufgabe: Zielschiessaufgabe;
    /** Format des Zielschießens (`einzelbahn` oder `meisterschaft`, C10 / ADR 0043). */
    schiessformat?: Schiessformat;
    /** Gegner der Zielschieß-Meisterschaft (C10 / ADR 0043) für 3-Etappen-Cut und Scheibenduell. */
    schiessGegner?: readonly ZielschiessenGegner[];
    /** Probe im Abenteuer: eigener Titel und die Schwelle bzw. (ADR 0045) alle Ziele statt eines Gegnerfelds. */
    probe?: ZielProbe;
    /** Dem Personal zuschauen statt selbst zu führen. */
    coach?: Coach;
  }

  let {
    aussehen, seed, jahreszeit, assistenz = false, onergebnis, testmodus, haltBei, wiederholbar = false, aufgabe, schiessformat = 'einzelbahn', schiessGegner = [], feld = [], drache, gestuet, probe, coach,
  }: Props = $props();

  const kulisse = $derived(ZIEL_KULISSE[aufgabe.bahn]);
  const kulisseBild = $derived(probe ? PROBEN_ANSICHT[probe.kulisse].bild : festkulisse(`zielschiessen-${aufgabe.bahn}`, jahreszeit));
  $effect(() => { if (!assistenz) ladeKulisse(kulisseBild); });
  /** Wie die Ziele aussehen: in der Ranken-Probe als Dornenranken, sonst wie die Zielbahn. */
  const gestalt = $derived(probe ? PROBEN_ANSICHT[probe.kulisse].ziele : 'bahn');
  const benennung = $derived(zielBenennung(aufgabe.bahn, gestalt));
  const ausstattung = $derived(probe ? PROBEN_ANSICHT[probe.kulisse].ausstattung : STAND_AUSSTATTUNG);
  /** Wie viel Zeit bleibt: je Ziel oder für alle zusammen. */
  const zeitAngabe = $derived.by(() => {
    const rahmen = schiessstand.zeitrahmen(aufgabe.aufstellung);
    switch (rahmen) {
      case 'jeZiel': return `je ${formatEins(BAHN_REGEL[aufgabe.bahn].zeitJeZiel)} Sekunden`;
      case 'gesamt': return `zusammen ${formatEins(schiessstand.gesamtzeit({ aufgabe }))} Sekunden`;
      default: return rahmen satisfies never;
    }
  });
  const stand = $derived(schiessstand.erzeugeStand(aufgabe, seed));
  /** Was vor dem Start „zu schlagen“ ist: die Schwelle einer Punkte-Probe; bei „alle Ziele“ steht der Auftrag im Text. */
  const zuSchlagen = $derived.by(() => {
    if (!probe) return undefined;
    switch (probe.mass) {
      case 'ergebnis': return probe.schwelle;
      case 'ziele': return undefined;
      default: return probe.mass satisfies never;
    }
  });
  /** Auftrag einer Probe „alle Ziele“ (`null` sonst). */
  const auftrag = $derived.by(() => {
    if (!probe) return null;
    switch (probe.mass) {
      case 'ergebnis': return null;
      case 'ziele': return zieleAuftrag(gestalt, aufgabe);
      default: return probe.mass satisfies never;
    }
  });
  /** Überschrift des Ergebnisses in einer Probe „alle Ziele“: wie viele gefallen sind (sonst die Punkte, `undefined`). */
  const ergebnisWort = $derived.by((): ((e: MinispielErgebnis) => string) | undefined => {
    if (!probe) return undefined;
    switch (probe.mass) {
      case 'ergebnis': return undefined;
      case 'ziele': return (e) => zieleAusgang(gestalt, e.ergebnis ?? 0, aufgabe.ziele.length);
      default: return probe.mass satisfies never;
    }
  });

  /** Zeiten in der Bewegung `feuerspucken`: Einatmen bis 1,2 s, Flamme ab 1,4 s, voll bei etwa 1,8 s. */
  const EINATMEN = 1.2, SPUCKEN = 1.4, SPUCKEN_VOLL = 2.2, ZURUECK = 0.6;
  let figur = $state<Schuetzenfigur | null>(null);
  let geladen = $state(false);

  /** Stellung des Drachen in einer Phase des Spiels. */
  function alsFigur(sf: SpielFigur): Schuetzenfigur {
    const spucken = (z: schiessstand.Zustand) => sf.stellung('feuerspucken', Math.min(SPUCKEN_VOLL, SPUCKEN + (z.t - z.phaseSeit) * 1.6));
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
    drachenSpielFigur(aussehen, { bewegungen: ['ruhe', 'feuerspucken'], stand: { bewegung: 'ruhe', t: 0 }, passend: FIGUR_MALGROESSE, dichte: 2, teilesatz: 'lebend' })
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
  /** Finalgegner-Figur für das Scheibenduell der Zielschieß-Meisterschaft (C10, ADR 0043) vorladen. */
  let spielGegner = $state<ZielSpielGegner[]>([]);
  $effect(() => {
    if (assistenz || schiessGegner.length === 0) {
      spielGegner = [];
      return;
    }
    let aktuell = true;
    const finalist = duellant(schiessGegner);
    spielGegner = schiessGegner.map((g) => ({ ...g, figur: null }));
    if (finalist) {
      drachenSpielFigur(finalist.aussehen, { bewegungen: ['ruhe', 'feuerspucken'], stand: { bewegung: 'ruhe', t: 0 }, passend: FIGUR_MALGROESSE, dichte: 2, teilesatz: 'lebend' })
        .then(alsFigur, () => null)
        .then((f) => {
          if (!aktuell) return;
          spielGegner = schiessGegner.map((g) => ({ ...g, figur: g.name === finalist.name && g.gestuet === finalist.gestuet ? f : null }));
        });
    }
    return () => {
      aktuell = false;
    };
  });
</script>

<Minispielrahmen titel={probe ? PROBEN_KULISSEN[probe.kulisse].name : schiessformat === 'meisterschaft' ? 'Schießmeisterschaft · Ausscheidung & Duell' : kulisse.titel} disziplin="zielschiessen" {feld} schwelle={zuSchlagen} {ergebnisWort} {drache} {gestuet} info={probe ? 'probe' : 'schiessstand'} startText={coach ? 'Zuschauen' : 'Schießen beginnen'} assistenz={assistenz ? assistenzErgebnis() : null} automatisch={testmodus !== undefined} bereit={geladen} {wiederholbar} {onergebnis}>
  {#snippet vorschau()}
    <DrachenBild {aussehen} alt="Dein Drache am Schießstand" groesse="mittel" />
  {/snippet}
  {#snippet anleitung()}
    {#if coach}<p data-zuschauen><strong>{coach.name}</strong> führt {drache}, du schaust zu.</p>{:else}
    <ul>
      <li><span class="nur-tasten">Zielen mit Maus oder Pfeiltasten.</span><span class="nur-finger">Zum Zielen den Finger ins Bild legen und schieben.</span></li>
      <li><span class="nur-tasten">Maustaste oder <kbd>Leertaste</kbd> halten</span><span class="nur-finger">Roten Knopf halten</span> lädt, loslassen schießt.</li>
    </ul>
    {/if}
    {#if schiessformat === 'meisterschaft'}
      <p><strong>2 Weitziele (8→5), 2 Tonkrüge (5→2), dann Finalduell auf die große Scheibe.</strong></p>
      <p class="klein leise" data-bahn="meisterschaft">7 Schüsse in 3 Etappen · {windText(aufgabe.wind)}</p>
    {:else}
      <p><strong>{benennung.hinweis}</strong></p>
      <p class="klein leise" data-bahn={aufgabe.bahn}>
        {aufgabe.ziele.length} {benennung.ziele}, {zeitAngabe}{#if ausstattung.wind} · {windText(aufgabe.wind)}{/if}
      </p>
      {#if auftrag !== null}
        <p data-probe-auftrag><strong>{auftrag}</strong><Info von="probeAlleZiele" /></p>
      {:else}
        <p class="klein" data-hoechstpunkte>Höchstens {schiessstand.hoechstpunkte(aufgabe)} Punkte<Info von="schiesspunkte" />.</p>
      {/if}
    {/if}
    <p class="klein leise">
      Dein Drache:
      {#each fuehrungText(aufgabe.fuehrung) as e, i (e.name)}{i > 0 ? ' · ' : ''}{e.name} {e.wert}{/each}
    </p>
    {#if probe && PROBEN_ANSICHT[probe.kulisse].platzhalter}<p class="klein leise" data-platzhalter-kulisse>{PROBEN_ANSICHT[probe.kulisse].platzhalter}</p>{/if}
  {/snippet}
  {#snippet spiel(beenden)}
    <ZielSpiel {coach} {stand} {feld} {figur} schiessGegner={spielGegner} dracheName={drache} {seed} {gestalt} {probe} {kulisseBild} {ausstattung} {testmodus} {haltBei} onfertig={beenden} />
  {/snippet}
  {#snippet details(e)}
    <dl class="steckbrief">
      <dt>Treffer</dt>
      <dd>{e.teilwerte['treffer'] ?? 0} von {e.teilwerte['ziele'] ?? 0}{#if schiessstand.zerspringtAb(aufgabe.bahn) !== null}{' · '}zersprungen {e.teilwerte['zersprungen'] ?? 0}{/if}</dd>
      {#if (e.teilwerte['verpufft'] ?? 0) > 0}<dt>Verpufft</dt><dd>{e.teilwerte['verpufft']}</dd>{/if}
    </dl>
  {/snippet}
</Minispielrahmen>
