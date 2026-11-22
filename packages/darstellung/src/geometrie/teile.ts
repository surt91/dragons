/**
 * Zierteile und Kopf der Geometrie: Rückenkamm, Schwanzspitze, prozeduraler Kopf und Hörner.
 * Reine Hilfsfunktionen für `bauen()` (`bauen.ts`).
 */
import type { Aussehen } from '@drachen/kern';
import { ellipse, glaetten, type Kontrollpunkt, roehre, type Roehre, umriss } from './kurven.ts';
import type { Geometrie, Horn, Kopf, KopfStachel, RueckenElement, Schwanzspitze } from './typen.ts';
import { type Punkt, drehe, laenge, lerp, mal, minus, normiert, plus, richtung } from './vektor.ts';

/** Punkt im prozeduralen Kopf-Koordinatensystem (x längs, y quer in Kopfhöhen) → Welt. */
export function kopfPunkt(kopf: Pick<Kopf, 'basis' | 'winkel' | 'laenge' | 'hoehe' | 'schnauze'>, x: number, y: number): Punkt {
  const L = kopf.laenge, sn = kopf.schnauze;
  const sx = x <= 0.45 ? x * L : (0.45 + (x - 0.45) * sn) * L;
  return plus(kopf.basis, drehe([sx, y * kopf.hoehe], kopf.winkel));
}

/** Stützpunkte des Kopfumrisses (Kopfkoordinaten). */
export const KOPF_UMRISS: readonly (readonly [number, number])[] = [
  [-0.12, 0.42], [0.18, 0.6], [0.42, 0.56], [0.6, 0.4], [0.84, 0.33], [0.99, 0.2], [1.04, 0.02],
  [1.0, -0.1], [0.9, -0.15], [0.92, -0.24], [0.74, -0.38], [0.38, -0.48], [0.05, -0.44], [-0.16, -0.22],
];

/** Rückenkamm (Stacheln, Platten, Mähne) entlang der Körperröhre. */
export function rueckenBauen(
  a: Aussehen, koerper: Roehre, schwanzWende: number, st: number, schwebt: boolean, tuer: boolean, iKopf: number, proSeg: number, nT: number,
): { ruecken: RueckenElement[]; punkte: Punkt[] } {
  const ruecken: RueckenElement[] = [];
  const punkte: Punkt[] = [];
  if (a.rueckenTyp === 'keine' || !(a.rueckenGroesse > 0)) return { ruecken, punkte };

  const N = koerper.s.length;
  const ks = (i: number): Kontrollpunkt => koerper.s[Math.max(0, Math.min(N - 1, i))]!;
  const km = (i: number): Punkt => koerper.mitte[Math.max(0, Math.min(N - 1, i))]!;
  const kn = (i: number): Punkt => koerper.norm[Math.max(0, Math.min(N - 1, i))]!;
  const kt = (i: number): Punkt => koerper.tang[Math.max(0, Math.min(N - 1, i))]!;

  const iR0 = tuer ? 0 : Math.round(nT * 0.32 * proSeg), iR1 = iKopf - Math.round(proSeg * 0.8);
  const schrittFaktor = a.rueckenTyp === 'maehne' ? 0.7 : a.rueckenTyp === 'platten' ? 1.5 : 1.05;
  const schritt = Math.max(5 * st, a.rueckenGroesse * schrittFaktor);
  let abstandAkk = 0;
  for (let i = iR0 + 1; i < iR1; i++) {
    abstandAkk += laenge(minus(km(i), km(i - 1)));
    if (abstandAkk < schritt) continue;
    abstandAkk = 0;
    const r = ks(i)[2];
    const skal = Math.max(0.3, Math.min(1.1, a.rumpfDicke > 0 ? r / a.rumpfDicke : 1));
    const h = a.rueckenGroesse * skal * (a.rueckenTyp === 'maehne' ? 1.2 : 1);
    // im umgeschlagenen Schwanzstück liegt der Rücken auf der „unteren“ Röhrenseite
    const gewendet = i < schwanzWende;
    const n = gewendet ? mal(kn(i), -1) : kn(i), t = kt(i);
    // am Boden keine Stacheln, die in den Boden zeigen (etwa im Bogen des umgelegten Schwanzes); an der Boxtür nur über der Kante
    if (!schwebt && n[1] < -0.2) continue;
    if (tuer && km(i)[1] < 0) continue;
    const basis = gewendet ? koerper.unten[i]! : koerper.oben[i]!;
    const breite = schritt * (a.rueckenTyp === 'platten' ? 0.62 : 0.5);
    const b1 = minus(plus(basis, mal(t, -breite)), mal(n, 2 * st));
    const b2 = minus(plus(basis, mal(t, breite)), mal(n, 2 * st));
    let form: Punkt[];
    if (a.rueckenTyp === 'stacheln') {
      const spitze = plus(plus(basis, mal(n, h)), mal(t, -h * 0.45));
      form = [b1, spitze, b2];
    } else if (a.rueckenTyp === 'platten') {
      form = [];
      for (let k = 0; k <= 8; k++) {
        const w = (k / 8) * Math.PI;
        form.push(plus(plus(basis, mal(t, -Math.cos(w) * breite)), mal(n, Math.sin(w) * h - 2 * st)));
      }
      form = glaetten(form, true, 5);
    } else {
      const spitze = plus(plus(basis, mal(n, h * 0.9)), mal(t, -h * 1.1));
      const mitte1 = plus(plus(basis, mal(n, h * 0.8)), mal(t, -h * 0.1));
      form = glaetten([b1, spitze, mitte1, b2], true, 5);
    }
    for (const p of form) punkte.push(p);
    ruecken.push({ index: i, basis, n, t, h, breite, umriss: form });
  }
  return { ruecken, punkte };
}

