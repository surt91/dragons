/**
 * Prozeduraler Drachen-Generator (Portierung von `bauen()` aus
 * prototypen/grafikproben/prozedural/drache.js).
 *
 * Aus einem `Aussehen` entsteht ohne DOM und ohne Zufall die vollständige Geometrie:
 * Wirbelsäulen-Kurve mit Dickenprofil → Körper; daran hängen Kopf, Hörner, Beine,
 * Flügel, Rückenkamm und Schwanzspitze als parametrische Module.
 *
 * Haltung: Wie die Module je Bauplan und Pose gelegt werden, steht in den Haltungsprofilen (profil.ts) –
 * Grundstand, Gelenkketten und die Kurven von Leib, Hals und Schwanz. Die Einzelteile liegen in eigenen
 * Hilfsmodulen (`beine.ts`, `fluegel.ts`, `teile.ts`).
 */
import type { Aussehen, Pose } from '@drachen/kern';
import { beineBauen } from './beine.ts';
import { type FluegelKontext, fluegelBauen } from './fluegel.ts';
import {
  type BauOptionen, type BeinArt, type FluegelArt, type Schlag, fluegelSchlag, glatt, phaseVon,
} from './haltung.ts';
import { band, type Kontrollpunkt, roehre, type Roehre, turtle, umriss, type Segment } from './kurven.ts';
import { type Haltungsprofil, type Posenprofil, bogen, haltungsprofil, nackenForm, rollWinkel } from './profil.ts';
import { KOPF_UMRISS, hoernerBauen, kopfBauen, kopfPunkt, rueckenBauen, spitzeBauen } from './teile.ts';
import type { Bein, Fluegel, FluegelPaar, FluegelSeiten, Geometrie, Kopf, Rechteck } from './typen.ts';
import { type Punkt, plus, minus, mal, normiert, richtung, winkelVon } from './vektor.ts';

/** Bezugsmaß des Glutdrachen: (Rumpf + Hals + Schwanz) · Rumpfdicke. */
const STATUR_BEZUG = (150 + 122 + 235) * 40;

export { AUFSICHT } from './fluegel.ts';
export { kopfPunkt } from './teile.ts';

/** Segmente der Wirbelsäule (Rumpf, Schwanz, Hals) und Stützstellen je Segment. */
const N_RUMPF = 8, N_SCHWANZ = 16, N_HALS = 6, PRO_SEG = 8;

/**
 * Je Schwanzspitze: Mindestgröße als Vielfaches der Schwanzdicke (eine Keule ist schwerer als der Schwanz, an dem sie
 * hängt – beim dicken Lindwurm reicht die Spitzengröße der Gene sonst nicht) und Unterkante des gemalten Teils unter
 * dem Schwanzende in Spitzengrößen (liegt der Schwanz auf, hebt sich die Spitze so weit).
 */
/**
 * Spitze des auf der fernen Seite umgelegten Schwanzes (Schwanzform 'umlegenFern') vor der Schnauze: Ab `abbiegen`
 * Kopflängen vor dem Halsende (in x, gerechnet ab Schulter plus 0,8 Halslängen) rollt sie sich auf einem Kreisbogen (Radius in Kopfhöhen, Drehung bis `rollWinkel` Grad) nach oben ein und biegt dabei bis
 * `verkuerzung` Grad zum Betrachter ab, über `verkuerzungUeber` Kopflängen.
 */
const UMLEGEN_FERN = { abbiegen: 0.25, rollRadius: 0.3, rollWinkel: 175, verkuerzung: 78, verkuerzungUeber: 0.7 } as const;

const SPITZEN_MASS = {
  spaten: { mindestJeDicke: 0, unterkante: 0.48 },
  stachel: { mindestJeDicke: 0, unterkante: 0.3 },
  keule: { mindestJeDicke: 1.7, unterkante: 0.5 },
  quaste: { mindestJeDicke: 0, unterkante: 0.46 },
  keine: { mindestJeDicke: 0, unterkante: 0 },
} as const satisfies Record<Aussehen['schwanzSpitze'], { mindestJeDicke: number; unterkante: number }>;

/** Größe der Schwanzspitze (Welt), 0 = keine. */
function spitzenMass(a: Pick<Aussehen, 'schwanzSpitze' | 'spitzenGroesse' | 'schwanzDicke'>): number {
  if (a.schwanzSpitze === 'keine' || !(a.spitzenGroesse > 0)) return 0;
  return Math.max(a.spitzenGroesse, SPITZEN_MASS[a.schwanzSpitze].mindestJeDicke * Math.max(0, a.schwanzDicke));
}

/** Größenmaß relativ zum Glutdrachen. */
export function statur(a: Aussehen): number {
  const wert = Math.max(0, a.rumpfLaenge + a.halsLaenge + a.schwanzLaenge) * Math.max(0, a.rumpfDicke);
  const s = Math.sqrt(wert / STATUR_BEZUG);
  return Number.isFinite(s) ? Math.min(3, Math.max(0.2, s)) : 1;
}

