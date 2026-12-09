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
import type { Aussehen, EiMuster, KopfTyp, MusterTyp, Pose } from '@drachen/kern';
import { rampe } from '../farbe.ts';
import { alleFluegel, bauen, tuerSchnitt } from '../geometrie/bauen.ts';
import { fluegelName } from '../geometrie/fluegel.ts';
import type { BauOptionen, BoxtuerVariante } from '../geometrie/haltung.ts';
import { bogenlaengen, punktBeiLaenge, type Roehre } from '../geometrie/kurven.ts';
import type { Bodenkontakt, Geometrie, Rechteck } from '../geometrie/typen.ts';
import { type Punkt, drehe, laenge, lerp, mal, minus, normiert, plus, senkrecht, skalar } from '../geometrie/vektor.ts';
import { type KopfMeta, type KopfName, TEILE, type TeilName, type UV } from '../teile/manifest.ts';
import { KOPF_SCHNITT, type KopfSchnitt, SCHNITT_WEICH, SKELETT_KOPF_SCHNITT, halsRaum, schnittAbstand, schnittFlaeche, wirksamerAnsatz } from '../teile/kopf-schnitt.ts';
import { flankenHoehe, type Material, schuppenFuer } from './material.ts';
import {
  FALTE_BEFEHL, type KieferLage, type KopfBild, STUECKE, dreheUmPunkt, falteBefehl, kieferLage, kieferMax, kopfStuecke, stueckVonBefehl,
} from './kiefer.ts';
import { gitter, type Netz, netzGrenzen, seil } from './netz.ts';
import {
  type PlanTeileKontext, barthaareZeichnen, beinZeichnen, bodenschattenZeichnen, farbRampen, fluegelZeichnen, guertelZeichnen, hornZeichnen,
  portraetGrenzen, rueckenZeichnen, spitzeZeichnen, stachelZeichnen,
} from './plan-teile.ts';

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
  /**
   * Wie der Hals am gemalten Kopf ankommt: 'hinten' = Kopf am Hinterhaupt geschnitten (ohne gemalten Halsansatz),
   * 'unten' = der Hals führt den gemalten Halsstumpf weiter. Bei Eiern null.
   */
  kopfAnsatz: 'unten' | 'hinten' | null;
  /**
   * Leibröhre, wie sie gezeichnet ist: Kommt der Hals von hinten, folgt das Halsende unter dem Kopf der Kopfrichtung
   * (`halsendeAmKopf`), sonst gleich `geometrie.koerper`. Bei Eiern null.
   */
  koerper: Roehre | null;
  /**
   * Kommt der Hals von hinten: Gelenk des Kopfes auf der sichtbaren Halsmitte (Welt), letzte Stützstelle der Leibröhre
   * davor (dahinter liegt das Halsende in Kopfrichtung) und halbe Höhe des gezeichneten Halses dort. Sonst und bei Eiern null.
   */
  halsGelenk: { p: Punkt; index: number; radius: number } | null;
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
  /** Skelett-Teilesatz (`SKELETT_TEILE`) statt lebender Drachentexturen nutzen (Grauschwinge). */
  skelett?: boolean;
}

const klemme = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : lo));
const glatt01 = (x: number): number => {
  const t = klemme(x, 0, 1);
  return t * t * (3 - 2 * t);
};

/** Ferne Körperseite: Helligkeitsfaktor. */
const FERN = 0.6;

/** Kopfvorlage je Kopftyp. */
export const KOPF_TEIL: Readonly<Record<KopfTyp, KopfName>> = {
  kraeftig: 'kopf-kraeftig',
  schlank: 'kopf-schlank',
  funke: 'kopf-funke',
  wurm: 'kopf-wurm',
  himmel: 'kopf-himmel',
};

/**
 * Kontrast der Malerei des Körperstreifens je Kopfbild, damit der Hals so dicht lasiert ist wie der gemalte Kopf, an
 * den er stößt. Der Himmelsdrachenkopf ist zart und hell gemalt; mit vollem Kontrast stünde der Hals mit kräftigen
 * Schuppenrändern satter blau daneben.
 */
