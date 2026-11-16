/**
 * Verlust des WebGL-Kontexts – Zustand ohne GL (testbar).
 *
 * Der Browser kann einem Renderer den Kontext jederzeit nehmen (GPU-Prozess abgestürzt, Treiber neu gestartet, Rechner
 * aufgewacht, zu viele Kontexte). Mit `preventDefault` auf `webglcontextlost` gibt er ihn meist nach kurzer Zeit zurück
 * (`webglcontextrestored`); alle GL-Objekte sind dann neu anzulegen. Die Wache hält fest, ob der Kontext da ist, lässt
 * Aufträge bis zu seiner Rückkehr warten und gibt nach `KONTEXT_FRIST_MS` auf: Dann gilt die Grafik als nicht verfügbar,
 * bis jemand ausdrücklich neu anfängt (`grafikNeuVersuchen`).
 */

/**
 * So lange wartet ein Auftrag auf die Rückkehr des Kontexts. Chromium gibt ihn nach dem Neustart des GPU-Prozesses
 * meist binnen weniger Sekunden zurück; länger als ein paar Herzschläge soll „wird gemalt …“ nicht stehen.
 */
export const KONTEXT_FRIST_MS = 15_000;

/**
 * `unterbrochen`: Der Kontext ging während des Auftrags verloren; nach seiner Rückkehr (`bereit()`) lohnt ein neuer
 * Versuch, Teile neu laden eingeschlossen. `fehlt`: Es gibt kein WebGL2, oder der Kontext kam nicht in der Frist zurück.
 */
export type GrafikFehlerArt = 'unterbrochen' | 'fehlt';

export class GrafikFehler extends Error {
  readonly art: GrafikFehlerArt;

  constructor(art: GrafikFehlerArt, meldung: string) {
    super(meldung);
    this.name = 'GrafikFehler';
    this.art = art;
  }
}

export type KontextZustand = 'bereit' | 'verloren' | 'aufgegeben';

export interface WachenOptionen {
  frist?: number;
  /** Meldet jeden Wechsel des Zustands. */
  beiWechsel?: (z: KontextZustand) => void;
  /** Uhr (Standard: `setTimeout`/`clearTimeout`). */
  wecker?: (f: () => void, ms: number) => () => void;
}

const standardWecker = (f: () => void, ms: number): (() => void) => {
  const id = setTimeout(f, ms);
  return () => clearTimeout(id);
};

export class Kontextwache {
  private stand: KontextZustand = 'bereit';
  private readonly frist: number;
  private readonly wecker: NonNullable<WachenOptionen['wecker']>;
  private readonly beiWechsel: (z: KontextZustand) => void;
  private abbrechen: (() => void) | null = null;
  private wartende: { ok: () => void; fehler: (f: GrafikFehler) => void }[] = [];

  constructor(o: WachenOptionen = {}) {
    this.frist = o.frist ?? KONTEXT_FRIST_MS;
    this.wecker = o.wecker ?? standardWecker;
    this.beiWechsel = o.beiWechsel ?? (() => {});
  }

  get zustand(): KontextZustand {
    return this.stand;
  }

  /** Der Kontext ist weg; ab jetzt läuft die Frist (ein zweiter Verlust verlängert sie nicht). */
  verloren(): void {
    if (this.stand !== 'bereit') return;
    this.stand = 'verloren';
    this.abbrechen = this.wecker(() => this.aufgeben('Der WebGL-Kontext kam nicht zurück'), this.frist);
    this.beiWechsel(this.stand);
  }

  /** Der Kontext ist zurück und neu eingerichtet: Wartende laufen weiter. Nach dem Aufgeben bleibt es dabei. */
  wiederhergestellt(): void {
    if (this.stand !== 'verloren') return;
    this.stand = 'bereit';
    this.abbrechen?.();
    this.abbrechen = null;
    const w = this.wartende;
    this.wartende = [];
    this.beiWechsel(this.stand);
    for (const x of w) x.ok();
  }

  /** Endgültig ohne Grafik (Frist abgelaufen oder Neuaufbau gescheitert): Wartende und alle späteren Aufträge scheitern. */
  aufgeben(grund: string): void {
    if (this.stand === 'aufgegeben') return;
    this.stand = 'aufgegeben';
    this.abbrechen?.();
    this.abbrechen = null;
    const w = this.wartende;
    this.wartende = [];
    this.beiWechsel(this.stand);
    for (const x of w) x.fehler(new GrafikFehler('fehlt', grund));
  }

  /** Erfüllt sich, sobald der Kontext da ist; scheitert mit `GrafikFehler` 'fehlt', wenn er nicht wiederkommt. */
  bereit(): Promise<void> {
    switch (this.stand) {
      case 'bereit':
        return Promise.resolve();
      case 'verloren':
        return new Promise((ok, fehler) => this.wartende.push({ ok, fehler }));
      case 'aufgegeben':
        return Promise.reject(new GrafikFehler('fehlt', 'Der WebGL-Kontext ist nicht verfügbar'));
      default:
        return this.stand satisfies never;
    }
  }
}
