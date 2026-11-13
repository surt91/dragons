/**
 * Prozeduraler Drachen-Generator (Portierung von `bauen()` aus
 * prototypen/grafikproben/prozedural/drache.js).
 *
 * Aus einem `Aussehen` entsteht ohne DOM und ohne Zufall die vollständige Geometrie:
 * Wirbelsäulen-Kurve mit Dickenprofil → Körper; daran hängen Kopf, Hörner, Beine,
 * Flügel, Rückenkamm und Schwanzspitze als parametrische Module.
 *
 * Absolute Kleinmaße (Versätze, Mindestgrößen) skalieren mit der `statur`, damit kleine Arten wie der
 * Funkendrache stimmige Proportionen behalten.
 *
 * Haltung: Wie die Module je Bauplan und Pose gelegt werden, steht in den Haltungsprofilen (profil.ts) –
 * Grundstand, Gelenkketten und die Kurven von Leib, Hals und Schwanz. Dieser Code liest nur die Profile:
 * 1. Träger und Höhe: Schulter bzw. Hüfte im Stand, Bauchlage oder Schweben,
 * 2. Leib als Winkelkette oder als Höhenprofil am Boden (Bögen), Schwanzform mit eingerollter Spitze,
 * 3. Hals frei, zum Futter oder ruhend (Suche nach der Kopfhöhe),
 * 4. Beine nach Gelenkkette (Säuger- bzw. Vogelbein) und Beinhaltung, Flügel nach Flügelhaltung.
 * Die Boxtür-Pose baut nur Hals und Kopf; die Türkante liegt bei y = 0.
 */
import type { Aussehen, Pose } from '@drachen/kern';
import {
  band, ellipse, glaetten, ik, type Kontrollpunkt, quadratisch, roehre, turtle, umriss, type Segment,
} from './kurven.ts';
import {
  type BauOptionen, type BeinArt, type BoxtuerVariante, type FluegelArt, beinVersatz, fluegelSchlag, fussBahn, glatt, phaseVon,
} from './haltung.ts';
import { type Haltungsprofil, type Posenprofil, bogen, haltungsprofil, nackenForm, rollWinkel } from './profil.ts';
import type {
  Bein, Fluegel, FluegelFeld, Geometrie, Horn, Knochen, Kopf, KopfStachel, Rechteck, RueckenElement, Schwanzspitze,
} from './typen.ts';
import { type Punkt, plus, minus, mal, laenge, normiert, richtung, drehe, lerp, senkrecht, winkelVon } from './vektor.ts';

/** Bezugsmaß des Glutdrachen: (Rumpf + Hals + Schwanz) · Rumpfdicke. */
const STATUR_BEZUG = (150 + 122 + 235) * 40;

/** Kamera leicht von oben: Anteil, mit dem die waagrechte Flügelspannweite im Bild sichtbar wird. */
export const AUFSICHT = 0.3;

/** Segmente der Wirbelsäule (Rumpf, Schwanz, Hals, Stummel unter der Boxtür) und Stützstellen je Segment. */
const N_RUMPF = 8, N_SCHWANZ = 16, N_HALS = 6, N_STUMMEL = 3, PRO_SEG = 8;

/** Boxtür: Anteil des Halses (vom Ansatz gemessen), der im Wachzustand hinter der Tür steckt. */
const TUER_VERDECKT = 0.34;

/**
 * Boxtür: Kreuzung eines Streifens (Mittellinie, Tangenten, Radien nach oben und unten) mit der Türkante y = 0 – die
 * Stelle, an der die Mittellinie die Kante von unten nach oben kreuzt, und die Ausdehnung des Streifens entlang der Kante.
 */
export function tuerSchnitt(
  mitte: readonly Punkt[], tang: readonly Punkt[], rOben: readonly number[], rUnten: readonly number[],
): { x: number; von: number; bis: number } | null {
  for (let i = 1; i < mitte.length; i++) {
    const p = mitte[i - 1]!, q = mitte[i]!;
    if (!(p[1] < 0 && q[1] >= 0)) continue;
    const f = -p[1] / Math.max(1e-9, q[1] - p[1]);
    const x = p[0] + (q[0] - p[0]) * f;
    const t = tang[i]!;
    // Abstand quer zur Achse ↔ Strecke entlang der Kante: geteilt durch den Steigungsanteil der Tangente
    const ty = Math.max(0.3, Math.abs(t[1]));
    const ro = rOben[i - 1]! + (rOben[i]! - rOben[i - 1]!) * f, ru = rUnten[i - 1]! + (rUnten[i]! - rUnten[i - 1]!) * f;
    const a = x - (Math.sign(t[1]) || 1) * ro / ty, b = x + (Math.sign(t[1]) || 1) * ru / ty;
    return { x, von: Math.min(a, b), bis: Math.max(a, b) };
  }
  return null;
}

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

/** Höhe der Schulter im Stand (Pose 'stehend', ohne Welle) – Bezug für die Boxtür. */
function schulterImStand(a: Aussehen, prof: Haltungsprofil): number {
  const pp = prof.posen.stehend;
  const h = standHoeheVon(a, prof);
  if (pp.lage !== 'stand') return h;
  const hub = turtle([0, 0], rumpfKette(a, pp, () => 0)).at(-1)?.[1] ?? 0;
  return h * pp.hoehe - (prof.stand.traeger === 'huefte' ? hub : 0);
}

