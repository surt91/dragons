/**
 * Gliederfigur: zerlegt einen Drachen in flache Papierteile mit Gelenken (ADR 0015) – als Daten, ohne DOM und GL.
 *
 * Der Drache steht in der Pose 'stehend' – oder fliegt (`haltung: 'fliegend'`): Im Flug sind die Flügel gespreizt, die
 * Beine angezogen und der Leib gestreckt; das lässt sich aus den Teilen des Standes nicht drehen, deshalb ist die
 * Flugfigur eine zweite Figur desselben Drachen, geschnitten aus der Flugpose mit erhobenen Flügeln. Der Zeichenplan wird in Ebenen geteilt (ferner Flügel, ferne Beine, Leib,
 * nahe Beine, Kopf, naher Flügel), und jede Ebene entlang der Gelenke der Geometrie in Teile geschnitten. Benachbarte
 * Teile überlappen sich am Gelenk mit einer runden Lasche, wie bei einer Gliederfigur aus Papier. Hier entstehen nur
 * die Ebenen (Befehle des Zeichenplans) und die Schnittformen; gezeichnet wird in papierfigur.ts, bewegt in
 * stellung.ts.
 *
 * Rückenkamm (Stacheln, Platten, Mähne) und Schwanzspitze werden nicht geschnitten: Jedes Element gehört ganz zu
 * einem Leibteil und ist ein eigenes Papierteil hinter dem Leib. So entstehen an den Gliedgrenzen keine Splitter.
 */
import type { Aussehen } from '@drachen/kern';
import { AUFSICHT, alleFluegel, bauen } from '../geometrie/bauen.ts';
import { fingerPunkt, fluegelName } from '../geometrie/fluegel.ts';
import { fluegelSchlag } from '../geometrie/haltung.ts';
import type { Roehre } from '../geometrie/kurven.ts';
import type { Bein, Fluegel, Geometrie, Knochen, Rechteck } from '../geometrie/typen.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import type { KopfStueck } from '../teile/manifest.ts';
import { type KieferLage, STUECKE, stueckeInRuhe } from '../webgl/kiefer.ts';
import { type BandAnker, bandAnker } from './baender.ts';
import { type Beinhaut, type Kapsel, beinhaut } from './beinhaut.ts';
import { fluegelhaut } from './fluegelhaut.ts';
import { type HautGewicht, type NetzEcke, hautGewichte, starreGewichte } from './haut.ts';
import type { BandOrt } from './kampf-namen.ts';
import { netzGrenzen } from '../webgl/netz.ts';
import { type Befehl, HALSENDE_BEFEHL, RIPPEN_BEFEHL, type Zeichenplan, geschnittenerKopf, zeichenplan } from '../webgl/plan.ts';
import { skelettGelenkkopf } from '../webgl/plan-teile.ts';

/** Rand um den Drachen in Welt-Einheiten (Platz für die Schnittformen). */
const RAND = 40;

export type Gruppe = 'leib' | 'ruecken' | 'kopf' | 'bein' | 'fluegel';

/** Schnittform in Welt-Koordinaten. */
export type Form =
  | { art: 'vieleck'; punkte: readonly Punkt[]; /** Umriss um diesen Betrag nach außen verbreitern. */ aufblasen: number }
  | { art: 'kreis'; mitte: Punkt; radius: number }
  /** Sich verjüngende Kapsel von a (Radius ra) nach b (Radius rb). */
  | { art: 'kapsel'; a: Punkt; b: Punkt; ra: number; rb: number };

export interface Glied {
  name: string;
  gruppe: Gruppe;
  fern: boolean;
  /** Ebene (Schlüssel in `Gliederfigur.ebenen`), aus der das Teil geschnitten wird. */
  ebene: string;
  /** Schnittformen; null: die ganze Ebene ist das Teil. */
  formen: Form[] | null;
  /** Drehpunkt in Welt-Einheiten (Ruhelage); für das Wurzelteil die Mitte. */
  gelenk: Punkt;
  /** Radius der Musterklammer in Welt-Einheiten, 0 = keine. */
  klammer: number;
}

export interface BeinGlieder {
  bein: Bein;
  /** Teile-Indizes: Becken bzw. Schulterblatt (nur Skelett, sonst −1; fest am Leibteil), Oberschenkel, Unterschenkel, Fuß. */
  guertel: number;
  oben: number;
  unten: number;
  fuss: number;
  /** Leibteil (Index in `leib`), an dem das Bein hängt. */
  eltern: number;
  /** Ober- und Unterschenkel als eine Haut, die sich am Knie beugt (`beinhaut.ts`); null: starre Knochen (Skelett). */
  haut: Beinhaut | null;
}

export interface FluegelGlieder {
  fluegel: Fluegel;
  /** Innenteil (Arm und innere Haut) und Hand (Finger mit Haut); bei angelegtem Flügel ist `hand` −1. */
  innen: number;
  hand: number;
  /** Leibteil (Index in `leib`), an dem der Flügel hängt. */
  eltern: number;
  /** Drehsinn, in dem sich die Hand zum Rücken hin schließt (+1 oder −1). */
  schliessen: number;
  /** Netz des Innenteils, dessen Rand am Rücken am Rumpf bleibt (`fluegelhaut.ts`); null: starr (Skelett, angelegt). */
  haut: NetzEcke[] | null;
}

/** Teile des Kopfes beim Öffnen des Kiefers: was hinter dem gemalten Kopf liegt, seine Stücke, was davor liegt. */
export type KopfSchicht = 'hinten' | KopfStueck | 'oberkopf-zu' | 'vorn';

