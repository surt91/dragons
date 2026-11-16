/**
 * Trophäenzimmer aus Sicht der Oberfläche (rein, ADR 0023): welche Möbel ein Raster haben, wie man sich mit der
 * Tastatur über die möglichen Lagen bewegt und welche Felder ein Stück an einer Lage bedeckt. Alle Regeln (Größen,
 * mögliche Lagen, Sperrgründe, was im Lager liegt) rechnet der Kern (`trophaeenzimmer`, `moeglicheLagen`,
 * `pruefeAufstellen` …).
 */
import { type Ausstellort, type Groesse, type Rasterlage, WANDSTUECKE, type WandstueckId } from '@drachen/kern';

/** Die Möbel mit Raster, in die der Spieler Stücke frei setzt. */
export const RASTER = ['pokalschrank', 'vitrine'] as const satisfies readonly Ausstellort[];
export type Raster = (typeof RASTER)[number];

export function istRaster(x: string): x is Raster {
  return (RASTER as readonly string[]).includes(x);
}

export function istWandstueck(x: string): x is WandstueckId {
  return Object.hasOwn(WANDSTUECKE, x);
}

export function gleicheLage(a: Rasterlage, b: Rasterlage): boolean {
  return a.spalte === b.spalte && a.zeile === b.zeile;
}

/** Die Felder, die ein Stück der Größe `g` mit der linken oberen Ecke an `lage` bedeckt (Vorschau beim Ablegen). */
export function bedeckteFelder(lage: Rasterlage, g: Groesse): Rasterlage[] {
  const felder: Rasterlage[] = [];
  for (let z = 0; z < g.hoehe; z++) for (let s = 0; s < g.breite; s++) felder.push({ spalte: lage.spalte + s, zeile: lage.zeile + z });
  return felder;
}

export type Richtung = 'links' | 'rechts' | 'hoch' | 'runter';

const PFEILE: Readonly<Record<string, Richtung>> = { ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'hoch', ArrowDown: 'runter' };

export function pfeilRichtung(taste: string): Richtung | null {
  return PFEILE[taste] ?? null;
}

/**
 * Nächste Lage in einer Richtung (Tastatur): unter den Lagen, die in dieser Richtung liegen, die nächste – erst nach
 * dem Abstand in der Richtung, dann quer dazu. Ohne eine solche Lage bleibt es bei `von`.
 */
export function naechsteLage(lagen: readonly Rasterlage[], von: Rasterlage, richtung: Richtung): Rasterlage {
  const vor = (l: Rasterlage): { weit: number; quer: number } => {
    switch (richtung) {
      case 'links': return { weit: von.spalte - l.spalte, quer: Math.abs(l.zeile - von.zeile) };
      case 'rechts': return { weit: l.spalte - von.spalte, quer: Math.abs(l.zeile - von.zeile) };
      case 'hoch': return { weit: von.zeile - l.zeile, quer: Math.abs(l.spalte - von.spalte) };
      case 'runter': return { weit: l.zeile - von.zeile, quer: Math.abs(l.spalte - von.spalte) };
      default: return richtung satisfies never;
    }
  };
  let beste: { lage: Rasterlage; quer: number; weit: number } | null = null;
  for (const l of lagen) {
    const { weit, quer } = vor(l);
    if (weit <= 0) continue;
    if (!beste || quer < beste.quer || (quer === beste.quer && weit < beste.weit)) beste = { lage: l, quer, weit };
  }
  return beste?.lage ?? von;
}

/** Name einer Lage für Bildschirmleser und Statuszeile: Pokalschrank nach Fach und Platz, Vitrine nach Reihe und Feld. */
export function lageName(moebel: Raster, l: Rasterlage): string {
  switch (moebel) {
    case 'pokalschrank': return `Fach ${l.zeile + 1}, Platz ${l.spalte + 1}`;
    case 'vitrine': return `Reihe ${l.zeile + 1}, Feld ${l.spalte + 1}`;
    default: return moebel satisfies never;
  }
}
