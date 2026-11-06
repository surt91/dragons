/**
 * Zeichenplan: legt aus `Aussehen` + `Geometrie` alle bemalten Teile als Netze mit Material an.
 * Reine Funktion ohne GL und ohne DOM – der Renderer führt den Plan nur noch aus. Dadurch
 * lässt sich der gesamte Aufbau (inkl. Ersatzformen für fehlende Teile) in Node testen.
 *
 * Reihenfolge (hinten → vorne): Bodenschatten, ferne Seite (Flügel, Horn, Beine),
 * Rückenkamm und Schwanzspitze, Körperstreifen, nahe Beine, Kopfkamm, Kopf, Wangenstacheln,
 * Barthaare, nahes Horn, naher Flügel.
 */
import type { Aussehen, Hsl, MusterTyp } from '@drachen/kern';
import { flach, rampe } from '../farbe.ts';
import { bauen } from '../geometrie/bauen.ts';
import { bogenlaengen, type Kontrollpunkt, punktBeiLaenge, roehre } from '../geometrie/kurven.ts';
import type { Bein, Fluegel, Geometrie, Horn, Rechteck } from '../geometrie/typen.ts';
import { type Punkt, drehe, laenge, lerp, mal, minus, normiert, plus, senkrecht, skalar } from '../geometrie/vektor.ts';
import { TEILE, type KopfMeta, type TeilName, type UV } from '../teile/manifest.ts';
import { flankenHoehe, type Material, schuppenFuer } from './material.ts';
import { faecher, feld, gitter, linie, type Netz, netzGrenzen, seil } from './netz.ts';

export interface Befehl {
  name: string;
  netz: Netz;
  material: Material;
  /** Gehört nicht zur Figur (Bodenschatten) – zählt nicht für die Bildgrenzen. */
  schatten?: boolean;
}

