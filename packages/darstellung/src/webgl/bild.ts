/**
 * Bild-Export für Raumansichten und Minispiele – Layout ohne GL (testbar):
 * welcher Weltausschnitt gezeigt wird, in welchem Maßstab, und wo Bodenpunkt, Anker und Auge im Bild liegen.
 *
 * Koordinaten der Metadaten: CSS-Pixel, Ursprung oben links, y nach unten. Die Bitmap selbst hat
 * `breite · dichte × hoehe · dichte` Gerätepixel.
 */
import type { Pose } from '@drachen/kern';
import type { BoxtuerVariante } from '../geometrie/haltung.ts';
import type { Rechteck } from '../geometrie/typen.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import { netzGrenzen } from './netz.ts';
import type { Zeichenplan } from './plan.ts';

/** 'ganz': der ganze Drache; 'portraet': Kopf und oberer Hals (Rahmen in Ahnengalerie und Boxansicht). */
export type BildAusschnitt = 'ganz' | 'portraet';

export interface BildOptionen {
  pose?: Pose;
  /** Animationsphase 0 … 1 (bewegte Posen). */
  phase?: number;
  /** Gleitflug ('fliegend'). */
  gleiten?: boolean;
  /** Nur 'boxtuer': wach (Standard), dösen (Kopf auf der Tür, Augen zu) oder fressen (Kopf gesenkt in der Raufe, Maul auf). */
  variante?: BoxtuerVariante;
  /** Kiefer geöffnet (rad), siehe `PlanOptionen.kieferWinkel`. */
  kieferWinkel?: number;
  /** Nur 'boxtuer': Bild der Kaubewegung, siehe `PlanOptionen.kauStufe`. */
  kauStufe?: number;
  /**
   * Nur 'boxtuer': Höhe der Türkante über dem Boden in Welt-Einheiten (Standard `tuerHoehe(aussehen)`). Für Jungtiere die
   * Türhöhe des erwachsenen Referenztiers übergeben – dann schaut der Kopf gerade so über die Tür.
   */
  tuerHoehe?: number;
  ausschnitt?: BildAusschnitt;
  /**
   * CSS-Pixel je Welt-Einheit. Für Räume: ein Maßstab je Raum (bzw. Tiefe), dann stehen alle Drachen und Eier
   * im richtigen Größenverhältnis. Hat Vorrang vor `passend`.
   */
  massstab?: number;
  /** Stattdessen in ein Rechteck einpassen (CSS-Pixel). */
  passend?: { breite: number; hoehe: number };
  /** Bild genau so groß wie `passend` (z. B. Porträtrahmen); sonst eng auf den sichtbaren Inhalt zugeschnitten. */
  fest?: boolean;
  /** Pixeldichte der Bitmap (Standard 1). */
  dichte?: number;
  /** Transparenter Rand in CSS-Pixeln (Standard 2). */
  rand?: number;
  /** Bodenschatten mitzeichnen (Standard nein – Räume legen eigene Kontaktschatten an). */
  bodenschatten?: boolean;
  /** Skelett-Teilesatz (`SKELETT_TEILE`) statt lebender Drachentexturen nutzen (Grauschwinge). */
  skelett?: boolean;
}

/** Ergebnis des Layouts: gezeigter Weltausschnitt und Bildgröße. */
export interface BildRahmen {
  /** Weltausschnitt (y nach oben), der genau das Bild füllt. */
  welt: Rechteck;
  /** CSS-Pixel je Welt-Einheit. */
  massstab: number;
  breite: number;
  hoehe: number;
  dichte: number;
}