const klemme = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));
const endlich = (x: number | undefined, ersatz: number): number => (x !== undefined && Number.isFinite(x) ? x : ersatz);

/** Standhöhe des Trägers (Schulter bzw. Hüfte) bzw. Schwebehöhe nach Profil. */
function standHoeheVon(a: Aussehen, prof: Haltungsprofil): number {
  return Math.max(0, endlich(a.beinHoehe, 0)) * prof.stand.bein + Math.max(0, endlich(a.rumpfDicke, 0)) * prof.stand.rumpf;
}

/** Rumpfsegmente von der Schulter nach hinten (Winkelkette). */
function rumpfKette(a: Aussehen, pp: Posenprofil, welle: (s: number) => number): Segment[] {
  const istSchlank = a.bauplan === 'wurm' || a.bauplan === 'himmel';
  const neigung = endlich(a.rumpfNeigung, 0) * pp.rumpf.neigung + pp.rumpf.aufrichtung;
  const woelbung = endlich(a.rumpfWoelbung, 0) + pp.rumpf.woelbung;
  const seg: Segment[] = [];
  for (let i = 0; i < N_RUMPF; i++) {
    const t = (i + 0.5) / N_RUMPF;
    seg.push({
      len: a.rumpfLaenge / N_RUMPF,
      winkel: 180 + neigung + woelbung * (2 * t - 1) + welle(t * a.rumpfLaenge),
      r: a.rumpfDicke * (istSchlank ? 1.0 : 0.9 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * (i === N_RUMPF - 1 && !istSchlank ? 0.92 : 1),
      oben: istSchlank ? 0.95 : 0.78,
      unten: istSchlank ? 1.05 : 1.22,
    });
  }
  return seg;
}

// ---------------------------------------------------------------- Wirbelsäule & Hals (reine Hilfen)

interface WirbelsaeuleKontext {
  a: Aussehen;
  prof: Haltungsprofil;
  pp: Posenprofil;
  pose: Pose;
  phase: number;
  st: number;
  schwebt: boolean;
  gleiten: boolean;
  upR: number;
  loR: number;
  Lr: number;
  Ls: number;
  S0: Punkt;
  welle: Posenprofil['welle'];
  wandert: boolean;
  wellenGrad: number;
  welleWinkel: (s: number, amp?: number) => number;
  rollGrad: number;
  rollAnteil: number;
  spitzeW: number;
}

/** Rumpf und Schwanz hinter der Schulter (Winkelkette oder Leib am Boden). */
function hintenBauen(k: WirbelsaeuleKontext): { hinten: Kontrollpunkt[]; nHinten: number; wendeSegment: number } {
  const { a, prof, pp, pose, phase, st, schwebt, gleiten, upR, loR, Lr, Ls, S0, welle, wandert, wellenGrad, welleWinkel, rollGrad, rollAnteil, spitzeW } = k;
  const nR = N_RUMPF, nT = N_SCHWANZ, nN = N_HALS;
  const rumpfSegmente = (mitWelle: boolean): Segment[] => rumpfKette(a, pp, mitWelle ? (s) => welleWinkel(s) : () => 0);
  const schwanzR = (i: number): number => a.schwanzDicke + (2.2 * st - a.schwanzDicke) * Math.pow((i + 1) / nT, prof.verjuengung);
  const rolleFrei = (pts: readonly Kontrollpunkt[]): boolean => {
    const ab = pts.length - Math.ceil(nT * rollAnteil);
    for (let i = Math.max(0, ab); i < pts.length; i++) if (pts[i]![1] - pts[i]![2] < 0.5 * st) return false;
    // auch das gemalte Spitzenteil (Spaten, Quaste …) bleibt über dem Boden
    const p = pts.at(-1), q = pts.at(-2);
    if (spitzeW > 0 && p && q) {
      const d = normiert([p[0] - q[0], p[1] - q[1]]);
      if (p[1] + d[1] * spitzeW * 1.3 < spitzeW * 0.45 + st) return false;
    }
    return true;
  };
  const umlegen = pp.schwanz.form === 'umlegen' || pp.schwanz.form === 'umlegenFern';
  let wendeSegment = -1;

  /**
   * Schwanz um den Körper gelegt: hinter der Hüfte zum Boden, dann nach vorn – auf der nahen Seite ('umlegen') oder auf
   * der fernen Seite ('umlegenFern'). Auf der fernen Seite liegt er am Boden und biegt vor der Schnauze zum Betrachter ab
   * (in der Seitenansicht verkürzt), statt als langer Stab nach vorn zu ragen.
   */
  const umlegeWinkel = (huefte: Punkt): { winkel: number[]; laenge: number[] } => {
    const fern = pp.schwanz.form === 'umlegenFern';
    const absinken = Math.max(4 * st, huefte[1] - schwanzR(2) * 1.05);
    const bogenL = klemme(absinken / 0.6, Ls * 0.16, Ls * 0.42);
    const len = Ls / nT;
    const abbiegenX = fern ? S0[0] + a.halsLaenge * pp.hals.laenge * 0.8 + a.kopfLaenge * UMLEGEN_FERN.abbiegen : Infinity;
    let x = huefte[0], y = huefte[1], sB = Infinity;
    const w: number[] = [], laenge: number[] = [];
    for (let i = 0; i < nT; i++) {
      const s = ((i + 0.5) / nT) * Ls, t = (i + 0.5) / nT;
      // auf der fernen Seite legt sich der Strang nach dem Bogen sanft auf den Boden (Unterseite am Boden)
      const zumBoden = s < bogenL || !fern ? 0
        : klemme((Math.atan2(schwanzR(i) * 1.15 + st - y, len * 3) * 180) / Math.PI, -12, 0);
      if (s >= bogenL && sB === Infinity && x >= abbiegenX) sB = s;
      // Vor der Schnauze rollt sich die Spitze rund nach oben ein (Kreisbogen, Radius `UMLEGEN_FERN.rollRadius`
      // Kopfhöhen) und biegt dabei zum Betrachter ab (Verkürzung) – statt als gerader Stab weiterzuragen.
      const rollen = s > sB ? Math.min(UMLEGEN_FERN.rollWinkel, ((s - sB) / (a.kopfHoehe * UMLEGEN_FERN.rollRadius)) * (180 / Math.PI)) : 0;
      const wi = s < bogenL ? 192 + 168 * glatt(s / bogenL) : 360 + (fern ? rollen : 4 * glatt((t - 0.82) / 0.18)) + zumBoden * (1 - rollen / UMLEGEN_FERN.rollWinkel);
      // Verkürzung beim Abbiegen zum Betrachter
      const f = Math.cos(((UMLEGEN_FERN.verkuerzung * Math.PI) / 180) * glatt((s - sB) / (a.kopfLaenge * UMLEGEN_FERN.verkuerzungUeber)));
      // Wende (Rückenseite wieder oben): auf der nahen Seite im Bogen hinter dem Rumpf, auf der fernen erst hinter der
      // aufliegenden Brust – im sichtbaren Bogen oder unter dem gewölbten Leib gäbe der Wechsel eine harte Naht.
      if (wendeSegment < 0 && wi >= 320 && (!fern || x >= S0[0] - Lr * 0.03)) wendeSegment = i;
      x += Math.cos((wi * Math.PI) / 180) * len * f;
      y += Math.sin((wi * Math.PI) / 180) * len * f;
      w.push(wi);
      laenge.push(len * f);
    }
    return { winkel: w, laenge };
  };

  /** Schwanzwinkel je Segment (Winkelkette); `heben` hebt das Ende vor der Rolle an (Grad). */
  const schwanzWinkel = (heben: number): number[] => {
    const w: number[] = [];
    const Sg = a.schwanzSenkung * pp.schwanz.senkung;
    const f = endlich(a.schwanzFrequenz, 1.3), ph = endlich(a.schwanzPhase, 0) * Math.PI;
    for (let i = 0; i < nT; i++) {
      const t = (i + 0.5) / nT;
      const roll = rollWinkel(t, rollGrad, rollAnteil);
      const vorRolle = glatt((t - (1 - rollAnteil - 0.3)) / 0.3);
      const genS = Sg * Math.cos(Math.PI * f * t + ph);
      let wi: number;
      switch (pp.schwanz.form) {
        case 'gegengewicht':
          wi = 180 - pp.schwanz.hebung * (1 - glatt(t / 0.5)) + 26 * glatt((t - 0.2) / 0.5) + genS
            + (pose === 'laufend' ? 4 * (0.4 + t) * Math.sin(2 * Math.PI * (2 * phase - 0.7 * t)) : 0);
          break;
        case 'boden': {
          const hoch = rollGrad > 20 ? 30 + rollGrad * 0.12 : 24;
          const ab = rollGrad > 20 ? 1 - rollAnteil - 0.22 : 0.78;
          wi = 180 + 34 * (1 - glatt(t / 0.32)) + 4 * Math.sin(2 * Math.PI * t * Math.max(0.5, f) + ph) - hoch * glatt((t - ab) / 0.22);
          break;
        }
        case 'flug':
          wi = wandert
            ? 180 + welleWinkel(Lr + t * Ls, wellenGrad * (1 + 0.3 * t))
            : 182 + Sg * 0.1 * Math.cos(Math.PI * t) + 7 * (0.3 + t) * Math.sin(2 * Math.PI * (phase - 0.3 - 0.6 * t)) * (gleiten ? 0.25 : 1);
          break;
        case 'gang':
          wi = wandert
            ? 180 + Sg * 0.25 * Math.cos(Math.PI * t) + welleWinkel(Lr + t * Ls, Math.max(wellenGrad, Sg * 0.45))
            : 183 + Sg * 0.3 * Math.cos(Math.PI * t) + 6 * (0.4 + t) * Math.sin(2 * Math.PI * (2 * phase - 0.7 * t));
          break;
        default:
          wi = 180 + genS + (wellenGrad > 0 ? welleWinkel(Lr + t * Ls) * (1 - t) * 0.7 : 0);
      }
      w.push(wi - heben * vorRolle + roll);
    }
    return w;
  };
  const schwanzSegmente = (w: readonly number[]): Segment[] => w.map((wi, i) => ({ len: Ls / nT, winkel: wi, r: schwanzR(i), oben: 1, unten: 1 }));

  if (pp.leib === 'boden') {
    const L = Lr + Ls;
    const n = welle?.boegen ?? 0;
    const mitRolle = !umlegen && rollGrad > 1;
    const sRolle = mitRolle ? L - Ls * rollAnteil : L;
    const sAb = pp.lage === 'stand' ? Lr * 0.5 : 0;
    const sA = sAb + Lr * 0.06;
    const breite = umlegen ? (Lr - sA) / Math.max(0.5, n - 0.5) : (Math.max(sA + 1, sRolle - Ls * 0.24) - sA) / Math.max(1, n);
    const sE = sA + breite * n;
    const H = Math.min((welle?.mindest ?? 0) * a.rumpfDicke, 0.26 * Math.max(0, breite));
    const schwanzRBei = (s: number): number => schwanzR(klemme(Math.ceil((s - Lr) / Math.max(1e-6, Ls / nT) - 1e-6) - 1, 0, nT - 1));
    const grund = (s: number): number => (s <= Lr ? a.rumpfDicke * loR : schwanzRBei(s)) + st;
    const anstieg = mitRolle ? Ls * rollAnteil * 0.42 + a.schwanzDicke * 0.6 : Ls * 0.05;
    const hoehe = (s: number, extra: number): number => {
      let h = grund(s);
      if (sAb > 0) h += Math.max(0, S0[1] - grund(0)) * (1 - glatt(s / sAb));
      if (n > 0 && H > 0 && breite > 0 && s > sA && s < sE + (wandert ? breite : 0)) {
        const u = (s - sA) / breite - (wandert ? phase : 0);
        const huelle = wandert ? glatt((s - sA) / (0.5 * breite)) * glatt((sE - s) / (0.5 * breite)) : 1;
        const idx = Math.floor((s - sA) / breite);
        h += H * (1 - 0.14 * klemme(idx, 0, 3)) * bogen(u - Math.floor(u)) * huelle;
      }
      if (!umlegen && s > sE) h += (anstieg + extra) * glatt((s - sE) / Math.max(1e-6, sRolle - sE));
      return h;
    };
    const bauen1 = (extra: number): Kontrollpunkt[] => {
      const pts: Kontrollpunkt[] = [];
      const rumpfSeg = rumpfSegmente(false);
      let p: Punkt = S0, s = 0, w = 180;
      let umgelegt: { winkel: number[]; laenge: number[] } | undefined;
      for (let idx = 0; idx < nR + nT; idx++) {
        const istRumpf = idx < nR;
        const len = istRumpf ? Lr / nR : Ls / nT;
        const sNeu = s + len;
        const iT = idx - nR;
        if (istRumpf || (!umlegen && sNeu <= sRolle + 1e-6)) {
          const dy = klemme(hoehe(sNeu, extra) - p[1], -len * 0.97, len * 0.97);
          const q: Punkt = [p[0] - Math.sqrt(Math.max(0, len * len - dy * dy)), p[1] + dy];
          w = winkelVon(minus(q, p));
          p = q;
        } else {
          if (umlegen) {
            umgelegt ??= umlegeWinkel(p);
            w = umgelegt.winkel[iT]!;
            p = plus(p, mal(richtung(w), umgelegt.laenge[iT]!));
          } else {
            const t0 = (iT + 0.5) / nT, t1 = (iT - 0.5) / nT;
            w += rollWinkel(t0, rollGrad, rollAnteil) - rollWinkel(Math.max(1 - rollAnteil, t1), rollGrad, rollAnteil);
            p = plus(p, mal(richtung(w), len));
          }
        }
        const seg = istRumpf ? rumpfSeg[idx]! : { r: schwanzR(iT), oben: 1, unten: 1 };
        pts.push([p[0], p[1], seg.r, seg.oben, seg.unten]);
        s = sNeu;
      }
      return pts;
    };
    let pts = bauen1(0);
    if (mitRolle) for (let idx = 1; idx <= 8 && !rolleFrei(pts); idx++) pts = bauen1(idx * anstieg * 0.3);
    return { hinten: pts, nHinten: nR + nT, wendeSegment };
  }
  const rumpfSeg = rumpfSegmente(true);
  const h = turtle(S0, rumpfSeg).at(-1);
  const huefte: Punkt = h ? [h[0], h[1]] : S0;
  if (umlegen) {
    const u = umlegeWinkel(huefte);
    const seg = schwanzSegmente(u.winkel).map((sg, i) => ({ ...sg, len: u.laenge[i]! }));
    return { hinten: turtle(S0, rumpfSeg.concat(seg)), nHinten: nR + nT, wendeSegment };
  }
  let hinten = turtle(S0, rumpfSeg.concat(schwanzSegmente(schwanzWinkel(0))));
  if (!schwebt && rollGrad > 1) {
    for (let idx = 1; idx <= 10 && !rolleFrei(hinten); idx++) hinten = turtle(S0, rumpfSeg.concat(schwanzSegmente(schwanzWinkel(idx * 9))));
  }
  return { hinten, nHinten: nR + nT, wendeSegment };
}

/** Halssegmente vor der Schulter (frei oder zielsuchend). */
function halsBauen(
  a: Aussehen,
  pp: Posenprofil,
  pose: Pose,
  phase: number,
  st: number,
  fliegt: boolean,
  schlag: Schlag | null,
  wandert: boolean,
  wellenGrad: number,
  welleWinkel: (s: number, amp?: number) => number,
  S0: Punkt,
  kopfWinkelEff: number,
  korrektur: number,
  amBoden: (c: Kontrollpunkt) => Kontrollpunkt,
): { vorne: Kontrollpunkt[]; kopfZiel: number | null } {
  const nN = N_HALS;
  const halsR = (t: number): number => a.rumpfDicke * 0.82 + (a.halsDicke - a.rumpfDicke * 0.82) * Math.min(1, t * 1.5);
  const halsSegmente = (winkel: (i: number, t: number) => number, laengenFaktor = 1): Segment[] => {
    const seg: Segment[] = [];
    for (let i = 0; i < nN; i++) {
      const t = (i + 1) / nN;
      seg.push({ len: (a.halsLaenge / nN) * laengenFaktor, winkel: winkel(i, t), r: halsR(t), oben: 0.82 + 0.1 * t, unten: 1.18 - 0.1 * t });
    }
    return seg;
  };
  const kopfTiefster = (ende: Punkt): number => {
    const basis = plus(ende, mal(richtung(kopfWinkelEff), -a.kopfLaenge * 0.12));
    const rahmen = { basis, winkel: kopfWinkelEff, laenge: a.kopfLaenge, hoehe: a.kopfHoehe, schnauze: a.schnauze };
    return Math.min(...KOPF_UMRISS.map(([x, y]) => kopfPunkt(rahmen, x, y)[1]));
  };
  const suche = (form: (x: number) => Segment[], lo0: number, hi0: number, ziel: number, steigt: boolean, boden: boolean): Segment[] => {
    const tief = (x: number): number => {
      const pts = turtle(S0, form(x));
      const ende = boden ? amBoden(pts.at(-1)!) : pts.at(-1)!;
      return kopfTiefster([ende[0], ende[1]]);
    };
    let lo = lo0, hi = hi0;
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      if ((tief(m) > ziel) === steigt) hi = m;
      else lo = m;
    }
    return form((lo + hi) / 2);
  };

  let halsSeg: Segment[];
  let kopfZiel: number | null = null;
  if (pp.hals.ziel !== 'frei') {
    const ziel = pp.hals.ziel;
    const fressen = ziel === 'futter';
    kopfZiel = ziel === 'futter' ? a.kopfLaenge * 0.03
      : ziel === 'ruhe' ? 1.5 * st
      : ((z: never): never => z)(ziel);
    const biegung = pp.hals.winkel, formS = pp.hals.s;
    halsSeg = suche(
      (alpha) => halsSegmente((_, t) => alpha + biegung * (t - 0.5 / nN) + a.halsS * formS * nackenForm(t), pp.hals.laenge),
      fressen ? -88 : -35, 80, kopfZiel + korrektur, true, true,
    );
  } else if (fliegt) {
    const hw = klemme(a.halsWinkel * pp.hals.gen, 6, 20) + pp.hals.winkel - (schlag ? schlag.wippen * 4 : 0);
    halsSeg = halsSegmente((_, t) => hw + a.halsS * pp.hals.s * nackenForm(t) + (wandert ? welleWinkel(-t * a.halsLaenge, wellenGrad * 0.5) : 0));
  } else {
    const hw = a.halsWinkel * pp.hals.gen + pp.hals.winkel;
    const nicken = pose === 'laufend' ? Math.cos(4 * Math.PI * phase) * 3 : 0;
    halsSeg = halsSegmente((_, t) => hw + a.halsS * pp.hals.s * nackenForm(t) + nicken);
  }
  return { vorne: turtle(S0, halsSeg), kopfZiel };
}

