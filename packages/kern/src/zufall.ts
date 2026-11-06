/**
 * Deterministischer, seedbarer Zufallsgenerator (xoshiro128**, initialisiert über splitmix32).
 * Gleicher Seed → gleiche Folge. Kein Zugriff auf Math.random im Kern.
 */
export interface Zufall {
  /** Gleichverteilt in [0, 1). */
  zahl(): number;
  /** Ganzzahl in [min, max] (beide inklusive). */
  ganzzahl(min: number, max: number): number;
  /** true mit Wahrscheinlichkeit p. */
  chance(p: number): boolean;
  /** Standardnormalverteilt (Mittelwert 0, Streuung 1). */
  gauss(): number;
  /** Zufälliges Element einer nicht leeren Liste. */
  auswahl<T>(liste: readonly T[]): T;
  /** Unabhängiger Teil-Generator, z. B. pro Drache oder pro Verpaarung. */
  abzweigen(): Zufall;
}

function splitmix32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x9e3779b9) >>> 0;
    let z = a;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    return (z ^ (z >>> 16)) >>> 0;
  };
}

export function erzeugeZufall(seed: number): Zufall {
  const init = splitmix32(seed);
  const s = new Uint32Array([init(), init(), init(), init()]);
  if ((s[0]! | s[1]! | s[2]! | s[3]!) === 0) s[0] = 1;

  const naechste = (): number => {
    const ergebnis = Math.imul(rotl(Math.imul(s[1]!, 5) >>> 0, 7), 9) >>> 0;
    const t = (s[1]! << 9) >>> 0;
    s[2]! ^= s[0]!;
    s[3]! ^= s[1]!;
    s[1]! ^= s[2]!;
    s[0]! ^= s[3]!;
    s[2]! ^= t;
    s[3] = rotl(s[3]!, 11);
    return ergebnis;
  };

  const zufall: Zufall = {
    zahl: () => naechste() / 4294967296,
    ganzzahl: (min, max) => min + Math.floor(zufall.zahl() * (max - min + 1)),
    chance: (p) => zufall.zahl() < p,
    gauss: () => {
      let u = 0;
      while (u === 0) u = zufall.zahl();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * zufall.zahl());
    },
    auswahl: (liste) => {
      if (liste.length === 0) throw new Error('auswahl: leere Liste');
      return liste[Math.floor(zufall.zahl() * liste.length)]!;
    },
    abzweigen: () => erzeugeZufall(naechste()),
  };
  return zufall;
}

function rotl(x: number, k: number): number {
  return ((x << k) | (x >>> (32 - k))) >>> 0;
}