export interface RaumBild {
  /** Bitmap mit transparentem Hintergrund (`breite · dichte × hoehe · dichte` Pixel). */
  canvas: HTMLCanvasElement;
  /** Größe in CSS-Pixeln. */
  breite: number;
  hoehe: number;
  dichte: number;
  /** CSS-Pixel je Welt-Einheit. */
  massstab: number;
  /** Welt-Einheiten je CSS-Pixel. */
  weltProPixel: number;
  /**
   * Bodenpunkt (CSS-Pixel): Auflagepunkt auf der Bodenlinie – Mitte zwischen den Füßen, Rumpfmitte beim Liegen,
   * Fußpunkt des Eis. Bei schwebenden bzw. fliegenden Drachen der Punkt am Boden unter der Rumpfmitte
   * (kann unterhalb des Bildes liegen).
   */
  boden: Punkt;
  /** Waagrechter Bereich (CSS-Pixel), in dem der Drache den Boden berührt – z. B. für Kontaktschatten. */
  auflage: readonly [number, number];
  /** false: schwebt bzw. fliegt. */
  amBoden: boolean;
  /** Fester Bezugspunkt (CSS-Pixel): Rumpfmitte in Ruhelage, gleich für alle Phasen einer Bewegung. */
  anker: Punkt;
  /** Augenmitte (CSS-Pixel), bei Eiern null – z. B. für Sprechblasen oder Hotspots. */
  auge: Punkt | null;
  /**
   * Nur 'boxtuer': Punkt (CSS-Pixel), an dem die Mittellinie des Halses die Türkante kreuzt. Er liegt auf der Unterkante
   * des Inhalts (Bildhöhe minus Rand; dort ist der Hals gerade abgeschnitten) und ist zugleich `boden`. Blick nach links: Bild spiegeln, dann
   * liegt der Punkt bei `breite − tuerkante[0]`.
   */
  tuerkante?: Punkt;
  /** Nur 'boxtuer': Breite des gezeichneten Halses an der Türkante (CSS-Pixel), entspricht `auflage[1] − auflage[0]`. */
  halsBreite?: number;
  /** Nur Boxtür aus der Figur, fressend: Schnauzenspitze (CSS-Pixel), die tiefste Stelle von Schnauze und Unterkiefer. */
  schnauze?: Punkt;
  /** Weltausschnitt des Bildes. */
  welt: Rechteck;
}

const breiteVon = (r: Rechteck): number => Math.max(1e-6, r.maxX - r.minX);
const hoeheVon = (r: Rechteck): number => Math.max(1e-6, r.maxY - r.minY);

/** Grenzen der Schatten-Befehle (Bodenschatten), falls sie mitgezeichnet werden. */
export function schattenGrenzen(plan: Zeichenplan): Rechteck | null {
  let r: Rechteck | null = null;
  for (const b of plan.befehle) {
    if (!b.schatten) continue;
    const g = netzGrenzen(b.netz);
    if (!g) continue;
    r = r
      ? { minX: Math.min(r.minX, g.minX), minY: Math.min(r.minY, g.minY), maxX: Math.max(r.maxX, g.maxX), maxY: Math.max(r.maxY, g.maxY) }
      : { ...g };
  }
  return r;
}

function vereinige(a: Rechteck, b: Rechteck | null): Rechteck {
  if (!b) return a;
  return { minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) };
}

/** Inhalt, der gezeigt werden soll (Welt): ganzer Drache bzw. Porträt-Ausschnitt. */
export function bildInhalt(plan: Zeichenplan, optionen: Pick<BildOptionen, 'ausschnitt' | 'bodenschatten'> = {}): Rechteck {
  if (optionen.ausschnitt === 'portraet' && plan.portraet) {
    const p = plan.portraet;
    const m = Math.max(breiteVon(p), hoeheVon(p)) * 0.06;
    return { minX: p.minX - m, minY: p.minY - m, maxX: p.maxX + m, maxY: p.maxY + m };
  }
  return optionen.bodenschatten ? vereinige(plan.bbox, schattenGrenzen(plan)) : plan.bbox;
}

/**
 * Layout: Weltausschnitt und Bildgröße. Mit `fest` wird der Inhalt auf das Seitenverhältnis von `passend`
 * erweitert – beim Porträt nach unten (der Hals läuft aus dem Rahmen), sonst gleichmäßig.
 */
