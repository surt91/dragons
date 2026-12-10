/**
 * Ebenen der Bühne (rein, testbar): Lage von Objekt und Schatten-Ebene, Zeichenreihenfolge und Überlappungen.
 *
 * Jedes Objekt hat höchstens eine Gruppe von Schatten-Ebenen, die multiplikativ **unter dem eigenen Objekt und über
 * allem dahinter** liegen. Dafür bekommt jedes Objekt zwei Zeichenstufen: Schatten `2 · z`, Objekt `2 · z + 1`
 * (z = Standlinie, normalerweise der Fußpunkt y). Prioritätsmasken liegen bei `2 · unterster Punkt + 1` – über allem,
 * was weiter oben steht.
 *
 * Quellen der Schatten-Ebene, alle im selben Modell:
 * - `bild`: Schattenbild eines Ebenenpaars aus dem Manifest (hat Vorrang vor den gezeichneten Schatten),
 * - `kontakt`: weiche Ellipse unter der Standfläche,
 * - `schlag`: projizierte Silhouette (am Fußpunkt nach vorn oder hinten geklappt, gestaucht, nach rechts geschert).
 */
import { bild } from './bilder.ts';
import { type Rechteck, maskenZ, objektRahmen, objektZ } from './geometrie.ts';
import type { BildObjekt, Objekt, Polygon, RequisitObjekt, SchlagRichtung, Schatten, Schlagschatten } from './typen.ts';

export const objektEbene = (z: number): number => 2 * z + 1;
export const schattenEbene = (z: number): number => 2 * z;
export const maskenEbene = (p: Polygon): number => 2 * maskenZ(p) + 1;

export interface SchattenLage {
  readonly art: 'bild' | 'kontakt' | 'schlag';
  /** Lage des Elements auf der Bühne (bei `schlag`: der Rahmen des Objekts vor der Transformation). */
  readonly rahmen: Rechteck;
  /** Begrenzung nach der Transformation (Editor, Überlappungen). */
  readonly umfang: Rechteck;
  readonly deckung: number;
  /** `bild`: Schlüssel des Schattenbilds. */
  readonly bild?: string;
  /** `bild` und `schlag`: Silhouette gespiegelt (Objekt gespiegelt gezeichnet). */
  readonly gespiegelt?: boolean;
  /** `schlag`: Drehpunkt (Fußpunkt) im Rahmen und Parameter. */
  readonly ursprung?: readonly [number, number];
  readonly schlag?: Schlagschatten;
}

const vereinige = (a: Rechteck, b: Rechteck): Rechteck => ({
  x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1),
});

function kontakt(mitteX: number, y: number, breite: number, s: Schatten, bezug: number): SchattenLage {
  const h = breite * (s.hoehe ?? 0.15);
  const cx = mitteX + (s.dx ?? 0.03) * bezug;
  const cy = y + (s.dy ?? -0.02) * bezug;
  const r = { x0: cx - breite / 2, y0: cy - h / 2, x1: cx + breite / 2, y1: cy + h / 2 };
  return { art: 'kontakt', rahmen: r, umfang: r, deckung: s.deckung ?? 0.5 };
}

/** Vorzeichen der Höhe des geklappten Schattens: nach vorn unter den Fußpunkt (gespiegelt), nach hinten darüber. */
const SCHLAG_KLAPPUNG = { vorn: -1, hinten: 1 } as const satisfies Record<SchlagRichtung, number>;

/** CSS-Transformation des Schlagschattens um den Fußpunkt; geschert wird in beiden Richtungen nach rechts. */
export function schlagTransform(s: Schlagschatten): string {
  const k = SCHLAG_KLAPPUNG[s.richtung];
  return `skewX(${-k * s.scher}deg) scaleY(${k * s.stauchung})`;
}

/** Schlagschatten eines Rahmens mit Fußpunkt (u, v) als Anteil; der Schatten fällt nach rechts vorn oder rechts hinten. */
function schlagLage(r: Rechteck, u: number, v: number, s: Schlagschatten, gespiegelt = false): SchattenLage {
  const b = r.x1 - r.x0, h = r.y1 - r.y0;
  const fussY = r.y0 + v * h;
  const laenge = s.stauchung * v * h;
  const versatz = Math.tan((s.scher * Math.PI) / 180) * laenge;
  const [oben, unten] = SCHLAG_KLAPPUNG[s.richtung] > 0 ? [fussY - laenge, fussY] : [fussY, fussY + laenge];
  const umfang = { x0: r.x0 - s.weich, y0: oben - s.weich, x1: r.x1 + Math.max(0, versatz) + s.weich, y1: unten + s.weich };
  return { art: 'schlag', rahmen: r, umfang, deckung: s.deckung, ursprung: [u * b, v * h], schlag: s, gespiegelt };
}

