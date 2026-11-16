/**
 * Ziehen und Ablegen mit Zeigerereignissen (Maus, Finger, Stift) – statt HTML-Drag-and-Drop, das auf Berührung nicht
 * geht und sich in Firefox anders verhält (ADR 0026). Als Svelte-Aktion: `use:ziehbar={{ … }}` am greifbaren Element.
 *
 * - Ein Druck ohne Bewegung ist ein Tippen: Das Element bekommt seinen normalen `click`.
 * - Ab `SCHWELLE` Pixeln Bewegung beginnt das Ziehen (`beginn`); der Zeiger ist dann am Element gefangen, jede
 *   Bewegung meldet die Lage und das Ablageziel darunter (das nächste Element mit `data-ablage`), das Loslassen endet mit
 *   `ende(ziel)`. Der `click` nach einem Ziehen wird verschluckt. Escape oder ein abgebrochener Zeiger brechen ab
 *   (`ende(null)`).
 * - Die Ziehdarstellung zeichnet der Aufrufer (sie darf keine Zeigerereignisse fangen: `pointer-events: none`).
 * - Das Element braucht `touch-action: none`, sonst scrollt der Browser statt zu ziehen.
 */

/** Ab so vielen CSS-Pixeln Bewegung wird aus einem Druck ein Ziehen. */
export const SCHWELLE = 6;

export interface ZiehOptionen {
  /** Ob gerade gezogen werden darf (sonst bleibt nur das Tippen). */
  readonly aktiv?: boolean;
  readonly beginn: (x: number, y: number) => void;
  readonly bewegung: (x: number, y: number, ziel: HTMLElement | null) => void;
  readonly ende: (ziel: HTMLElement | null) => void;
}

/** Das Ablageziel unter einem Punkt (Bildschirmkoordinaten). */
export function ablageUnter(x: number, y: number): HTMLElement | null {
  const el = document.elementFromPoint(x, y);
  return el instanceof Element ? el.closest<HTMLElement>('[data-ablage]') : null;
}

export function ziehbar(node: HTMLElement, optionen: ZiehOptionen): { update: (o: ZiehOptionen) => void; destroy: () => void } {
  let o = optionen;
  let start: { x: number; y: number; id: number } | null = null;
  let zieht = false;
  let schlucken = false;

  const beenden = (ziel: HTMLElement | null): void => {
    const war = zieht;
    if (start && node.hasPointerCapture(start.id)) node.releasePointerCapture(start.id);
    start = null;
    zieht = false;
    window.removeEventListener('keydown', taste, true);
    if (war) o.ende(ziel);
  };
  const taste = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !zieht) return;
    e.preventDefault();
    e.stopPropagation();
    schlucken = true;
    beenden(null);
  };
  const runter = (e: PointerEvent): void => {
    if (o.aktiv === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    schlucken = false;
  };
  const bewegt = (e: PointerEvent): void => {
    if (!start || e.pointerId !== start.id) return;
    if (!zieht) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < SCHWELLE) return;
      zieht = true;
      node.setPointerCapture(e.pointerId);
      window.addEventListener('keydown', taste, true);
      o.beginn(e.clientX, e.clientY);
    }
    e.preventDefault();
    o.bewegung(e.clientX, e.clientY, ablageUnter(e.clientX, e.clientY));
  };
  const hoch = (e: PointerEvent): void => {
    if (!start || e.pointerId !== start.id) return;
    if (zieht) schlucken = true;
    beenden(zieht ? ablageUnter(e.clientX, e.clientY) : null);
  };
  const abbruch = (e: PointerEvent): void => {
    if (start && e.pointerId === start.id) beenden(null);
  };
  const klick = (e: MouseEvent): void => {
    if (!schlucken) return;
    schlucken = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  node.addEventListener('pointerdown', runter);
  node.addEventListener('pointermove', bewegt);
  node.addEventListener('pointerup', hoch);
  node.addEventListener('pointercancel', abbruch);
  node.addEventListener('click', klick, true);
  return {
    update: (neu) => (o = neu),
    destroy: () => {
      beenden(null);
      node.removeEventListener('pointerdown', runter);
      node.removeEventListener('pointermove', bewegt);
      node.removeEventListener('pointerup', hoch);
      node.removeEventListener('pointercancel', abbruch);
      node.removeEventListener('click', klick, true);
    },
  };
}