export function bildRahmen(inhalt: Rechteck, optionen: BildOptionen = {}): BildRahmen {
  const dichte = Math.max(0.25, Math.min(4, optionen.dichte ?? 1));
  const rand = Math.max(0, optionen.rand ?? 2);
  let welt = { ...inhalt };
  const passend = optionen.passend;
  let massstab: number;
  if (optionen.massstab !== undefined && optionen.massstab > 0) {
    massstab = optionen.massstab;
  } else if (passend) {
    massstab = Math.min((passend.breite - 2 * rand) / breiteVon(welt), (passend.hoehe - 2 * rand) / hoeheVon(welt));
  } else {
    massstab = 1;
  }
  massstab = Math.max(1e-4, massstab);
  if (optionen.fest && passend) {
    // auf die feste Bildgröße erweitern
    const zielB = passend.breite / massstab, zielH = passend.hoehe / massstab;
    const dx = Math.max(0, zielB - breiteVon(welt)), dy = Math.max(0, zielH - hoeheVon(welt));
    const unten = optionen.ausschnitt === 'portraet' ? dy * 0.85 : dy / 2;
    welt = { minX: welt.minX - dx / 2, maxX: welt.maxX + dx / 2, minY: welt.minY - unten, maxY: welt.maxY + (dy - unten) };
    // falls der Inhalt größer ist (fester Maßstab), mittig beschneiden
    const ueberB = breiteVon(welt) - zielB, ueberH = hoeheVon(welt) - zielH;
    if (ueberB > 0) welt = { ...welt, minX: welt.minX + ueberB / 2, maxX: welt.maxX - ueberB / 2 };
    if (ueberH > 0) welt = { ...welt, minY: welt.minY + ueberH / 2, maxY: welt.maxY - ueberH / 2 };
    return { welt, massstab, breite: passend.breite, hoehe: passend.hoehe, dichte };
  }
  // Rand in Welt-Einheiten, Größe auf ganze Gerätepixel gerundet (Ausschnitt wächst entsprechend)
  const r = rand / massstab;
  welt = { minX: welt.minX - r, minY: welt.minY - r, maxX: welt.maxX + r, maxY: welt.maxY + r };
  const pxB = Math.max(1, Math.ceil(breiteVon(welt) * massstab * dichte));
  const pxH = Math.max(1, Math.ceil(hoeheVon(welt) * massstab * dichte));
  const extraB = pxB / (massstab * dichte) - breiteVon(welt), extraH = pxH / (massstab * dichte) - hoeheVon(welt);
  welt = { minX: welt.minX - extraB / 2, maxX: welt.maxX + extraB / 2, minY: welt.minY - extraH / 2, maxY: welt.maxY + extraH / 2 };
  return { welt, massstab, breite: pxB / dichte, hoehe: pxH / dichte, dichte };
}

/** Weltpunkt → CSS-Pixel im Bild (oben links, y nach unten). */
export function weltZuBild(rahmen: Pick<BildRahmen, 'welt' | 'massstab'>, p: Punkt): Punkt {
  return [(p[0] - rahmen.welt.minX) * rahmen.massstab, (rahmen.welt.maxY - p[1]) * rahmen.massstab];
}

/** Platzierungsdaten (ohne Bitmap) für einen Rahmen. */
export function bildDaten(plan: Zeichenplan, rahmen: BildRahmen): Omit<RaumBild, 'canvas'> {
  const boden = weltZuBild(rahmen, [plan.boden.x, 0]);
  const tuer = plan.tuer
    ? { tuerkante: weltZuBild(rahmen, [plan.tuer.x, 0]), halsBreite: (plan.tuer.bis - plan.tuer.von) * rahmen.massstab }
    : {};
  return {
    ...tuer,
    breite: rahmen.breite,
    hoehe: rahmen.hoehe,
    dichte: rahmen.dichte,
    massstab: rahmen.massstab,
    weltProPixel: 1 / rahmen.massstab,
    boden,
    auflage: [weltZuBild(rahmen, [plan.boden.von, 0])[0], weltZuBild(rahmen, [plan.boden.bis, 0])[0]],
    amBoden: plan.boden.amBoden,
    anker: weltZuBild(rahmen, plan.anker),
    auge: plan.auge ? weltZuBild(rahmen, plan.auge) : null,
    welt: rahmen.welt,
  };
}

/** Rahmen um einen Zuschnitt (CSS-Pixel des alten Rahmens) verkleinern. */
export function zuschneiden(rahmen: BildRahmen, x0: number, y0: number, x1: number, y1: number): BildRahmen {
  const s = rahmen.massstab;
  return {
    welt: {
      minX: rahmen.welt.minX + x0 / s,
      maxX: rahmen.welt.minX + x1 / s,
      maxY: rahmen.welt.maxY - y0 / s,
      minY: rahmen.welt.maxY - y1 / s,
    },
    massstab: s,
    breite: x1 - x0,
    hoehe: y1 - y0,
    dichte: rahmen.dichte,
  };
}
