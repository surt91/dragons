/**
 * Kiefergelenk im Zeichenplan: der gemalte Kopf als Stücke (Oberkopf, Unterkiefer, Kehle, Maulinneres) auf dem Netz des
 * ganzen Kopfes. Der Unterkiefer dreht in der Welt um das Kiefergelenk, also nach der Gitterverformung des Kopfes
 * (Schnauze, Kopfhöhe) – so bleibt er starr, wie ein Papierteil an einer Niete.
 *
 * Zeichenfolge: Maulinneres (oben, unten), Kehle, Unterkiefer, Oberkopf. In Ruhe ergeben die Stücke das ganze Bild
 * (werkzeuge/teile/kiefer_teilen.py prüft das). Das Maulinnere liegt nur im Keil zwischen der Maullinie und ihrer
 * Drehung; im Plan wird es dafür auf ein eigenes Netz genau über dem Keil gelegt, die Papierfigur schneidet es in 2D zu.
 */
import type { Rampe } from '../farbe.ts';
import { type Punkt, abstand, minus } from '../geometrie/vektor.ts';
import { KIEFER, type KieferMeta, type KopfName, type KopfStueck, type UV } from '../teile/manifest.ts';
import type { Material } from './material.ts';
import { type Netz, leeresNetz, linie, seil } from './netz.ts';

/** Schleimhaut-Lasur des Maulinneren: dunkler Rachen, rosa Zunge und Gaumen, blasse Lichter. */
export const SCHLEIMHAUT: Rampe = [[0.22, 0.07, 0.06], [0.74, 0.38, 0.35], [0.95, 0.8, 0.74]];

/** Was ein Stück des Kopfes ausmacht. */
export interface StueckArt {
  /** Name des Zeichenbefehls; der Oberkopf heißt wie der ganze Kopf. */
  befehl: string;
  /**
   * Kanal der Teilungsmaske (geschnitten aus dem Kopfbild; mit `retusche` aus diesem Bild, wo der Kopf es hat) oder ein
   * eigenes Bild (Maulinneres).
   */
  quelle: { kanal: readonly [number, number, number]; retusche?: 'kiefer' } | { bild: 'maul-oben' | 'maul-unten' };
  /** Glied, mit dem das Stück dreht. */
  haengtAm: 'oberkopf' | 'unterkiefer';
  /** Ragt beim Öffnen über den Umriss des geschlossenen Kopfes hinaus (zählt für die Grenzen). */
  ueberUmriss: boolean;
  /** Nur bei offenem Maul zu sehen. */
  nurOffen: boolean;
}

/** Die Stücke des Kopfes; neue Stücke kommen als Eintrag hierher (und in die Zeichenfolge). */
export const STUECKE: Readonly<Record<KopfStueck, StueckArt>> = {
  'maul-oben': { befehl: 'kopf-maul-oben', quelle: { bild: 'maul-oben' }, haengtAm: 'oberkopf', ueberUmriss: false, nurOffen: true },
  'maul-unten': { befehl: 'kopf-maul-unten', quelle: { bild: 'maul-unten' }, haengtAm: 'unterkiefer', ueberUmriss: false, nurOffen: true },
  kehle: { befehl: 'kopf-kehle', quelle: { kanal: [0, 0, 1] }, haengtAm: 'oberkopf', ueberUmriss: false, nurOffen: false },
  unterkiefer: { befehl: 'kopf-kiefer', quelle: { kanal: [0, 1, 0], retusche: 'kiefer' }, haengtAm: 'unterkiefer', ueberUmriss: true, nurOffen: false },
  oberkopf: { befehl: 'kopf', quelle: { kanal: [1, 0, 0] }, haengtAm: 'oberkopf', ueberUmriss: false, nurOffen: false },
};
/** Zeichenfolge der Stücke (hinten → vorn). */
export const STUECK_FOLGE: readonly KopfStueck[] = ['maul-oben', 'maul-unten', 'kehle', 'unterkiefer', 'oberkopf'];
/** Stück zum Namen eines Zeichenbefehls. */
export const stueckVonBefehl = (name: string): KopfStueck | undefined => STUECK_FOLGE.find((s) => STUECKE[s].befehl === name);
/** Name des Zeichenbefehls der Falte an der Wange (liegt im Kopf). */
export const FALTE_BEFEHL = 'kopf-falte';
/** Unter diesem Winkel (rad) gilt das Maul im Zeichenplan als geschlossen. */
export const KIEFER_ZU_PLAN = 1e-4;

