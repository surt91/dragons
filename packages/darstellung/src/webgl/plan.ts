/**
 * Zeichenplan: legt aus `Aussehen` + `Geometrie` alle bemalten Teile als Netze mit Material an.
 * Reine Funktion ohne GL und ohne DOM – der Renderer führt den Plan nur noch aus. Dadurch
 * lässt sich der gesamte Aufbau in Node testen.
 *
 * Alle sichtbaren Flächen stammen aus der einheitlichen Teilebibliothek (werkzeuge/teile):
 * Köpfe per Gitterverformung, Körper/Gliedmaßen/Hörner als Textur entlang der Kurve, Flughaut je
 * Feld, alles Übrige als Sprites. Prozedural sind nur noch Schatten und die Hinterkante der Flughaut.
 *
 * Reihenfolge (hinten → vorne): Bodenschatten, ferne Seite (Flügel, Horn, Beine),
 * Rückenkamm und Schwanzspitze, Körperstreifen, nahe Beine, Kammstacheln, Kopf, Wangenstacheln,
 * Barthaare, nahes Horn, naher Flügel. Der Kopf ist auf Wunsch in Stücke geteilt (Kiefergelenk, kiefer.ts).
 */
import type { Aussehen, EiMuster, Hsl, KopfTyp, MusterTyp, Pose } from '@drachen/kern';
import { flach, rampe, type Rampe } from '../farbe.ts';
import { alleFluegel, bauen, tuerSchnitt } from '../geometrie/bauen.ts';
import { fluegelName } from '../geometrie/fluegel.ts';
import type { BauOptionen, BoxtuerVariante } from '../geometrie/haltung.ts';
import { bogenlaengen, type Kontrollpunkt, punktBeiLaenge, roehre } from '../geometrie/kurven.ts';
import type { Bein, Bodenkontakt, Fluegel, Geometrie, Horn, Rechteck } from '../geometrie/typen.ts';
import { type Punkt, drehe, laenge, lerp, mal, minus, normiert, plus, senkrecht, skalar, winkelVon } from '../geometrie/vektor.ts';
import { type KopfMeta, type KopfName, TEILE, type TeilName, type UV } from '../teile/manifest.ts';
import { flankenHoehe, type Material, schuppenFuer } from './material.ts';
import {
  FALTE_BEFEHL, type KieferLage, type KopfBild, STUECKE, dreheUmPunkt, falteBefehl, kieferLage, kieferMax, kopfStuecke, stueckVonBefehl,
} from './kiefer.ts';
import { faecher, feld, gitter, linie, type Netz, netzGrenzen, seil } from './netz.ts';

export interface Befehl {
  name: string;
  netz: Netz;
  material: Material;
  /** Gehört nicht zur Figur (Bodenschatten) – zählt nicht für die Bildgrenzen. */
  schatten?: boolean;
}

/**
 * Woher die Mustertextur kommt: Turing-Muster der Drachenhaut (Typ, Seed, Welt-Einheiten pro Musterpixel)
 * bzw. Zeichnung der Eischale (Typ, Seed, Seitenverhältnis des Eis).
 */
export type MusterQuelle =
  | { art: 'turing'; typ: MusterTyp; seed: number; zelle: number }
  | { art: 'ei'; typ: EiMuster; seed: number; form: number };

export interface Zeichenplan {
  befehle: Befehl[];
  /** Grenzen aller Figurenteile in Welt-Einheiten (y nach oben), inkl. Boden bei y = 0. */
  bbox: Rechteck;
  schwebt: boolean;
  muster: MusterQuelle;
  /** Haltung (Eier: 'stehend'). */
  pose: Pose;
  /** Bodenkontakt (Welt); der Boden liegt bei y = 0. */
  boden: Bodenkontakt;
  /** Fester Bezugspunkt (Rumpfmitte in Ruhelage bzw. Eimitte), gleich für alle Phasen einer Bewegung. */
  anker: Punkt;
  /** Augenmitte des gemalten Kopfes (Welt); bei Eiern null. */
  auge: Punkt | null;
  /** Kopf und oberer Hals (Welt) für den Porträt-Ausschnitt; bei Eiern null. */
  portraet: Rechteck | null;
  /** Tiefste Stelle des gemalten Kopfes (Welt-y); bei Eiern null. */
  kopfTief: number | null;
  /**
   * Boxtür-Pose: wo die Mittellinie des Halses die Türkante (y = 0) kreuzt und wie weit der gezeichnete Hals dort reicht
   * (Welt-x); sonst null.
   */
  tuer: { x: number; von: number; bis: number } | null;
  /** Kiefergelenk des gemalten Kopfes in Ruhelage (Welt); bei Eiern null. */
  kiefer: KieferLage | null;
}

/** Optionen des Zeichenplans: Haltung und Phase (siehe `bauen`) oder eine fertige Geometrie. */
export interface PlanOptionen extends BauOptionen {
  /** Fertige Geometrie (überschreibt Pose und Phase). */
  geometrie?: Geometrie;
  /**
   * Kiefer um diesen Winkel (rad, 0 bis zum größten Winkel der Kopfform) geöffnet; der Kopf wird dann in Stücken
   * gezeichnet. Ohne Angabe ist er ein Stück (geschlossen).
   */
  kieferWinkel?: number;
  /** Nur 'boxtuer': Bild der Kaubewegung (Index in `BOXTUER_MAUL[variante]`, Standard 0 = das Standbild). */
  kauStufe?: number;
}

const klemme = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : lo));
const glatt01 = (x: number): number => {
  const t = klemme(x, 0, 1);
  return t * t * (3 - 2 * t);
};
/** Helligkeit einer Farbe ändern, Rest übernehmen. */
const hell = (c: Hsl, l: number): Hsl => ({ h: c.h, s: c.s, l: klemme(l, 0, 1) });

/** Ferne Körperseite: Helligkeitsfaktor. */
const FERN = 0.6;
/** Ansatz von hinten: der Hals endet so weit (in Bildhöhen) über dem Stumpfbeginn unter dem Hinterkopf. */
const KOPF_ANKER_HINTEN = 0.26;

/** Kopfvorlage je Kopftyp. */
export const KOPF_TEIL: Readonly<Record<KopfTyp, KopfName>> = {
  kraeftig: 'kopf-kraeftig',
  schlank: 'kopf-schlank',
  funke: 'kopf-funke',
  wurm: 'kopf-wurm',
  himmel: 'kopf-himmel',
};

/** Sprite je Schwanzspitze, dazu die Länge der eigentlichen Spitze relativ zu `spitzenGroesse`. */
const SPITZEN_TEIL = {
  spaten: { teil: 'spaten', laenge: 1.0 },
  stachel: { teil: 'giftstachel', laenge: 1.05 },
  keule: { teil: 'keule', laenge: 1.9 },
  quaste: { teil: 'quaste', laenge: 1.35 },
} as const;

// ---------------------------------------------------------------- Sprites

/** Achsen eines Sprites: ex = Bild-x, ey = Bild-oben (gespiegelt = andere Händigkeit). */
function achsen(ey: Punkt, gespiegelt = false): { ex: Punkt; ey: Punkt } {
  const e = normiert(ey);
  return { ex: gespiegelt ? senkrecht(e) : [e[1], -e[0]], ey: e };
}

function sprite(
  anker: Punkt,
  ax: { ex: Punkt; ey: Punkt },
  breiteW: number,
  hoeheW: number,
  ankerUV: UV,
  unterteilung = 2,
): Netz {
  const abb = (u: number, v: number): Punkt =>
    plus(anker, plus(mal(ax.ex, (u - ankerUV[0]) * breiteW), mal(ax.ey, (ankerUV[1] - v) * hoeheW)));
  return gitter(abb, unterteilung, unterteilung);
}

/**
 * Sprite per Ähnlichkeitsabbildung zweier Bildpunkte auf zwei Weltpunkte (Drehung + Skalierung,
 * optional gespiegelt). `skala` vergrößert das Bild um den ersten Punkt.
 */
