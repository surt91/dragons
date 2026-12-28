<!--
  „Karte lesen“ – das Minispiel der Schatzsuchen (design/systeme/abenteuer.md, ADR 0024): Am Ziel liest der Spieler
  eine gezeichnete Karte mit Hinweisen in Worten und gräbt einmal. Kein Zeitdruck. Es gehört zu keiner Disziplin.

  Schnittstelle (gemeinsam mit den anderen Minispielen, siehe typen.ts und laden.ts):
    Eingabe  { aussehen, drache } und die Aufgabe des Kerns (`KartenProbe`: Karte ohne Schatz, bekannte Hinweise,
             gestrichene Stellen) mit den Quellen der Hinweise
    Ausgabe  onergebnis({ ausfuehrung: { grabung }, ergebnis: null, … }) – ob die Stelle trifft, sagt erst der Kern
             (`waehleImAusflug`)

  Die Spielfläche ist ein DOM-Raster (kartelesen/KartenSpiel.svelte, dort die Begründung), keine Leinwand; die
  Spielbühne der anderen Spiele (Leinwand, Spielschleife, Pause) braucht es deshalb nicht.
-->
<script lang="ts">
  import type { kartelesen } from '@drachen/kern';
  import Minispielrahmen from './Minispielrahmen.svelte';
  import KartenSpiel from './kartelesen/KartenSpiel.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import type { Grabungsstelle, MinispielProps } from './typen.ts';
  import { anzahl } from '../lib/texte.ts';
  import { feldName } from './kartelesen/ansicht.ts';

  interface Props extends Omit<MinispielProps<Grabungsstelle>, 'seed'> {
    /** Aufgabe des Kerns (`KartenProbe.karte`). */
    aufgabe: kartelesen.KartenAufgabe;
    /** Quelle je Hinweis der Schatzsuche (`KartenProbe.quellen`). */
    quellen: readonly string[];
  }

  let { aussehen, onergebnis, testmodus, wiederholbar = false, aufgabe, quellen, drache = 'Dein Drache' }: Props = $props();
</script>

<Minispielrahmen titel="Karte lesen" disziplin={null} {drache} info="karteLesen" startText="Karte aufschlagen" automatisch={testmodus !== undefined} pausierbar={false} {wiederholbar} {onergebnis}>
  {#snippet vorschau()}
    <DrachenBild {aussehen} alt="Dein Drache an der Grabungsstelle" groesse="mittel" />
  {/snippet}
  {#snippet anleitung()}
    <ul>
      <li><span class="nur-tasten">Feld anklicken oder mit den Pfeiltasten wählen.</span><span class="nur-finger">Feld antippen wählt es.</span></li>
      <li><span class="nur-tasten">Rechtsklick oder <kbd>Leertaste</kbd></span><span class="nur-finger">„Durchstreichen“</span> streicht ein Feld für dich durch.</li>
      <li>„Hier graben“<span class="nur-tasten"> oder <kbd>Eingabe</kbd></span> gräbt, nur einmal.</li>
    </ul>
    <p class="klein leise" data-hinweis-zahl>{anzahl(aufgabe.hinweise.length, 'Hinweis', 'Hinweise')} · keine Eile</p>
  {/snippet}
  {#snippet spiel(beenden)}
    <KartenSpiel {aufgabe} {quellen} {drache} onfertig={beenden} />
  {/snippet}
  {#snippet abschluss(e)}
    <h2 class="zier" data-endwert>Gegraben bei {feldName(e.ausfuehrung.grabung)}</h2>
  {/snippet}
</Minispielrahmen>