const KOERPER_KONTRAST: Readonly<Record<KopfName, number>> = {
  'kopf-kraeftig': 1,
  'kopf-schlank': 1,
  'kopf-funke': 1,
  'kopf-wurm': 1,
  'kopf-himmel': 0.7,
};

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
  const skelett = Boolean(o.skelett);
  if (o.geometrie) return planAus(a, o.geometrie, kiefer, skelett);
  let geo = bauen(a, o);
  let plan = planAus(a, geo, kiefer, skelett);
  let korrektur = o.kopfKorrektur ?? 0;
  for (let k = 0; k < 3 && geo.kopfZiel !== null && plan.kopfTief !== null; k++) {
    const abweichung = geo.kopfZiel - plan.kopfTief;
    if (Math.abs(abweichung) < 0.3 * geo.statur) break;
    korrektur += abweichung;
    geo = bauen(a, { ...o, kopfKorrektur: korrektur });
    plan = planAus(a, geo, kiefer, skelett);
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
      plan = planAus(a, geo, kiefer, skelett);
    }
    const fehlt = (): number => Math.max(
      plan.auge ? frei - plan.auge[1] : 0,
      jung && o.variante === 'doesen' && geo.kopfZiel !== null && plan.kopfTief !== null ? geo.kopfZiel - 0.5 * geo.statur - plan.kopfTief : 0,
    );
    let senkung = 0;
    for (let k = 0; k < 4 && fehlt() > 0; k++) {
      senkung += fehlt() + (k === 0 ? 0 : 0.5 * geo.statur);
      geo = bauen(a, { ...o, kopfKorrektur: k0, tuerSenkung: (o.tuerSenkung ?? 0) + senkung });
      plan = planAus(a, geo, kiefer, skelett);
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

/** Körperradien (Rücken/Bauch) für runde Schwanzspitze und sauberen Halsansatz am gemalten Kopf anpassen. */
/** Strecke (in Höhen des Kopfbildes), über die sich der von hinten kommende Hals auf die Höhe des Hinterkopfs verjüngt. */
const HALS_VERJUENGUNG = 1.2;

function koerperRadien(
  geo: Geometrie, km: KopfMasse, st: number,
): { koerperRO: number[]; koerperRU: number[]; koerperBogen: number[]; koerperLaenge: number; lamHinten: number; halsVerjuengt: number[] } {
  const K = geo.koerper;
  const koerperRO = K.s.map((x) => x[2] * x[3] * 1.1);
  const koerperRU = K.s.map((x) => x[2] * x[4] * 1.04);
  const koerperBogen = bogenlaengen(K.mitte);
  const koerperLaenge = koerperBogen.at(-1) ?? 1;

  // Ohne Schwanzspitze läuft der Schwanz in eine runde Spitze aus.
  if (!geo.spitze && geo.pose !== 'boxtuer') {
    const lang = Math.max(4 * st, ((koerperRO[0] ?? 0) + (koerperRU[0] ?? 0)) * 2.6);
    for (let i = 0; i < K.mitte.length && koerperBogen[i]! < lang; i++) {
      const u = koerperBogen[i]! / lang;
      const f = Math.sqrt(1 - (1 - u) * (1 - u));
      koerperRO[i] = koerperRO[i]! * f;
      koerperRU[i] = koerperRU[i]! * f;
    }
  }

  // Halsende an den gemalten Hals anpassen
  const halsVerjuengt = K.mitte.map(() => 1);
  const lamHinten = geo.kopf.ansatz === 'hinten' ? halsHinterGelenk(km) : 0;
  {
    // unten: auf die Breite des gemalten Stumpfs; hinten: auf die Höhe des Hinterkopfs (`KopfSchnitt.halsHoehe`)
    const unten = geo.kopf.ansatz === 'unten';
    const ziel = unten ? km.halsHalbbreite : (km.schnitt.halsHoehe * km.hoeheW) / 2;
    const voll = unten ? km.lamJ : lamHinten, ueber = unten ? km.stumpf : km.hoeheW * HALS_VERJUENGUNG;
    for (let i = 0; i < K.mitte.length; i++) {
      const vomEnde = koerperLaenge - koerperBogen[i]!;
      const w = 1 - glatt01((vomEnde - voll) / Math.max(1e-3, ueber));
      const o = koerperRO[i]!, u = koerperRU[i]!;
      const halb = (o + u) / 2;
      if (w <= 0 || halb <= ziel) continue;
      const f = 1 + (ziel / halb - 1) * w;
      koerperRO[i] = o * f;
      koerperRU[i] = u * f;
      halsVerjuengt[i] = f;
    }
  }
  return { koerperRO, koerperRU, koerperBogen, koerperLaenge, lamHinten, halsVerjuengt };
}

/**
 * Halsende unter dem Kopf in Kopfrichtung: Hinter dem Gelenk des Kopfes (`gelenk.p`, `gelenk.lam` vor dem Ende der
 * sichtbaren Halsmitte) läuft der Hals nicht in seiner eigenen Richtung weiter, sondern entlang der Halsachse des
 * Kopfbildes (waagrecht bei v = `KopfSchnitt.anker[1]`), und er ist dort höchstens so hoch, wie der Kopf über und unter
 * der Achse Platz lässt (`raum`, Welt-Einheiten, je Strecke hinter dem Gelenk). So liegt das Stück samt allem, was darauf
 * sitzt (Schuppen, Wirbelkette), in jeder Pose an derselben Stelle im Kopfbild und innerhalb seines Umrisses; ragte es in
 * Halsrichtung weiter, stünde es über den Kopf hinaus, sobald Hals und Kopf verschieden geneigt sind. Die Bogenlänge
 * bleibt gleich. `index`: letzte Stützstelle vor dem Gelenk.
 */
export function halsendeAmKopf(
  K: Roehre, rO: readonly number[], rU: readonly number[], gelenk: { p: Punkt; vor: Punkt; lam: number },
  raum: (hinter: number) => { oben: number; unten: number },
): { koerper: Roehre; rO: number[]; rU: number[]; index: number } {
  const n = K.mitte.length;
  const sichtbar = K.mitte.map((m, i) => plus(m, mal(K.norm[i]!, ((rO[i] ?? 0) - (rU[i] ?? 0)) / 2)));
  const bogen = bogenlaengen(sichtbar);
  const gesamt = bogen.at(-1) ?? 0;
  const nor: Punkt = [-gelenk.vor[1], gelenk.vor[0]];
  const mitte = [...K.mitte], norm = [...K.norm], tang = [...K.tang], oben = [...K.oben], unten = [...K.unten];
  const rOneu = [...rO], rUneu = [...rU];
  let index = n - 1;
  for (let i = 0; i < n; i++) {
    const hinter = gelenk.lam - (gesamt - bogen[i]!);
    if (hinter <= 0) continue;
    index = Math.min(index, Math.max(0, i - 1));
    // halbe Höhe wie am Gelenk (sichtbare Mitte auf der Achse), oben und unten auf den Platz im Kopf begrenzt
    const halb = ((rO[i] ?? 0) + (rU[i] ?? 0)) / 2;
    const platz = raum(hinter);
    const o = Math.min(halb, platz.oben), u = Math.min(halb, platz.unten);
    const c = plus(gelenk.p, mal(gelenk.vor, hinter));
    mitte[i] = c;
    norm[i] = nor;
    tang[i] = gelenk.vor;
    oben[i] = plus(c, mal(nor, o));
    unten[i] = minus(c, mal(nor, u));
    rOneu[i] = o;
    rUneu[i] = u;
  }
  return { koerper: { s: K.s, mitte, norm, tang, oben, unten }, rO: rOneu, rU: rUneu, index };
}

/**
 * Querbereich (q, 0 = Rücken) des Skelett-Körperstreifens, in dem die Wirbelsäule mit den Dornfortsätzen liegt; darunter
 * hängen im Bild die Rippen (`skelett-koerper`, `werkzeuge/teile/skelett_aufbereiten.py`). Außerhalb des Rumpfs wird ab
 * hier ausgeblendet.
 */
const SKELETT_WIRBEL_Q = [0.39, 0.33] as const;

/**
 * Name des Befehls für das Halsende hinter dem Kopfgelenk (`halsendeAmKopf`) ab der halben Halshöhe: Die Gliederfigur
 * hängt es an den Kopf. Das Stück davor bleibt im Körperstreifen und füllt die runde Kappe des Halses am Gelenk.
 */
export const HALSENDE_BEFEHL = 'koerper-halsende';

/** Vierecke quer über den Körperstreifen (je Stützstelle `6 · KOERPER_QUER` Indizes). */
const KOERPER_QUER = 6;

/** Name des Brustkorb-Befehls im Skelett: Die Gliederfigur gibt ihn nur den Rumpfteilen mit. */
export const RIPPEN_BEFEHL = 'koerper-rippen';

function planAus(a: Aussehen, posenGeo: Geometrie, kieferWinkel?: number, skelett = false): Zeichenplan {
  const km = kopfMasse(a, skelett);
  // Ein Kopfbild ohne anschließbaren Halsstumpf (Schädel) wird in jeder Pose geschnitten: Der Hals kommt dann von hinten.
  const ansatz = wirksamerAnsatz(posenGeo.kopf.ansatz, km.schnitt);
  const geoRoh = ansatz === posenGeo.kopf.ansatz ? posenGeo : { ...posenGeo, kopf: { ...posenGeo.kopf, ansatz } };
  const st = geoRoh.statur;
  const befehle: Befehl[] = [];
  // Boxtür: alles unter der Türkante (y = 0) wird scharf abgeschnitten
  const tuer = geoRoh.pose === 'boxtuer';
  const schnitt = [0, -1, -0.6 * st, 0] as const;
  const neu = (name: string, netz: Netz, material: Material, schatten = false): void => {
    if (netz.idx.length === 0) return;
    befehle.push({ name, netz, material: tuer && !schatten ? { ...material, fadeEbene: schnitt } : material, schatten });
  };

  const farben = farbRampen(a);

  // --- Körperstreifen & Gliedmaßen-Schuppen
  const koerperTeil: TeilName = !skelett && a.bauplan === 'wurm' ? 'koerper-gepanzert' : 'koerper';
  const kInfo = TEILE[koerperTeil];
  const kMeta = kInfo.meta;
  const kAspekt = kInfo.breite / kInfo.hoehe;
  const schuppenK = schuppenFuer(kMeta, 'koerper', 1);
  const aspektKoerper = (kAspekt * schuppenK.bauchQ) / flankenHoehe(schuppenK);

  const gMeta = TEILE.glied.meta;
  const schuppenG = schuppenFuer(gMeta, 'glied', 1);
  const gAspekt = TEILE.glied.breite / TEILE.glied.hoehe;

  const radien = koerperRadien(geoRoh, km, st);
  const { koerperBogen, koerperLaenge, lamHinten, halsVerjuengt } = radien;

  const Pk = kMeta.schuppen.v1 - kMeta.schuppen.v0;
  const reihenKoerper = flankenHoehe(schuppenK) / schuppenK.bauchQ / Math.max(1e-3, Pk);
  let rumpfDurchmesser = 0;
  for (let i = geoRoh.index.huefte; i <= geoRoh.index.schulter; i++) {
    rumpfDurchmesser = Math.max(rumpfDurchmesser, (radien.koerperRO[i] ?? 0) + (radien.koerperRU[i] ?? 0));
  }
  const Pg = Math.max(1e-3, gMeta.schuppen.v1 - gMeta.schuppen.v0);
  const zeileGlied = Math.max(0.5 * st, (rumpfDurchmesser / reihenKoerper) * 0.8);
  const kachelGlied = (gAspekt / Pg) * zeileGlied;

  // Kopfabbildung vorab (Hörner und Stacheln hängen am gemalten Kopf); danach folgt das Halsende unter dem Kopf der Kopfrichtung
  const kopf = kopfAbbildung(a, geoRoh, km, radien.koerperRO, radien.koerperRU, lamHinten);
  const halsende = kopf.gelenk
    ? halsendeAmKopf(geoRoh.koerper, radien.koerperRO, radien.koerperRU, kopf.gelenk, (hinter) => {
      const r = halsRaum(km.meta.kontur, km.schnitt, km.schnitt.anker[0] + hinter / km.k, SCHNITT_WEICH);
      return { oben: r.oben * km.hoeheW, unten: r.unten * km.hoeheW };
    })
    : null;
  const geo = halsende ? { ...geoRoh, koerper: halsende.koerper } : geoRoh;
  const K = geo.koerper;
  const koerperRO = halsende?.rO ?? radien.koerperRO, koerperRU = halsende?.rU ?? radien.koerperRU;
  const halsGelenk: Zeichenplan['halsGelenk'] = kopf.gelenk && halsende
    ? { p: kopf.gelenk.p, index: halsende.index, radius: ((koerperRO[halsende.index] ?? 0) + (koerperRU[halsende.index] ?? 0)) / 2 }
    : null;

  const kontext: PlanTeileKontext = {
    a, geo, st, tuer, skelett, farben, schuppenG, zeileGlied, kachelGlied, koerperRO, koerperRU, koerperBogen, halsVerjuengt, neu,
  };

  // --- 0. Bodenschatten
  bodenschattenZeichnen(kontext);

  // --- 1. ferne Seite
  for (const f of alleFluegel(geo).filter((x) => x.fern)) fluegelZeichnen(kontext, f, FERN, fluegelName(f));
  hornZeichnen(kontext, geo.hoerner.fern, kopf.welt(kopf.meta.hornBasis.fern), FERN, 'horn-fern');
  geo.beine.fern.forEach((b, i) => {
    guertelZeichnen(kontext, b, FERN, `guertel-fern${i}`);
    beinZeichnen(kontext, b, FERN, `bein-fern${i}`);
  });

  // --- 2. Rückenkamm und Schwanzspitze (hinter dem Körper)
  rueckenZeichnen(kontext);
  // Spitze hinter dem Körper (auch beim auf der fernen Seite umgelegten Schwanz)
  if (!geo.schwanzVorn) spitzeZeichnen(kontext);

  // --- 3. Körperstreifen: Hals, Rumpf und Schwanz in einem Stück
  const koerperNetz = seil(K.mitte, K.norm, koerperRO, koerperRU, { kachel: { aspekt: aspektKoerper }, quer: KOERPER_QUER });
  // Skelett: kein Umschlag. Ohne Fleisch verdeckt der Rumpf die Wende nicht; umgeschlagen spränge die Wirbelkette dort
  // von der einen Seite des (unsichtbaren) Schwanzes auf die andere und setzte nicht mehr am Becken an. So läuft sie
  // durch die Wende durch, die Dornfortsätze zeigen danach nach außen (unten), wie bei einem in der Ebene gebogenen Schwanz.
  if (geo.schwanzWende > 0 && !skelett) {
    // um den Körper gelegter Schwanz: Rückenseite wieder nach oben (die Wende liegt verdeckt hinter dem Rumpf)
    const ecken = Math.min(koerperNetz.q.length, geo.schwanzWende * (KOERPER_QUER + 1));
    for (let i = 0; i < ecken; i++) {
      koerperNetz.q[i] = 1 - koerperNetz.q[i]!;
      koerperNetz.mu[2 * i + 1] = -koerperNetz.mu[2 * i + 1]!;
    }
  }
  const koerperMaterial: Material = {
    textur: koerperTeil, modus: 'schuppen', schuppen: schuppenK, haut: farben.haut, bauch: farben.bauchR, bauchAb: kMeta.bauchAb,
    ...farben.muster, rundung: skelett ? 0.65 : 1, schillern: farben.schillern, kontrast: KOERPER_KONTRAST[km.teil],
    ...(skelett ? { skelett: true } : {}),
    fadeS: geo.spitze ? undefined : [0, Math.min(0.1, (3 * st) / koerperLaenge)],
    fadeEnde: geo.kopf.ansatz === 'hinten'
      ? [1 - (lamHinten * 0.2) / koerperLaenge, 1]
      : [1 - (km.lamJ * 1.4) / koerperLaenge, 1 - (km.lamJ * 0.2) / koerperLaenge],
  };
  // Das Halsende hinter dem Kopfgelenk ist ein eigener Befehl: Die Gliederfigur hängt es an den Kopf.
  const zeile = 6 * KOERPER_QUER;
  const leibUndHalsende = (material: Material): void => {
    if (!halsGelenk) {
      neu('koerper', koerperNetz, material);
      return;
    }
    // Das erste Stück hinter dem Gelenk (bis zur halben Halshöhe) bleibt am Hals: Es füllt in der Gliederfigur die runde
    // Kappe des letzten Halsteils am Gelenk.
    let kappe = halsGelenk.index + 1;
    while (kappe < K.mitte.length - 1 && laenge(minus(K.mitte[kappe]!, halsGelenk.p)) < halsGelenk.radius) kappe++;
    const grenze = kappe * zeile;
    neu('koerper', { ...koerperNetz, idx: koerperNetz.idx.slice(0, grenze) }, material);
    neu(HALSENDE_BEFEHL, { ...koerperNetz, idx: koerperNetz.idx.slice(grenze) }, material);
  };
  if (skelett) {
    // Skelett: Der Streifen trägt über die ganze Länge nur die Wirbelsäule (oberes Band, Hals und Schwanz als Wirbelkette);
    // der offene Brustkorb liegt als zweiter Streifen nur zwischen Schulter und Hüfte darüber.
    const sk = { ...koerperMaterial, schuppen: { ...schuppenK, bauchQ: 1, vEnde: 1 }, bauchAb: -1 };
    leibUndHalsende({ ...sk, fadeQ: SKELETT_WIRBEL_Q });
    const s = (i: number): number => (koerperBogen[i] ?? 0) / koerperLaenge;
    const rand = 0.025;
    // Die Rippen blenden ganz innerhalb von Hüfte bis Schulter ein und aus: Dahinter kippt der Streifen in Hals und
    // Schwanz, und eine halb ausgeblendete Rippe stünde dort als helle Sichel neben dem Bein.
    neu(RIPPEN_BEFEHL, koerperNetz, { ...sk, fadeS: [s(geo.index.huefte), s(geo.index.huefte) + 2 * rand], fadeEnde: [s(geo.index.schulter) - 2 * rand, s(geo.index.schulter)] });
  } else {
    leibUndHalsende(koerperMaterial);
  }

  // --- 3b. umgelegter Schwanz auf der nahen Seite
  if (geo.schwanzVorn && geo.schwanzWende > 0) {
    const zeilen = Math.min(K.mitte.length - 1, geo.schwanzWende + 4);
    const vorn = { ...koerperNetz, idx: koerperNetz.idx.slice(0, zeilen * 6 * KOERPER_QUER) };
    const sVon = (koerperBogen[geo.schwanzWende] ?? 0) / koerperLaenge, sBis = (koerperBogen[zeilen] ?? 0) / koerperLaenge;
    neu('schwanz-vorn', vorn, { ...koerperMaterial, fadeEnde: [sVon, Math.max(sVon + 1e-4, sBis)] });
    spitzeZeichnen(kontext);
  }

  // --- 4. nahe Beine
  geo.beine.nah.forEach((b, i) => {
    guertelZeichnen(kontext, b, 1, `guertel-nah${i}`);
    beinZeichnen(kontext, b, 1, `bein-nah${i}`);
  });

  // --- 5. Kammstacheln (hinter dem Kopf), Kopf, Wangenstacheln, Barthaare, nahes Horn
  {
    const [vorn, hinten] = kopf.meta.kamm;
    const anzahl = geo.kopf.kamm.length;
    const entlang = normiert(minus(kopf.welt(vorn), kopf.welt(hinten)));
    geo.kopf.kamm.forEach((s, j) => {
      const t = (j + 0.5) / anzahl;
      const basis = kopf.welt([vorn[0] + (hinten[0] - vorn[0]) * t, vorn[1] + (hinten[1] - vorn[1]) * t]);
      stachelZeichnen(kontext, `kamm${j}`, basis, senkrecht(entlang), laenge(minus(s.spitze, s.basis)) * 1.05, farben.stachelR);
    });
  }
  const kopfMaterial: Material = {
    textur: kopf.teil, haut: farben.haut, bauch: farben.bauchR, bauchAb: 0.7, ...farben.muster, muster: farben.musterStaerke * 0.5,
    schillern: farben.schillern,
    ...(skelett ? { skelett: true } : {}),
    auge: skelett
      ? undefined
      : { mitte: kopf.meta.auge.mitte, radius: kopf.meta.auge.radius, rampe: rampe(a.auge, 0.55), zu: geo.augenZu },
    zahnMaske: !a.zaehne ? kopf.meta.zaehne : undefined,
  };
  for (const k of kopfBefehle(a, kopf, kopfMaterial, kieferWinkel)) neu(k.name, k.netz, k.material);
  if (!kopf.meta.wangenStachelnGemalt) geo.kopf.wangen.forEach((s, j) => {
    const basis = kopf.welt([kopf.meta.wange[0] - j * 0.06, kopf.meta.wange[1] + j * 0.05]);
    const richtungW = minus(s.spitze, s.basis);
    stachelZeichnen(kontext, `wange${j}`, basis, richtungW, laenge(richtungW) * 0.7, farben.stachelR, { fadeQ: [1, 0.9] });
  });
  if (geo.kopf.barthaare.length > 0 && !kopf.meta.barthaareGemalt) barthaareZeichnen(kontext, kopf);
  hornZeichnen(kontext, geo.hoerner.nah, kopf.welt(kopf.meta.hornBasis.nah), 1, 'horn-nah');

  // --- 6. nahe Flügel (das hintere Paar der Urschwinge unter dem vorderen)
  for (const f of alleFluegel(geo).filter((x) => !x.fern)) fluegelZeichnen(kontext, f, 1, fluegelName(f));

  const bbox = planGrenzen(a, geo, befehle, kopf, kieferWinkel);
  const portraet = portraetGrenzen(a, geo, befehle, kopf.kontur, koerperBogen, koerperLaenge, koerperRO, koerperRU, bbox);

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
    kopfAnsatz: geo.kopf.ansatz,
    koerper: K,
    halsGelenk,
  };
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
  /**
   * Kommt der Hals von hinten: Gelenk des Kopfes auf der sichtbaren Halsmitte (Welt), Halsachse des Kopfbildes dort
   * (Richtung zur Schnauze, waagrecht im Bild bei v = `anker[1]`) und Länge des Halsendes dahinter; sonst null.
   */
  gelenk: { p: Punkt; vor: Punkt; lam: number } | null;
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
  /** Schnitt „Kopf ohne Halsansatz“ für den Ansatz von hinten (je Kopfbild bzw. Schädel). */
  schnitt: KopfSchnitt;
}

