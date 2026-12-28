/**
 * Tempo der Drachen im Raum: Schafft das Gerät die Bilder nicht, zeichnet die Bühne erst seltener und lässt die Drachen
 * erst dann stehen, wenn auch das nicht reicht. Läuft es wieder flüssig, geht es Stufe für Stufe zurück. Sekunden, in
 * denen Drachenbilder entstehen, zählen nicht: Dann bremst das Laden, nicht die Bewegung. Stockt es dabei, zeichnen die
 * schon fertigen Drachen seltener und lassen dem Laden den Vortritt.
 *
 * Kennt weder DOM noch Uhr und ist ohne Browser prüfbar.
 */

/** Bilder je Sekunde je Stufe; 0 = Standbilder. Mehr als 30 sieht man Papierteilen nicht an. */
export const STUFEN = [30, 15, 8, 0] as const;

/** Höchstens so viele Bilder je Sekunde, solange das Laden stockt. */
const LADETAKT = 8;

/**
 * Mittlerer Bildabstand (ms), ab dem eine Sekunde als langsam gilt, und bis zu dem sie als flüssig gilt. Im Stromsparmodus
 * zeigt das iPhone höchstens 30 Bilder je Sekunde (33 ms): Das gilt noch als flüssig.
 */
const LANGSAM_MS = 50, FLUESSIG_MS = 36;
/** So viele langsame bzw. flüssige Sekunden hintereinander ändern die Stufe. */
const LANGSAME_SEKUNDEN = 2, FLUESSIGE_SEKUNDEN = 6;
/** Wartezeit (ms) nach einer Verlangsamung, bis es wieder schneller werden darf; sie verdoppelt sich bei jedem Rückfall. */
const WARTEN_MS = 20_000, WARTEN_HOECHSTENS_MS = 320_000;

export class Bewegungstempo {
  private stufe = 0;
  private seit: number | null = null;
  private zuletzt: number | null = null;
  private bilder = 0;
  private geladen = false;
  private ladenStockt = false;
  private langsam = 0;
  private fluessig = 0;
  private warten = WARTEN_MS;
  private schnellerAb = 0;

  /** Bilder je Sekunde, 0 = die Drachen stehen. */
  get takt(): number {
    const takt = STUFEN[this.stufe]!;
    return this.ladenStockt ? Math.min(takt, LADETAKT) : takt;
  }

  /** Millisekunden, nach denen stehende Drachen es wieder versuchen (`wiederVersuchen`). */
  get pause(): number {
    return this.warten;
  }

  /** Je Bild des Browsers rufen (mehrfach mit derselben Zeit schadet nicht); `laedt`: Es entstehen gerade Drachenbilder. */
  bild(jetzt: number, laedt: boolean): void {
    if (jetzt === this.zuletzt) return;
    this.zuletzt = jetzt;
    this.geladen ||= laedt;
    if (this.seit === null) {
      this.seit = jetzt;
      return;
    }
    this.bilder++;
    const dauer = jetzt - this.seit;
    if (dauer < 1000) return;
    const abstand = dauer / this.bilder;
    this.ladenStockt = this.geladen && laedt && (this.ladenStockt || abstand > LANGSAM_MS);
    if (!this.geladen) this.werte(abstand, jetzt);
    this.seit = jetzt;
    this.bilder = 0;
    this.geladen = laedt;
  }

  /** Die Bewegung ruhte (Fenster offen, Drachen standen): Die Pause zählt nicht als langsames Bild. */
  neuMessen(): void {
    this.seit = null;
    this.zuletzt = null;
    this.bilder = 0;
    this.geladen = false;
    this.ladenStockt = false;
  }

  /** Stehende Drachen bewegen sich wieder, zunächst in der langsamsten Stufe. */
  wiederVersuchen(): void {
    if (this.takt > 0) return;
    this.stufe = STUFEN.length - 2;
    this.neuMessen();
  }

  private werte(abstand: number, jetzt: number): void {
    this.langsam = abstand > LANGSAM_MS ? this.langsam + 1 : 0;
    this.fluessig = abstand <= FLUESSIG_MS ? this.fluessig + 1 : 0;
    if (this.langsam >= LANGSAME_SEKUNDEN && this.takt > 0) {
      // war es schon einmal schneller versucht worden, dauert es bis zum nächsten Versuch länger
      if (this.schnellerAb > 0) this.warten = Math.min(WARTEN_HOECHSTENS_MS, this.warten * 2);
      this.wechsle(this.stufe + 1, jetzt);
    } else if (this.fluessig >= FLUESSIGE_SEKUNDEN && this.stufe > 0 && jetzt >= this.schnellerAb) {
      this.wechsle(this.stufe - 1, jetzt);
    }
  }

  private wechsle(stufe: number, jetzt: number): void {
    this.stufe = stufe;
    this.langsam = 0;
    this.fluessig = 0;
    this.schnellerAb = jetzt + this.warten;
  }
}
