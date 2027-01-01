/**
 * Musikspieler: genau ein Stück zur Zeit, weich übergeblendet. Ein Stück spielt zu Ende, dann ist eine Weile Ruhe, bevor
 * es von vorn beginnt. Kehrt man zu einem Stück zurück, läuft es dort weiter, wo es aufgehört hat. Welches Stück wohin
 * gehört, sagt `musikwahl.ts`; leiser unter einer Stimme macht `klang.ts`.
 */
import { klang } from './klang.ts';
import type { Musikstueck } from './musikwahl.ts';

/** Blende beim Wechsel in Sekunden. */
const BLENDE = 2;
/** Ruhe zwischen zwei Durchgängen desselben Stücks in Sekunden. */
const RUHE = 25;

interface Spur {
  readonly element: HTMLAudioElement;
  readonly pegel: (ziel: number, dauer: number) => void;
  /** Steht aus: anhalten nach der Blende bzw. Neubeginn nach der Ruhe. */
  uhr: ReturnType<typeof setTimeout> | undefined;
}

class Musikspieler {
  private readonly spuren = new Map<Musikstueck, Promise<Spur | null>>();
  private ziel: Musikstueck | null = null;
  private pegel = 0;
  private laufend: Spur | null = null;

  constructor() {
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => void this.gleicheAb());
  }

  /** Was spielen soll und wie laut; `null` blendet aus. */
  setze(stueck: Musikstueck | null, pegel: number): void {
    this.ziel = pegel > 0 ? stueck : null;
    this.pegel = pegel;
    void this.gleicheAb();
  }

  /** Nach der ersten Geste noch einmal: Vorher lässt der Browser nichts spielen. */
  freigeschaltet(): void {
    if (this.ziel && !this.laufend) void this.gleicheAb();
  }

  private async gleicheAb(): Promise<void> {
    const sichtbar = document.visibilityState === 'visible';
    const stueck = sichtbar ? this.ziel : null;
    const spur = stueck && klang.bereit ? await this.spur(stueck) : null;
    // Während des Ladens hat sich das Ziel geändert: Der spätere Aufruf macht es richtig
    if (stueck !== (document.visibilityState === 'visible' ? this.ziel : null)) return;
    if (this.laufend && this.laufend !== spur) this.blendeAus(this.laufend, sichtbar ? BLENDE : 0.2);
    const neu = this.laufend !== spur;
    this.laufend = spur;
    if (!spur) return;
    spur.pegel(this.pegel, neu ? BLENDE : 0.2);
    if (neu) {
      clearTimeout(spur.uhr);
      await spur.element.play().catch((e: unknown) => console.warn('Musik spielt nicht', e));
    }
  }

  private blendeAus(spur: Spur, dauer: number): void {
    clearTimeout(spur.uhr);
    spur.pegel(0, dauer);
    spur.uhr = setTimeout(() => spur.element.pause(), dauer * 1000);
  }

  private spur(stueck: Musikstueck): Promise<Spur | null> {
    const da = this.spuren.get(stueck) ?? this.lade(stueck).catch((e: unknown) => {
      // beim nächsten Wechsel erneut versuchen
      this.spuren.delete(stueck);
      console.warn('Musik nicht geladen', e);
      return null;
    });
    this.spuren.set(stueck, da);
    return da;
  }

  /** Ganz geladen statt gestreamt: Streaming fragt in Stücken an, und die beantwortet der Service Worker nicht (ADR 0069). */
  private async lade(stueck: Musikstueck): Promise<Spur | null> {
    const { musikAdresse } = await import('./musik-dateien.ts');
    const adresse = musikAdresse(stueck);
    if (!adresse) throw new Error(`Musikstück „${stueck}“ fehlt.`);
    const antwort = await fetch(adresse, { priority: 'low' });
    if (!antwort.ok) throw new Error(`${adresse}: ${antwort.status}`);
    const element = new Audio(URL.createObjectURL(new Blob([await antwort.arrayBuffer()], { type: 'audio/ogg' })));
    const pegel = klang.verbindeMusik(element);
    if (!pegel) return null;
    const spur: Spur = { element, pegel, uhr: undefined };
    element.addEventListener('ended', () => {
      spur.uhr = setTimeout(() => {
        if (this.laufend === spur) void element.play().catch(() => {});
      }, RUHE * 1000);
    });
    return spur;
  }
}

export const musik = new Musikspieler();