function spriteZwei(teil: TeilName, uvA: UV, uvB: UV, weltA: Punkt, weltB: Punkt, gespiegelt = false, skala = 1, unterteilung = 2): Netz {
  const { breite: W, hoehe: H } = TEILE[teil];
  const bild = (uv: UV): Punkt => [uv[0] * W, (gespiegelt ? 1 : -1) * uv[1] * H];
  const a = bild(uvA), b = bild(uvB);
  const lb = Math.max(1e-6, laenge(minus(b, a)));
  const s = (laenge(minus(weltB, weltA)) / lb) * skala;
  const w = winkelVon(minus(weltB, weltA)) - winkelVon(minus(b, a));
  return gitter((u, v) => plus(weltA, mal(drehe(minus(bild([u, v]), a), w), s)), unterteilung, unterteilung);
}

// ---------------------------------------------------------------- Plan

const istGeometrie = (x: PlanOptionen | Geometrie): x is Geometrie => 'koerper' in x && 'kopf' in x;

/**
 * Zeichenplan eines Drachen. Zweites Argument: Optionen (Pose, Phase …) oder – wie bisher – eine fertige Geometrie.
 *
 * Für 'fressend' und 'schlafend' sucht `bauen()` die Halshaltung, bei der der Kopf den Boden bzw. die
 * Vorderpfoten berührt; danach gleicht ein zweiter Durchgang den Unterschied zwischen dem prozeduralen
 * und dem gemalten Kopf aus.
 */
export function zeichenplan(a: Aussehen, optionen: PlanOptionen | Geometrie = {}): Zeichenplan {
  const o: PlanOptionen = istGeometrie(optionen) ? { geometrie: optionen } : optionen;
  const kiefer = o.kieferWinkel ?? boxtuerKiefer(a, o);
  if (o.geometrie) return planAus(a, o.geometrie, kiefer);
  let geo = bauen(a, o);
  let plan = planAus(a, geo, kiefer);
  let korrektur = o.kopfKorrektur ?? 0;
  for (let k = 0; k < 3 && geo.kopfZiel !== null && plan.kopfTief !== null; k++) {
    const abweichung = geo.kopfZiel - plan.kopfTief;
    if (Math.abs(abweichung) < 0.3 * geo.statur) break;
    korrektur += abweichung;
    geo = bauen(a, { ...o, kopfKorrektur: korrektur });
    plan = planAus(a, geo, kiefer);
  }
  // Boxtür (dösen, fressen): das Auge bleibt über der Türkante – ein großer, gedrungener Kopf tauchte sonst ganz ab
  // Jungtiere (Türhöhe der Erwachsenen vorgegeben) schauen gerade so über die Tür: Auge und Stirn bleiben sichtbar.
  const jung = o.tuerHoehe !== undefined;
  if (geo.pose === 'boxtuer' && (geo.kopfZiel !== null || jung)) {
    // fressend hängt der Kopf zum Trog, dessen Rand über die Tür ragt: dort braucht ein Jungtier mehr Höhe
    const frei = Math.max(3 * geo.statur, a.kopfHoehe * (!jung ? 0.12 : o.variante === 'fressen' ? 0.45 : 0.3));
    const k0 = korrektur;
    for (let k = 0; k < 3 && geo.kopfZiel !== null && plan.auge && plan.auge[1] < frei; k++) {
      korrektur += frei - plan.auge[1];
      geo = bauen(a, { ...o, kopfKorrektur: korrektur });
      plan = planAus(a, geo, kiefer);
    }
    // Reicht der Hals dafür nicht (Jungtier hinter der Tür der Erwachsenen), steht der Drache höher: Die Türkante
    // sinkt, bis das Kinn wie gewollt auf der Tür liegt bzw. die Schnauze im Trog und das Auge darüber.
    // Beim Dösen gehört dazu, dass das Kinn auf der Tür liegt (sonst wäre der halbe Kopf abgeschnitten).
    const fehlt = (): number => Math.max(
      plan.auge ? frei - plan.auge[1] : 0,
      jung && o.variante === 'doesen' && geo.kopfZiel !== null && plan.kopfTief !== null ? geo.kopfZiel - 0.5 * geo.statur - plan.kopfTief : 0,
    );
    let senkung = 0;
    for (let k = 0; k < 4 && fehlt() > 0; k++) {
      senkung += fehlt() + (k === 0 ? 0 : 0.5 * geo.statur);
      geo = bauen(a, { ...o, kopfKorrektur: k0, tuerSenkung: (o.tuerSenkung ?? 0) + senkung });
      plan = planAus(a, geo, kiefer);
    }
  }
  return plan;
}

/**
 * Öffnung des Mauls an der Boxtür je Variante (Anteil des größten Winkels), je Bild der Kaubewegung (`kauStufe`): Beim
 * Fressen kaut der Drache (das erste Bild ist das Standbild, die App spielt die Stufen hin und zurück ab); wach und
 * dösend bleibt das Maul zu.
 */
export const BOXTUER_MAUL = {
  wach: [0], doesen: [0], fressen: [0.5, 0.36, 0.2, 0.06],
} as const satisfies Record<BoxtuerVariante, readonly number[]>;
/** Dauer eines Bildes der Kaubewegung an der Boxtür (Sekunden). */
export const KAU_TAKT = 0.11;

/** Kieferwinkel der Boxtür-Pose (undefined: Kopf ganz, Maul zu). */
function boxtuerKiefer(a: Aussehen, o: PlanOptionen): number | undefined {
  if (o.pose !== 'boxtuer') return undefined;
  const stufen: readonly number[] = BOXTUER_MAUL[o.variante ?? 'wach'];
  const anteil = stufen[Math.max(0, Math.min(stufen.length - 1, Math.round(o.kauStufe ?? 0)))] ?? 0;
  return anteil > 0 ? anteil * kieferMax(KOPF_TEIL[a.kopfTyp]) : undefined;
}