/** Bounding Box aller gesammelten Punkte. */
function grenzenBauen(alle: readonly Punkt[], schwebt: boolean): Rechteck {
  const bbox: Rechteck = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const p of alle) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    // Boxtür: nur was über der Türkante liegt
    bbox.minX = Math.min(bbox.minX, p[0]);
    bbox.maxX = Math.max(bbox.maxX, p[0]);
    bbox.minY = Math.min(bbox.minY, p[1]);
    bbox.maxY = Math.max(bbox.maxY, p[1]);
  }
  if (!schwebt) bbox.minY = Math.min(bbox.minY, 0);
  if (!Number.isFinite(bbox.minX)) Object.assign(bbox, { minX: 0, minY: 0, maxX: 1, maxY: 1 });
  return bbox;
}

/** Bodenkontakt und Auflagebreite (Stand, Bauchlage, Schweben, Boxtür). */
function bodenkontaktBauen(
  koerper: Roehre,
  beine: Geometrie['beine'],
  fluegel: Geometrie['fluegel'],
  fluegelArt: FluegelArt,
  pp: Posenprofil,
  spannweite: number,
  st: number,
  schwebt: boolean,
  liegt: boolean,
  iSchulter: number,
  iHuefte: number,
  km: (i: number) => Punkt,
): Geometrie['boden'] {
  const rumpfMitteX = (km(iSchulter)[0] + km(iHuefte)[0]) / 2;
  const alleBeine = [...beine.nah, ...beine.fern];
  if (schwebt) {
    return { x: rumpfMitteX, von: Math.min(km(iHuefte)[0], km(iSchulter)[0]), bis: Math.max(km(iHuefte)[0], km(iSchulter)[0]), amBoden: false };
  }
  if (liegt) {
    const xs: number[] = [];
    for (const p of koerper.unten) if (p[1] <= 3 * st) xs.push(p[0]);
    for (const b of alleBeine) for (const p of b.umriss) if (p[1] <= 2 * st) xs.push(p[0]);
    if (fluegel && fluegelArt === 'stuetzen') for (const w of [fluegel.nah.W, fluegel.fern.W]) if (w[1] <= 4 * st + spannweite * 0.04) xs.push(w[0]);
    return xs.length > 0
      ? { x: rumpfMitteX, von: Math.min(...xs), bis: Math.max(...xs), amBoden: true }
      : { x: rumpfMitteX, von: rumpfMitteX, bis: rumpfMitteX, amBoden: true };
  }
  const fuesse = alleBeine.filter((b) => b.zehe[1] <= b.zehR + 2 * st);
  const xs = fuesse.flatMap((b) => [b.zehe[0] - b.zehR, b.fuss[0] + b.zehR * 1.5]);
  const mittel = (bs: Bein[]): number | null => (bs.length ? bs.reduce((x, b) => x + (b.zehe[0] + b.fuss[0]) / 2, 0) / bs.length : null);
  const buege = fluegel && fluegelArt === 'stuetzen' ? [fluegel.nah.W, fluegel.fern.W].filter((w) => w[1] <= 4 * st + spannweite * 0.04) : [];
  for (const w of buege) xs.push(w[0] - 4 * st, w[0] + 4 * st);
  const leibXs = pp.leib === 'boden' ? koerper.unten.filter((p) => p[1] <= 3 * st).map((p) => p[0]) : [];
  xs.push(...leibXs);
  const v = mittel(fuesse.filter((b) => b.vorne)) ?? (buege.length ? buege.reduce((x, w) => x + w[0], 0) / buege.length : null);
  const h = mittel(fuesse.filter((b) => !b.vorne)) ?? (leibXs.length ? (Math.min(...leibXs) + Math.max(...leibXs)) / 2 : null);
  const x = v !== null && h !== null ? (v + h) / 2 : (v ?? h ?? rumpfMitteX);
  return xs.length > 0 ? { x, von: Math.min(...xs), bis: Math.max(...xs), amBoden: true } : { x: rumpfMitteX, von: rumpfMitteX, bis: rumpfMitteX, amBoden: true };
}

