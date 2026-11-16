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
  import { ARTEN, KAMPF, KOMMANDO, KOMMANDOS, kampfLage, type Kampfaufgabe, type Platzierung, RINGREGELN, ergebnisText, kampfwertung } from '@drachen/kern';
  import Minispielrahmen from './Minispielrahmen.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import AushaengeschildMarke from '../lib/komponenten/AushaengeschildMarke.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { bildUrl } from '../raeume/bildquellen.ts';
  import type { MinispielErgebnis, MinispielProps } from './typen.ts';
  import { richterDerVeranstaltung } from './schau/logik.ts';
  import KampfSpiel from './kampf/KampfSpiel.svelte';
  import Spickzettel from './kampf/Spickzettel.svelte';
  import { type Kampfpaar, ladeKampfpaar } from './kampf/figur.ts';
  import type { KampfGegner } from './kampf/gegner.ts';
  import { KAMPFAUSGANG, siegerAus } from './kampf/texte.ts';
  import type { RichterBild } from './kampf/zeichnen.ts';

  interface Props extends MinispielProps {
    /** Aufgabe des Kerns für diesen Kampf. */
    aufgabe: Kampfaufgabe;
    gegner: KampfGegner;
    /** Kennung der Veranstaltung (Hash von Festtag und Veranstaltung): bestimmt, wer richtet; ohne Angabe der Seed. */
    richterKennung?: number;
  }

  let { aussehen, seed, assistenz = false, onergebnis, testmodus, haltBei, wiederholbar = false, aufgabe, gegner, richterKennung, feld = [], drache = 'Dein Drache', gestuet }: Props = $props();

  const richter = $derived(richterDerVeranstaltung(richterKennung ?? seed));
  const regel = $derived(RINGREGELN[aufgabe.ringregel]);
  const lage = $derived(kampfLage(aufgabe));

  let paar = $state<Kampfpaar | null>(null);
  let richterBild = $state<RichterBild | null>(null);
  let geladen = $state({ figuren: false, richter: false });

  // Beide Figuren im selben Maßstab; misslingt es (keine Grafik), läuft der Kampf mit schlichten Umrissen.
  $effect(() => {
    if (assistenz) return;
    let aktuell = true;
    ladeKampfpaar(aussehen, gegner.aussehen).then(
      (p) => { if (aktuell) paar = p; },
      (fehler: unknown) => console.error('Kampffiguren nicht geladen', fehler),
    ).finally(() => { if (aktuell) geladen.figuren = true; });
    return () => { aktuell = false; };
  });
  $effect(() => {
    if (assistenz) return;
    let aktuell = true;
    const img = new Image();
    img.src = bildUrl(`figuren/${richter.figur}`);
    img.decode().then(
      () => { if (aktuell) richterBild = { bild: img, breite: img.naturalWidth, hoehe: img.naturalHeight }; },
      (fehler: unknown) => console.error('Richterfigur nicht geladen', fehler),
    ).finally(() => { if (aktuell) geladen.richter = true; });
    return () => { aktuell = false; };
  });

  /** Ergebnis des Gegners aus diesem Kampf: Er steht danach mit in der Rangliste (nur beim Start, wo es ein Feld gibt). */
  let gegnerWert = $state<number | null>(null);
  const feldMitGegner = $derived<readonly Platzierung[]>(
    gegnerWert === null || feld.length === 0 ? feld : [...feld, { name: gegner.name, gestuet: gegner.gestuet, ergebnis: gegnerWert, eigen: false, art: gegner.art }],
  );

  /** Im Assistenzmodus führt der Kern den Kampf: eine leere Liste von Kommandos. */
  const assistenzErgebnis: MinispielErgebnis = { ausfuehrung: { zuege: [] }, ergebnis: null, assistenz: true, teilwerte: {}, dauer: 0 };

  function ausgang(e: MinispielErgebnis): string {
    const eigen = e.teilwerte['baenderEigen'] ?? 0, fremd = e.teilwerte['baenderGegner'] ?? 0;
    const wer = siegerAus(e.ergebnis ?? 0, e.teilwerte['gegner'] ?? 0);
    return `${KAMPFAUSGANG[wer].wort} gegen ${gegner.name} · Bänder ${eigen} : ${fremd}`;
  }