function planAus(a: Aussehen, geo: Geometrie, kieferWinkel?: number): Zeichenplan {
  const st = geo.statur;
  const befehle: Befehl[] = [];
  // Boxtür: alles unter der Türkante (y = 0) wird scharf abgeschnitten
  const tuer = geo.pose === 'boxtuer';
  const schnitt = [0, -1, -0.6 * st, 0] as const;
  const neu = (name: string, netz: Netz, material: Material, schatten = false): void => {
    if (netz.idx.length === 0) return;
    befehle.push({ name, netz, material: tuer && !schatten ? { ...material, fadeEbene: schnitt } : material, schatten });
  };

  // --- Farben (Gradient-Maps)
  const haut = rampe(a.farbe);
  const bauchR = rampe(a.bauch, 0.6);
  const musterR = rampe(hell(a.muster.farbe, Math.max(0.12, a.muster.farbe.l)), 0.25);
  const hornR = rampe(a.horn, 0.6);
  const membranR = rampe(a.haut, 0.5);
  const knochenR = rampe(hell(a.farbe, a.farbe.l * 0.8), 0.45);
  const stachelR = rampe(hell(a.farbe, a.farbe.l * 0.75), 0.4);
  const plattenR = rampe(hell(a.farbe, a.farbe.l * 0.85), 0.5);
  const krallenR = rampe({ h: a.horn.h, s: a.horn.s * 0.8, l: Math.min(0.32, a.horn.l * 0.6) }, 0.5);
  const maehneHsl: Hsl = a.maehne ?? { h: a.haut.h, s: a.haut.s * 0.7, l: Math.min(0.92, a.haut.l + 0.15) };
  const maehneR = rampe(maehneHsl, 0.6);
  const musterStaerke = klemme(a.muster.kontrast * 1.4, 0, 1);
  const schillern = klemme(a.schillern, 0, 1);
  const musterStreckung: UV = a.muster.typ === 'streifen' ? [1, 2.2] : [1, 1];
  const muster = { musterRampe: musterR, muster: musterStaerke, musterStreckung };

  // --- Körperstreifen: fein für Vierbeiner, Wyvern und Himmelsdrache; gepanzert für den Wurm
  const koerperTeil: TeilName = a.bauplan === 'wurm' ? 'koerper-gepanzert' : 'koerper';
  const kInfo = TEILE[koerperTeil];
  const kMeta = kInfo.meta;
  const kAspekt = kInfo.breite / kInfo.hoehe;
  const schuppenK = schuppenFuer(kMeta, 'koerper', 1);
  const aspektKoerper = (kAspekt * schuppenK.bauchQ) / flankenHoehe(schuppenK);

  // --- Gliedmaßen: eigene Schuppentextur in fester Weltgröße, etwas feiner als am Rumpf
  const gMeta = TEILE.glied.meta;
  const schuppenG = schuppenFuer(gMeta, 'glied', 1);
  const gAspekt = TEILE.glied.breite / TEILE.glied.hoehe;

  const K = geo.koerper;
  const koerperRO = K.s.map((x) => x[2] * x[3] * 1.1);
  const koerperRU = K.s.map((x) => x[2] * x[4] * 1.04);
  const koerperBogen = bogenlaengen(K.mitte);
  const koerperLaenge = koerperBogen.at(-1) ?? 1;

  // Ohne Schwanzspitze läuft der Schwanz in eine runde Spitze aus. (Früher endete der Streifen stumpf und wurde nur
  // weich ausgeblendet – das ergab einen verwaschenen Stummel, am eingerollten Ende des Lindwurms gut sichtbar.)
  if (!geo.spitze && geo.pose !== 'boxtuer') {
    const lang = Math.max(4 * st, ((koerperRO[0] ?? 0) + (koerperRU[0] ?? 0)) * 2.6);
    for (let i = 0; i < K.mitte.length && koerperBogen[i]! < lang; i++) {
      const u = koerperBogen[i]! / lang;
      const f = Math.sqrt(1 - (1 - u) * (1 - u));
      koerperRO[i] = koerperRO[i]! * f;
      koerperRU[i] = koerperRU[i]! * f;
    }
  }

  // Halsende an den gemalten Hals anpassen: Ist der gemalte Hals schmaler als der Halsstreifen,
  // verjüngt sich der Streifen zum Kopf hin, damit er nicht hinter dem Kopf hervorsteht.
  const km = kopfMasse(a);
  // Mündet der Hals von hinten in den Kopf, läuft der Streifen bis unter den Kieferwinkel weiter und bildet die Kehle
  const lamHinten = geo.kopf.ansatz === 'hinten' ? Math.max(km.lamJ, (km.meta.kehle[0] - km.halsZeile(km.meta.halsAnfang).u) * km.k * 0.9) : 0;
  if (lamHinten > 0) {
    // Kehle: Unterseite zum Kopf hin bis zur Kieferlinie verbreitern – dort schneidet die Kopfabbildung den
    // gemalten Halsstumpf ab, und die Schnittkante liegt so immer über dem Streifen
    const unterKiefer = (km.meta.kehle[1] + 0.02 - (km.meta.halsAnfang - KOPF_ANKER_HINTEN)) * km.hoeheW;
    const lauf = lamHinten * 1.8;
    for (let i = 0; i < K.mitte.length; i++) {
      const vomEnde = koerperLaenge - koerperBogen[i]!;
      if (vomEnde >= lauf) continue;
      const w = glatt01(1 - vomEnde / lauf);
      koerperRU[i] = Math.max(koerperRU[i]!, koerperRU[i]! + (unterKiefer - koerperRU[i]!) * w);
    }
  }
  if (geo.kopf.ansatz === 'unten') {
    const ziel = km.halsHalbbreite;
    for (let i = 0; i < K.mitte.length; i++) {
      const vomEnde = koerperLaenge - koerperBogen[i]!;
      const w = 1 - glatt01((vomEnde - km.lamJ) / Math.max(1e-3, km.stumpf));
      const o = koerperRO[i]!, u = koerperRU[i]!;
      const halb = (o + u) / 2;
      if (w <= 0 || halb <= ziel) continue;
      const f = 1 + (ziel / halb - 1) * w;
      koerperRO[i] = o * f;
      koerperRU[i] = u * f;
    }
  }

  const Pk = kMeta.schuppen.v1 - kMeta.schuppen.v0;
  const reihenKoerper = flankenHoehe(schuppenK) / schuppenK.bauchQ / Math.max(1e-3, Pk);
  let rumpfDurchmesser = 0;
  for (let i = geo.index.huefte; i <= geo.index.schulter; i++) {
    rumpfDurchmesser = Math.max(rumpfDurchmesser, (koerperRO[i] ?? 0) + (koerperRU[i] ?? 0));
  }
  const Pg = Math.max(1e-3, gMeta.schuppen.v1 - gMeta.schuppen.v0);
  const zeileGlied = Math.max(0.5 * st, (rumpfDurchmesser / reihenKoerper) * 0.8);
  const kachelGlied = (gAspekt / Pg) * zeileGlied;

  // ============================================================ Bausteine

  /** Röhre aus Kontrollpunkten als geschuppter Streifen (Beine, Flügelarm). */
  const gliedNetz = (ctrl: Kontrollpunkt[], proSeg = 9, faktor = 1.12): Netz => {
    const roe = roehre(ctrl, proSeg);
    const r = roe.s.map((x) => x[2] * faktor);
    return seil(roe.mitte, roe.norm, r, r, { welt: { kachel: kachelGlied, zeile: zeileGlied }, quer: 4 });
  };

  const kralle = (basis: Punkt, spitze: Punkt, helligkeit: number, name: string, skala = 1.25): void => {
    if (laenge(minus(spitze, basis)) < 1e-3) return;
    const m = TEILE.kralle.meta;
    neu(name, spriteZwei('kralle', m.basis, m.spitze, basis, spitze, false, skala), {
      textur: 'kralle', haut: krallenR, hell: helligkeit, kontrast: 1.05,
    });
  };

  /** Stachel-Sprite mit Ansatz `basis`, Bild-oben entlang `oben`, Höhe `h`. */
  const stachel = (name: string, basis: Punkt, oben: Punkt, h: number, farbe: Rampe, extra: Partial<Material> = {}): void => {
    const info = TEILE.stachel;
    const ax = achsen(oben);
    // Bild-x zeigt zum Kopf (Spitze neigt sich nach hinten)
    if (skalar(ax.ex, [1, 0]) < 0 && extra.fadeQ === undefined) ax.ex = mal(ax.ex, -1);
    neu(name, sprite(basis, ax, h * (info.breite / info.hoehe), h, info.meta.basis, 3), {
      textur: 'stachel', haut: farbe, schillern: schillern * 0.5, ...extra,
    });
  };

  // ------------------------------------------------------------ Beine
  const beinZeichnen = (b: Bein, helligkeit: number, name: string): void => {
    const d = Math.max(0.5 * st, b.dicke);
    const n = K.norm[b.ankerIndex] ?? [0, 1];
    // eigenes Dickenprofil mit kräftigerem Oberschenkel; der Ansatz liegt tiefer im Körper
    const oben = plus(b.anker, mal(n, d * 0.7));
    const ctrl: Kontrollpunkt[] = b.kette === 'vogel'
      ? [
          // Vogelbein: muskulöser Oberschenkel bis zum Knie, schlanker Unterschenkel, dünner Lauf
          [...oben, d * 1.35, 1, 1],
          [...lerp(b.anker, b.knie, 0.3), d * 1.45, 1, 1],
          [...lerp(b.anker, b.knie, 0.75), d * 1.0, 1, 1],
          [...b.knie, d * 0.62, 1, 1],
          [...lerp(b.knie, b.knoechel, 0.5), d * 0.45, 1, 1],
          [...b.knoechel, d * 0.36, 1, 1],
          [...lerp(b.knoechel, b.zehe, 0.5), d * 0.3, 1, 1],
          [...b.zehe, b.zehR, 1, 1],
          [...b.fuss, b.zehR * 0.8, 1, 1],
        ]
      : b.vorne
      ? [
          [...oben, d * 1.0, 1, 1],
          [...lerp(b.anker, b.knie, 0.15), d * 1.02, 1, 1],
          [...lerp(b.anker, b.knie, 0.6), d * 0.78, 1, 1],
          [...b.knie, d * 0.52, 1, 1],
          [...b.knoechel, d * 0.36, 1, 1],
          [...b.zehe, b.zehR, 1, 1],
          [...b.fuss, b.zehR * 0.8, 1, 1],
        ]
      : [
          [...oben, d * 1.25, 1, 1],
          [...lerp(b.anker, b.knie, 0.2), d * 1.32, 1, 1],
          [...lerp(b.anker, b.knie, 0.62), d * 0.95, 1, 1],
          [...b.knie, d * 0.55, 1, 1],
          [...b.knoechel, d * 0.36, 1, 1],
          [...b.zehe, b.zehR, 1, 1],
          [...b.fuss, b.zehR * 0.8, 1, 1],
        ];
    if (!b.fern) {
      // weicher Kontaktschatten auf dem Körper rund um den Oberschenkel
      const mitte = lerp(b.anker, b.knie, 0.32);
      const t = normiert(minus(b.knie, b.anker));
      const rand: Punkt[] = [];
      for (let k = 0; k <= 32; k++) {
        const w = (k / 32) * Math.PI * 2;
        rand.push(plus(mitte, plus(mal(t, Math.cos(w) * d * 1.9), mal(senkrecht(t), Math.sin(w) * d * 1.75))));
      }
      neu(`${name}-schatten`, faecher(mitte, rand), {
        textur: null, haut: flach(hell(a.farbe, a.farbe.l * 0.45)), mischung: 'multiplizieren', deckung: 0.26, fadeQ: [1, 0.25],
      });
    }
    // Ansatz weich in den Körper überblenden: Halbebene entlang der Körperachse
    const ebeneD = skalar(b.anker, n);
    neu(name, gliedNetz(ctrl), {
      textur: 'glied', modus: 'glied', schuppen: schuppenG, haut, ...muster, hell: helligkeit, rundung: 0.8, schillern,
      fadeEbene: [n[0], n[1], ebeneD - d * 0.9, ebeneD + d * 0.35],
    });
    b.krallen.forEach((k, j) => {
      const basis = lerp(k[0]!, k[3] ?? k[0]!, 0.5);
      kralle(basis, k[2] ?? basis, helligkeit, `${name}-kralle${j}`);
    });
  };

  // ------------------------------------------------------------ Flügel
  const fluegelZeichnen = (f: Fluegel, helligkeit: number, name: string): void => {
    const S = Math.max(1e-3, f.spannweite);
    const k = S / 200;
    // 1. Flughaut je Feld, radial vom Handgelenk W. Jedes Feld bekommt einen Sektor der gemalten Haut
    //    zwischen zwei dicken Adern; benachbarte Felder teilen sich die Ader, die unter dem Finger liegt.
    const mm = TEILE.membran.meta;
    const ruecken = minus(f.R, f.B);
    const rueckenN = normiert(senkrecht(ruecken));
    const ansatz = Math.max(3 * st, a.rumpfDicke * 0.22);
    const zurHand = skalar(minus(f.W, f.B), rueckenN) >= 0 ? 1 : -1;
    f.felder.forEach((fe, j) => {
      const [w0, w1, rAussen] = (fe.innen ? mm.innen : mm.sektoren[j % mm.sektoren.length]) ?? [50, 90, 0.6];
      // im Innenfeld blendet die Haut zum Rücken hin (Linie B → R) weich in den Körper
      const alpha = (_q: number, s: number, i: number): number => {
        if (!fe.innen || f.fern) return 1;
        const r = fe.rand[i]!;
        const p = lerp(f.W, r, s);
        const t = skalar(minus(p, f.B), ruecken) / Math.max(1e-6, skalar(ruecken, ruecken));
        if (t < -0.15 || t > 1.15) return 1;
        // jenseits der Linie (Wölbung in den Rumpf hinein, siehe bauen) zählt als Abstand 0: dort ist die Haut fast durchsichtig
        const abstand = Math.max(0, skalar(minus(p, f.B), rueckenN) * zurHand);
        return 1 - 0.85 * (1 - glatt01(abstand / ansatz)) * (1 - glatt01((Math.abs(t - 0.5) - 0.5) / 0.15));
      };
      const uvVon = (q: number, s: number): Punkt => {
        const w = ((w0 + (w1 - w0) * q) * Math.PI) / 180;
        const r = mm.radiusInnen + (rAussen - mm.radiusInnen) * s;
        return [mm.knoten[0] + Math.cos(w) * r, mm.knoten[1] + Math.sin(w) * r];
      };
      neu(`${name}-haut${j}`, feld(f.W, fe.rand, 12, uvVon, alpha), {
        textur: 'membran', modus: 'feld', feld: 0.7, haut: membranR, hell: helligkeit, deckung: 0.97, kontrast: 0.85, schillern: schillern * 0.6,
      });
    });
    // 2. Hinterkante als feine dunkle Linie
    const iF0 = f.hautUmriss.indexOf(f.F[0]!);
    const kante = f.hautUmriss.slice(iF0 + 1, f.hautUmriss.length - 1);
    if (kante.length > 2) {
      const l = linie(kante);
      const r = kante.map(() => 0.8 * st);
      neu(`${name}-kante`, seil(l.mitte, l.norm, r, r, { quer: 2 }), {
        textur: null, haut: flach(hell(a.haut, a.haut.l * 0.32)), hell: helligkeit, deckung: 0.5, kante: 0.5,
      });
    }
    // 3. Finger: Knochen mit Horn-Malerei, leicht gebogen
    f.knochen.slice(2).forEach((kn, j) => {
      const d0 = minus(kn.bis, kn.von);
      const quer = normiert([d0[1], -d0[0]]);
      const pts: Punkt[] = [];
      for (let i = 0; i <= 12; i++) {
        const u = i / 12;
        pts.push(plus(lerp(kn.von, kn.bis, u), mal(quer, Math.sin(u * Math.PI) * laenge(d0) * 0.045)));
      }
      const l = linie(pts);
      const r = pts.map(() => kn.rVon * 1.7);
      neu(`${name}-finger${j}`, seil(l.mitte, l.norm, r, r, { u: [0.03, 1], flip: (l.norm[0]?.[1] ?? 0) < 0, quer: 2 }), {
        textur: 'horn', haut: knochenR, hell: helligkeit, kontrast: 0.9,
      });
    });
    // 4. Flügelarm: verjüngt, mit Muskelansatz an der Schulter und rundem Ellbogen
    const { R, E, W } = f;
    const oberarm = minus(E, R);
    const beuge = mal(normiert(senkrecht(oberarm)), -laenge(oberarm) * 0.06);
    const armCtrl: Kontrollpunkt[] = [
      [...minus(R, mal(normiert(oberarm), 6 * k)), 10.5 * k, 1, 1],
      [...plus(lerp(R, E, 0.4), beuge), 8.2 * k, 1, 1],
      [...E, 5.4 * k, 1, 1],
      [...lerp(E, W, 0.5), 4.3 * k, 1, 1],
      [...W, 4 * k, 1, 1],
    ];
    neu(`${name}-arm`, gliedNetz(armCtrl, 8, 1.0), {
      textur: 'glied', modus: 'glied', schuppen: schuppenG, haut, ...muster, hell: helligkeit, rundung: 0.9, schillern,
      fadeKreis: [R[0], R[1], 3 * k, 11 * k],
    });
    // 5. Daumenkralle am Handgelenk
    kralle(W, f.daumen[1], helligkeit, `${name}-daumen`, 1.15);
  };

  // ------------------------------------------------------------ Hörner
  const hornZeichnen = (h: Horn, basisWelt: Punkt, helligkeit: number, name: string): void => {
    const versatz = minus(basisWelt, h.basis);
    const ctrl = h.ctrl.map((c): Kontrollpunkt => [c[0] + versatz[0], c[1] + versatz[1], c[2], c[3], c[4]]);
    const spitze = ctrl[ctrl.length - 1];
    if (!spitze || ctrl.length < 2) return;
    const laengeH = laenge(minus([spitze[0], spitze[1]], basisWelt));
    if (laengeH < 1e-3) return;
    if (h.typ === 'geweih') {
      // Geweih: gemaltes Sprite, aufgerichtet entlang der Hornrichtung
      const info = TEILE.geweih;
      const hoeheW = laengeH * 1.05;
      const ax = achsen(minus([spitze[0], spitze[1]], basisWelt), true);
      neu(name, sprite(basisWelt, ax, hoeheW * (info.breite / info.hoehe), hoeheW, info.meta.basis, 3), {
        textur: 'geweih', haut: hornR, hell: helligkeit, fadeS: [0, 0], fadeQ: [0.995, 0.93],
      });
      return;
    }
    const r0 = (ctrl[0]?.[2] ?? 0) * 1.5;
    if (r0 <= 0) return;
    const roe = roehre(ctrl, 5);
    const r = roe.mitte.map(() => r0);
    // Kurze, breite Hörner: nur den vorderen Teil der Malerei nutzen (höchstens 2,5-fach gestaucht)
    const bogenH = bogenlaengen(roe.mitte).at(-1) ?? laengeH;
    const hAspekt = TEILE.horn.breite / TEILE.horn.hoehe;
    const du = klemme(((bogenH / (2 * r0)) / hAspekt) * 2.5, 0.25, 1);
    neu(name, seil(roe.mitte, roe.norm, r, r, { u: [1 - du, 1], flip: (roe.norm[0]?.[1] ?? 0) < 0, quer: 2 }), {
      textur: 'horn', haut: hornR, hell: helligkeit, fadeS: [0.0, 0.08], kontrast: 0.85,
    });
  };

  // ============================================================ Ablauf

  // --- 0. Bodenschatten
  if (!geo.schwebt && !tuer) {
    const rumpfX = K.mitte.slice(Math.max(0, geo.index.huefte - 8), geo.index.kopf + 1).map((p) => p[0]);
    const x0 = Math.min(...rumpfX), x1 = Math.max(...rumpfX);
    const cx = (x0 + x1) / 2, rx = Math.max(10 * st, (x1 - x0) * 0.75);
    const rand: Punkt[] = [];
    for (let i = 0; i <= 40; i++) {
      const w = (i / 40) * Math.PI * 2;
      rand.push([cx + Math.cos(w) * rx, Math.sin(w) * Math.max(3 * st, rx * 0.07)]);
    }
    neu('bodenschatten', faecher([cx, 0], rand), { textur: null, haut: flach({ h: 30, s: 0.25, l: 0.14 }), deckung: 0.2, fadeQ: [1, 0] }, true);
    for (const b of [...geo.beine.fern, ...geo.beine.nah]) {
      const fx = (b.zehe[0] + b.fuss[0]) / 2;
      const r: Punkt[] = [];
      for (let i = 0; i <= 24; i++) {
        const w = (i / 24) * Math.PI * 2;
        r.push([fx + Math.cos(w) * b.zehR * 4, Math.sin(w) * b.zehR * 0.8]);
      }
      neu('fussschatten', faecher([fx, 0], r), { textur: null, haut: flach({ h: 30, s: 0.25, l: 0.12 }), deckung: b.fern ? 0.18 : 0.3, fadeQ: [1, 0] }, true);
    }
  }

  // Kopfabbildung vorab (Hörner und Stacheln hängen am gemalten Kopf)
  const kopf = kopfAbbildung(a, geo, km, koerperRO, koerperRU, lamHinten);

  // --- 1. ferne Seite
  for (const f of alleFluegel(geo).filter((x) => x.fern)) fluegelZeichnen(f, FERN, fluegelName(f));
  hornZeichnen(geo.hoerner.fern, kopf.welt(kopf.meta.hornBasis.fern), FERN, 'horn-fern');
  geo.beine.fern.forEach((b, i) => beinZeichnen(b, FERN, `bein-fern${i}`));

  // --- 2. Rückenkamm und Schwanzspitze (hinter dem Körper)
  rueckenZeichnen();
  if (!geo.schwanzVorn) spitzeZeichnen();

  // --- 3. Körperstreifen: Hals, Rumpf und Schwanz in einem Stück
  const koerperNetz = seil(K.mitte, K.norm, koerperRO, koerperRU, { kachel: { aspekt: aspektKoerper }, quer: 6 });
  if (geo.schwanzWende > 0) {
    // um den Körper gelegter Schwanz: Rückenseite wieder nach oben (die Wende liegt verdeckt hinter dem Rumpf)
    const ecken = Math.min(koerperNetz.q.length, geo.schwanzWende * 7);
    for (let i = 0; i < ecken; i++) {
      koerperNetz.q[i] = 1 - koerperNetz.q[i]!;
      koerperNetz.mu[2 * i + 1] = -koerperNetz.mu[2 * i + 1]!;
    }
  }
  const koerperMaterial: Material = {
    textur: koerperTeil, modus: 'schuppen', schuppen: schuppenK, haut, bauch: bauchR, bauchAb: kMeta.bauchAb, ...muster,
    rundung: 1, schillern,
    // ohne Schwanzspitze: die runde Spitze (siehe oben) blendet nur auf dem letzten Stück ein, damit sie nicht ausfranst
    fadeS: geo.spitze ? undefined : [0, Math.min(0.1, (3 * st) / koerperLaenge)],
    // unter dem Kopf endet der Halsstreifen weich (der gemalte Hals übernimmt); mündet der Hals von hinten
    // in den Kopf, liegt das Ende ganz unter dem Kopf und blendet nur kurz aus
    fadeEnde: geo.kopf.ansatz === 'hinten'
      ? [1 - (lamHinten * 0.2) / koerperLaenge, 1]
      : [1 - (km.lamJ * 1.4) / koerperLaenge, 1 - (km.lamJ * 0.2) / koerperLaenge],
  };
  neu('koerper', koerperNetz, koerperMaterial);

  // --- 3b. umgelegter Schwanz auf der nahen Seite: das Schwanzstück bis kurz hinter die Wende noch einmal
  //         vor dem Körper, weich ausgeblendet zur Wende hin (die der nahe Oberschenkel verdeckt)
  if (geo.schwanzVorn && geo.schwanzWende > 0) {
    const zeilen = Math.min(K.mitte.length - 1, geo.schwanzWende + 4);
    const vorn = { ...koerperNetz, idx: koerperNetz.idx.slice(0, zeilen * 6 * 6) };
    const sVon = (koerperBogen[geo.schwanzWende] ?? 0) / koerperLaenge, sBis = (koerperBogen[zeilen] ?? 0) / koerperLaenge;
    neu('schwanz-vorn', vorn, { ...koerperMaterial, fadeEnde: [sVon, Math.max(sVon + 1e-4, sBis)] });
    spitzeZeichnen();
  }

  // --- 4. nahe Beine
  geo.beine.nah.forEach((b, i) => beinZeichnen(b, 1, `bein-nah${i}`));

  // --- 5. Kammstacheln (hinter dem Kopf), Kopf, Wangenstacheln, Barthaare, nahes Horn
  {
    const [vorn, hinten] = kopf.meta.kamm;
    const anzahl = geo.kopf.kamm.length;
    const entlang = normiert(minus(kopf.welt(vorn), kopf.welt(hinten)));
    geo.kopf.kamm.forEach((s, j) => {
      const t = (j + 0.5) / anzahl;
      const basis = kopf.welt([vorn[0] + (hinten[0] - vorn[0]) * t, vorn[1] + (hinten[1] - vorn[1]) * t]);
      stachel(`kamm${j}`, basis, senkrecht(entlang), laenge(minus(s.spitze, s.basis)) * 1.05, stachelR);
    });
  }
  const kopfMaterial: Material = {
    textur: kopf.teil, haut, bauch: bauchR, bauchAb: 0.7, ...muster, muster: musterStaerke * 0.5, schillern,
    auge: { mitte: kopf.meta.auge.mitte, radius: kopf.meta.auge.radius, rampe: rampe(a.auge, 0.55), zu: geo.augenZu },
    zahnMaske: !a.zaehne ? kopf.meta.zaehne : undefined,
  };
  for (const k of kopfBefehle(a, kopf, kopfMaterial, kieferWinkel)) neu(k.name, k.netz, k.material);
  geo.kopf.wangen.forEach((s, j) => {
    const basis = kopf.welt([kopf.meta.wange[0] - j * 0.06, kopf.meta.wange[1] + j * 0.05]);
    const richtungW = minus(s.spitze, s.basis);
    stachel(`wange${j}`, basis, richtungW, laenge(richtungW) * 0.7, stachelR, { fadeQ: [1, 0.9] });
  });
  if (geo.kopf.barthaare.length > 0 && !kopf.meta.barthaareGemalt) barthaareZeichnen();
  hornZeichnen(geo.hoerner.nah, kopf.welt(kopf.meta.hornBasis.nah), 1, 'horn-nah');

  // --- 6. nahe Flügel (das hintere Paar der Urschwinge unter dem vorderen)
  for (const f of alleFluegel(geo).filter((x) => !x.fern)) fluegelZeichnen(f, 1, fluegelName(f));

  const bbox = planGrenzen(a, geo, befehle, kopf, kieferWinkel);

  // --- Porträt: Kopf (gemalter Umriss, Hörner, Stacheln, Barthaare) und oberer Hals
  const portraet: Rechteck = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const dazu = (p: Punkt): void => {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) return;
    portraet.minX = Math.min(portraet.minX, p[0]);
    portraet.minY = Math.min(portraet.minY, p[1]);
    portraet.maxX = Math.max(portraet.maxX, p[0]);
    portraet.maxY = Math.max(portraet.maxY, p[1]);
  };
  kopf.kontur.forEach(dazu);
  for (const b of befehle) {
    if (!/^(horn-|kamm|wange|barthaar)/.test(b.name)) continue;
    const g = netzGrenzen(b.netz);
    if (g) {
      dazu([g.minX, g.minY]);
      dazu([g.maxX, g.maxY]);
    }
  }
  {
    const halsStueck = Math.max(a.kopfLaenge * 0.9, a.halsLaenge * 0.7);
    for (let i = K.mitte.length - 1; i >= 0 && koerperLaenge - koerperBogen[i]! <= halsStueck; i--) {
      dazu(plus(K.mitte[i]!, mal(K.norm[i]!, koerperRO[i]!)));
      dazu(minus(K.mitte[i]!, mal(K.norm[i]!, koerperRU[i]!)));
    }
  }
  if (!Number.isFinite(portraet.minX)) Object.assign(portraet, bbox);

  // --- Boxtür: Kreuzung des gezeichneten Halsstreifens mit der Türkante
  let tuerKante: Zeichenplan['tuer'] = null;
  let boden = geo.boden;
  if (tuer) {
    tuerKante = tuerSchnitt(K.mitte, K.tang, koerperRO, koerperRU) ?? { x: geo.boden.x, von: geo.boden.von, bis: geo.boden.bis };
    boden = { ...tuerKante, amBoden: true };
  }

  return {
    befehle,
    bbox,
    schwebt: geo.schwebt,
    muster: { art: 'turing', typ: a.muster.typ, seed: a.muster.seed, zelle: 3.1 * klemme(a.muster.groesse, 0.05, 20) * st },
    pose: geo.pose,
    boden,
    anker: geo.anker,
    auge: kopf.welt(kopf.meta.auge.mitte),
    portraet,
    kopfTief: kopf.kontur.length > 0 ? Math.min(...kopf.tief.map((p) => p[1])) : null,
    tuer: tuerKante,
    kiefer: kopf.kiefer,
  };

  // ============================================================ Rücken, Spitze, Haare (Hoisting)

  function rueckenZeichnen(): void {
    if (geo.ruecken.length === 0) return;
    switch (geo.rueckenTyp) {
      case 'stacheln':
        geo.ruecken.forEach((r, j) => stachel(`stachel${j}`, minus(r.basis, mal(r.n, 3 * st)), r.n, r.h * 1.5, stachelR));
        break;
      case 'platten': {
        const info = TEILE.platte;
        geo.ruecken.forEach((r, j) => {
          const hoeheW = r.h * 1.7;
          const basis = minus(r.basis, mal(r.n, 2.5 * st));
          neu(`platte${j}`, sprite(basis, { ex: r.t, ey: r.n }, hoeheW * (info.breite / info.hoehe), hoeheW, info.meta.basis, 3), {
            textur: 'platte', haut: plattenR, kontrast: 1.0, schillern: schillern * 0.5,
          });
        });
        break;
      }
      case 'maehne': {
        // Mähne: gemalte Locken, die vom Rücken nach hinten wehen (hinten zuerst, vordere liegen oben)
        const m = TEILE.maehne.meta;
        geo.ruecken.forEach((r, j) => {
          const wurzel = minus(r.basis, mal(r.n, 2.5 * st));
          const lang = r.h * (2.1 + 0.25 * ((j * 5) % 3));
          const ende = plus(wurzel, plus(mal(r.t, -lang), mal(r.n, lang * 0.32)));
          neu(`maehne${j}`, spriteZwei('maehne', m.wurzel, m.ende, wurzel, ende, true, 1, 3), {
            textur: 'maehne', haut: maehneR, kontrast: 0.55, hell: 1 - 0.05 * (j % 2), schillern: schillern * 0.6,
          });
        });
        break;
      }
    }
  }

  function spitzeZeichnen(): void {
    const sp = geo.spitze;
    if (!sp) return;
    const { teil, laenge: laengeSpitze } = SPITZEN_TEIL[sp.typ];
    const info = TEILE[teil];
    const meta = info.meta;
    // Die eigentliche Spitze (ab `spitzeAb`) ist so lang wie die Gene vorgeben; das gemalte
    // Schwanzstück davor liegt über dem Schwanzende und blendet weich ein.
    const breiteW = (sp.w * laengeSpitze) / Math.max(0.1, 1 - meta.spitzeAb);
    const hoeheW = breiteW / (info.breite / info.hoehe);
    let oben = senkrecht(sp.d);
    if (oben[1] < 0) oben = mal(oben, -1);
    const farbe = sp.typ === 'quaste' ? maehneR : rampe(hell(a.farbe, a.farbe.l * 0.9), 0.45);
    // Das gemalte Schwanzstück ist gerade. Rollt sich das Schwanzende ein, reicht es nur so weit zurück, wie der
    // Schwanz dieser Geraden folgt – sonst ragt es als dunkler Schatten aus der Rolle (Quaste am dünnen Schwanzende).
    const stummel = breiteW * meta.spitzeAb;
    let gerade = stummel;
    for (let i = 1; i < K.mitte.length && koerperBogen[i]! < stummel; i++) {
      const v = minus(K.mitte[i]!, sp.p);
      const quer = Math.abs(v[1] * sp.d[0] - v[0] * sp.d[1]);
      if (quer > 0.3 * ((koerperRO[i] ?? 0) + (koerperRU[i] ?? 0)) + 0.5 * st) {
        gerade = koerperBogen[i]!;
        break;
      }
    }
    const anteil = klemme(gerade / Math.max(1e-6, stummel), 0, 1);
    neu('schwanzspitze', sprite(sp.p, { ex: sp.d, ey: oben }, breiteW, hoeheW, [meta.spitzeAb, meta.ankerV], 6), {
      textur: teil, haut: farbe, fadeS: [meta.spitzeAb * (1 - 0.45 * anteil), meta.spitzeAb * (1 - 0.05 * anteil) + 1e-4], schillern: schillern * 0.5,
      ...(sp.typ === 'quaste' ? {} : muster),
    });
  }

  /** Barthaare (wenn der Kopf keine gemalten hat): Strähnen mit der Malerei der Mähnenlocke. */
  function barthaareZeichnen(): void {
    const m = TEILE.maehne.meta;
    const { breite: W, hoehe: H } = TEILE.maehne;
    const start = geo.kopf.barthaare[0]?.[0];
    if (!start) return;
    const versatz = minus(kopf.welt(kopf.meta.maul), [start[0], start[1]]);
    // Achse der Locke im Bild (Pixel), daraus die Querrichtung in uv
    const achse: Punkt = [(m.ende[0] - m.wurzel[0]) * W, (m.ende[1] - m.wurzel[1]) * H];
    const querPx = normiert(senkrecht(achse));
    const breiteUV = 0.22;
    geo.kopf.barthaare.forEach((ctrl, j) => {
      // leicht nach unten hängend (Schwerkraft), sonst wie in der Geometrie
      const letzter = ctrl.at(-1)!;
      const laengeB = laenge(minus([letzter[0], letzter[1]], [ctrl[0]![0], ctrl[0]![1]]));
      const pts = ctrl.map((c, i): Punkt => {
        const t = ctrl.length > 1 ? i / (ctrl.length - 1) : 0;
        const y = c[1] + versatz[1] - t * t * laengeB * 0.28;
        return [c[0] + versatz[0], geo.schwebt ? y : Math.max(y, 0.6 * st)];
      });
      const roe = roehre(pts.map((p, i) => [p[0], p[1], ctrl[i]![2], 1, 1] as const), 5);
      const l = linie(roe.mitte);
      const r = roe.mitte.map((_, i) => Math.max(0.35 * st, (ctrl[0]?.[2] ?? 1) * 2 * Math.pow(1 - i / Math.max(1, roe.mitte.length - 1), 0.7)));
      const netz = seil(l.mitte, l.norm, r, r, { quer: 3 });
      for (let i = 0; i < netz.uv.length; i += 2) {
        const s = netz.uv[i]!, q = netz.uv[i + 1]!;
        const px = m.wurzel[0] * W + achse[0] * (0.1 + 0.85 * s) + querPx[0] * (q - 0.5) * breiteUV * W;
        const py = m.wurzel[1] * H + achse[1] * (0.1 + 0.85 * s) + querPx[1] * (q - 0.5) * breiteUV * W;
        netz.uv[i] = px / W;
        netz.uv[i + 1] = py / H;
      }
      neu(`barthaar${j}`, netz, { textur: 'maehne', haut: maehneR, kontrast: 0.9, kante: 0.3, schillern: schillern * 0.5 });
    });
  }
}

