/**
 * Abstammung: Register der Individuen mit ihren Eltern und Inzuchtkoeffizient nach Wright.
 *
 * Der Inzuchtkoeffizient F eines Tieres ist der Verwandtschaftskoeffizient (Kinship) seiner
 * Eltern: die Wahrscheinlichkeit, dass zwei zufällig gezogene homologe Allele herkunftsgleich
 * sind. Berechnet wird er rekursiv über die Verwandtschaftsmatrix:
 *   f(a, a) = ½ · (1 + F(a))
 *   f(a, b) = ½ · (f(Mutter(a), b) + f(Vater(a), b)),  wobei a nicht Vorfahre von b ist
 * Unbekannte Eltern (Gründer, Wildfänge) gelten als nicht verwandt.
 */

export interface Eltern {
  readonly mutter: string | null;
  readonly vater: string | null;
}

/** Register: Tier-ID → Eltern. Einfach serialisierbar. */
export type Stammbaum = Readonly<Record<string, Eltern>>;

export function leererStammbaum(): Stammbaum {
  return {};
}

/**
 * Trägt ein Tier ein und liefert einen neuen Stammbaum. Eltern müssen bereits eingetragen sein
 * (oder `null` für unbekannt); so bleibt der Stammbaum zyklenfrei.
 */
export function trageEin(stammbaum: Stammbaum, id: string, eltern: Eltern = { mutter: null, vater: null }): Stammbaum {
  if (stammbaum[id]) throw new Error(`Tier ${id} ist bereits eingetragen.`);
  for (const e of [eltern.mutter, eltern.vater]) {
    if (e !== null && !stammbaum[e]) throw new Error(`Elternteil ${e} von ${id} ist nicht eingetragen.`);
  }
  if (eltern.mutter !== null && eltern.mutter === eltern.vater) throw new Error(`Tier ${id}: Mutter und Vater sind identisch.`);
  return { ...stammbaum, [id]: eltern };
}

export interface Verwandtschaftsrechner {
  /** Inzuchtkoeffizient F nach Wright (0 = nicht ingezüchtet). */
  inzucht(id: string): number;
  /** Verwandtschaftskoeffizient (Kinship) f zweier Tiere; F eines gemeinsamen Kindes. */
  verwandtschaft(a: string, b: string): number;
  /** Additive Verwandtschaft 2f (Vollgeschwister ≈ 0,5, Eltern–Kind 0,5). */
  verwandtschaftsgrad(a: string, b: string): number;
}

/**
 * Rechner mit Zwischenspeicher für viele Abfragen auf demselben Stammbaum.
 * Der Speicher ist reine Optimierung; die Ergebnisse hängen nur vom Stammbaum ab.
 */
export function erzeugeVerwandtschaftsrechner(stammbaum: Stammbaum): Verwandtschaftsrechner {
  const tiefen = new Map<string, number>();
  const kinship = new Map<string, number>();

  const eltern = (id: string): Eltern => {
    const e = stammbaum[id];
    if (!e) throw new Error(`Tier ${id} ist nicht im Stammbaum.`);
    return e;
  };

  // Generationstiefe: Ein Vorfahre hat immer eine kleinere Tiefe als seine Nachkommen.
  const tiefe = (id: string): number => {
    const bekannt = tiefen.get(id);
    if (bekannt !== undefined) return bekannt;
    const { mutter, vater } = eltern(id);
    const t = 1 + Math.max(mutter === null ? -1 : tiefe(mutter), vater === null ? -1 : tiefe(vater));
    tiefen.set(id, t);
    return t;
  };

  const f = (a: string | null, b: string | null): number => {
    if (a === null || b === null) return 0;
    const schluessel = a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`;
    const bekannt = kinship.get(schluessel);
    if (bekannt !== undefined) return bekannt;
    let wert: number;
    if (a === b) {
      const e = eltern(a);
      wert = 0.5 * (1 + f(e.mutter, e.vater));
    } else {
      // Das jüngere (tiefere) Tier auflösen – es kann kein Vorfahre des anderen sein.
      const [jung, alt] = tiefe(a) >= tiefe(b) ? [a, b] : [b, a];
      const e = eltern(jung);
      wert = 0.5 * (f(e.mutter, alt) + f(e.vater, alt));
    }
    kinship.set(schluessel, wert);
    return wert;
  };

  return {
    inzucht: (id) => {
      const e = eltern(id);
      return f(e.mutter, e.vater);
    },
    verwandtschaft: (a, b) => {
      eltern(a);
      eltern(b);
      return f(a, b);
    },
    verwandtschaftsgrad: (a, b) => {
      eltern(a);
      eltern(b);
      return 2 * f(a, b);
    },
  };
}

/** Inzuchtkoeffizient nach Wright für ein eingetragenes Tier. */
export function inzuchtkoeffizient(stammbaum: Stammbaum, id: string): number {
  return erzeugeVerwandtschaftsrechner(stammbaum).inzucht(id);
}

/** Frühwarnung vor der Verpaarung: Inzuchtkoeffizient, den ein gemeinsames Kind hätte. */
export function erwarteteInzucht(stammbaum: Stammbaum, mutter: string, vater: string): number {
  return erzeugeVerwandtschaftsrechner(stammbaum).verwandtschaft(mutter, vater);
}
