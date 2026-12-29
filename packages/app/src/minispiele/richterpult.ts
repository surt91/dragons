/**
 * Der Richter am gemalten Pult, einer für Schau und Kampf: Figur, Pult mit Namensschild und die Tafel, die er links
 * neben sich hochhält (Canvas 2D, Einheiten der Leinwand 960 × 540). Was auf der Tafel steht, zeichnet das Spiel.
 */
import type { BildId } from '../raeume/typen.ts';
import { kulissenBild } from './kulissenbild.ts';
import { schriftImBild } from './schrift.ts';

/** Gemalte Figur eines Richters (`figuren/richter` bzw. `figuren/richterin`). */
export interface RichterBild {
  readonly bild: CanvasImageSource;
  readonly breite: number;
  readonly hoehe: number;
}

/** Das gemalte Pult (`werkzeuge/raeume/einzelbilder.py`): Vorderseite mit rotem Behang; die Höhe folgt dem Bild (gut ein Drittel der Breite). */
const PULT_BILD: BildId = 'minispiele/richterpult';
/** Oberkante der Platte; Namensschild darauf ab `schild`. */
const PULT = { oben: 146, schild: { oben: 166, hoehe: 26 } } as const;

/** Maße für einen Richter allein und für das Gremium, dessen Pulte Kante an Kante stehen (`breite` ist der Abstand der Richter). */
const MASSE = {
  allein: { pult: 184, schild: 160, schrift: 14, figur: { hoehe: 270, oben: 26 } },
  gremium: { pult: 170, schild: 156, schrift: 12, figur: { hoehe: 270 * 0.9, oben: 40 } },
} as const;

export type Besetzung = keyof typeof MASSE;

/** Waagrechte Mitte des Pults, wenn ein Richter allein richtet, und die Kanten seines Pults. */
export const RICHTER_X = 480;
export const PULT_RAND = { links: RICHTER_X - MASSE.allein.pult / 2, rechts: RICHTER_X + MASSE.allein.pult / 2 } as const;

/** Waagrechte Lagen der drei Richter im Meisterschafts-Gremium (C10, ADR 0043). */
export const GREMIUM_X = [RICHTER_X - MASSE.gremium.pult, RICHTER_X, RICHTER_X + MASSE.gremium.pult] as const;
/** Unterkante der Pulte im Gremium (das Bild ist 520 × 176). */
export const GREMIUM_PULT_UNTEN = PULT.oben + (MASSE.gremium.pult * 176) / 520;

/** Die Figur hinter dem Pult: Hutkrone unter dem oberen Rand, das Pult verdeckt Hüfte und Beine. */
export function zeichneRichterfigur(
  ctx: CanvasRenderingContext2D, bild: RichterBild, x: number, besetzung: Besetzung, regung = { nicken: 0, schuetteln: 0 },
): void {
  const { hoehe, oben } = MASSE[besetzung].figur;
  const breite = (hoehe * bild.breite) / bild.hoehe;
  const drehpunkt = PULT.oben + 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 130, 0, 260, PULT.oben + 32);
  ctx.clip();
  ctx.translate(x, drehpunkt);
  ctx.rotate(regung.schuetteln * 0.012);
  ctx.drawImage(bild.bild, -breite / 2, oben - drehpunkt + regung.nicken * 0.6, breite, hoehe);
  ctx.restore();
}

/** Das Pult mit dem Namensschild des Richters, mittig auf `x`. */
export function zeichnePult(ctx: CanvasRenderingContext2D, x: number, besetzung: Besetzung, name: string): void {
  const m = MASSE[besetzung];
  const bild = kulissenBild(PULT_BILD);
  if (bild) ctx.drawImage(bild, x - m.pult / 2, PULT.oben, m.pult, (m.pult * bild.naturalHeight) / bild.naturalWidth);
  ctx.fillStyle = '#fbf6ea';
  ctx.beginPath();
  ctx.roundRect(x - m.schild / 2, PULT.schild.oben, m.schild, PULT.schild.hoehe, 5);
  ctx.fill();
  ctx.fillStyle = '#2a1f16';
  ctx.font = schriftImBild('schild', m.schrift);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, x, PULT.schild.oben + PULT.schild.hoehe / 2, m.schild - 10);
}

