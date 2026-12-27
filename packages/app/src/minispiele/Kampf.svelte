<!--
  Kampf – Minispiel der Disziplin Kampf (ADR 0028): ein Bänderkampf nach Turnierregeln gegen einen Gegner, der mit dem
  Körper ansagt, was er vorhat. Ablauf und Bedienung: kampf/KampfSpiel.svelte; was wann zu sehen ist: kampf/ablauf.ts.

  Schnittstelle (gemeinsam für alle Minispiele, siehe typen.ts):
    Eingabe  { aussehen, seed, assistenz? }, die Kampfaufgabe des Kerns (`Minispielaufgabe` „kampf“), der Gegner (Name,
             Gestüt, Art, Aushängeschild) und die Kennung der Veranstaltung (wer richtet)
    Ausgabe  onergebnis({ ausfuehrung: { zuege }, ergebnis: Kampfwertung, assistenz, teilwerte, dauer })

  Der Kern spielt die Kommandos nach und wertet selbst (`werteStartAus` bzw. `uebungsErgebnis`); die Wertung im Ergebnis
  ist dieselbe Zahl (`kampfVerlauf`). Im Assistenzmodus führt der Kern den Kampf (leere Liste von Kommandos).
-->
<script lang="ts">
  import {
    ARTEN, KAMPF, KAMPFART_REGEL, KAMPFLIGA, KOMMANDO, KOMMANDOS, LIGAAUSGANG_NAMEN, type Ligaausgang, PROBEN_KULISSEN, kampfLage, kampfartVon, type Kampfaufgabe, baenderStand, ligaausgangAus,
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
  import KampfSpiel from './kampf/KampfSpiel.svelte';
  import Spickzettel from './kampf/Spickzettel.svelte';
  import { lageText } from './kampf/texte.ts';
  import { type Kampfpaar, ladeKampfpaar } from './kampf/figur.ts';
  import type { KampfGegner } from './kampf/gegner.ts';
  import { FIGUREN_PLATZ } from './kampf/zeichnen.ts';
  import type { RichterBild } from './richterpult.ts';

  interface Props extends MinispielProps {
    /** Aufgabe des Kerns für diesen Kampf. */
    aufgabe: Kampfaufgabe;
    gegner: KampfGegner;
    /** Kennung der Veranstaltung (Hash von Festtag und Veranstaltung): bestimmt, wer richtet; ohne Angabe der Seed. */
    richterKennung?: number;
    /** Probe im Abenteuer: eigene Kulisse ohne Turnierrichter. */
    probe?: ProbenZiel;
  }

  let { aussehen, seed, jahreszeit, assistenz = false, onergebnis, testmodus, haltBei, wiederholbar = false, aufgabe, gegner, richterKennung, feld = [], drache = 'Dein Drache', gestuet, probe }: Props = $props();

  const kulisseBild = $derived(probe ? PROBEN_ANSICHT[probe.kulisse].bild : festkulisse('kampf', jahreszeit));
  $effect(() => { if (!assistenz) ladeKulisse(kulisseBild); });
  const richter = $derived(richterDerVeranstaltung(richterKennung ?? seed));
  const kampfart = $derived(kampfartVon(aufgabe));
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

  /** Im Assistenzmodus führt der Kern den Kampf: eine leere Liste von Kommandos. */
  const assistenzErgebnis: MinispielErgebnis = { ausfuehrung: { zuege: [] }, ergebnis: null, assistenz: true, teilwerte: {}, dauer: 0 };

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

  function zweispielerWort(a: Ligaausgang): string {
    switch (a) {
      case 'sieg': return `${drache} gewinnt`;
      case 'niederlage': return `${gegner.name} gewinnt`;
      case 'unentschieden': return LIGAAUSGANG_NAMEN.unentschieden;
      default: return a satisfies never;
    }
  }

  /** Ergebniszeile: Bänder + Ligapunkte (Bänderkampf) bzw. Rest-LP und Gänge (K.-o.-Kampf). */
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
        const g = e.teilwerte['gaenge'] ?? 0;
        const wer = zweispieler ? `${drache} gegen ${gegner.name}` : `gegen ${gegner.name}`;
        return `${wer} · ${lpE} : ${lpG} LP · ${g} ${g === 1 ? 'Gang' : 'Gänge'}`;
      }
      default: return kampfart satisfies never;
    }
  }