</script>

<Minispielrahmen
  titel="Kampf: {regel.name}" disziplin="kampf" feld={feldMitGegner} {drache} {gestuet} info="kampf" startText="Kampf beginnen"
  assistenz={assistenz ? assistenzErgebnis : null} automatisch={testmodus !== undefined}
  bereit={geladen.figuren && geladen.richter} {wiederholbar} {onergebnis}
>
  {#snippet vorschau()}
    <div class="kampf-vorschau">
      <DrachenBild {aussehen} alt="Dein Drache {drache}" groesse="klein" />
      <span class="kampf-gegen" aria-hidden="true">gegen</span>
      <DrachenBild aussehen={gegner.aussehen} alt="{gegner.name}, {ARTEN[gegner.art].name}" groesse="klein" class="kampf-gespiegelt" />
    </div>
  {/snippet}
  {#snippet anleitung()}
    <p class="kampf-gegner" data-kampfgegner>
      Gegen {#if gegner.schild}<AushaengeschildMarke rivale={gegner.schild.rivale} imJahr={gegner.schild.imJahr} kopf={28} />{:else}<strong>{gegner.name}</strong>{/if}
      <span class="leise">{ARTEN[gegner.art].name} · {gegner.gestuet}</span>
    </p>
    <p class="klein" data-ringregel={aufgabe.ringregel}><strong>{regel.name}</strong><Info von="ringregel" />: {regel.bevorzugt}</p>
    <ul class="klein">
      <li>Schau, wie {gegner.name} ansetzt, dann wähle mit <kbd>1</kbd>–<kbd>4</kbd> oder per Klick, ohne Zeitdruck.</li>
      <li>Auch <kbd>←</kbd> <kbd>→</kbd> und <kbd>Eingabe</kbd> wählen; <kbd>Leertaste</kbd> überspringt die Bewegungen.</li>
      {#if aufgabe.eigen.auge > 0}<li><kbd>5</kbd>: Ruhiges Auge<Info von="ruhigesAuge" />, einmal im Kampf.</li>{/if}
      <li>{KAMPF.baender} Bänder je Drache, höchstens {KAMPF.gaenge} Gänge · Richter: {richter.name}</li>
    </ul>
    <table class="klein kampf-lagetafel" data-lagetafel>
      <caption>Lage<Info von="kampfLage" />: du gegen {gegner.name}</caption>
      <tbody>
        {#each KOMMANDOS as k (k)}
          <tr data-lage={lage[k].ueberlegen}>
            <th scope="row">{KOMMANDO[k].name}{#if RINGREGELN[aufgabe.ringregel].kommando === k}<span class="leise"> ({regel.name})</span>{/if}</th>
            <td class="kampf-lage-{lage[k].ueberlegen}">du {lage[k].eigen} · er {lage[k].gegner}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    <Spickzettel figur={paar?.gegner ?? null} />
  {/snippet}
  {#snippet spiel(beenden)}
    <KampfSpiel {aufgabe} {drache} {gegner} {paar} richter={{ name: richter.name, bild: richterBild }} {seed} {testmodus} {haltBei}
      onfertig={(e) => { gegnerWert = e.teilwerte['gegner'] ?? null; beenden(e); }} />
  {/snippet}
  {#snippet zusatz(e)}
    <p class="kampf-ausgang" data-kampfausgang><strong>{ausgang(e)}</strong>{#if gegnerWert !== null}{' · '}{gegner.name}: {ergebnisText('kampf', gegnerWert)}{/if}</p>
  {/snippet}
  {#snippet details(e)}
    <dl class="steckbrief">
      <dt>Gänge</dt>
      <dd>{e.teilwerte['gaenge'] ?? 0}: gewonnen {e.teilwerte['gewonnen'] ?? 0}, verloren {e.teilwerte['verloren'] ?? 0}</dd>
      <dt>Finten</dt>
      <dd>{e.teilwerte['finten'] ?? 0}, davon durchschaut {e.teilwerte['fintenDurchschaut'] ?? 0}<Info von="kampfFinte" /></dd>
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
