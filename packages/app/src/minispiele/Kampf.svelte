<!--
  Kampf – Minispiel der Disziplin Kampf. Die Aufgabe des Kerns sagt, welche Kampfart (`aufgabe.art`): der Bänderkampf der
  Liga, Gang für Gang (ADR 0028; kampf/KampfSpiel.svelte), oder der Kampf bis zum K. o. in Echtzeit in Turnier und
  Abenteuern (ADR 0061; kampf/echtzeit/EchtzeitSpiel.svelte). Hier steht, was beide teilen: Einführung und Abschluss.

  Schnittstelle (gemeinsam für alle Minispiele, siehe typen.ts):
    Eingabe  { aussehen, seed, assistenz? }, die Kampfaufgabe des Kerns (`Minispielaufgabe` „kampf“), der Gegner (Name,
             Gestüt, Art, Aushängeschild) und die Kennung der Veranstaltung (wer richtet)
    Ausgabe  onergebnis({ ausfuehrung: { zuege } bzw. { eingaben }, ergebnis: Kampfwertung, assistenz, teilwerte, dauer })

  Der Kern spielt die Kommandos nach und wertet selbst (`werteStartAus` bzw. `uebungsErgebnis`); die Wertung im Ergebnis
  ist dieselbe Zahl. Im Assistenzmodus führt der Kern den Kampf (`ASSISTENZ_P`).
