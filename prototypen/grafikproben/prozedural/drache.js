/*
 * Prozeduraler Drachengenerator – gemeinsame Geometrie für die Stilproben A, B und D1.
 *
 * Ein Drache wird vollständig aus einem Parameter-Objekt („Phänotyp“) erzeugt:
 * Wirbelsäulen-Kurve mit Dickenprofil → Körper; daran hängen Kopf, Hörner, Beine,
 * Flügel, Rückenstacheln und Schwanzspitze als parametrische Module.
 *
 * Intern wird mit y nach oben gerechnet (Boden bei y = 0); bei der Ausgabe als
 * SVG-Pfad wird y gespiegelt.
 */
(function (global) {
  'use strict';

  // ---------------------------------------------------------------- Zufall
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rng) {
    let u = 0;
    while (u === 0) u = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
  }

  // ---------------------------------------------------------------- Vektoren
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
    mul: (a, s) => [a[0] * s, a[1] * s],
    len: (a) => Math.hypot(a[0], a[1]),
    norm: (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; },
    dir: (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)],
    rot: (a, deg) => {
      const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
      return [a[0] * c - a[1] * s, a[0] * s + a[1] * c];
    },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
  };

  // ------------------------------------------------- Kurven und Pfadausgabe
  /** Catmull-Rom über Zahlen-Arrays beliebiger Länge (x, y, Radius, …). */
  function catmull(pts, proSegment, geschlossen) {
    const n = pts.length, out = [];
    const get = (i) => (geschlossen ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
    const segs = geschlossen ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      for (let j = 0; j < proSegment; j++) {
        const t = j / proSegment, t2 = t * t, t3 = t2 * t;
        out.push(p1.map((_, k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    if (!geschlossen) out.push(pts[n - 1].slice());
    return out;
  }

  const rund = (x) => Math.round(x * 10) / 10;
  const P = (p) => rund(p[0]) + ' ' + rund(-p[1]);
  function poly(pts, zu = true) {
    return 'M' + pts.map(P).join('L') + (zu ? 'Z' : '');
  }
  function glatt(pts, zu = true, n = 6) {
    return poly(catmull(pts.map((p) => [p[0], p[1]]), n, zu), zu);
  }
  function ellipse(c, rx, ry, winkel, n = 28) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push(V.add(c, V.rot([Math.cos(a) * rx, Math.sin(a) * ry], winkel)));
    }
    return pts;
  }

  // ------------------------------------------------------------- Röhren
  /** Röhre entlang einer Mittellinie. ctrl: [x, y, r, oben, unten] je Kontrollpunkt. */
  function roehre(ctrl, n = 8) {
    const s = catmull(ctrl, n, false);
    const mitte = [], norm = [], tang = [], oben = [], unten = [];
    for (let i = 0; i < s.length; i++) {
      const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)];
      const t = V.norm([b[0] - a[0], b[1] - a[1]]);
      const nn = [-t[1], t[0]];
      const c = [s[i][0], s[i][1]], r = Math.max(0, s[i][2]);
      mitte.push(c); norm.push(nn); tang.push(t);
      oben.push(V.add(c, V.mul(nn, r * s[i][3])));
      unten.push(V.sub(c, V.mul(nn, r * s[i][4])));
    }
    return { s, mitte, norm, tang, oben, unten };
  }

  function kappe(roe, i, richtung) {
    // Halbkreis um Punkt i; richtung −1 = Anfangskappe, +1 = Endkappe
    const [, , r, up, lo] = roe.s[i];
    const c = roe.mitte[i], n = roe.norm[i], t = roe.tang[i];
    const pts = [];
    for (let k = 1; k < 10; k++) {
      const th = (k / 10) * Math.PI;
      const cs = Math.cos(th);
      const radius = cs > 0 ? r * up : r * lo;
      pts.push(V.add(V.add(c, V.mul(n, cs * radius * (richtung > 0 ? 1 : -1))), V.mul(t, richtung * Math.sin(th) * r)));
    }
    return pts;
  }

  function umriss(roe, kappeAnfang = false, kappeEnde = false) {
    const last = roe.s.length - 1;
    let pts = roe.oben.slice();
    if (kappeEnde) pts = pts.concat(kappe(roe, last, +1));
    pts = pts.concat(roe.unten.slice().reverse());
    if (kappeAnfang) pts = pts.concat(kappe(roe, 0, -1));
    return pts;
  }

  /** Band entlang der Röhre zwischen zwei relativen Abständen (−1 = Unterkante, +1 = Oberkante). */
  function band(roe, von, bis, i0 = 0, i1 = roe.s.length - 1) {
    const f = (x, i) => (typeof x === 'function' ? x(i) : x);
    const off = (i, a) => {
      const [, , r, up, lo] = roe.s[i];
      return V.add(roe.mitte[i], V.mul(roe.norm[i], a >= 0 ? a * r * up : a * r * lo));
    };
    const A = [], B = [];
    for (let i = i0; i <= i1; i++) { A.push(off(i, f(von, i))); B.push(off(i, f(bis, i))); }
    return A.concat(B.reverse());
  }

  function ik(a, b, l1, l2, knieVorne) {
    const d = V.sub(b, a);
    const dist = Math.min(V.len(d), (l1 + l2) * 0.999);
    const ang = Math.atan2(d[1], d[0]);
    const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
    const A = Math.acos(Math.max(-1, Math.min(1, cosA)));
    const w = ang + (knieVorne ? A : -A);
    return [a[0] + l1 * Math.cos(w), a[1] + l1 * Math.sin(w)];
  }

  function turtle(start, segmente) {
    // segmente: [{len, winkel, r, up, lo}] → Kontrollpunkte
    const pts = [];
    let p = start;
    for (const s of segmente) {
      p = V.add(p, V.mul(V.dir(s.winkel), s.len));
      pts.push([p[0], p[1], s.r, s.up, s.lo]);
    }
    return pts;
  }

  // ------------------------------------------------------------- Farben
  function hsl(c, dl = 0, ds = 0, dh = 0) {
    const l = Math.max(0, Math.min(1, c.l + dl)), s = Math.max(0, Math.min(1, c.s + ds));
    return `hsl(${Math.round(c.h + dh)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
  }

  // ------------------------------------------------------------- Arten
  const ARTEN = {
    glutdrache: {
      name: 'Glutdrache', latein: 'Draco ignifer', bauplan: 'vierbeiner',
      rumpfLaenge: 150, rumpfDicke: 40, rumpfNeigung: 3, rumpfWoelbung: 9, rumpfWelle: 0, rumpfFrequenz: 1,
      beinHoehe: 84, beinDicke: 1.0,
      halsLaenge: 122, halsDicke: 20, halsWinkel: 50, halsS: 30,
      kopfLaenge: 72, kopfHoehe: 37, schnauze: 1.0, kopfWinkel: -18,
      schwanzLaenge: 235, schwanzDicke: 23, schwanzSenkung: 28, schwanzFrequenz: 1.3, schwanzPhase: 0.05,
      hornTyp: 'gebogen', hornLaenge: 56, hornBreite: 11, hornKruemmung: 0.85,
      kamm: 0, wangenStacheln: 3, zaehne: true, barthaare: 0,
      rueckenTyp: 'stacheln', rueckenGroesse: 13,
      schwanzSpitze: 'spaten', spitzenGroesse: 34,
      fluegel: 1.0, fluegelHebung: 0, fluegelFinger: 4,
      farbe: { h: 8, s: 0.76, l: 0.47 }, bauch: { h: 40, s: 0.85, l: 0.6 },
      muster: { typ: 'flecken', kontrast: 0.5, groesse: 1.0, h: 0, s: 0.75, l: 0.28 },
      haut: { h: 20, s: 0.8, l: 0.56 }, horn: { h: 32, s: 0.22, l: 0.3 }, auge: { h: 46 },
    },
    wyvern: {
      name: 'Wyvern', latein: 'Wyvernus aculeatus', bauplan: 'wyvern',
      rumpfLaenge: 112, rumpfDicke: 28, rumpfNeigung: 16, rumpfWoelbung: 6, rumpfWelle: 0, rumpfFrequenz: 1,
      beinHoehe: 70, beinDicke: 0.85,
      halsLaenge: 92, halsDicke: 12, halsWinkel: 52, halsS: 30,
      kopfLaenge: 56, kopfHoehe: 24, schnauze: 1.3, kopfWinkel: -8,
      schwanzLaenge: 270, schwanzDicke: 15, schwanzSenkung: 24, schwanzFrequenz: 1.4, schwanzPhase: 0.0,
      hornTyp: 'gerade', hornLaenge: 26, hornBreite: 6, hornKruemmung: 0.35,
      kamm: 4, wangenStacheln: 2, zaehne: false, barthaare: 0,
      rueckenTyp: 'stacheln', rueckenGroesse: 7,
      schwanzSpitze: 'stachel', spitzenGroesse: 30,
      fluegel: 1.3, fluegelHebung: 6, fluegelFinger: 3,
      farbe: { h: 172, s: 0.5, l: 0.38 }, bauch: { h: 140, s: 0.45, l: 0.78 },
      muster: { typ: 'streifen', kontrast: 0.55, groesse: 0.8, h: 185, s: 0.6, l: 0.2 },
      haut: { h: 150, s: 0.4, l: 0.7 }, horn: { h: 60, s: 0.15, l: 0.75 }, auge: { h: 55 },
    },
    lindwurm: {
      name: 'Lindwurm', latein: 'Vermis lapideus', bauplan: 'wurm',
      rumpfLaenge: 120, rumpfDicke: 34, rumpfNeigung: 4, rumpfWoelbung: 0, rumpfWelle: 0, rumpfFrequenz: 1.0,
      beinHoehe: 32, beinDicke: 1.2,
      halsLaenge: 62, halsDicke: 27, halsWinkel: 46, halsS: 22,
      kopfLaenge: 66, kopfHoehe: 40, schnauze: 0.78, kopfWinkel: -6,
      schwanzLaenge: 360, schwanzDicke: 31, schwanzSenkung: 58, schwanzFrequenz: 2.4, schwanzPhase: 0.7,
      hornTyp: 'stummel', hornLaenge: 18, hornBreite: 13, hornKruemmung: 0.2,
      kamm: 0, wangenStacheln: 0, zaehne: false, barthaare: 0,
      rueckenTyp: 'platten', rueckenGroesse: 12,
      schwanzSpitze: 'keine', spitzenGroesse: 0,
      fluegel: 0, fluegelHebung: 0, fluegelFinger: 3,
      farbe: { h: 32, s: 0.42, l: 0.4 }, bauch: { h: 42, s: 0.45, l: 0.66 },
      muster: { typ: 'netz', kontrast: 0.45, groesse: 1.25, h: 25, s: 0.45, l: 0.22 },
      haut: { h: 30, s: 0.3, l: 0.5 }, horn: { h: 36, s: 0.2, l: 0.62 }, auge: { h: 40 },
    },
    himmelsdrache: {
      name: 'Himmelsdrache', latein: 'Draco caelestis', bauplan: 'himmel',
      rumpfLaenge: 300, rumpfDicke: 24, rumpfNeigung: -4, rumpfWoelbung: 0, rumpfWelle: 34, rumpfFrequenz: 2.0,
      beinHoehe: 150, beinDicke: 0.75,
      halsLaenge: 70, halsDicke: 16, halsWinkel: 62, halsS: 34,
      kopfLaenge: 66, kopfHoehe: 30, schnauze: 1.15, kopfWinkel: -6,
      schwanzLaenge: 220, schwanzDicke: 16, schwanzSenkung: 40, schwanzFrequenz: 1.7, schwanzPhase: 0.5,
      hornTyp: 'geweih', hornLaenge: 46, hornBreite: 6, hornKruemmung: 0.35,
      kamm: 0, wangenStacheln: 0, zaehne: false, barthaare: 2.2,
      rueckenTyp: 'maehne', rueckenGroesse: 16,
      schwanzSpitze: 'quaste', spitzenGroesse: 46,
      fluegel: 0, fluegelHebung: 0, fluegelFinger: 3,
      farbe: { h: 208, s: 0.4, l: 0.78 }, bauch: { h: 44, s: 0.55, l: 0.88 },
      muster: { typ: 'streifen', kontrast: 0.22, groesse: 1.3, h: 220, s: 0.45, l: 0.6 },
      haut: { h: 200, s: 0.3, l: 0.85 }, horn: { h: 40, s: 0.3, l: 0.82 }, auge: { h: 200 },
      maehne: { h: 200, s: 0.25, l: 0.95 }, schillern: 0.22,
    },
  };

  /** Hybrid: numerische Werte und Farbtöne interpoliert, Bauplan vom ersten Elternteil. */
  function mische(a, b, t = 0.5, name) {
    const out = JSON.parse(JSON.stringify(a));
    for (const k of Object.keys(a)) {
      if (typeof a[k] === 'number' && typeof b[k] === 'number') out[k] = a[k] + (b[k] - a[k]) * t;
      else if (a[k] && typeof a[k] === 'object' && b[k] && typeof b[k] === 'object') {
        for (const j of Object.keys(a[k])) {
          if (typeof a[k][j] === 'number' && typeof b[k][j] === 'number') {
            if (j === 'h') {
              let d = ((b[k][j] - a[k][j] + 540) % 360) - 180;
              out[k][j] = a[k][j] + d * t;
            } else out[k][j] = a[k][j] + (b[k][j] - a[k][j]) * t;
          }
        }
      }
    }
    if (name) out.name = name;
    return out;
  }

  /** Geschwister: leichte zufällige Variation aller Merkmale. */
  function variiere(basis, seed, staerke = 1) {
    const rng = mulberry32(seed * 7919 + 13);
    const g = JSON.parse(JSON.stringify(basis));
    const faktor = (k, sd) => { g[k] *= Math.max(0.25, 1 + gauss(rng) * sd * staerke); };
    [['rumpfLaenge', 0.08], ['rumpfDicke', 0.1], ['halsLaenge', 0.13], ['halsDicke', 0.1],
      ['schwanzLaenge', 0.1], ['kopfLaenge', 0.07], ['kopfHoehe', 0.08], ['schnauze', 0.09],
      ['hornLaenge', 0.28], ['hornBreite', 0.15], ['rueckenGroesse', 0.3], ['spitzenGroesse', 0.2],
      ['fluegel', 0.1], ['beinHoehe', 0.08]].forEach(([k, sd]) => faktor(k, sd));
    g.hornKruemmung = Math.max(0, g.hornKruemmung + gauss(rng) * 0.3 * staerke);
    g.halsWinkel += gauss(rng) * 6 * staerke;
    g.schwanzPhase += gauss(rng) * 0.15 * staerke;
    g.farbe.h += gauss(rng) * 9 * staerke;
    g.farbe.l = Math.max(0.15, Math.min(0.85, g.farbe.l + gauss(rng) * 0.05 * staerke));
    g.bauch.h += gauss(rng) * 7 * staerke;
    g.muster.kontrast = Math.max(0, Math.min(0.9, g.muster.kontrast + gauss(rng) * 0.18 * staerke));
    g.muster.groesse *= Math.max(0.5, 1 + gauss(rng) * 0.2 * staerke);
    if (rng() < 0.3 * staerke) g.muster.typ = ['flecken', 'streifen', 'netz'][Math.floor(rng() * 3)];
    g.musterSeed = seed;
    return g;
  }

  // ------------------------------------------------------------- Geometrie
  function bauen(g) {
    const alle = []; // alle Punkte für die Bounding Box
    const merke = (pts) => { for (const p of pts) alle.push(p); return pts; };
    const plan = g.bauplan;
    const schwebt = plan === 'himmel';

    // --- Wirbelsäule: Schulter → Rumpf → Hüfte → Schwanz (rückwärts), Schulter → Hals (vorwärts)
    const S0 = [0, g.beinHoehe + g.rumpfDicke * (plan === 'wurm' ? 0.55 : 0.35)];
    const nR = 5, nT = 10, nN = 4;
    const istSchlank = plan === 'wurm' || plan === 'himmel';
    const upR = istSchlank ? 0.95 : 0.78, loR = istSchlank ? 1.05 : 1.22;
    const rumpfSeg = [];
    for (let i = 0; i < nR; i++) {
      const t = (i + 0.5) / nR;
      rumpfSeg.push({
        len: g.rumpfLaenge / nR,
        winkel: 180 + g.rumpfNeigung + g.rumpfWoelbung * (2 * t - 1) + g.rumpfWelle * Math.sin(Math.PI * g.rumpfFrequenz * t),
        r: g.rumpfDicke * (istSchlank ? 1.0 : 0.9 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * (i === nR - 1 && !istSchlank ? 0.92 : 1),
        up: upR, lo: loR,
      });
    }
    const schwanzSeg = [];
    for (let i = 0; i < nT; i++) {
      const t = (i + 0.5) / nT;
      schwanzSeg.push({
        len: g.schwanzLaenge / nT,
        winkel: 180 + g.schwanzSenkung * Math.cos(Math.PI * g.schwanzFrequenz * t + g.schwanzPhase * Math.PI),
        r: g.schwanzDicke + (2.2 - g.schwanzDicke) * Math.pow((i + 1) / nT, 0.95),
        up: 1, lo: 1,
      });
    }
    const hinten = turtle(S0, rumpfSeg.concat(schwanzSeg));
    const nackenForm = [-0.8, 0.25, 0.55, -0.45];
    const halsSeg = [];
    for (let i = 0; i < nN; i++) {
      const t = (i + 1) / nN;
      halsSeg.push({
        len: g.halsLaenge / nN,
        winkel: g.halsWinkel + g.halsS * nackenForm[i],
        r: g.rumpfDicke * 0.82 + (g.halsDicke - g.rumpfDicke * 0.82) * Math.min(1, t * 1.5),
        up: 0.82 + 0.1 * t, lo: 1.18 - 0.1 * t,
      });
    }
    const vorne = turtle(S0, halsSeg);
    const s0 = [S0[0], S0[1], g.rumpfDicke * (istSchlank ? 1 : 0.95), upR, loR];
    let ctrl = hinten.slice().reverse().concat([s0], vorne);
    // nicht durch den Boden
    if (!schwebt) ctrl = ctrl.map((c) => [c[0], Math.max(c[1], c[2] * c[4] + 1), c[2], c[3], c[4]]);
    const proSeg = 8;
    const koerper = roehre(ctrl, proSeg);
    const N = koerper.s.length;
    const iSchulter = (nT + nR) * proSeg; // Index von S0
    const iHuefte = nT * proSeg;
    const iKopf = N - 1;
    merke(koerper.oben); merke(koerper.unten);

    const teile = { g };
    teile.koerper = poly(umriss(koerper));
    teile.koerperRoehre = koerper;
    // Bauch: vom hinteren Schwanzdrittel bis zum Hals
    const iBauch0 = Math.round(nT * 0.45 * proSeg);
    const rampe = (i) => Math.min(1, (i - iBauch0) / (proSeg * 2.5));
    teile.bauch = poly(band(koerper, (i) => -0.98, (i) => -1 + 0.62 * rampe(i), iBauch0, iKopf));
    const platten = [];
    let akk = 0;
    for (let i = iBauch0 + 3; i < iKopf - 2; i++) {
      akk += V.len(V.sub(koerper.mitte[i], koerper.mitte[i - 1]));
      const r = koerper.s[i][2];
      if (akk > Math.max(5, r * 0.42)) {
        akk = 0;
        const a = band(koerper, -0.98, -1 + 0.62 * rampe(i), i, i);
        platten.push('M' + P(a[0]) + 'L' + P(a[1]));
      }
    }
    teile.bauchplatten = platten.join('');
    teile.schatten = poly(band(koerper, -1.02, -0.05));
    teile.tiefschatten = poly(band(koerper, -1.02, -0.55));
    teile.glanz = poly(band(koerper, 0.3, 0.78, Math.round(nT * 0.3 * proSeg), iKopf));

    // --- Rückenkamm
    const ruecken = [], rueckenRoh = [];
    const iR0 = Math.round(nT * 0.32 * proSeg), iR1 = iKopf - Math.round(proSeg * 0.8);
    let abstand = 0;
    const schritt = Math.max(5, g.rueckenGroesse * (g.rueckenTyp === 'maehne' ? 0.7 : g.rueckenTyp === 'platten' ? 1.5 : 1.05));
    for (let i = iR0 + 1; i < iR1 && g.rueckenTyp !== 'keine'; i++) {
      abstand += V.len(V.sub(koerper.mitte[i], koerper.mitte[i - 1]));
      if (abstand < schritt) continue;
      abstand = 0;
      const r = koerper.s[i][2];
      const skal = Math.max(0.3, Math.min(1.1, r / g.rumpfDicke));
      const h = g.rueckenGroesse * skal * (g.rueckenTyp === 'maehne' ? 1.2 : 1);
      const n = koerper.norm[i], t = koerper.tang[i];
      const basis = koerper.oben[i];
      const breite = schritt * (g.rueckenTyp === 'platten' ? 0.62 : 0.5);
      const b1 = V.sub(V.add(basis, V.mul(t, -breite)), V.mul(n, 2));
      const b2 = V.sub(V.add(basis, V.mul(t, breite)), V.mul(n, 2));
      rueckenRoh.push({ basis, n, t, h, breite });
      if (g.rueckenTyp === 'stacheln') {
        const spitze = V.add(V.add(basis, V.mul(n, h)), V.mul(t, -h * 0.45));
        ruecken.push(merke([b1, spitze, b2]));
      } else if (g.rueckenTyp === 'platten') {
        const pts = [];
        for (let k = 0; k <= 8; k++) {
          const a = (k / 8) * Math.PI;
          pts.push(V.add(V.add(basis, V.mul(t, -Math.cos(a) * breite)), V.mul(n, Math.sin(a) * h - 2)));
        }
        ruecken.push(merke(pts));
      } else if (g.rueckenTyp === 'maehne') {
        const spitze = V.add(V.add(basis, V.mul(n, h * 0.9)), V.mul(t, -h * 1.1));
        const mitte1 = V.add(V.add(basis, V.mul(n, h * 0.8)), V.mul(t, -h * 0.1));
        ruecken.push(merke([b1, spitze, mitte1, b2]));
      }
    }
    teile.rueckenRoh = rueckenRoh;
    teile.ruecken = ruecken.map((pts) => (g.rueckenTyp === 'stacheln' ? poly(pts) : glatt(pts, true, 5)));

    // --- Schwanzspitze
    {
      const p = koerper.mitte[0];
      const d = V.norm(V.sub(koerper.mitte[0], koerper.mitte[3]));
      const w = g.spitzenGroesse;
      const welt = (x, y) => V.add(p, V.add(V.mul(d, x), V.mul([-d[1], d[0]], y)));
      let pts = null, glattForm = true;
      if (g.schwanzSpitze === 'spaten') {
        pts = [[-0.15, 0], [-0.05, 0.3], [0.3, 0.46], [1.0, 0], [0.3, -0.46], [-0.05, -0.3]];
      } else if (g.schwanzSpitze === 'stachel') {
        pts = [[-0.1, 0.08], [0.5, 0.09], [0.38, 0.3], [1.0, 0], [0.38, -0.3], [0.5, -0.09], [-0.1, -0.08]];
        glattForm = false;
      } else if (g.schwanzSpitze === 'keule') {
        pts = [];
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          const rr = k % 2 === 0 ? 0.55 : 0.36;
          pts.push([0.3 + Math.cos(a) * rr, Math.sin(a) * rr]);
        }
        glattForm = false;
      } else if (g.schwanzSpitze === 'quaste') {
        pts = [[0, 0.1], [0.5, 0.42], [0.7, 0.3], [1.0, 0.36], [0.85, 0.12], [1.15, 0.0], [0.85, -0.12], [1.0, -0.36], [0.7, -0.3], [0.5, -0.42], [0, -0.1]];
      }
      if (pts) {
        const welt_pts = merke(pts.map(([x, y]) => welt(x * w, y * w)));
        teile.spitze = glattForm ? glatt(welt_pts, true, 6) : poly(welt_pts);
        teile.spitzeRoh = { p, d, w, typ: g.schwanzSpitze };
      }
    }

    // --- Beine
    teile.beine = { nah: [], fern: [] };
    const beinBauen = (iAnker, vorne, fern, fussVersatz) => {
      const c = koerper.mitte[iAnker], n = koerper.norm[iAnker], r = koerper.s[iAnker][2], lo = koerper.s[iAnker][4];
      let anker = V.sub(c, V.mul(n, r * lo * 0.3));
      if (fern) anker = V.add(anker, [6, 5]);
      const dicke = g.rumpfDicke * 0.5 * g.beinDicke;
      const zehR = Math.max(3, dicke * 0.3);
      let zehe;
      if (schwebt) zehe = [anker[0] + (vorne ? 18 : 10) + fussVersatz, anker[1] - g.beinHoehe * 0.42];
      else zehe = [anker[0] + (vorne ? 10 : 18) + fussVersatz, zehR];
      const fall = Math.max(10, anker[1] - zehe[1]);
      const l3 = fall * (vorne ? 0.24 : 0.3);
      const knoechel = V.add(zehe, V.mul(V.dir(vorne ? 78 : 112), l3));
      const l1 = fall * 0.5, l2 = fall * 0.46;
      const knie = ik(anker, knoechel, l1, l2, !vorne);
      const fuss = V.add(zehe, [zehR * 1.6, 0]);
      const ctrlBein = [
        [anker[0], anker[1], dicke * (vorne ? 0.95 : 1.15), 1, 1],
        [...V.lerp(anker, knie, 0.55), dicke * (vorne ? 0.75 : 0.9), 1, 1],
        [knie[0], knie[1], dicke * 0.5, 1, 1],
        [knoechel[0], knoechel[1], dicke * 0.34, 1, 1],
        [zehe[0], zehe[1], zehR, 1, 1],
        [fuss[0], fuss[1], zehR * 0.8, 1, 1],
      ];
      const roe = roehre(ctrlBein, 7);
      const ziel = fern ? teile.beine.fern : teile.beine.nah;
      const krallen = [], krallenPts = [];
      for (let k = 0; k < 3; k++) {
        const b = V.add(fuss, [zehR * 0.3 - k * zehR * 0.9, -zehR * 0.35 + k * 0.6]);
        const kl = zehR * (1.5 - k * 0.2);
        const pts = schwebt
          ? [V.add(b, [0, zehR * 0.5]), V.add(b, [kl * 0.8, -kl * 0.2]), V.add(b, [kl * 0.3, -kl * 0.9]), V.add(b, [0, -zehR * 0.4])]
          : [V.add(b, [0, zehR * 0.55]), V.add(b, [kl * 0.9, zehR * 0.1]), V.add(b, [kl * 1.25, -zehR * 0.75]), V.add(b, [0, -zehR * 0.55])];
        krallen.push(poly(merke(pts)));
        krallenPts.push(pts);
      }
      ziel.push({ d: poly(merke(umriss(roe, true, true))), roehre: roe, schatten: poly(band(roe, -1.02, -0.1)), krallen: krallen.join(''), krallenPts });
    };
    const vorderAnker = Math.min(iKopf - proSeg, iSchulter + Math.round(proSeg * 0.4));
    const hinterAnker = iHuefte + Math.round(proSeg * 0.55);
    if (plan === 'vierbeiner' || plan === 'himmel') {
      beinBauen(hinterAnker, false, true, -14); beinBauen(vorderAnker, true, true, -16);
      beinBauen(hinterAnker, false, false, 4); beinBauen(vorderAnker, true, false, 6);
    } else if (plan === 'wyvern') {
      beinBauen(hinterAnker, false, true, -16); beinBauen(hinterAnker, false, false, 6);
    } else if (plan === 'wurm') {
      beinBauen(vorderAnker, true, true, -18); beinBauen(vorderAnker, true, false, 4);
    }

    // --- Flügel
    teile.fluegel = {};
    if (g.fluegel > 0.05) {
      const flug = (fern) => {
        const iW = plan === 'wyvern' ? iSchulter + Math.round(proSeg * 0.2) : iSchulter - Math.round(proSeg * 0.75);
        let R = V.add(koerper.mitte[iW], V.mul(koerper.norm[iW], koerper.s[iW][2] * koerper.s[iW][3] * 0.55));
        const iB = iSchulter - Math.round(proSeg * nR * 0.62);
        let B = V.add(koerper.mitte[iB], V.mul(koerper.norm[iB], koerper.s[iB][2] * koerper.s[iB][3] * 0.6));
        const S = g.fluegel * g.rumpfLaenge * 1.25 * (fern ? 0.93 : 1);
        const heb = g.fluegelHebung + (fern ? 9 : 0);
        if (fern) { R = V.add(R, [7, 6]); B = V.add(B, [7, 6]); }
        const E = V.add(R, V.mul(V.dir(84 + heb), S * 0.28));
        const W = V.add(E, V.mul(V.dir(128 + heb), S * 0.4));
        const winkel = [150, 178, 205, 232].slice(0, g.fluegelFinger === 3 ? 3 : 4);
        const laengen = g.fluegelFinger === 3 ? [1.0, 0.84, 0.64] : [1.0, 0.88, 0.74, 0.58];
        const F = winkel.map((a, k) => V.add(W, V.mul(V.dir(a + heb * 0.6 + (g.fluegelFinger === 3 ? k * 8 : 0)), S * 0.86 * laengen[k])));
        const kerbe = (a, b, tiefe = 0.27) => V.lerp(V.lerp(a, b, 0.5), W, tiefe);
        let d = 'M' + P(R) + 'L' + P(E) + 'L' + P(W) + 'L' + P(F[0]);
        for (let k = 1; k < F.length; k++) d += 'Q' + P(kerbe(F[k - 1], F[k])) + ' ' + P(F[k]);
        d += 'Q' + P(V.lerp(V.lerp(F[F.length - 1], B, 0.5), W, 0.16)) + ' ' + P(B) + 'Z';
        merke([R, E, W, B, ...F]);
        const k = S / 200;
        const knochen = [
          poly(umriss(roehre([[...R, 6.5 * k, 1, 1], [...E, 5 * k, 1, 1]], 4), true, true)),
          poly(umriss(roehre([[...E, 5 * k, 1, 1], [...W, 4 * k, 1, 1]], 4), true, true)),
          ...F.map((f) => { const d0 = V.sub(f, W), mitteF = V.add(V.lerp(W, f, 0.5), V.mul(V.norm([d0[1], -d0[0]]), V.len(d0) * 0.05)); return poly(umriss(roehre([[...W, 3 * k, 1, 1], [...mitteF, 1.8 * k, 1, 1], [...f, 0.4, 1, 1]], 5), true, false)); }),
        ];
        const dz = V.add(W, V.mul(V.dir(55 + heb), S * 0.08));
        const daumen = poly([V.add(W, V.mul(V.dir(145 + heb), 4 * k)), dz, V.add(W, V.mul(V.dir(-30 + heb), 4 * k))]);
        const quad = (a, c, b, n = 8) => Array.from({ length: n }, (_, j) => { const u = (j + 1) / n; return V.add(V.add(V.mul(a, (1 - u) ** 2), V.mul(c, 2 * u * (1 - u))), V.mul(b, u * u)); });
        let hautPts = [R, E, W, F[0]];
        for (let j = 1; j < F.length; j++) hautPts = hautPts.concat(quad(F[j - 1], kerbe(F[j - 1], F[j]), F[j]));
        hautPts = hautPts.concat(quad(F[F.length - 1], V.lerp(V.lerp(F[F.length - 1], B, 0.5), W, 0.16), B));
        const knochenRoh = [[R, E, 6.5 * k, 5 * k], [E, W, 5 * k, 4 * k], ...F.map((f) => [W, f, 3 * k, 0.4])];
        return { haut: d, knochen: knochen.join(''), daumen, punkte: { R, E, W, F, B }, hautPts, knochenRoh, daumenPts: [V.add(W, V.mul(V.dir(145 + heb), 4 * k)), dz, V.add(W, V.mul(V.dir(-30 + heb), 4 * k))] };
      };
      teile.fluegel.fern = flug(true);
      teile.fluegel.nah = flug(false);
    }

    // --- Kopf
    const kw = g.kopfWinkel;
    const kopfBasis = V.add(koerper.mitte[iKopf], V.mul(V.dir(kw), -g.kopfLaenge * 0.12));
    const L = g.kopfLaenge, H = g.kopfHoehe, sn = g.schnauze;
    const sx = (x) => (x <= 0.45 ? x * L : (0.45 + (x - 0.45) * sn) * L);
    const K = (x, y) => V.add(kopfBasis, V.rot([sx(x), y * H], kw));
    const kopfPts = merke([K(-0.12, 0.42), K(0.18, 0.6), K(0.42, 0.56), K(0.6, 0.4), K(0.84, 0.33), K(0.99, 0.2), K(1.04, 0.02),
      K(1.0, -0.1), K(0.9, -0.15), K(0.92, -0.24), K(0.74, -0.38), K(0.38, -0.48), K(0.05, -0.44), K(-0.16, -0.22)]);
    const kopf = { d: glatt(kopfPts, true, 6) };
    kopf.kehle = poly([K(-0.3, -0.24), K(0.3, -0.3), K(0.75, -0.3), K(0.95, -0.32), K(0.95, -0.7), K(-0.3, -0.7)]);
    kopf.maul = glatt([K(0.34, -0.19), K(0.6, -0.16), K(0.85, -0.13), K(0.98, -0.09)], false, 6);
    kopf.nuester = poly(ellipse(K(0.93, 0.13), 0.035 * L, 0.022 * L, kw + 20, 12));
    const augeC = K(0.5, 0.25);
    kopf.auge = poly(ellipse(augeC, 0.19 * H, 0.13 * H, kw, 24));
    kopf.pupille = poly(ellipse(augeC, 0.035 * H, 0.115 * H, kw, 16));
    kopf.lichtpunkt = poly(ellipse(V.add(augeC, V.rot([-0.05 * H, 0.05 * H], kw)), 0.032 * H, 0.032 * H, 0, 10));
    kopf.braue = glatt([K(0.33, 0.36), K(0.46, 0.47), K(0.62, 0.42), K(0.6, 0.36), K(0.46, 0.4)], true, 5);
    kopf.zaehne = g.zaehne ? poly([K(0.76, -0.16), K(0.81, -0.16), K(0.785, -0.3)]) + poly([K(0.86, -0.15), K(0.9, -0.14), K(0.88, -0.25)]) : '';
    const wangen = [];
    for (let k = 0; k < g.wangenStacheln; k++) {
      const y = -0.36 + k * 0.17, x = 0.02 + k * 0.06;
      wangen.push(poly(merke([K(x + 0.12, y + 0.06), K(x - 0.32, y - 0.05 - k * 0.03), K(x + 0.12, y - 0.07)])));
    }
    kopf.wangen = wangen.join('');
    const kamm = [];
    for (let k = 0; k < g.kamm; k++) {
      const x = 0.34 - k * 0.14, y = 0.56 - k * 0.04;
      const hoehe = 0.45 - k * 0.06;
      kamm.push(poly(merke([K(x + 0.07, y - 0.04), K(x - 0.14, y + hoehe), K(x - 0.1, y - 0.06)])));
    }
    kopf.kamm = kamm.join('');
    // Barthaare
    kopf.barthaare = '';
    if (g.barthaare > 0) {
      const bart = (start, phase, skal) => {
        const pts = [];
        const len = g.barthaare * L * skal;
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          const basisPunkt = V.add(start, V.mul(V.dir(kw + 195), len * t));
          pts.push([...V.add(basisPunkt, V.mul(V.dir(kw + 105), Math.sin(t * Math.PI * 1.6 + phase) * 9 * t)), 2.2 * (1 - t) + 0.4, 1, 1]);
        }
        const roe = roehre(pts, 4);
        merke(roe.oben);
        return poly(umriss(roe, true, false));
      };
      kopf.barthaare = bart(K(0.98, 0.04), 0, 1) + bart(K(0.9, 0.0), 1.2, 0.8);
    }
    teile.kopf = kopf;
    teile.kopfRoh = { basis: kopfBasis, winkel: kw, L, H, sn, augeC };

    // --- Hörner
    const hornBauen = (basis, fern) => {
      const n = 7;
      const len = g.hornLaenge * (fern ? 0.92 : 1);
      const segs = [];
      let start = 0, kr = 0;
      if (g.hornTyp === 'gebogen') { start = 150; kr = g.hornKruemmung * 120; }
      else if (g.hornTyp === 'gerade') { start = 145; kr = g.hornKruemmung * 40; }
      else if (g.hornTyp === 'stummel') { start = 120; kr = g.hornKruemmung * 30; }
      else if (g.hornTyp === 'geweih') { start = 112; kr = g.hornKruemmung * 50; }
      let ctrlHorn = [[basis[0], basis[1], g.hornBreite * 0.5, 1, 1]];
      let p = basis, w = kw + start + (fern ? 14 : 0);
      for (let i = 1; i <= n; i++) {
        w -= kr / n;
        p = V.add(p, V.mul(V.dir(w), len / n));
        ctrlHorn.push([p[0], p[1], g.hornBreite * 0.5 * Math.pow(1 - i / n, 0.85) + 0.3, 1, 1]);
      }
      const formen = [poly(merke(umriss(roehre(ctrlHorn, 4), true, false)))];
      const zinken = [];
      if (g.hornTyp === 'geweih') {
        [0.4, 0.68].forEach((t, k) => {
          const i = Math.round(t * n);
          const b = [ctrlHorn[i][0], ctrlHorn[i][1]];
          const tl = len * (0.38 - k * 0.08);
          const tw = kw + 55 + k * 10;
          const tip = V.add(b, V.mul(V.dir(tw), tl));
          const mid = V.add(V.lerp(b, tip, 0.5), V.mul(V.dir(tw + 90), tl * 0.08));
          const zc = [[...b, g.hornBreite * 0.35, 1, 1], [...mid, g.hornBreite * 0.22, 1, 1], [...tip, 0.3, 1, 1]];
          zinken.push(zc);
          formen.push(poly(merke(umriss(roehre(zc, 4), true, false))));
        });
      }
      // Ringe (für Naturkunde-Stil)
      const ringe = [];
      for (let i = 1; i < n - 1; i++) {
        const c = ctrlHorn[i];
        const prev = ctrlHorn[i - 1];
        const t = V.norm(V.sub([c[0], c[1]], [prev[0], prev[1]]));
        const nn = [-t[1], t[0]];
        ringe.push('M' + P(V.add([c[0], c[1]], V.mul(nn, c[2] * 0.95))) + 'L' + P(V.sub([c[0], c[1]], V.mul(nn, c[2] * 0.95))));
      }
      return { d: formen.join(''), ringe: ringe.join(''), ctrl: ctrlHorn, zinken };
    };
    teile.hoerner = {
      fern: hornBauen(K(0.38, 0.58), true),
      nah: hornBauen(K(0.2, 0.5), false),
    };

    // --- Bounding Box (SVG-Koordinaten)
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of alle) {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, -p[1]); maxY = Math.max(maxY, -p[1]);
    }
    maxY = Math.max(maxY, 0);
    teile.bbox = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    teile.schwebt = schwebt;
    return teile;
  }

  // ------------------------------------------------------- Turing-Muster
  const MUSTER_PARAM = { flecken: [0.03, 0.062], streifen: [0.029, 0.057], netz: [0.039, 0.058] };
  const musterCache = new Map();
  /** Gray-Scott-Reaktions-Diffusion; liefert Float32Array der V-Konzentration (0..~0.4). */
  function turing(typ, seed, b = 128, h = 96, iter = 4200) {
    const key = typ + ':' + seed + ':' + b + 'x' + h;
    if (musterCache.has(key)) return musterCache.get(key);
    const [F, k] = MUSTER_PARAM[typ] || MUSTER_PARAM.flecken;
    const rng = mulberry32(seed * 31 + 7);
    const n = b * h;
    let U = new Float32Array(n).fill(1), Vv = new Float32Array(n);
    let U2 = new Float32Array(n), V2 = new Float32Array(n);
    for (let s = 0; s < Math.round(n / 140); s++) {
      const cx = Math.floor(rng() * b), cy = Math.floor(rng() * h);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const i = ((cy + dy + h) % h) * b + ((cx + dx + b) % b);
        U[i] = 0.5; Vv[i] = 0.25;
      }
    }
    for (let i = 0; i < n; i++) Vv[i] += rng() * 0.02;
    const Du = 0.2097, Dv = 0.105;
    for (let it = 0; it < iter; it++) {
      for (let y = 0; y < h; y++) {
        const ym = ((y - 1 + h) % h) * b, yp = ((y + 1) % h) * b, y0 = y * b;
        for (let x = 0; x < b; x++) {
          const xm = (x - 1 + b) % b, xp = (x + 1) % b, i = y0 + x;
          const u = U[i], v = Vv[i];
          const lu = U[y0 + xm] + U[y0 + xp] + U[ym + x] + U[yp + x] - 4 * u;
          const lv = Vv[y0 + xm] + Vv[y0 + xp] + Vv[ym + x] + Vv[yp + x] - 4 * v;
          const uvv = u * v * v;
          U2[i] = u + Du * lu - uvv + F * (1 - u);
          V2[i] = v + Dv * lv + uvv - (F + k) * v;
        }
      }
      [U, U2] = [U2, U]; [Vv, V2] = [V2, Vv];
    }
    const res = { daten: Vv, b, h };
    musterCache.set(key, res);
    return res;
  }

  /** Muster als PNG-Data-URL (transparent, eingefärbt). */
  function musterBild(g, farbeRGB, kante = [0.16, 0.26]) {
    const m = turing(g.muster.typ, g.musterSeed || 1);
    const c = document.createElement('canvas');
    c.width = m.b; c.height = m.h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(m.b, m.h);
    for (let i = 0; i < m.b * m.h; i++) {
      const v = m.daten[i];
      const t = Math.max(0, Math.min(1, (v - kante[0]) / (kante[1] - kante[0])));
      img.data[i * 4] = farbeRGB[0]; img.data[i * 4 + 1] = farbeRGB[1]; img.data[i * 4 + 2] = farbeRGB[2];
      img.data[i * 4 + 3] = Math.round(255 * t * t * (3 - 2 * t));
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  function hslZuRgb(c) {
    const h = (((c.h % 360) + 360) % 360) / 360, s = c.s, l = c.l;
    const f = (n) => {
      const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l);
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    };
    return [f(0), f(8), f(4)];
  }

  global.Drache = { ARTEN, bauen, variiere, mische, turing, musterBild, hsl, hslZuRgb, mulberry32, roehre, V };
})(window);