/** Gitter des Kopfes (Spalten, Zeilen), wenn er am Hinterhaupt abgeschnitten wird: fein genug für eine schmale Schnittkante. */
const NETZ_HINTEN = [120, 80] as const;
/**
 * Querkoordinate des ganzen Kopfes, wenn der Hals von hinten kommt (dort ist er kein Stück der Halsröhre). Sie setzt die
 * Phase des Schillerns: Mit 0 (Rücken) schillerte der Kopf flieder, während die Halsflanke daneben himmelblau schillert.
 * Unter `bauchAb` des Kopfes, damit er keine Bauchlasur bekommt.
 */
const KOPF_Q_HINTEN = 0.15;

/**
 * Deckung des gemalten Kopfes, wenn der Hals von hinten kommt: Kopf ohne Halsansatz, abgeschnitten an der am Bild
 * abgelesenen Linie (`KOPF_SCHNITT`), mit einem schmalen weichen Rand.
 */
function hinterhauptDeckung(teil: KopfName, schnitt: KopfSchnitt): (u: number, v: number) => number {
  const { linie } = schnitt;
  const flaeche = schnittFlaeche(linie);
  const seiten = TEILE[teil].breite / TEILE[teil].hoehe;
  const rechne = (u: number, v: number): number => 1 - glatt01(schnittAbstand(u, v, linie, flaeche, seiten) / SCHNITT_WEICH + 0.5);
  const tafel = deckungsTafel(teil, schnitt, rechne);
  const [nu, nv] = NETZ_HINTEN;
  return (u, v) => {
    const i = u * nu, j = v * nv, ri = Math.round(i), rj = Math.round(j);
    return Math.abs(i - ri) < 1e-9 && Math.abs(j - rj) < 1e-9 && ri >= 0 && ri <= nu && rj >= 0 && rj <= nv ? tafel[rj * (nu + 1) + ri]! : rechne(u, v);
  };
}

