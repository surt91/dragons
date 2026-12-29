<!--
  Ringvorführung – Minispiel der Schau.

  Schnittstelle (gemeinsam für alle Minispiele, siehe typen.ts):
    Eingabe  { aussehen, werte, seed, assistenz? }  (+ optional richter bzw. richterKennung der Veranstaltung, staerken)
    Ausgabe  onergebnis({ ausfuehrung: p ∈ [0, 1], ergebnis: Richterpunkte, assistenz, teilwerte, dauer })

  Das Spiel misst die Ausführung relativ zum eigenen Drachen (ADR 0002); die Schau wertet im Korridor. Die Erscheinung
  steht vor der ersten Runde fest, nach jeder Runde hält der Richter die Punkte der Runde hoch; zusammen ergeben sie
  genau das Ergebnis in der Rangliste (ADR 0021, `schauErgebnis` des Kerns).
-->
<script lang="ts">
  import { type Aussehen, type Korridor, type SchauGegner, type Schauformat, ergebnisText, korridor, schauErgebnis, schauTeilpunkte } from '@drachen/kern';
  import Minispielrahmen from './Minispielrahmen.svelte';
  import Tafel from './Tafel.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import SchauSpiel, { type SchauSpielGegner } from './schau/SchauSpiel.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { GANGDAUER, mische } from '@drachen/darstellung';
  import { type SpielFigur, drachenSpielFigur, drachenSprite } from '../lib/drachenbilder.ts';
  import { formatProzent } from '../lib/format.ts';
  import { type MinispielProps, assistenzErgebnis } from './typen.ts';
  import { type Richter, type RichterFigur, type Staerken, erzeugeProgramm } from './schau/logik.ts';
  import type { RichterBild } from './richterpult.ts';
  import type { Coach } from './coach.ts';
  import type { Sprite } from './schau/zeichnen.ts';
  import { festkulisse } from './festkulisse.ts';
  import { ladeKulisse } from './kulissenbild.ts';
  import { bildUrl } from '../raeume/bildquellen.ts';

  export interface RingvorfuehrungGegner extends SchauGegner {
    readonly aussehen: Aussehen;
  }

  interface Props extends MinispielProps {
    /** Richter der Veranstaltung; ohne Angabe aus dem Seed erzeugt. */
    richter?: Richter;
    /** Kennung der Veranstaltung (Hash von Festtag und Veranstaltung): bestimmt, wer richtet; ohne Angabe der Seed. */
    richterKennung?: number;
    /** Format der Schau (`einzel` oder `meisterschaft`, C10 / ADR 0043). */
    schauformat?: Schauformat;
    /** Gegner der Schaumeisterschaft (C10 / ADR 0043) für Vorrunden-Cut und Finalring. */
    schauGegner?: readonly RingvorfuehrungGegner[];
    /** Stärken des Drachen (0–1); ohne Angabe vorläufig aus dem Aussehen geschätzt. */
    staerken?: Staerken;
    /** Dem Personal zuschauen statt selbst zu führen. */
    coach?: Coach;
    /**
     * Korridor, Basiswert, Rauschen und Teilwerte des Starts (Startvorbereitung); ohne Angabe (Entwicklerseite) ein
     * Beispiel. Aus den Teilwerten zeigt der Richter die Erscheinung in Teilen (`schauTeilpunkte`).
     */
    wertung?: { readonly korridor: Korridor; readonly basiswert: number; readonly rauschen: number; readonly werte: Readonly<Record<string, number>> };
  }

  let {
    aussehen, werte, seed, jahreszeit, assistenz = false, onergebnis, testmodus, haltBei, wiederholbar = false, richter, richterKennung, schauformat = 'einzel', schauGegner = [], staerken, wertung, coach, feld = [], drache, gestuet,
  }: Props = $props();

  const kulisseBild = $derived(festkulisse('schau', jahreszeit));
  $effect(() => { if (!assistenz) ladeKulisse(kulisseBild); });

  /** Beispiel für die Entwicklerseite: ein Drache mit Basiswert 70. */
  const BEISPIEL = {
    korridor: korridor(70, 50), basiswert: 70, rauschen: 0,
    werte: { standardtreue: 75, glanz: 80, symmetrie: 85, seltenheit: 20, gelassenheit: 50, praesentation: 40 },
  };
  const w = $derived(wertung ?? BEISPIEL);
  /** Richterpunkte bei einer Leistung p – genau so rechnet der Kern das Ergebnis. */
  const punkteBei = $derived((p: number) => schauErgebnis(w.korridor, w.basiswert, w.rauschen, p));

  /** Erscheinung in Teilen, wie der Richter sie vor der ersten Runde zeigt; zusammen genau `punkteBei(0)`. */
  const erscheinungTeile = $derived(schauTeilpunkte(w.werte, punkteBei(0)));
  const programm = $derived(erzeugeProgramm({ aussehen, werte, seed, richter, richterKennung, schauformat, staerken, erscheinungTeile: erscheinungTeile.length }));
  const unruheText = $derived(
    programm.unruhe < 0.2 ? 'gelassen' : programm.unruhe < 0.5 ? 'etwas unruhig' : programm.unruhe < 0.8 ? 'unruhig' : 'sehr unruhig',
  );

  const SPRITE_GROESSE = { breite: 300, hoehe: 192 };
  let sprite = $state<Sprite | null>(null);
  let spriteFehler = $state(false);

  /** Papierfigur als Sprite: geht so schnell, wie sie auf dem Ring vorankommt, und steht im Moment in der Ringmitte. */
  function alsSprite(sf: SpielFigur): Sprite {
    return {
      bild: sf.bild.canvas,
      breite: sf.bild.breite,
      hoehe: sf.bild.hoehe,
      figur: {
        boden: [sf.bild.boden[0] / sf.bild.breite, sf.bild.boden[1] / sf.bild.hoehe],
        gangWeite: sf.gangWeite,
        zeichne(ctx, zyklen, stehen, zeit) {
          const gehen = sf.stellung('gehen', zyklen * GANGDAUER), ruhe = sf.stellung('ruhe', zeit);
          sf.zeichne(ctx, stehen <= 0 ? gehen : stehen >= 1 ? ruhe : mische(gehen, ruhe, stehen));
        },
      },
    };
  }

  /** Drache als Standfigur; misslingt sie, ein ruhendes Bild wie bisher. */
  function laden(a: Aussehen = aussehen): Promise<Sprite> {
    return drachenSpielFigur(a, { bewegungen: ['gehen', 'ruhe'], stand: { bewegung: 'ruhe', t: 0 }, passend: SPRITE_GROESSE, dichte: 2, teilesatz: 'lebend' })
      .then(alsSprite, () => drachenSprite(a, { ...SPRITE_GROESSE, dichte: 2, teilesatz: 'lebend' }).then((bild) => ({ bild, ...SPRITE_GROESSE })));
  }

  /** Gemalte Figuren hinter dem Richterpult (eine im Alltag, beide Rollen im Dreier-Gremium). */
  let richterBild = $state<RichterBild | null>(null);
  let richterBilder = $state<Partial<Record<RichterFigur, RichterBild>>>({});
  let richterFertig = $state(false);
  $effect(() => {
    if (assistenz) return;
    let aktuell = true;
    richterBild = null;
    richterBilder = {};
    richterFertig = false;
    const rollen = [...new Set(programm.gremium.map((r) => r.figur))];
    Promise.all(rollen.map((rolle) => {
      const img = new Image();
      img.src = bildUrl(`figuren/${rolle}`);
      return img.decode().then(
        () => [rolle, { bild: img, breite: img.naturalWidth, hoehe: img.naturalHeight }] as const,
        (fehler: unknown) => {
          console.error('Richterfigur nicht geladen', fehler);
          return null;
        },
      );
    })).then((liste) => {
      if (!aktuell) return;
      const karte: Partial<Record<RichterFigur, RichterBild>> = {};
      for (const eintrag of liste) if (eintrag) karte[eintrag[0]] = eintrag[1];
      richterBilder = karte;
      richterBild = karte[programm.richter.figur] ?? null;
      richterFertig = true;
    });
    return () => {
      aktuell = false;
    };
  });

  /** Finalring-Gegner der Schaumeisterschaft: Sprites für die stärksten Vorrunden-Kandidaten vorladen. */
  let schauSpielGegner = $state<SchauSpielGegner[]>([]);
  $effect(() => {
    if (assistenz || schauGegner.length === 0) {
      schauSpielGegner = [];
      return;
    }
    let aktuell = true;
    const topNamen = new Set([...schauGegner].sort((a, b) => b.vorrunde - a.vorrunde).slice(0, 3).map((g) => g.name));
    schauSpielGegner = schauGegner.map((g) => ({ name: g.name, gestuet: g.gestuet, vorrunde: g.vorrunde, ergebnis: g.ergebnis, sprite: null }));
    Promise.all(schauGegner.map(async (g) => {
      const sp = topNamen.has(g.name) ? await laden(g.aussehen).catch(() => null) : null;
      return { name: g.name, gestuet: g.gestuet, vorrunde: g.vorrunde, ergebnis: g.ergebnis, sprite: sp };
    })).then((fertig) => {
      if (aktuell) schauSpielGegner = fertig;
    });
    return () => {
      aktuell = false;
    };
  });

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
  titel={schauformat === 'meisterschaft' ? 'Schaumeisterschaft · Große Kür' : 'Ringvorführung'}
  disziplin="schau"
  {feld}
  {drache}
  info="ringvorfuehrung"
  startText={coach ? 'Zuschauen' : 'Vorführung beginnen'}
  assistenz={assistenz ? assistenzErgebnis() : null}
  automatisch={testmodus !== undefined}
  bereit={(sprite !== null || spriteFehler) && richterFertig}
  {wiederholbar}
  {onergebnis}