/**
 * Halswinkel der Boxtür-Pose je Segment: unten fast senkrecht (der Hals steigt hinter der Tür auf), oben nach vorn
 * zum Kopf; die S-Krümmung lehnt die Mitte leicht zurück. `biegung` beugt den oberen Hals nach vorn unten (dösen, fressen).
 */
function tuerHalsWinkel(a: Aussehen, pp: Posenprofil, t: number, biegung: number): number {
  const oben = pp.hals.winkel;
  const s = endlich(a.halsS, 30) * 0.25 * pp.hals.s;
  // die Biegung setzt erst über der Tür ein: der Hals kreuzt die Türkante steil und wölbt sich dann nach vorn
  return 86 - (86 - oben) * Math.pow(glatt(t), 1.2) + s * Math.sin(Math.PI * t) - biegung * glatt((t - TUER_VERDECKT) / (1.15 - TUER_VERDECKT));
}

/**
 * Höhe der Türkante über dem Boden (Welt-Einheiten), wie `bauen(…, { pose: 'boxtuer' })` sie ohne Vorgabe wählt: Der
 * untere Teil des wachen Halses (TUER_VERDECKT) steckt hinter der Tür. Für Jungtiere kann die App die Türhöhe des
 * erwachsenen Referenztiers übergeben (`tuerHoehe`), dann schaut der Kopf gerade so über die Tür.
 */
export function tuerHoehe(a: Aussehen): number {
  const prof = haltungsprofil(a.bauplan);
  const pp = prof.posen.boxtuer;
  let y = schulterImStand(a, prof);
  const len = Math.max(0, a.halsLaenge) / N_HALS;
  let rest = TUER_VERDECKT * N_HALS;
  for (let i = 0; i < N_HALS && rest > 0; i++) {
    const anteil = Math.min(1, rest);
    y += Math.sin((tuerHalsWinkel(a, pp, (i + 1) / N_HALS, 0) * Math.PI) / 180) * len * anteil;
    rest -= anteil;
  }
  return Number.isFinite(y) ? y : 0;
}

/**
 * Boxtür: tiefste Stelle des prozeduralen Kopfes im Wachzustand (Welt-y, Boden = 0) und seine Höhe. Liegt die vorgegebene
 * Türkante höher (Jungtier hinter einer Tür für Erwachsene), wird sie bis auf Maulhöhe gesenkt – der Kopf schaut gerade
 * so über die Tür.
 */
