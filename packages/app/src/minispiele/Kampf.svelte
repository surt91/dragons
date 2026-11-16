<!--
  Platzhalter (Kampf im Kern, App folgt): Das Minispiel „Kampf“ ist noch nicht gebaut. Bis dahin trägt ein Knopf den
  Kampf aus: Die App schickt eine leere Liste von Kommandos, und der Kern führt alle Gänge mit dem Assistenzmodus zu
  Ende (`kampfMitZuegen`). So gerät kein Start in einen unspielbaren Zustand. Arbeitsliste für den App-Teil:
  design/beobachtungen/wettbewerbe.md, „Kampf: Arbeitslisten“.

  Schnittstelle (wie die übrigen Minispiele, siehe typen.ts):
    Eingabe  die Kampfaufgabe des Kerns (`Minispielaufgabe` „kampf“: Aufgabe, Bezug, Gegner)
    Ausgabe  onergebnis({ ausfuehrung: { zuege }, ergebnis: null, … }) – das Ergebnis rechnet der Kern
-->
<script lang="ts">
  import type { Kampfaufgabe } from '@drachen/kern';
  import type { MinispielProps } from './typen.ts';

  interface Props extends MinispielProps {
    /** Aufgabe des Kerns für diesen Kampf. */
    aufgabe: Kampfaufgabe;
  }

  let { onergebnis, aufgabe, drache = 'Dein Drache' }: Props = $props();
  let ausgetragen = $state(false);

  function austragen(): void {
    if (ausgetragen) return;
    ausgetragen = true;
    onergebnis({ ausfuehrung: { zuege: [] }, ergebnis: null, assistenz: true, teilwerte: {}, dauer: 0 });
  }
</script>

<div class="kampf-platzhalter" data-platzhalter="kampf" data-ringregel={aufgabe.ringregel}>
  <p>Platzhalter: Bis das Minispiel kommt, führt der Assistenzmodus {drache} durch den Kampf.</p>
  <button class="knopf" type="button" data-kampf-austragen disabled={ausgetragen} onclick={austragen}>Kampf austragen</button>
</div>
