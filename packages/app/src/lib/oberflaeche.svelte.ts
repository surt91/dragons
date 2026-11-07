/**
 * Zustand der Oberfläche (Svelte 5): offene Fenster (Stapel), Statuszeile, Hotspot-Hervorhebung, Editor,
 * „die Woche läuft“. Spielregeln stehen im Kern, der Spielstand in spiel.svelte.ts.
 */
import { type Brief, freieTagewerke, ungelesenePost } from '@drachen/kern';
import { type Aktion, type FensterAuftrag, type RaumId } from './fenster.ts';
import { navigation } from './navigation.svelte.ts';
import { spiel } from './spiel.svelte.ts';
import { bewegungReduziert } from './einstellungen.svelte.ts';

class Oberflaeche {
  /** Offene Fenster, oberstes zuletzt. */
  fenster = $state.raw<FensterAuftrag[]>([]);
  /** Text der Statuszeile beim Überfahren bzw. Fokussieren; `null` = Gruß des Raums. */
  status = $state<string | null>(null);
  /** Alle Hotspots hervorheben (Taste H). */
  hotspotsZeigen = $state(false);
  /** Die Woche läuft gerade (Sanduhr). */
  beschaeftigt = $state(false);
  /** Editor-Modus der Bühne (nur Entwicklung, `?editor`). */
  editor = $state(false);

  get oben(): FensterAuftrag | undefined {
    return this.fenster.at(-1);
  }

  oeffne(f: FensterAuftrag): void {
    this.status = null;
    // dasselbe Fenster nicht doppelt stapeln
    const gleich = (a: FensterAuftrag) => JSON.stringify(a) === JSON.stringify(f);
    this.fenster = [...this.fenster.filter((a) => !gleich(a)), f];
  }

  /** Ersetzt das oberste Fenster (z. B. Post → Brief ohne Rückweg). */
  ersetze(f: FensterAuftrag): void {
    this.fenster = [...this.fenster.slice(0, -1), f];
  }

  schliesse(): void {
    this.fenster = this.fenster.slice(0, -1);
  }

  schliesseAlle(): void {
    this.fenster = [];
  }

  /** Aktion eines Hotspots ausführen: Raum betreten oder Fenster öffnen. */
  fuehreAus(a: Aktion): void {
    if (a.art === 'raum') this.betrete(a.raum, a.parameter);
    else this.oeffne(a.fenster);
  }

  betrete(raum: RaumId, parameter?: string): void {
    this.schliesseAlle();
    this.status = null;
    navigation.betrete(raum, parameter);
  }

  /**
   * Woche beenden: kurz die Sanduhr, dann der Wochenbrief des Stallburschen als Brief-Fenster.
   * Ungeplante Tagewerke sind erlaubt; offene Starts übernimmt der Coach.
   */
  wocheBeenden(): void {
    if (this.beschaeftigt) return;
    const weiter = (): void => {
      const vorher = new Set(spiel.stand.post.map((b) => b.id));
      const ok = spiel.wocheBeenden();
      this.beschaeftigt = false;
      if (!ok) return;
      const neu = spiel.stand.post.filter((b) => !vorher.has(b.id));
      const wochenbrief = neu.find((b) => b.art === 'wochenbrief') ?? neu[0];
      this.schliesseAlle();
      if (wochenbrief) this.oeffne({ art: 'brief', briefId: wochenbrief.id });
    };
    this.beschaeftigt = true;
    this.status = 'Die Woche vergeht …';
    if (bewegungReduziert()) weiter();
    else setTimeout(weiter, 450);
  }

  /** Hinweis für „Woche beenden“: noch freie Tagewerke. */
  get freieTagewerke(): number {
    return freieTagewerke(spiel.stand);
  }

  get ungelesen(): number {
    return ungelesenePost(spiel.stand);
  }

  /** Neuester Brief einer Art (z. B. der letzte Wochenbrief). */
  neuesterBrief(art: Brief['art']): Brief | undefined {
    return spiel.stand.post.findLast((b) => b.art === art);
  }
}

export const oberflaeche = new Oberflaeche();