// ---------------------------------------------------------------- Grenzen

/**
 * Grenzen des Plans: sichtbare Teile; der gemalte Kopf zählt mit seinem Umriss (nicht mit dem transparenten Bildrand),
 * sein Unterkiefer mit dem gedrehten Umriss, die übrigen Stücke liegen im Kopf. Multiplikative Kontaktschatten sind
 * außerhalb des Körpers unsichtbar; an der Boxtür zählt nur, was über der Kante liegt.
 */
function planGrenzen(a: Aussehen, geo: Geometrie, befehle: readonly Befehl[], kopf: KopfAbbildung, kieferWinkel: number | undefined): Rechteck {
  const tuer = geo.pose === 'boxtuer';
  const bbox: Rechteck = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const kopfRand = Math.max(a.kopfLaenge, a.kopfHoehe) * 0.03;
  const unten = tuer ? 0 : -Infinity;
  const kiefer = (): Punkt[] => kopf.kiefer.kiefer.map((p) => dreheUmPunkt(p, kopf.kiefer.drehpunkt, -Math.min(kopf.kiefer.max, Math.max(0, kieferWinkel ?? 0))));
  for (const b of befehle) {
    if (b.schatten || b.material.mischung === 'multiplizieren') continue;
    // Stücke des Kopfes und die Falte liegen im Umriss des Kopfes; nur der Unterkiefer ragt beim Öffnen hinaus
    const stueck = stueckVonBefehl(b.name);
    if (b.name === FALTE_BEFEHL || (stueck && stueck !== 'oberkopf' && !STUECKE[stueck].ueberUmriss)) continue;
    const g = stueck === 'oberkopf' && kopf.kontur.length > 2
      ? grenzenVon(kopf.kontur, unten, kopfRand)
      : stueck
        ? grenzenVon(kiefer(), unten, kopfRand)
        : tuer ? grenzenVon(punkteVon(b.netz), 0) : netzGrenzen(b.netz);
    if (!g || ![g.minX, g.minY, g.maxX, g.maxY].every(Number.isFinite)) continue;
    bbox.minX = Math.min(bbox.minX, g.minX);
    bbox.minY = Math.min(bbox.minY, g.minY);
    bbox.maxX = Math.max(bbox.maxX, g.maxX);
    bbox.maxY = Math.max(bbox.maxY, g.maxY);
  }
  if (!Number.isFinite(bbox.minX)) Object.assign(bbox, geo.bbox);
  if (tuer) bbox.minY = 0;
  else if (!geo.schwebt) bbox.minY = Math.min(bbox.minY, 0);
  return bbox;
}

