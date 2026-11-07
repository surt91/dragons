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
 *
 * Posen (haltung.ts): Dieselben Module werden je Haltung anders gelegt – Rumpf am Boden und
 * eingeklappte Beine (liegend), eingerollt mit umgelegtem Schwanz (schlafend), Kopf am Boden
 * (fressend), Flügelschlag bzw. Körperwelle (fliegend) und Gangzyklus (laufend).
 */
import type { Aussehen, Pose } from '@drachen/kern';
import {
  band, ellipse, glaetten, ik, type Kontrollpunkt, quadratisch, roehre, turtle, umriss, type Segment,
} from './kurven.ts';
import {
  type BauOptionen, type BeinArt, type FluegelArt, beinVersatz, fluegelSchlag, fussBahn, glatt, phaseVon,
} from './haltung.ts';
import type {
  Bein, Fluegel, FluegelFeld, Geometrie, Horn, Knochen, Kopf, KopfStachel, Rechteck, RueckenElement, Schwanzspitze,
} from './typen.ts';
import { type Punkt, plus, minus, mal, laenge, normiert, richtung, drehe, lerp, senkrecht, winkelVon } from './vektor.ts';

/** Bezugsmaß des Glutdrachen: (Rumpf + Hals + Schwanz) · Rumpfdicke. */
const STATUR_BEZUG = (150 + 122 + 235) * 40;

/** Kamera leicht von oben: Anteil, mit dem die waagrechte Flügelspannweite im Bild sichtbar wird. */
const AUFSICHT = 0.3;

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

/** Stützpunkte des Kopfumrisses (Kopfkoordinaten). */
const KOPF_UMRISS: readonly (readonly [number, number])[] = [
  [-0.12, 0.42], [0.18, 0.6], [0.42, 0.56], [0.6, 0.4], [0.84, 0.33], [0.99, 0.2], [1.04, 0.02],
  [1.0, -0.1], [0.9, -0.15], [0.92, -0.24], [0.74, -0.38], [0.38, -0.48], [0.05, -0.44], [-0.16, -0.22],
];

const klemme = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));

