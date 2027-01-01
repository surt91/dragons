<!--
  „Karte lesen“ – das Minispiel der Schatzsuchen (design/systeme/abenteuer.md, ADR 0024): Am Ziel liest der Spieler
  eine gezeichnete Karte mit Hinweisen in Worten und gräbt einmal. Kein Zeitdruck. Es gehört zu keiner Disziplin.

  Schnittstelle (gemeinsam mit den anderen Minispielen, siehe typen.ts und laden.ts):
    Eingabe  { aussehen, drache } und die Aufgabe des Kerns (`KartenProbe`: Karte ohne Schatz, bekannte Hinweise,
             gestrichene Stellen) mit den Quellen der Hinweise
    Ausgabe  onergebnis({ ausfuehrung: { grabung }, ergebnis: null, … }) – ob die Stelle trifft, sagt erst der Kern
             (`waehleImAusflug`)

  Die Spielfläche ist ein DOM-Raster (kartelesen/KartenSpiel.svelte, dort die Begründung), keine Leinwand; die
  Spielbühne der anderen Spiele (Leinwand, Spielschleife, Pause) braucht es deshalb nicht. Ohne Einführung: Die Karte
  liegt gleich offen, die Bedienung steht daneben (Auftraggeber 2027-01-01).
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { kartelesen } from '@drachen/kern';
  import Minispielrahmen from './Minispielrahmen.svelte';
  import KartenSpiel from './kartelesen/KartenSpiel.svelte';
  import type { Grabungsstelle, MinispielProps } from './typen.ts';
  import { feldName, felder } from './kartelesen/ansicht.ts';
  import { LANDMARKEN_BILDER, kachelFuer } from './kartelesen/kacheln.ts';
  import { ladeBedarfsbilder } from '../lib/vorladen/laden.ts';

  interface Props extends Omit<MinispielProps<Grabungsstelle>, 'seed'> {
    /** Aufgabe des Kerns (`KartenProbe.karte`). */
    aufgabe: kartelesen.KartenAufgabe;
    /** Quelle je Hinweis der Schatzsuche (`KartenProbe.quellen`). */
    quellen: readonly string[];
  }

  let { onergebnis, wiederholbar = false, aufgabe, quellen, drache = 'Dein Drache' }: Props = $props();

  /** Die Karte erscheint erst, wenn ihre Bilder da sind (auch wenn eines fehlt, geht es los). */
  let bereit = $state(false);
  const bilder = untrack(() => felder(aufgabe, kartelesen.starteGrabung(aufgabe)).flat()
    .flatMap((f) => (f.landmarke ? [kachelFuer(f), LANDMARKEN_BILDER[f.landmarke]] : [kachelFuer(f)])));
  void ladeBedarfsbilder([...new Set(bilder)]).catch(() => {}).finally(() => { bereit = true; });
</script>

<Minispielrahmen titel="Karte lesen" disziplin={null} {drache} info="karteLesen" automatisch {bereit} pausierbar={false} {wiederholbar} {onergebnis}>
  {#snippet spiel(beenden)}
    <KartenSpiel {aufgabe} {quellen} {drache} onfertig={beenden} />
  {/snippet}
  {#snippet abschluss(e)}
    <h2 class="zier" data-endwert>Gegraben bei {feldName(e.ausfuehrung.grabung)}</h2>
  {/snippet}
</Minispielrahmen>