export interface Zeichenplan {
  befehle: Befehl[];
  /** Grenzen aller Figurenteile in Welt-Einheiten (y nach oben), inkl. Boden bei y = 0. */
  bbox: Rechteck;
  schwebt: boolean;
  /** Turing-Muster: Typ, Seed und Welt-Einheiten pro Musterpixel. */
  muster: { typ: MusterTyp; seed: number; zelle: number };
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

// ---------------------------------------------------------------- Plan

export function zeichenplan(a: Aussehen, geo: Geometrie = bauen(a)): Zeichenplan {
  const st = geo.statur;
  const befehle: Befehl[] = [];
  const neu = (name: string, netz: Netz, material: Material, schatten = false): void => {
    if (netz.idx.length > 0) befehle.push({ name, netz, material, schatten });
  };

  // --- Farben (Gradient-Maps)
  const haut = rampe(a.farbe);
  const bauchR = rampe(a.bauch, 0.6);
  const musterR = rampe(hell(a.muster.farbe, Math.max(0.12, a.muster.farbe.l)), 0.25);
  const hornR = rampe(a.horn, 0.6);
  const membranR = rampe(a.haut, 0.5);
  const knochenR = rampe(hell(a.farbe, a.farbe.l * 0.8), 0.45);
  const stachelR = rampe(hell(a.farbe, a.farbe.l * 0.75), 0.4);
  const krallenR = rampe({ h: a.horn.h, s: a.horn.s * 0.8, l: Math.min(0.3, a.horn.l * 0.55) }, 0.55);
  const maehneHsl: Hsl = a.maehne ?? { h: a.haut.h, s: a.haut.s * 0.7, l: Math.min(0.92, a.haut.l + 0.15) };
  const maehneR = rampe(maehneHsl, 0.6);
  const musterStaerke = klemme(a.muster.kontrast * 1.4, 0, 1);
  const schillern = klemme(a.schillern, 0, 1);
  const musterStreckung: UV = a.muster.typ === 'streifen' ? [1, 2.2] : [1, 1];
  const muster = { musterRampe: musterR, muster: musterStaerke, musterStreckung };

  // --- Schuppen-Kachelung (feinere Schuppen als im Spike)
  const kMeta = TEILE.koerper.meta;
  const kAspekt = TEILE.koerper.breite / TEILE.koerper.hoehe;
  const schuppenK = schuppenFuer(kMeta, 'koerper', 3);
  const aspektKoerper = (kAspekt * schuppenK.bauchQ) / flankenHoehe(schuppenK);
  const schuppenG = schuppenFuer(kMeta, 'glied', 3);

  const K = geo.koerper;
  const koerperRO = K.s.map((x) => x[2] * x[3] * 1.1);
  const koerperRU = K.s.map((x) => x[2] * x[4] * 1.04);

  // Gliedmaßen: Schuppen in fester Weltgröße, etwas kleiner als am Rumpf
  const P = kMeta.schuppen.v1 - kMeta.schuppen.v0;
  const reihenKoerper = flankenHoehe(schuppenK) / schuppenK.bauchQ / P;
  let rumpfDurchmesser = 0;
  for (let i = geo.index.huefte; i <= geo.index.schulter; i++) {
    rumpfDurchmesser = Math.max(rumpfDurchmesser, (koerperRO[i] ?? 0) + (koerperRU[i] ?? 0));
  }
  const zeileGlied = Math.max(0.5 * st, (rumpfDurchmesser / reihenKoerper) * 0.72);
  const kachelGlied = (kAspekt / P) * zeileGlied;

  // ============================================================ Bausteine

  /** Röhre aus Kontrollpunkten als geschuppter Streifen (Beine, Flügelarm). */
  const gliedNetz = (ctrl: Kontrollpunkt[], proSeg = 9, faktor = 1.12): Netz => {
    const roe = roehre(ctrl, proSeg);
    const r = roe.s.map((x) => x[2] * faktor);
    return seil(roe.mitte, roe.norm, r, r, { welt: { kachel: kachelGlied, zeile: zeileGlied }, quer: 4 });
  };

  const kralle = (basis: Punkt, spitze: Punkt, helligkeit: number, name: string): void => {
    const d = minus(spitze, basis);
    const l = laenge(d);
    if (l < 1e-3) return;
    const hoeheW = l * 1.3, breiteW = hoeheW * (TEILE.stachel.breite / TEILE.stachel.hoehe) * 0.8;
    neu(name, sprite(basis, achsen(d, true), breiteW, hoeheW, [0.55, 0.95]), {
      textur: 'stachel', haut: krallenR, hell: helligkeit, kontrast: 1.1, schillern: 0,
    });
  };

  // ------------------------------------------------------------ Beine
  const beinZeichnen = (b: Bein, helligkeit: number, name: string): void => {
    const d = Math.max(0.5 * st, b.dicke);
    const n = K.norm[b.ankerIndex] ?? [0, 1];
    // eigenes Dickenprofil mit kräftigerem Oberschenkel; der Ansatz liegt tiefer im Körper
    const oben = plus(b.anker, mal(n, d * 0.7));
    const ctrl: Kontrollpunkt[] = b.vorne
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
      textur: 'koerper', modus: 'glied', schuppen: schuppenG, haut, ...muster, hell: helligkeit, rundung: 0.8, schillern,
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
    const kachel = S * 0.55;
    const tAspekt = TEILE.membran.breite / TEILE.membran.hoehe;
    // 1. Flughaut je Feld, radial vom Handgelenk W: die Adern laufen entlang der Finger
    // im Innenfeld blendet die Haut zum Rücken hin (Linie B → R) weich in den Körper
    const ruecken = minus(f.R, f.B);
    const rueckenN = normiert(senkrecht(ruecken));
    const ansatz = Math.max(3 * st, a.rumpfDicke * 0.22);
    f.felder.forEach((fe, j) => {
      const alpha = (_q: number, s: number, i: number): number => {
        if (!fe.innen || f.fern) return 1;
        const r = fe.rand[i]!;
        const p = lerp(f.W, r, s);
        const t = skalar(minus(p, f.B), ruecken) / Math.max(1e-6, skalar(ruecken, ruecken));
        if (t < -0.15 || t > 1.15) return 1;
        const abstand = Math.abs(skalar(minus(p, f.B), rueckenN));
        return 1 - 0.85 * (1 - glatt01(abstand / ansatz)) * (1 - glatt01((Math.abs(t - 0.5) - 0.5) / 0.15));
      };
      const netz = feld(f.W, fe.rand, 12, (_q, s, _p, bogen, radius) => [(bogen * s) / kachel, (s * radius * tAspekt) / kachel + j * 0.37], alpha);
      neu(`${name}-haut${j}`, netz, {
        textur: 'membran', modus: 'feld', feld: 1, haut: membranR, hell: helligkeit, deckung: 0.97, kontrast: 0.55, schillern: schillern * 0.6,
      });
    });
    // 2. Hinterkante als feine dunkle Linie
    const iF0 = f.hautUmriss.indexOf(f.F[0]!);
    const kante = f.hautUmriss.slice(iF0 + 1, f.hautUmriss.length - 1);
    if (kante.length > 2) {
      const l = linie(kante);
      const r = kante.map(() => 0.8 * st);
      neu(`${name}-kante`, seil(l.mitte, l.norm, r, r, { quer: 2 }), {
        textur: null, haut: flach(hell(a.haut, a.haut.l * 0.32)), hell: helligkeit, deckung: 0.55, kante: 0.5,
      });
    }
    // 3. Flügelarm: verjüngt, mit Muskelansatz an der Schulter und rundem Ellbogen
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
    // 4. Finger (Knochen mit Horn-Malerei), leicht gebogen
    f.knochen.slice(2).forEach((kn, j) => {
      const d0 = minus(kn.bis, kn.von);
      const quer = normiert([d0[1], -d0[0]]);
      const pts: Punkt[] = [];
      for (let i = 0; i <= 12; i++) {
        const u = i / 12;
        pts.push(plus(lerp(kn.von, kn.bis, u), mal(quer, Math.sin(u * Math.PI) * laenge(d0) * 0.045)));
      }
      const l = linie(pts);
      const r = pts.map((_, i) => kn.rVon * (1.55 - 0.35 * (i / 12)));
      neu(`${name}-finger${j}`, seil(l.mitte, l.norm, r, r, { u: [0.04, 1], flip: (l.norm[0]?.[1] ?? 0) < 0, quer: 2 }), {
        textur: 'horn', haut: knochenR, hell: helligkeit, kontrast: 0.9,
      });
    });
    neu(`${name}-arm`, gliedNetz(armCtrl, 8, 1.0), {
      textur: 'koerper', modus: 'glied', schuppen: schuppenG, haut, ...muster, hell: helligkeit, rundung: 0.9, schillern,
      fadeKreis: [R[0], R[1], 3 * k, 11 * k],
    });
    // Handgelenk: kleiner Knubbel, Daumenkralle
    const knubbel: Punkt[] = [];
    for (let i = 0; i <= 20; i++) knubbel.push(plus(W, mal(drehe([1, 0], (i / 20) * 360), 5 * k)));
    neu(`${name}-gelenk`, faecher(W, knubbel), { textur: null, haut, verlauf: [0.62, 0.38], hell: helligkeit, fadeQ: [1, 0.6] });
    kralle(W, f.daumen[1], helligkeit, `${name}-daumen`);
  };

  // ------------------------------------------------------------ Hörner
  const hornStreifen = (ctrl: Kontrollpunkt[], r0: number, helligkeit: number, name: string): void => {
    if (ctrl.length < 2 || r0 <= 0) return;
    const roe = roehre(ctrl, 5);
    const r = roe.mitte.map(() => r0);
    neu(name, seil(roe.mitte, roe.norm, r, r, { u: [0, 1], flip: (roe.norm[0]?.[1] ?? 0) < 0, quer: 2 }), {
      textur: 'horn', haut: hornR, hell: helligkeit, fadeS: [0.02, 0.12],
    });
  };
  const hornZeichnen = (h: Horn, versatz: Punkt, helligkeit: number, name: string): void => {
    const schiebe = (c: Kontrollpunkt): Kontrollpunkt => [c[0] + versatz[0], c[1] + versatz[1], c[2], c[3], c[4]];
    hornStreifen(h.ctrl.map(schiebe), (h.ctrl[0]?.[2] ?? 0) * 1.45, helligkeit, name);
    h.zinken.forEach((z, j) => hornStreifen(z.map(schiebe), (z[0]?.[2] ?? 0) * 1.5, helligkeit, `${name}-zinke${j}`));
  };

  // ============================================================ Ablauf

  // --- 0. Bodenschatten
  if (!geo.schwebt) {
    const rumpfX = K.mitte.slice(geo.index.huefte - 8, geo.index.kopf + 1).map((p) => p[0]);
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

  // --- 1. ferne Seite
  if (geo.fluegel) fluegelZeichnen(geo.fluegel.fern, FERN, 'fluegel-fern');

  // Kopfabbildung vorab (Hörner und Kammstacheln hängen am gemalten Kopf)
  const kopf = kopfAbbildung(a, geo, koerperRO, koerperRU);

  hornZeichnen(geo.hoerner.fern, minus(kopf.welt(kopf.meta.hornBasis.fern), geo.hoerner.fern.basis), FERN, 'horn-fern');
  geo.beine.fern.forEach((b, i) => beinZeichnen(b, FERN, `bein-fern${i}`));

  // --- 2. Rückenkamm und Schwanzspitze (hinter dem Körper)
  rueckenZeichnen();
  spitzeZeichnen();

  // --- 3. Körperstreifen: Hals, Rumpf und Schwanz in einem Stück
  const koerperLaenge = bogenlaengen(K.mitte).at(-1) ?? 1;
  neu('koerper', seil(K.mitte, K.norm, koerperRO, koerperRU, { kachel: { aspekt: aspektKoerper }, quer: 6 }), {
    textur: 'koerper', modus: 'schuppen', schuppen: schuppenK, haut, bauch: bauchR, bauchAb: kMeta.bauchAb, ...muster,
    rundung: 1, schillern,
    // ohne Schwanzspitze läuft das Schwanzende weich aus statt hart abgeschnitten
    fadeS: geo.spitze ? undefined : [0, Math.min(0.2, (a.schwanzDicke * 0.9 + 6 * st) / koerperLaenge)],
  });

  // --- 4. nahe Beine
  geo.beine.nah.forEach((b, i) => beinZeichnen(b, 1, `bein-nah${i}`));

  // --- 5. Kopfkamm (hinter dem Kopf), Kopf, Wangenstacheln, Barthaare, nahes Horn
  {
    const [vorn, hinten] = kopf.meta.kamm;
    const anzahl = geo.kopf.kamm.length;
    geo.kopf.kamm.forEach((s, j) => {
      const t = (j + 0.6) / (anzahl + 0.4);
      const basis = kopf.welt([vorn[0] + (hinten[0] - vorn[0]) * t, vorn[1] + (hinten[1] - vorn[1]) * t]);
      const entlang = normiert(minus(kopf.welt(vorn), kopf.welt(hinten)));
      const h = laenge(minus(s.spitze, s.basis)) * 1.1;
      const ax = { ex: entlang, ey: senkrecht(entlang) };
      neu(`kamm${j}`, sprite(basis, ax, h * (TEILE.stachel.breite / TEILE.stachel.hoehe), h, [0.55, 0.92]), {
        textur: 'stachel', haut: stachelR,
      });
    });
  }
  neu('kopf', kopf.netz, {
    textur: kopf.teil, haut, bauch: bauchR, bauchAb: 0.7, ...muster, muster: musterStaerke * 0.5, schillern,
    auge: { mitte: kopf.meta.auge.mitte, radius: kopf.meta.auge.radius, rampe: rampe(a.auge, 0.55) },
    zahnMaske: !a.zaehne ? kopf.meta.zaehne : undefined,
  });
  geo.kopf.wangen.forEach((s, j) => {
    const basis = kopf.welt([kopf.meta.wange[0] - j * 0.06, kopf.meta.wange[1] + j * 0.05]);
    const richtungW = minus(s.spitze, s.basis);
    const h = laenge(richtungW) * 0.75;
    neu(`wange${j}`, sprite(basis, achsen(richtungW), h * (TEILE.stachel.breite / TEILE.stachel.hoehe) * 0.6, h, [0.55, 0.95], 4), {
      textur: 'stachel', haut: stachelR, fadeQ: [1, 0.86], schillern: schillern * 0.5,
    });
  });
  if (geo.kopf.barthaare.length > 0) {
    const versatz = minus(kopf.welt(kopf.meta.maul), geo.kopf.barthaare[0]![0] ? [geo.kopf.barthaare[0]![0]![0], geo.kopf.barthaare[0]![0]![1]] : [0, 0]);
    geo.kopf.barthaare.forEach((ctrl, j) => {
      // leicht nach unten hängend (Schwerkraft), sonst wie in der Geometrie
      const laengeB = ctrl.length > 1 ? laenge(minus([ctrl.at(-1)![0], ctrl.at(-1)![1]], [ctrl[0]![0], ctrl[0]![1]])) : 0;
      const pts = ctrl.map((c, i): Punkt => {
        const t = ctrl.length > 1 ? i / (ctrl.length - 1) : 0;
        return [c[0] + versatz[0], c[1] + versatz[1] - t * t * laengeB * 0.28];
      });
      const roe = roehre(pts.map((p, i) => [p[0], p[1], ctrl[i]![2], 1, 1] as const), 5);
      straehne(`barthaar${j}`, roe.mitte, (ctrl[0]?.[2] ?? 1) * 1.5, 1);
    });
  }
  hornZeichnen(geo.hoerner.nah, minus(kopf.welt(kopf.meta.hornBasis.nah), geo.hoerner.nah.basis), 1, 'horn-nah');

  // --- 6. naher Flügel
  if (geo.fluegel) fluegelZeichnen(geo.fluegel.nah, 1, 'fluegel-nah');

  // --- Grenzen
  const bbox: Rechteck = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const b of befehle) {
    if (b.schatten) continue;
    const g = netzGrenzen(b.netz);
    if (!g || ![g.minX, g.minY, g.maxX, g.maxY].every(Number.isFinite)) continue;
    bbox.minX = Math.min(bbox.minX, g.minX);
    bbox.minY = Math.min(bbox.minY, g.minY);
    bbox.maxX = Math.max(bbox.maxX, g.maxX);
    bbox.maxY = Math.max(bbox.maxY, g.maxY);
  }
  if (!Number.isFinite(bbox.minX)) Object.assign(bbox, geo.bbox);
  if (!geo.schwebt) bbox.minY = Math.min(bbox.minY, 0);

  return {
    befehle,
    bbox,
    schwebt: geo.schwebt,
    muster: { typ: a.muster.typ, seed: a.muster.seed, zelle: 3.1 * klemme(a.muster.groesse, 0.05, 20) * st },
  };

  // ============================================================ Rücken & Spitze (Hoisting)

  function rueckenZeichnen(): void {
    if (geo.ruecken.length === 0) return;
    switch (geo.rueckenTyp) {
      case 'stacheln':
        geo.ruecken.forEach((r, j) => {
          const hoeheW = r.h * 1.55, breiteW = hoeheW * (TEILE.stachel.breite / TEILE.stachel.hoehe);
          const basis = minus(r.basis, mal(r.n, 3 * st));
          neu(`stachel${j}`, sprite(basis, { ex: r.t, ey: senkrecht(r.t) }, breiteW, hoeheW, [0.55, 0.97]), {
            textur: 'stachel', haut: stachelR, schillern: schillern * 0.5,
          });
        });
        break;
      case 'platten': {
        // Ersatzform: Plattenumriss aus der Geometrie, gefüllt mit einem deckenden Ausschnitt der Spaten-Malerei
        const [u0, v0, u1, v1] = TEILE.spaten.meta.flaeche;
        const plattenR = rampe(hell(a.farbe, a.farbe.l * 0.82), 0.5);
        geo.ruecken.forEach((r, j) => {
          // höher und etwas breiter als die Geometrie, damit die Platten über dem gemalten Rücken stehen
          const hoch = 1.9, breit = 1.3;
          const umrissGross = r.umriss.map((p) => {
            const d = minus(p, r.basis);
            return plus(r.basis, plus(mal(r.t, skalar(d, r.t) * breit), mal(r.n, skalar(d, r.n) * hoch)));
          });
          r = { ...r, h: r.h * hoch, breite: r.breite * breit, umriss: umrissGross };
          const zentrum = plus(r.basis, mal(r.n, r.h * 0.15));
          const uvVon = (p: Punkt): Punkt => {
            const d = minus(p, r.basis);
            const x = skalar(d, r.t) / Math.max(1e-3, r.breite * 2) + 0.5;
            const y = skalar(d, r.n) / Math.max(1e-3, r.h);
            return [u0 + (u1 - u0) * klemme(x, 0, 1), v1 - (v1 - v0) * klemme(y, 0, 1)];
          };
          neu(`platte${j}`, faecher(zentrum, [...r.umriss, r.umriss[0]!], uvVon), {
            textur: 'spaten', haut: plattenR, kontrast: 0.9, randDunkel: 0.45, fadeQ: [0.98, 0.9],
          });
          const l = linie(r.umriss.slice(0, Math.max(2, r.umriss.length - 1)));
          const w = l.mitte.map(() => 0.9 * st);
          neu(`platte${j}-kontur`, seil(l.mitte, l.norm, w, w, { quer: 2 }), {
            textur: null, haut: flach(hell(a.farbe, a.farbe.l * 0.3)), deckung: 0.6, kante: 0.5,
          });
        });
        break;
      }
      case 'maehne':
        maehneZeichnen();
        break;
    }
  }

  /**
   * Ersatzform Mähne: durchgehendes Haarband entlang des Rückens. Jeder Querschnitt ist ein
   * nach hinten gekämmtes Haarbüschel; die Höhe folgt einem Sägezahn, so entstehen
   * flammenartige Büschel. Die Haarlinien sind stark gestreckte Flughaut-Malerei.
   */
  function maehneZeichnen(): void {
    const el = geo.ruecken;
    const erstes = el[0], letztes = el[el.length - 1];
    if (!erstes || !letztes) return;
    const abstandEl = el.length > 1 ? laenge(minus(el[1]!.basis, erstes.basis)) : erstes.breite * 2;
    const lng = bogenlaengen(K.mitte);
    const i0 = Math.max(1, erstes.index - 4), i1 = Math.min(K.mitte.length - 2, letztes.index + 4);
    const hoeheBei = (i: number): number => {
      // Höhe der Elemente stückweise linear über den Index
      let h = erstes.h;
      for (let k = 0; k < el.length; k++) {
        const e = el[k]!;
        if (e.index <= i) h = e.h;
        const nxt = el[k + 1];
        if (nxt && e.index <= i && i <= nxt.index) h = e.h + ((nxt.h - e.h) * (i - e.index)) / Math.max(1, nxt.index - e.index);
      }
      return h;
    };
    const mitte: Punkt[] = [], richtungen: Punkt[] = [], radien: number[] = [];
    for (let i = i0; i <= i1; i++) {
      const n = K.norm[i]!, t = K.tang[i]!;
      const basis = plus(K.mitte[i]!, mal(n, (koerperRO[i] ?? 0) * 0.8));
      const rand = Math.min(1, (i - i0) / 10, (i1 - i) / 6);
      const zahn = (lng[i]! - lng[i0]!) / Math.max(1e-6, abstandEl * 0.8);
      const h = hoeheBei(i) * 1.75 * (0.5 + 0.5 * Math.pow(zahn - Math.floor(zahn), 0.6)) * glatt01(rand);
      const spitze = plus(basis, plus(mal(n, h * 0.62), mal(t, -h * 1.05)));
      mitte.push(lerp(basis, spitze, 0.5));
      richtungen.push(normiert(minus(spitze, basis)));
      radien.push(Math.max(1e-3, laenge(minus(spitze, basis)) / 2));
    }
    neu('maehne', seil(mitte, richtungen, radien, radien, { quer: 6, u: [0, (lng[i1]! - lng[i0]!) / (6 * st)], v: [0, 0.12] }), {
      textur: 'membran', haut: maehneR, kontrast: 0.65, rundung: 1, fadeQ: [0, 0.2], schillern: schillern * 0.6,
    });
  }

  /**
   * Haarsträhne (Barthaare): weiche dunkle Kontur, darüber die Strähne mit feinen Haarlinien
   * (stark gestreckte Flughaut-Malerei), Oberseite hell, Unterseite dunkler.
   */
  function straehne(name: string, pts: Punkt[], r0: number, helligkeit: number): void {
    const l = linie(pts);
    // Normale nach oben drehen, damit q = 0 die Oberseite ist
    const mittelY = l.norm.reduce((x, n) => x + n[1], 0);
    const norm = mittelY < 0 ? l.norm.map((n): Punkt => [-n[0], -n[1]]) : l.norm;
    const r = pts.map((_, i) => Math.max(0.3 * st, r0 * Math.pow(1 - i / Math.max(1, pts.length - 1), 0.85)));
    const kontur = r.map((x) => x + 0.8 * st);
    neu(`${name}-kontur`, seil(l.mitte, norm, kontur, kontur, { quer: 3 }), {
      textur: null, haut: flach(hell(maehneHsl, maehneHsl.l * 0.5)), deckung: 0.28, kante: 0.5, hell: helligkeit,
    });
    neu(name, seil(l.mitte, norm, r, r, { quer: 4, u: [0, 0.08], v: [0.1, 0.7] }), {
      textur: 'membran', haut: maehneR, kontrast: 0.45, kante: 0.18, rundung: 0.9, hell: helligkeit, schillern: schillern * 0.6,
    });
  }

  function spitzeZeichnen(): void {
    const sp = geo.spitze;
    if (!sp) return;
    if (sp.typ === 'spaten' || sp.typ === 'stachel') {
      const teil: TeilName = sp.typ === 'stachel' ? 'giftstachel' : 'spaten';
      const meta = TEILE[teil].meta;
      const breiteW = sp.w * 1.35, hoeheW = breiteW / (TEILE[teil].breite / TEILE[teil].hoehe);
      let oben = senkrecht(sp.d);
      if (oben[1] < 0) oben = mal(oben, -1);
      neu('schwanzspitze', sprite(minus(sp.p, mal(sp.d, breiteW * 0.3)), { ex: sp.d, ey: oben }, breiteW, hoeheW, [0, meta.ankerV], 4), {
        textur: teil, haut: rampe(hell(a.farbe, a.farbe.l * 0.85), 0.45), fadeS: [0, 0.3], schillern: schillern * 0.5,
      });
    } else if (sp.typ === 'keule') {
      // Ersatzform: Knauf mit Hornstacheln. Die Stacheln sind gemalte Rückenstacheln,
      // der Knauf ist ein Kreis mit deckender Stachel-Malerei in Körperfarbe.
      const zentrum = plus(sp.p, mal(sp.d, sp.w * 0.28));
      const rK = sp.w * 0.4;
      const hornHell = rampe(hell(a.horn, klemme(a.horn.l * 1.3, 0.35, 0.85)), 0.55);
      for (let k = 0; k < 7; k++) {
        const w = -120 + k * 40;
        const aus = drehe(sp.d, w);
        const h = sp.w * (k % 2 === 0 ? 0.55 : 0.42);
        neu(`keule-stachel${k}`, sprite(plus(zentrum, mal(aus, rK * 0.6)), { ex: senkrecht(aus), ey: aus }, h * 0.75, h, [0.55, 0.95]), {
          textur: 'stachel', haut: hornHell,
        });
      }
      const [u0, v0, u1, v1] = TEILE.stachel.meta.flaeche;
      const kreis: Punkt[] = [];
      for (let k = 0; k <= 32; k++) kreis.push(plus(zentrum, mal(drehe(sp.d, (k / 32) * 360), rK * (1 + 0.06 * Math.cos(k * 1.7)))));
      const uvVon = (p: Punkt): Punkt => {
        const d = minus(p, zentrum);
        return [u0 + (u1 - u0) * klemme(0.5 + d[0] / (rK * 2.2), 0, 1), v0 + (v1 - v0) * klemme(0.5 - d[1] / (rK * 2.2), 0, 1)];
      };
      neu('schwanzkeule', faecher(zentrum, kreis, uvVon), {
        textur: 'stachel', haut: rampe(hell(a.farbe, a.farbe.l * 0.85), 0.5), kontrast: 1.2, randDunkel: 0.45, fadeQ: [1, 0.9],
        ...muster, schillern,
      });
    } else if (sp.typ === 'quaste') {
      // Ersatzform: Haarfächer – radiale Haare vom Schwanzende mit flammenartigem Rand
      const apex = minus(sp.p, mal(sp.d, sp.w * 0.2));
      const rand: Punkt[] = [];
      for (let k = 0; k <= 40; k++) {
        const t = k / 40;
        const winkel = (t - 0.5) * 84 - 10;
        const zahn = t * 7;
        const r = sp.w * (0.95 + 0.6 * Math.pow(zahn - Math.floor(zahn), 0.7)) * (1 - 0.35 * Math.abs(2 * t - 1) ** 2);
        rand.push(plus(apex, mal(drehe(sp.d, winkel), r)));
      }
      neu('quaste', feld(apex, rand, 10, (q, s2) => [q * 3, s2 * 0.12]), {
        textur: 'membran', haut: maehneR, kontrast: 0.65, fadeS: [1, 0.6], schillern: schillern * 0.6,
      });
    }
  }
}

// ---------------------------------------------------------------- Kopf

interface KopfAbbildung {
  teil: TeilName;
  meta: KopfMeta;
  netz: Netz;
  /** Bildkoordinate (u, v) des gemalten Kopfes → Welt (starrer Teil). */
  welt: (uv: UV) => Punkt;
}

/**
 * Gemalter Kopf per Gitterverformung: Schnauze gestreckt, Höhe nach Genen. Neu gegenüber dem
 * Spike: Der Halsstumpf des Bildes biegt sich entlang der Halskurve und nimmt deren Breite an,
 * die Kehle bekommt die Bauchfarbe und der Stumpf blendet weich in den Hals über.
 */
function kopfAbbildung(a: Aussehen, geo: Geometrie, rO: readonly number[], rU: readonly number[]): KopfAbbildung {
  // Bis die neuen Köpfe aus der Teilebibliothek eingebaut sind: funke/himmel → schlank, wurm → kräftig
  const teil: TeilName = a.kopfTyp === 'kraeftig' || a.kopfTyp === 'wurm' ? 'kopf-kraeftig' : 'kopf-schlank';
  const info = TEILE[teil];
  const meta = info.meta;
  const A = info.breite / info.hoehe;
  const K = geo.koerper;
  const L = Math.max(1e-3, a.kopfLaenge), H = Math.max(1e-3, a.kopfHoehe);
  const sn = Math.max(0.05, a.schnauze);
  const hu = meta.hals[0], hb = meta.halsBreite, vK = meta.halsAnfang;
  const k = (0.98 * L) / (meta.nase - hu); // Welt-Einheiten pro Bildbreite
  const hoeheW = (k / A) * (H / L / meta.verhaeltnis);
  const w = a.kopfWinkel * 0.6;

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
  const lamJ = a.halsDicke * 0.35;
  const J = halsBei(lamJ);
  const stumpf = (1 - vK) * hoeheW * 1.25;
  // Tangente zum Kopf hin (die Normale ist die um +90° gedrehte Tangente)
  const vorwaerts: Punkt = [J.n[1], -J.n[0]];
  const gesamtLaenge = (() => {
    const l = bogenlaengen(K.mitte);
    return l[l.length - 1] ?? 0;
  })();

  const xu = (u: number): number => (u < 0.55 ? u - hu : 0.55 - hu + (u - 0.55) * sn);
  const starr = (u: number, v: number): Punkt => plus(J.p, drehe([xu(u) * k, (vK - v) * hoeheW], w));
  const welt = (uv: UV): Punkt => starr(uv[0], uv[1]);

  const kehleU = hu + hb * 0.5;
  const gewicht = (u: number, v: number): number => {
    const sigma = (v - vK) / (1 - vK);
    if (sigma <= 0) return 0;
    const kiefer = 1 - glatt01((u - kehleU) / (hb * 0.3));
    return glatt01(sigma) * kiefer;
  };
  const gebogen = (u: number, v: number): { p: Punkt; lam: number; lat: number } => {
    const sigma = klemme((v - vK) / (1 - vK), 0, 1);
    const lam = lamJ + sigma * stumpf;
    const h = halsBei(lam);
    const lat = (u - hu) / hb; // −0,5 Nacken … +0,5 Kehle
    return { p: plus(h.p, mal(h.n, -lat * 2 * h.hw * 1.04)), lam, lat };
  };

  const netz = gitter(
    (u, v) => {
      const p0 = starr(u, v);
      const g = gewicht(u, v);
      return g > 0 ? lerp(p0, gebogen(u, v).p, g) : p0;
    },
    26,
    20,
    (u, v, p) => {
      const g = gewicht(u, v);
      const b = gebogen(u, v);
      // Musterkoordinate stetig zum Halsstreifen (Bogenlänge längs, Abstand quer)
      const d = minus(p, J.p);
      const muStarr: Punkt = [gesamtLaenge - lamJ + skalar(d, vorwaerts), skalar(d, J.n) * 1.5];
      const muStumpf: Punkt = [gesamtLaenge - b.lam, -b.lat * 2 * 1.5 * halsBei(b.lam).hw];
      const mu = lerp(muStarr, muStumpf, g);
      // Bauchfarbe an der Kehle: Querposition im Stumpf, nach oben zum Kiefer hin ausgeblendet
      const kehle = glatt01((v - (meta.kehle[1] - 0.14)) / 0.16) * (1 - glatt01((u - meta.kehle[0]) / 0.08));
      const q = klemme(b.lat + 0.5, 0, 1) * kehle;
      // Stumpf weich in den Hals überblenden
      const stumpfMaske = 1 - glatt01((u - kehleU) / (hb * 0.25));
      const al = 1 - glatt01((v - (1 - (1 - vK) * 0.45)) / ((1 - vK) * 0.45)) * stumpfMaske;
      return { q, s: u, mu, al };
    },
  );
  return { teil, meta, netz, welt };
}