/** Größter Öffnungswinkel des Kiefers einer Kopfform (rad), für ihn ist das Maulinnere gezeichnet. */
export const kieferMax = (kopf: KopfName): number => (KIEFER[kopf].winkel * Math.PI) / 180;

/** Kiefergelenk in der Welt (Ruhelage): Drehpunkt, Maullinie und Umriss des Unterkiefers. */
export interface KieferLage {
  kopf: KopfName;
  drehpunkt: Punkt;
  maullinie: Punkt[];
  /** Konvexe Hülle des Unterkiefers. */
  kiefer: Punkt[];
  /** Hinterkante des Unterkiefers (Mundwinkel abwärts) und ob dort beim Öffnen eine Falte gezeichnet wird. */
  hinterkante: Punkt[];
  falte: boolean;
  /** Größter Öffnungswinkel (rad). */
  max: number;
}

/** Abbildung des gemalten Kopfes in die Welt und zurück. */
export interface KopfBild {
  teil: KopfName;
  abbilden: (uv: UV) => Punkt;
  /** Umkehrung von `abbilden`. */
  bild: (p: Punkt) => UV;
}

export function kieferLage(k: KopfBild): KieferLage {
  const m: KieferMeta = KIEFER[k.teil];
  return {
    kopf: k.teil, drehpunkt: k.abbilden(m.drehpunkt), maullinie: m.maullinie.map(k.abbilden), kiefer: m.kiefer.map(k.abbilden),
    hinterkante: m.hinterkante.map(k.abbilden), falte: m.falte, max: kieferMax(k.teil),
  };
}

/** Drehung um p (rad, gegen den Uhrzeigersinn bei y nach oben). Der Kiefer öffnet sich mit negativem Winkel. */
export function dreheUmPunkt(q: Punkt, p: Punkt, w: number): Punkt {
  const c = Math.cos(w), s = Math.sin(w), d = minus(q, p);
  return [p[0] + d[0] * c - d[1] * s, p[1] + d[0] * s + d[1] * c];
}

function gedreht(n: Netz, p: Punkt, w: number): Netz {
  const pos = n.pos.slice();
  for (let i = 0; i + 1 < pos.length; i += 2) {
    const q = dreheUmPunkt([pos[i]!, pos[i + 1]!], p, w);
    pos[i] = q[0];
    pos[i + 1] = q[1];
  }
  return { ...n, pos };
}

/**
 * Netz genau über dem Keil zwischen der Maullinie und ihrer Drehung um `w` (etwas darüber hinaus, unter die Lippen).
 * Die Texturkoordinate gehört zur Ruhelage des Stücks: `zurueck` dreht in sie zurück (Unterkiefer: um +w).
 */
function keilNetz(k: KopfBild, lage: KieferLage, w: number, zurueck: number): Netz {
  const n = leeresNetz();
  const rand = 0.06; // rad über den Keil hinaus (unter Ober- und Unterlippe)
  const winkel = [-rand, ...Array.from({ length: 7 }, (_, j) => (j / 6) * w), w + rand];
  const linie = lage.maullinie;
  for (const p of linie) {
    for (const t of winkel) {
      const q = dreheUmPunkt(p, lage.drehpunkt, -t);
      const uv = k.bild(dreheUmPunkt(q, lage.drehpunkt, zurueck));
      n.pos.push(q[0], q[1]);
      n.uv.push(uv[0], uv[1]);
      n.q.push(0);
      n.s.push(uv[0]);
      n.mu.push(q[0], q[1]);
      n.al.push(1);
    }
  }
  const m = winkel.length;
  for (let i = 1; i < linie.length; i++) {
    for (let j = 1; j < m; j++) {
      const a = (i - 1) * m + j - 1, b = a + 1, c = i * m + j - 1, d = c + 1;
      n.idx.push(a, c, b, b, c, d);
    }
  }
  return n;
}

/** Material eines Stücks aus dem Material des ganzen Kopfes. */
function stueckMaterial(kopf: Material, stueck: KopfStueck, zaehne: boolean): Material {
  if (!('bild' in STUECKE[stueck].quelle)) return { ...kopf, stueck };
  // Maulinneres: eigene Lasur, ohne Muster und Schillern; Tiere ohne Zähne bekommen die zahnlose Fassung
  return {
    textur: kopf.textur, stueck, haut: SCHLEIMHAUT, kontrast: 0.9, fadeEbene: kopf.fadeEbene, zahnlos: !zaehne,
    ...(kopf.skelett ? { skelett: true } : {}),
  };
}

