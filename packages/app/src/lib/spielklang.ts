/**
 * Soundeffekte der Minispiele: aufgenommene Klänge, abgespielt über `klang.ts`. Was wann zu hören ist, entscheidet je Spiel
 * eine reine Funktion (`minispiele/<spiel>/klaenge.ts`) aus dem Stand vor und nach dem Bild. Fehlt ein Klang, ist der Ton
 * aus oder kann der Browser ihn nicht lesen, bleibt es still: Alles, was zählt, ist auch zu sehen.
 */
import { einstellungen } from './einstellungen.svelte.ts';
import { klang } from './klang.ts';

/** Lautstärke je Klang (die Dateien sind alle gleich hoch ausgesteuert). Was oft kommt, ist leise. */
export const SPIELKLAENGE = {
  start: 0.3, jubel: 0.3,
  fluegelschlag: 0.16, fahrtwind: 0.1, sprint: 0.22, torDurch: 0.2, torVerpasst: 0.4,
  tritt: 0.16, gestreift: 0.35,
  vorstoss: 0.3, ausweichen: 0.3, abwehr: 0.4, treffer: 0.5, odem: 0.35, bandReisst: 0.3, gong: 0.3,
  schuss: 0.35, zielTreffer: 0.45, daneben: 0.35, verpufft: 0.2,
  schautritt: 0.3, glocke: 0.18, tafel: 0.25, applaus: 0.3,
  strich: 0.2, graben: 0.35,
} as const satisfies Readonly<Record<string, number>>;
export type Spielklang = keyof typeof SPIELKLAENGE;

/** Ein Klang mit Verzögerung (s) und Anteil an seiner Lautstärke (etwa leiser für den Gegner). */
export interface Einsatz {
  readonly art: Spielklang;
  readonly nach?: number;
  readonly anteil?: number;
}

/** Ein Dauerklang, dessen Lautstärke das Spiel nachführt. */
export interface Dauerklang {
  /** Anteil 0 … 1 an der Lautstärke aus `SPIELKLAENGE`. */
  setze(anteil: number): void;
  stoppe(): void;
}

/** Tonhöhe schwankt leicht, damit Flügelschläge und Tritte nicht wie vom Band klingen. */
const SCHWANKUNG = 0.06;

class Spielklangwerk {
  private readonly puffer = new Map<string, AudioBuffer>();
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
      const p = this.puffer.get(art);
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
        const p = this.puffer.get(art);
        if (!vorbei && !quelle && p && pegel > 0) quelle = klang.spielePuffer(p, { pegel: 0, schleife: true });
        quelle?.pegel(pegel);
      },
      stoppe: () => {
        vorbei = true;
        quelle?.stoppe();
        quelle = null;
      },
    };
  }

  private async ladeAlle(): Promise<void> {
    const { KLANG_DATEIEN } = await import('./klang-dateien.ts');
    await Promise.all([...KLANG_DATEIEN].map(async ([art, adresse]) => {
      const roh = atob(adresse.slice(adresse.indexOf(',') + 1));
      const p = await klang.dekodiere(Uint8Array.from(roh, (z) => z.charCodeAt(0)).buffer);
      if (p) this.puffer.set(art, p);
    }));
  }
}

export const spielklang = new Spielklangwerk();