// ---------------------------------------------------------------- Hauptfunktion

export function bauen(a: Aussehen, optionen: BauOptionen = {}): Geometrie {
  const alle: Punkt[] = []; // für die Bounding Box
  const merke = <T extends readonly Punkt[]>(pts: T): T => {
    for (const p of pts) alle.push(p);
    return pts;
  };
  const pose: Pose = optionen.pose ?? 'stehend';
  const phase = phaseVon(optionen);
  const plan = a.bauplan;
  const prof = haltungsprofil(plan);
  const pp: Posenprofil = prof.posen[pose] ?? prof.posen.stehend;
  const st = statur(a);
  const hatFluegel = a.fluegel > 0.05;
  const liegt = pp.lage === 'boden';
  const fliegt = pose === 'fliegend';
  const gleiten = fliegt && optionen.gleiten === true;
  const schwebt = pp.lage === 'schwebe';
  const istSchlank = plan === 'wurm' || plan === 'himmel';
  const upR = istSchlank ? 0.95 : 0.78, loR = istSchlank ? 1.05 : 1.22;
  const nR = N_RUMPF, nT = N_SCHWANZ, proSeg = PRO_SEG;
  const Lr = Math.max(0, a.rumpfLaenge), Ls = Math.max(0, a.schwanzLaenge);

  // ------------------------------------------------------------ Haltung (Profil)
  const standHoehe = standHoeheVon(a, prof);
  const beinLaenge = Math.max(0, a.beinHoehe) * prof.stand.bein * prof.stand.beinLaenge;
  const spannweite = a.fluegel * a.rumpfLaenge * 1.25;
  const schlag = fliegt && hatFluegel ? fluegelSchlag(phase, a.fluegelHebung, gleiten) : null;
  const welle = fliegt && !hatFluegel && pp.welle === null ? { faktor: 1, mindest: 18, boegen: 0, wandert: true } : pp.welle;
  const wandert = welle?.wandert === true;
  const halbwelle = Math.max(20 * st, Lr) / Math.max(0.6, endlich(a.rumpfFrequenz, 1));
  const wellenGrad = welle && pp.leib === 'winkel' ? Math.max(endlich(a.rumpfWelle, 0) * welle.faktor, welle.mindest) : 0;
  const welleWinkel = (s: number, amp = wellenGrad): number => {
    if (amp === 0) return 0;
    return wandert ? amp * Math.sin(2 * Math.PI * (s / (2 * halbwelle) - phase)) : amp * Math.sin((Math.PI * s) / halbwelle);
  };
  const rollGrad = klemme(endlich(a.schwanzRollung, 0), 0, 1) * pp.schwanz.rollung * prof.rollung.grad;
  const rollAnteil = prof.rollung.anteil;

  let wippen = 0;
  if (schlag) wippen = schlag.wippen * spannweite * 0.035;
  else if (pose === 'laufend' && pp.lage === 'stand' && pp.leib === 'winkel') wippen = -Math.cos(4 * Math.PI * phase) * beinLaenge * 0.03;
  else if (wandert && fliegt && pp.leib === 'winkel') wippen = Math.sin(2 * Math.PI * phase) * a.rumpfDicke * 0.12;

  const beinArt: BeinArt = pp.beine;
  const fluegelArt: FluegelArt = pp.fluegel;
  const augenZu = pp.kopf.augenZu;
  const gemalt = (ziel: number): number => ziel - a.kopfWinkel * 0.6;
  const kopfDrehung = pp.kopf.gemalt ? gemalt(pp.kopf.drehung - (schlag ? schlag.wippen * 2 : 0)) : pp.kopf.drehung;
  const kopfAnsatz: Kopf['ansatz'] = pp.kopf.ansatz;

  // ------------------------------------------------------------ Träger
  const rumpfOhneWelle = rumpfKette(a, pp, () => 0);
  const rumpfHub = turtle([0, 0], rumpfOhneWelle).at(-1)?.[1] ?? 0;
  const auflage = a.rumpfDicke * (istSchlank ? 1 : 0.95) * loR + (istSchlank ? 0 : beinLaenge * 0.07) + st;
  const auflageHuefte = (rumpfOhneWelle.at(-1)?.r ?? a.rumpfDicke) * loR + (istSchlank ? 0 : beinLaenge * 0.04) + st;
  let s0y: number;
  if (liegt) s0y = pp.leib === 'boden' ? auflage : Math.max(auflage, auflageHuefte - rumpfHub);
  else if (schwebt) s0y = standHoehe;
  else s0y = standHoehe * pp.hoehe - (prof.stand.traeger === 'huefte' ? rumpfHub : 0);

  const anker: Punkt = [-a.rumpfLaenge * 0.5, s0y];

  // ------------------------------------------------------------ Wirbelsäule
  const S0: Punkt = [0, s0y + wippen];
  const amBoden = (c: Kontrollpunkt): Kontrollpunkt => [c[0], Math.max(c[1], c[2] * c[4] + st), c[2], c[3], c[4]];
  const spitzeW = spitzenMass(a);
  const { hinten, nHinten, wendeSegment } = hintenBauen({
    a, prof, pp, pose, phase, st, schwebt, gleiten, upR, loR, Lr, Ls, S0, welle, wandert, wellenGrad, welleWinkel,
    rollGrad, rollAnteil, spitzeW,
  });
  const kopfWinkelEff = a.kopfWinkel + kopfDrehung;
  const { vorne, kopfZiel } = halsBauen(
    a, pp, pose, phase, st, fliegt, schlag, wandert, wellenGrad, welleWinkel, S0, kopfWinkelEff,
    optionen.kopfKorrektur ?? 0, amBoden,
  );
  const s0: Kontrollpunkt = [S0[0], S0[1], a.rumpfDicke * (istSchlank ? 1 : 0.95), upR, loR];
  let ctrl: Kontrollpunkt[] = hinten.slice().reverse().concat([s0], vorne);
  if (!schwebt) {
    const unterSpitze = SPITZEN_MASS[a.schwanzSpitze].unterkante * spitzeW;
    ctrl = ctrl.map((c, i) => {
      const k = amBoden(c);
      return i < 3 && unterSpitze > 0 ? [k[0], Math.max(k[1], (unterSpitze + st) * (1 - i / 3)), k[2], k[3], k[4]] : k;
    });
  }
  const koerper = roehre(ctrl, proSeg);
  const N = koerper.s.length;
  const iSchulter = nHinten * proSeg;
  const iHuefte = nT * proSeg;
  const iKopf = N - 1;
  const schwanzWende = wendeSegment >= 0 ? Math.max(0, Math.min(iHuefte, (nT - wendeSegment) * proSeg - proSeg / 2)) : 0;
  const schwanzVorn = schwanzWende > 0 && pp.schwanz.form === 'umlegen';
  merke(koerper.oben);
  merke(koerper.unten);
  const ks = (i: number): Kontrollpunkt => koerper.s[Math.max(0, Math.min(N - 1, i))]!;
  const km = (i: number): Punkt => koerper.mitte[Math.max(0, Math.min(N - 1, i))]!;
  const kn = (i: number): Punkt => koerper.norm[Math.max(0, Math.min(N - 1, i))]!;

  // Bauch: vom hinteren Schwanzdrittel bis zum Hals
  const iBauch0 = Math.round(nT * 0.45 * proSeg);
  const bauchRampe = (i: number): number => Math.min(1, (i - iBauch0) / (proSeg * 2.5));
  const bauch = band(koerper, -0.98, (i) => -1 + 0.62 * bauchRampe(i), iBauch0, iKopf);

  // ------------------------------------------------------------ Zierteile, Beine, Flügel, Kopf, Hörner
  const rueckenErg = rueckenBauen(a, koerper, schwanzWende, st, schwebt, iKopf, proSeg, nT);
  merke(rueckenErg.punkte);
  const spitzeErg = spitzeBauen(a, koerper, spitzeW);
  merke(spitzeErg.punkte);
  const beineErg = beineBauen({
    a, plan, prof, st, beinArt, beinLaenge, standHoehe, phase, schwebt, schlag, km, kn, ks, iSchulter, iHuefte, iKopf, proSeg, nKoerper: N,
  });
  merke(beineErg.punkte);

  const fluegelKontext: FluegelKontext = {
    a, plan, st, spannweite, art: fluegelArt, schlag, km, kn, ks, iSchulter, iHuefte, proSeg, nRumpf: nR,
  };
  const fluegelPaar = (paar: FluegelPaar): FluegelSeiten => {
    const seiten = { fern: fluegelBauen(fluegelKontext, true, paar), nah: fluegelBauen(fluegelKontext, false, paar) };
    for (const f of [seiten.fern, seiten.nah]) merke([f.R, f.E, f.W, f.B, ...f.F]);
    return seiten;
  };
  const fluegel: Geometrie['fluegel'] = hatFluegel ? fluegelPaar('vorn') : null;
  const hinterfluegel: Geometrie['hinterfluegel'] = hatFluegel && a.fluegelPaare === 2 ? fluegelPaar('hinten') : null;

  const kopfErg = kopfBauen(a, km(iKopf), kopfWinkelEff, kopfAnsatz, st, schwebt);
  merke(kopfErg.punkte);
  const hoernerErg = hoernerBauen(a, kopfErg.rahmen, st);
  merke(hoernerErg.punkte);

  const bbox = grenzenBauen(alle, schwebt);
  const boden = bodenkontaktBauen(koerper, beineErg.beine, fluegel, fluegelArt, pp, spannweite, st, schwebt, liegt, iSchulter, iHuefte, km);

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
    ruecken: rueckenErg.ruecken,
    spitze: spitzeErg.spitze,
    beine: beineErg.beine,
    fluegel,
    hinterfluegel,
    kopf: kopfErg.kopf,
    hoerner: hoernerErg.hoerner,
    bbox,
  };
}

