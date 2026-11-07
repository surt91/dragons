/**
 * Zentraler Spielzustand der App (Svelte 5).
 *
 * Der Kern liefert reine Aktionen `aktion(stand, …) → neuer stand`. Der Store hält den aktuellen
 * Stand (`$state.raw`: unveränderlich, wird nur ersetzt), führt Aktionen aus, fängt `Spielfehler`
 * ab und zeigt sie als Meldung, speichert automatisch im Browser und verwaltet den Wochenbericht.
 */
import {
  type Spielstand, type Wochenbericht, beendeWoche, neuesSpiel as kernNeuesSpiel, serialisiere,
} from '@drachen/kern';
import {
  type Speicher, dateiname, fehlerText, ladeSpielstand, speichereSpielstand, spielstandAusDatei, zufallsSeed,
} from './speicher.ts';

export interface Meldung {
  id: number;
  art: 'fehler' | 'erfolg' | 'info';
  text: string;
}

const EINSTIEG_SCHLUESSEL = 'drachengestuet.einstieg-gesehen.v1';

function browserSpeicher(): Speicher | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

class Spiel {
  /** Aktueller Spielstand (wird bei jeder Aktion ersetzt). */
  stand = $state.raw<Spielstand>(null as unknown as Spielstand);
  /** Bericht der zuletzt beendeten Woche (für den Dialog). */
  bericht = $state.raw<Wochenbericht | null>(null);
  /** Dialog mit dem Bericht offen? */
  berichtOffen = $state(false);
  meldungen = $state<Meldung[]>([]);
  /** Einstieg (Lehrgen-Erklärung) zeigen? */
  einstieg = $state(false);
  /** Zeitpunkt der letzten automatischen Sicherung. */
  gesichert = $state<Date | null>(null);

  private naechsteMeldung = 1;
  private speicherTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly speicher = browserSpeicher();

  constructor() {
    const geladen = this.speicher ? ladeSpielstand(this.speicher) : ({ art: 'leer' } as const);
    if (geladen.art === 'geladen') {
      this.stand = geladen.stand;
      this.einstieg = this.leseEinstieg() === false;
    } else {
      this.stand = kernNeuesSpiel(zufallsSeed());
      this.einstieg = true;
      if (geladen.art === 'fehler') {
        // Beschädigten Stand nicht stillschweigend überschreiben: als Sicherung ablegen
        try {
          this.speicher?.setItem('drachengestuet.spielstand.beschaedigt', geladen.roh);
        } catch {
          // ignorieren
        }
        this.melde(`Der gespeicherte Spielstand ließ sich nicht laden (${geladen.fehler}). Es beginnt ein neues Spiel.`, 'fehler');
      }
    }
  }

  // ---------------------------------------------------------------- Aktionen

  /**
   * Führt eine Aktion aus, die einen neuen Stand liefert. Bei `Spielfehler` bleibt der Stand
   * unverändert und es erscheint eine Meldung. Liefert, ob die Aktion gelang.
   */
  tue(aktion: (stand: Spielstand) => Spielstand, erfolg?: string): boolean {
    try {
      this.stand = aktion(this.stand);
      if (erfolg) this.melde(erfolg, 'erfolg');
      return true;
    } catch (e) {
      this.melde(fehlerText(e), 'fehler');
      return false;
    }
  }

  /** Wie `tue`, für Aktionen mit Zusatzergebnis `{ stand, … }`; liefert das Zusatzergebnis oder `null`. */
  tueMit<T extends { stand: Spielstand }>(aktion: (stand: Spielstand) => T, erfolg?: (ergebnis: T) => string): T | null {
    try {
      const ergebnis = aktion(this.stand);
      this.stand = ergebnis.stand;
      if (erfolg) this.melde(erfolg(ergebnis), 'erfolg');
      return ergebnis;
    } catch (e) {
      this.melde(fehlerText(e), 'fehler');
      return null;
    }
  }

  wocheBeenden(): void {
    const r = this.tueMit((s) => beendeWoche(s));
    if (r) {
      this.bericht = r.bericht;
      this.berichtOffen = true;
    }
  }

  neuesSpiel(seed: number = zufallsSeed(), gestuetName?: string): void {
    this.stand = kernNeuesSpiel(seed, gestuetName ? { gestuetName } : {});
    this.bericht = null;
    this.berichtOffen = false;
    this.einstieg = true;
    this.schreibeEinstieg(false);
    this.melde('Ein neues Spiel hat begonnen.', 'info');
  }

  /** Lädt einen Spielstand aus Dateitext; bei Fehlern bleibt alles, wie es war. */
  ladeAusText(text: string): boolean {
    try {
      this.stand = spielstandAusDatei(text);
      this.bericht = null;
      this.berichtOffen = false;
      this.melde('Spielstand geladen.', 'erfolg');
      return true;
    } catch (e) {
      this.melde(`Laden fehlgeschlagen: ${fehlerText(e)}`, 'fehler');
      return false;
    }
  }

  /** Spielstand als Datei (Name und Inhalt). */
  export(): { name: string; text: string } {
    return { name: dateiname(this.stand), text: serialisiere(this.stand) };
  }

  einstiegSchliessen(): void {
    this.einstieg = false;
    this.schreibeEinstieg(true);
  }

  einstiegZeigen(): void {
    this.einstieg = true;
  }

  // ---------------------------------------------------------------- Meldungen

  melde(text: string, art: Meldung['art'] = 'info'): void {
    const meldung: Meldung = { id: this.naechsteMeldung++, art, text };
    this.meldungen = [...this.meldungen.slice(-3), meldung];
    if (art !== 'fehler') setTimeout(() => this.entferneMeldung(meldung.id), 6000);
  }

  entferneMeldung(id: number): void {
    this.meldungen = this.meldungen.filter((m) => m.id !== id);
  }

  // ---------------------------------------------------------------- Speichern

  /** Startet das automatische Speichern (einmal beim Start der App aufrufen). */
  autospeichernVerbinden(): () => void {
    const jetztSpeichern = (): void => {
      if (this.speicherTimer) clearTimeout(this.speicherTimer);
      this.speicherTimer = null;
      if (!this.speicher) return;
      const fehler = speichereSpielstand(this.speicher, this.stand);
      if (fehler) this.melde(fehler, 'fehler');
      else this.gesichert = new Date();
    };
    const beimVerlassen = (): void => {
      if (this.speicherTimer) jetztSpeichern();
    };
    window.addEventListener('pagehide', beimVerlassen);
    const aufraeumen = $effect.root(() => {
      $effect(() => {
        void this.stand;
        if (this.speicherTimer) clearTimeout(this.speicherTimer);
        this.speicherTimer = setTimeout(jetztSpeichern, 300);
      });
    });
    return () => {
      aufraeumen();
      window.removeEventListener('pagehide', beimVerlassen);
    };
  }

  private leseEinstieg(): boolean {
    try {
      return this.speicher?.getItem(EINSTIEG_SCHLUESSEL) === '1';
    } catch {
      return false;
    }
  }

  private schreibeEinstieg(gesehen: boolean): void {
    try {
      if (gesehen) this.speicher?.setItem(EINSTIEG_SCHLUESSEL, '1');
      else this.speicher?.removeItem(EINSTIEG_SCHLUESSEL);
    } catch {
      // ignorieren
    }
  }
}

export const spiel = new Spiel();