export interface StueckBefehl {
  name: string;
  stueck: KopfStueck;
  netz: Netz;
  material: Material;
}

/** Zeichenbefehle des Kopfes in Stücken, alle in Ruhe auf dem Netz des ganzen Kopfes (für die Gliederfigur). */
export function stueckeInRuhe(netz: Netz, material: Material, zaehne: boolean): StueckBefehl[] {
  return STUECK_FOLGE.map((s) => ({ name: STUECKE[s].befehl, stueck: s, netz, material: stueckMaterial(material, s, zaehne) }));
}

/** Zeichenbefehle des Kopfes in Stücken, Kiefer um `winkel` (rad, 0 … größter Winkel) geöffnet. */
export function kopfStuecke(k: KopfBild, lage: KieferLage, netz: Netz, material: Material, zaehne: boolean, winkel: number): StueckBefehl[] {
  const w = Math.max(0, Math.min(lage.max, Number.isFinite(winkel) ? winkel : 0));
  const ruhe = stueckeInRuhe(netz, material, zaehne);
  // geschlossen: kein Maulinneres (es ragte sonst über dünne Schnauzen hinaus)
  if (w <= KIEFER_ZU_PLAN) return ruhe.filter((b) => !STUECKE[b.stueck].nurOffen);
  const kiefer = gedreht(netz, lage.drehpunkt, -w);
  const netzVon = (s: KopfStueck): Netz => {
    const art = STUECKE[s], amKiefer = art.haengtAm === 'unterkiefer';
    if ('bild' in art.quelle) return keilNetz(k, lage, w, amKiefer ? w : 0);
    return amKiefer ? kiefer : netz;
  };
  return ruhe.map((b) => ({ ...b, netz: netzVon(b.stueck) }));
}

/** Tusche der Falte an der Wange (Zeichenplan) und dieselbe Farbe für die Papierfigur. */
export const FALTE_TUSCHE: Rampe = [[0.24, 0.15, 0.08], [0.24, 0.15, 0.08], [0.3, 0.2, 0.12]];
export const falteFarbe = (deckung: number): string =>
  `rgba(${FALTE_TUSCHE[1].map((x) => Math.round(x * 255)).join(', ')}, ${deckung})`;
/** Dicke der Falte entlang der Hinterkante (t = 0 … 1, Anteil der vollen Breite): an beiden Enden spitz. */
export const falteProfil = (t: number): number => Math.sin(Math.PI * (0.08 + 0.84 * t)) ** 0.7;
/** Bei diesem Winkel (rad) ist die Falte voll zu sehen; darunter blendet sie ein. */
const FALTE_VOLL = (10 * Math.PI) / 180;

/** Deckkraft der Falte an der Hinterkante beim Kieferwinkel `w` (0 ohne Falte). */
export function falteDeckung(lage: Pick<KieferLage, 'falte'>, w: number): number {
  return lage.falte ? 0.55 * Math.min(1, Math.max(0, w) / FALTE_VOLL) : 0;
}

/** Breite der Falte (Welt) aus der Länge des Mauls. */
export function falteBreite(maullinie: readonly Punkt[]): number {
  return 0.022 * abstand(maullinie[0] ?? [0, 0], maullinie.at(-1) ?? [0, 0]);
}

/**
 * Falte an der Wange: Beim Öffnen gleitet der Unterkiefer unter den Oberkopf, dessen Schnittkante quer durch die
 * Schuppen sichtbar bleibt. Ein an beiden Enden spitz zulaufender Tuschestrich entlang der Hinterkante macht daraus
 * eine Hautfalte. Null, wenn die Kopfform keine braucht oder das Maul zu ist.
 */
export function falteBefehl(lage: KieferLage, w: number): { name: string; netz: Netz; material: Material } | null {
  const deckung = falteDeckung(lage, w);
  if (deckung <= 0 || lage.hinterkante.length < 2) return null;
  const b = falteBreite(lage.maullinie);
  const n = lage.hinterkante.length;
  const r = lage.hinterkante.map((_, i) => b * 0.5 * falteProfil(i / (n - 1)));
  const l = linie(lage.hinterkante);
  return { name: FALTE_BEFEHL, netz: seil(l.mitte, l.norm, r, r, { quer: 2 }), material: { textur: null, haut: FALTE_TUSCHE, deckung, kante: 0.6 } };
}
