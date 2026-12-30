/**
 * Schreibt den Stand des offenen Gestüts (ADR 0070): in die Ablage (IndexedDB), denn dort ist Platz. Der `Speicher`
 * (`localStorage`) ist nur Nachtrag: Beim Schließen der Seite lässt sich allein er noch sicher beschreiben, und wenn die
 * Ablage ausfällt, ist er der Ersatz.
 *
 * Regel für den Nachtrag: Liegt ein Stand im `Speicher`, ist er nie älter als der in der Ablage. Darum wird er erst
 * weggeräumt, wenn ein Stand in der Ablage steht, der mindestens so neu ist.
 */
import { type Umgebung, beiwerkIm, schreibeGeprueft } from './plaetze.ts';
import { type PlatzId, platzSchluessel } from './platz-schluessel.ts';
import { mitFrist } from './idb.ts';

/** So lange wartet das Speichern auf die Ablage. Danach gilt sie bis zum Neuladen als ausgefallen. */
const SCHREIBEN_WARTEN_MS = 4000;

export class StandSchreiber {
  private readonly u: Umgebung;
  private readonly platz: PlatzId;
  private readonly schluessel: string;
  private readonly wartenMs: number;
  /** Laufende Nummer: Jeder Stand, der geschrieben werden soll, ist neuer als alle davor. */
  private nr = 0;
  /** Nummer des Stands, den diese Seite zuletzt in den `Speicher` geschrieben hat. */
  private nachtragNr = 0;
  private offen = 0;
  private kette: Promise<unknown> = Promise.resolve();
  /**
   * Die Ablage hat nicht geantwortet. Ein Auftrag von eben könnte sie noch verspätet erreichen; damit er keinen neueren
   * Stand überholt, geht bis zum Neuladen alles in den `Speicher`.
   */
  private ablageStumm = false;

  constructor(u: Umgebung, platz: PlatzId, wartenMs = SCHREIBEN_WARTEN_MS) {
    this.u = u;
    this.platz = platz;
    this.schluessel = platzSchluessel('spielstand', platz);
    this.wartenMs = wartenMs;
  }

  /** Ist ein Stand unterwegs, der noch nirgends sicher steht? */
  get schreibt(): boolean {
    return this.offen > 0;
  }

  /** Speichert den Stand. Einer nach dem anderen; liefert die Meldung, wenn er nirgends unterkam, sonst `null`. */
  schreibe(text: string): Promise<string | null> {
    const nr = ++this.nr;
    this.offen++;
    const lauf = this.kette.then(() => this.schreibeNr(nr, text)).finally(() => this.offen--);
    this.kette = lauf.catch(() => undefined);
    return lauf;
  }

  /** Schreibt ohne Warten in den `Speicher`: für den Augenblick, in dem die Seite verschwindet. */
  schreibeSofort(text: string): string | null {
    return this.trageNach(++this.nr, text);
  }

  private trageNach(nr: number, text: string): string | null {
    // Schon ein neuerer da: Der ältere darf ihn nicht ersetzen
    if (this.nachtragNr > nr) return null;
    const fehler = schreibeGeprueft(this.u.speicher, this.schluessel, text);
    if (fehler === null) this.nachtragNr = nr;
    return fehler;
  }

  private async schreibeNr(nr: number, text: string): Promise<string | null> {
    const { speicher } = this.u;
    if (!this.ablageStumm) {
      const nachtrag = speicher.getItem(this.schluessel);
      if (await this.legeAb(text)) {
        // Was inzwischen dort steht, ist neuer: ein Nachtrag dieser Seite oder der Stand eines anderen Tabs
        if (nachtrag !== null && this.nachtragNr < nr && speicher.getItem(this.schluessel) === nachtrag) speicher.removeItem(this.schluessel);
        return null;
      }
    }
    // Ein Tab, der inzwischen übernommen hat, hat den neueren Stand
    return this.u.darfSchreiben() ? this.trageNach(nr, text) : null;
  }

  private async legeAb(text: string): Promise<boolean> {
    const { ablage, speicher, darfSchreiben } = this.u;
    const auftrag = ablage.lege({ id: this.platz, daten: { ...beiwerkIm(speicher, this.platz), spielstand: text } }, darfSchreiben);
    try {
      if ((await mitFrist(auftrag.then(() => true), this.wartenMs)) !== null) return true;
      this.ablageStumm = true;
      console.warn('Die Ablage der Gestüte antwortet nicht; gespeichert wird im Browserspeicher.');
    } catch (e) {
      console.warn('Gestüt nicht in der Ablage gespeichert', e);
    }
    return false;
  }
}
