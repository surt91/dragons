/**
 * Soundeffekte der Minispiele: aufgenommene Klänge, abgespielt über `klang.ts`. Was wann zu hören ist, entscheidet je Spiel
 * eine reine Funktion (`minispiele/<spiel>/klaenge.ts`) aus dem Stand vor und nach dem Bild. Fehlt ein Klang, ist der Ton
 * aus oder kann der Browser ihn nicht lesen, bleibt es still: Alles, was zählt, ist auch zu sehen.
 */
import { einstellungen } from './einstellungen.svelte.ts';
import { klang } from './klang.ts';
import { type Einsatz, SPIELKLAENGE, type Spielklang, andereFassung } from './spielklaenge.ts';

/** Ein Dauerklang, dessen Lautstärke das Spiel nachführt. */
export interface Dauerklang {
  /** Anteil 0 … 1 an der Lautstärke aus `SPIELKLAENGE`. */
  setze(anteil: number): void;
  stoppe(): void;
}

/** Tonhöhe schwankt leicht, damit Flügelschläge und Tritte nicht wie vom Band klingen. */
const SCHWANKUNG = 0.06;

class Spielklangwerk {
  /** Je Klang seine Fassungen. */
  private readonly puffer = new Map<string, readonly AudioBuffer[]>();
  private readonly zuletzt = new Map<Spielklang, number>();
  private ladung: Promise<void> | null = null;

  /** Lädt alle Klänge (einmal), sobald der Ton freigeschaltet ist; misslingt es, versucht es das nächste Spiel erneut. */
  lade(): Promise<void> {
    if (!einstellungen.ton || !klang.bereit) return Promise.resolve();
    return (this.ladung ??= this.ladeAlle().catch((e: unknown) => {
      this.ladung = null;
      console.warn('Soundeffekte nicht geladen', e);
    }));
  }

  spiele(einsaetze: readonly Einsatz[]): void {
    // Nachholen, wenn der Ton erst während des Spiels kam (erste Geste, Schalter)
    if (einsaetze.length > 0 && !this.ladung) void this.lade();
    if (!einstellungen.ton) return;
    for (const { art, nach = 0, anteil = 1 } of einsaetze) {
      const p = this.waehle(art);
      if (p) klang.spielePuffer(p, { pegel: SPIELKLAENGE[art] * anteil, nach, tempo: 1 + (Math.random() * 2 - 1) * SCHWANKUNG });
    }
  }

  /** Dauerklang, anfangs stumm. Er beginnt, sobald er geladen ist, und endet mit `stoppe`. */
  dauer(art: Spielklang): Dauerklang {
    let quelle: ReturnType<typeof klang.spielePuffer> = null;
    let vorbei = false;
    return {
      setze: (anteil) => {
        const pegel = einstellungen.ton ? SPIELKLAENGE[art] * anteil : 0;
        const p = quelle || vorbei ? undefined : this.waehle(art);
        if (p && pegel > 0) quelle = klang.spielePuffer(p, { pegel: 0, schleife: true });
        quelle?.pegel(pegel);
      },
      stoppe: () => {
        vorbei = true;
        quelle?.stoppe();
        quelle = null;
      },
    };
  }

  /** Eine zufällige Fassung, nicht dieselbe wie beim letzten Mal. */
  private waehle(art: Spielklang): AudioBuffer | undefined {
    const fassungen = this.puffer.get(art);
    if (!fassungen) return undefined;
    const i = andereFassung(fassungen.length, this.zuletzt.get(art), Math.random());
    this.zuletzt.set(art, i);
    return fassungen[i];
  }

  private async ladeAlle(): Promise<void> {
    const { KLANG_DATEIEN } = await import('./klang-dateien.ts');
    await Promise.all([...KLANG_DATEIEN].map(async ([art, adressen]) => {
      const gelesen = await Promise.all(adressen.map((a) => klang.dekodiere(Uint8Array.from(atob(a.slice(a.indexOf(',') + 1)), (z) => z.charCodeAt(0)).buffer)));
      const fassungen = gelesen.filter((p) => p !== null);
      if (fassungen.length > 0) this.puffer.set(art, fassungen);
    }));
  }
}

export const spielklang = new Spielklangwerk();
