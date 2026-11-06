/**
 * Prozeduraler Drachen-Generator (Portierung von `bauen()` aus
 * prototypen/grafikproben/prozedural/drache.js).
 *
 * Aus einem `Aussehen` entsteht ohne DOM und ohne Zufall die vollständige Geometrie:
 * Wirbelsäulen-Kurve mit Dickenprofil → Körper; daran hängen Kopf, Hörner, Beine,
 * Flügel, Rückenkamm und Schwanzspitze als parametrische Module.
 *
 * Unterschied zum Prototyp: Absolute Kleinmaße (Versätze, Mindestgrößen) skalieren mit
 * der `statur`, damit kleine Arten wie der Funkendrache stimmige Proportionen behalten.
 * Für den Glutdrachen (statur = 1) ist das Ergebnis identisch.
 */
import type { Aussehen } from '@drachen/kern';
import {
  band, ellipse, glaetten, ik, type Kontrollpunkt, quadratisch, roehre, turtle, umriss, type Segment,
} from './kurven.ts';
import type {
  Bein, Fluegel, FluegelFeld, Geometrie, Horn, Knochen, Kopf, KopfStachel, Rechteck, RueckenElement, Schwanzspitze,
} from './typen.ts';
import { type Punkt, plus, minus, mal, laenge, normiert, richtung, drehe, lerp } from './vektor.ts';

/** Bezugsmaß des Glutdrachen: (Rumpf + Hals + Schwanz) · Rumpfdicke. */
const STATUR_BEZUG = (150 + 122 + 235) * 40;

/** Größenmaß relativ zum Glutdrachen. */
export function statur(a: Aussehen): number {
  const wert = Math.max(0, a.rumpfLaenge + a.halsLaenge + a.schwanzLaenge) * Math.max(0, a.rumpfDicke);
  const s = Math.sqrt(wert / STATUR_BEZUG);
  return Number.isFinite(s) ? Math.min(3, Math.max(0.2, s)) : 1;
}

/** Punkt im prozeduralen Kopf-Koordinatensystem (x längs, y quer in Kopfhöhen) → Welt. */
export function kopfPunkt(kopf: Pick<Kopf, 'basis' | 'winkel' | 'laenge' | 'hoehe' | 'schnauze'>, x: number, y: number): Punkt {
  const L = kopf.laenge, sn = kopf.schnauze;
  const sx = x <= 0.45 ? x * L : (0.45 + (x - 0.45) * sn) * L;
  return plus(kopf.basis, drehe([sx, y * kopf.hoehe], kopf.winkel));
}

