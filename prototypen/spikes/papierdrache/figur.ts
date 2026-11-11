/**
 * Gliederfigur: zerlegt einen Spieldrachen in flache Papierteile mit Gelenken.
 *
 * Der Drache wird mit dem vorhandenen Renderer (packages/darstellung, nur gelesen) im Stand gezeichnet, aber Ebene
 * für Ebene: ferner Flügel, ferne Beine, Leib, nahe Beine, Kopf, naher Flügel. Jede Ebene wird entlang der Gelenke
 * aus der Geometrie in Teile geschnitten. Benachbarte Teile überlappen sich am Gelenk mit einer runden Lasche, wie
 * bei einer Gliederfigur aus Papier. Danach braucht es den Renderer nicht mehr: Bewegt wird nur noch in 2D.
 *
 * Rückenkamm (Stacheln, Platten, Mähne) und Schwanzspitze werden nicht geschnitten: Jedes Element gehört ganz zu
 * einem Leibteil und wird als eigenes Papierteil hinter den Leib geklebt (wie im Renderer liegen sie hinter dem
 * Körper). So entstehen an den Gliedgrenzen keine Splitter, und kein Teil nimmt Bildpunkte eines Nachbarn mit.
 */
import type { Aussehen } from '@drachen/kern';
import {
  type Befehl, type Bein, type Einfaerbung, type Fluegel, type Geometrie, type Punkt, type Roehre, type Zeichenplan,
  DrachenRenderer, bauen, netzGrenzen, zeichenplan,
} from '../../../packages/darstellung/src/index.ts';

/** Pixel je Welt-Einheit in den Teilebildern. */
export const PX = 2.5;
/** Rand um den Drachen in Welt-Einheiten. */
const RAND = 40;

export type Gruppe = 'leib' | 'ruecken' | 'kopf' | 'bein' | 'fluegel';

export interface Teil {
  name: string;
  gruppe: Gruppe;
  fern: boolean;
  bild: HTMLCanvasElement;
  /** Linke obere Ecke im Ebenenbild (Pixel). */
  x: number;
  y: number;
  /** Drehpunkt in Welt-Einheiten (Ruhelage); für das Wurzelteil die Mitte. */
  gelenk: Punkt;
  /** Radius der Musterklammer in Welt-Einheiten, 0 = keine. */
  klammer: number;
}

export interface BeinRig {
  bein: Bein;
  /** Teile-Indizes: Oberschenkel, Unterschenkel, Fuß. */
  oben: number;
  unten: number;
  fuss: number;
  /** Leibteil, an dem das Bein hängt. */
  eltern: number;
}

export interface FluegelRig {
  fluegel: Fluegel;
  /** Innenteil (Arm und innere Haut) und Hand (Finger mit Haut); bei angelegtem Flügel ist `hand` −1. */
  innen: number;
  hand: number;
  eltern: number;
  /** Drehsinn, in dem sich die Hand zum Rücken hin schließt (+1 oder −1). */
  schliessen: number;
}

export interface Figur {
  aussehen: Aussehen;
  geo: Geometrie;
  teile: Teil[];
  /** Zeichenreihenfolge (Indizes in `teile`). */
  reihenfolge: number[];
  /** Leibkette vom Schwanzende zum Halsende. */
  leib: number[];
  /** Index (in `leib`) des Wurzelteils (Rumpf). */
  wurzel: number;
  /** Anzahl der Halsteile am Ende der Leibkette. */
  halsTeile: number;
  /** Anzahl der Schwanzteile am Anfang der Leibkette. */
  schwanzTeile: number;
  /** Aufgeklebte Teile (Rückenkamm): bewegen sich genau wie ihr Leibteil. */
  anhang: { teil: number; eltern: number }[];
  /** Schwanzspitze (Quaste, Spaten …) als eigenes Teil am Schwanzende, −1 = keine. */
  spitze: number;
  kopf: number;
  /** Kopfbild mit geschlossenen Augen, deckungsgleich mit dem Kopfteil. */
  kopfZu: HTMLCanvasElement;
  beine: BeinRig[];
  fluegel: FluegelRig[];
  /** Vorderster Punkt der Schnauze (Welt, Ruhelage). */
  schnauze: Punkt;
  /** Tiefster Punkt des Rumpfes (Welt-y, Ruhelage). */
  bauchTief: number;
  /** Welt-Koordinaten der linken oberen Bildecke. */
  minX: number;
  maxY: number;
  breite: number;
  hoehe: number;
}

