<!--
  Laufender Kampf: Gang für Gang Ansage → Wahl → Ausführung → Treffer (ablauf.ts), gezeichnet auf der Spielbühne
  (zeichnen.ts, Figuren aus figur.ts). Der Spieler wählt ohne Zeitdruck eines der vier Kommandos – Tasten 1 bis 4, Pfeile
  und Eingabe, Maus oder Berührung –, mit 5 das Ruhige Auge, wenn sein Drache es kann. Die Leertaste überspringt die
  Bewegungen, H klappt den Spickzettel auf, Escape pausiert. Unter der Bühne steht, was im letzten Gang geschah und warum;
  eine Finte wird nach dem Gang aufgedeckt. Den Stand und die Ansagen liefert der Kern, die App zeigt sie nur.

  Haken: `data-phase` (ansage, wahl, ausfuehrung, treffer, ende), `data-gang`, `data-baender-eigen`,
  `data-baender-gegner`, `data-kommando` an den Knöpfen, `data-gangbericht`, `data-finte`, `data-spickzettel`.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import {
    ARTEN, DISZIPLIN_NAMEN, KAMPF, KOMMANDO, KOMMANDOS, type Kampfaufgabe, type Kommando, RINGREGELN, type Seite, kampfLage, rundeErgebnis, kampf,
  } from '@drachen/kern';
  import Piktogramm from '../../lib/komponenten/Piktogramm.svelte';
  import DrachenKopf from '../../lib/komponenten/DrachenKopf.svelte';
  import Info from '../../lib/komponenten/Info.svelte';
  import { bewegungReduziert, einstellungen } from '../../lib/einstellungen.svelte.ts';
  import Spielbuehne from '../Spielbuehne.svelte';
  import { Spielschleife, canvasAnpassen } from '../spielschleife.svelte.ts';
  import type { MinispielErgebnis, Testmodus } from '../typen.ts';
  import Spickzettel from './Spickzettel.svelte';
  import {
    type Ablauf, KAMPF_TEMPO, beginne, berichtGang, gangNummer, kannSchauen, kannWaehlen, laufenderGang, schaue, sichtbareAnsage,
    sichtbareSeiten, testZuege, ueberspringe, waehle, weiter, zurueckZumErsten,
  } from './ablauf.ts';
  import type { Abriss, Bewegungswunsch, Kampfpaar } from './figur.ts';
  import type { KampfGegner } from './gegner.ts';
  import { KAMPFAUSGANG, type Sieger, siegerNachBaendern, ansageText, ausgangText, fallendesBand, finteText, haengendeBaender, lageFuer, lageText, mattText, werteText } from './texte.ts';
  import { KAMPF_BREITE, KAMPF_HOEHE, type KampfSeite, OHNE_FIGUR_ABSTAND, type RichterBild, zeichneKampf } from './zeichnen.ts';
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
    /** Optionale gemalte 16:9-Kulisse (z. B. Steinkreis oder Gruft bei Abenteuer-Proben). */
    kulisseBild?: BildId | null;
    seed: number;
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let { aufgabe, drache, gegner, paar, richter, kulisseBild = null, seed, testmodus, haltBei, onfertig }: Props = $props();

  let canvas = $state<HTMLCanvasElement | null>(null);
  let ab = $state.raw<Ablauf>(untrack(() => beginne(aufgabe, 0)));
  let jetzt = $state(0);
  /** Mit Pfeilen markiertes Kommando (Eingabe wählt es). */
  let markiert = $state(0);
  let ansage = $state('');
  let spickzettel = $derived(einstellungen.kampfSpickzettel);
  const zweispieler = untrack(() => !!aufgabe.zweispieler);
  const eigenName = $derived(zweispieler ? drache : undefined);
  const testListe = untrack(() => (testmodus ? testZuege(aufgabe, testmodus, seed) : null));
  const schleife = new Spielschleife(bild, { haltBei: untrack(() => haltBei) });
  const auge = untrack(() => !aufgabe.zweispieler && aufgabe.eigen.auge > 0);

  const seiten = $derived(sichtbareSeiten(ab));
  const aktiverSeite: KampfSeite = $derived(zweispieler && ab.amZug === 'gegner' ? 'gegner' : 'eigen');
  const aktiverKaempfer = $derived(aktiverSeite === 'gegner' ? aufgabe.gegner : aufgabe.eigen);
  const aktiverName = $derived(aktiverSeite === 'gegner' ? gegner.name : drache);
  const andererName = $derived(aktiverSeite === 'gegner' ? drache : gegner.name);
  /** Lage je Kommando (Kern): wie stark beide sind, mit der Ringregel – was der Ausgang mitbestimmt, ohne die Absicht. */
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
        if (g) ansage = `${ausgangText(g, gegner.name, { eigen: a.vorher.eigen.baender, gegner: a.vorher.gegner.baender }, eigenName)} ${finteText(g, gegner.name) ?? ''}`;
        break;
      case 'ende': {
        if (zweispieler) {
          const sieger = siegerNachBaendern(a.zustand);
          switch (sieger) {
            case 'eigen': ansage = `${drache} gewinnt! Beide verbeugen sich.`; break;
            case 'gegner': ansage = `${gegner.name} gewinnt! Beide verbeugen sich.`; break;
            case 'keiner': ansage = KAMPFAUSGANG.keiner.ende; break;
            default: sieger satisfies never;
          }
        } else ansage = KAMPFAUSGANG[siegerNachBaendern(a.zustand)].ende;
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
    const uebersprungen = neu.phase === 'wahl' && ab.phase !== 'ansage' && ab.phase !== 'wahl';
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
    const g = z.gaenge;
    onfertig({
      ausfuehrung: { zuege: ab.zuege }, ergebnis: rundeErgebnis('kampf', e.wertung.eigen), assistenz: false, dauer: spielzeit,
      teilwerte: {
        gegner: rundeErgebnis('kampf', e.wertung.gegner), baenderEigen: z.eigen.baender, baenderGegner: z.gegner.baender,
        gaenge: g.length, gewonnen: g.filter((x) => x.ausgang === 'gewonnen').length, verloren: g.filter((x) => x.ausgang === 'verloren').length,
        finten: g.filter((x) => x.finte).length, fintenDurchschaut: g.filter((x) => x.finte && x.ausgang !== 'verloren').length,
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

  /** Was die Figuren gerade tun, welche Bänder hängen, ob eines fällt und wem der Richter den Punkt zeigt. */
  function bildDaten(t: number) {
    const a = ab;
    const seit = t - a.seit;
    const g = laufenderGang(a);
    const s = sichtbareSeiten(a);
    const verloren = { eigen: KAMPF.baender - s.eigen.baender, gegner: KAMPF.baender - s.gegner.baender };
    let eigen: Bewegungswunsch = { art: 'bereit' }, gegnerW: Bewegungswunsch = { art: 'bereit' };
    let tE = seit;
    let tG = seit;
    let punkt: { fuer: KampfSeite | 'keiner'; t: number } | null = null;
    let abrissE: Abriss | null = null, abrissG: Abriss | null = null;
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
          // gelungenem Ausweichen folgt der Schweifhieb, der das Band holt); der andere zuckt getroffen zurück.
          const weiter = (k: typeof g.kommando, gewonnen: boolean): [Bewegungswunsch, number] =>
            gewonnen && k === 'ausweichen' ? [{ art: 'konter' }, seit] : [{ art: 'ausfuehrung', kommando: k }, KAMPF_TEMPO.ausfuehrung + seit];
          [eigen, tE] = weiter(g.kommando, g.ausgang === 'gewonnen');
          [gegnerW, tG] = weiter(g.gegnerKommando, g.ausgang === 'verloren');
          if (g.ausgang === 'gewonnen') {
            gegnerW = { art: 'getroffen' };
            tG = seit;
            abrissG = { band: fallendesBand(a.vorher.gegner.baender), seit };
          } else if (g.ausgang === 'verloren') {
            eigen = { art: 'getroffen' };
            tE = seit;
            abrissE = { band: fallendesBand(a.vorher.eigen.baender), seit };
          }
          punkt = { fuer: g.ausgang === 'gewonnen' ? 'eigen' : g.ausgang === 'verloren' ? 'gegner' : 'keiner', t: seit };
        }
        break;
      case 'ende': {
        const sieger = siegerNachBaendern(a.zustand);
        eigen = ENDE[sieger].eigen;
        gegnerW = ENDE[sieger].gegner;
        punkt = { fuer: sieger, t: seit };
        break;
      }
      default:
        a.phase satisfies never;
    }
    return {
      ringregel: aufgabe.ringregel, zeit: t, bewegung: !bewegungReduziert(), richter: richter?.bild ?? null, ohneRichter: richter === null, kulisseBild, punkt,
      abstand: paar?.abstand ?? OHNE_FIGUR_ABSTAND,
      eigen: { figur: paar?.eigen ?? null, wunsch: eigen, t: tE, baender: haengendeBaender(s.eigen.baender), verloren: verloren.eigen, abriss: abrissE, keucht: keucht(aufgabe.eigen, s.eigen) },
      gegner: { figur: paar?.gegner ?? null, wunsch: gegnerW, t: tG, baender: haengendeBaender(s.gegner.baender), verloren: verloren.gegner, abriss: abrissG, keucht: keucht(aufgabe.gegner, s.gegner) },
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

  /** Am Ende jubelt der Sieger, der andere verbeugt sich (bei Gleichstand beide). */
  const ENDE = {
    eigen: { eigen: { art: 'jubel' }, gegner: { art: 'verbeugen' } },
    gegner: { eigen: { art: 'verbeugen' }, gegner: { art: 'jubel' } },
    keiner: { eigen: { art: 'verbeugen' }, gegner: { art: 'verbeugen' } },
  } as const satisfies Readonly<Record<Sieger, Readonly<Record<KampfSeite, Bewegungswunsch>>>>;

  /** Kraft in ganzen Punkten (die Kosten sind ganz; was fehlt, zählt nicht). */
  const kraftPunkte = (x: number): number => Math.floor(x + 1e-9);
  const schild = $derived(gegner.schild);
  const verlaengerung = $derived(!!aufgabe.ko && gangNummer(ab) > KAMPF.gaenge);
</script>

{#snippet baender(n: number, seite: KampfSeite)}
  <span class="kampf-baender {seite}" role="img" aria-label="{n} von {KAMPF.baender} Bändern">
    {#each { length: KAMPF.baender } as _, i (i)}<span class="kampf-band" class:weg={i >= n}></span>{/each}
  </span>
{/snippet}

{#snippet kraft(x: number, max: number, wer: string)}
  <span class="kampf-kraft" title="Kraft" aria-label="{wer}: Kraft {kraftPunkte(x)} von {kraftPunkte(max)}">
    <Piktogramm name="blitz" />
    <span class="kampf-kraftleiste"><span style:width="{Math.max(0, Math.min(1, x / Math.max(1, max))) * 100}%"></span></span>
    <span class="ziffern">{kraftPunkte(x)}</span>
  </span>
{/snippet}

<Spielbuehne
  {schleife}
  minispiel="kampf"
  beschreibung={zweispieler
    ? `Zweispieler-${DISZIPLIN_NAMEN.kampf}: ${drache} gegen ${gegner.name}. Erst wählt ${drache} verdeckt, dann ${gegner.name} (Tasten 1 bis 4, Pfeile und Eingabe oder Klick). Leertaste überspringt, Escape pausiert.`
    : `${DISZIPLIN_NAMEN.kampf} gegen ${gegner.name}. Tasten 1 bis 4 wählen ein Kommando${auge ? ', 5 das Ruhige Auge' : ''}, Pfeile und Eingabe ebenso; Leertaste überspringt, H öffnet den Spickzettel, Escape pausiert.`}
  bild={richter
    ? `Kampfring (${RINGREGELN[aufgabe.ringregel].name}): links dein Drache ${drache}, rechts ${gegner.name}; hinten der Richter am Pult.`
    : `Kampfplatz: links dein Drache ${drache}, rechts ${gegner.name}.`}
  {ansage}
  bind:leinwand={canvas}
  mauszeiger="var(--zeiger-pfeil)"
  format={{ breite: KAMPF_BREITE, hoehe: KAMPF_HOEHE }}
  ontaste={taste}
  data-phase={ab.phase}
  data-gang={gangNummer(ab)}
  data-baender-eigen={seiten.eigen.baender}
  data-baender-gegner={seiten.gegner.baender}
>
  {#snippet oben(pause)}
    <div class="kampf-kopf">
      <div class="kampf-partei" class:dran={zweispieler && ab.phase === 'wahl' && aktiverSeite === 'eigen'} data-partei="eigen">
        <strong class="kampf-name">{drache}</strong>
        {@render baender(seiten.eigen.baender, 'eigen')}
        {@render kraft(seiten.eigen.kraft, aufgabe.eigen.werte.kraft, drache)}
      </div>
      <span class="abzeichen kampf-gang" data-gangzahl>{verlaengerung ? `Verlängerung · Gang ${gangNummer(ab) - KAMPF.gaenge} von ${KAMPF.verlaengerungMax}` : `Gang ${gangNummer(ab)} von höchstens ${KAMPF.gaenge}`}</span>
      <div class="kampf-partei rechts" class:dran={zweispieler && ab.phase === 'wahl' && aktiverSeite === 'gegner'} data-partei="gegner">
        {@render kraft(seiten.gegner.kraft, aufgabe.gegner.werte.kraft, gegner.name)}
        {@render baender(seiten.gegner.baender, 'gegner')}
        {#if schild}<DrachenKopf aussehen={gegner.aussehen} groesse={26} />{/if}
        <strong class="kampf-name" title="{ARTEN[gegner.art].name} · {gegner.gestuet}">{gegner.name}</strong>
      </div>
      <span class="kampf-knoepfe">
        {#if !zweispieler}
          <button class="knopf leise klein" type="button" onclick={spickzettelUmschalten} aria-expanded={spickzettel} data-spickzettel-knopf>
            <Piktogramm name="buch" /> Spickzettel
          </button>
        {/if}
        {@render pause()}
      </span>
    </div>
  {/snippet}

  {#snippet ueberlagerung()}
    {#if aufgabe.ko && gangNummer(ab) > KAMPF.gaenge && ab.phase !== 'ende'}
      <p class="kampf-verlaengerung" data-verlaengerung>Verlängerungsgang: Das nächste abgerissene Band entscheidet!</p>
    {/if}
    {#if gezeigt?.sicher}
      <p class="kampf-auge-marke" data-sicher><Piktogramm name="auge" /> Ruhiges Auge: Diese Ansage ist sicher.</p>
    {/if}
    {#if einstellungen.kampfZeichenAnsagen && gezeigt && (ab.phase === 'wahl' || jetzt - ab.seit >= KAMPF_TEMPO.fein)}
      <p class="kampf-ansage-text" data-ansage-text>{ansageText(gegner.name, gezeigt)}</p>
    {/if}
    {#if !zweispieler && ab.phase === 'wahl' && bedenkzeit >= KAMPF_TEMPO.hinweis && !spickzettel}
      <p class="kampf-hinweis" data-bedenkzeit>Kein Grund zur Eile – der Spickzettel (<kbd>H</kbd>) zeigt die Zeichen.</p>
    {/if}
  {/snippet}

  {#snippet unten()}
    <div class="kampf-steuerung">
      {#if zweispieler && ab.phase !== 'ende'}
        <div class="kampf-am-zug" data-am-zug={aktiverSeite}>
          {#if ab.phase === 'wahl'}
            <span>Am Zug: <strong>{aktiverName}</strong> <span class="klein leise">{aktiverSeite === 'eigen' ? '(verdeckte Wahl)' : `· ${drache} hat gewählt`}</span></span>
            {#if aktiverSeite === 'gegner'}
              <button type="button" class="knopf leise klein" onclick={zurueck} disabled={!!testListe} data-zug-zurueck>Wahl von {drache} ändern</button>
            {/if}
          {:else}
            <span class="klein leise">{drache} gegen {gegner.name}</span>
          {/if}
        </div>
      {/if}
      <div class="kampf-kommandos" role="group" aria-label="Kommandos">
        {#each KOMMANDOS as k, i (k)}
          {@const kosten = aktiverKaempfer.kosten[k]}
          {@const matt = kampf.fehltKraft(aktiverKaempfer, seiten[aktiverSeite], k)}
          {@const kLage = lageFuer(lage[k], aktiverSeite)}
          <button
            type="button" class="knopf kampf-kommando" class:markiert={markiert === i} class:matt
            data-kommando={k} disabled={!kannWaehlen(ab) || !!testListe}
            onclick={() => { markiert = i; befehl(k); }}
          >
            <span class="kampf-kommando-kopf"><span class="kampf-taste" aria-hidden="true">{i + 1}</span> <strong>{KOMMANDO[k].name}</strong></span>
            <span class="klein">{kosten} Kraft</span>
            <span class="klein kampf-lage {kLage.ueberlegen}" data-lage={kLage.ueberlegen} title="{zweispieler ? aktiverName : 'Dein Drache'} {kLage.eigen}, {andererName} {kLage.gegner}">{lageText(kLage, andererName)}</span>
            {#if matt}<span class="klein kampf-matt">zu wenig Kraft: {mattText()}</span>{/if}
          </button>
        {/each}
        {#if auge}
          <button type="button" class="knopf kampf-kommando kampf-auge" data-ruhiges-auge disabled={!kannSchauen(ab) || !!testListe} onclick={auge_}>
            <span class="kampf-kommando-kopf"><span class="kampf-taste" aria-hidden="true">{KOMMANDOS.length + 1}</span> <strong>Ruhiges Auge</strong><Info von="ruhigesAuge" /></span>
            <span class="klein">{ab.zustand.augeUebrig > 0 && !ab.blick ? 'einmal je Kampf' : 'eingesetzt'}</span>
          </button>
        {/if}
      </div>
    </div>
  {/snippet}

  {#snippet neben()}
    <div class="kampf-seite">
      <div class="kampf-bericht" data-gangbericht={bericht?.nr ?? 'keiner'} aria-live="off">
        {#if bericht && berichtVorher}
          {@const finte = finteText(bericht, gegner.name)}
          <p><strong>Gang {bericht.nr + 1}: {ausgangText(bericht, gegner.name, berichtVorher, eigenName)}</strong></p>
          <p class="klein">{zweispieler ? drache : 'Du'}: {KOMMANDO[bericht.kommando].name} · {gegner.name}: {KOMMANDO[bericht.gegnerKommando].name}. {bericht.satz}</p>
          <p class="klein leise">{werteText(bericht, gegner.name, eigenName)}</p>
          {#if finte}<p class="klein kampf-finte" data-finte={bericht.finte ? 'finte' : 'unruhe'}>{finte}</p>{/if}
        {:else if zweispieler}
          <p class="klein leise">Zweispieler-Kampf: Zuerst wählt {drache} verdeckt, danach {gegner.name}.</p>
        {:else}
          <p class="klein leise">Schau, wie {gegner.name} ansetzt, und wähle dann, ohne Eile.<Info von="kampfAnsage" /></p>
        {/if}
      </div>
      {#if !zweispieler && spickzettel}
        <div class="kampf-spickzettel-feld" role="region" aria-label="Spickzettel">
          <Spickzettel figur={paar?.gegner ?? null} knapp />
        </div>
      {/if}
      <p class="klein leise kampf-tipp">
        <kbd>Leertaste</kbd> überspringt{#if !zweispieler} · <kbd>H</kbd> Spickzettel{/if}
      </p>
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
  /* Bericht, Spickzettel und Tasten stehen neben der Bühne (Spielbuehne `neben`), nie über den Figuren */
  .kampf-seite {
    display: grid;
    gap: var(--a2);
    align-content: start;
  }
  .kampf-spickzettel-feld {
    padding-top: var(--a2);
    border-top: 2px solid rgb(110 80 40 / 0.35);
  }
  .kampf-kommandos {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
    gap: var(--a2);
  }
  .kampf-kommando {
    white-space: normal;
    overflow-wrap: anywhere;
    display: grid;
    justify-items: start;
    gap: 0.2rem;
    text-align: left;
    padding: var(--a1) var(--a3);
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
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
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
  .kampf-auge-marke {
    position: absolute;
    top: var(--a2);
    left: var(--a2);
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
  .kampf-verlaengerung {
    position: absolute;
    top: var(--a2);
    right: var(--a2);
    margin: 0;
    padding: var(--a1) var(--a3);
    border-radius: var(--rund);
    border: 2px solid var(--rote-tinte);
    background: var(--pergament);
    color: var(--rote-tinte);
    font-weight: 600;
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
</style>