/** Schatten-Ebenen eines Bild-Objekts: Ebenenpaar aus dem Manifest oder Kontakt- und Schlagschatten. */
export function bildSchatten(o: BildObjekt): SchattenLage[] {
  const r = objektRahmen(o)!;
  const e = bild(o.bild);
  const b = r.x1 - r.x0;
  if (e.schatten && o.schattenEbene !== false) {
    const s = bild(e.schatten);
    const f = b / e.breite;
    const [vx, vy] = e.schattenVersatz ?? [0, 0];
    const links = o.spiegeln ? r.x0 + (e.breite - vx - s.breite) * f : r.x0 + vx * f;
    const rahmen = { x0: links, y0: r.y0 + vy * f, x1: links + s.breite * f, y1: r.y0 + vy * f + s.hoehe * f };
    return [{ art: 'bild', rahmen, umfang: rahmen, deckung: 1, bild: e.schatten, gespiegelt: o.spiegeln === true }];
  }
  if (!o.schatten) return [];
  const lagen: SchattenLage[] = [];
  const stand = e.stand ?? [0.1, 0.9];
  const u = o.spiegeln ? 1 - (stand[0] + stand[1]) / 2 : (stand[0] + stand[1]) / 2;
  lagen.push(kontakt(r.x0 + u * b, o.y, (o.schatten.breite ?? 1) * b * (stand[1] - stand[0]), o.schatten, b));
  if (o.schatten.schlag) {
    const [fu, fv] = e.fuss ?? [0.5, 1];
    lagen.push(schlagLage(r, o.spiegeln ? 1 - fu : fu, fv, o.schatten.schlag, o.spiegeln === true));
  }
  return lagen;
}

/** Kontaktschatten einer gezeichneten Requisite (Mitte der Unterkante). */
export function requisitSchatten(o: RequisitObjekt): SchattenLage[] {
  if (!o.schatten) return [];
  return [kontakt(o.x, o.y, o.b * (o.schatten.breite ?? 0.9), o.schatten, o.b)];
}

/**
 * Schatten-Ebenen einer gerenderten Figur (Drache, Ei): Kontaktschatten unter der Auflage, optional Schlagschatten.
 * `auflage` und `boden` in Bildpixeln, `rahmen` auf der Bühne.
 */
export function figurSchatten(
  s: Schatten | false | undefined, rahmen: Rechteck, bitmap: { breite: number; hoehe: number; boden: readonly [number, number]; auflage: readonly [number, number] },
  spiegeln: boolean,
): SchattenLage[] {
  if (!s) return [];
  const auflage = spiegeln ? [bitmap.breite - bitmap.auflage[1], bitmap.breite - bitmap.auflage[0]] as const : bitmap.auflage;
  const bodenX = spiegeln ? bitmap.breite - bitmap.boden[0] : bitmap.boden[0];
  const breite = Math.max((auflage[1] - auflage[0]) * 1.3, bitmap.breite * (s.breite ?? 0.6));
  const lagen = [kontakt(rahmen.x0 + (auflage[0] + auflage[1]) / 2, rahmen.y0 + bitmap.boden[1], breite, { ...s, dy: s.dy ?? 0 }, bitmap.breite)];
  if (s.schlag) lagen.push(schlagLage(rahmen, bodenX / bitmap.breite, bitmap.boden[1] / bitmap.hoehe, s.schlag, spiegeln));
  return lagen;
}

/** Begrenzung eines Objekts samt Schatten. */
export function umfangMitSchatten(objekt: Rechteck, schatten: readonly SchattenLage[]): Rechteck {
  return schatten.reduce((u, s) => vereinige(u, s.umfang), objekt);
}

// ------------------------------------------------------------------ Standlinie je Anker

/**
 * Wendet die Standlinien der Anker (`anker.z`) auf die Objekte an: ersetzt y beim Sortieren, ein von der Raumlogik
 * gesetzter Versatz (`z − y`, z. B. Nest hinten/vorn) bleibt erhalten.
 */
export function mitStandlinien<T extends Objekt>(objekte: readonly T[], anker: Readonly<Record<string, { z?: number }>>): T[] {
  return objekte.map((o) => {
    const z = o.anker ? anker[o.anker]?.z : undefined;
    if (z === undefined) return o;
    return { ...o, z: z + (objektZ(o) - Math.round(o.y)) };
  });
}

// ------------------------------------------------------------------ Überlappungen (Editor)

export interface Ueberlappung {
  readonly a: string;
  readonly b: string;
  readonly rechteck: Rechteck;
}

/** Paarweise Überlappungen der Begrenzungen (Objekt + Schatten), z. B. für die Markierung im Editor. */
export function ueberlappungen(liste: readonly { id: string; umfang: Rechteck }[], mindestens = 4): Ueberlappung[] {
  const ergebnis: Ueberlappung[] = [];
  for (let i = 0; i < liste.length; i++) {
    for (let k = i + 1; k < liste.length; k++) {
      const p = liste[i]!.umfang, q = liste[k]!.umfang;
      const r = { x0: Math.max(p.x0, q.x0), y0: Math.max(p.y0, q.y0), x1: Math.min(p.x1, q.x1), y1: Math.min(p.y1, q.y1) };
      if (r.x1 - r.x0 >= mindestens && r.y1 - r.y0 >= mindestens) ergebnis.push({ a: liste[i]!.id, b: liste[k]!.id, rechteck: r });
    }
  }
  return ergebnis;
}

;