const DECKUNGS_TAFELN = new WeakMap<KopfSchnitt, Map<KopfName, Float64Array>>();

/**
 * Deckung des Hinterhauptschnitts an den Ecken des Kopfnetzes (`NETZ_HINTEN`): Sie hängt nur vom Kopfbild und seinem
 * Schnitt ab, nicht vom Drachen, und wird darum je Kopf einmal gerechnet (sonst je Drache ~10⁴ Abstände zur Linie).
 */
function deckungsTafel(teil: KopfName, schnitt: KopfSchnitt, rechne: (u: number, v: number) => number): Float64Array {
  let je = DECKUNGS_TAFELN.get(schnitt);
  if (!je) DECKUNGS_TAFELN.set(schnitt, (je = new Map()));
  let t = je.get(teil);
  if (!t) {
    const [nu, nv] = NETZ_HINTEN;
    t = new Float64Array((nu + 1) * (nv + 1));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) t[j * (nu + 1) + i] = rechne(i / nu, j / nv);
    je.set(teil, t);
  }
  return t;
}

/** Deckung, wenn der Hals von unten kommt: Der Halsstumpf bleibt und blendet zum Bildrand hin aus. */
function stumpfDeckung(meta: KopfMeta, halsZeile: (v: number) => { u: number; b: number }): (u: number, v: number) => number {
  const vK = meta.halsAnfang;
  return (u, v) => {
    const stumpfMaske = 1 - glatt01((u - meta.kehle[0]) / (halsZeile(v).b * 0.2));
    return 1 - glatt01((v - (1 - (1 - vK) * 0.5)) / ((1 - vK) * 0.5)) * stumpfMaske;
  };
}