// ------------------------------------------------------------------ Formen (Masken)

type Form = (ctx: CanvasRenderingContext2D) => void;

interface Rahmen {
  minX: number;
  maxY: number;
  breite: number;
  hoehe: number;
}

const zuPx = (r: Rahmen, p: Punkt): [number, number] => [(p[0] - r.minX) * PX, (r.maxY - p[1]) * PX];

function vieleck(r: Rahmen, punkte: readonly Punkt[], aufblasen = 0): Form {
  return (ctx) => {
    if (punkte.length < 3) return;
    ctx.beginPath();
    punkte.forEach((p, i) => {
      const [x, y] = zuPx(r, p);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    if (aufblasen > 0) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2 * aufblasen * PX;
      ctx.stroke();
    }
  };
}

function kreis(r: Rahmen, mitte: Punkt, radius: number): Form {
  return (ctx) => {
    const [x, y] = zuPx(r, mitte);
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.5, radius * PX), 0, Math.PI * 2);
    ctx.fill();
  };
}

/** Sich verjüngende Kapsel von a (Radius ra) nach b (Radius rb). */
function kapsel(r: Rahmen, a: Punkt, b: Punkt, ra: number, rb: number): Form {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const n: Punkt = [-dy / l, dx / l];
  const ecken: Punkt[] = [
    [a[0] + n[0] * ra, a[1] + n[1] * ra], [b[0] + n[0] * rb, b[1] + n[1] * rb],
    [b[0] - n[0] * rb, b[1] - n[1] * rb], [a[0] - n[0] * ra, a[1] - n[1] * ra],
  ];
  const formen = [vieleck(r, ecken), kreis(r, a, ra), kreis(r, b, rb)];
  return (ctx) => formen.forEach((f) => f(ctx));
}