/**
 * Kiefergelenk der Figur: Der Unterkiefer ist ein Glied am Kopf (`teil`, Drehpunkt `lage.drehpunkt`), das mit dem Kopf
 * gezeichnet wird – in Ruhe als Teil des ganzen Kopfbildes, geöffnet aus den Schichten in `schichten` (papierfigur.ts).
 */
export interface KieferGlieder {
  /** Index des Unterkiefers in `teile`; er steht nicht in der Zeichenreihenfolge. */
  teil: number;
  lage: KieferLage;
  /** Befehle je Schicht (hinten → vorn); `oberkopf-zu` ersetzt `oberkopf` bei geschlossenen Augen. */
  schichten: Record<KopfSchicht, Befehl[]>;
}

/** Grundhaltung, aus der die Figur geschnitten ist: am Boden (Stand) oder in der Luft (Flug). */
export type Figurhaltung = 'stehend' | 'fliegend';

/**
 * Anteil der Spannweite, der in der Seitenansicht zu sehen ist, wenn der Flügel um `hebung` Grad um die Längsachse
 * gekippt ist (wie in `bauen`): 1 = ganz von der Seite, 0 = auf die Kante, negativ = nach unten geschlagen.
 */
export function schlagAnteil(hebung: number, fern: boolean): number {
  const w = (hebung * Math.PI) / 180;
  return Math.sin(w) + (fern ? 1 : -1) * AUFSICHT * Math.cos(w);
}

export interface Gliederfigur {
  aussehen: Aussehen;
  /** Mit dem Skelett-Teilesatz geschnitten (Grauschwinge): ohne Haut, Schuppen und Fleisch. */
  skelett: boolean;
  haltung: Figurhaltung;
  /** Hebung der Flügel (Grad), mit der die Flugfigur geschnitten ist; null: Standfigur, die Flügel schlagen nicht. */
  schlagRuhe: number | null;
  geo: Geometrie;
  /** Zeichenplan des stehenden Drachen (Muster und Grenzen; die Befehle stehen nach Ebenen in `ebenen`). */
  plan: Zeichenplan;
  /** Befehle je Ebene, ohne Schatten. */
  ebenen: Record<string, Befehl[]>;
  /** Kopf mit geschlossenen Augen (deckungsgleich mit der Ebene 'kopf'). */
  kopfZu: Befehl[];
  teile: Glied[];
  /** Zeichenreihenfolge (Indizes in `teile`). */
  reihenfolge: number[];
  /** Leibkette vom Schwanzende zum Halsende (Indizes in `teile`). */
  leib: number[];
  /** Index (in `leib`) des Wurzelteils (Rumpf). */
  wurzel: number;
  /** Anzahl der Halsteile am Ende der Leibkette. */
  halsTeile: number;
  /** Anzahl der Schwanzteile am Anfang der Leibkette. */
  schwanzTeile: number;
  /**
   * Aufgeklebte Teile (Rückenkamm, Index in `teile`): Mit Haut ist jedes Kammelement ein eigenes Teil und folgt der Haut
   * an seinem Fuß (`gewicht` wie `Leibhaut.gewichte` dort); am Skelett hängt der Kamm je Leibglied starr an ihm.
   * Gesträubt (feines Zeichen „Schuppen“) heben sie sich um `hub` (Welt) in Richtung `oben` (Mittel der Normalen) ab.
   */
  anhang: { teil: number; gewicht: HautGewicht; oben: Punkt; hub: number }[];
  /** Schwanzspitze (Quaste, Spaten …) als eigenes Teil am Schwanzende, −1 = keine. */
  spitze: number;
  kopf: number;
  /**
   * Halsende unter dem Kopf (vom Kopfgelenk bis zum Ende der Leibröhre): sitzt fest am Kopf und liegt unter dem Leib.
   * So läuft der Hals bei jeder Drehung des Kopfes unter den Hinterkopf, statt als starrer Stummel des letzten Halsteils
   * neben oder über dem Kopf zu stehen bzw. hinter ihm eine Lücke zu lassen.
   */
  halsende: number;
  /** Kiefergelenk; null, wenn der Kopf keine Teilung hat. */
  kiefer: KieferGlieder | null;
  beine: BeinGlieder[];
  fluegel: FluegelGlieder[];
  /** Vorderster Punkt der Schnauze (Welt, Ruhelage). */
  schnauze: Punkt;
  /** Je Stützstelle der Leibröhre (`geo.koerper`) das Leibglied, zu dem sie gehört (Index in `teile`). */
  stelleTeil: number[];
  /** Leib (Schwanz – Rumpf – Hals bis zum Kopfgelenk) als eine Haut in Ruhelage, siehe `figur/haut.ts`. */
  haut: Leibhaut;
  /** Bänder des Kampfs: an welchem Leibglied und wo am Leib sie sitzen (Ruhelage). */
  baender: Record<BandOrt, BandAnker>;
  /** Tiefster Punkt des Rumpfes (Welt-y, Ruhelage). */
  bauchTief: number;
  /** Weltausschnitt, in dem alle Teile in Ruhelage liegen (Grenzen des Plans mit Rand). */
  rahmen: Rechteck;
}