-->
<script lang="ts">
  import {
    ARTEN, ASSISTENZ_P, KAMPF, KAMPFART_REGEL, KAMPFLIGA, KOMMANDO, KOMMANDOS, LIGAAUSGANG_NAMEN, type Ligaausgang, PROBEN_KULISSEN, kampfLage, type JedeKampfaufgabe, baenderStand, ligaausgangAus,
  } from '@drachen/kern';
  import Minispielrahmen from './Minispielrahmen.svelte';
  import { punkteText } from '../lib/texte.ts';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import AushaengeschildMarke from '../lib/komponenten/AushaengeschildMarke.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import type { MinispielErgebnis, MinispielProps, ProbenZiel } from './typen.ts';
  import { PROBEN_ANSICHT } from './proben.ts';
  import { festkulisse } from './festkulisse.ts';
  import { ladeKulisse } from './kulissenbild.ts';
  import { richterDerVeranstaltung } from './schau/logik.ts';
  import Kampftempowahl from '../lib/komponenten/Kampftempowahl.svelte';
  import KampfSpiel from './kampf/KampfSpiel.svelte';
  import EchtzeitSpiel from './kampf/echtzeit/EchtzeitSpiel.svelte';
  import Spickzettel from './kampf/Spickzettel.svelte';
  import { lageText } from './kampf/texte.ts';
  import { type Kampfpaar, ladeKampfpaar } from './kampf/figur.ts';
  import type { Kampfcoach } from './kampf/coach.ts';
  import type { KampfGegner } from './kampf/gegner.ts';
  import { FIGUREN_PLATZ } from './kampf/zeichnen.ts';
  import type { RichterBild } from './richterpult.ts';

  interface Props extends MinispielProps {
    /** Aufgabe des Kerns für diesen Kampf. */
    aufgabe: JedeKampfaufgabe;
    gegner: KampfGegner;
    /** Kennung der Veranstaltung (Hash von Festtag und Veranstaltung): bestimmt, wer richtet; ohne Angabe der Seed. */
    richterKennung?: number;
    /** Der Coach führt, der Spieler schaut zu. */
    coach?: Kampfcoach;
    /** Probe im Abenteuer: eigene Kulisse ohne Turnierrichter. */
    probe?: ProbenZiel;
  }

  let { aussehen, seed, jahreszeit, assistenz = false, onergebnis, testmodus, haltBei, wiederholbar = false, aufgabe, gegner, richterKennung, coach, feld = [], drache = 'Dein Drache', gestuet, probe }: Props = $props();

  const kulisseBild = $derived(probe ? PROBEN_ANSICHT[probe.kulisse].bild : festkulisse('kampf', jahreszeit));
  $effect(() => { if (!assistenz) ladeKulisse(kulisseBild); });
  const richter = $derived(richterDerVeranstaltung(richterKennung ?? seed));
  const kampfart = $derived(aufgabe.art);
  const artRegel = $derived(KAMPFART_REGEL[kampfart]);
  const lage = $derived(kampfLage(aufgabe));
  const infoThema = $derived.by(() => {
    if (wiederholbar) return 'uebungskampf' as const;
    switch (kampfart) {
      case 'baender': return 'kampfliga' as const;
      case 'ko': return 'kampfturnier' as const;
      default: return kampfart satisfies never;
    }
  });

  let paar = $state<Kampfpaar | null>(null);
  let richterBild = $state<RichterBild | null>(null);
  let geladen = $state({ figuren: false, richter: false });

  // Beide Figuren im selben Maßstab; misslingt es (keine Grafik), läuft der Kampf mit schlichten Umrissen.
  $effect(() => {
    if (assistenz) return;
    let aktuell = true;
    ladeKampfpaar(aussehen, gegner, FIGUREN_PLATZ).then(
      (p) => { if (aktuell) paar = p; },
      (fehler: unknown) => console.error('Kampffiguren nicht geladen', fehler),
    ).finally(() => { if (aktuell) geladen.figuren = true; });
    return () => { aktuell = false; };
  });
  $effect(() => {
    if (assistenz || probe) {
      geladen.richter = true;
      return;
    }
    let aktuell = true;
    const img = new Image();
    img.src = bildUrl(`figuren/${richter.figur}`);
    img.decode().then(
      () => { if (aktuell) richterBild = { bild: img, breite: img.naturalWidth, hoehe: img.naturalHeight }; },
      (fehler: unknown) => console.error('Richterfigur nicht geladen', fehler),
    ).finally(() => { if (aktuell) geladen.richter = true; });
    return () => { aktuell = false; };
  });

  /** Im Assistenzmodus führt der Kern den Kampf: im Bänderkampf eine leere Liste von Kommandos, sonst die Führungsgüte. */
  const assistenzErgebnis = $derived.by((): MinispielErgebnis => {
    const gemeinsam = { ergebnis: null, assistenz: true, teilwerte: {}, dauer: 0 };
    switch (aufgabe.art) {
      case 'baender': return { ausfuehrung: { zuege: [] }, ...gemeinsam };
      case 'ko': return { ausfuehrung: ASSISTENZ_P, ...gemeinsam };
      default: return aufgabe satisfies never;
    }
  });

  /** Ausgang nach Bändern am Ende (Bänderkampf) bzw. Sieg/Niederlage (K.-o.-Kampf). */
  function ausgangVon(e: MinispielErgebnis): Ligaausgang {
    switch (kampfart) {
      case 'baender': return ligaausgangAus({ eigen: e.teilwerte['baenderEigen'] ?? 0, gegner: e.teilwerte['baenderGegner'] ?? 0 });
      case 'ko': {
        const s = e.teilwerte['sieg'] ?? 0;
        return s > 0 ? 'sieg' : s < 0 ? 'niederlage' : 'unentschieden';
      }
      default: return kampfart satisfies never;
    }
  }

  const zweispieler = $derived(!!aufgabe.zweispieler);
  /** Wie der eigene Drache heißt, wenn nicht (nur) der Spieler ihn führt; sonst „du“. */
  const eigenName = $derived(zweispieler || coach ? drache : 'du');

  function zweispielerWort(a: Ligaausgang): string {
    switch (a) {
      case 'sieg': return `${drache} gewinnt`;
      case 'niederlage': return `${gegner.name} gewinnt`;
      case 'unentschieden': return LIGAAUSGANG_NAMEN.unentschieden;
      default: return a satisfies never;
    }
  }

  /** Ergebniszeile: Bänder + Ligapunkte (Bänderkampf) bzw. Rest-LP und Dauer (K.-o.-Kampf). */
  function ausgang(e: MinispielErgebnis): string {
    switch (kampfart) {
      case 'baender': {
        const b = baenderStand({ eigen: e.teilwerte['baenderEigen'] ?? 0, gegner: e.teilwerte['baenderGegner'] ?? 0 });
        if (zweispieler) return `${drache} gegen ${gegner.name} · Bänder ${b.gewonnen} : ${b.verloren}`;
        const punkte = KAMPFLIGA.punkte[ausgangVon(e)];
        return `gegen ${gegner.name} · Bänder ${b.gewonnen} : ${b.verloren}${wiederholbar ? '' : ` · ${punkteText(punkte)}`}`;
      }
      case 'ko': {
        const lpE = e.teilwerte['lpEigen'] ?? 0;
        const lpG = e.teilwerte['lpGegner'] ?? 0;
        const wer = zweispieler ? `${drache} gegen ${gegner.name}` : `gegen ${gegner.name}`;
        return `${wer} · ${lpE} : ${lpG} LP · ${Math.round(e.dauer)} Sekunden`;
      }
      default: return kampfart satisfies never;
    }
  }