>
  {#snippet vorschau()}
    <DrachenBild {aussehen} alt="Dein Drache vor der Vorführung" groesse="mittel" />
  {/snippet}
  {#snippet anleitung()}
    {#if coach}<p data-zuschauen><strong>{coach.name}</strong> führt {drache}, du schaust zu.</p>{/if}
    <ul>
      {#if !coach}
      <li><span class="nur-tasten"><kbd>Leertaste</kbd></span><span class="nur-finger">Knopf „Takt“</span>: im Takt laufen</li>
      <li><span class="nur-tasten"><kbd>1</kbd> bis <kbd>3</kbd></span><span class="nur-finger">Antippen</span>: wählen, was du zeigst</li>
      {/if}
      <li>{coach ? drache : 'Dein Drache'}: <strong>{unruheText}</strong></li>
      {#if programm.gremium.length > 1}
        <li>Richtergremium: {programm.gremium.map((r) => r.name).join(', ')}</li>
        <li>Ablauf: 2 Vorrunden (Top 3 weiter) + 2 Kür-Runden im Finalring</li>
      {:else}
        <li>Es richtet {programm.richter.name}.</li>
      {/if}
      <li>Dauer: etwa {Math.round(programm.ende)} Sekunden</li>
    </ul>
    <div data-erscheinung>
      <Tafel titel="Erscheinung" wert={ergebnisText('schau', punkteBei(0))} zeile="steht fest" />
      <Info von="richterpunkte" />
    </div>
  {/snippet}
  {#snippet spiel(beenden)}
    <SchauSpiel {programm} {kulisseBild} {sprite} {richterBild} {richterBilder} schauGegner={schauSpielGegner} dracheName={drache} {seed} {punkteBei} {erscheinungTeile} {coach} {testmodus} {haltBei} onfertig={beenden} />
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
