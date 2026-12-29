/** Zustand eines Steuerknüppels: verfolgt genau einen Finger auf der Leinwand (Rechnung: `knueppel.ts`, Bild: `Steuerknueppel.svelte`). */
import { type KnueppelArt, type Punkt, type Richtung, ausschlag, auslenken, richtungAus, schub } from './knueppel.ts';

export class Steuerknueppel {
  readonly art: KnueppelArt;
  /** Wo er steht, von der linken oberen Ecke der Leinwand aus; `null`, solange kein Finger liegt. */
  mitte = $state.raw<Punkt | null>(null);
  weg = $state.raw<Punkt>({ x: 0, y: 0 });
  richtung = $state<Richtung | null>(null);
  private finger: number | null = null;
  private readonly beiRichtung: ((r: Richtung) => void) | undefined;

  /** `beiRichtung` meldet im Kreuz jede neu gewählte Richtung einmal. */
  constructor(art: KnueppelArt, beiRichtung?: (r: Richtung) => void) {
    this.art = art;
    this.beiRichtung = beiRichtung;
  }

  /** Ausschlag nach unten (+1) oder oben (−1); `null`, solange kein Finger liegt. */
  get ausschlag(): number | null {
    return this.mitte ? ausschlag(this.weg) : null;
  }

  /** Schub in jede Richtung (Länge 0 bis 1); `null`, solange kein Finger liegt. */
  get schub(): Punkt | null {
    return this.mitte ? schub(this.weg) : null;
  }

  aufsetzen(e: PointerEvent & { currentTarget: Element }): void {
    if (this.finger !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    this.finger = e.pointerId;
    this.weg = { x: 0, y: 0 };
    this.mitte = ort(e);
  }

  bewegen(e: PointerEvent & { currentTarget: Element }): void {
    if (e.pointerId !== this.finger || !this.mitte) return;
    ({ mitte: this.mitte, weg: this.weg } = auslenken(this.mitte, ort(e), this.art));
    if (this.art !== 'kreuz') return;
    const neu = richtungAus(this.weg, this.richtung);
    if (neu === this.richtung) return;
    this.richtung = neu;
    if (neu) this.beiRichtung?.(neu);
  }

  /** Dieser Finger ist weg; ohne Angabe löst sich der Knüppel in jedem Fall (Pause, Fokus verloren). */
  loslassen(e?: PointerEvent): void {
    if (e && e.pointerId !== this.finger) return;
    this.finger = null;
    this.mitte = null;
    this.weg = { x: 0, y: 0 };
    this.richtung = null;
  }
}

function ort(e: PointerEvent & { currentTarget: Element }): Punkt {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