/** Eckpunkte eines Netzes. */
function punkteVon(n: Netz): Punkt[] {
  const p: Punkt[] = [];
  for (let i = 0; i + 1 < n.pos.length; i += 2) p.push([n.pos[i]!, n.pos[i + 1]!]);
  return p;
}

/** Grenzen der Punkte ab der Höhe `yMin` (Boxtür: über der Türkante), um `rand` erweitert. */
function grenzenVon(pts: readonly Punkt[], yMin = -Infinity, rand = 0): Rechteck | null {
  let r: Rechteck | null = null;
  for (const p of pts) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1]) || p[1] < yMin) continue;
    r = r
      ? { minX: Math.min(r.minX, p[0]), minY: Math.min(r.minY, p[1]), maxX: Math.max(r.maxX, p[0]), maxY: Math.max(r.maxY, p[1]) }
      : { minX: p[0], minY: p[1], maxX: p[0], maxY: p[1] };
  }
  return r && { minX: r.minX - rand, minY: Math.max(yMin, r.minY - rand), maxX: r.maxX + rand, maxY: r.maxY + rand };
}

// ---------------------------------------------------------------- Kopf

/** Zeichenbefehle des gemalten Kopfes: ein Stück oder – mit Kieferwinkel – Oberkopf, Kiefer, Kehle und Maulinneres. */
function kopfBefehle(a: Aussehen, kopf: KopfAbbildung, material: Material, kieferWinkel: number | undefined): { name: string; netz: Netz; material: Material }[] {
  if (kieferWinkel === undefined) return [{ name: 'kopf', netz: kopf.netz, material }];
  const falte = falteBefehl(kopf.kiefer, kieferWinkel);
  return [...kopfStuecke(kopf, kopf.kiefer, kopf.netz, material, a.zaehne, kieferWinkel), ...(falte ? [falte] : [])];
}