/** Umriss des Leibes in Ruhelage, aus dem die Haut entsteht (Welt-Einheiten). */
export interface Leibhaut {
  /** Maske der Hautebene: Streifen der Leibröhre bis `ende` und die runden Enden an Schwanz und Kopfgelenk. */
  formen: Form[];
  /** Letzte Stützstelle der Leibröhre, die zur Haut gehört (am Kopfgelenk; dahinter liegt das Halsende). */
  ende: number;
  /** Halbe Höhe des gezeichneten Leibes über bzw. unter der Mittellinie je Stützstelle (mit Rand). */
  oben: number[];
  unten: number[];
  /** Halbmesser der runden Enden an der Schwanzspitze und am Kopfgelenk. */
  kappen: [number, number];
  /** Je Stützstelle bis `ende` die Glieder, denen die Haut dort folgt (`hautGewichte`; am Skelett starr). */
  gewichte: HautGewicht[];
}

export interface GliederOptionen {
  /** Grundhaltung (Standard 'stehend'). Bewegungen am Boden brauchen die Standfigur, Fliegen und Gleiten die Flugfigur. */
  haltung?: Figurhaltung;
  /** Zahl der Schwanzglieder (Standard 7, bei schlangenförmigen Drachen 9). */
  schwanzTeile?: number;
  /** Zahl der Halsglieder (Standard 5). */
  halsTeile?: number;
  /** Skelett-Teilesatz (`SKELETT_TEILE`) statt lebender Drachentexturen nutzen (Grauschwinge). */
  skelett?: boolean;
}

const vieleck = (punkte: readonly Punkt[], aufblasen = 0): Form => ({ art: 'vieleck', punkte, aufblasen });
const kreis = (mitte: Punkt, radius: number): Form => ({ art: 'kreis', mitte, radius });
const kapsel = (a: Punkt, b: Punkt, ra: number, rb: number): Form => ({ art: 'kapsel', a, b, ra, rb });

/** Grenzen einer Schnittform (Welt). */
export function formGrenzen(f: Form): Rechteck {
  if (f.art === 'kreis') {
    return { minX: f.mitte[0] - f.radius, maxX: f.mitte[0] + f.radius, minY: f.mitte[1] - f.radius, maxY: f.mitte[1] + f.radius };
  }
  if (f.art === 'kapsel') {
    return {
      minX: Math.min(f.a[0] - f.ra, f.b[0] - f.rb), maxX: Math.max(f.a[0] + f.ra, f.b[0] + f.rb),
      minY: Math.min(f.a[1] - f.ra, f.b[1] - f.rb), maxY: Math.max(f.a[1] + f.ra, f.b[1] + f.rb),
    };
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of f.punkte) {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  }
  return { minX: minX - f.aufblasen, minY: minY - f.aufblasen, maxX: maxX + f.aufblasen, maxY: maxY + f.aufblasen };
}

/** Grenzen einer Befehlsliste (Welt) oder null, wenn sie nichts zeichnet. */
export function befehlsGrenzen(befehle: readonly Befehl[]): Rechteck | null {
  let r: Rechteck | null = null;
  for (const b of befehle) {
    const g = netzGrenzen(b.netz);
    if (!g) continue;
    r = r
      ? { minX: Math.min(r.minX, g.minX), minY: Math.min(r.minY, g.minY), maxX: Math.max(r.maxX, g.maxX), maxY: Math.max(r.maxY, g.maxY) }
      : { ...g };
  }
  return r && r.maxX > r.minX && r.maxY > r.minY ? r : null;
}

/**
 * Länge der Lasche eines Leibteils über sein Gelenk hinaus, als Anteil des Leibdurchmessers dort. Mit Fleisch deckt das
 * Nachbarteil die Lasche, und sie schließt die Lücke an der Außenseite eines Knicks. Beim Skelett trägt der Streifen nur
 * die Wirbelkette am Rücken; was die Lasche über das Gelenk hinausreicht, deckt kein Nachbarteil. Knickt der Hals
 * (Abwehr: rund 35° je Gelenk), liefe eine lange Lasche als gerader Stummel weiter, während das nächste Teil abbiegt –
 * zwei Wirbelreihen. Kurz bleibt sie, bis sie die Kette außen am Knick gerade schließt (Dornfortsätze etwa einen Radius über
 * der Mitte: Lasche ≈ r · tan(Knick/2) für beide Teile zusammen).
 */
const LASCHE_ANTEIL = { fleisch: 0.45, skelett: 0.2 } as const;

/** Lange Drachen (Lindwurm, Himmelsdrache): gegliederter Rumpf, Bewegung als Biegewelle. */
export const istSchlange = (a: Pick<Aussehen, 'bauplan'>): boolean => a.bauplan === 'wurm' || a.bauplan === 'himmel';

const istKopf = (n: string): boolean => /^(kopf|kamm|wange|horn-|barthaar)/.test(n);
const istLeib = (n: string): boolean => n !== HALSENDE_BEFEHL && /^koerper/.test(n);
const istRuecken = (n: string): boolean => /^(stachel|platte|maehne)\d+$/.test(n);

function bogen(mitte: readonly Punkt[]): number[] {
  const s = [0];
  for (let i = 1; i < mitte.length; i++) s.push(s[i - 1]! + Math.hypot(mitte[i]![0] - mitte[i - 1]![0], mitte[i]![1] - mitte[i - 1]![1]));
  return s;
}

/** Teilt den Bereich [von, bis] der Röhre nach Bogenlänge in n Stücke; liefert die Schnittindizes dazwischen. */
function schnitte(s: readonly number[], von: number, bis: number, n: number): number[] {
  const aus: number[] = [];
  for (let k = 1; k < n; k++) {
    const ziel = s[von]! + ((s[bis]! - s[von]!) * k) / n;
    let i = von;
    while (i < bis && s[i]! < ziel) i++;
    aus.push(Math.max(von + 1, Math.min(bis - 1, i)));
  }
  return [...new Set(aus)];
}