/** Schwanzspitze (Spaten, Stachel, Keule, Quaste). */
export function spitzeBauen(a: Aussehen, koerper: Roehre, spitzeW: number, tuer: boolean): { spitze: Schwanzspitze | null; punkte: Punkt[] } {
  if (a.schwanzSpitze === 'keine' || !(spitzeW > 0) || tuer) return { spitze: null, punkte: [] };
  const N = koerper.s.length;
  const km = (i: number): Punkt => koerper.mitte[Math.max(0, Math.min(N - 1, i))]!;
  const p = km(0);
  const d = normiert(minus(km(0), km(3)));
  const w = spitzeW;
  const welt = (x: number, y: number): Punkt => plus(p, plus(mal(d, x), mal([-d[1], d[0]], y)));
  let form: [number, number][];
  let glatt2 = true;
  switch (a.schwanzSpitze) {
    case 'spaten':
      form = [[-0.15, 0], [-0.05, 0.3], [0.3, 0.46], [1.0, 0], [0.3, -0.46], [-0.05, -0.3]];
      break;
    case 'stachel':
      form = [[-0.1, 0.08], [0.5, 0.09], [0.38, 0.3], [1.0, 0], [0.38, -0.3], [0.5, -0.09], [-0.1, -0.08]];
      glatt2 = false;
      break;
    case 'keule':
      // längliche Knochenkeule mit Höckern am Umriss (wie das gemalte Teil)
      form = [];
      for (let k = 0; k < 16; k++) {
        const wk = (k / 16) * Math.PI * 2;
        const rr = k % 2 === 0 ? 1 : 0.86;
        form.push([0.95 + Math.cos(wk) * 0.95 * rr, Math.sin(wk) * 0.46 * rr]);
      }
      glatt2 = false;
      break;
    case 'quaste':
      form = [[0, 0.1], [0.5, 0.42], [0.7, 0.3], [1.0, 0.36], [0.85, 0.12], [1.15, 0.0], [0.85, -0.12], [1.0, -0.36], [0.7, -0.3], [0.5, -0.42], [0, -0.1]];
      break;
  }
  const pts = form.map(([x, y]) => welt(x * w, y * w));
  const umrissSpitze = glatt2 ? glaetten(pts, true, 6) : pts;
  return { spitze: { typ: a.schwanzSpitze, p, d, w, umriss: umrissSpitze }, punkte: umrissSpitze };
}