interface KopfAbbildung extends KopfBild {
  teil: KopfName;
  meta: KopfMeta;
  netz: Netz;
  /** Bildkoordinate (u, v) des gemalten Kopfes → Welt (starrer Teil). */
  welt: (uv: UV) => Punkt;
  /** Gemalter Umriss in der Welt (sichtbarer Teil, für den Porträt-Ausschnitt). */
  kontur: Punkt[];
  /** Umrisspunkte des eigentlichen Kopfes ohne Halsstumpf (für die Bodenberührung). */
  tief: Punkt[];
  kiefer: KieferLage;
}

/**
 * Gemalter Kopf per Gitterverformung: Schnauze gestreckt, Höhe nach Genen. Der gemalte Halsstumpf
 * biegt sich entlang der Halskurve und nimmt deren Breite an (Mittellinie des Stumpfs aus den
 * Metadaten), die Kehle bekommt die Bauchfarbe und der Stumpf blendet weich in den Hals über.
 */
interface KopfMasse {
  teil: KopfName;
  meta: KopfMeta;
  /** Welt-Einheiten pro Bildbreite. */
  k: number;
  /** Höhe des Bildes in Welt-Einheiten. */
  hoeheW: number;
  /** Mittellinie und Breite (u) des gemalten Halses je Bildzeile. */
  halsZeile: (v: number) => { u: number; b: number };
  /** Abstand des Kopfankers vom Halsende (Welt). */
  lamJ: number;
  /** Länge des gebogenen Halsstumpfs (Welt). */
  stumpf: number;
  /** Halbe Breite des gemalten Halses am Beginn des Stumpfs (Welt). */
  halsHalbbreite: number;
}