/**
 * Derselbe Befehl mit geschlossenen Augen. Der Plan mit `augenZu` unterscheidet sich nur darin (Material des Kopfes);
 * ihn ganz neu zu rechnen, kostete das Kopfnetz ein zweites Mal.
 */
function augenZu(b: Befehl): Befehl {
  const auge = b.material.auge;
  return auge ? { ...b, material: { ...b.material, auge: { ...auge, zu: true } } } : b;
}

/** Zerlegt den stehenden Drachen in Glieder mit Gelenken. Rein und deterministisch. */
export function gliederfigur(a: Aussehen, optionen: GliederOptionen = {}): Gliederfigur {
  const haltung = optionen.haltung ?? 'stehend';
  // Flugfigur: Flügel oben am Beginn des Abschlags (Phase 0), dort sind sie gestreckt und fast ganz zu sehen
  const roh = haltung === 'fliegend' ? bauen(a, { pose: 'fliegend' }) : bauen(a, { pose: 'stehend' });
  // Der gemalte Kopf bringt einen Halsstumpf mit, der im Stand weich in den Hals übergeht. Als Papierteil dreht sich
  // der Kopf aber am Halsende; der Stumpf stünde dann als weich abgeschnittener Rest hinter dem Kopf (Fresspose). Der
  // Kopf wird darum am Hinterhaupt geschnitten, sitzt aber wie im Standbild; das Halsende läuft zu seinem Gelenk.
  const geo = geschnittenerKopf(a, roh, optionen.skelett);
  const plan = zeichenplan(a, { geometrie: geo, skelett: optionen.skelett });
  const st = geo.statur;
  const bb = plan.bbox;
  const rahmen: Rechteck = { minX: bb.minX - RAND, minY: bb.minY - RAND, maxX: bb.maxX + RAND, maxY: bb.maxY + RAND };
  const sichtbar = (b: Befehl): boolean => !b.schatten && !b.name.endsWith('-schatten');
  const befehle = plan.befehle.filter(sichtbar);

  const ebenen: Record<string, Befehl[]> = {};
  const ebene = (schluessel: string, liste: Befehl[]): string => {
    ebenen[schluessel] = liste;
    return schluessel;
  };
  const teile: Glied[] = [];
  const neu = (name: string, gruppe: Gruppe, fern: boolean, eb: string, formen: Form[] | null, gelenk: Punkt, klammer: number): number => {
    teile.push({ name, gruppe, fern, ebene: eb, formen, gelenk, klammer });
    return teile.length - 1;
  };

  // ---------------------------------------------------------------- Leib: Schwanz – Rumpf – Hals
  // Leibröhre wie gezeichnet: Das Halsende unter dem Kopf folgt dort der Kopfrichtung, nicht der Halsrichtung
  if (!plan.koerper) throw new Error('Gliederfigur: Zeichenplan ohne Leibröhre');
  const K: Roehre = plan.koerper;
  const n = K.mitte.length;
  const s = bogen(K.mitte);
  const rO = K.s.map((x) => x[2] * x[3] * 1.1), rU = K.s.map((x) => x[2] * x[4] * 1.04);
  const iH = Math.max(2, Math.min(n - 3, geo.index.huefte)), iS = Math.max(iH + 1, Math.min(n - 2, geo.index.schulter));
  const schlange = istSchlange(a);
  const nSchwanz = optionen.schwanzTeile ?? (schlange ? 9 : 7), nHals = optionen.halsTeile ?? 5, nRumpf = schlange ? 5 : 1;
  // Gelenk des Kopfes: Kommt der Hals von hinten, sitzt der Kopf am Gelenk des Zeichenplans, dahinter liegt das Halsende
  // in Kopfrichtung unter dem Kopf; mit Halsstumpf an der Kopfbasis der Geometrie.
  const gelenk = plan.halsGelenk;
  const kopfGelenk: Punkt = gelenk ? gelenk.p : geo.kopf.basis;
  const iGelenk = gelenk ? gelenk.index : K.mitte.reduce((b, q, i) =>
    Math.hypot(q[0] - kopfGelenk[0], q[1] - kopfGelenk[1]) < Math.hypot(K.mitte[b]![0] - kopfGelenk[0], K.mitte[b]![1] - kopfGelenk[1]) ? i : b, 0);
  const schwanzSchnitte = schnitte(s, 0, iH, nSchwanz), rumpfSchnitte = schnitte(s, iH, iS, nRumpf), halsSchnitte = schnitte(s, iS, Math.max(iS + 1, iGelenk), nHals);
  const grenzen = [0, ...schwanzSchnitte, iH, ...rumpfSchnitte, iS, ...halsSchnitte, n - 1];
  /** Anzahl der Teile je Abschnitt der Leibkette. */
  const zahl = { schwanz: schwanzSchnitte.length + 1, rumpf: rumpfSchnitte.length + 1, hals: halsSchnitte.length + 1 };
  /** Rumpfteil (Index in der Leibkette), zu dem eine Körper-Stützstelle gehört; Hüfte und Schulter zählen zum Rumpf. */
  const leibTeilVon = (index: number): number => {
    const i = Math.max(iH, Math.min(iS, index));
    for (let k = zahl.schwanz; k < zahl.schwanz + zahl.rumpf - 1; k++) if (i < grenzen[k + 1]!) return k;
    return zahl.schwanz + zahl.rumpf - 1;
  };
  const leibEbene = ebene('leib', befehle.filter((b) => istLeib(b.name)));
  // Hals- und Schwanzteile ohne den Brustkorb des Skeletts: Ihre Laschen reichen in den Rumpf, und gedreht stünden dort
  // sonst Rippen als helle Sicheln neben dem Rumpf
  const leibOhneRippen = befehle.some((b) => b.name === RIPPEN_BEFEHL)
    ? ebene('leib-ohne-rippen', befehle.filter((b) => istLeib(b.name) && b.name !== RIPPEN_BEFEHL))
    : leibEbene;
  const laschenAnteil = optionen.skelett ? LASCHE_ANTEIL.skelett : LASCHE_ANTEIL.fleisch;
  /** Index, der vom Gelenk i aus um den Laschenanteil des Leibdurchmessers weiter liegt (Lasche). */
  const lasche = (i: number, richtung: 1 | -1): number => {
    const ziel = (rO[i]! + rU[i]!) * laschenAnteil;
    let j = i;
    while (j + richtung > 0 && j + richtung < n - 1 && Math.abs(s[j]! - s[i]!) < ziel) j += richtung;
    return j;
  };
  /** Gezeichneter Umriss der Leibröhre: halbe Höhe oben und unten je Stützstelle, mit Rand. */
  const randOben = rO.map((r) => r * 1.04 + 2 * st), randUnten = rU.map((r) => r * 1.1 + 2 * st);
  /** Streifen der Leibröhre von Stelle a0 bis a1 (oben und unten mit Rand, höchstens `halb` von der Mitte). */
  const streifen = (a0: number, a1: number, halb = Infinity): Form => {
    const rand: Punkt[] = [];
    for (let i = a0; i <= a1; i++) {
      const h = Math.min(halb, randOben[i]!);
      rand.push([K.mitte[i]![0] + K.norm[i]![0] * h, K.mitte[i]![1] + K.norm[i]![1] * h]);
    }
    for (let i = a1; i >= a0; i--) {
      const h = Math.min(halb, randUnten[i]!);
      rand.push([K.mitte[i]![0] - K.norm[i]![0] * h, K.mitte[i]![1] - K.norm[i]![1] * h]);
    }
    return vieleck(rand);
  };
  // Stelle der Leibröhre am Kopfgelenk: Bis hierher reicht das letzte Halsteil, dahinter liegt das Halsende unter dem Kopf
  const iKopf = Math.max(grenzen[grenzen.length - 2]! + 1, iGelenk);
  // Rundes Ende am Kopfgelenk, so hoch wie der gezeichnete Hals dort: Dreht sich der Kopf gegen den Hals, bleibt die Scheibe
  // um das Gelenk liegen; weder steht eine Ecke über den Kopf hinaus, noch klafft eine Lücke.
  const gelenkKreis = (): Form => gelenk
    ? kreis(gelenk.p, gelenk.radius + 2 * st)
    : kreis(K.mitte[iKopf]!, Math.min(rO[iKopf]! * 1.04, rU[iKopf]! * 1.1) + 2 * st);
  const schwanzKappe = kreis(K.mitte[0]!, rO[0]! * 1.6 + 2 * st);
  const leib: number[] = [];
  for (let k = 0; k + 1 < grenzen.length; k++) {
    const i0 = grenzen[k]!, i1 = grenzen[k + 1]!;
    const erstes = k === 0, letztes = k + 2 === grenzen.length;
    const a0 = erstes ? 0 : lasche(i0, -1), a1 = letztes ? iKopf : lasche(i1, 1);
    const formen: Form[] = [streifen(a0, a1)];
    if (erstes) formen.push(schwanzKappe);
    if (letztes) formen.push(gelenkKreis());
    const imRumpf = k >= zahl.schwanz && k < zahl.schwanz + zahl.rumpf;
    leib.push(neu(`leib${k}`, 'leib', false, imRumpf ? leibEbene : leibOhneRippen, formen, K.mitte[i0]!, 0));
  }
  // Leibhaut: der ganze Leib bis zum Kopfgelenk in einem Stück (Umriss wie die Leibteile zusammen)
  const kopfKappe = gelenkKreis();
  const haut: Leibhaut = {
    formen: [streifen(0, iKopf), schwanzKappe, kopfKappe], ende: iKopf, oben: randOben, unten: randUnten, gewichte: [],
    kappen: [schwanzKappe.art === 'kreis' ? schwanzKappe.radius : 0, kopfKappe.art === 'kreis' ? kopfKappe.radius : 0],
  };
  // Wurzel: das Rumpfstück in der Mitte zwischen Hüfte und Schulter
  const iMitte = Math.round((iH + iS) / 2);
  const wurzel = leibTeilVon(iMitte);
  // Gelenke: Schwanzteile drehen sich um ihre Grenze zum Rumpf hin, Halsteile um ihre Grenze vom Rumpf her
  leib.forEach((ti, k) => {
    const t = teile[ti]!;
    if (k < wurzel) t.gelenk = K.mitte[grenzen[k + 1]!]!;
    else if (k > wurzel) t.gelenk = K.mitte[grenzen[k]!]!;
    else t.gelenk = K.mitte[iMitte]!;
    const g = k < wurzel ? grenzen[k + 1]! : grenzen[k]!;
    // Klammern wachsen mit dem Leib, aber nicht beliebig: am dicken Lindwurm wirkten sie sonst wie Kugeln
    t.klammer = k === wurzel ? 0 : Math.min(3 * st, Math.max(1.6 * st, (rO[g]! + rU[g]!) * 0.09));
  });

  // ---------------------------------------------------------------- Rückenkamm und Schwanzspitze: hinter den Leib geklebt
  const kamm = kammTeile(geo, befehle, grenzen, optionen.skelett ?? false);
  const kammStellen = [...kamm].map(([k, x]) => ({
    teil: neu(`ruecken${k}`, 'ruecken', false, ebene(`ruecken${k}`, x.befehle), null, x.fuss ?? teile[leib[k]!]!.gelenk, 0),
    stelle: x.fuss ? x.stelle : -1, glied: x.fuss ? -1 : leib[k]!, ...kammHub(geo, x.befehle),
  }));
  const spitzenBefehle = befehle.filter((b) => b.name === 'schwanzspitze');
  const spitze = geo.spitze && befehlsGrenzen(spitzenBefehle)
    ? neu('spitze', 'leib', false, ebene('spitze', spitzenBefehle), null, geo.spitze.p, geo.spitze.typ === 'quaste' ? Math.max(1.4 * st, rO[0]! * 0.5) : 0)
    : -1;

  // ---------------------------------------------------------------- Halsende unter dem Kopf (fest am Kopf)
  // Hals von hinten: nur das Stück hinter dem Gelenk (in Kopfrichtung, im Umriss des Kopfes). Ein Stück Hals davor drehte
  // sich mit dem Kopf und stünde dann neben bzw. über ihm.
  const halsende = gelenk
    ? neu('halsende', 'leib', false, ebene('halsende', befehle.filter((b) => b.name === HALSENDE_BEFEHL)), null, kopfGelenk, 0)
    : neu('halsende', 'leib', false, leibOhneRippen,
      [streifen(lasche(iKopf, -1), n - 1), kreis(K.mitte[n - 1]!, rO[n - 1]! * 1.2)], kopfGelenk, 0);

  // ---------------------------------------------------------------- Kopf (mit Hörnern, Kamm, Barthaaren)
  const kopf = neu('kopf', 'kopf', false, ebene('kopf', befehle.filter((b) => istKopf(b.name))), null, kopfGelenk, Math.max(1.8 * st, geo.kopf.hoehe * 0.06));
  const kopfZu = befehle.filter((b) => istKopf(b.name)).map(augenZu);
  const kiefer = kieferBauen(a, plan, ebenen.kopf!, kopfZu, (schichten) =>
    neu('kiefer', 'kopf', false, ebene('kiefer', schichten.unterkiefer), null, plan.kiefer!.drehpunkt, 0));

  // ---------------------------------------------------------------- Beine
  const beine: BeinGlieder[] = [];
  const beinBauen = (b: Bein, i: number): void => {
    const seite = b.fern ? 'fern' : 'nah';
    const eb = ebene(`bein-${seite}${i}`, befehle.filter((x) => x.name.startsWith(`bein-${seite}${i}`)));
    const d = Math.max(0.5 * st, b.dicke);
    const nn = K.norm[b.ankerIndex] ?? [0, 1];
    const ansatz: Punkt = [b.anker[0] + nn[0] * d * 0.7, b.anker[1] + nn[1] * d * 0.7];
    const dick = b.kette === 'vogel' ? 1.75 : b.vorne ? 1.3 : 1.6;
    // Skelett: der Gelenkkopf des Oberschenkels ragt über den Ansatz hinaus und gehört ganz zum oberen Teil
    const kopf = optionen.skelett ? skelettGelenkkopf(b, st) : null;
    const schenkel: Kapsel = { art: 'kapsel', a: ansatz, b: b.knie, ra: d * dick, rb: d * 0.82 };
    const unterschenkel: Kapsel = { art: 'kapsel', a: b.knie, b: b.knoechel, ra: d * 0.82, rb: d * 0.6 };
    const obenFormen = [schenkel, ...(kopf ? [kapsel(kopf.a, kopf.b, kopf.ra, kopf.rb)] : [])];
    const oben = neu(`bein-${seite}${i}-oben`, 'bein', b.fern, eb, obenFormen, b.anker, Math.max(1.6 * st, d * 0.22));
    const unten = neu(`bein-${seite}${i}-unten`, 'bein', b.fern, eb, [unterschenkel], b.knie, Math.max(1.3 * st, d * 0.16));
    const fussFormen: Form[] = [
      kapsel(b.knoechel, b.zehe, d * 0.6, b.zehR * 1.7), kapsel(b.zehe, b.fuss, b.zehR * 1.7, b.zehR * 1.6),
      ...b.krallen.map((k) => vieleck(k, 2.2 * st)),
    ];
    const fuss = neu(`bein-${seite}${i}-fuss`, 'bein', b.fern, eb, fussFormen, b.knoechel, Math.max(1.1 * st, d * 0.13));
    // Becken bzw. Schulterblatt (Skelett) ganz als ein Teil, das mit seinem Leibteil geht
    const guertelBefehle = befehle.filter((x) => x.name.startsWith(`guertel-${seite}${i}-`));
    const guertel = befehlsGrenzen(guertelBefehle)
      ? neu(`guertel-${seite}${i}`, 'bein', b.fern, ebene(`guertel-${seite}${i}`, guertelBefehle), null, b.anker, 0)
      : -1;
    const haut = optionen.skelett ? null : beinhaut(schenkel, unterschenkel, b.zehe, { oben, unten, fuss }, st);
    beine.push({ bein: b, guertel, oben, unten, fuss, eltern: leibTeilVon(b.ankerIndex), haut });
  };

  // ---------------------------------------------------------------- Flügel
  const fluegel: FluegelGlieder[] = [];
  const fluegelBauen = (f: Fluegel): void => {
    const name = fluegelName(f);
    const eb = ebene(name, befehle.filter((x) => x.name.startsWith(`${name}-`)));
    const eltern = leibTeilVon(iS);
    const k = Math.max(1e-3, f.spannweite) / 200;
    const klammer = Math.max(1.8 * st, 3 * k);
    const aussen = f.felder.filter((fe) => !fe.innen), innenFeld = f.felder.find((fe) => fe.innen);
    if ((f.art !== 'zeigen' && f.art !== 'schlag') || aussen.length === 0 || !innenFeld) {
      fluegel.push({ fluegel: f, innen: neu(name, 'fluegel', f.fern, eb, null, f.R, klammer), hand: -1, eltern, schliessen: 1, haut: null });
      return;
    }
    const fingerSpur = (von: Punkt, bis: Punkt, schritte = 6): Punkt[] => {
      const aus: Punkt[] = [];
      for (let i = 1; i < schritte; i++) aus.push(fingerPunkt(von, bis, i / schritte));
      return aus;
    };
    const fingerKapseln = (kn: Knochen, rVon: number, rBis: number, schritte = 4): Form[] => {
      const aus: Form[] = [];
      for (let i = 0; i < schritte; i++) {
        const u0 = i / schritte, u1 = (i + 1) / schritte;
        aus.push(kapsel(
          fingerPunkt(kn.von, kn.bis, u0),
          fingerPunkt(kn.von, kn.bis, u1),
          rVon + (rBis - rVon) * u0,
          rVon + (rBis - rVon) * u1,
        ));
      }
      return aus;
    };
    const feldVieleck = (rand: readonly Punkt[], aufblasen: number): Form =>
      vieleck([f.W, ...fingerSpur(f.W, rand[0]!), ...rand, ...fingerSpur(f.W, rand[rand.length - 1]!).reverse()], aufblasen);
    const letztes = aussen[aussen.length - 1]!;
    const innenFormen: Form[] = [
      vieleck([f.R, f.E, f.W, ...fingerSpur(f.W, innenFeld.rand[0]!), ...innenFeld.rand], 2.5 * st),
      // Lasche unter der Hand: das angrenzende Feld liegt doppelt, damit beim Öffnen keine Lücke entsteht
      feldVieleck(letztes.rand, 1 * st),
      kapsel(f.R, f.E, 13 * k, 7.5 * k), kapsel(f.E, f.W, 7.5 * k, 6 * k),
    ];
    const handFormen: Form[] = [
      ...aussen.map((fe) => feldVieleck(fe.rand, 2.2 * st)),
      ...f.knochen.slice(2).flatMap((kn) => fingerKapseln(kn, kn.rVon * 2.6, kn.rBis * 2.6 + 1.5 * st)),
      vieleck(f.daumen, 3 * st), kreis(f.W, 6.5 * k),
    ];
    const innen = neu(`${name}-innen`, 'fluegel', f.fern, eb, innenFormen, f.R, klammer);
    const hand = neu(`${name}-hand`, 'fluegel', f.fern, eb, handFormen, f.W, klammer * 0.8);
    // Schließen: die Hand dreht sich um W zum hinteren Hautansatz B hin
    const m = f.F[Math.floor(f.F.length / 2)] ?? f.F[0]!;
    const kreuz = (m[0] - f.W[0]) * (f.B[1] - f.W[1]) - (m[1] - f.W[1]) * (f.B[0] - f.W[0]);
    const haut = optionen.skelett ? null : fluegelhaut(f, innenFormen, leib[eltern]!, innen);
    fluegel.push({ fluegel: f, innen, hand, eltern, schliessen: kreuz >= 0 ? 1 : -1, haut });
  };

  alleFluegel(geo).filter((f) => f.fern).forEach(fluegelBauen);
  geo.beine.fern.forEach(beinBauen);
  geo.beine.nah.forEach(beinBauen);
  alleFluegel(geo).filter((f) => !f.fern).forEach(fluegelBauen);

  // ---------------------------------------------------------------- Zeichenreihenfolge
  const reihenfolge: number[] = [];
  const fluegelTeile = (r: FluegelGlieder[]): void => r.forEach((f) => { reihenfolge.push(f.innen); if (f.hand >= 0) reihenfolge.push(f.hand); });
  fluegelTeile(fluegel.filter((f) => f.fluegel.fern));
  const beinTeile = (b: BeinGlieder): void => {
    if (b.guertel >= 0) reihenfolge.push(b.guertel);
    reihenfolge.push(b.oben, b.unten, b.fuss);
  };
  beine.filter((b) => b.bein.fern).forEach(beinTeile);
  kammStellen.forEach((x) => reihenfolge.push(x.teil));
  if (spitze >= 0) reihenfolge.push(spitze);
  reihenfolge.push(halsende, ...leib);
  beine.filter((b) => !b.bein.fern).forEach(beinTeile);
  reihenfolge.push(kopf);
  fluegelTeile(fluegel.filter((f) => !f.fluegel.fern));

  const schnauze = geo.kopf.umriss.reduce((m, p) => (p[0] > m[0] ? p : m), geo.kopf.umriss[0] ?? geo.kopf.basis);
  const stelleTeil = K.mitte.map((_, i) => {
    if (gelenk && i > iKopf) return halsende;
    let k = 0;
    while (k + 2 < grenzen.length && i >= grenzen[k + 1]!) k++;
    return leib[k]!;
  });
  let bauchTief = Infinity;
  for (let i = iH; i <= iS; i++) bauchTief = Math.min(bauchTief, K.mitte[i]![1] - rU[i]!);

  // Haut: Gewichte je Stützstelle; der Kamm folgt ihnen an seinem Fuß (am Skelett starr seinem Leibglied)
  const geoK = { ...geo, koerper: K };
  haut.gewichte = optionen.skelett ? starreGewichte(stelleTeil, iKopf) : hautGewichte({ geo: geoK, stelleTeil, leib, kopf, teile, haut });
  const anhang: Gliederfigur['anhang'] = kammStellen.map(({ teil, stelle, glied, oben, hub }) => ({
    teil, oben, hub, gewicht: glied >= 0 ? { teil: glied, nachbar: glied, w: 0 } : haut.gewichte[Math.min(stelle, iKopf)]!,
  }));

  return {
    aussehen: a, skelett: optionen.skelett ?? false, haltung, schlagRuhe: haltung === 'fliegend' && geo.fluegel ? fluegelSchlag(0, a.fluegelHebung).hebung : null, geo: geoK, plan, ebenen, kopfZu, teile, reihenfolge, leib, wurzel, halsTeile: zahl.hals, schwanzTeile: zahl.schwanz,
    anhang, spitze, kopf, halsende, kiefer, beine, fluegel, schnauze, bauchTief, rahmen, stelleTeil, haut, baender: bandAnker(K, iH, iS, rO, rU),
  };
}