// ------------------------------------------------------------------ Tafel

/** Die gerade gezeigte Tafel hält der Richter links neben sich hoch; der Stab endet hinter dem Pult. */
export const HALTEN = { x: 398, mitteY: 70, breite: 104, hoehe: 74, hand: 168 } as const;
/** So lange hebt und senkt sich eine Tafel (Sekunden). */
export const HEBEN = 0.35;

/** Eine Papptafel am Stab, noch ohne Aufschrift. */
export interface Tafel {
  readonly x: number;
  readonly mitteY: number;
  readonly breite: number;
  readonly hoehe: number;
  /** Lage des Stabs; ohne Angabe mittig unter der Tafel. */
  readonly stabX?: number;
  /** Unteres Ende des Stabs. */
  readonly stabBis: number;
  readonly deckkraft: number;
  /** Hochgehalten: warmes Papier und kräftiger Rand, die Tafel wiegt sich leicht. */
  readonly hervor: boolean;
  /** Farbe des Rands, wenn sie etwas sagt (Kampf: Bandfarbe); sonst die übliche. */
  readonly rand?: string;
}

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

/** Anteil 0–1 eines Übergangs, der zur Zeit `ab` beginnt (ohne Bewegung sofort). */
export function uebergang(zeit: number, ab: number, bewegung: boolean): number {
  if (zeit < ab) return 0;
  return bewegung ? glatt((zeit - ab) / HEBEN) : 1;
}

/** Eine hochgehaltene Tafel: hebt sich ab `ab` aus dem Pult, senkt sich ab `senken` wieder. */
export function hochgehalten(zeit: number, ab: number, senken: number, bewegung: boolean, groesse: { readonly breite: number; readonly hoehe: number }): Tafel {
  const hoch = Math.min(uebergang(zeit, ab, bewegung), 1 - uebergang(zeit, senken, bewegung));
  return {
    x: HALTEN.x, mitteY: HALTEN.mitteY + (1 - hoch) * 60, breite: groesse.breite, hoehe: groesse.hoehe, stabBis: HALTEN.hand,
    deckkraft: hoch * 1.6, hervor: true,
  };
}

/** Zeichnet die Tafel; `beschrifte` malt die Aufschrift, der Ursprung liegt dabei in der Mitte der Tafel. */
export function papptafel(ctx: CanvasRenderingContext2D, s: Tafel, bewegung: boolean, zeit: number, beschrifte: () => void): void {
  if (s.deckkraft <= 0) return;
  const kipp = bewegung && s.hervor ? Math.sin(zeit * 2.2) * 0.02 : 0;
  const stabX = s.stabX ?? s.x;
  ctx.save();
  ctx.globalAlpha = Math.min(1, s.deckkraft);
  // Stab
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = Math.max(3, s.breite * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(stabX, s.mitteY + s.hoehe / 2 - 4);
  ctx.lineTo(stabX, s.stabBis);
  ctx.stroke();
  // Karton, leicht schief geschnitten
  ctx.translate(s.x, s.mitteY);
  ctx.rotate(kipp);
  const b = s.breite, h = s.hoehe;
  ctx.shadowColor = 'rgba(45, 32, 16, 0.3)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = s.hervor ? '#fdebd8' : '#fbf6ea';
  ctx.beginPath();
  ctx.moveTo(-b / 2 + 2, -h / 2);
  ctx.lineTo(b / 2, -h / 2 + 2);
  ctx.lineTo(b / 2 - 1, h / 2);
  ctx.lineTo(-b / 2, h / 2 - 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = s.rand ?? (s.hervor ? '#a1261b' : '#4a321c');
  ctx.lineWidth = s.hervor ? 3 : 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  beschrifte();
  ctx.restore();
}