/** Maße des gemalten Kopfes in der Welt (ohne Halskurve). */
function kopfMasse(a: Aussehen, skelett: boolean): KopfMasse {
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
  const schnitt = skelett ? SKELETT_KOPF_SCHNITT : KOPF_SCHNITT[teil];
  return { teil, meta, k, hoeheW, halsZeile, lamJ, stumpf, halsHalbbreite: (halsZeile(meta.halsAnfang).b * k) / 2, schnitt };
}

/**
 * Geometrie mit geschnittenem Kopf an der Stelle des Standbilds (Gliederfigur: Der Kopf dreht sich als eigenes Teil, ein
 * gemalter Halsstumpf stünde dann hinter ihm). Kommt der Hals in der Pose von hinten, ist nichts zu tun. Kommt er von
 * unten, sitzt der Kopf, wo ihn der Kopf mit Stumpf hinsetzt (`Kopf.anker` = Anker des Schnitts), und das Halsende läuft
 * vom Beginn des Stumpfs zu diesem Gelenk (`halsZumKopf`); der Rückenkamm dort geht mit.
 */
export function geschnittenerKopf(a: Aussehen, geo: Geometrie, skelett = false): Geometrie {
  const km = kopfMasse(a, skelett);
  if (wirksamerAnsatz(geo.kopf.ansatz, km.schnitt) === 'hinten') return { ...geo, kopf: { ...geo.kopf, ansatz: 'hinten' } };
  const r = koerperRadien(geo, km, geo.statur);
  const anker = kopfAbbildung(a, geo, km, r.koerperRO, r.koerperRU).welt(km.schnitt.anker);
  const neu = halsZumKopf(geo.koerper, geo.index.schulter, anker, drehe([1, 0], kopfDrehwinkel(a, geo)), km.lamJ + km.stumpf, halsHinterGelenk(km));
  const K = geo.koerper;
  // Kammelemente auf dem neuen Halsende: gleiche Lage zur Mittellinie wie vorher
  const ruecken = geo.ruecken.map((e) => {
    const i = e.index, mo = K.mitte[i]!, mn = neu.mitte[i]!;
    if (mo === mn) return e;
    const to = K.tang[i]!, no = K.norm[i]!, tn = neu.tang[i]!, nn = neu.norm[i]!;
    const dreh = (v: Punkt): Punkt => plus(mal(tn, skalar(v, to)), mal(nn, skalar(v, no)));
    const ort = (p: Punkt): Punkt => plus(mn, dreh(minus(p, mo)));
    return { ...e, basis: ort(e.basis), n: dreh(e.n), t: dreh(e.t), umriss: e.umriss.map(ort) };
  });
  return { ...geo, koerper: neu, ruecken, kopf: { ...geo.kopf, ansatz: 'hinten', anker } };
}