export function bauen(a: Aussehen, optionen: BauOptionen = {}): Geometrie {
  const alle: Punkt[] = []; // für die Bounding Box
  const merke = <T extends readonly Punkt[]>(pts: T): T => {
    for (const p of pts) alle.push(p);
    return pts;
  };
  const pose: Pose = optionen.pose ?? 'stehend';
  const phase = phaseVon(optionen);
  const plan = a.bauplan;
  const st = statur(a);
  const hatFluegel = a.fluegel > 0.05;
  const liegt = pose === 'liegend' || pose === 'schlafend';
  const fliegt = pose === 'fliegend';
  const gleiten = fliegt && optionen.gleiten === true;
  const schwebt = fliegt || (plan === 'himmel' && (pose === 'stehend' || pose === 'laufend'));
  const istSchlank = plan === 'wurm' || plan === 'himmel';
  const upR = istSchlank ? 0.95 : 0.78, loR = istSchlank ? 1.05 : 1.22;

  // ------------------------------------------------------------ Haltung
  const schlag = fliegt && hatFluegel ? fluegelSchlag(phase, a.fluegelHebung, gleiten) : null;
  // wandernde Körperwelle: Flug ohne Flügel (Himmelsdrache), Schlängeln am Boden (Lindwurm)
  const wandern = fliegt && !hatFluegel
    ? Math.max(a.rumpfWelle, 18)
    : pose === 'laufend' && istSchlank ? Math.max(a.rumpfWelle, plan === 'wurm' ? 12 : 18) : 0;
  const wellenLaenge = (2 * Math.max(20 * st, a.rumpfLaenge)) / Math.max(0.6, a.rumpfFrequenz);
  const welleBei = (s: number, amp: number): number => amp * Math.sin(2 * Math.PI * (s / wellenLaenge - phase));
  const spannweite = a.fluegel * a.rumpfLaenge * 1.25;
  const beinLaenge = plan === 'himmel' ? a.beinHoehe * 0.42 : a.beinHoehe;
  const standHoehe = a.beinHoehe + a.rumpfDicke * (plan === 'wurm' ? 0.55 : 0.35);

  let wippen = 0;
  if (schlag) wippen = schlag.wippen * spannweite * 0.035;
  else if (pose === 'laufend' && !istSchlank) wippen = -Math.cos(4 * Math.PI * phase) * beinLaenge * 0.03;
  else if (wandern > 0 && fliegt) wippen = Math.sin(2 * Math.PI * phase) * a.rumpfDicke * 0.12;

  let s0y: number;
  if (liegt) s0y = a.rumpfDicke * (istSchlank ? 1 : 0.95) * loR + (istSchlank ? 0 : beinLaenge * 0.07) + st;
  else if (pose === 'fressend') s0y = plan === 'himmel' ? beinLaenge * 1.05 + a.rumpfDicke * 0.35 : standHoehe - a.beinHoehe * 0.05;
  else if (pose === 'laufend' && !schwebt) s0y = standHoehe - a.beinHoehe * 0.06;
  else s0y = standHoehe;
  const anker: Punkt = [-a.rumpfLaenge * 0.5, s0y];

  const beinArt: BeinArt = liegt ? 'liegen'
    : fliegt ? 'anziehen'
      : pose === 'laufend' ? 'laufen'
        : schwebt ? 'baumeln' : 'stehen';
  const fluegelArt: FluegelArt = pose === 'stehend' ? 'zeigen' : fliegt ? 'schlag' : 'angelegt';
  const augenZu = pose === 'schlafend';

  // Rumpf
  let neigung = a.rumpfNeigung, woelbung = a.rumpfWoelbung;
  if (liegt) {
    neigung = klemme(a.rumpfNeigung * 0.25, -4, 5) + 2;
    woelbung = a.rumpfWoelbung + (pose === 'schlafend' ? 6 : 0);
  } else if (pose === 'fressend') neigung = a.rumpfNeigung - 4;
  else if (fliegt) {
    neigung = klemme(a.rumpfNeigung * 0.2, -3, 3);
    woelbung = a.rumpfWoelbung * 0.5;
  } else if (pose === 'laufend') neigung = a.rumpfNeigung * 0.6;
  const welleStatisch = fliegt ? 0 : a.rumpfWelle * (liegt ? 0.8 : 1);

  // Kopf: zusätzliche Drehung (der gemalte Kopf dreht sich mit 0,6 · Kopfwinkel, siehe Zeichenplan)
  const gemalt = (ziel: number): number => ziel - a.kopfWinkel * 0.6;
  let kopfDrehung = 0;
  if (pose === 'liegend') kopfDrehung = -3;
  else if (pose === 'fressend') kopfDrehung = gemalt(-72);
  else if (pose === 'schlafend') kopfDrehung = gemalt(-9);
  else if (fliegt) kopfDrehung = gemalt(-4 - (schlag ? schlag.wippen * 2 : 0));
  else if (pose === 'laufend') kopfDrehung = gemalt(-7);
  const kopfAnsatz: Kopf['ansatz'] = fliegt || pose === 'laufend' || pose === 'schlafend' ? 'hinten' : 'unten';

  // ------------------------------------------------------------ Wirbelsäule
  // Schulter → Rumpf → Hüfte → Schwanz (rückwärts), Schulter → Hals (vorwärts)
  const S0: Punkt = [0, s0y + wippen];
  const nR = 5, nT = 10, nN = 4;
  const rumpfSeg: Segment[] = [];
  for (let i = 0; i < nR; i++) {
    const t = (i + 0.5) / nR;
    const welle = wandern > 0 ? welleBei(t * a.rumpfLaenge, wandern) : welleStatisch * Math.sin(Math.PI * a.rumpfFrequenz * t);
    rumpfSeg.push({
      len: a.rumpfLaenge / nR,
      winkel: 180 + neigung + woelbung * (2 * t - 1) + welle,
      r: a.rumpfDicke * (istSchlank ? 1.0 : 0.9 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * (i === nR - 1 && !istSchlank ? 0.92 : 1),
      oben: upR,
      unten: loR,
    });
  }
  const huefte = turtle(S0, rumpfSeg).at(-1) ?? S0;
  const schwanzR = (i: number): number => a.schwanzDicke + (2.2 * st - a.schwanzDicke) * Math.pow((i + 1) / nT, 0.95);

  // Schwanzrichtung je Segment
  const schwanzWinkel: number[] = [];
  let wendeSegment = -1;
  if (pose === 'schlafend' && plan !== 'wurm') {
    // Um den Körper gelegt: hinter der Hüfte zum Boden, dann auf der fernen Seite nach vorn;
    // die Spitze schaut vor der Brust hervor und biegt sich leicht hoch.
    const absinken = Math.max(4 * st, huefte[1] - schwanzR(2) * 1.05);
    const bogen = klemme(absinken / 0.6, a.schwanzLaenge * 0.16, a.schwanzLaenge * 0.42);
    const segL = a.schwanzLaenge / nT;
    for (let i = 0; i < nT; i++) {
      const s = (i + 0.5) * segL;
      const t = (i + 0.5) / nT;
      // vorn liegt die Spitze flach
      const w = s < bogen ? 192 + 168 * glatt(s / bogen) : 360 + 4 * glatt((t - 0.82) / 0.18);
      if (wendeSegment < 0 && w >= 320) wendeSegment = i;
      schwanzWinkel.push(w);
    }
  } else {
    for (let i = 0; i < nT; i++) {
      const t = (i + 0.5) / nT;
      let w: number;
      if (pose === 'liegend' || pose === 'schlafend') {
        // liegend (beim schlafenden Lindwurm ebenso: der niedrige Leib lässt keinen Bogen zu)
        w = 180 + 34 * (1 - glatt(t / 0.32)) + 4 * Math.sin(2 * Math.PI * t * Math.max(0.5, a.schwanzFrequenz) + a.schwanzPhase * Math.PI)
          - 24 * glatt((t - 0.78) / 0.22);
      } else if (fliegt) {
        w = wandern > 0
          ? 180 + welleBei(a.rumpfLaenge + t * a.schwanzLaenge, wandern * (1 + 0.3 * t))
          : 182 + a.schwanzSenkung * 0.1 * Math.cos(Math.PI * t) + 7 * (0.3 + t) * Math.sin(2 * Math.PI * (phase - 0.3 - 0.6 * t)) * (gleiten ? 0.25 : 1);
      } else if (pose === 'laufend') {
        w = wandern > 0
          ? 180 + a.schwanzSenkung * 0.25 * Math.cos(Math.PI * t) + welleBei(a.rumpfLaenge + t * a.schwanzLaenge, Math.max(wandern, a.schwanzSenkung * 0.45))
          : 183 + a.schwanzSenkung * 0.3 * Math.cos(Math.PI * t) + 6 * (0.4 + t) * Math.sin(2 * Math.PI * (2 * phase - 0.7 * t));
      } else {
        w = 180 + a.schwanzSenkung * Math.cos(Math.PI * a.schwanzFrequenz * t + a.schwanzPhase * Math.PI);
      }
      schwanzWinkel.push(w);
    }
  }
  const schwanzSeg: Segment[] = schwanzWinkel.map((w, i) => ({ len: a.schwanzLaenge / nT, winkel: w, r: schwanzR(i), oben: 1, unten: 1 }));
  const hinten = turtle(S0, rumpfSeg.concat(schwanzSeg));

  // Hals
  const nackenForm = [-0.8, 0.25, 0.55, -0.45];
  const halsR = (t: number): number => a.rumpfDicke * 0.82 + (a.halsDicke - a.rumpfDicke * 0.82) * Math.min(1, t * 1.5);
  const halsSegmente = (winkel: (i: number, t: number) => number, laengenFaktor = 1): Segment[] => {
    const seg: Segment[] = [];
    for (let i = 0; i < nN; i++) {
      const t = (i + 1) / nN;
      seg.push({ len: (a.halsLaenge / nN) * laengenFaktor, winkel: winkel(i, t), r: halsR(t), oben: 0.82 + 0.1 * t, unten: 1.18 - 0.1 * t });
    }
    return seg;
  };
  const amBoden = (c: Kontrollpunkt): Kontrollpunkt => [c[0], Math.max(c[1], c[2] * c[4] + st), c[2], c[3], c[4]];
  const kopfWinkelEff = a.kopfWinkel + kopfDrehung;
  const kopfTiefster = (ende: Punkt): number => {
    const basis = plus(ende, mal(richtung(kopfWinkelEff), -a.kopfLaenge * 0.12));
    const rahmen = { basis, winkel: kopfWinkelEff, laenge: a.kopfLaenge, hoehe: a.kopfHoehe, schnauze: a.schnauze };
    return Math.min(...KOPF_UMRISS.map(([x, y]) => kopfPunkt(rahmen, x, y)[1]));
  };

  let halsSeg: Segment[];
  let kopfZiel: number | null = null;
  if (pose === 'fressend' || pose === 'schlafend') {
    // Halswinkel so suchen, dass der Kopf den Boden (bzw. die Vorderpfoten) berührt
    const fressen = pose === 'fressend';
    kopfZiel = fressen ? a.kopfLaenge * 0.03 : 1.5 * st;
    const zielProzedural = kopfZiel + (optionen.kopfKorrektur ?? 0);
    const bogenGrad = fressen ? -40 : 18;
    const laengenFaktor = fressen ? 1 : 0.72;
    const formS = fressen ? 0.15 : 0.1;
    const versuch = (alpha: number): { seg: Segment[]; tief: number } => {
      const seg = halsSegmente((i, t) => alpha + bogenGrad * (t - 0.5 / nN) + a.halsS * formS * nackenForm[i]!, laengenFaktor);
      const pts = turtle(S0, seg).map(amBoden);
      const ende = pts.at(-1)!;
      return { seg, tief: kopfTiefster([ende[0], ende[1]]) };
    };
    let lo = fressen ? -60 : -35, hi = 80;
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      if (versuch(m).tief > zielProzedural) hi = m;
      else lo = m;
    }
    halsSeg = versuch((lo + hi) / 2).seg;
  } else if (fliegt) {
    const hw = klemme(a.halsWinkel * 0.3, 6, 20) - (schlag ? schlag.wippen * 4 : 0);
    halsSeg = halsSegmente((i, t) => hw + a.halsS * 0.35 * nackenForm[i]! + (wandern > 0 ? welleBei(-t * a.halsLaenge, wandern * 0.5) : 0));
  } else if (pose === 'laufend') {
    halsSeg = halsSegmente((i) => a.halsWinkel * 0.6 + a.halsS * 0.6 * nackenForm[i]! + Math.cos(4 * Math.PI * phase) * 3);
  } else {
    const hw = pose === 'liegend' ? a.halsWinkel - 10 : a.halsWinkel;
    halsSeg = halsSegmente((i) => hw + a.halsS * nackenForm[i]!);
  }
  const vorne = turtle(S0, halsSeg);
  const s0: Kontrollpunkt = [S0[0], S0[1], a.rumpfDicke * (istSchlank ? 1 : 0.95), upR, loR];
  let ctrl: Kontrollpunkt[] = hinten.slice().reverse().concat([s0], vorne);
  // nicht durch den Boden; liegt der Schwanz auf, hebt sich die Spitze so weit, dass Spaten, Keule oder Quaste
  // über dem Boden bleiben (Unterkante des gemalten Teils in Spitzengrößen)
  if (!schwebt) {
    const unterSpitze = { spaten: 0.48, stachel: 0.3, keule: 0.9, quaste: 0.46, keine: 0 }[a.schwanzSpitze] * Math.max(0, a.spitzenGroesse);
    ctrl = ctrl.map((c, i) => {
      const k = amBoden(c);
      return i < 3 && unterSpitze > 0 ? [k[0], Math.max(k[1], (unterSpitze + st) * (1 - i / 3)), k[2], k[3], k[4]] : k;
    });
  }
  const proSeg = 8;
  const koerper = roehre(ctrl, proSeg);
  const N = koerper.s.length;
  const iSchulter = (nT + nR) * proSeg; // Index von S0
  const iHuefte = nT * proSeg;
  const iKopf = N - 1;
  // Schwanz umgeschlagen (schlafend): Stützstellen vor der Wende zeigen die Rückenseite nach unten
  const schwanzWende = wendeSegment >= 0 ? Math.max(0, Math.min(iHuefte, (nT - wendeSegment) * proSeg - proSeg / 2)) : 0;
  // Der umgelegte Schwanz liegt auf der nahen Seite vor dem Bauch; der Oberschenkel verdeckt die Wende.
  const schwanzVorn = schwanzWende > 0;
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
      // im umgeschlagenen Schwanzstück liegt der Rücken auf der „unteren“ Röhrenseite
      const gewendet = i < schwanzWende;
      const n = gewendet ? mal(kn(i), -1) : kn(i), t = kt(i);
      // am Boden keine Stacheln, die in den Boden zeigen (etwa im Bogen des umgelegten Schwanzes)
      if (!schwebt && n[1] < -0.2) continue;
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
        form = [];
        for (let k = 0; k < 14; k++) {
          const wk = (k / 14) * Math.PI * 2;
          const rr = k % 2 === 0 ? 0.55 : 0.36;
          form.push([0.3 + Math.cos(wk) * rr, Math.sin(wk) * rr]);
        }
        glatt2 = false;
        break;
      case 'quaste':
        form = [[0, 0.1], [0.5, 0.42], [0.7, 0.3], [1.0, 0.36], [0.85, 0.12], [1.15, 0.0], [0.85, -0.12], [1.0, -0.36], [0.7, -0.3], [0.5, -0.42], [0, -0.1]];
        break;
    }
    const pts = form.map(([x, y]) => welt(x * w, y * w));
    const umrissSpitze = merke(glatt2 ? glaetten(pts, true, 6) : pts);
    spitze = { typ: a.schwanzSpitze, p, d, w, umriss: umrissSpitze };
  }

  // ------------------------------------------------------------ Beine
  const beine: Geometrie['beine'] = { nah: [], fern: [] };
  const beinBauen = (iAnker: number, istVorne: boolean, fern: boolean, fussVersatz: number): void => {
    const c = km(iAnker), n = kn(iAnker), r = ks(iAnker)[2], lo = ks(iAnker)[4];
    let anker2 = minus(c, mal(n, r * lo * 0.3));
    if (fern) anker2 = plus(anker2, [6 * st, 5 * st]);
    const dicke = a.rumpfDicke * 0.5 * a.beinDicke;
    const zehR = Math.max(3 * st, dicke * 0.3);
    // Bezugslänge: Fallhöhe im Stand (Knochenlängen bleiben in allen Posen gleich)
    const fallRef = plan === 'himmel' ? Math.max(10 * st, a.beinHoehe * 0.42) : Math.max(10 * st, standHoehe - r * lo * 0.3 - zehR);
    let zehe: Punkt, knoechel: Punkt, knie: Punkt;
    let fussRichtung: Punkt = [1, 0];
    switch (beinArt) {
      case 'stehen':
      case 'baumeln': {
        const baumelt = beinArt === 'baumeln';
        zehe = baumelt
          ? [anker2[0] + (istVorne ? 18 : 10) * st + fussVersatz * st, anker2[1] - a.beinHoehe * 0.42]
          : [anker2[0] + (istVorne ? 10 : 18) * st + fussVersatz * st, zehR];
        const fall = Math.max(10 * st, anker2[1] - zehe[1]);
        const l3 = fall * (istVorne ? 0.24 : 0.3);
        knoechel = plus(zehe, mal(richtung(istVorne ? 78 : 112), l3));
        knie = ik(anker2, knoechel, fall * 0.5, fall * 0.46, !istVorne);
        break;
      }
      case 'laufen': {
        const l1 = fallRef * 0.5, l2 = fallRef * 0.46, l3 = fallRef * (istVorne ? 0.24 : 0.3);
        const { vor, hub } = fussBahn(phase + beinVersatz(a, istVorne, fern), 0.55);
        const weite = fallRef * (plan === 'wurm' ? 0.22 : 0.38);
        const basisX = anker2[0] + (istVorne ? 10 : 18) * st + fussVersatz * st * 0.5;
        const basisY = schwebt ? anker2[1] - fallRef : zehR;
        zehe = [basisX + vor * weite, basisY + hub * fallRef * (schwebt ? 0.2 : 0.3)];
        const kipp = hub * (istVorne ? 40 : 30);
        fussRichtung = richtung(-kipp * 0.8);
        knoechel = plus(zehe, mal(richtung((istVorne ? 78 : 112) + (istVorne ? -kipp : kipp) * 0.6), l3));
        knie = ik(anker2, knoechel, l1, l2, !istVorne);
        break;
      }
      case 'liegen': {
        const l1 = fallRef * 0.5, l2 = fallRef * 0.46, l3 = fallRef * (istVorne ? 0.24 : 0.3);
        const rKnie = dicke * 0.55, rKnoechel = dicke * 0.36;
        const versatz = fussVersatz * st * 0.6;
        if (istVorne) {
          // Ellbogen unter der Brust am Boden, Unterarm flach nach vorn (Sphinx)
          const ky = Math.max(rKnie + st, anker2[1] - l1);
          const dx = Math.sqrt(Math.max(0, l1 * l1 - (anker2[1] - ky) ** 2));
          knie = [anker2[0] - dx * 0.45 + versatz, ky];
          knoechel = [knie[0] + l2 * 0.92, rKnoechel + st];
          zehe = [knoechel[0] + l3 * 0.85, zehR];
        } else {
          // Oberschenkel nach vorn unten an die Flanke, Unterschenkel und Fuß flach nach vorn
          const ky = Math.max(rKnie + st, anker2[1] - l1 * 0.85);
          const dx = Math.sqrt(Math.max(0, l1 * l1 - (anker2[1] - ky) ** 2));
          knie = [anker2[0] + dx * 0.85 + versatz, ky];
          knoechel = [knie[0] + l2 * 0.5, rKnoechel + st];
          zehe = [knoechel[0] + l3 * 0.75, zehR];
        }
        break;
      }
      case 'anziehen': {
        const l1 = fallRef * 0.5, l2 = fallRef * 0.46, l3 = fallRef * (istVorne ? 0.24 : 0.3);
        const pendel = schlag ? schlag.wippen * 6 : Math.sin(2 * Math.PI * phase) * 4;
        if (istVorne) {
          // an die Brust gezogen: Oberarm nach hinten unten, Unterarm nach vorn, Pfote hängt
          knie = plus(anker2, mal(richtung(-118 + pendel), l1 * 0.6));
          knoechel = plus(knie, mal(richtung(-12 + pendel), l2 * 0.6));
          zehe = plus(knoechel, mal(richtung(-70 + pendel), l3 * 0.8));
          fussRichtung = richtung(-55 + pendel);
        } else {
          // nach hinten unter den Schwanz gestreckt
          knie = plus(anker2, mal(richtung(-50 + pendel), l1 * 0.7));
          knoechel = plus(knie, mal(richtung(-155 + pendel), l2 * 0.75));
          zehe = plus(knoechel, mal(richtung(-172 + pendel), l3 * 0.8));
          fussRichtung = richtung(-176 + pendel);
        }
        break;
      }
    }
    const fuss = plus(zehe, mal(fussRichtung, zehR * 1.6));
    // Krallen im Fußsystem: d entlang des Fußes, q quer (zeigt nach oben)
    let q = senkrecht(fussRichtung);
    if (q[1] < 0) q = mal(q, -1);
    const lokal = (p: Punkt, x: number, y: number): Punkt => plus(p, plus(mal(fussRichtung, x), mal(q, y)));
    const krallen: Punkt[][] = [];
    for (let k = 0; k < 3; k++) {
      const b = lokal(fuss, zehR * 0.3 - k * zehR * 0.9, -zehR * 0.35 + k * 0.6 * st);
      const kl = zehR * (1.5 - k * 0.2);
      const pts: Punkt[] = beinArt === 'baumeln'
        ? [lokal(b, 0, zehR * 0.5), lokal(b, kl * 0.8, -kl * 0.2), lokal(b, kl * 0.3, -kl * 0.9), lokal(b, 0, -zehR * 0.4)]
        : [lokal(b, 0, zehR * 0.55), lokal(b, kl * 0.9, zehR * 0.1), lokal(b, kl * 1.25, -zehR * 0.75), lokal(b, 0, -zehR * 0.55)];
      krallen.push(merke(pts));
    }
    const ctrlBein: Kontrollpunkt[] = [
      [anker2[0], anker2[1], dicke * (istVorne ? 0.95 : 1.15), 1, 1],
      [...lerp(anker2, knie, 0.55), dicke * (istVorne ? 0.75 : 0.9), 1, 1],
      [knie[0], knie[1], dicke * 0.5, 1, 1],
      [knoechel[0], knoechel[1], dicke * 0.34, 1, 1],
      [zehe[0], zehe[1], zehR, 1, 1],
      [fuss[0], fuss[1], zehR * 0.8, 1, 1],
    ];
    const roe = roehre(ctrlBein, 7);
    const bein: Bein = {
      vorne: istVorne, fern, roehre: roe, umriss: merke(umriss(roe, true, true)),
      anker: anker2, ankerIndex: Math.max(0, Math.min(N - 1, iAnker)), knie, knoechel, zehe, fuss, dicke, zehR, krallen,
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
  if (hatFluegel) {
    const flug = (fern: boolean): Fluegel => {
      const iW = plan === 'wyvern' ? iSchulter + Math.round(proSeg * 0.2) : iSchulter - Math.round(proSeg * 0.75);
      let R = plus(km(iW), mal(kn(iW), ks(iW)[2] * ks(iW)[3] * 0.55));
      const iB = iSchulter - Math.round(proSeg * nR * 0.62);
      let B = plus(km(iB), mal(kn(iB), ks(iB)[2] * ks(iB)[3] * 0.6));
      const S = spannweite * (fern ? 0.93 : 1);
      if (fern) {
        R = plus(R, [7 * st, 6 * st]);
        B = plus(B, [7 * st, 6 * st]);
      }
      const vier = a.fluegelFinger === 4;
      const laengen = vier ? [1.0, 0.88, 0.74, 0.58] : [1.0, 0.84, 0.64];
      let E: Punkt, W: Punkt, F: Punkt[], dz: Punkt, heb: number;
      if (fluegelArt === 'angelegt') {
        // an den Rumpf gelegt: Oberarm nach hinten, Unterarm nach vorn oben (Handgelenk über der Schulter),
        // Finger gefaltet entlang der Flanke nach hinten
        heb = 0;
        const hb = winkelVon(minus(B, R));
        E = plus(R, mal(richtung(hb + 30), S * 0.24));
        W = plus(E, mal(richtung(hb - 140 + (fern ? 6 : 0)), S * 0.34));
        const facher = vier ? 10 : 13;
        F = laengen.map((l, k) => plus(W, mal(richtung(hb + 8 + k * facher + (fern ? -4 : 0)), S * 0.86 * l * 0.62)));
        dz = plus(W, mal(richtung(hb - 120), S * 0.06));
      } else {
        // Flügelebene: x nach vorn, y = Spannweite. 'zeigen' legt sie in die Bildebene (Seitenansicht wie bisher),
        // 'schlag' kippt sie um die Längsachse (Hebung) und zeigt sie von leicht oben (AUFSICHT).
        const schlagbar = fluegelArt === 'schlag' && schlag !== null;
        heb = schlagbar ? (fern ? 9 : 0) : a.fluegelHebung + (fern ? 9 : 0);
        const beug = schlagbar ? 1 - schlag.streckung : 0;
        const proj = schlagbar
          ? Math.sin((schlag.hebung * Math.PI) / 180) + (fern ? 1 : -1) * AUFSICHT * Math.cos((schlag.hebung * Math.PI) / 180)
          : 1;
        const welt = (p: Punkt): Punkt => [R[0] + p[0], R[1] + p[1] * proj];
        // Ellbogen leicht nach vorn, Unterarm zurück nach oben (Prototyp: 84°/128° – wirkte wie eine Säule)
        const Ep = mal(richtung(72 + heb + beug * 14), S * 0.27);
        const Wp = plus(Ep, mal(richtung(132 + heb + beug * 40), S * 0.42 * (1 - beug * 0.12)));
        const winkel = vier ? [150, 178, 205, 232] : [150, 178, 205];
        const Fp = winkel.map((w, k) => plus(Wp, mal(richtung(w + heb * 0.6 + (vier ? 0 : k * 8) + beug * (34 + k * 9)), S * 0.86 * laengen[k]! * (1 - beug * 0.32))));
        E = welt(Ep);
        W = welt(Wp);
        F = Fp.map(welt);
        dz = welt(plus(Wp, mal(richtung(55 + heb), S * 0.08)));
      }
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
      const daumen: [Punkt, Punkt, Punkt] = [plus(W, mal(richtung(145 + heb), 4 * k)), dz, plus(W, mal(richtung(-30 + heb), 4 * k))];
      return { fern, art: fluegelArt, R, E, W, F, B, spannweite: S, hebung: heb, hautUmriss, felder, knochen, daumen };
    };
    fluegel = { fern: flug(true), nah: flug(false) };
  }

  // ------------------------------------------------------------ Kopf
  const kw = kopfWinkelEff;
  const kopfBasis = plus(km(iKopf), mal(richtung(kw), -a.kopfLaenge * 0.12));
  const L = a.kopfLaenge, H = a.kopfHoehe, sn = a.schnauze;
  const kopfRahmen = { basis: kopfBasis, winkel: kw, laenge: L, hoehe: H, schnauze: sn };
  const K = (x: number, y: number): Punkt => kopfPunkt(kopfRahmen, x, y);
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
    ...kopfRahmen,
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

  // ------------------------------------------------------------ Bodenkontakt
  const rumpfMitteX = (km(iSchulter)[0] + km(iHuefte)[0]) / 2;
  let boden: Geometrie['boden'];
  const alleBeine = [...beine.nah, ...beine.fern];
  if (schwebt) {
    boden = { x: rumpfMitteX, von: Math.min(km(iHuefte)[0], km(iSchulter)[0]), bis: Math.max(km(iHuefte)[0], km(iSchulter)[0]), amBoden: false };
  } else if (liegt) {
    const xs: number[] = [];
    for (const p of koerper.unten) if (p[1] <= 3 * st) xs.push(p[0]);
    for (const b of alleBeine) for (const p of b.umriss) if (p[1] <= 2 * st) xs.push(p[0]);
    boden = xs.length > 0
      ? { x: rumpfMitteX, von: Math.min(...xs), bis: Math.max(...xs), amBoden: true }
      : { x: rumpfMitteX, von: rumpfMitteX, bis: rumpfMitteX, amBoden: true };
  } else {
    const fuesse = alleBeine.filter((b) => b.zehe[1] <= b.zehR + 2 * st);
    const xs = fuesse.flatMap((b) => [b.zehe[0] - b.zehR, b.fuss[0] + b.zehR * 1.5]);
    // Mitte zwischen vorderen und hinteren Füßen (bzw. aller Füße, wenn nur ein Paar steht)
    const mittel = (bs: Bein[]): number | null => (bs.length ? bs.reduce((x, b) => x + (b.zehe[0] + b.fuss[0]) / 2, 0) / bs.length : null);
    const v = mittel(fuesse.filter((b) => b.vorne)), h = mittel(fuesse.filter((b) => !b.vorne));
    const x = v !== null && h !== null ? (v + h) / 2 : (v ?? h ?? rumpfMitteX);
    boden = xs.length > 0 ? { x, von: Math.min(...xs), bis: Math.max(...xs), amBoden: true } : { x: rumpfMitteX, von: rumpfMitteX, bis: rumpfMitteX, amBoden: true };
  }

  return {
    statur: st,
    schwebt,
    pose,
    phase,
    kopfDrehung,
    kopfZiel,
    augenZu,
    schwanzWende,
    schwanzVorn,
    boden,
    anker,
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
