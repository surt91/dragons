<!--
  Laufender Kampf: Gang für Gang Ansage → Wahl → Ausführung → Treffer (ablauf.ts), gezeichnet auf der Spielbühne
  (zeichnen.ts, Figuren aus figur.ts). Der Spieler wählt ohne Zeitdruck eines der vier Kommandos – Tasten 1 bis 4, Pfeile
  und Eingabe, Maus oder Berührung –, mit 5 das Ruhige Auge, wenn sein Drache es kann. Die Leertaste überspringt die
  Bewegungen, H zeigt den Spickzettel, Escape pausiert. Die Kommandos stehen senkrecht neben der Bühne, je mit
  Info-Zeichen (was es schlägt, wovon es gekontert wird, woran man es beim Gegner erkennt). Der Gangbericht sagt, was im
  letzten Gang geschah und warum; eine Finte wird nach dem Gang aufgedeckt.

  Im Fenster füllt die Bühne den Bildschirm (ADR 0058): Der Bericht steht im unteren Band, der Spickzettel während der
  Ansage über dem eigenen Drachen. Ohne Fenster steht der Bericht unter den Kommandos, der Spickzettel unter der Bühne.

  Den Stand und die Ansagen liefert der Kern, die App zeigt sie nur.

  Haken: `data-phase` (ansage, wahl, ausfuehrung, treffer, ende), `data-gang`, `data-baender-eigen`,
  `data-baender-gegner`, `data-kommando` an den Knöpfen, `data-gangbericht`, `data-finte`, `data-spickzettel`.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { BAND_FARBEN } from '@drachen/darstellung';
  import {
    ARTEN, DISZIPLIN_NAMEN, KAMPF, KAMPFART_REGEL, KOMMANDO, KOMMANDOS, type Kampfart, type Kampfaufgabe, type Kommando, type Seite, kampfBilanz, kampfLage, kampfartVon, rundeErgebnis, kampf,
  } from '@drachen/kern';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import DrachenKopf from '../../lib/komponenten/DrachenKopf.svelte';
  import Info from '../../lib/komponenten/Info.svelte';
  import { bewegungReduziert, einstellungen } from '../../lib/einstellungen.svelte.ts';
  import { ausstieg } from '../ausstieg.svelte.ts';
  import Spielbuehne from '../Spielbuehne.svelte';
  import { Spielschleife, canvasAnpassen } from '../spielschleife.svelte.ts';
  import type { MinispielErgebnis, Testmodus } from '../typen.ts';
  import Spickzettel from './Spickzettel.svelte';
  import {
    type Ablauf, KAMPF_TEMPO, PHASE, beginne, berichtGang, gangNummer, kannSchauen, kannWaehlen, laufenderGang, schaue, sichtbareAnsage,
    sichtbareSeiten, testZuege, ueberspringe, waehle, weiter, zurueckZumErsten,
  } from './ablauf.ts';
  import type { Abriss, Bewegungswunsch, Kampfpaar } from './figur.ts';
  import type { KampfGegner } from './gegner.ts';
  import {
    KAMPFAUSGANG, type RichterTafel, type Sieger, siegerDesKampfs, ansageText, ausgangText, endTafel, fallendesBand, gangTafel, finteText, kommandoErklaerung, haengendeBaender, lageFuer, lageText, mattText, werteText,
  } from './texte.ts';
  import { KAMPF_BREITE, KAMPF_HOEHE, type KampfSeite, OHNE_FIGUR_ABSTAND, RING_DEKO_BAENDER, RING_DEKO_KO, type RingDeko, zeichneKampf } from './zeichnen.ts';
  import { HEBEN, type RichterBild } from '../richterpult.ts';
  import type { BildId } from '../../raeume/typen.ts';

  interface Props {
    aufgabe: Kampfaufgabe;
    /** Name des eigenen Drachen. */
    drache: string;
    gegner: KampfGegner;
    /** Beide Figuren im selben Maßstab (`null` ohne Grafik: schlichte Umrisse). */
    paar: Kampfpaar | null;
    /** Richter im Turnier/Ligakampf (`null` bei einer Abenteuer-Probe ohne Turnierrichter). */
    richter: { readonly name: string; readonly bild: RichterBild | null } | null;
    /** Gemalte 16:9-Kulisse: Kampfring der Jahreszeit bzw. Ort der Abenteuer-Probe (`null`: gezeichneter Kampfring). */
    kulisseBild: BildId | null;
    seed: number;
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let { aufgabe, drache, gegner, paar, richter, kulisseBild, seed, testmodus, haltBei, onfertig }: Props = $props();

  /**
   * Was die Bänder der füllenden Bühne vom Bild bedecken dürfen (`Spielbuehne`): nichts. Oben reicht der Hut des Richters
   * bis an den Rand, unten liegen die gefallenen Bänder im Sand. Auf 16:9 begrenzt ohnehin die Breite das Bild.
   */
  const BEDECKBAR = { oben: 0, unten: 0 } as const;
  /** Ausstieg des Fensters; ohne Fenster (Entwicklerseite) füllt die Bühne nicht, dann bleibt die alte Aufteilung. */
  const aus = ausstieg();
  const voll = aus !== null;

  let canvas = $state<HTMLCanvasElement | null>(null);
  let ab = $state.raw<Ablauf>(untrack(() => beginne(aufgabe, 0)));
  let jetzt = $state(0);
  /** Mit Pfeilen markiertes Kommando (Eingabe wählt es). */
  let markiert = $state(0);
  let ansage = $state('');
  let spickzettel = $derived(einstellungen.kampfSpickzettel);
  const zweispieler = untrack(() => !!aufgabe.zweispieler);
  const kampfart = untrack(() => kampfartVon(aufgabe));
  const artRegel = KAMPFART_REGEL[kampfart];
  const eigenName = $derived(zweispieler ? drache : undefined);
  const testListe = untrack(() => (testmodus ? testZuege(aufgabe, testmodus, seed) : null));
  const schleife = new Spielschleife(bild, { haltBei: untrack(() => haltBei) });
  const auge = untrack(() => !aufgabe.zweispieler && aufgabe.eigen.auge > 0);

  const seiten = $derived(sichtbareSeiten(ab));
  const aktiverSeite: KampfSeite = $derived(zweispieler && ab.amZug === 'gegner' ? 'gegner' : 'eigen');
  const aktiverKaempfer = $derived(aktiverSeite === 'gegner' ? aufgabe.gegner : aufgabe.eigen);
  const aktiverName = $derived(aktiverSeite === 'gegner' ? gegner.name : drache);
  const andererName = $derived(aktiverSeite === 'gegner' ? drache : gegner.name);
  /** Lage je Kommando (Kern): wie stark beide sind – was der Ausgang mitbestimmt, ohne die Absicht. */
  const ringDeko = $derived.by((): RingDeko | null => {
    if (richter === null) return null;
    const pool = kampfart === 'ko' ? RING_DEKO_KO : RING_DEKO_BAENDER;
    return pool[Math.abs(aufgabe.seed) % pool.length]!;
  });
  const lage = $derived(kampfLage(aufgabe));
  const gezeigt = $derived(sichtbareAnsage(ab));
  const bericht = $derived(berichtGang(ab));
  /** Bänder vor dem Gang, der im Bericht steht (für „welches Band fällt“). */
  const berichtVorher = $derived.by(() => {
    if (!bericht) return null;
    const vorher = ab.zustand.gaenge[bericht.nr - 1]?.nachher;
    return { eigen: vorher?.eigen.baender ?? KAMPF.baender, gegner: vorher?.gegner.baender ?? KAMPF.baender };
  });
  const bedenkzeit = $derived(ab.phase === 'wahl' ? jetzt - ab.seit : 0);

  function ansagen(a: Ablauf): void {
    const g = laufenderGang(a);
    switch (a.phase) {
      case 'ansage': {
        const s = sichtbareAnsage(a);
        if (s) ansage = `Gang ${gangNummer(a)}. ${s.sicher ? 'Ruhiges Auge: ' : ''}${ansageText(gegner.name, s)}`;
        break;
      }
      case 'treffer':
        if (g) ansage = `${ausgangText(g, gegner.name, { eigen: a.vorher.eigen.baender, gegner: a.vorher.gegner.baender }, eigenName, kampfart)} ${finteText(g, gegner.name) ?? ''}`;
        break;
      case 'ende': {
        const sieger = siegerDesKampfs(aufgabe, a.zustand);
        switch (kampfart) {
          case 'baender':
            if (zweispieler) {
              switch (sieger) {
                case 'eigen': ansage = `${drache} gewinnt! Beide verbeugen sich.`; break;
                case 'gegner': ansage = `${gegner.name} gewinnt! Beide verbeugen sich.`; break;
                case 'keiner': ansage = KAMPFAUSGANG.baender.keiner.ende; break;
                default: sieger satisfies never;
              }
            } else ansage = KAMPFAUSGANG.baender[sieger].ende;
            break;
          case 'ko':
            if (zweispieler) {
              switch (sieger) {
                case 'eigen': ansage = `${drache} gewinnt durch K. o.! ${gegner.name} sinkt erschöpft zu Boden.`; break;
                case 'gegner': ansage = `${gegner.name} gewinnt durch K. o.! ${drache} sinkt erschöpft zu Boden.`; break;
                case 'keiner': ansage = KAMPFAUSGANG.ko.keiner.ende; break;
                default: sieger satisfies never;
              }
            } else ansage = KAMPFAUSGANG.ko[sieger].ende;
            break;
          default: kampfart satisfies never;
        }
        break;
      }
      case 'wahl':
        if (zweispieler) ansage = `Gang ${gangNummer(a)}. Am Zug: ${a.amZug === 'gegner' ? gegner.name : drache}.`;
        break;
      case 'ausfuehrung':
        break;
      default:
        a.phase satisfies never;
    }
  }

  function setze(neu: Ablauf): void {
    if (neu === ab) return;
    const wechsel = neu.phase !== ab.phase || neu.blick !== ab.blick || neu.amZug !== ab.amZug;
    // Übersprungen bis zur Wahl: Die Ansage des neuen Gangs wird trotzdem vorgelesen
    const uebersprungen = neu.phase === 'wahl' && !PHASE[ab.phase].ansage;
    ab = neu;
    if (uebersprungen) ansagen({ ...neu, phase: zweispieler ? 'wahl' : 'ansage' });
    else if (wechsel) ansagen(neu);
  }

  // Die erste Ansage gleich vorlesen (spätere bei jedem Wechsel der Phase)
  untrack(() => ansagen(ab));

  function ende(spielzeit: number): void {
    schleife.beenden();
    const z = ab.zustand;
    const e = z.ergebnis!;
    const b = kampfBilanz(z);
    onfertig({
      ausfuehrung: { zuege: ab.zuege }, ergebnis: rundeErgebnis('kampf', e.wertung.eigen), assistenz: false, dauer: spielzeit,
      teilwerte: {
        gegner: rundeErgebnis('kampf', e.wertung.gegner), baenderEigen: z.eigen.baender, baenderGegner: z.gegner.baender,
        lpEigen: z.eigen.lp, lpGegner: z.gegner.lp, lpEigenMax: aufgabe.eigen.werte.lp, lpGegnerMax: aufgabe.gegner.werte.lp,
        sieg: e.sieger === 'eigen' ? 1 : e.sieger === 'gegner' ? -1 : 0,
        gaenge: b.gaenge, gewonnen: b.ausgang.gewonnen, verloren: b.ausgang.verloren, finten: b.finten, fintenDurchschaut: b.fintenDurchschaut,
      },
    });
  }

  function bild(spielzeit: number): void {
    jetzt = spielzeit;
    let neu = weiter(ab, spielzeit);
    // Testmodus: Der simulierte Spieler „überlegt“ kurz und gibt dann seinen Zug.
    if (testListe && neu.phase === 'wahl' && spielzeit - neu.seit >= KAMPF_TEMPO.testBedenkzeit) {
      const zug = testListe[neu.zuege.length];
      if (zug?.auge && !neu.blick) neu = schaue(aufgabe, neu, spielzeit);
      else if (zug) {
        const k = zweispieler && neu.amZug === 'gegner' ? zug.gegnerKommando! : zug.kommando;
        neu = waehle(aufgabe, neu, k, spielzeit);
      }
    }
    setze(neu);
    if (ab.phase === 'ende' && spielzeit - ab.seit >= KAMPF_TEMPO.ende && !schleife.beendet) ende(spielzeit);
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) zeichneKampf(ctx, canvasAnpassen(canvas, KAMPF_BREITE), bildDaten(spielzeit));
    }
  }

  /** Reicht die Kraft für keines der starken Kommandos (Vorstoß, Odem), keucht der Drache (Kern: `fehltKraft`). */
  const keucht = (k: Kampfaufgabe['eigen'], seite: Seite): boolean => kampf.fehltKraft(k, seite, 'vorstoss') && kampf.fehltKraft(k, seite, 'odem');

  /** Was die Figuren gerade tun, welche Bänder hängen, ob eines fällt und welche Tafel der Richter hebt. */
  function bildDaten(t: number) {
    const a = ab;
    const seit = t - a.seit;
    const g = laufenderGang(a);
    const s = sichtbareSeiten(a);
    const verloren = { eigen: KAMPF.baender - s.eigen.baender, gegner: KAMPF.baender - s.gegner.baender };
    let eigen: Bewegungswunsch = { art: 'bereit' }, gegnerW: Bewegungswunsch = { art: 'bereit' };
    let tE = seit;
    let tG = seit;
    const namen = { eigen: drache, gegner: gegner.name };
    let tafel: { inhalt: RichterTafel; t: number; senken: number } | null = null;
    let abrissE: Abriss | null = null, abrissG: Abriss | null = null;
    let schadenE: { readonly wert: number; readonly streif: boolean; readonly t: number } | null = null;
    let schadenG: { readonly wert: number; readonly streif: boolean; readonly t: number } | null = null;
    switch (a.phase) {
      case 'ansage':
      case 'wahl': {
        const an = sichtbareAnsage(a);
        if (an) gegnerW = { art: 'ansage', zeichen: an.grob, fein: an.fein };
        // In der Wahl steht die Haltung schon ganz, das feine Zeichen ist da
        if (a.phase === 'wahl') tG = KAMPF_TEMPO.ansage + seit;
        break;
      }
      case 'ausfuehrung':
        if (g) {
          eigen = { art: 'ausfuehrung', kommando: g.kommando };
          gegnerW = { art: 'ausfuehrung', kommando: g.gegnerKommando };
        }
        break;
      case 'treffer':
        if (g) {
          // Der Treffer fällt auf den Höhepunkt der Ausführung: Wer nicht getroffen ist, führt sie zu Ende (nach
          // gelungenem Ausweichen folgt der Schweifhieb); der andere zuckt getroffen zurück.
          const weiter = (k: typeof g.kommando, gewonnen: boolean): [Bewegungswunsch, number] =>
            gewonnen && k === 'ausweichen' ? [{ art: 'konter' }, seit] : [{ art: 'ausfuehrung', kommando: k }, KAMPF_TEMPO.ausfuehrung + seit];
          [eigen, tE] = weiter(g.kommando, g.ausgang === 'gewonnen');
          [gegnerW, tG] = weiter(g.gegnerKommando, g.ausgang === 'verloren');
          if (g.ausgang === 'gewonnen') {
            gegnerW = { art: 'getroffen' };
            tG = seit;
            if (artRegel.mitBaendern) abrissG = { band: fallendesBand(a.vorher.gegner.baender), seit };
          } else if (g.ausgang === 'verloren') {
            eigen = { art: 'getroffen' };
            tE = seit;
            if (artRegel.mitBaendern) abrissE = { band: fallendesBand(a.vorher.eigen.baender), seit };
          }
          if (!artRegel.mitBaendern) {
            const streif = g.ausgang === 'standgehalten';
            if (g.schaden.eigen > 0) schadenE = { wert: g.schaden.eigen, streif, t: seit };
            if (g.schaden.gegner > 0) schadenG = { wert: g.schaden.gegner, streif, t: seit };
          }
          // unten, bevor die nächste Ansage beginnt
          tafel = { inhalt: gangTafel(g, namen, kampfart), t: seit, senken: KAMPF_TEMPO.treffer - HEBEN };
        }
        break;
      case 'ende': {
        const sieger = siegerDesKampfs(aufgabe, a.zustand);
        eigen = ENDE[kampfart][sieger].eigen;
        gegnerW = ENDE[kampfart][sieger].gegner;
        tafel = { inhalt: endTafel(sieger, namen), t: seit, senken: Infinity };
        break;
      }
      default:
        a.phase satisfies never;
    }
    return {
      ringDeko, zeit: t, bewegung: !bewegungReduziert(), richter, kulisseBild, tafel,
      abstand: paar?.abstand ?? OHNE_FIGUR_ABSTAND,
      versatz: paar?.versatz ?? 0,
      eigen: {
        figur: paar?.eigen ?? null, wunsch: eigen, t: tE, baender: haengendeBaender(s.eigen.baender), verloren: verloren.eigen,
        abriss: abrissE, ohneBaender: !artRegel.mitBaendern, schaden: schadenE, keucht: keucht(aufgabe.eigen, s.eigen),
      },
      gegner: {
        figur: paar?.gegner ?? null, wunsch: gegnerW, t: tG, baender: haengendeBaender(s.gegner.baender), verloren: verloren.gegner,
        abriss: abrissG, ohneBaender: !artRegel.mitBaendern, schaden: schadenG, keucht: keucht(aufgabe.gegner, s.gegner),
      },
    };
  }

  function befehl(k: Kommando): void {
    if (schleife.pausiert || testListe) return;
    setze(waehle(aufgabe, ab, k, schleife.spielzeit()));
  }

  function auge_(): void {
    if (schleife.pausiert || testListe) return;
    setze(schaue(aufgabe, ab, schleife.spielzeit()));
  }

  function zurueck(): void {
    if (schleife.pausiert || testListe) return;
    setze(zurueckZumErsten(ab, schleife.spielzeit()));
  }

  function spickzettelUmschalten(): void {
    if (zweispieler) return;
    einstellungen.kampfSpickzettel = !einstellungen.kampfSpickzettel;
  }

  function taste(e: KeyboardEvent, gedrueckt: boolean): void {
    if (!gedrueckt) return;
    // Eingabe und Leertaste auf einem Knopf gehören dem Knopf
    if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof HTMLButtonElement) return;
    const n = Number(e.key);
    if (Number.isInteger(n) && n >= 1 && n <= KOMMANDOS.length) {
      markiert = n - 1;
      befehl(KOMMANDOS[n - 1]!);
    } else if (e.key === String(KOMMANDOS.length + 1) && auge) auge_();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') markiert = (markiert + KOMMANDOS.length - 1) % KOMMANDOS.length;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') markiert = (markiert + 1) % KOMMANDOS.length;
    else if (e.key === 'Enter') befehl(KOMMANDOS[markiert]!);
    else if (e.key === ' ') {
      if (!schleife.pausiert) setze(ueberspringe(ab, schleife.spielzeit()));
    } else if (e.key === 'h' || e.key === 'H') spickzettelUmschalten();
    else return;
    e.preventDefault();
  }

  /** Endhaltungen je Kampfart und Sieger (ADR 0028, ADR 0036). */
  const ENDE = {
    baender: {
      eigen: { eigen: { art: 'jubel' }, gegner: { art: 'verbeugen' } },
      gegner: { eigen: { art: 'verbeugen' }, gegner: { art: 'jubel' } },
      keiner: { eigen: { art: 'verbeugen' }, gegner: { art: 'verbeugen' } },
    },
    ko: {
      eigen: { eigen: { art: 'jubel' }, gegner: { art: 'niedergesunken' } },
      gegner: { eigen: { art: 'niedergesunken' }, gegner: { art: 'jubel' } },
      keiner: { eigen: { art: 'verbeugen' }, gegner: { art: 'verbeugen' } },
    },
  } as const satisfies Readonly<Record<Kampfart, Readonly<Record<Sieger, Readonly<Record<KampfSeite, Bewegungswunsch>>>>>>;

  /** Gangzahl in Teilen; `lang` entfällt, wo die Zeile knapp ist. */
  function gangAnzeige(nr: number): { readonly kopf: string; readonly lang: string; readonly ende: string } {
    switch (kampfart) {
      case 'baender': return { kopf: `Gang ${nr} von`, lang: ' höchstens', ende: ` ${KAMPF.gaenge}` };
      case 'ko': return { kopf: `Gang ${nr}`, lang: '', ende: '' };
      default: return kampfart satisfies never;
    }
  }

  /** Kraft in ganzen Punkten (die Kosten sind ganz; was fehlt, zählt nicht). */
  const kraftPunkte = (x: number): number => Math.floor(x + 1e-9);
  const schild = $derived(gegner.schild);