/** Prozeduraler Kopf mit Zähnen, Wangen- und Kammstacheln sowie Barthaaren. */
export function kopfBauen(
  a: Aussehen, kopfEnde: Punkt, kw: number, kopfAnsatz: Kopf['ansatz'], st: number, schwebt: boolean,
): { kopf: Kopf; rahmen: Pick<Kopf, 'basis' | 'winkel' | 'laenge' | 'hoehe' | 'schnauze'>; punkte: Punkt[] } {
  const punkte: Punkt[] = [];
  const merke = <T extends readonly Punkt[]>(pts: T): T => {
    for (const p of pts) punkte.push(p);
    return pts;
  };
  const kopfBasis = plus(kopfEnde, mal(richtung(kw), -a.kopfLaenge * 0.12));
  const L = a.kopfLaenge, H = a.kopfHoehe, sn = a.schnauze;
  const rahmen = { basis: kopfBasis, winkel: kw, laenge: L, hoehe: H, schnauze: sn };
  const K = (x: number, y: number): Punkt => kopfPunkt(rahmen, x, y);
  const kopfUmriss = merke(glaetten(KOPF_UMRISS.map(([x, y]) => K(x, y)), true, 6));
  const augeC = K(0.5, 0.25);
  const zaehne: Punkt[][] = a.zaehne
    ? [[K(0.76, -0.16), K(0.81, -0.16), K(0.785, -0.3)], [K(0.86, -0.15), K(0.9, -0.14), K(0.88, -0.25)]]
    : [];
  const stachel = (pts: [Punkt, Punkt, Punkt]): KopfStachel => {
    merke(pts);
    return { basis: lerp(pts[0], pts[2], 0.5), spitze: pts[1], breite: laenge(minus(pts[0], pts[2])), umriss: pts };
  };
  const wangen: KopfStachel[] = [];
  for (let k = 0; k < Math.max(0, Math.floor(a.wangenStacheln)); k++) {
    const y = -0.36 + k * 0.17, x = 0.02 + k * 0.06;
    wangen.push(stachel([K(x + 0.12, y + 0.06), K(x - 0.32, y - 0.05 - k * 0.03), K(x + 0.12, y - 0.07)]));
  }
  const kamm: KopfStachel[] = [];
  for (let k = 0; k < Math.max(0, Math.floor(a.kamm)); k++) {
    const x = 0.34 - k * 0.14, y = 0.56 - k * 0.04;
    const hoehe = Math.max(0.05, 0.45 - k * 0.06);
    kamm.push(stachel([K(x + 0.07, y - 0.04), K(x - 0.14, y + hoehe), K(x - 0.1, y - 0.06)]));
  }
  const barthaare: Kontrollpunkt[][] = [];
  if (a.barthaare > 0) {
    const bart = (start: Punkt, versatzPhase: number, skal: number): Kontrollpunkt[] => {
      const pts: Kontrollpunkt[] = [];
      const len = a.barthaare * L * skal;
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const basisPunkt = plus(start, mal(richtung(kw + 195), len * t));
        const p = plus(basisPunkt, mal(richtung(kw + 105), Math.sin(t * Math.PI * 1.6 + versatzPhase) * 9 * st * t));
        pts.push([p[0], schwebt ? p[1] : Math.max(p[1], 0.6 * st), (2.2 * (1 - t) + 0.4) * st, 1, 1]);
      }
      merke(roehre(pts, 4).oben);
      return pts;
    };
    barthaare.push(bart(K(0.98, 0.04), 0, 1), bart(K(0.9, 0.0), 1.2, 0.8));
  }
  const kopf: Kopf = {
    ...rahmen,
    ansatz: kopfAnsatz,
    augeMitte: augeC,
    umriss: kopfUmriss,
    kehle: [K(-0.3, -0.24), K(0.3, -0.3), K(0.75, -0.3), K(0.95, -0.32), K(0.95, -0.7), K(-0.3, -0.7)],
    maul: glaetten([K(0.34, -0.19), K(0.6, -0.16), K(0.85, -0.13), K(0.98, -0.09)], false, 6),
    nuester: ellipse(K(0.93, 0.13), 0.035 * L, 0.022 * L, kw + 20, 12),
    auge: ellipse(augeC, 0.19 * H, 0.13 * H, kw, 24),
    pupille: ellipse(augeC, 0.035 * H, 0.115 * H, kw, 16),
    lichtpunkt: ellipse(plus(augeC, drehe([-0.05 * H, 0.05 * H], kw)), 0.032 * H, 0.032 * H, 0, 10),
    braue: glaetten([K(0.33, 0.36), K(0.46, 0.47), K(0.62, 0.42), K(0.6, 0.36), K(0.46, 0.4)], true, 5),
    zaehne,
    wangen,
    kamm,
    barthaare,
  };
  return { kopf, rahmen, punkte };
}