/**
 * Befehle des Rückenkamms als Teile (Reihenfolge wie im Plan, vom Schwanz zum Kopf; vordere Elemente liegen oben). Mit
 * Haut ist jedes Element ein Teil mit seinem Fuß (Ansatz und Stützstelle); am Skelett ein Teil je Leibglied ohne Fuß.
 */
function kammTeile(
  geo: Geometrie, befehle: readonly Befehl[], grenzen: readonly number[], skelett: boolean,
): Map<number, { befehle: Befehl[]; fuss: Punkt | null; stelle: number }> {
  const kamm = new Map<number, { befehle: Befehl[]; fuss: Punkt | null; stelle: number }>();
  for (const b of befehle) {
    if (!istRuecken(b.name)) continue;
    const nr = Number(/\d+$/.exec(b.name)![0]), r = geo.ruecken[nr];
    if (!r) continue;
    let k = 0;
    while (k + 2 < grenzen.length && r.index >= grenzen[k + 1]!) k++;
    const schluessel = skelett ? k : nr;
    const x = kamm.get(schluessel) ?? { befehle: [], fuss: skelett ? null : r.basis, stelle: r.index };
    x.befehle.push(b);
    kamm.set(schluessel, x);
  }
  for (const [k, x] of kamm) if (!befehlsGrenzen(x.befehle)) kamm.delete(k);
  return new Map([...kamm].sort((a, b) => a[0] - b[0]));
}