/** Drehwinkel des gemalten Kopfes (Grad): Gen-Kopfwinkel und Drehung der Pose. */
const kopfDrehwinkel = (a: Aussehen, geo: Geometrie): number => a.kopfWinkel * 0.6 + geo.kopfDrehung;

/** Strecke, die der von hinten kommende Hals hinter dem Gelenk unter dem Kopf weiterläuft (Welt). */
const halsHinterGelenk = (km: KopfMasse): number => Math.max(km.lamJ, (km.schnitt.halsBis - km.schnitt.anker[0]) * km.k);

/**
 * Halsende zum Gelenk `ziel` des geschnittenen Kopfes: Bis `stumpfAb` vor dem Ende bleibt der Weg der Mittellinie, wie er
 * ist (dort gleicht der Hals dem Standbild). Danach läuft er in einem Bogen, der die Halsrichtung aufnimmt, zum Gelenk und
 * kommt dort in halber Kopfrichtung `vor` an; dahinter geht es `danach` geradeaus unter den Kopf. Die Stützstellen ab der
 * Schulter (`ab`) verteilen sich gleichmäßig über den neuen Weg; Radien und Kontrollwerte bleiben je Stützstelle.
 */
function halsZumKopf(K: Roehre, ab: number, ziel: Punkt, vor: Punkt, stumpfAb: number, danach: number): Roehre {
  const n = K.mitte.length;
  const bogen = bogenlaengen(K.mitte);
  const gesamt = bogen.at(-1) ?? 0;
  let i0 = n - 1;
  while (i0 > ab + 1 && gesamt - bogen[i0 - 1]! < stumpfAb) i0--;
  const A = K.mitte[i0 - 1]!, tA = K.tang[i0 - 1]!;
  const h = laenge(minus(ziel, A)) * 0.4;
  const b1 = plus(A, mal(tA, h)), b2 = minus(ziel, mal(normiert(plus(tA, vor)), h));
  const weg: Punkt[] = K.mitte.slice(ab, i0);
  const STUECKE = 48;
  for (let k = 1; k <= STUECKE; k++) {
    const t = k / STUECKE, u = 1 - t;
    weg.push(plus(plus(mal(A, u * u * u), mal(b1, 3 * u * u * t)), plus(mal(b2, 3 * u * t * t), mal(ziel, t * t * t))));
  }
  weg.push(plus(ziel, mal(vor, danach)));
  const wl = bogenlaengen(weg);
  const lang = wl.at(-1) ?? 0;
  // gleichmäßig über den ganzen Hals: Die Halsglieder (nach Bogenlänge geschnitten) bekommen gleich viele Stützstellen
  const mitte = [...K.mitte], norm = [...K.norm], tang = [...K.tang], oben = [...K.oben], unten = [...K.unten], s = [...K.s];
  for (let i = ab + 1; i < n; i++) {
    const r = punktBeiLaenge(weg, wl, ((i - ab) / (n - 1 - ab)) * lang);
    const t = normiert(minus(weg[Math.min(weg.length - 1, r.i + 1)]!, weg[r.i]!));
    const nn: Punkt = [-t[1], t[0]];
    const [, , rr, auf, abw] = K.s[i]!;
    mitte[i] = r.p;
    tang[i] = t;
    norm[i] = nn;
    oben[i] = plus(r.p, mal(nn, Math.max(0, rr) * auf));
    unten[i] = minus(r.p, mal(nn, Math.max(0, rr) * abw));
    s[i] = [r.p[0], r.p[1], rr, auf, abw];
  }
  return { s, mitte, norm, tang, oben, unten };
}