/** Maße des gemalten Kopfes in der Welt (ohne Halskurve). */
function kopfMasse(a: Aussehen): KopfMasse {
  const teil = KOPF_TEIL[a.kopfTyp] ?? 'kopf-kraeftig';
  const info = TEILE[teil];
  const meta = info.meta;
  const A = info.breite / info.hoehe;
  const L = Math.max(1e-3, a.kopfLaenge), H = Math.max(1e-3, a.kopfHoehe);
  const hm = meta.halsMitte;
  const halsZeile = (v: number): { u: number; b: number } => {
    if (hm.length === 0) return { u: meta.hals[0], b: meta.halsBreite };
    let i = 0;
    while (i < hm.length - 2 && hm[i + 1]![0] < v) i++;
    const p = hm[i]!, q = hm[Math.min(i + 1, hm.length - 1)]!;
    const t = q[0] > p[0] ? klemme((v - p[0]) / (q[0] - p[0]), 0, 1) : 0;
    return { u: p[1] + (q[1] - p[1]) * t, b: Math.max(0.02, p[2] + (q[2] - p[2]) * t) };
  };
  const k = (0.98 * L) / Math.max(0.05, meta.nase - meta.hals[0]);
  const hoeheW = (k / A) * (H / L / meta.verhaeltnis);
  const lamJ = Math.max(0, a.halsDicke) * 0.35;
  const stumpf = (1 - meta.halsAnfang) * hoeheW * 1.1;
  return { teil, meta, k, hoeheW, halsZeile, lamJ, stumpf, halsHalbbreite: (halsZeile(meta.halsAnfang).b * k) / 2 };
}

