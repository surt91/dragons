/*
 * Spike „Bemalte Teile“: gemalte Graustufen-Teile (KI-generiert) werden auf das prozedurale
 * Skelett aus drache.js gelegt und per Gradient-Map aus den Genen eingefärbt.
 *
 * Techniken: Textur entlang Kurve (Körper, Hals, Schwanz, Beine, Hörner, Flügelknochen),
 * Gitterverformung (Kopf: Schnauzenlänge, Kopfhöhe), Sprites (Rückenstacheln, Schwanzspitze),
 * planare Textur (Flügelhaut), Turing-Muster als Maske.
 */
(function (global) {
  'use strict';
  const D = global.Drache, V = D.V;

  const VS = `#version 300 es
  in vec2 aPos; in vec2 aUV; in float aQ; in float aS;
  uniform vec2 uSkala; uniform vec2 uVersatz;
  out vec2 vUV; out vec2 vWelt; out float vQ; out float vS;
  void main() { vUV = aUV; vWelt = aPos; vQ = aQ; vS = aS; gl_Position = vec4(aPos * uSkala + uVersatz, 0.0, 1.0); }`;

  const FS = `#version 300 es
  precision highp float;
  in vec2 vUV; in vec2 vWelt; in float vQ; in float vS;
  uniform sampler2D uTex; uniform sampler2D uMuster;
  uniform vec3 uH0, uH1, uH2, uB0, uB1, uB2, uP0, uP1, uP2;
  uniform float uBauchAb, uMusterAn, uHell, uDeckung, uKontrast;
  uniform vec2 uMusterSkala, uFadeS;
  uniform vec4 uFadeP; uniform float uFadeAspekt;
  out vec4 o;
  vec3 rampe(float L, vec3 a, vec3 b, vec3 c) { return L < 0.5 ? mix(a, b, L * 2.0) : mix(b, c, (L - 0.5) * 2.0); }
  void main() {
    vec4 t = texture(uTex, vUV);
    float a = t.a * uDeckung;
    if (uFadeS.y > 0.0) a *= smoothstep(uFadeS.x, uFadeS.y, vS);
    if (uFadeP.w > 0.0) a *= smoothstep(uFadeP.z, uFadeP.w, length((vUV - uFadeP.xy) * vec2(uFadeAspekt, 1.0)));
    if (a < 0.003) discard;
    float L = clamp((t.r - 0.5) * uKontrast + 0.5, 0.0, 1.0);
    vec3 haut = rampe(L, uH0, uH1, uH2);
    if (uMusterAn > 0.0) {
      float m = texture(uMuster, vWelt * uMusterSkala).a;
      haut = mix(haut, rampe(L, uP0, uP1, uP2), smoothstep(0.3, 0.7, m) * uMusterAn);
    }
    float bauch = uBauchAb < 0.0 ? 0.0 : smoothstep(uBauchAb - 0.05, uBauchAb + 0.05, vQ);
    vec3 c = mix(haut, rampe(L, uB0, uB1, uB2), bauch) * uHell;
    o = vec4(c * a, a);
  }`;

  let gl, prog, loc = {}, weiss = null, glCanvas = null;
  const T = {}; // geladene Teile: name → {tex, w, h, aspekt, meta}

  function shader(typ, quelle) {
    const s = gl.createShader(typ);
    gl.shaderSource(s, quelle); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function texturAusBild(bild, wiederholen) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wiederholen ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wiederholen === 'beide' ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    return tex;
  }
  const bildLaden = (url) => new Promise((ok, fehler) => { const b = new Image(); b.onload = () => ok(b); b.onerror = fehler; b.src = url; });

  async function bereit() {
    if (gl) return;
    glCanvas = document.createElement('canvas');
    gl = glCanvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true });
    if (!gl) throw new Error('WebGL2 nicht verfügbar');
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    ['aPos', 'aUV', 'aQ', 'aS'].forEach((n) => (loc[n] = gl.getAttribLocation(prog, n)));
    ['uSkala', 'uVersatz', 'uTex', 'uMuster', 'uH0', 'uH1', 'uH2', 'uB0', 'uB1', 'uB2', 'uP0', 'uP1', 'uP2',
      'uBauchAb', 'uMusterAn', 'uHell', 'uDeckung', 'uKontrast', 'uMusterSkala', 'uFadeS', 'uFadeP', 'uFadeAspekt'].forEach((n) => (loc[n] = gl.getUniformLocation(prog, n)));
    const w = document.createElement('canvas'); w.width = w.height = 4;
    const wc = w.getContext('2d'); wc.fillStyle = '#fff'; wc.fillRect(0, 0, 4, 4);
    weiss = texturAusBild(w, false);
    for (const [name, teil] of Object.entries(global.TEILE)) {
      const bild = await bildLaden(teil.url);
      const wdh = name === 'membran' ? 'beide' : name === 'koerper';
      T[name] = { tex: texturAusBild(bild, wdh), w: bild.width, h: bild.height, aspekt: bild.width / bild.height, meta: teil.meta || {} };
    }
  }

  // ------------------------------------------------------------ Meshes
  function seil(mitte, norm, rOben, rUnten, opt = {}) {
    const n = mitte.length, pos = [], uv = [], q = [], s = [], idx = [];
    const laenge = [0];
    for (let i = 1; i < n; i++) laenge.push(laenge[i - 1] + V.len(V.sub(mitte[i], mitte[i - 1])));
    const gesamt = laenge[n - 1] || 1;
    const [vVon, vBis] = opt.v || [0, 1];
    let u = opt.uStart || 0;
    for (let i = 0; i < n; i++) {
      if (opt.kachel) { if (i > 0) u += (laenge[i] - laenge[i - 1]) / (opt.aspekt * (rOben[i] + rUnten[i] + 1e-3)); }
      else u = (opt.u ? opt.u[0] : 0) + ((opt.u ? opt.u[1] : 1) - (opt.u ? opt.u[0] : 0)) * (laenge[i] / gesamt);
      const oben = V.add(mitte[i], V.mul(norm[i], rOben[i])), unten = V.sub(mitte[i], V.mul(norm[i], rUnten[i]));
      pos.push(...oben, ...unten);
      uv.push(u, opt.flip ? vBis : vVon, u, opt.flip ? vVon : vBis);
      q.push(0, 1); s.push(laenge[i] / gesamt, laenge[i] / gesamt);
      if (i > 0) { const k = 2 * i; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    return { pos, uv, q, s, idx };
  }

  /** Mittellinie aus Punkten mit Normalen (Normale = Tangente um +90° gedreht). */
  function linie(punkte) {
    const norm = punkte.map((p, i) => {
      const a = punkte[Math.max(0, i - 1)], b = punkte[Math.min(punkte.length - 1, i + 1)];
      const t = V.norm(V.sub(b, a));
      return [-t[1], t[0]];
    });
    return { mitte: punkte, norm };
  }

  function gitter(abb, nu = 12, nv = 8) {
    const pos = [], uv = [], q = [], s = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      pos.push(...abb(u, v)); uv.push(u, v); q.push(v); s.push(u);
      if (i > 0 && j > 0) { const k = j * (nu + 1) + i; idx.push(k - nu - 2, k - 1, k - nu - 1, k - 1, k, k - nu - 1); }
    }
    return { pos, uv, q, s, idx };
  }

  function faecher(zentrum, rand, uvVon) {
    const pkt = [zentrum, ...rand];
    const pos = [], uv = [], q = [], s = [], idx = [];
    pkt.forEach((p) => { pos.push(...p); uv.push(...uvVon(p)); q.push(0); s.push(1); });
    for (let i = 1; i < rand.length; i++) idx.push(0, i, i + 1);
    return { pos, uv, q, s, idx };
  }

  // ------------------------------------------------------------ Zeichnen
  let musterTex = null;
  function zeichne(mesh, o) {
    const puffer = (daten, attr, groesse) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(daten), gl.STREAM_DRAW);
      gl.enableVertexAttribArray(loc[attr]);
      gl.vertexAttribPointer(loc[attr], groesse, gl.FLOAT, false, 0, 0);
      return b;
    };
    const bs = [puffer(mesh.pos, 'aPos', 2), puffer(mesh.uv, 'aUV', 2), puffer(mesh.q, 'aQ', 1), puffer(mesh.s, 'aS', 1)];
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(mesh.idx), gl.STREAM_DRAW);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tex || weiss); gl.uniform1i(loc.uTex, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, musterTex || weiss); gl.uniform1i(loc.uMuster, 1);
    const [h0, h1, h2] = o.haut;
    const [b0, b1, b2] = o.bauch || o.haut;
    const [p0, p1, p2] = o.musterRampe || o.haut;
    gl.uniform3fv(loc.uH0, h0); gl.uniform3fv(loc.uH1, h1); gl.uniform3fv(loc.uH2, h2);
    gl.uniform3fv(loc.uB0, b0); gl.uniform3fv(loc.uB1, b1); gl.uniform3fv(loc.uB2, b2);
    gl.uniform3fv(loc.uP0, p0); gl.uniform3fv(loc.uP1, p1); gl.uniform3fv(loc.uP2, p2);
    gl.uniform1f(loc.uBauchAb, o.bauchAb ?? -1);
    gl.uniform1f(loc.uMusterAn, o.muster || 0);
    gl.uniform1f(loc.uHell, o.hell ?? 1);
    gl.uniform1f(loc.uDeckung, o.deckung ?? 1);
    gl.uniform1f(loc.uKontrast, o.kontrast ?? 1);
    gl.uniform2fv(loc.uFadeS, o.fade || [0, 0]);
    gl.uniform4fv(loc.uFadeP, o.fadePunkt || [0, 0, 0, 0]);
    gl.uniform1f(loc.uFadeAspekt, o.fadeAspekt || 1);
    if (o.multiplizieren) gl.blendFunc(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawElements(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_INT, 0);
    if (o.multiplizieren) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    bs.forEach((b) => gl.deleteBuffer(b)); gl.deleteBuffer(ib);
  }

  const rgb = (c) => D.hslZuRgb(c).map((x) => x / 255);
  function rampe(c, hellFaktor = 0.55) {
    return [
      rgb({ h: c.h + 4, s: Math.min(1, c.s * 1.05), l: c.l * 0.22 }),
      rgb(c),
      rgb({ h: c.h - 4, s: c.s * 0.8, l: Math.min(0.96, c.l + (1 - c.l) * hellFaktor) }),
    ];
  }

  // ------------------------------------------------------------ Drache
  async function rendern(g, breite = 1200, hoehe = 780) {
    await bereit();
    glCanvas.width = breite; glCanvas.height = hoehe;
    gl.viewport(0, 0, breite, hoehe);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const t = D.bauen(g);
    const bb = t.bbox, rand = 34;
    const minX = bb.x - 10, maxX = bb.x + bb.w + 10, minY = -(bb.y + bb.h) - 4, maxY = -bb.y + 14;
    const s = Math.min((breite - 2 * rand) / (maxX - minX), (hoehe - 2 * rand) / (maxY - minY));
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    gl.uniform2fv(loc.uSkala, [(2 * s) / breite, (2 * s) / hoehe]);
    gl.uniform2fv(loc.uVersatz, [(-cx * 2 * s) / breite, (-cy * 2 * s) / hoehe]);

    // Muster-Textur (Turing) aus dem Generator
    const m = g.muster;
    const mBild = await bildLaden(D.musterBild(g, [0, 0, 0]));
    if (musterTex) gl.deleteTexture(musterTex);
    musterTex = texturAusBild(mBild, 'beide');
    const mz = 3.1 * m.groesse;
    gl.uniform2fv(loc.uMusterSkala, [1 / (128 * mz), 1 / (96 * mz)]);

    const haut = rampe(g.farbe), bauch = rampe(g.bauch, 0.6), muster = rampe({ ...m, l: Math.max(0.12, m.l) }, 0.25);
    const horn = rampe(g.horn, 0.6), membran = rampe(g.haut, 0.5);
    const flach = (c) => { const f = rgb(c); return [f, f, f]; };
    const kralle = flach({ h: g.horn.h, s: g.horn.s * 0.8, l: Math.min(0.3, g.horn.l * 0.55) });
    const musterStaerke = Math.min(1, m.kontrast * 1.4);
    const K = t.koerperRoehre;
    const kopfTyp = (g.schnauze > 1.12 || g.bauplan === 'wyvern') ? 'kopf-schlank' : 'kopf-kraeftig';

    // --- Bausteine
    const flugZeichnen = (f, hell) => {
      if (!f) return;
      const W = f.punkte.W;
      const iW = f.hautPts.indexOf(W);
      const randPts = f.hautPts.slice(iW + 1).concat(f.hautPts.slice(0, iW));
      const kachel = 85;
      zeichne(faecher(W, randPts, (p) => [p[0] / kachel, -p[1] / kachel]), { tex: T.membran.tex, haut: membran, hell, deckung: 0.96, kontrast: 0.6 });
      // Hinterkante als dünne dunkle Linie
      const kante = linie(randPts.slice(1, randPts.length - 2));
      zeichne(seil(kante.mitte, kante.norm, kante.mitte.map(() => 0.9), kante.mitte.map(() => 0.9)), { haut: flach({ ...g.haut, l: g.haut.l * 0.35 }), hell, deckung: 0.7 });
      // Knochen mit Horn-Textur (verjüngt sich von selbst)
      f.knochenRoh.forEach(([a, b, rA], k) => {
        const d0 = V.sub(b, a);
        const pts = [];
        for (let j = 0; j <= 10; j++) {
          const u = j / 10;
          const bogen = k >= 2 ? Math.sin(u * Math.PI) * V.len(d0) * 0.05 : 0;
          pts.push(V.add(V.lerp(a, b, u), V.mul(V.norm([d0[1], -d0[0]]), bogen)));
        }
        const l = linie(pts);
        const r = rA * (k >= 2 ? 1.5 : 1.35);
        zeichne(seil(l.mitte, l.norm, pts.map(() => r), pts.map(() => r), { u: k >= 2 ? [0.05, 1] : [0.02, 0.45], flip: l.norm[0][1] < 0 }),
          { tex: T.horn.tex, haut: rampe({ ...g.farbe, l: g.farbe.l * 0.8 }, 0.45), hell });
      });
      zeichne(faecher(f.daumenPts[1], [f.daumenPts[0], f.daumenPts[2]], () => [0.5, 0.5]), { haut: kralle, hell });
    };

    const hornZeichnen = (hr, hell) => {
      const r = D.roehre(hr.ctrl, 5);
      const r0 = hr.ctrl[0][2] * 1.45;
      const flip = r.norm[0][1] < 0;
      zeichne(seil(r.mitte, r.norm, r.mitte.map(() => r0), r.mitte.map(() => r0), { u: [0, 1], flip }), { tex: T.horn.tex, haut: horn, hell });
    };

    const beinZeichnen = (bn, hell) => {
      const r = bn.roehre;
      const rO = r.s.map((x) => x[2] * 1.12), rU = r.s.map((x) => x[2] * 1.12);
      zeichne(seil(r.mitte, r.norm, rO, rU, { kachel: true, aspekt: T.koerper.aspekt / 0.56, v: [0.02, 0.58] }),
        { tex: T.koerper.tex, haut, muster: musterStaerke, musterRampe: muster, hell, fade: [0.0, 0.09] });
      bn.krallenPts.forEach((pts) => zeichne(faecher(pts[0], pts.slice(1), () => [0.5, 0.5]), { haut: kralle, hell }));
    };

    const spriteZeichnen = (teil, anker, richtung, breiteW, hoeheW, ankerUV, o) => {
      // richtung: Einheitsvektor für Bild-x; Bild-oben = richtung um +90° gedreht
      let oben = [-richtung[1], richtung[0]];
      if (oben[1] < 0) oben = [-oben[0], -oben[1]];
      const abb = (u, v) => V.add(anker, V.add(V.mul(richtung, (u - ankerUV[0]) * breiteW), V.mul(oben, (ankerUV[1] - v) * hoeheW)));
      zeichne(gitter(abb, 2, 2), { tex: T[teil].tex, ...o });
    };

    // --- 1. ferne Seite
    flugZeichnen(t.fluegel.fern, 0.62);
    hornZeichnen(t.hoerner.fern, 0.6);
    t.beine.fern.forEach((bn) => beinZeichnen(bn, 0.6));

    // --- 2. Rückenstacheln und Schwanzspitze (hinter dem Körper)
    if (g.rueckenTyp === 'stacheln') {
      for (const r of t.rueckenRoh) {
        const hoeheW = r.h * 1.55, breiteW = hoeheW * T.stachel.aspekt;
        const basis = V.sub(r.basis, V.mul(r.n, 3));
        spriteZeichnen('stachel', basis, r.t, breiteW, hoeheW, [0.55, 0.97], { haut: rampe({ ...g.farbe, l: g.farbe.l * 0.75 }, 0.4) });
      }
    }
    if (t.spitzeRoh) {
      const sp = t.spitzeRoh;
      const teil = sp.typ === 'stachel' ? 'giftstachel' : 'spaten';
      const breiteW = sp.w * 1.35, hoeheW = breiteW / T[teil].aspekt;
      spriteZeichnen(teil, V.sub(sp.p, V.mul(sp.d, breiteW * 0.3)), sp.d, breiteW, hoeheW, [0, T[teil].meta.ankerV ?? 0.5], { haut: rampe({ ...g.farbe, l: g.farbe.l * 0.85 }, 0.45), fade: [0.0, 0.3] });
    }

    // --- 3. Körper (Hals, Rumpf, Schwanz) als ein Streifen
    const rO = K.s.map((x) => x[2] * x[3] * 1.1), rU = K.s.map((x) => x[2] * x[4] * 1.04);
    zeichne(seil(K.mitte, K.norm, rO, rU, { kachel: true, aspekt: T.koerper.aspekt }),
      { tex: T.koerper.tex, haut, bauch, bauchAb: T.koerper.meta.bauchAb ?? 0.62, muster: musterStaerke, musterRampe: muster });

    // --- 4. nahe Beine
    t.beine.nah.forEach((bn) => beinZeichnen(bn, 1));

    // --- 5. Kopf per Gitterverformung: Halsanker → Halsende, Schnauze gestreckt, Höhe nach Genen
    {
      const R = t.kopfRoh, meta = T[kopfTyp].meta, A = T[kopfTyp].aspekt;
      const hu = meta.hals[0];
      const k = (0.98 * R.L) / (meta.nase - hu);           // Welt-Einheiten pro Bildbreite
      const hoeheW = (k / A) * ((R.H / R.L) / meta.verhaeltnis);
      const n = K.mitte.length - 1;
      const halsRichtung = V.norm(V.sub(K.mitte[n], K.mitte[n - 6]));
      const anker = V.sub(K.mitte[n], V.mul(halsRichtung, g.halsDicke * 0.9));
      const w = R.winkel * 0.6;
      const abb = (u, v) => {
        const x = u < 0.55 ? u - hu : (0.55 - hu) + (u - 0.55) * R.sn;
        return V.add(anker, V.rot([x * k, (1 - v) * hoeheW], w));
      };
      zeichne(gitter(abb, 18, 12), { tex: T[kopfTyp].tex, haut, muster: musterStaerke * 0.5, musterRampe: muster,
        fadePunkt: [hu, 1.12, 0.12, 0.42], fadeAspekt: A });
      if (meta.auge) {
        const c = abb(meta.auge[0], meta.auge[1]);
        const rA = meta.auge[2] * hoeheW;
        const kreis = Array.from({ length: 25 }, (_, j) => V.add(c, V.mul(V.dir((j / 24) * 360), rA)));
        const augenFarbe = rgb({ h: g.auge.h, s: 0.95, l: 0.55 });
        zeichne(faecher(c, kreis, () => [0.5, 0.5]), { haut: [augenFarbe, augenFarbe, augenFarbe], deckung: 0.85, multiplizieren: true });
      }
    }

    // --- 6. nahes Horn und naher Flügel
    hornZeichnen(t.hoerner.nah, 1);
    flugZeichnen(t.fluegel.nah, 1);

    // --- Ausgabe mit Bodenschatten
    const aus = document.createElement('canvas');
    aus.width = breite; aus.height = hoehe;
    const c = aus.getContext('2d');
    if (!t.schwebt) {
      const by = hoehe / 2 + cy * s;
      const bx = breite / 2 + (bb.x + bb.w * 0.52 - cx) * s;
      const grad = c.createRadialGradient(bx, by, 0, bx, by, bb.w * 0.42 * s);
      grad.addColorStop(0, 'rgba(40,30,20,0.22)'); grad.addColorStop(1, 'rgba(40,30,20,0)');
      c.save(); c.translate(bx, by); c.scale(1, 0.06); c.translate(-bx, -by);
      c.fillStyle = grad; c.beginPath(); c.arc(bx, by, bb.w * 0.42 * s, 0, Math.PI * 2); c.fill(); c.restore();
    }
    c.drawImage(glCanvas, 0, 0);
    return aus;
  }

  global.BemalteTeile = { rendern, bereit };
})(window);