export function bauen(a: Aussehen): Geometrie {
  const alle: Punkt[] = []; // für die Bounding Box
  const merke = <T extends readonly Punkt[]>(pts: T): T => {
    for (const p of pts) alle.push(p);
    return pts;
  };
  const plan = a.bauplan;
  const schwebt = plan === 'himmel';
  const st = statur(a);

  // ------------------------------------------------------------ Wirbelsäule
  // Schulter → Rumpf → Hüfte → Schwanz (rückwärts), Schulter → Hals (vorwärts)
  const S0: Punkt = [0, a.beinHoehe + a.rumpfDicke * (plan === 'wurm' ? 0.55 : 0.35)];
  const nR = 5, nT = 10, nN = 4;
  const istSchlank = plan === 'wurm' || plan === 'himmel';
  const upR = istSchlank ? 0.95 : 0.78, loR = istSchlank ? 1.05 : 1.22;
  const rumpfSeg: Segment[] = [];
  for (let i = 0; i < nR; i++) {
    const t = (i + 0.5) / nR;
    rumpfSeg.push({
      len: a.rumpfLaenge / nR,
      winkel: 180 + a.rumpfNeigung + a.rumpfWoelbung * (2 * t - 1) + a.rumpfWelle * Math.sin(Math.PI * a.rumpfFrequenz * t),
      r: a.rumpfDicke * (istSchlank ? 1.0 : 0.9 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * (i === nR - 1 && !istSchlank ? 0.92 : 1),
      oben: upR,
      unten: loR,
    });
  }
  const schwanzSeg: Segment[] = [];
  const spitzenR = 2.2 * st;
  for (let i = 0; i < nT; i++) {
    const t = (i + 0.5) / nT;
    schwanzSeg.push({
      len: a.schwanzLaenge / nT,
      winkel: 180 + a.schwanzSenkung * Math.cos(Math.PI * a.schwanzFrequenz * t + a.schwanzPhase * Math.PI),
      r: a.schwanzDicke + (spitzenR - a.schwanzDicke) * Math.pow((i + 1) / nT, 0.95),
      oben: 1,
      unten: 1,
    });
  }
  const hinten = turtle(S0, rumpfSeg.concat(schwanzSeg));
  const nackenForm = [-0.8, 0.25, 0.55, -0.45];
  const halsSeg: Segment[] = [];
  for (let i = 0; i < nN; i++) {
    const t = (i + 1) / nN;
    halsSeg.push({
      len: a.halsLaenge / nN,
      winkel: a.halsWinkel + a.halsS * nackenForm[i]!,
      r: a.rumpfDicke * 0.82 + (a.halsDicke - a.rumpfDicke * 0.82) * Math.min(1, t * 1.5),
      oben: 0.82 + 0.1 * t,
      unten: 1.18 - 0.1 * t,
    });
  }
  const vorne = turtle(S0, halsSeg);
  const s0: Kontrollpunkt = [S0[0], S0[1], a.rumpfDicke * (istSchlank ? 1 : 0.95), upR, loR];
  let ctrl: Kontrollpunkt[] = hinten.slice().reverse().concat([s0], vorne);
  // nicht durch den Boden
  if (!schwebt) ctrl = ctrl.map((c) => [c[0], Math.max(c[1], c[2] * c[4] + st), c[2], c[3], c[4]] as const);
  const proSeg = 8;
  const koerper = roehre(ctrl, proSeg);
  const N = koerper.s.length;
  const iSchulter = (nT + nR) * proSeg; // Index von S0
  const iHuefte = nT * proSeg;
  const iKopf = N - 1;
  merke(koerper.oben);
  merke(koerper.unten);
  const ks = (i: number): Kontrollpunkt => koerper.s[Math.max(0, Math.min(N - 1, i))]!;
  const km = (i: number): Punkt => koerper.mitte[Math.max(0, Math.min(N - 1, i))]!;
  const kn = (i: number): Punkt => koerper.norm[Math.max(0, Math.min(N - 1, i))]!;
  const kt = (i: number): Punkt => koerper.tang[Math.max(0, Math.min(N - 1, i))]!;

  // Bauch: vom hinteren Schwanzdrittel bis zum Hals
  const iBauch0 = Math.round(nT * 0.45 * proSeg);
  const bauchRampe = (i: number): number => Math.min(1, (i - iBauch0) / (proSeg * 2.5));
  const bauch = band(koerper, -0.98, (i) => -1 + 0.62 * bauchRampe(i), iBauch0, iKopf);

  // ------------------------------------------------------------ Rückenkamm
  const ruecken: RueckenElement[] = [];
  if (a.rueckenTyp !== 'keine' && a.rueckenGroesse > 0) {
    const iR0 = Math.round(nT * 0.32 * proSeg), iR1 = iKopf - Math.round(proSeg * 0.8);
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
      const n = kn(i), t = kt(i);
      const basis = koerper.oben[i]!;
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
      merke(form);
      ruecken.push({ index: i, basis, n, t, h, breite, umriss: form });
    }
  }

  // ------------------------------------------------------------ Schwanzspitze
  let spitze: Schwanzspitze | null = null;
  if (a.schwanzSpitze !== 'keine' && a.spitzenGroesse > 0) {
    const p = km(0);
    const d = normiert(minus(km(0), km(3)));
    const w = a.spitzenGroesse;
    const welt = (x: number, y: number): Punkt => plus(p, plus(mal(d, x), mal([-d[1], d[0]], y)));
    let form: [number, number][];
    let glatt = true;
    switch (a.schwanzSpitze) {
      case 'spaten':
        form = [[-0.15, 0], [-0.05, 0.3], [0.3, 0.46], [1.0, 0], [0.3, -0.46], [-0.05, -0.3]];
        break;
      case 'stachel':
        form = [[-0.1, 0.08], [0.5, 0.09], [0.38, 0.3], [1.0, 0], [0.38, -0.3], [0.5, -0.09], [-0.1, -0.08]];
        glatt = false;
        break;
      case 'keule':
        form = [];
        for (let k = 0; k < 14; k++) {
          const wk = (k / 14) * Math.PI * 2;
          const rr = k % 2 === 0 ? 0.55 : 0.36;
          form.push([0.3 + Math.cos(wk) * rr, Math.sin(wk) * rr]);
        }
        glatt = false;
        break;
      case 'quaste':
        form = [[0, 0.1], [0.5, 0.42], [0.7, 0.3], [1.0, 0.36], [0.85, 0.12], [1.15, 0.0], [0.85, -0.12], [1.0, -0.36], [0.7, -0.3], [0.5, -0.42], [0, -0.1]];
        break;
    }
    const pts = form.map(([x, y]) => welt(x * w, y * w));
    const umrissSpitze = merke(glatt ? glaetten(pts, true, 6) : pts);
    spitze = { typ: a.schwanzSpitze, p, d, w, umriss: umrissSpitze };
  }

  // ------------------------------------------------------------ Beine
  const beine: Geometrie['beine'] = { nah: [], fern: [] };
  const beinBauen = (iAnker: number, istVorne: boolean, fern: boolean, fussVersatz: number): void => {
    const c = km(iAnker), n = kn(iAnker), r = ks(iAnker)[2], lo = ks(iAnker)[4];
    let anker = minus(c, mal(n, r * lo * 0.3));
    if (fern) anker = plus(anker, [6 * st, 5 * st]);
    const dicke = a.rumpfDicke * 0.5 * a.beinDicke;
    const zehR = Math.max(3 * st, dicke * 0.3);
    const zehe: Punkt = schwebt
      ? [anker[0] + (istVorne ? 18 : 10) * st + fussVersatz * st, anker[1] - a.beinHoehe * 0.42]
      : [anker[0] + (istVorne ? 10 : 18) * st + fussVersatz * st, zehR];
    const fall = Math.max(10 * st, anker[1] - zehe[1]);
    const l3 = fall * (istVorne ? 0.24 : 0.3);
    const knoechel = plus(zehe, mal(richtung(istVorne ? 78 : 112), l3));
    const l1 = fall * 0.5, l2 = fall * 0.46;
    const knie = ik(anker, knoechel, l1, l2, !istVorne);
    const fuss = plus(zehe, [zehR * 1.6, 0]);
    const ctrlBein: Kontrollpunkt[] = [
      [anker[0], anker[1], dicke * (istVorne ? 0.95 : 1.15), 1, 1],
      [...lerp(anker, knie, 0.55), dicke * (istVorne ? 0.75 : 0.9), 1, 1],
      [knie[0], knie[1], dicke * 0.5, 1, 1],
      [knoechel[0], knoechel[1], dicke * 0.34, 1, 1],
      [zehe[0], zehe[1], zehR, 1, 1],
      [fuss[0], fuss[1], zehR * 0.8, 1, 1],
    ];
    const roe = roehre(ctrlBein, 7);
    const krallen: Punkt[][] = [];
    for (let k = 0; k < 3; k++) {
      const b = plus(fuss, [zehR * 0.3 - k * zehR * 0.9, -zehR * 0.35 + k * 0.6 * st]);
      const kl = zehR * (1.5 - k * 0.2);
      const pts: Punkt[] = schwebt
        ? [plus(b, [0, zehR * 0.5]), plus(b, [kl * 0.8, -kl * 0.2]), plus(b, [kl * 0.3, -kl * 0.9]), plus(b, [0, -zehR * 0.4])]
        : [plus(b, [0, zehR * 0.55]), plus(b, [kl * 0.9, zehR * 0.1]), plus(b, [kl * 1.25, -zehR * 0.75]), plus(b, [0, -zehR * 0.55])];
      krallen.push(merke(pts));
    }
    const bein: Bein = {
      vorne: istVorne, fern, roehre: roe, umriss: merke(umriss(roe, true, true)),
      anker, ankerIndex: Math.max(0, Math.min(N - 1, iAnker)), knie, knoechel, zehe, fuss, dicke, zehR, krallen,
    };
    (fern ? beine.fern : beine.nah).push(bein);
  };
  const vorderAnker = Math.min(iKopf - proSeg, iSchulter + Math.round(proSeg * 0.4));
  const hinterAnker = iHuefte + Math.round(proSeg * 0.55);
  if (plan === 'vierbeiner' || plan === 'himmel') {
    beinBauen(hinterAnker, false, true, -14);
    beinBauen(vorderAnker, true, true, -16);
    beinBauen(hinterAnker, false, false, 4);
    beinBauen(vorderAnker, true, false, 6);
  } else if (plan === 'wyvern') {
    beinBauen(hinterAnker, false, true, -16);
    beinBauen(hinterAnker, false, false, 6);
  } else if (plan === 'wurm') {
    beinBauen(vorderAnker, true, true, -18);
    beinBauen(vorderAnker, true, false, 4);
  }

  // ------------------------------------------------------------ Flügel
  let fluegel: Geometrie['fluegel'] = null;
  if (a.fluegel > 0.05) {
    const flug = (fern: boolean): Fluegel => {
      const iW = plan === 'wyvern' ? iSchulter + Math.round(proSeg * 0.2) : iSchulter - Math.round(proSeg * 0.75);
      let R = plus(km(iW), mal(kn(iW), ks(iW)[2] * ks(iW)[3] * 0.55));
      const iB = iSchulter - Math.round(proSeg * nR * 0.62);
      let B = plus(km(iB), mal(kn(iB), ks(iB)[2] * ks(iB)[3] * 0.6));
      const S = a.fluegel * a.rumpfLaenge * 1.25 * (fern ? 0.93 : 1);
      const heb = a.fluegelHebung + (fern ? 9 : 0);
      if (fern) {
        R = plus(R, [7 * st, 6 * st]);
        B = plus(B, [7 * st, 6 * st]);
      }
      // Ellbogen leicht nach vorn, Unterarm zurück nach oben (Prototyp: 84°/128° – wirkte wie eine Säule)
      const E = plus(R, mal(richtung(72 + heb), S * 0.27));
      const W = plus(E, mal(richtung(132 + heb), S * 0.42));
      const vier = a.fluegelFinger === 4;
      const winkel = vier ? [150, 178, 205, 232] : [150, 178, 205];
      const laengen = vier ? [1.0, 0.88, 0.74, 0.58] : [1.0, 0.84, 0.64];
      const F = winkel.map((w, k) => plus(W, mal(richtung(w + heb * 0.6 + (vier ? 0 : k * 8)), S * 0.86 * laengen[k]!)));
      const kerbe = (p: Punkt, q: Punkt, tiefe = 0.27): Punkt => lerp(lerp(p, q, 0.5), W, tiefe);
      const letzter = F[F.length - 1]!;
      const hinterKontrolle = lerp(lerp(letzter, B, 0.5), W, 0.16);
      let hautUmriss: Punkt[] = [R, E, W, F[0]!];
      const felder: FluegelFeld[] = [];
      for (let j = 1; j < F.length; j++) {
        const bogen = quadratisch(F[j - 1]!, kerbe(F[j - 1]!, F[j]!), F[j]!);
        hautUmriss = hautUmriss.concat(bogen);
        felder.push({ rand: [F[j - 1]!, ...bogen], finger: j - 1, innen: false });
      }
      const hinterBogen = quadratisch(letzter, hinterKontrolle, B);
      hautUmriss = hautUmriss.concat(hinterBogen);
      // Innenfeld: letzter Finger → Rücken (B) → Schulter (R) → Ellbogen (E)
      const amRuecken: Punkt[] = [];
      for (let j = 1; j <= 4; j++) amRuecken.push(lerp(B, R, j / 4));
      const amArm: Punkt[] = [];
      for (let j = 1; j <= 3; j++) amArm.push(lerp(R, E, j / 3));
      felder.push({ rand: [letzter, ...hinterBogen, ...amRuecken, ...amArm], finger: F.length - 1, innen: true });
      merke([R, E, W, B, ...F]);
      const k = S / 200;
      const knochen: Knochen[] = [
        { von: R, bis: E, rVon: 6.5 * k, rBis: 5 * k },
        { von: E, bis: W, rVon: 5 * k, rBis: 4 * k },
        ...F.map((f) => ({ von: W, bis: f, rVon: 3 * k, rBis: 0.4 * st })),
      ];
      const dz = plus(W, mal(richtung(55 + heb), S * 0.08));
      const daumen: [Punkt, Punkt, Punkt] = [plus(W, mal(richtung(145 + heb), 4 * k)), dz, plus(W, mal(richtung(-30 + heb), 4 * k))];
      return { fern, R, E, W, F, B, spannweite: S, hebung: heb, hautUmriss, felder, knochen, daumen };
    };
    fluegel = { fern: flug(true), nah: flug(false) };
  }

  // ------------------------------------------------------------ Kopf
  const kw = a.kopfWinkel;
  const kopfBasis = plus(km(iKopf), mal(richtung(kw), -a.kopfLaenge * 0.12));
  const L = a.kopfLaenge, H = a.kopfHoehe, sn = a.schnauze;
  const kopfRahmen = { basis: kopfBasis, winkel: kw, laenge: L, hoehe: H, schnauze: sn };
  const K = (x: number, y: number): Punkt => kopfPunkt(kopfRahmen, x, y);
  const kopfUmriss = merke(glaetten([K(-0.12, 0.42), K(0.18, 0.6), K(0.42, 0.56), K(0.6, 0.4), K(0.84, 0.33), K(0.99, 0.2), K(1.04, 0.02),
    K(1.0, -0.1), K(0.9, -0.15), K(0.92, -0.24), K(0.74, -0.38), K(0.38, -0.48), K(0.05, -0.44), K(-0.16, -0.22)], true, 6));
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
    const bart = (start: Punkt, phase: number, skal: number): Kontrollpunkt[] => {
      const pts: Kontrollpunkt[] = [];
      const len = a.barthaare * L * skal;
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const basisPunkt = plus(start, mal(richtung(kw + 195), len * t));
        const p = plus(basisPunkt, mal(richtung(kw + 105), Math.sin(t * Math.PI * 1.6 + phase) * 9 * st * t));
        pts.push([p[0], p[1], (2.2 * (1 - t) + 0.4) * st, 1, 1]);
      }
      merke(roehre(pts, 4).oben);
      return pts;
    };
    barthaare.push(bart(K(0.98, 0.04), 0, 1), bart(K(0.9, 0.0), 1.2, 0.8));
  }
  const kopf: Kopf = {
    ...kopfRahmen,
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

  // ------------------------------------------------------------ Hörner
  const hornBauen = (basis: Punkt, fern: boolean): Horn => {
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
  const hoerner = { fern: hornBauen(K(0.38, 0.58), true), nah: hornBauen(K(0.2, 0.5), false) };

  // ------------------------------------------------------------ Bounding Box
  const bbox: Rechteck = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const p of alle) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    bbox.minX = Math.min(bbox.minX, p[0]);
    bbox.maxX = Math.max(bbox.maxX, p[0]);
    bbox.minY = Math.min(bbox.minY, p[1]);
    bbox.maxY = Math.max(bbox.maxY, p[1]);
  }
  if (!schwebt) bbox.minY = Math.min(bbox.minY, 0);
  if (!Number.isFinite(bbox.minX)) Object.assign(bbox, { minX: 0, minY: 0, maxX: 1, maxY: 1 });

  return {
    statur: st,
    schwebt,
    koerper,
    koerperUmriss: umriss(koerper),
    index: { schulter: iSchulter, huefte: iHuefte, kopf: iKopf, bauchStart: iBauch0 },
    bauch,
    rueckenTyp: a.rueckenTyp,
    ruecken,
    spitze,
    beine,
    fluegel,
    kopf,
    hoerner,
    bbox,
  };
}

/** Hilfsfunktion für Tests und flache Stile: alle Punkte einer Geometrie. */
export function allePunkte(g: Geometrie): Punkt[] {
  const pts: Punkt[] = [...g.koerper.oben, ...g.koerper.unten, ...g.koerper.mitte];
  for (const r of g.ruecken) pts.push(...r.umriss);
  if (g.spitze) pts.push(...g.spitze.umriss);
  for (const b of [...g.beine.nah, ...g.beine.fern]) pts.push(...b.umriss, ...b.krallen.flat());
  if (g.fluegel) for (const f of [g.fluegel.nah, g.fluegel.fern]) pts.push(...f.hautUmriss, ...f.felder.flatMap((x) => x.rand), ...f.daumen);
  pts.push(...g.kopf.umriss, ...g.kopf.wangen.flatMap((s) => s.umriss), ...g.kopf.kamm.flatMap((s) => s.umriss));
  for (const b of g.kopf.barthaare) pts.push(...b.map((c) => [c[0], c[1]] as const));
  for (const h of [g.hoerner.nah, g.hoerner.fern]) pts.push(...h.umrisse.flat());
  return pts;
}