/** Schneidet die Formen aus einer Ebene und beschneidet auf den deckenden Bereich. */
function schneide(ebene: HTMLCanvasElement, formen: Form[] | null): { bild: HTMLCanvasElement; x: number; y: number } | null {
  const maske = document.createElement('canvas');
  maske.width = ebene.width;
  maske.height = ebene.height;
  const ctx = maske.getContext('2d', { willReadFrequently: true })!;
  if (formen) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    formen.forEach((f) => f(ctx));
    ctx.globalCompositeOperation = 'source-in';
  }
  ctx.drawImage(ebene, 0, 0);
  const daten = ctx.getImageData(0, 0, maske.width, maske.height).data;
  let x0 = maske.width, x1 = -1, y0 = maske.height, y1 = -1;
  for (let y = 0; y < maske.height; y++) {
    const zeile = y * maske.width * 4;
    for (let x = 0; x < maske.width; x++) {
      if (daten[zeile + x * 4 + 3]! > 3) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  const bild = document.createElement('canvas');
  bild.width = x1 - x0 + 1;
  bild.height = y1 - y0 + 1;
  bild.getContext('2d')!.drawImage(maske, x0, y0, bild.width, bild.height, 0, 0, bild.width, bild.height);
  return { bild, x: x0, y: y0 };
}

// ------------------------------------------------------------------ Aufbau

const istKopf = (n: string): boolean => /^(kopf|kamm|wange|horn-|barthaar)/.test(n);
const istLeib = (n: string): boolean => /^(koerper|schwanz-vorn)/.test(n);
const istRuecken = (n: string): boolean => /^(stachel|platte|maehne)\d+$/.test(n);

function bogen(mitte: readonly Punkt[]): number[] {
  const s = [0];
  for (let i = 1; i < mitte.length; i++) s.push(s[i - 1]! + Math.hypot(mitte[i]![0] - mitte[i - 1]![0], mitte[i]![1] - mitte[i - 1]![1]));
  return s;
}

/** Teilt den Bereich [von, bis] der Röhre nach Bogenlänge in n Stücke; liefert die Schnittindizes dazwischen. */
function teile(s: readonly number[], von: number, bis: number, n: number): number[] {
  const schnitte: number[] = [];
  for (let k = 1; k < n; k++) {
    const ziel = s[von]! + ((s[bis]! - s[von]!) * k) / n;
    let i = von;
    while (i < bis && s[i]! < ziel) i++;
    schnitte.push(Math.max(von + 1, Math.min(bis - 1, i)));
  }
  return [...new Set(schnitte)];
}

export interface FigurOptionen {
  schwanzTeile?: number;
  halsTeile?: number;
  /** Kopf mit gemaltem Halsstumpf wie im Stand des Renderers (nur zum Vergleich; siehe baueFigur). */
  halsstumpf?: boolean;
  /** Einfärbung der Teile: gemalt (bisher) oder Papier (Lasur über der Zeichnung). */
  einfaerbung?: Einfaerbung;
}

export function baueFigur(renderer: DrachenRenderer, a: Aussehen, optionen: FigurOptionen = {}): Figur {
  const geo = bauen(a, { pose: 'stehend' });
  // Der gemalte Kopf bringt einen Halsstumpf mit, der im Stand weich in den Hals übergeht. Als Papierteil dreht sich
  // der Kopf aber am Halsende; der Stumpf stünde dann als weich abgeschnittener Rest hinter dem Kopf (Fresspose).
  // Deshalb zeichnet der Spike Hals und Kopf wie beim „Ansatz von hinten“ des Renderers: Der Halsstreifen reicht bis
  // unter den Hinterkopf, der Kopf kommt ohne Stumpf.
  const plan = zeichenplan(a, { geometrie: optionen.halsstumpf ? geo : { ...geo, kopf: { ...geo.kopf, ansatz: 'hinten' } } });
  const st = geo.statur;
  const bb = plan.bbox;
  const rahmen: Rahmen = {
    minX: bb.minX - RAND, maxY: bb.maxY + RAND,
    breite: Math.ceil((bb.maxX - bb.minX + 2 * RAND) * PX), hoehe: Math.ceil((bb.maxY - bb.minY + 2 * RAND) * PX),
  };
  const mitte: Punkt = [rahmen.minX + rahmen.breite / (2 * PX), rahmen.maxY - rahmen.hoehe / (2 * PX)];
  const ebene = (p: Zeichenplan, filter: (name: string) => boolean): HTMLCanvasElement =>
    renderer.zeichnePlan({ ...p, befehle: p.befehle.filter((b) => !b.schatten && !b.name.endsWith('-schatten') && filter(b.name)) },
      { breite: rahmen.breite, hoehe: rahmen.hoehe, massstab: PX, mitte, bodenschatten: false, rand: 0, einfaerbung: optionen.einfaerbung });

  const teileListe: Teil[] = [];
  const neu = (name: string, gruppe: Gruppe, fern: boolean, eb: HTMLCanvasElement, formen: Form[] | null, gelenk: Punkt, klammer: number): number => {
    const s = schneide(eb, formen);
    const leer = document.createElement('canvas');
    leer.width = leer.height = 1;
    teileListe.push({ name, gruppe, fern, bild: s?.bild ?? leer, x: s?.x ?? 0, y: s?.y ?? 0, gelenk, klammer });
    return teileListe.length - 1;
  };
  /**
   * Zeichnet einzelne Befehle in ein eigenes, eng gefasstes Bild (deckungsgleich mit dem Ebenenraster) und legt es
   * als Teil an. Ohne Maske: Das Bild enthält nur diese Befehle.
   */
  const neuAus = (name: string, gruppe: Gruppe, befehle: Befehl[], gelenk: Punkt, klammer: number): number => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const b of befehle) {
      const g = netzGrenzen(b.netz);
      if (!g) continue;
      minX = Math.min(minX, g.minX); minY = Math.min(minY, g.minY); maxX = Math.max(maxX, g.maxX); maxY = Math.max(maxY, g.maxY);
    }
    if (!(maxX > minX && maxY > minY)) return -1;
    const x0 = Math.max(0, Math.floor((minX - rahmen.minX) * PX) - 2), y0 = Math.max(0, Math.floor((rahmen.maxY - maxY) * PX) - 2);
    const x1 = Math.min(rahmen.breite, Math.ceil((maxX - rahmen.minX) * PX) + 2), y1 = Math.min(rahmen.hoehe, Math.ceil((rahmen.maxY - minY) * PX) + 2);
    if (x1 <= x0 || y1 <= y0) return -1;
    const b = x1 - x0, h = y1 - y0;
    const bild = renderer.zeichnePlan({ ...plan, befehle }, {
      breite: b, hoehe: h, massstab: PX, mitte: [rahmen.minX + (x0 + b / 2) / PX, rahmen.maxY - (y0 + h / 2) / PX], bodenschatten: false, rand: 0,
      einfaerbung: optionen.einfaerbung,
    });
    const s = schneide(bild, null);
    if (!s) return -1;
    teileListe.push({ name, gruppe, fern: false, bild: s.bild, x: x0 + s.x, y: y0 + s.y, gelenk, klammer });
    return teileListe.length - 1;
  };

  // ---------------------------------------------------------------- Leib: Schwanz – Rumpf – Hals
  const K: Roehre = geo.koerper;
  const n = K.mitte.length;
  const s = bogen(K.mitte);
  const rO = K.s.map((x) => x[2] * x[3] * 1.1), rU = K.s.map((x) => x[2] * x[4] * 1.04);
  const iH = Math.max(2, Math.min(n - 3, geo.index.huefte)), iS = Math.max(iH + 1, Math.min(n - 2, geo.index.schulter));
  const schlange = a.bauplan === 'wurm' || geo.schwebt;
  const nSchwanz = optionen.schwanzTeile ?? (schlange ? 9 : 7), nHals = optionen.halsTeile ?? 5, nRumpf = schlange ? 5 : 1;
  const schwanzSchnitte = teile(s, 0, iH, nSchwanz), rumpfSchnitte = teile(s, iH, iS, nRumpf), halsSchnitte = teile(s, iS, n - 1, nHals);
  const grenzen = [0, ...schwanzSchnitte, iH, ...rumpfSchnitte, iS, ...halsSchnitte, n - 1];
  /** Anzahl der Teile je Abschnitt der Leibkette. */
  const zahl = { schwanz: schwanzSchnitte.length + 1, rumpf: rumpfSchnitte.length + 1, hals: halsSchnitte.length + 1 };
  /** Rumpfteil (Index in der Leibkette), zu dem eine Körper-Stützstelle gehört; Hüfte und Schulter zählen zum Rumpf. */
  const leibTeilVon = (index: number): number => {
    const i = Math.max(iH, Math.min(iS, index));
    for (let k = zahl.schwanz; k < zahl.schwanz + zahl.rumpf - 1; k++) if (i < grenzen[k + 1]!) return k;
    return zahl.schwanz + zahl.rumpf - 1;
  };
  const leibEbene = ebene(plan, istLeib);
  /** Index, der vom Gelenk i aus um etwa einen halben Leibdurchmesser weiter liegt (Lasche). */
  const lasche = (i: number, richtung: 1 | -1): number => {
    const ziel = (rO[i]! + rU[i]!) * 0.45;
    let j = i;
    while (j + richtung > 0 && j + richtung < n - 1 && Math.abs(s[j]! - s[i]!) < ziel) j += richtung;
    return j;
  };
  const leib: number[] = [];
  for (let k = 0; k + 1 < grenzen.length; k++) {
    const i0 = grenzen[k]!, i1 = grenzen[k + 1]!;
    const erstes = k === 0, letztes = k + 2 === grenzen.length;
    const a0 = erstes ? 0 : lasche(i0, -1), a1 = letztes ? n - 1 : lasche(i1, 1);
    const rand: Punkt[] = [];
    for (let i = a0; i <= a1; i++) {
      const h = rO[i]! * 1.04 + 2 * st;
      rand.push([K.mitte[i]![0] + K.norm[i]![0] * h, K.mitte[i]![1] + K.norm[i]![1] * h]);
    }
    for (let i = a1; i >= a0; i--) {
      const h = rU[i]! * 1.1 + 2 * st;
      rand.push([K.mitte[i]![0] - K.norm[i]![0] * h, K.mitte[i]![1] - K.norm[i]![1] * h]);
    }
    const formen: Form[] = [vieleck(rahmen, rand)];
    if (erstes) formen.push(kreis(rahmen, K.mitte[0]!, rO[0]! * 1.6 + 2 * st));
    if (letztes) formen.push(kreis(rahmen, K.mitte[n - 1]!, rO[n - 1]! * 1.2));
    leib.push(neu(`leib${k}`, 'leib', false, leibEbene, formen, K.mitte[i0]!, 0));
  }
  // Wurzel: das Rumpfstück in der Mitte zwischen Hüfte und Schulter
  const iMitte = Math.round((iH + iS) / 2);
  const wurzel = leibTeilVon(iMitte);
  // Gelenke: Schwanzteile drehen sich um ihre Grenze zum Rumpf hin, Halsteile um ihre Grenze vom Rumpf her
  leib.forEach((ti, k) => {
    const t = teileListe[ti]!;
    if (k < wurzel) t.gelenk = K.mitte[grenzen[k + 1]!]!;
    else if (k > wurzel) t.gelenk = K.mitte[grenzen[k]!]!;
    else t.gelenk = K.mitte[iMitte]!;
    const g = k < wurzel ? grenzen[k + 1]! : grenzen[k]!;
    // Klammern wachsen mit dem Leib, aber nicht beliebig: am dicken Lindwurm wirkten sie sonst wie Kugeln
    t.klammer = k === wurzel ? 0 : Math.min(3 * st, Math.max(1.6 * st, (rO[g]! + rU[g]!) * 0.09));
  });

  // ---------------------------------------------------------------- Rückenkamm und Schwanzspitze: hinter den Leib geklebt
  const anhang: { teil: number; eltern: number }[] = [];
  const kamm = new Map<number, Befehl[]>();
  for (const b of plan.befehle) {
    if (!istRuecken(b.name)) continue;
    const r = geo.ruecken[Number(/\d+$/.exec(b.name)![0])];
    if (!r) continue;
    let k = 0;
    while (k + 2 < grenzen.length && r.index >= grenzen[k + 1]!) k++;
    kamm.set(k, [...(kamm.get(k) ?? []), b]);
  }
  // Reihenfolge wie im Plan (vom Schwanz zum Kopf, vordere Elemente liegen oben)
  for (const k of [...kamm.keys()].sort((x, y) => x - y)) {
    const teil = neuAus(`ruecken${k}`, 'ruecken', kamm.get(k)!, teileListe[leib[k]!]!.gelenk, 0);
    if (teil >= 0) anhang.push({ teil, eltern: leib[k]! });
  }
  const spitzenBefehle = plan.befehle.filter((b) => b.name === 'schwanzspitze');
  const spitze = geo.spitze && spitzenBefehle.length > 0
    ? neuAus('spitze', 'leib', spitzenBefehle, geo.spitze.p, geo.spitze.typ === 'quaste' ? Math.max(1.4 * st, rO[0]! * 0.5) : 0) : -1;

  // ---------------------------------------------------------------- Kopf (mit Hörnern, Kamm, Barthaaren)
  const kopf = neu('kopf', 'kopf', false, ebene(plan, istKopf), null, geo.kopf.basis, Math.max(1.8 * st, geo.kopf.hoehe * 0.06));
  const planZu = zeichenplan(a, { geometrie: { ...geo, augenZu: true, kopf: optionen.halsstumpf ? geo.kopf : { ...geo.kopf, ansatz: 'hinten' } } });
  const zuEbene = ebene(planZu, istKopf);
  const kt = teileListe[kopf]!;
  const kopfZu = document.createElement('canvas');
  kopfZu.width = kt.bild.width;
  kopfZu.height = kt.bild.height;
  kopfZu.getContext('2d')!.drawImage(zuEbene, kt.x, kt.y, kt.bild.width, kt.bild.height, 0, 0, kt.bild.width, kt.bild.height);

  // ---------------------------------------------------------------- Beine
  const beine: BeinRig[] = [];
  const beinBauen = (b: Bein, i: number): void => {
    const seite = b.fern ? 'fern' : 'nah';
    const eb = ebene(plan, (name) => name.startsWith(`bein-${seite}${i}`));
    const d = Math.max(0.5 * st, b.dicke);
    const nn = K.norm[b.ankerIndex] ?? [0, 1];
    const ansatz: Punkt = [b.anker[0] + nn[0] * d * 0.7, b.anker[1] + nn[1] * d * 0.7];
    const dick = b.kette === 'vogel' ? 1.75 : b.vorne ? 1.3 : 1.6;
    const oben = neu(`bein-${seite}${i}-oben`, 'bein', b.fern, eb, [kapsel(rahmen, ansatz, b.knie, d * dick, d * 0.82)], b.anker, Math.max(1.6 * st, d * 0.22));
    const unten = neu(`bein-${seite}${i}-unten`, 'bein', b.fern, eb, [kapsel(rahmen, b.knie, b.knoechel, d * 0.82, d * 0.6)], b.knie, Math.max(1.3 * st, d * 0.16));
    const fussFormen: Form[] = [
      kapsel(rahmen, b.knoechel, b.zehe, d * 0.6, b.zehR * 1.7), kapsel(rahmen, b.zehe, b.fuss, b.zehR * 1.7, b.zehR * 1.6),
      ...b.krallen.map((k) => vieleck(rahmen, k, 2.2 * st)),
    ];
    const fuss = neu(`bein-${seite}${i}-fuss`, 'bein', b.fern, eb, fussFormen, b.knoechel, Math.max(1.1 * st, d * 0.13));
    beine.push({ bein: b, oben, unten, fuss, eltern: leibTeilVon(b.ankerIndex) });
  };

  // ---------------------------------------------------------------- Flügel
  const fluegel: FluegelRig[] = [];
  const fluegelBauen = (f: Fluegel): void => {
    const seite = f.fern ? 'fern' : 'nah';
    const eb = ebene(plan, (name) => name.startsWith(`fluegel-${seite}`));
    const eltern = leibTeilVon(iS);
    const k = Math.max(1e-3, f.spannweite) / 200;
    const klammer = Math.max(1.8 * st, 3 * k);
    const aussen = f.felder.filter((fe) => !fe.innen), innenFeld = f.felder.find((fe) => fe.innen);
    if (f.art !== 'zeigen' || aussen.length === 0 || !innenFeld) {
      fluegel.push({ fluegel: f, innen: neu(`fluegel-${seite}`, 'fluegel', f.fern, eb, null, f.R, klammer), hand: -1, eltern, schliessen: 1 });
      return;
    }
    const letztes = aussen[aussen.length - 1]!;
    const innenFormen: Form[] = [
      vieleck(rahmen, [f.R, f.E, f.W, ...innenFeld.rand], 2.5 * st),
      // Lasche unter der Hand: das angrenzende Feld liegt doppelt, damit beim Öffnen keine Lücke entsteht
      vieleck(rahmen, [f.W, ...letztes.rand], 1 * st),
      kapsel(rahmen, f.R, f.E, 13 * k, 7.5 * k), kapsel(rahmen, f.E, f.W, 7.5 * k, 6 * k),
    ];
    const handFormen: Form[] = [
      ...aussen.map((fe) => vieleck(rahmen, [f.W, ...fe.rand], 2.2 * st)),
      ...f.knochen.slice(2).map((kn) => kapsel(rahmen, kn.von, kn.bis, kn.rVon * 2.6, kn.rBis * 2.6 + 1.5 * st)),
      vieleck(rahmen, f.daumen, 3 * st), kreis(rahmen, f.W, 6.5 * k),
    ];
    const innen = neu(`fluegel-${seite}-innen`, 'fluegel', f.fern, eb, innenFormen, f.R, klammer);
    const hand = neu(`fluegel-${seite}-hand`, 'fluegel', f.fern, eb, handFormen, f.W, klammer * 0.8);
    // Schließen: die Hand dreht sich um W zum hinteren Hautansatz B hin
    const m = f.F[Math.floor(f.F.length / 2)] ?? f.F[0]!;
    const kreuz = (m[0] - f.W[0]) * (f.B[1] - f.W[1]) - (m[1] - f.W[1]) * (f.B[0] - f.W[0]);
    fluegel.push({ fluegel: f, innen, hand, eltern, schliessen: kreuz >= 0 ? 1 : -1 });
  };

  if (geo.fluegel) fluegelBauen(geo.fluegel.fern);
  geo.beine.fern.forEach(beinBauen);
  geo.beine.nah.forEach(beinBauen);
  if (geo.fluegel) fluegelBauen(geo.fluegel.nah);

  // ---------------------------------------------------------------- Zeichenreihenfolge
  const reihenfolge: number[] = [];
  const fern = (r: { innen: number; hand: number }[]): void => r.forEach((f) => { reihenfolge.push(f.innen); if (f.hand >= 0) reihenfolge.push(f.hand); });
  fern(fluegel.filter((f) => f.fluegel.fern));
  beine.filter((b) => b.bein.fern).forEach((b) => reihenfolge.push(b.oben, b.unten, b.fuss));
  anhang.forEach((x) => reihenfolge.push(x.teil));
  if (spitze >= 0) reihenfolge.push(spitze);
  reihenfolge.push(...leib);
  beine.filter((b) => !b.bein.fern).forEach((b) => reihenfolge.push(b.oben, b.unten, b.fuss));
  reihenfolge.push(kopf);
  fern(fluegel.filter((f) => !f.fluegel.fern));

  const schnauze = geo.kopf.umriss.reduce((m, p) => (p[0] > m[0] ? p : m), geo.kopf.umriss[0] ?? geo.kopf.basis);
  let bauchTief = Infinity;
  for (let i = iH; i <= iS; i++) bauchTief = Math.min(bauchTief, K.mitte[i]![1] - rU[i]!);

  return {
    aussehen: a, geo, teile: teileListe, reihenfolge, leib, wurzel, halsTeile: zahl.hals, schwanzTeile: zahl.schwanz,
    anhang, spitze, kopf, kopfZu, beine, fluegel, schnauze, bauchTief,
    minX: rahmen.minX, maxY: rahmen.maxY, breite: rahmen.breite, hoehe: rahmen.hoehe,
  };
}

// ------------------------------------------------------------------ Papierkante

/** Teilbild mit einer Kante in `farbe` (Breite in Bildpixeln) ringsum; liefert Bild und Versatz. */
export function mitKante(bild: HTMLCanvasElement, breite: number, farbe: string): { bild: HTMLCanvasElement; versatz: number } {
  const r = Math.ceil(breite);
  const c = document.createElement('canvas');
  c.width = bild.width + 2 * r;
  c.height = bild.height + 2 * r;
  const ctx = c.getContext('2d')!;
  const schritte = Math.max(8, Math.round(breite * 5));
  for (let i = 0; i < schritte; i++) {
    const w = (i / schritte) * Math.PI * 2;
    ctx.drawImage(bild, r + Math.cos(w) * breite, r + Math.sin(w) * breite);
  }
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = farbe;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(bild, r, r);
  return { bild: c, versatz: r };
}