function tuerKopfUnten(a: Aussehen, pp: Posenprofil, s0y: number): number {
  const len = Math.max(0, a.halsLaenge) / N_HALS;
  let p: Punkt = [0, s0y];
  for (let i = 0; i < N_HALS; i++) p = plus(p, mal(richtung(tuerHalsWinkel(a, pp, (i + 1) / N_HALS, 0)), len));
  const basis = plus(p, mal(richtung(a.kopfWinkel), -a.kopfLaenge * 0.12));
  const rahmen = { basis, winkel: a.kopfWinkel, laenge: a.kopfLaenge, hoehe: a.kopfHoehe, schnauze: a.schnauze };
  return Math.min(...KOPF_UMRISS.map(([x, y]) => kopfPunkt(rahmen, x, y)[1]));
}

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
  const tuer = pp.lage === 'tuer';
  const variante: BoxtuerVariante = tuer ? (optionen.variante ?? 'wach') : 'wach';
  const hatFluegel = a.fluegel > 0.05 && !tuer;
  const liegt = pp.lage === 'boden';
  const fliegt = pose === 'fliegend';
  const gleiten = fliegt && optionen.gleiten === true;
  const schwebt = pp.lage === 'schwebe';
  const istSchlank = plan === 'wurm' || plan === 'himmel';
  const upR = istSchlank ? 0.95 : 0.78, loR = istSchlank ? 1.05 : 1.22;
  const nR = N_RUMPF, nT = N_SCHWANZ, nN = N_HALS, proSeg = PRO_SEG;
  const Lr = Math.max(0, a.rumpfLaenge), Ls = Math.max(0, a.schwanzLaenge);

  // ------------------------------------------------------------ Haltung (Profil)
  const standHoehe = standHoeheVon(a, prof);
  const beinLaenge = Math.max(0, a.beinHoehe) * prof.stand.bein * prof.stand.beinLaenge;
  const spannweite = a.fluegel * a.rumpfLaenge * 1.25;
  const schlag = fliegt && hatFluegel ? fluegelSchlag(phase, a.fluegelHebung, gleiten) : null;
  // Körperwelle; ohne Flügel fliegt der Drache mit wandernder Welle
  const welle = fliegt && !hatFluegel && pp.welle === null ? { faktor: 1, mindest: 18, boegen: 0, wandert: true } : pp.welle;
  const wandert = welle?.wandert === true;
  const halbwelle = Math.max(20 * st, Lr) / Math.max(0.6, endlich(a.rumpfFrequenz, 1));
  const wellenGrad = welle && pp.leib === 'winkel' ? Math.max(endlich(a.rumpfWelle, 0) * welle.faktor, welle.mindest) : 0;
  const welleWinkel = (s: number, amp = wellenGrad): number => {
    if (amp === 0) return 0;
    return wandert ? amp * Math.sin(2 * Math.PI * (s / (2 * halbwelle) - phase)) : amp * Math.sin((Math.PI * s) / halbwelle);
  };
  // eingerollte Schwanzspitze (Gen · Pose)
  const rollGrad = klemme(endlich(a.schwanzRollung, 0), 0, 1) * pp.schwanz.rollung * prof.rollung.grad;
  const rollAnteil = prof.rollung.anteil;

  let wippen = 0;
  if (schlag) wippen = schlag.wippen * spannweite * 0.035;
  else if (pose === 'laufend' && pp.lage === 'stand' && pp.leib === 'winkel') wippen = -Math.cos(4 * Math.PI * phase) * beinLaenge * 0.03;
  else if (wandert && fliegt && pp.leib === 'winkel') wippen = Math.sin(2 * Math.PI * phase) * a.rumpfDicke * 0.12;

  const beinArt: BeinArt = pp.beine;
  const fluegelArt: FluegelArt = pp.fluegel;
  const augenZu = pp.kopf.augenZu || (tuer && variante === 'doesen');

  // Kopf: zusätzliche Drehung (der gemalte Kopf dreht sich mit 0,6 · Kopfwinkel, siehe Zeichenplan)
  const gemalt = (ziel: number): number => ziel - a.kopfWinkel * 0.6;
  let kopfDrehung = pp.kopf.gemalt ? gemalt(pp.kopf.drehung - (schlag ? schlag.wippen * 2 : 0)) : pp.kopf.drehung;
  if (tuer && variante === 'doesen') kopfDrehung = gemalt(-8);
  else if (tuer && variante === 'fressen') kopfDrehung = gemalt(-62);
  const kopfAnsatz: Kopf['ansatz'] = pp.kopf.ansatz;

  // ------------------------------------------------------------ Träger
  const rumpfSegmente = (mitWelle: boolean): Segment[] => rumpfKette(a, pp, mitWelle ? (s) => welleWinkel(s) : () => 0);
  // Höhe der Hüfte relativ zur Schulter (ohne Welle) – der Rumpf neigt sich um den Träger
  const rumpfHub = turtle([0, 0], rumpfSegmente(false)).at(-1)?.[1] ?? 0;
  const auflage = a.rumpfDicke * (istSchlank ? 1 : 0.95) * loR + (istSchlank ? 0 : beinLaenge * 0.07) + st;
  // Auflage der (schmaleren) Hüfte: liegt sie tiefer als die Schulter, ruht sie auf und die Brust ist aufgerichtet
  const auflageHuefte = (rumpfSegmente(false).at(-1)?.r ?? a.rumpfDicke) * loR + (istSchlank ? 0 : beinLaenge * 0.04) + st;
  let s0y: number;
  if (tuer) s0y = schulterImStand(a, prof);
  else if (liegt) s0y = pp.leib === 'boden' ? auflage : Math.max(auflage, auflageHuefte - rumpfHub);
  else if (schwebt) s0y = standHoehe;
  else s0y = standHoehe * pp.hoehe - (prof.stand.traeger === 'huefte' ? rumpfHub : 0);
  // Boxtür: Türkante (Welt) – alles wird so verschoben, dass sie bei y = 0 liegt
  let tuerY = 0;
  if (tuer) {
    const vorgabe = endlich(optionen.tuerHoehe, Number.NaN);
    tuerY = Number.isFinite(vorgabe) ? vorgabe : tuerHoehe(a);
    // der Kopf bleibt sichtbar: die Türkante liegt höchstens auf Maulhöhe des wachen Kopfes, die Augen schauen hervor
    const grenze = tuerKopfUnten(a, pp, s0y) + Math.max(0, a.kopfHoehe) * 0.68;
    if (Number.isFinite(grenze)) tuerY = Math.min(tuerY, grenze);
    if (!Number.isFinite(tuerY)) tuerY = s0y;
    tuerY -= Math.max(0, endlich(optionen.tuerSenkung, 0));
  }
  const anker: Punkt = [-a.rumpfLaenge * 0.5, s0y - tuerY];

  // ------------------------------------------------------------ Wirbelsäule
  // Schulter → Rumpf → Hüfte → Schwanz (rückwärts), Schulter → Hals (vorwärts)
  const S0: Punkt = [0, s0y + wippen - tuerY];
  const schwanzR = (i: number): number => a.schwanzDicke + (2.2 * st - a.schwanzDicke) * Math.pow((i + 1) / nT, prof.verjuengung);
  const amBoden = (c: Kontrollpunkt): Kontrollpunkt => [c[0], Math.max(c[1], c[2] * c[4] + st), c[2], c[3], c[4]];
  const zuKontroll = (seg: readonly Segment[], start: Punkt): Kontrollpunkt[] => turtle(start, seg);
  /** Die Rolle der Schwanzspitze ist frei, wenn kein Punkt der letzten Schwanzstrecke in den Boden ragt. */
  const spitzeW = a.schwanzSpitze !== 'keine' ? Math.max(0, a.spitzenGroesse) : 0;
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
  const umlegen = pp.schwanz.form === 'umlegen';
  let wendeSegment = -1;

  /** Schwanz um den Körper gelegt: hinter der Hüfte zum Boden, dann auf der nahen Seite nach vorn. */
  const umlegeWinkel = (huefte: Punkt): number[] => {
    const absinken = Math.max(4 * st, huefte[1] - schwanzR(2) * 1.05);
    const bogenL = klemme(absinken / 0.6, Ls * 0.16, Ls * 0.42);
    // was nach vorn über Rumpf und Brust hinausreichte, rollt sich vor der Brust hoch (lange Schwänze; Profil: Rollung
    // des umgelegten Schwanzes, beim Lindwurm an, bei Wyvern und Vierbeiner liegt die Spitze flach vor dem Kopf)
    const ueber = Math.max(0, Ls - bogenL - Lr * 1.25);
    const hochRoll = klemme((ueber / Math.max(1e-6, Ls * 0.3)) * 130, 0, 190) * pp.schwanz.rollung;
    const w: number[] = [];
    for (let i = 0; i < nT; i++) {
      const s = ((i + 0.5) / nT) * Ls, t = (i + 0.5) / nT;
      // vorn liegt die Spitze flach und biegt sich leicht hoch
      const wi = s < bogenL ? 192 + 168 * glatt(s / bogenL) : 360 + 4 * glatt((t - 0.82) / 0.18) + rollWinkel(t, hochRoll, 0.45);
      if (wendeSegment < 0 && wi >= 320) wendeSegment = i;
      w.push(wi);
    }
    return w;
  };

  /** Schwanzwinkel je Segment (Winkelkette); `heben` hebt das Ende vor der Rolle an (Grad). */
  const schwanzWinkel = (heben: number): number[] => {
    const w: number[] = [];
    const Sg = a.schwanzSenkung * pp.schwanz.senkung;
    const f = endlich(a.schwanzFrequenz, 1.3), ph = endlich(a.schwanzPhase, 0) * Math.PI;
    for (let i = 0; i < nT; i++) {
      const t = (i + 0.5) / nT;
      const roll = rollWinkel(t, rollGrad, rollAnteil);
      // vor der Rolle: Ende anheben, damit sie über dem Boden Platz hat
      const vorRolle = glatt((t - (1 - rollAnteil - 0.3)) / 0.3);
      const genS = Sg * Math.cos(Math.PI * f * t + ph);
      let wi: number;
      switch (pp.schwanz.form) {
        case 'gegengewicht':
          // gestreckt, am Ansatz angehoben (Gegengewicht zum erhobenen Vorderkörper)
          // gestreckt, am Ansatz angehoben, zum Ende hin sanft durchhängend (dort rollt sich die Spitze ein)
          wi = 180 - pp.schwanz.hebung * (1 - glatt(t / 0.5)) + 26 * glatt((t - 0.2) / 0.5) + genS
            + (pose === 'laufend' ? 4 * (0.4 + t) * Math.sin(2 * Math.PI * (2 * phase - 0.7 * t)) : 0);
          break;
        case 'boden': {
          // liegt auf, das Ende hebt sich im Bogen (mit Rolle stärker)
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
          // S-Form aus den Genen; ein gewellter Leib (Himmelsdrache) setzt seine Bögen in den Schwanz fort
          wi = 180 + genS + (wellenGrad > 0 ? welleWinkel(Lr + t * Ls) * (1 - t) * 0.7 : 0);
      }
      w.push(wi - heben * vorRolle + roll);
    }
    return w;
  };
  const schwanzSegmente = (w: readonly number[]): Segment[] => w.map((wi, i) => ({ len: Ls / nT, winkel: wi, r: schwanzR(i), oben: 1, unten: 1 }));

  let hinten: Kontrollpunkt[];
  let nHinten = nR + nT;
  if (tuer) {
    // Stummel unter der Türkante: der Hals läuft gerade nach unten weiter, der Schnitt liegt sauber im Hals
    nHinten = N_STUMMEL;
    const len = Math.max(1e-3, a.halsLaenge) / nN;
    const r = a.rumpfDicke * 0.82;
    hinten = zuKontroll(Array.from({ length: N_STUMMEL }, () => ({ len, winkel: 262, r, oben: upR, unten: loR })), S0);
  } else if (pp.leib === 'boden') {
    hinten = leibAmBoden();
  } else {
    const rumpfSeg = rumpfSegmente(true);
    const h = turtle(S0, rumpfSeg).at(-1);
    const huefte: Punkt = h ? [h[0], h[1]] : S0;
    if (umlegen) {
      hinten = zuKontroll(rumpfSeg.concat(schwanzSegmente(umlegeWinkel(huefte))), S0);
    } else {
      hinten = zuKontroll(rumpfSeg.concat(schwanzSegmente(schwanzWinkel(0))), S0);
      if (!schwebt && rollGrad > 1) {
        for (let k = 1; k <= 10 && !rolleFrei(hinten); k++) hinten = zuKontroll(rumpfSeg.concat(schwanzSegmente(schwanzWinkel(k * 9))), S0);
      }
    }
  }

  /**
   * Leib am Boden (Lindwurm, liegender Himmelsdrache): Höhenprofil über der Bogenlänge s von der Schulter nach hinten.
   * Vom erhobenen Vorderkörper steigt der Leib ab, dann folgen Bögen, deren Täler aufliegen; das Schwanzende steigt an
   * und rollt sich ein (bzw. wird umgelegt). Die Punkte liegen genau auf dem Profil, mit gleichen Segmentlängen.
   */
  function leibAmBoden(): Kontrollpunkt[] {
    const L = Lr + Ls;
    const n = welle?.boegen ?? 0;
    const mitRolle = !umlegen && rollGrad > 1;
    const sRolle = mitRolle ? L - Ls * rollAnteil : L;
    const sAb = pp.lage === 'stand' ? Lr * 0.5 : 0;
    const sA = sAb + Lr * 0.06;
    // Bögen bis zum Anstieg des Schwanzendes; beim Umlegen liegt der Scheitel des letzten Bogens an der Hüfte
    const breite = umlegen ? (Lr - sA) / Math.max(0.5, n - 0.5) : (Math.max(sA + 1, sRolle - Ls * 0.24) - sA) / Math.max(1, n);
    const sE = sA + breite * n;
    // Scheitelhöhe der Bögen; zu steile Bögen falten sich (dicker Leib, zwei Bögen im Lauf), deshalb höchstens etwa
    // ein Viertel der Bogenbreite – die Flanken bleiben dann flacher als 50°
    const H = Math.min((welle?.mindest ?? 0) * a.rumpfDicke, 0.26 * Math.max(0, breite));
    const schwanzRBei = (s: number): number => schwanzR(klemme(Math.ceil((s - Lr) / Math.max(1e-6, Ls / nT) - 1e-6) - 1, 0, nT - 1));
    const grund = (s: number): number => (s <= Lr ? a.rumpfDicke * loR : schwanzRBei(s)) + st;
    // das Schwanzende steigt im Bogen an, oben setzt die Rolle waagrecht an und dreht bauchwärts nach unten
    const anstieg = mitRolle ? Ls * rollAnteil * 0.42 + a.schwanzDicke * 0.6 : Ls * 0.05;
    const hoehe = (s: number, extra: number): number => {
      let h = grund(s);
      if (sAb > 0) h += Math.max(0, S0[1] - grund(0)) * (1 - glatt(s / sAb));
      if (n > 0 && H > 0 && breite > 0 && s > sA && s < sE + (wandert ? breite : 0)) {
        const u = (s - sA) / breite - (wandert ? phase : 0);
        const huelle = wandert ? glatt((s - sA) / (0.5 * breite)) * glatt((sE - s) / (0.5 * breite)) : 1;
        const k = Math.floor((s - sA) / breite);
        h += H * (1 - 0.14 * klemme(k, 0, 3)) * bogen(u - Math.floor(u)) * huelle;
      }
      if (!umlegen && s > sE) h += (anstieg + extra) * glatt((s - sE) / Math.max(1e-6, sRolle - sE));
      return h;
    };
    const bauen1 = (extra: number): Kontrollpunkt[] => {
      const pts: Kontrollpunkt[] = [];
      const rumpfSeg = rumpfSegmente(false);
      let p: Punkt = S0, s = 0, w = 180;
      const huefteWinkel: number[] = [];
      for (let k = 0; k < nR + nT; k++) {
        const istRumpf = k < nR;
        const len = istRumpf ? Lr / nR : Ls / nT;
        const sNeu = s + len;
        const iT = k - nR;
        if (istRumpf || (!umlegen && sNeu <= sRolle + 1e-6)) {
          const dy = klemme(hoehe(sNeu, extra) - p[1], -len * 0.97, len * 0.97);
          const q: Punkt = [p[0] - Math.sqrt(Math.max(0, len * len - dy * dy)), p[1] + dy];
          w = winkelVon(minus(q, p));
          p = q;
        } else {
          if (umlegen) {
            if (huefteWinkel.length === 0) huefteWinkel.push(...umlegeWinkel(p));
            w = huefteWinkel[iT]!;
          } else {
            // Rolle: vom Anstieg aus weiterdrehen
            const t0 = (iT + 0.5) / nT, t1 = (iT - 0.5) / nT;
            w += rollWinkel(t0, rollGrad, rollAnteil) - rollWinkel(Math.max(1 - rollAnteil, t1), rollGrad, rollAnteil);
          }
          p = plus(p, mal(richtung(w), len));
        }
        const seg = istRumpf ? rumpfSeg[k]! : { r: schwanzR(iT), oben: 1, unten: 1 };
        pts.push([p[0], p[1], seg.r, seg.oben, seg.unten]);
        s = sNeu;
      }
      return pts;
    };
    let pts = bauen1(0);
    if (mitRolle) for (let k = 1; k <= 8 && !rolleFrei(pts); k++) pts = bauen1(k * anstieg * 0.3);
    return pts;
  }

  // Hals
  const halsR = (t: number): number => a.rumpfDicke * 0.82 + (a.halsDicke - a.rumpfDicke * 0.82) * Math.min(1, t * 1.5);
  const halsSegmente = (winkel: (i: number, t: number) => number, laengenFaktor = 1): Segment[] => {
    const seg: Segment[] = [];
    for (let i = 0; i < nN; i++) {
      const t = (i + 1) / nN;
      seg.push({ len: (a.halsLaenge / nN) * laengenFaktor, winkel: winkel(i, t), r: halsR(t), oben: 0.82 + 0.1 * t, unten: 1.18 - 0.1 * t });
    }
    return seg;
  };
  const kopfWinkelEff = a.kopfWinkel + kopfDrehung;
  const kopfTiefster = (ende: Punkt): number => {
    const basis = plus(ende, mal(richtung(kopfWinkelEff), -a.kopfLaenge * 0.12));
    const rahmen = { basis, winkel: kopfWinkelEff, laenge: a.kopfLaenge, hoehe: a.kopfHoehe, schnauze: a.schnauze };
    return Math.min(...KOPF_UMRISS.map(([x, y]) => kopfPunkt(rahmen, x, y)[1]));
  };
  /** Halsform per Suche so wählen, dass die tiefste Kopfstelle `ziel` erreicht (Bisektion über einen Formparameter). */
  const suche = (form: (x: number) => Segment[], lo0: number, hi0: number, ziel: number, steigt: boolean, boden: boolean): Segment[] => {
    const tief = (x: number): number => {
      const pts = turtle(S0, form(x));
      const ende = boden ? amBoden(pts.at(-1)!) : pts.at(-1)!;
      return kopfTiefster([ende[0], ende[1]]);
    };
    let lo = lo0, hi = hi0;
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      // steigt: größeres x → höherer Kopf
      if ((tief(m) > ziel) === steigt) hi = m;
      else lo = m;
    }
    return form((lo + hi) / 2);
  };

  let halsSeg: Segment[];
  let kopfZiel: number | null = null;
  const korrektur = optionen.kopfKorrektur ?? 0;
  if (tuer) {
    if (variante === 'wach') {
      halsSeg = halsSegmente((_, t) => tuerHalsWinkel(a, pp, t, 0));
    } else {
      // dösen: Kinn auf der Türkante; fressen: Schnauze knapp hinter der Türkante (Raufe). Die Biegung darf auch
      // negativ werden: Ein kurzer Hals mit großem Kopf (Lindwurm) reckt sich auf, statt mit dem Kopf abzutauchen.
      kopfZiel = variante === 'doesen' ? 1.2 * st : -a.kopfLaenge * 0.16;
      halsSeg = suche((b) => halsSegmente((_, t) => tuerHalsWinkel(a, pp, t, b)), -70, 220, kopfZiel + korrektur, false, false);
    }
  } else if (pp.hals.ziel !== 'frei') {
    // Halswinkel so suchen, dass der Kopf den Boden (bzw. die Vorderpfoten) berührt
    const fressen = pp.hals.ziel === 'futter';
    kopfZiel = fressen ? a.kopfLaenge * 0.03 : 1.5 * st;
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
  const vorne = turtle(S0, halsSeg);
  const s0: Kontrollpunkt = [S0[0], S0[1], tuer ? a.rumpfDicke * 0.82 : a.rumpfDicke * (istSchlank ? 1 : 0.95), upR, loR];
  let ctrl: Kontrollpunkt[] = hinten.slice().reverse().concat([s0], vorne);
  // nicht durch den Boden; liegt der Schwanz auf, hebt sich die Spitze so weit, dass Spaten, Keule oder Quaste
  // über dem Boden bleiben (Unterkante des gemalten Teils in Spitzengrößen)
  if (!schwebt && !tuer) {
    const unterSpitze = { spaten: 0.48, stachel: 0.3, keule: 0.9, quaste: 0.46, keine: 0 }[a.schwanzSpitze] * Math.max(0, a.spitzenGroesse);
    ctrl = ctrl.map((c, i) => {
      const k = amBoden(c);
      return i < 3 && unterSpitze > 0 ? [k[0], Math.max(k[1], (unterSpitze + st) * (1 - i / 3)), k[2], k[3], k[4]] : k;
    });
  }
  const koerper = roehre(ctrl, proSeg);
  const N = koerper.s.length;
  const iSchulter = nHinten * proSeg; // Index von S0
  const iHuefte = tuer ? 0 : nT * proSeg;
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
  const iBauch0 = tuer ? 0 : Math.round(nT * 0.45 * proSeg);
  const bauchRampe = (i: number): number => Math.min(1, (i - iBauch0) / (proSeg * 2.5));
  const bauch = band(koerper, -0.98, (i) => -1 + 0.62 * bauchRampe(i), iBauch0, iKopf);

  // ------------------------------------------------------------ Rückenkamm
  const ruecken: RueckenElement[] = [];
  if (a.rueckenTyp !== 'keine' && a.rueckenGroesse > 0) {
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
      merke(form);
      ruecken.push({ index: i, basis, n, t, h, breite, umriss: form });
    }
  }

  // ------------------------------------------------------------ Schwanzspitze
  let spitze: Schwanzspitze | null = null;
  if (a.schwanzSpitze !== 'keine' && a.spitzenGroesse > 0 && !tuer) {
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
    // Gelenkkette des Profils: Säugerbein (kurzer Lauf) bzw. Vogelbein (drei lange Glieder, Ferse hinten)
    const kette = istVorne ? prof.beine.vorne : prof.beine.hinten;
    const vogel = prof.beine.art === 'vogel' && !istVorne;
    // Bezugslänge: Fallhöhe im Stand (Knochenlängen bleiben in allen Posen gleich)
    const fallRef = plan === 'himmel' ? Math.max(10 * st, beinLaenge) : Math.max(10 * st, standHoehe - r * lo * 0.3 - zehR);
    const [l1, l2, l3] = kette.segmente.map((f) => f * fallRef) as [number, number, number];
    let zehe: Punkt, knoechel: Punkt, knie: Punkt;
    let fussRichtung: Punkt = [1, 0];
    switch (beinArt) {
      case 'stehen':
      case 'baumeln': {
        const baumelt = beinArt === 'baumeln';
        if (vogel && !baumelt) {
          // Vogelbein: Zeh knapp vor der Hüfte, Lauf schräg nach hinten oben zur Ferse (hinter der Hüfte),
          // Unterschenkel schräg nach vorn oben zum Knie unter dem Bauch
          zehe = [anker2[0] + l1 * 0.2 + fussVersatz * st * 1.4, zehR * 1.2];
          knoechel = plus(zehe, mal(richtung(kette.laufWinkel), l3));
          knie = ik(anker2, knoechel, l1, l2, true);
          break;
        }
        zehe = baumelt
          ? [anker2[0] + (istVorne ? 18 : 10) * st + fussVersatz * st, anker2[1] - beinLaenge]
          : [anker2[0] + (istVorne ? 10 : 18) * st + fussVersatz * st, zehR];
        const fall = Math.max(10 * st, anker2[1] - zehe[1]);
        knoechel = plus(zehe, mal(richtung(kette.laufWinkel), fall * kette.segmente[2]));
        knie = ik(anker2, knoechel, fall * kette.segmente[0], fall * kette.segmente[1], !istVorne);
        break;
      }
      case 'laufen': {
        const { vor, hub } = fussBahn(phase + beinVersatz(a, istVorne, fern), 0.55);
        const weite = fallRef * (plan === 'wurm' ? 0.22 : vogel ? 0.3 : 0.38);
        const basisX = anker2[0] + (vogel ? l1 * 0.3 : (istVorne ? 10 : 18) * st) + fussVersatz * st * 0.5;
        const basisY = schwebt ? anker2[1] - fallRef : zehR * (vogel ? 1.2 : 1);
        zehe = [basisX + vor * weite, basisY + hub * fallRef * (schwebt ? 0.2 : vogel ? 0.22 : 0.3)];
        const kipp = hub * (istVorne ? 40 : 30);
        fussRichtung = richtung(-kipp * 0.8);
        knoechel = plus(zehe, mal(richtung(kette.laufWinkel + (istVorne ? -kipp : kipp) * 0.6), l3));
        knie = ik(anker2, knoechel, l1, l2, !istVorne);
        break;
      }
      case 'liegen': {
        const rKnie = dicke * 0.55, rKnoechel = dicke * 0.36;
        const versatz = fussVersatz * st * 0.6;
        if (vogel) {
          // untergeschlagenes Vogelbein: Oberschenkel an der Flanke, Unterschenkel und Lauf flach nach vorn unter dem Bauch
          // (eine Falte mit der Ferse hinten würde sich im Bild über sich selbst legen)
          const ky = Math.max(rKnie + st, anker2[1] - l1 * 0.85);
          const dx = Math.sqrt(Math.max(0, l1 * l1 - (anker2[1] - ky) ** 2));
          knie = [anker2[0] + dx * 0.55 + versatz, ky];
          knoechel = [knie[0] + l2 * 0.4, rKnoechel + st];
          zehe = [knoechel[0] + l3 * 0.7, zehR];
        } else if (istVorne) {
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
    // Vogelfuß: längere Zehen nach vorn
    const fuss = plus(zehe, mal(fussRichtung, zehR * (vogel ? 2.3 : 1.6)));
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
      vorne: istVorne, fern, kette: vogel ? 'vogel' : 'saeuger', roehre: roe, umriss: merke(umriss(roe, true, true)),
      anker: anker2, ankerIndex: Math.max(0, Math.min(N - 1, iAnker)), knie, knoechel, zehe, fuss, dicke, zehR, krallen,
    };
    (fern ? beine.fern : beine.nah).push(bein);
  };
  const vorderAnker = Math.min(iKopf - proSeg, iSchulter + Math.round(proSeg * 0.4));
  const hinterAnker = iHuefte + Math.round(proSeg * 0.55);
  if (tuer) {
    // Boxtür: die Beine stecken hinter der Tür
  } else if (prof.beine.paare === 'vier') {
    beinBauen(hinterAnker, false, true, -14);
    beinBauen(vorderAnker, true, true, -16);
    beinBauen(hinterAnker, false, false, 4);
    beinBauen(vorderAnker, true, false, 6);
  } else if (prof.beine.paare === 'hinten') {
    beinBauen(hinterAnker, false, true, -16);
    beinBauen(hinterAnker, false, false, 6);
  } else {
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
      } else if (fluegelArt === 'stuetzen') {
        // wie ein Arm aufgestützt: Ellbogen hinten über dem Rücken, Unterarm steil hinab, der Flügelbug (Handgelenk)
        // ruht vor der Brust auf dem Boden; die gefalteten Finger laufen am Unterarm entlang nach oben
        heb = 0;
        const lo = S * 0.27, lu = S * 0.42;
        const wy = Math.max(3 * st, S * 0.035);
        const reicht = (lu * 0.94 - (R[1] - wy)) / Math.max(1e-6, lo);
        const ellbogen = 180 - (Math.asin(klemme(reicht, -0.9, 0.9)) * 180) / Math.PI - (fern ? 6 : 0);
        E = plus(R, mal(richtung(ellbogen), lo));
        const dy = E[1] - wy;
        W = dy < lu ? [E[0] + Math.sqrt(lu * lu - dy * dy), wy] : plus(E, mal(richtung(-80), lu));
        const auf = winkelVon(minus(E, W));
        const facher = vier ? 6 : 8;
        F = laengen.map((l, k) => plus(W, mal(richtung(auf + 4 + k * facher + (fern ? 3 : 0)), S * 0.86 * l * 0.62)));
        dz = plus(W, mal(richtung(12), S * 0.06));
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
      // Die Kante am Rücken wölbt sich leicht in den Rumpf hinein. Gemalt blendet die Haut dort ohnehin aus; als
      // Papierteil (deckend, harte Kante) endet der Flügel so in einem Bogen statt in einer geraden Linie.
      const amRuecken: Punkt[] = [];
      const rb = minus(R, B), rbLaenge = Math.hypot(rb[0], rb[1]);
      const quer: Punkt = rbLaenge > 1e-6 ? [-rb[1] / rbLaenge, rb[0] / rbLaenge] : [0, -1];
      const zumRumpf = (W[0] - B[0]) * quer[0] + (W[1] - B[1]) * quer[1] > 0 ? -1 : 1;
      for (let j = 1; j <= 8; j++) {
        const u = j / 8;
        amRuecken.push(plus(lerp(B, R, u), mal(quer, zumRumpf * 0.13 * rbLaenge * Math.sin(Math.PI * u))));
      }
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
    // Boxtür: nur was über der Türkante liegt
    if (tuer && p[1] < 0) continue;
    bbox.minX = Math.min(bbox.minX, p[0]);
    bbox.maxX = Math.max(bbox.maxX, p[0]);
    bbox.minY = Math.min(bbox.minY, p[1]);
    bbox.maxY = Math.max(bbox.maxY, p[1]);
  }
  if (!schwebt) bbox.minY = tuer ? 0 : Math.min(bbox.minY, 0);
  if (!Number.isFinite(bbox.minX)) Object.assign(bbox, { minX: 0, minY: 0, maxX: 1, maxY: 1 });

  // ------------------------------------------------------------ Bodenkontakt
  const rumpfMitteX = (km(iSchulter)[0] + km(iHuefte)[0]) / 2;
  let boden: Geometrie['boden'];
  const alleBeine = [...beine.nah, ...beine.fern];
  if (tuer) {
    // Türkante: wo der Hals y = 0 kreuzt (Mittellinie) und wie breit er dort ist (Querschnitt durch die Kante)
    const k = tuerSchnitt(koerper.mitte, koerper.tang, koerper.s.map((c) => c[2] * c[3]), koerper.s.map((c) => c[2] * c[4]));
    boden = k ? { ...k, amBoden: true } : { x: km(iSchulter)[0], von: km(iSchulter)[0], bis: km(iSchulter)[0], amBoden: true };
  } else if (schwebt) {
    boden = { x: rumpfMitteX, von: Math.min(km(iHuefte)[0], km(iSchulter)[0]), bis: Math.max(km(iHuefte)[0], km(iSchulter)[0]), amBoden: false };
  } else if (liegt) {
    const xs: number[] = [];
    for (const p of koerper.unten) if (p[1] <= 3 * st) xs.push(p[0]);
    for (const b of alleBeine) for (const p of b.umriss) if (p[1] <= 2 * st) xs.push(p[0]);
    // aufgestützte Flügel (Flügelbug am Boden)
    if (fluegel && fluegelArt === 'stuetzen') for (const w of [fluegel.nah.W, fluegel.fern.W]) if (w[1] <= 4 * st + spannweite * 0.04) xs.push(w[0]);
    boden = xs.length > 0
      ? { x: rumpfMitteX, von: Math.min(...xs), bis: Math.max(...xs), amBoden: true }
      : { x: rumpfMitteX, von: rumpfMitteX, bis: rumpfMitteX, amBoden: true };
  } else {
    const fuesse = alleBeine.filter((b) => b.zehe[1] <= b.zehR + 2 * st);
    const xs = fuesse.flatMap((b) => [b.zehe[0] - b.zehR, b.fuss[0] + b.zehR * 1.5]);
    // Mitte zwischen vorderen und hinteren Füßen (bzw. aller Füße, wenn nur ein Paar steht); aufgestützte Flügel
    // zählen wie Vorderfüße, ein aufliegender Leib (Lindwurm) gehört zur Auflage
    const mittel = (bs: Bein[]): number | null => (bs.length ? bs.reduce((x, b) => x + (b.zehe[0] + b.fuss[0]) / 2, 0) / bs.length : null);
    const buege = fluegel && fluegelArt === 'stuetzen' ? [fluegel.nah.W, fluegel.fern.W].filter((w) => w[1] <= 4 * st + spannweite * 0.04) : [];
    for (const w of buege) xs.push(w[0] - 4 * st, w[0] + 4 * st);
    const leibXs = pp.leib === 'boden' ? koerper.unten.filter((p) => p[1] <= 3 * st).map((p) => p[0]) : [];
    xs.push(...leibXs);
    const v = mittel(fuesse.filter((b) => b.vorne)) ?? (buege.length ? buege.reduce((x, w) => x + w[0], 0) / buege.length : null);
    const h = mittel(fuesse.filter((b) => !b.vorne)) ?? (leibXs.length ? (Math.min(...leibXs) + Math.max(...leibXs)) / 2 : null);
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