/** Hörnerpaar (fern und nah) samt Geweihzinken. */
export function hoernerBauen(
  a: Aussehen, rahmen: Pick<Kopf, 'basis' | 'winkel' | 'laenge' | 'hoehe' | 'schnauze'>, st: number,
): { hoerner: Geometrie['hoerner']; punkte: Punkt[] } {
  const punkte: Punkt[] = [];
  const merke = <T extends readonly Punkt[]>(pts: T): T => {
    for (const p of pts) punkte.push(p);
    return pts;
  };
  const kw = rahmen.winkel;
  const einHorn = (basis: Punkt, fern: boolean): Horn => {
    const n = 7;
    const len = Math.max(0, a.hornLaenge) * (fern ? 0.92 : 1);
    let start = 0, kr = 0;
    switch (a.hornTyp) {
      case 'gebogen': start = 150; kr = a.hornKruemmung * 120; break;
      case 'gerade': start = 145; kr = a.hornKruemmung * 40; break;
      case 'stummel': start = 120; kr = a.hornKruemmung * 30; break;
      case 'geweih': start = 112; kr = a.hornKruemmung * 50; break;
    }
    const breite = Math.max(0, a.hornBreite);
    const ctrlHorn: Kontrollpunkt[] = [[basis[0], basis[1], breite * 0.5, 1, 1]];
    let p = basis, w = kw + start + (fern ? 14 : 0);
    for (let i = 1; i <= n; i++) {
      w -= kr / n;
      p = plus(p, mal(richtung(w), len / n));
      ctrlHorn.push([p[0], p[1], breite * 0.5 * Math.pow(1 - i / n, 0.85) + 0.3 * st, 1, 1]);
    }
    const umrisse: Punkt[][] = [merke(umriss(roehre(ctrlHorn, 4), true, false))];
    const zinken: Kontrollpunkt[][] = [];
    if (a.hornTyp === 'geweih' && len > 0) {
      [0.4, 0.68].forEach((t, k) => {
        const c = ctrlHorn[Math.round(t * n)]!;
        const b: Punkt = [c[0], c[1]];
        const tl = len * (0.38 - k * 0.08);
        const tw = kw + 55 + k * 10;
        const tip = plus(b, mal(richtung(tw), tl));
        const mid = plus(lerp(b, tip, 0.5), mal(richtung(tw + 90), tl * 0.08));
        const zc: Kontrollpunkt[] = [[...b, breite * 0.35, 1, 1], [...mid, breite * 0.22, 1, 1], [...tip, 0.3 * st, 1, 1]];
        zinken.push(zc);
        umrisse.push(merke(umriss(roehre(zc, 4), true, false)));
      });
    }
    return { typ: a.hornTyp, basis, ctrl: ctrlHorn, zinken, umrisse };
  };
  const hoerner = {
    fern: einHorn(kopfPunkt(rahmen, 0.38, 0.58), true),
    nah: einHorn(kopfPunkt(rahmen, 0.2, 0.5), false),
  };
  return { hoerner, punkte };
}