function kopfAbbildung(a: Aussehen, geo: Geometrie, km: KopfMasse, rO: readonly number[], rU: readonly number[], lamHinten = 0): KopfAbbildung {
  const { teil, meta, k, hoeheW, halsZeile, lamJ, stumpf } = km;
  const K = geo.koerper;
  const sn = Math.max(0.05, a.schnauze);
  const vK = meta.halsAnfang;
  const hu = halsZeile(vK).u;
  const w = a.kopfWinkel * 0.6 + geo.kopfDrehung;
  const vonHinten = geo.kopf.ansatz === 'hinten';

  // Halskurve vom Ende rückwärts: sichtbare Mitte, Normale (zum Nacken), halbe Breite
  const iStart = Math.max(1, geo.index.schulter);
  const pts: Punkt[] = [], nor: Punkt[] = [], halb: number[] = [];
  for (let i = K.mitte.length - 1; i >= iStart; i--) {
    const o = rO[i] ?? 0, u = rU[i] ?? 0;
    pts.push(plus(K.mitte[i]!, mal(K.norm[i]!, (o - u) / 2)));
    nor.push(K.norm[i]!);
    halb.push((o + u) / 2);
  }
  const lng = bogenlaengen(pts);
  const halsBei = (lam: number): { p: Punkt; n: Punkt; hw: number } => {
    const r = punktBeiLaenge(pts, lng, lam);
    const i = Math.min(r.i, nor.length - 1), j = Math.min(r.i + 1, nor.length - 1);
    const n = normiert(lerp(nor[i]!, nor[j]!, r.t));
    return { p: r.p, n, hw: (halb[i] ?? 0) + ((halb[j] ?? 0) - (halb[i] ?? 0)) * r.t };
  };
  // Ansatz von hinten (gestreckter Hals): Halsende unter dem Hinterkopf, kein gebogener Stumpf
  const J = halsBei(vonHinten ? lamHinten : lamJ);
  // Tangente zum Kopf hin (die Normale ist die um +90° gedrehte Tangente)
  const vorwaerts: Punkt = [J.n[1], -J.n[0]];
  const gesamtLaenge = lng.length > 0 ? (bogenlaengen(K.mitte).at(-1) ?? 0) : 0;

  const sa = meta.schnauzeAb;
  const xu = (u: number): number => (u < sa ? u - hu : sa - hu + (u - sa) * sn);
  // Bildpunkt, der auf J liegt: Halsmitte am Stumpfbeginn bzw. Mitte des Hinterkopfs
  const vAnker = vonHinten ? vK - KOPF_ANKER_HINTEN : vK;
  const starr = (u: number, v: number): Punkt => plus(J.p, drehe([xu(u) * k, (vAnker - v) * hoeheW], w));
  const welt = (uv: UV): Punkt => starr(uv[0], uv[1]);

  const kehleU = meta.kehle[0];
  const gewicht = (u: number, v: number): number => {
    const sigma = (v - vK) / (1 - vK);
    if (sigma <= 0 || vonHinten) return 0;
    const kiefer = 1 - glatt01((u - kehleU) / (halsZeile(v).b * 0.25));
    return glatt01(sigma) * kiefer;
  };
  const gebogen = (u: number, v: number): { p: Punkt; lam: number; lat: number } => {
    const sigma = klemme((v - vK) / (1 - vK), 0, 1);
    const lam = lamJ + sigma * stumpf;
    const h = halsBei(lam);
    const z = halsZeile(v);
    const lat = (u - z.u) / z.b; // −0,5 Nacken … +0,5 Kehle
    return { p: plus(h.p, mal(h.n, -lat * 2 * h.hw * 1.04)), lam, lat };
  };

  const netz = gitter(
    (u, v) => {
      const p0 = starr(u, v);
      const g = gewicht(u, v);
      return g > 0 ? lerp(p0, gebogen(u, v).p, g) : p0;
    },
    30,
    24,
    (u, v, p) => {
      const g = gewicht(u, v);
      const b = gebogen(u, v);
      // Musterkoordinate stetig zum Halsstreifen (Bogenlänge längs, Abstand quer)
      const d = minus(p, J.p);
      const muStarr: Punkt = [gesamtLaenge - lamJ + skalar(d, vorwaerts), skalar(d, J.n) * 1.5];
      const muStumpf: Punkt = [gesamtLaenge - b.lam, -b.lat * 2 * 1.5 * halsBei(b.lam).hw];
      const mu = lerp(muStarr, muStumpf, g);
      // Bauchfarbe an der Kehle: Querposition im Stumpf, nach oben zum Kiefer hin ausgeblendet
      const kehle = glatt01((v - (meta.kehle[1] - 0.06)) / 0.12) * (1 - glatt01((u - kehleU) / 0.06));
      const q = vonHinten ? 0 : klemme(b.lat + 0.5, 0, 1) * kehle;
      // Stumpf weich in den Hals überblenden (Ansatz von hinten: Stumpf unter dem Kiefer ausblenden)
      const stumpfMaske = 1 - glatt01((u - kehleU) / (halsZeile(v).b * 0.2));
      // Ansatz von hinten: Halsstumpf entlang der Linie Hinterkopf → Kieferwinkel abschneiden; darüber bleibt
      // die Malerei deckend, darunter liegt der Halsstreifen
      const schnitt = vK + (meta.kehle[1] + 0.012 - vK) * klemme(u / Math.max(0.05, kehleU), 0, 1.5);
      const al = vonHinten
        ? 1 - glatt01((v - schnitt + 0.006) / 0.018)
        : 1 - glatt01((v - (1 - (1 - vK) * 0.5)) / ((1 - vK) * 0.5)) * stumpfMaske;
      return { q, s: u, mu, al };
    },
  );
  const abbilden = (uv: UV): Punkt => {
    const p0 = starr(uv[0], uv[1]);
    const g = gewicht(uv[0], uv[1]);
    return g > 0 ? lerp(p0, gebogen(uv[0], uv[1]).p, g) : p0;
  };
  // Kopf ohne Halsstumpf: alles oberhalb von Stumpfbeginn bzw. Kieferunterkante
  const kiefer = Math.max(vK, meta.kehle[1]) + 0.02;
  const sichtbar = meta.kontur.filter((uv) => !vonHinten || uv[1] <= kiefer + 0.02);
  const kopfTeil = [...meta.kontur.filter((uv) => uv[1] <= kiefer), meta.kehle];
  // Umkehrung: starrer Teil geschlossen, die Biegung des Halsstumpfs per Newton-Schritten nachgeführt
  const bild = (p: Punkt): UV => {
    const d = drehe(minus(p, J.p), -w);
    const x = d[0] / k;
    let uv: UV = [x < sa - hu ? x + hu : sa + (x - (sa - hu)) / sn, vAnker - d[1] / hoeheW];
    for (let i = 0; i < 4; i++) {
      const f = abbilden(uv), r = minus(p, f);
      if (Math.hypot(r[0], r[1]) < 1e-6 * k) break;
      const e = 1e-4;
      const fu = minus(abbilden([uv[0] + e, uv[1]]), f), fv = minus(abbilden([uv[0], uv[1] + e]), f);
      const det = fu[0] * fv[1] - fu[1] * fv[0];
      if (Math.abs(det) < 1e-12) break;
      uv = [uv[0] + (e * (r[0] * fv[1] - r[1] * fv[0])) / det, uv[1] + (e * (fu[0] * r[1] - fu[1] * r[0])) / det];
    }
    return uv;
  };
  const kb: KopfBild = { teil, abbilden, bild };
  return { ...kb, meta, netz, welt, kontur: sichtbar.map(abbilden), tief: kopfTeil.map(abbilden), kiefer: kieferLage(kb) };
}