function kopfAbbildung(
  a: Aussehen, geo: Geometrie, km: KopfMasse, rO: readonly number[], rU: readonly number[], lamHinten = 0,
): KopfAbbildung {
  const { teil, meta, k, hoeheW, halsZeile, lamJ, stumpf } = km;
  const K = geo.koerper;
  const sn = Math.max(0.05, a.schnauze);
  const vK = meta.halsAnfang;
  const vonHinten = geo.kopf.ansatz === 'hinten';
  // Bildpunkt am Ende der Halsachse: unten der Beginn des gemalten Stumpfs, hinten der gemessene Anker am Hinterhaupt
  const [hu, vAnker] = vonHinten ? km.schnitt.anker : [halsZeile(vK).u, vK];
  const w = kopfDrehwinkel(a, geo);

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
  const halsJ = halsBei(vonHinten ? lamHinten : lamJ);
  const J = vonHinten && geo.kopf.anker ? { ...halsJ, p: geo.kopf.anker } : halsJ;
  const vorwaerts: Punkt = [J.n[1], -J.n[0]];
  const gesamtLaenge = lng.length > 0 ? (bogenlaengen(K.mitte).at(-1) ?? 0) : 0;

  const sa = meta.schnauzeAb;
  const xu = (u: number): number => (u < sa ? u - hu : sa - hu + (u - sa) * sn);
  const starr = (u: number, v: number): Punkt => plus(J.p, drehe([xu(u) * k, (vAnker - v) * hoeheW], w));
  const welt = (uv: UV): Punkt => starr(uv[0], uv[1]);

  const kehleU = meta.kehle[0];
  const deckung = vonHinten ? hinterhauptDeckung(teil, km.schnitt) : stumpfDeckung(meta, halsZeile);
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
    const lat = (u - z.u) / z.b;
    return { p: plus(h.p, mal(h.n, -lat * 2 * h.hw * 1.04)), lam, lat };
  };

  const netz = gitter(
    (u, v) => {
      const p0 = starr(u, v);
      const g = gewicht(u, v);
      return g > 0 ? lerp(p0, gebogen(u, v).p, g) : p0;
    },
    vonHinten ? NETZ_HINTEN[0] : 30,
    vonHinten ? NETZ_HINTEN[1] : 24,
    (u, v, p) => {
      const g = gewicht(u, v);
      const b = gebogen(u, v);
      const d = minus(p, J.p);
      const muStarr: Punkt = [gesamtLaenge - lamJ + skalar(d, vorwaerts), skalar(d, J.n) * 1.5];
      const muStumpf: Punkt = [gesamtLaenge - b.lam, -b.lat * 2 * 1.5 * halsBei(b.lam).hw];
      const mu = lerp(muStarr, muStumpf, g);
      const kehle = glatt01((v - (meta.kehle[1] - 0.06)) / 0.12) * (1 - glatt01((u - kehleU) / 0.06));
      const q = vonHinten ? KOPF_Q_HINTEN : klemme(b.lat + 0.5, 0, 1) * kehle;
      return { q, s: u, mu, al: deckung(u, v) };
    },
  );
  const abbilden = (uv: UV): Punkt => {
    const p0 = starr(uv[0], uv[1]);
    const g = gewicht(uv[0], uv[1]);
    return g > 0 ? lerp(p0, gebogen(uv[0], uv[1]).p, g) : p0;
  };
  const kiefer = Math.max(vK, meta.kehle[1]) + 0.02;
  const sichtbar = meta.kontur.filter((uv) => deckung(uv[0], uv[1]) > 0.5);
  const kopfTeil = [...meta.kontur.filter((uv) => uv[1] <= kiefer), meta.kehle];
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
  const gelenk = vonHinten ? { p: J.p, vor: drehe([1, 0], w), lam: lamHinten } : null;
  return { ...kb, meta, netz, welt, kontur: sichtbar.map(abbilden), tief: kopfTeil.map(abbilden), kiefer: kieferLage(kb), gelenk };
}
