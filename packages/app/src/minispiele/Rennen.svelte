<!--
  Rennen – Minispiel der Renn-Disziplin, als Flugrennen oder Bodenrennen (`rennklasse`, ADR 0017): gleiche Mechanik,
  am Boden über den Felspfad mit Gang statt Flügelschlag (Kulisse und Benennung in rennen/kulisse.ts).

  Schnittstelle (gemeinsam für alle Minispiele, siehe typen.ts):
    Eingabe  { aussehen, werte, seed, assistenz?, feld? } + Aufgabe des Kerns (Strecke, Fahrwerte)
    Ausgabe  onergebnis({ ausfuehrung: { zeit }, ergebnis: Rennzeit, assistenz, teilwerte, dauer })

  Die Rennzeit ist die Wertung (ADR 0021): Alle Starter fliegen dieselbe Strecke, der Drache bestimmt Tempo, Ausdauer
  und Wendigkeit. Die anderen Starter sind schon geflogen; ihre Zeiten stehen als Marken auf der Streckenleiste.
-->
<script lang="ts">
  import { type Aussehen, type FeldRenngegner, PROBEN_KULISSEN, REFERENZ_AUSSEHEN, RENNLAUF, type Rennklasse, SCHRITTMACHER, STRECKENHILFEN, rennlauf } from '@drachen/kern';
  import Minispielrahmen from './Minispielrahmen.svelte';
  import RennSpiel, { type FeldGegnerStart } from './rennen/RennSpiel.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { GANGDAUER, flugZyklus, mische, weich } from '@drachen/darstellung';
  import { type SpielFigur, drachenSpielFigur, drachenSprite } from '../lib/drachenbilder.ts';
  import { bewegungReduziert } from '../lib/einstellungen.svelte.ts';
  import { formatProzent, formatSekunden, stufe } from '../lib/format.ts';
  import { type MinispielProps, type ProbenZiel, assistenzErgebnis, wert } from './typen.ts';
  import { PROBEN_ANSICHT, rennHintergrund } from './proben.ts';
  import { attributName } from '../lib/texte.ts';
  import { FLUG_UHR_START, flugUhrStellen, flugZeit } from './rennen/flug.ts';
  import { DRACHE_ANZEIGE, type Sprite, gegnerbilderVorab, ladeRennbilder } from './rennen/zeichnen.ts';
  import { Gegnerbilder } from './rennen/gegnerbilder.ts';
  import { spielflaechenDichte } from './spielschleife.svelte.ts';
  import { RENN_KULISSE, type RennHindernis } from './rennen/kulisse.ts';
  import type { Coach } from './coach.ts';
  import type { InfoSchluessel } from '../lib/katalog.ts';

  interface Props extends MinispielProps {
    /** Aussehen des Schrittmachers; Standard: ein Referenzdrache einer anderen Art. */
    rivaleAussehen?: Aussehen;
    /** Flug- oder Bodenrennen (aus der Veranstaltung). */
    rennklasse: Rennklasse;
    /** Aufgabe des Kerns: die Strecke der Veranstaltung und die Fahrwerte des Drachen. */
    strecke: rennlauf.Strecke;
    fahrwerte: rennlauf.Fahrwerte;
    /** Im Feldrennen (C8): alle Gegner mit Aussehen für den gleichzeitigen Lauf im Bild. */
    gegnerFeld?: readonly (FeldRenngegner & { readonly aussehen: Aussehen })[];
    /** Probe im Abenteuer: eigener Titel und die Schwelle statt eines Gegnerfelds. */
    probe?: ProbenZiel;
    /** Dem Personal zuschauen statt selbst zu führen. */
    coach?: Coach;
  }

  let {
    aussehen, werte, seed, jahreszeit, assistenz = false, onergebnis, testmodus, haltBei, wiederholbar = false, rivaleAussehen, rennklasse,
    strecke, fahrwerte, gegnerFeld = [], feld = [], drache = 'Dein Drache', gestuet, probe, coach,
  }: Props = $props();

  const kulisse = $derived(RENN_KULISSE[rennklasse]);
  const hintergrund = $derived(rennHintergrund(probe?.kulisse ?? null, rennklasse, jahreszeit));
  $effect(() => { if (!assistenz) ladeRennbilder(hintergrund.ebenen); });

  const hindernisHinweis = $derived(hindernisAnleitung(kulisse.hindernis));

  /** Anleitungszeile zu den Hindernissen: Tore mit Strafzeit bzw. das Gelände am Boden (ADR 0044, Erklärung im Katalog). */
  function hindernisAnleitung(h: RennHindernis): { readonly text: string; readonly info: InfoSchluessel | null } {
    switch (h.art) {
      case 'tore': return strecke.tore.length > 0
        ? { text: `${h.tore}: ${strecke.tore.length}, verpasst je ${formatSekunden(RENNLAUF.torStrafe)} Strafe`, info: null }
        : { text: h.ohneTore, info: null };
      case 'gelaende': return { text: `${h.brocken}, ${h.geroell} und ${h.platte} – keine Strafzeit, nur Tempo`, info: 'felspfad' };
      default: return h satisfies never;
    }
  }

  /** Zeilen der Auswertung zu den Hindernissen (Name, Wert). */
  function hindernisDetails(h: RennHindernis, t: Readonly<Record<string, number>>): [string, string][] {
    switch (h.art) {
      case 'tore': return strecke.tore.length > 0 ? [['Strafzeit', formatSekunden(t['strafzeit'] ?? 0)], [h.tore, formatProzent(t['tore'] ?? 0)]] : [];
      case 'gelaende': return [
        [`${h.brocken} gestreift`, String(t['gestreift'] ?? 0)], [`Auf ${h.platte}n`, formatSekunden(t['platte'] ?? 0)], [`Im ${h.geroell}`, formatSekunden(t['geroell'] ?? 0)],
      ];
      default: return h satisfies never;
    }
  }
  /** Schrittmacher: im Flugrennen ein Flieger einer anderen Art, am Boden ein Lindwurm. */
  const SCHRITTMACHER_AUSSEHEN: Readonly<Record<Rennklasse, (a: Aussehen) => Aussehen>> = {
    flug: (a) => (a.bauplan === 'himmel' ? REFERENZ_AUSSEHEN.wyvern : REFERENZ_AUSSEHEN.himmelsdrache),
    boden: () => REFERENZ_AUSSEHEN.lindwurm,
  };
  const gegner = $derived(rivaleAussehen ?? SCHRITTMACHER_AUSSEHEN[rennklasse](aussehen));
  /** Fliegt ein Schrittmacher mit (Zeitrennen) oder ohne (Renn-Probe, Feldrennen)? */
  const mitSchrittmacher = $derived(SCHRITTMACHER[strecke.schrittmacher].windschatten);
  const mitHilfen = $derived(STRECKENHILFEN[strecke.hilfen].hilfen);
  const istFeldrennen = $derived(gegnerFeld.length > 0);

  const SPRITE = { breite: 200, hoehe: 128, dichte: 2, teilesatz: 'lebend' } as const;
  /** Flugfigur, über Flügelschlag und Gleiten auf 200 Einheiten Breite eingepasst. */
  const FLUG = { passend: { breite: 200, hoehe: 400 }, anzeige: DRACHE_ANZEIGE, teilesatz: 'lebend' } as const;
  /** Gangfigur am Boden: lange, flache Drachen (Lindwurm) brauchen einen breiten Rahmen. */
  const GANG = { passend: { breite: 300, hoehe: 180 }, anzeige: DRACHE_ANZEIGE, teilesatz: 'lebend' } as const;
  /** Übergang zwischen Schlag und Gleiten (Sekunden). */
  const BLENDE = 0.3;
  /**
   * Bilder je Flügelschlag bzw. Gangzyklus der Gegner im Feldrennen: bei Reisetempo knapp 30 bzw. gut 20 je Sekunde.
   * Die Gangfolge ist doppelt so lang (s. u.) und soll trotzdem früh im Rennen fertig sein.
   */
  const BILDER_JE_ZYKLUS = { flug: 16, gang: 12 } as const;
  let sprite = $state<Sprite | null>(null);
  let rivale = $state<Sprite | null>(null);
  let feldStarts = $state<FeldGegnerStart[]>([]);
  let geladen = $state(false);
  const gegnerbilder = new Gegnerbilder();

  /**
   * Papierfigur als Sprite: Die Flugphase des Rennens treibt den Flügelschlag (eine Phase = ein Schlag bzw. ohne Flügel
   * eine Welle); Gleiten hält die Flügel in der Gleitstellung, der Wechsel wird kurz überblendet.
   */
  function alsSprite(sf: SpielFigur): Sprite {
    const g = sf.figur.glieder;
    const fluegel = g.schlagRuhe !== null, zyklus = flugZyklus(g);
    let uhr = FLUG_UHR_START, gleitet = false, wechsel = -Infinity;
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
            // Kehrt der Wechsel mitten in der Blende um, läuft sie von der erreichten Mischung zurück (weich ist symmetrisch).
            const bisher = (zeit - wechsel) / BLENDE;
            gleitet = neu;
            wechsel = bisher >= 0 && bisher < 1 ? zeit - (1 - bisher) * BLENDE : zeit;
          }
          // Beide Bewegungen laufen während der Blende weiter, keine wird auf einem Standbild eingefroren.
          const inBewegung = (g: boolean) => (g ? sf.stellung('gleiten', zeit) : sf.stellung('fliegen', flugZeit(uhr, zyklus)));
          const u = (zeit - wechsel) / BLENDE;
          const p = u >= 0 && u < 1 ? mische(inBewegung(!gleitet), inBewegung(gleitet), weich(u)) : inBewegung(gleitet);
          sf.zeichne(ctx, p);
        },
        folge: {
          gestalt: sf, zyklen: 1, bilderJeZyklus: BILDER_JE_ZYKLUS.flug,
          male: (ctx, n) => sf.zeichne(ctx, sf.stellung('fliegen', n * zyklus)),
          maleGleiten: fluegel ? (ctx) => sf.zeichne(ctx, sf.stellung('gleiten', 0)) : null,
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
        // Der Leib schlängelt halb so schnell, wie die Beine gehen: erst nach zwei Zyklen schließt sich die Folge
        folge: {
          gestalt: sf, zyklen: 2, bilderJeZyklus: BILDER_JE_ZYKLUS.gang,
          male: (ctx, n) => sf.zeichne(ctx, sf.stellung('gehen', n * GANGDAUER)),
          maleGleiten: null,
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
    const fremdLaden: Promise<Sprite | null> = mitSchrittmacher ? laden(gegner) : Promise.resolve(null);
    const feldLaden = Promise.allSettled(gegnerFeld.map((g) => laden(g.aussehen)));
    Promise.all([Promise.allSettled([laden(aussehen), fremdLaden]), feldLaden]).then(([[eigen, fremd], alleGegner]) => {
      if (!aktuell) return;
      sprite = eigen.status === 'fulfilled' ? eigen.value : null;
      rivale = fremd.status === 'fulfilled' ? fremd.value : null;
      feldStarts = gegnerFeld.map((g, i) => ({
        name: g.name, gestuet: g.gestuet, fahrwerte: g.fahrwerte, fuehrung: g.fuehrung, seed: g.seed, startY: g.startY,
        sprite: alleGegner[i]?.status === 'fulfilled' ? alleGegner[i].value : null,
      }));
      geladen = true;
      if (!bewegungReduziert()) gegnerbilderVorab(gegnerbilder, feldStarts.map((g) => g.sprite), spielflaechenDichte());
    });
    return () => {
      aktuell = false;
      gegnerbilder.leeren();
    };
  });

  /** Was der Spieler über seinen Drachen liest – je Rennklasse die Werte, die das Fahrverhalten tragen. */
  const eigenschaften = $derived(rennlauf.RENN_EIGENSCHAFTEN[rennklasse].map((id) => ({ name: attributName(id), wert: wert(werte, id) })));