/** Alle Flügel einer Geometrie: ferne vor nahen, je Seite das hintere Paar zuerst (Zeichenreihenfolge). */
export function alleFluegel(g: Pick<Geometrie, 'fluegel' | 'hinterfluegel'>): Fluegel[] {
  return (['fern', 'nah'] as const).flatMap((seite) => [g.hinterfluegel?.[seite], g.fluegel?.[seite]].filter((f): f is Fluegel => !!f));
}

/** Hilfsfunktion für Tests und flache Stile: alle Punkte einer Geometrie. */
export function allePunkte(g: Geometrie): Punkt[] {
  const pts: Punkt[] = [...g.koerper.oben, ...g.koerper.unten, ...g.koerper.mitte];
  for (const r of g.ruecken) pts.push(...r.umriss);
  if (g.spitze) pts.push(...g.spitze.umriss);
  for (const b of [...g.beine.nah, ...g.beine.fern]) pts.push(...b.umriss, ...b.krallen.flat());
  for (const f of alleFluegel(g)) pts.push(...f.hautUmriss, ...f.felder.flatMap((x) => x.rand), ...f.daumen);
  pts.push(...g.kopf.umriss, ...g.kopf.wangen.flatMap((s) => s.umriss), ...g.kopf.kamm.flatMap((s) => s.umriss));
  for (const b of g.kopf.barthaare) pts.push(...b.map((c) => [c[0], c[1]] as const));
  for (const h of [g.hoerner.nah, g.hoerner.fern]) pts.push(...h.umrisse.flat());
  return pts;
}
