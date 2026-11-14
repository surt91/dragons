/**
 * Zeitplan der Drachenbilder: Aufträge mit Vorrang, in Zeitscheiben abgearbeitet.
 *
 * Alle Drachenbilder teilen einen Renderer (drachenbilder.ts). Baut ein Raum viele Papierfiguren auf, dürfen die
 * Bildchen eines Fensters davor nicht hinter ihnen warten: Aufträge mit Vorrang `vorn` (Bilder in Fenstern und
 * Minispielen, also das, worauf der Spieler gerade schaut) laufen vor allen Aufträgen `hinten` (Figuren im Raum hinter
 * dem Fenster). Ein Auftrag besteht aus Schritten (Generator); zwischen zwei Schritten kann ein Auftrag mit Vorrang
 * einen laufenden Auftrag `hinten` überholen. Innerhalb einer Stufe gilt die Reihenfolge des Einreihens: Ein
 * angefangener Auftrag wird erst fertig, bevor der nächste derselben Stufe beginnt.
 *
 * Eine Zeitscheibe belegt den Hauptthread höchstens `scheibeMs` lang (plus die Dauer des letzten Schritts); dazwischen
 * bekommt der Browser Luft. Diese Datei kennt weder DOM noch WebGL und ist ohne Browser prüfbar.
 */

export type Vorrang = 'vorn' | 'hinten';

/** Warteschlange mit zwei Stufen: `vorn` vor `hinten`, innerhalb einer Stufe in Reihenfolge des Einreihens. */
export class Vorrangschlange<T> {
  private readonly vorn: T[] = [];
  private readonly hinten: T[] = [];

  get laenge(): number {
    return this.vorn.length + this.hinten.length;
  }

  einreihen(x: T, vorrang: Vorrang): void {
    (vorrang === 'vorn' ? this.vorn : this.hinten).push(x);
  }

  /** Erster Eintrag (ohne ihn zu entnehmen). */
  erster(): T | undefined {
    return this.vorn[0] ?? this.hinten[0];
  }

  /** Entnimmt den ersten Eintrag. */
  naechster(): T | undefined {
    return this.vorn.shift() ?? this.hinten.shift();
  }

  entfernen(x: T): void {
    for (const liste of [this.vorn, this.hinten]) {
      const i = liste.indexOf(x);
      if (i >= 0) liste.splice(i, 1);
    }
  }

  /** Stuft einen wartenden Eintrag `hinten` nach `vorn` hoch (ans Ende der vorderen Stufe); true, wenn er hinten stand. */
  hochstufen(x: T): boolean {
    const i = this.hinten.indexOf(x);
    if (i < 0) return false;
    this.hinten.splice(i, 1);
    this.vorn.push(x);
    return true;
  }
}

/** Auftrag an den Zeitplaner: erzeugt aus dem Kontext (z. B. dem Renderer) seine Schritte. */
export type Schritte<K, T> = (kontext: K) => Generator<void, T, void>;

interface Auftrag<K> {
  start: Schritte<K, unknown>;
  lauf?: Generator<void, unknown, void>;
  ok: (wert: unknown) => void;
  fehler: (grund: unknown) => void;
}

export interface ZeitplanOptionen<K> {
  /** Kontext für die Aufträge (wird vor dem ersten Schritt jedes Auftrags erwartet, z. B. der Renderer). */
  kontext: () => Promise<K>;
  /** Längste Zeit am Stück (ms), die der Planer den Hauptthread belegt, bevor er pausiert. */
  scheibeMs?: number;
  /** Uhr in Millisekunden (Standard: `performance.now`). */
  jetzt?: () => number;
  /** Pause zwischen zwei Zeitscheiben (Standard: `setTimeout(…, 0)`). */
  pause?: () => Promise<void>;
}

/** Arbeitet Aufträge nach Vorrang in Zeitscheiben ab; immer nur einer zur Zeit, ein angefangener wird fertig gebaut. */
export class Zeitplaner<K> {
  private readonly schlange = new Vorrangschlange<Auftrag<K>>();
  private readonly kontext: () => Promise<K>;
  private readonly scheibeMs: number;
  private readonly jetzt: () => number;
  private readonly pause: () => Promise<void>;
  private laeuft = false;

  constructor(o: ZeitplanOptionen<K>) {
    this.kontext = o.kontext;
    this.scheibeMs = o.scheibeMs ?? 12;
    this.jetzt = o.jetzt ?? (() => performance.now());
    this.pause = o.pause ?? (() => new Promise<void>((ok) => setTimeout(ok, 0)));
  }

  /** Wartende und laufende Aufträge. */
  get offen(): number {
    return this.schlange.laenge;
  }

  einreihen<T>(vorrang: Vorrang, schritte: Schritte<K, T>): Promise<T> {
    return new Promise<T>((ok, fehler) => {
      this.schlange.einreihen({ start: schritte, ok: ok as (wert: unknown) => void, fehler }, vorrang);
      void this.abarbeiten();
    });
  }

  private async abarbeiten(): Promise<void> {
    if (this.laeuft) return;
    this.laeuft = true;
    try {
      // erst nach einer Pause anfangen: Aufträge, die im selben Durchlauf eingereiht werden, sind dann alle bekannt
      await this.pause();
      let seit = this.jetzt();
      for (let a = this.schlange.erster(); a; a = this.schlange.erster()) {
        if (!a.lauf) {
          let k: K;
          try {
            k = await this.kontext();
            a.lauf = a.start(k);
          } catch (f) {
            this.schlange.entfernen(a);
            a.fehler(f);
            continue;
          }
          // das Warten auf den Kontext kann dauern; die Scheibe beginnt danach
          seit = this.jetzt();
        }
        let fertig = false;
        try {
          // Schritte des ersten Auftrags, bis er fertig oder die Scheibe voll ist
          for (;;) {
            const s = a.lauf.next();
            if (s.done) {
              fertig = true;
              this.schlange.entfernen(a);
              a.ok(s.value);
              break;
            }
            if (this.jetzt() - seit > this.scheibeMs) break;
          }
        } catch (f) {
          fertig = true;
          this.schlange.entfernen(a);
          a.fehler(f);
        }
        // Scheibe voll (auch wenn der Auftrag eben fertig wurde): Luft holen, danach entscheidet der Vorrang neu
        if (!fertig || this.jetzt() - seit > this.scheibeMs) {
          await this.pause();
          seit = this.jetzt();
        }
      }
    } finally {
      this.laeuft = false;
    }
  }
}

/** Ein Auftrag in einem Schritt (z. B. ein einzelner Renderaufruf). */
export function* einSchritt<T>(f: () => T): Generator<void, T, void> {
  return f();
}