</script>

<Minispielrahmen titel={probe ? PROBEN_KULISSEN[probe.kulisse].name : kulisse.titel} disziplin="rennen" {feld} schwelle={probe?.schwelle} {drache} {gestuet} info={probe ? 'probe' : kulisse.info} startText={coach ? 'Zuschauen' : probe ? kulisse.los : 'Rennen starten'} assistenz={assistenz ? assistenzErgebnis() : null} automatisch={testmodus !== undefined} bereit={geladen} {wiederholbar} {onergebnis}>
  {#snippet vorschau()}
    <DrachenBild {aussehen} alt="Dein Drache am Start" groesse="mittel" />
  {/snippet}
  {#snippet anleitung()}
    {#if coach}<p data-zuschauen><strong>{coach.name}</strong> führt {drache}, du schaust zu.</p>{/if}
    <ul>
      {#if !coach}
      <li><span class="nur-tasten"><kbd>↑</kbd> <kbd>↓</kbd> oder ziehen</span><span class="nur-finger">Daumen ins Bild legen, nach oben oder unten schieben</span>: {kulisse.hoch.toLowerCase()} und {kulisse.runter.toLowerCase()}</li>
      <li><span class="nur-tasten"><kbd>Leertaste</kbd> halten</span><span class="nur-finger">Roten Knopf halten</span>: {kulisse.sprint}</li>
      {/if}
      <li>{hindernisHinweis.text}{#if hindernisHinweis.info}<Info von={hindernisHinweis.info} />{/if}</li>
      {#if istFeldrennen}<li>Feldrennen: Alle {gegnerFeld.length + 1} Starter laufen zugleich – kein Schrittmacher, kein Windschatten.</li>{/if}
    </ul>
    <p class="klein leise">
      {drache}:
      {#each eigenschaften as e, i (e.name)}{i > 0 ? ' · ' : ''}{e.name} {stufe(e.wert).name}{/each}
    </p>
    <p class="klein" data-reisezeit>Im Reisetempo braucht er {formatSekunden(strecke.laenge / fahrwerte.reise)}<Info von="rennzeit" />.</p>
    {#if probe && PROBEN_ANSICHT[probe.kulisse].platzhalter}<p class="klein leise" data-platzhalter-kulisse>{PROBEN_ANSICHT[probe.kulisse].platzhalter}</p>{/if}
  {/snippet}
  {#snippet spiel(beenden)}
    <RennSpiel {strecke} {fahrwerte} {feld} gegnerFeld={feldStarts} {gegnerbilder} {sprite} {rivale} {seed} {coach} {drache} {rennklasse} ebenen={hintergrund.ebenen} kulisseBild={hintergrund.bild} {testmodus} {haltBei} onfertig={beenden} />
  {/snippet}
  {#snippet details(e)}
    <dl class="steckbrief">
      {#each hindernisDetails(kulisse.hindernis, e.teilwerte) as [name, wert] (name)}
        <dt>{name}</dt>
        <dd>{wert}</dd>
      {/each}
      <dt>Taktik</dt>
      <dd>
        {[
          `${kulisse.sprint} ${formatSekunden(e.teilwerte['sprint'] ?? 0)}`,
          ...(mitSchrittmacher ? [`${kulisse.windschatten} ${formatSekunden(e.teilwerte['windschatten'] ?? 0)}`] : []),
          ...(mitHilfen ? [`${kulisse.thermik} ${formatSekunden(e.teilwerte['thermik'] ?? 0)}`] : []),
        ].join(' · ')}
      </dd>
    </dl>
  {/snippet}
</Minispielrahmen>