</script>

{#snippet baender(n: number, seite: KampfSeite)}
  <span class="kampf-baender {seite}" role="img" aria-label="{n} von {KAMPF.baender} Bändern">
    {#each { length: KAMPF.baender } as _, i (i)}<span class="kampf-band" class:weg={i >= n}></span>{/each}
  </span>
{/snippet}

{#snippet lpLeiste(lp: number, max: number, wer: string)}
  {@const anteil = Math.max(0, Math.min(1, lp / Math.max(1, max)))}
  <span class="kampf-lp" title="Lebenspunkte" role="progressbar" aria-label="{wer}: {lp} von {max} Lebenspunkten" aria-valuenow={lp} aria-valuemin={0} aria-valuemax={max}>
    <span class="kampf-lpleiste"><span class:niedrig={anteil <= 0.3} style:width="{anteil * 100}%"></span></span>
    <span class="ziffern klein kampf-lptext" style:--stellen={String(max).length}>{lp} / {max} LP</span>
  </span>
{/snippet}

{#snippet kraft(x: number, max: number, wer: string)}
  <span class="kampf-kraft" title="Kraft" aria-label="{wer}: Kraft {kraftPunkte(x)} von {kraftPunkte(max)}">
    <Piktogramm name="blitz" />
    <span class="kampf-kraftleiste"><span style:width="{Math.max(0, Math.min(1, x / Math.max(1, max))) * 100}%"></span></span>
    <span class="ziffern kampf-kraftzahl">{kraftPunkte(x)}</span>
  </span>
{/snippet}

{#snippet amZug()}
  <div class="kampf-am-zug" data-am-zug={aktiverSeite}>
    {#if ab.phase === 'wahl'}
      <span>Am Zug: <strong>{aktiverName}</strong> <span class="klein leise">{aktiverSeite === 'eigen' ? '(verdeckte Wahl)' : `${voll ? '' : '· '}${drache} hat gewählt`}</span></span>
      {#if aktiverSeite === 'gegner'}
        <button type="button" class="knopf leise klein" onclick={zurueck} disabled={!!testListe} data-zug-zurueck>{voll ? 'Wahl' : `Wahl von ${drache}`} ändern</button>
      {/if}
    {:else}
      <span class="klein leise">{drache} gegen {gegner.name}</span>
    {/if}
  </div>
{/snippet}

{#snippet gangbericht()}
  <div class="kampf-bericht" data-gangbericht={bericht?.nr ?? 'keiner'} aria-live="off">
    {#if bericht && berichtVorher}
      {@const finte = finteText(bericht, gegner.name)}
      <div>
        <p><strong>Gang {bericht.nr + 1}: {ausgangText(bericht, gegner.name, berichtVorher, eigenName, kampfart)}</strong></p>
        <p class="klein">{zweispieler ? drache : 'Du'}: {KOMMANDO[bericht.kommando].name} · {gegner.name}: {KOMMANDO[bericht.gegnerKommando].name}. {bericht.satz}</p>
      </div>
      <div class="klein">
        <p class="leise">{werteText(bericht, gegner.name, eigenName, kampfart)}</p>
        {#if finte}<p class="kampf-finte" data-finte={bericht.finte ? 'finte' : 'unruhe'}>{finte}</p>{/if}
      </div>
    {:else if zweispieler}
      <p class="klein leise">Zweispieler-Kampf: Zuerst wählt {drache} verdeckt, danach {gegner.name}.</p>
    {:else}
      <p class="klein leise">Schau, wie {gegner.name} ansetzt, und wähle dann, ohne Eile.<Info von="kampfAnsage" /></p>
    {/if}
  </div>
{/snippet}

{#snippet tastenhinweis()}
  <span class="klein leise kampf-tipp"><span><kbd>Leertaste</kbd> überspringt</span>{#if !zweispieler}{#if !voll}{' · '}{/if}<span><kbd>H</kbd> Spickzettel</span>{/if}</span>
{/snippet}

<!-- Füllende Bühne: Der Spickzettel gilt der Ansage. Während die Drachen kämpfen, gibt er das Bild frei. -->
{#snippet spickzettelBeimDeuten(ort: 'bild' | 'spalte')}
  {#if voll && !zweispieler && spickzettel && PHASE[ab.phase].ansage && !aus?.fragt}
    <div class="kampf-spickzettel-zettel {ort}" role="region" aria-label="Spickzettel">
      <Spickzettel figur={paar?.gegner ?? null} knapp />
    </div>
  {/if}
{/snippet}

<Spielbuehne
  {schleife}
  minispiel="kampf"
  beschreibung={zweispieler
    ? `Zweispieler-${DISZIPLIN_NAMEN.kampf}: ${drache} gegen ${gegner.name}. Erst wählt ${drache} verdeckt, dann ${gegner.name} (Tasten 1 bis 4, Pfeile und Eingabe oder Klick). Leertaste überspringt, Escape pausiert.`
    : `${DISZIPLIN_NAMEN.kampf} gegen ${gegner.name}. Tasten 1 bis 4 wählen ein Kommando${auge ? ', 5 das Ruhige Auge' : ''}, Pfeile und Eingabe ebenso; Leertaste überspringt, H öffnet den Spickzettel, Escape pausiert.`}
  bild={richter
    ? `Kampfring: links dein Drache ${drache}, rechts ${gegner.name}; hinten der Richter am Pult.`
    : `Kampfplatz: links dein Drache ${drache}, rechts ${gegner.name}.`}
  {ansage}
  bind:leinwand={canvas}
  mauszeiger="var(--zeiger-pfeil)"
  format={{ breite: KAMPF_BREITE, hoehe: KAMPF_HOEHE }}
  fuellend={BEDECKBAR}
  ontaste={taste}
  nebenEnde={!voll && PHASE[ab.phase].aufgeloest && !PHASE[ab.phase].ansage}
  data-kampfart={kampfart}
  data-phase={ab.phase}
  data-gang={gangNummer(ab)}
  data-baender-eigen={seiten.eigen.baender}
  data-baender-gegner={seiten.gegner.baender}
  data-lp-eigen={!artRegel.mitBaendern ? seiten.eigen.lp : undefined}
  data-lp-gegner={!artRegel.mitBaendern ? seiten.gegner.lp : undefined}
>
  {#snippet oben(pause)}
    <!-- Bänderfarben aus der Darstellung (`BAND_FARBEN`) als Stilvariablen für die Bänder-Anzeige -->
    {@const gang = gangAnzeige(gangNummer(ab))}
    <div class="kampf-kopf" class:eine-zeile={voll} class:mit-lp={!artRegel.mitBaendern} style:--band-eigen={BAND_FARBEN.eigen.grund} style:--band-gegner={BAND_FARBEN.gegner.grund}>
      <div class="kampf-partei" class:dran={zweispieler && ab.phase === 'wahl' && aktiverSeite === 'eigen'} data-partei="eigen">
        <strong class="kampf-name" title={drache}>{drache}</strong>
        {#if artRegel.mitBaendern}
          {@render baender(seiten.eigen.baender, 'eigen')}
        {:else}
          {@render lpLeiste(seiten.eigen.lp, aufgabe.eigen.werte.lp, drache)}
        {/if}
        {@render kraft(seiten.eigen.kraft, aufgabe.eigen.werte.kraft, drache)}
      </div>
      <span class="abzeichen kampf-gang" data-gangzahl>{gang.kopf}<span class="kampf-gang-lang">{gang.lang}</span>{gang.ende}</span>
      <div class="kampf-partei rechts" class:dran={zweispieler && ab.phase === 'wahl' && aktiverSeite === 'gegner'} data-partei="gegner">
        {@render kraft(seiten.gegner.kraft, aufgabe.gegner.werte.kraft, gegner.name)}
        {#if artRegel.mitBaendern}
          {@render baender(seiten.gegner.baender, 'gegner')}
        {:else}
          {@render lpLeiste(seiten.gegner.lp, aufgabe.gegner.werte.lp, gegner.name)}
        {/if}
        {#if schild}<DrachenKopf aussehen={gegner.aussehen} groesse={26} />{/if}
        <strong class="kampf-name" title="{gegner.name} · {ARTEN[gegner.art].name} · {gegner.gestuet}">{gegner.name}</strong>
      </div>
      <span class="kampf-knoepfe">
        {#if !zweispieler}
          <button class="knopf leise klein" type="button" onclick={spickzettelUmschalten} aria-expanded={spickzettel} data-spickzettel-knopf>
            <Piktogramm name="buch" /> Spickzettel
          </button>
        {/if}
        {@render pause()}
        {#if !voll}{@render tastenhinweis()}{/if}
      </span>
    </div>
  {/snippet}

  {#snippet ueberlagerung()}
    <div class="kampf-ecke">
      {@render spickzettelBeimDeuten('bild')}
      {#if gezeigt?.sicher}
        <p class="kampf-auge-marke" data-sicher><Piktogramm name="auge" /> Ruhiges Auge: Diese Ansage ist sicher.</p>
      {/if}
    </div>
    {#if einstellungen.kampfZeichenAnsagen && gezeigt && (ab.phase === 'wahl' || jetzt - ab.seit >= KAMPF_TEMPO.fein)}
      <p class="kampf-ansage-text" data-ansage-text>{ansageText(gegner.name, gezeigt)}</p>
    {/if}
    {#if !zweispieler && ab.phase === 'wahl' && bedenkzeit >= KAMPF_TEMPO.hinweis && !spickzettel}
      <p class="kampf-hinweis" data-bedenkzeit>Kein Grund zur Eile – der Spickzettel (<kbd>H</kbd>) zeigt die Zeichen.</p>
    {/if}
  {/snippet}

  {#snippet unten()}
    {#if voll}
      {@render gangbericht()}
    {:else}
      <div class="kampf-steuerung">
        {#if zweispieler && ab.phase !== 'ende'}{@render amZug()}{/if}
        {#if !zweispieler && spickzettel}
          <div class="kampf-spickzettel-feld" role="region" aria-label="Spickzettel">
            <Spickzettel figur={paar?.gegner ?? null} knapp />
          </div>
        {/if}
      </div>
    {/if}
  {/snippet}

  {#snippet neben()}
    <div class="kampf-seite" class:spalte={voll}>
      {#if voll && zweispieler}{@render amZug()}{/if}
      <div class="kampf-kommandos" role="group" aria-label="Kommandos">
        {#each KOMMANDOS as k, i (k)}
          {@const kosten = aktiverKaempfer.kosten[k]}
          {@const matt = kampf.fehltKraft(aktiverKaempfer, seiten[aktiverSeite], k)}
          {@const kLage = lageFuer(lage[k], aktiverSeite)}
          <div class="kampf-kommando-zeile">
            <button
              type="button" class="knopf kampf-kommando" class:markiert={markiert === i} class:matt
              data-kommando={k} disabled={!kannWaehlen(ab) || !!testListe}
              onclick={() => { markiert = i; befehl(k); }}
            >
              <span class="kampf-kommando-kopf">
                <span class="kampf-taste" aria-hidden="true">{i + 1}</span> <strong>{KOMMANDO[k].name}</strong>
                <span class="klein kampf-lage {kLage.ueberlegen}" data-lage={kLage.ueberlegen} title="{lageText(kLage, andererName)}: {zweispieler ? aktiverName : 'Dein Drache'} {kLage.eigen}, {andererName} {kLage.gegner}">{lageText(kLage, null)}</span>
                <span class="klein kampf-kosten" title="Kraft"><Piktogramm name="blitz" />{String(kosten).replace('.', ',')}<span class="unsichtbar"> Kraft</span></span>
              </span>
              {#if matt}<span class="klein kampf-matt" title="Zu wenig Kraft">{#if voll}<Piktogramm name="blitz" />{/if}<span class:unsichtbar={voll}>zu wenig Kraft: </span>{mattText()}</span>{/if}
            </button>
            <Info erklaerung={kommandoErklaerung(k)} />
          </div>
        {/each}
        {#if auge}
          <div class="kampf-kommando-zeile">
            <button type="button" class="knopf kampf-kommando kampf-auge" data-ruhiges-auge disabled={!kannSchauen(ab) || !!testListe} onclick={auge_}>
              <span class="kampf-kommando-kopf">
                <span class="kampf-taste" aria-hidden="true">{KOMMANDOS.length + 1}</span> <strong>Ruhiges Auge</strong>
                <span class="klein kampf-kosten">{ab.zustand.augeUebrig > 0 && !ab.blick ? 'einmal je Kampf' : 'eingesetzt'}</span>
              </span>
            </button>
            <Info von="ruhigesAuge" />
          </div>
        {/if}
      </div>
      {#if voll}
        {@render spickzettelBeimDeuten('spalte')}
        {@render tastenhinweis()}
      {:else}
        {@render gangbericht()}
      {/if}
    </div>
  {/snippet}
</Spielbuehne>

<style>
  .kampf-kopf {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--a2) var(--a3);
  }
  .kampf-partei {
    display: flex;
    align-items: center;
    gap: var(--a2);
    flex: 1 1 auto;
    min-width: 0;
  }
  .kampf-partei.rechts {
    justify-content: flex-end;
  }
  .kampf-knoepfe {
    display: flex;
    align-items: center;
    gap: var(--a2);
    flex: 0 0 auto;
  }
  .kampf-baender {
    display: inline-flex;
    gap: 3px;
  }
  .kampf-band {
    width: 0.8rem;
    height: 0.8rem;
    border-radius: 50%;
    border: 1.5px solid var(--tinte);
  }
  .eigen .kampf-band {
    background: var(--band-eigen);
  }
  .gegner .kampf-band {
    background: var(--band-gegner);
  }
  .kampf-band.weg {
    background: transparent;
    opacity: 0.4;
  }
  .kampf-lp {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  .kampf-lpleiste {
    display: inline-block;
    width: 6.2rem;
    height: 0.65rem;
    border-radius: 999px;
    border: 1px solid var(--tinte);
    background: rgb(90 62 30 / 0.16);
    overflow: hidden;
  }
  .kampf-lpleiste span {
    display: block;
    height: 100%;
    background: var(--rote-tinte);
    transition: width 0.35s ease-out;
  }
  .kampf-lpleiste span.niedrig {
    background: var(--fehler);
  }
  .kampf-kraft {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
  }
  .kampf-kraftleiste {
    display: inline-block;
    width: 4.5rem;
    height: 0.5rem;
    border-radius: 999px;
    background: rgb(90 62 30 / 0.15);
    overflow: hidden;
  }
  .kampf-kraftleiste span {
    display: block;
    height: 100%;
    background: var(--moos);
  }
  /* Kommandos, Bericht und Tasten stehen neben der Bühne (Spielbuehne `neben`), nie über den Figuren; der Spickzettel
     klappt unter der Bühne auf */
  .kampf-seite {
    display: grid;
    gap: var(--a2);
    align-content: center;
    min-height: 100%;
  }
  .kampf-spickzettel-feld {
    padding-top: var(--a1);
  }
  /* Kommandos senkrecht und knapp; das Info-Zeichen steht neben dem Knopf, nicht darin */
  .kampf-kommandos {
    display: grid;
    gap: 0.2rem;
  }
  .kampf-kommando-zeile {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: var(--a1);
  }
  /* knappes Etikett: schmalerer Rand als der übliche Knopf */
  .kampf-kommando.knopf {
    width: 100%;
    justify-content: stretch;
    border-width: 8px;
    border-image-width: 8px;
    line-height: 1.05;
    white-space: normal;
    overflow-wrap: anywhere;
    display: grid;
    justify-items: start;
    gap: 0.1rem;
    text-align: left;
    padding: 0.1rem var(--a2);
    min-height: 0;
  }
  .kampf-bericht {
    min-height: 2.6em;
  }
  .kampf-kommando.markiert {
    outline: 3px solid var(--fokus);
    outline-offset: 1px;
  }
  .kampf-kommando-kopf {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    width: 100%;
  }
  .kampf-kommando-kopf .kampf-lage {
    margin-left: auto;
  }
  .kampf-kosten {
    display: inline-flex;
    align-items: center;
    gap: 0.1em;
    min-width: 2.6em;
    justify-content: flex-end;
  }
  .kampf-auge .kampf-kosten {
    margin-left: auto;
  }
  .kampf-taste {
    display: inline-grid;
    place-items: center;
    min-width: 1.4em;
    padding: 0 0.2em;
    border: 1.5px solid currentColor;
    border-radius: var(--rund);
    font-size: var(--groesse-klein);
    line-height: 1.3;
  }
  /* Die Lage als helles Schild auf dem roten Knopf: dunkle Tinte auf Papier, grün bzw. rot nur mit gutem Kontrast
     (Spieltest 2, Nr. 18) */
  .kampf-lage {
    display: inline-block;
    padding: 0 var(--a1);
    border-radius: var(--rund-klein);
    background: var(--papier-hell);
    color: var(--tinte);
  }
  .kampf-lage.ich {
    color: var(--moos);
    font-weight: 600;
  }
  .kampf-lage.er {
    color: var(--glut-tief);
    font-weight: 600;
  }
  .kampf-matt {
    padding: 0 var(--a1);
    border-radius: var(--rund-klein);
    background: var(--papier-hell);
    color: var(--fehler);
    font-weight: 600;
  }
  .kampf-auge {
    border-color: var(--glut-tief);
  }
  .kampf-bericht p {
    margin: 0;
    max-width: none;
  }
  .kampf-finte {
    color: var(--glut-tief);
    font-weight: 600;
  }
  .kampf-tipp {
    margin: 0;
  }
  /* Obere Ecke über dem eigenen Drachen: Spickzettel und Ruhiges Auge, weit weg von der Ansage des Gegners. Bis zum
     Pult des Richters (`PULT_RAND` in richterpult.ts). */
  .kampf-ecke {
    position: absolute;
    top: var(--a2);
    left: var(--a2);
    width: calc(40% - var(--a2));
    display: grid;
    justify-items: start;
    gap: var(--a2);
  }
  .kampf-spickzettel-zettel.bild {
    max-width: 27rem;
    padding: var(--a1) var(--a2);
    line-height: 1.25;
    border: var(--rand);
    border-radius: var(--rund);
    background: var(--papier-hell);
    box-shadow: var(--schatten);
  }
  /* Steht die Marke „Ruhiges Auge“ darunter, bleibt jede Ansage in einer Zeile (große Schrift auf kleinem Bildschirm,
     `cqi` misst die Breite des Bildes): Mit Umbrüchen reichte die Marke bis auf den Drachen */
  .kampf-ecke:has(.kampf-auge-marke) .kampf-spickzettel-zettel :global(.klein) {
    font-size: min(var(--groesse-klein), 1.58cqi);
  }
  .kampf-spickzettel-zettel.spalte {
    display: none;
  }
  /* Schmale Fläche: Über dem kleinen Bild verdeckte er die Drachen, darum steht er unter den Kommandos */
  @container spielbuehne (max-width: 52rem) {
    .kampf-spickzettel-zettel.bild { display: none; }
    .kampf-spickzettel-zettel.spalte { display: block; }
  }
  .kampf-auge-marke {
    white-space: nowrap;
    margin: 0;
    padding: var(--a1) var(--a3);
    border-radius: var(--rund);
    border: 2px solid var(--glut-tief);
    background: var(--pergament);
    color: var(--glut-tief);
    font-weight: 600;
  }
  .kampf-ansage-text {
    position: absolute;
    bottom: var(--a3);
    right: var(--a3);
    max-width: 50%;
    margin: 0;
    padding: var(--a1) var(--a3);
    border-radius: var(--rund);
    background: var(--pergament);
    border: var(--rand);
    font-weight: 600;
  }
  .kampf-hinweis {
    position: absolute;
    top: var(--a3);
    left: 50%;
    transform: translateX(-50%);
    margin: 0;
    padding: var(--a1) var(--a3);
    border-radius: var(--rund);
    background: var(--pergament);
    border: var(--rand);
  }
  .kampf-partei.dran .kampf-name {
    text-decoration: underline 2px var(--glut-tief);
    text-underline-offset: 0.2em;
  }
  .kampf-am-zug {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--a2);
    margin-bottom: var(--a1);
  }

  /* Füllende Bühne, oberes Band: eine Zeile. Beide Parteien sind gleich breit, damit die Gangzahl nie rückt; ein sehr
     langer Name wird gekürzt (ganz steht er im Titel und im Bericht). */
  .eine-zeile {
    flex-wrap: nowrap;
    white-space: nowrap;
  }
  .eine-zeile .kampf-partei {
    flex: 1 1 0;
  }
  .eine-zeile .kampf-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .eine-zeile .kampf-gang {
    flex: none;
  }
  .eine-zeile .kampf-lptext {
    text-align: right;
    min-width: calc((2 * var(--stellen) + 4.5) * 1ch);
  }
  .eine-zeile .kampf-kraftzahl {
    min-width: 2ch;
  }
  @container (max-width: 90rem) {
    .eine-zeile .kampf-gang-lang { display: none; }
    .eine-zeile .kampf-lpleiste { width: 4rem; }
    .eine-zeile .kampf-kraftleiste { width: 2.5rem; }
    /* Lebenspunkte brauchen mehr Platz: Von der Kraft bleibt die Zahl, sonst wären schon übliche Namen gekürzt */
    .eine-zeile.mit-lp .kampf-kraftleiste { display: none; }
  }
  /* Darunter reicht eine Zeile nicht mehr: Die Knöpfe rutschen in die zweite */
  @container (max-width: 60rem) {
    .eine-zeile { flex-wrap: wrap; justify-content: end; }
    .eine-zeile .kampf-partei { flex-basis: 13rem; }
  }

  /* Füllende Bühne, Spalte: Kommandos in der Mitte, zweizeilig, damit die Spalte schmal und das Bild groß wird */
  .kampf-seite.spalte {
    grid-template: 1fr auto / minmax(0, 1fr);
    align-content: stretch;
  }
  .spalte .kampf-kommandos {
    align-content: center;
    gap: 0.4rem;
  }
  /* „Am Zug“ im Zweispieler-Kampf: feste Höhe mit Platz für „Wahl … ändern“, damit die Kommandos nicht rücken */
  .kampf-seite.spalte:has(> .kampf-am-zug) {
    grid-template-rows: auto 1fr auto;
  }
  .spalte .kampf-am-zug {
    flex-direction: column;
    justify-content: start;
    gap: var(--a1);
    height: 6.2rem;
    margin: 0;
    line-height: 1.25;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .spalte .kampf-am-zug .leise {
    display: block;
  }
  /* Die Höhe reicht für die Zeile „wirkt nur halb“, damit die Knöpfe nicht rücken, wenn sie dazukommt */
  .spalte .kampf-kommando.knopf {
    align-content: center;
    min-height: 4.6rem;
  }
  .spalte .kampf-kommando.kampf-auge {
    min-height: 3.6rem;
  }
  .spalte .kampf-kommando-kopf strong {
    white-space: nowrap;
  }
  .spalte .kampf-kommando-kopf {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.1rem 0.35rem;
  }
  .spalte :is(.kampf-lage, .kampf-matt, .kampf-auge .kampf-kosten) {
    grid-column: 2 / -1;
    justify-self: start;
    margin-left: 0;
  }
  .spalte .kampf-kosten {
    grid-area: 1 / 3;
    min-width: 0;
  }
  .spalte .kampf-auge .kampf-kosten {
    grid-area: 2 / 2;
  }
  /* bündig mit dem Namen, hinter der Ziffer */
  .spalte .kampf-matt {
    margin-left: calc(1.4 * var(--groesse-klein) + 0.35rem);
  }
  .spalte .kampf-matt :global(svg) {
    width: 1em;
    height: 1em;
    vertical-align: -0.12em;
  }
  .spalte .kampf-tipp {
    display: grid;
    justify-items: center;
  }
  /* unter dem Bild: zwei Kommandos nebeneinander */
  @container (max-width: 52rem) {
    .kampf-seite.spalte { grid-template-rows: auto; }
    .spalte .kampf-kommandos { grid-template-columns: 1fr 1fr; gap: 0.4rem var(--a2); }
    .spalte .kampf-am-zug { height: auto; min-height: 6.2rem; }
  }

  /* Füllende Bühne, unteres Band: der Gangbericht in zwei Spalten, links was geschah, rechts warum. Die Höhe steht fest
     (vier Zeilen, der längste Bericht), damit das Bild nicht springt; auf 16:9 läge dort sonst nur die Füllung. */
  :global([data-band='unten']) .kampf-bericht {
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    gap: 0 var(--a4);
    align-content: center;
    min-height: 4.6rem;
    line-height: 1.2;
  }
  :global([data-band='unten']) .kampf-bericht > div:last-child p {
    display: inline;
  }
</style>