</script>

<Minispielrahmen
  titel={probe ? PROBEN_KULISSEN[probe.kulisse].name : artRegel.name} disziplin="kampf" {feld} {drache} {gestuet} info={probe ? 'probe' : 'kampf'} startText={coach ? 'Zuschauen' : 'Kampf beginnen'}
  ergebnisWort={(e) => {
    const a = ausgangVon(e);
    if (zweispieler) return zweispielerWort(a);
    switch (kampfart) {
      case 'baender': return LIGAAUSGANG_NAMEN[a];
      case 'ko':
        switch (a) {
          case 'sieg': return 'K.-o.-Sieg';
          case 'niederlage': return 'Besiegt';
          case 'unentschieden': return 'Wertung entscheidet';
          default: return a satisfies never;
        }
      default: return kampfart satisfies never;
    }
  }}
  assistenz={assistenz ? assistenzErgebnis : null} automatisch={testmodus !== undefined}
  bereit={geladen.figuren && geladen.richter} {wiederholbar} {onergebnis}
>
  {#snippet vorschau()}
    <div class="kampf-vorschau" data-kampfpaar>
      <DrachenBild {aussehen} alt="Dein Drache {drache}" groesse="klein" />
      <span class="kampf-gegen" aria-hidden="true">gegen</span>
      <DrachenBild aussehen={gegner.aussehen} teilesatz={gegner.teilesatz} alt="{gegner.name}, {ARTEN[gegner.art].name}" groesse="klein" class="kampf-gespiegelt" />
    </div>
    <table class="klein kampf-lagetafel" data-lagetafel>
      <caption>Lage<Info von="kampfLage" />: {eigenName} gegen {gegner.name}</caption>
      <tbody>
        {#each KOMMANDOS as k (k)}
          <tr data-lage={lage[k].ueberlegen}>
            <th scope="row">{KOMMANDO[k].name}</th>
            <td class="kampf-lage-{lage[k].ueberlegen}">{lageText(lage[k], gegner.name)} <span class="leise">({eigenName} {lage[k].eigen}, {gegner.name} {lage[k].gegner})</span></td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
  {#snippet anleitung()}
    <p class="kampf-gegner" data-kampfgegner>
      Gegen {#if gegner.schild}<AushaengeschildMarke rivale={gegner.schild.rivale} imJahr={gegner.schild.imJahr} kopf={28} />{:else}<strong>{gegner.name}</strong>{/if}
      <span class="leise">{ARTEN[gegner.art].name} · {gegner.gestuet}</span>
    </p>
    <p class="klein" data-kampfart={kampfart}><strong>{artRegel.name}</strong>{#if !probe}<Info von={infoThema} />{/if}: {artRegel.kurz}</p>
    {#if coach}
      <p data-zuschauen><strong>{coach.name}</strong> führt {drache}, du schaust zu.</p>
      {#if aufgabe.art === 'ko'}<Kampftempowahl />{/if}
    {:else if aufgabe.art === 'baender'}
      <ul class="klein">
        {#if zweispieler}
          <li>Zweispieler-Übungskampf: Erst wählt <strong>{drache}</strong> verdeckt, danach <strong>{gegner.name}</strong> <span class="nur-tasten">(mit <kbd>1</kbd>–<kbd>4</kbd>, Pfeilen + Eingabe oder Klick)</span>.</li>
        {:else}
          <li>Schau, wie {gegner.name} ansetzt, dann wähle <span class="nur-tasten">mit <kbd>1</kbd>–<kbd>4</kbd> oder per Klick</span><span class="nur-finger">dein Kommando</span>, ohne Zeitdruck.</li>
        {/if}
        <li><span class="nur-tasten">Auch <kbd>←</kbd> <kbd>→</kbd> und <kbd>Eingabe</kbd> wählen; <kbd>Leertaste</kbd></span><span class="nur-finger">Tippen ins Bild</span> überspringt die Bewegungen.</li>
        {#if !zweispieler && aufgabe.eigen.auge > 0}<li><span class="nur-tasten"><kbd>5</kbd>: </span>Ruhiges Auge<Info von="ruhigesAuge" />, einmal im Kampf.</li>{/if}
        <li>{KAMPF.baender} Bänder je Drache, höchstens {KAMPF.gaenge} Gänge{probe ? '' : ` · ${richter.name}`}</li>
      </ul>
      {#if !zweispieler}
        <details data-spickzettel-einfuehrung>
          <summary>Spickzettel</summary>
          <Spickzettel figur={paar?.gegner ?? null} />
        </details>
      {/if}
    {:else}
      <ul class="klein" data-echtzeit-einfuehrung>
        {#if zweispieler}
          <li class="nur-tasten"><strong>{drache}</strong>: <kbd>D</kbd> Vorstoß, <kbd>W</kbd> Odem, <kbd>A</kbd> Ausweichen, <kbd>S</kbd> Abwehr.</li>
          <li class="nur-finger">Jede Seite hat ihr eigenes Knopfkreuz: links {drache}, rechts {gegner.name}.</li>
          <li class="nur-finger">Oder den Daumen in die eigene Bildhälfte legen und in Pfeilrichtung schieben.</li>
          <li class="nur-tasten"><strong>{gegner.name}</strong>: <kbd>←</kbd> Vorstoß, <kbd>↑</kbd> Odem, <kbd>→</kbd> Ausweichen, <kbd>↓</kbd> Abwehr.</li>
          <li>Gegen einen Vorstoß hilft Ausweichen, gegen Odem Abwehr.</li>
        {:else}
          <li><strong>Er duckt sich</strong> zum Vorstoß: Weich aus<span class="nur-tasten"> mit <kbd>←</kbd> oder <kbd>A</kbd></span>.</li>
          <li><strong>Er holt Luft</strong> für Odem: Wehr ab<span class="nur-tasten"> mit <kbd>↓</kbd> oder <kbd>S</kbd></span>.</li>
          <li><strong>Greif an</strong> mit <span class="nur-tasten"><kbd>→</kbd> oder <kbd>D</kbd> (Vorstoß), <kbd>↑</kbd> oder <kbd>W</kbd> (Odem)</span><span class="nur-finger">Vorstoß oder Odem</span>.</li>
          <li class="nur-finger">Knöpfe antippen oder den Daumen ins Bild legen und in Pfeilrichtung schieben.</li>
        {/if}
        <li>Nach einem Konter ist der Angreifer kurz offen.</li>
        <li><strong>Finte</strong><Info von="kampfTaeuschung" />: Drück früh im eigenen Angriff <span class="nur-tasten">eine Abwehrtaste</span><span class="nur-finger">Abwehr oder Ausweichen</span>.</li>
        {#if !zweispieler && aufgabe.eigen.auge > 0}<li><span class="nur-tasten"><kbd>Leertaste</kbd>: </span>Ruhiges Auge<Info von="ruhigesAuge" />, einmal im Kampf.</li>{/if}
        <li>{drache}: {aufgabe.eigen.werte.lp} LP · {gegner.name}: {aufgabe.gegner.werte.lp} LP{probe ? '' : ` · ${richter.name}`}</li>
      </ul>
      <Kampftempowahl />
    {/if}
  {/snippet}
  {#snippet spiel(beenden)}
    {@const pult = probe ? null : { name: richter.name, bild: richterBild }}
    {#if aufgabe.art === 'baender'}
      <KampfSpiel {aufgabe} {drache} {gegner} {paar} richter={pult} {kulisseBild} {seed} {coach} {testmodus} {haltBei} onfertig={beenden} />
    {:else}
      <EchtzeitSpiel {aufgabe} {drache} {gegner} {paar} richter={pult} {kulisseBild} {coach} {testmodus} {haltBei} onfertig={beenden} />
    {/if}
  {/snippet}
  {#snippet zusatz(e)}
    <p class="kampf-ausgang" data-kampfausgang><strong>{ausgang(e)}</strong>{#if !zweispieler && !probe}<Info von={infoThema} />{/if}</p>
  {/snippet}
  {#snippet details(e)}
    {@const n = (id: string): number => e.teilwerte[id] ?? 0}
    <dl class="steckbrief">
      {#if aufgabe.art === 'baender'}
        <dt>Gänge</dt>
        <dd>{n('gaenge')}: gewonnen {n('gewonnen')}, verloren {n('verloren')}</dd>
        {#if !zweispieler}
          <dt>Finten</dt>
          <dd>{n('finten')}, davon durchschaut {n('fintenDurchschaut')}<Info von="kampfFinte" /></dd>
        {/if}
      {:else}
        <dt>{zweispieler ? `Angriffe von ${gegner.name}` : 'Angriffe des Gegners'}</dt>
        <dd>{n('gekontert')} gekontert, {n('falsch')} falsch abgewehrt, {n('offen')} voll getroffen</dd>
        <dt>{zweispieler || coach ? `Angriffe von ${drache}` : 'Deine Angriffe'}</dt>
        <dd>{n('eigeneAngriffe')}, davon {n('durchgekommen')} durchgekommen</dd>
        {#if n('finten') > 0 && !zweispieler}<dt>Finten des Gegners</dt><dd>{n('finten')}, darauf hereingefallen {n('hereingefallen')}</dd>{/if}
        {#if n('eigeneFinten') > 0}<dt>{zweispieler || coach ? `Finten von ${drache}` : 'Deine Finten'}</dt><dd>{n('eigeneFinten')}, davon {n('gelungen')} gelungen</dd>{/if}
      {/if}
    </dl>
  {/snippet}
</Minispielrahmen>

<style>
  .kampf-vorschau {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--a2);
  }
  .kampf-vorschau :global(.kampf-gespiegelt) {
    transform: scaleX(-1);
  }
  .kampf-gegen {
    font-family: var(--schrift-titel);
    font-size: var(--groesse-gross);
  }
  .kampf-gegner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--a2);
    margin: 0;
  }
  .kampf-lagetafel {
    border-collapse: collapse;
  }
  .kampf-lagetafel caption {
    text-align: left;
    font-weight: 600;
  }
  .kampf-lagetafel th,
  .kampf-lagetafel td {
    text-align: left;
    padding: 0 var(--a3) 0 0;
  }
  .kampf-lage-ich {
    color: var(--moos);
    font-weight: 600;
  }
  .kampf-lage-er {
    color: var(--glut-tief);
    font-weight: 600;
  }
  .kampf-ausgang {
    margin: 0;
  }
</style>