/** Richtung und Strecke, um die sich ein Kammteil beim Sträuben abhebt: Mittel der Normalen, ein gutes Drittel der Höhe. */
function kammHub(geo: Geometrie, befehle: readonly Befehl[]): { oben: Punkt; hub: number } {
  let nx = 0, ny = 0, h = 0;
  for (const b of befehle) {
    const r = geo.ruecken[Number(/\d+$/.exec(b.name)![0])];
    if (!r) continue;
    nx += r.n[0];
    ny += r.n[1];
    h = Math.max(h, r.h);
  }
  const l = Math.hypot(nx, ny) || 1;
  return { oben: [nx / l, ny / l], hub: h * 0.5 };
}

/** Schichten des Kopfes für das Kiefergelenk; `glied` legt den Unterkiefer als Glied an und gibt seinen Index. */
function kieferBauen(
  a: Aussehen, plan: Zeichenplan, kopfEbene: Befehl[], kopfZu: Befehl[], glied: (schichten: Record<KopfSchicht, Befehl[]>) => number,
): KieferGlieder | null {
  const i = kopfEbene.findIndex((b) => b.name === STUECKE.oberkopf.befehl);
  const ganz = kopfEbene[i], ganzZu = kopfZu.find((b) => b.name === STUECKE.oberkopf.befehl);
  if (!plan.kiefer || !ganz || !ganzZu) return null;
  const stuecke = stueckeInRuhe(ganz.netz, ganz.material, a.zaehne);
  const von = (s: KopfStueck): Befehl[] => stuecke.filter((x) => x.stueck === s).map((x) => ({ name: x.name, netz: x.netz, material: x.material }));
  const zu = stueckeInRuhe(ganzZu.netz, ganzZu.material, a.zaehne).find((x) => x.stueck === 'oberkopf')!;
  const schichten: Record<KopfSchicht, Befehl[]> = {
    hinten: kopfEbene.slice(0, i), 'maul-oben': von('maul-oben'), 'maul-unten': von('maul-unten'), kehle: von('kehle'),
    unterkiefer: von('unterkiefer'), oberkopf: von('oberkopf'), 'oberkopf-zu': [{ name: zu.name, netz: zu.netz, material: zu.material }],
    vorn: kopfEbene.slice(i + 1),
  };
  return { teil: glied(schichten), lage: plan.kiefer, schichten };
}