</script>

<Minispielrahmen
  titel={probe ? PROBEN_KULISSEN[probe.kulisse].name : artRegel.name} disziplin="kampf" {feld} {drache} {gestuet} info={probe ? 'probe' : 'kampf'} startText="Kampf beginnen"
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
      <caption>Lage<Info von="kampfLage" />: {zweispieler ? drache : 'du'} gegen {gegner.name}</caption>
      <tbody>
        {#each KOMMANDOS as k (k)}
          <tr data-lage={lage[k].ueberlegen}>
            <th scope="row">{KOMMANDO[k].name}</th>
            <td class="kampf-lage-{lage[k].ueberlegen}">{lageText(lage[k], gegner.name)} <span class="leise">({zweispieler ? drache : 'du'} {lage[k].eigen}, {gegner.name} {lage[k].gegner})</span></td>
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
    <ul class="klein">
      {#if zweispieler}
        <li>Zweispieler-Übungskampf: Erst wählt <strong>{drache}</strong> verdeckt, danach <strong>{gegner.name}</strong> (mit <kbd>1</kbd>–<kbd>4</kbd>, Pfeilen + Eingabe oder Klick).</li>
      {:else}
        <li>Schau, wie {gegner.name} ansetzt, dann wähle mit <kbd>1</kbd>–<kbd>4</kbd> oder per Klick, ohne Zeitdruck.</li>
      {/if}
      <li>Auch <kbd>←</kbd> <kbd>→</kbd> und <kbd>Eingabe</kbd> wählen; <kbd>Leertaste</kbd> überspringt die Bewegungen.</li>
      {#if !zweispieler && aufgabe.eigen.auge > 0}<li><kbd>5</kbd>: Ruhiges Auge<Info von="ruhigesAuge" />, einmal im Kampf.</li>{/if}
      {#if artRegel.mitBaendern}
        <li>{KAMPF.baender} Bänder je Drache, höchstens {KAMPF.gaenge} Gänge{probe ? '' : ` · Richter: ${richter.name}`}</li>
      {:else}
        <li>{drache}: {aufgabe.eigen.werte.lp} LP · {gegner.name}: {aufgabe.gegner.werte.lp} LP{probe ? '' : ` · Richter: ${richter.name}`}</li>
      {/if}
    </ul>
    {#if !zweispieler}
      <details data-spickzettel-einfuehrung>
        <summary>Spickzettel</summary>
        <Spickzettel figur={paar?.gegner ?? null} />
      </details>
    {/if}
  {/snippet}
  {#snippet spiel(beenden)}
    <KampfSpiel {aufgabe} {drache} {gegner} {paar} richter={probe ? null : { name: richter.name, bild: richterBild }} {kulisseBild} {seed} {testmodus} {haltBei}
      onfertig={beenden} />
  {/snippet}
  {#snippet zusatz(e)}
    <p class="kampf-ausgang" data-kampfausgang><strong>{ausgang(e)}</strong>{#if !zweispieler && !probe}<Info von={infoThema} />{/if}</p>
  {/snippet}
  {#snippet details(e)}
    <dl class="steckbrief">
      <dt>Gänge</dt>
      <dd>{e.teilwerte['gaenge'] ?? 0}: gewonnen {e.teilwerte['gewonnen'] ?? 0}, verloren {e.teilwerte['verloren'] ?? 0}</dd>
      {#if !zweispieler}
        <dt>Finten</dt>
        <dd>{e.teilwerte['finten'] ?? 0}, davon durchschaut {e.teilwerte['fintenDurchschaut'] ?? 0}<Info von="kampfFinte" /></dd>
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
