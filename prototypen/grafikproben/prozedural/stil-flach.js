/* Stil A – flache, moderne Vektorgrafik. Liefert einen SVG-String für einen Phänotyp. */
(function (global) {
  'use strict';
  const D = global.Drache;
  let zaehler = 0;

  function zeichneFlach(g, opts = {}) {
    const id = 'a' + zaehler++;
    const t = D.bauen(g);
    const pixel = !!opts.pixel;
    const rand = 26;
    const bb = t.bbox;
    const vb = [bb.x - rand, bb.y - rand, bb.w + 2 * rand, bb.h + 2 * rand];
    const c = g.farbe, b = g.bauch, m = g.muster, haut = g.haut, horn = g.horn;
    const linie = D.hsl({ h: c.h, s: c.s * 0.7, l: c.l * 0.32 });
    const lw = opts.linienBreite || 2.2;
    const basis = D.hsl(c), dunkel = D.hsl(c, -c.l * 0.3), hell = D.hsl(c, (1 - c.l) * 0.3);
    const bauch = D.hsl(b), bauchLinie = D.hsl(b, -b.l * 0.28, -0.1);
    const hornF = D.hsl(horn), hornDunkel = D.hsl(horn, -horn.l * 0.35);
    const hautF = D.hsl(haut), hautHell = D.hsl(haut, (1 - haut.l) * 0.35);
    const maehne = D.hsl(g.maehne || haut);
    const mUrl = D.musterBild(g, D.hslZuRgb(m));
    const mz = 3.1 * m.groesse; // Welt-Einheiten pro Musterzelle
    const kontrast = Math.min(1, m.kontrast * 1.25);
    const strich = (f = 1) => `stroke="${linie}" stroke-width="${(lw * f).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"`;
    const weich = pixel ? '' : `filter="url(#weich${id})"`;
    const fl = t.fluegel, hr = t.hoerner, k = t.kopf;

    const musterIn = (clip, deckung = 1) =>
      `<g clip-path="url(#${clip})"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#m${id})" filter="url(#scharf${id})" opacity="${(kontrast * deckung).toFixed(2)}"/></g>`;

    const beinSvg = (bein, j, fern) => `
      <path d="${bein.d}" fill="${basis}"/>
      <clipPath id="b${id}${fern ? 'f' : 'n'}${j}"><path d="${bein.d}"/></clipPath>
      ${musterIn(`b${id}${fern ? 'f' : 'n'}${j}`)}
      <g clip-path="url(#b${id}${fern ? 'f' : 'n'}${j})"><path d="${bein.schatten}" fill="${dunkel}" opacity="0.45" ${weich}/></g>
      <path d="${bein.d}" fill="none" ${strich()}/>
      <path d="${bein.krallen}" fill="${hornDunkel}" ${strich(0.6)}/>`;

    const fluegelSvg = (f) => f ? `
      <path d="${f.haut}" fill="url(#haut${id})" ${strich()}/>
      <path d="${f.knochen}" fill="${dunkel}" ${strich(0.7)}/>
      <path d="${f.daumen}" fill="${hornDunkel}" ${strich(0.6)}/>` : '';

    const schillern = g.schillern ? `
      <linearGradient id="iri${id}" x1="0" y1="0" x2="1" y2="0.3">
        <stop offset="0" stop-color="#ffb3e6"/><stop offset="0.35" stop-color="#9ee7ff"/>
        <stop offset="0.7" stop-color="#c6b3ff"/><stop offset="1" stop-color="#b3ffd9"/>
      </linearGradient>` : '';

    const boden = t.schwebt ? '' :
      `<ellipse cx="${bb.x + bb.w * 0.52}" cy="2" rx="${bb.w * 0.42}" ry="${Math.max(6, bb.w * 0.018)}" fill="#000" opacity="0.13" ${weich}/>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map((x) => x.toFixed(1)).join(' ')}" width="${opts.breite || vb[2]}" height="${opts.breite ? (opts.breite * vb[3]) / vb[2] : vb[3]}">
  <defs>
    <pattern id="m${id}" patternUnits="userSpaceOnUse" width="${128 * mz}" height="${96 * mz}">
      <image href="${mUrl}" width="${128 * mz}" height="${96 * mz}" preserveAspectRatio="none"/>
    </pattern>
    <filter id="scharf${id}" x="0" y="0" width="1" height="1"><feComponentTransfer><feFuncA type="linear" slope="${pixel ? 3 : 5}" intercept="${pixel ? -1 : -2}"/></feComponentTransfer></filter>
    <filter id="weich${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${(bb.w / 160).toFixed(1)}"/></filter>
    <filter id="dunkel${id}"><feColorMatrix type="matrix" values="0.68 0 0 0 0  0 0.68 0 0 0  0 0 0.74 0 0  0 0 0 1 0"/></filter>
    <linearGradient id="haut${id}" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stop-color="${hautHell}"/><stop offset="1" stop-color="${hautF}"/>
    </linearGradient>
    <pattern id="schuppen${id}" patternUnits="userSpaceOnUse" width="11" height="8">
      <path d="M0 4 Q2.75 8 5.5 4 Q8.25 8 11 4 M-2.75 0 Q0 4 2.75 0 Q5.5 4 8.25 0 Q11 4 13.75 0" fill="none" stroke="${linie}" stroke-width="0.8"/>
    </pattern>
    ${schillern}
    <clipPath id="k${id}"><path d="${t.koerper}"/></clipPath>
    <clipPath id="kopf${id}"><path d="${k.d}"/></clipPath>
  </defs>
  ${boden}
  <g filter="url(#dunkel${id})">
    ${fluegelSvg(fl.fern)}
    <path d="${hr.fern.d}" fill="${hornF}" ${strich()}/>
    ${t.beine.fern.map((bn, j) => beinSvg(bn, j, true)).join('')}
  </g>
  ${t.ruecken.map((d) => `<path d="${d}" fill="${g.rueckenTyp === 'maehne' ? maehne : dunkel}" ${strich()}/>`).join('')}
  ${t.spitze ? `<path d="${t.spitze}" fill="${g.schwanzSpitze === 'quaste' ? maehne : dunkel}" ${strich()}/>` : ''}
  <path d="${t.koerper}" fill="${basis}"/>
  ${musterIn('k' + id)}
  <g clip-path="url(#k${id})">
    <path d="${t.bauch}" fill="${bauch}"/>
    <path d="${t.bauchplatten}" fill="none" stroke="${bauchLinie}" stroke-width="${lw * 0.6}"/>
    ${pixel ? '' : `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#schuppen${id})" opacity="0.13"/>`}
    <path d="${t.schatten}" fill="${dunkel}" opacity="${pixel ? 0.35 : 0.42}" ${weich}/>
    <path d="${t.glanz}" fill="${hell}" opacity="${pixel ? 0.4 : 0.55}" ${weich}/>
    ${g.schillern ? `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#iri${id})" opacity="${g.schillern}"/>` : ''}
  </g>
  <path d="${t.koerper}" fill="none" ${strich()}/>
  ${t.beine.nah.map((bn, j) => beinSvg(bn, j, false)).join('')}
  <path d="${k.wangen}${k.kamm}" fill="${dunkel}" ${strich()}/>
  <path d="${k.d}" fill="${basis}"/>
  ${musterIn('kopf' + id, 0.6)}
  <g clip-path="url(#kopf${id})">
    <path d="${k.kehle}" fill="${bauch}"/>
    <path d="${t.koerper}" fill="none"/>
  </g>
  <path d="${k.d}" fill="none" ${strich()}/>
  <path d="${k.maul}" fill="none" ${strich(0.8)}/>
  ${k.zaehne ? `<path d="${k.zaehne}" fill="#fbf6e6" ${strich(0.5)}/>` : ''}
  <path d="${k.nuester}" fill="${linie}"/>
  <path d="${k.auge}" fill="${D.hsl({ h: g.auge.h, s: 0.95, l: 0.55 })}" ${strich(0.7)}/>
  <path d="${k.pupille}" fill="#1a1410"/>
  ${pixel ? '' : `<path d="${k.lichtpunkt}" fill="#fff" opacity="0.9"/>`}
  <path d="${k.braue}" fill="${dunkel}" ${strich(0.6)}/>
  <path d="${hr.nah.d}" fill="${hornF}" ${strich()}/>
  ${k.barthaare ? `<path d="${k.barthaare}" fill="${maehne}" ${strich(0.5)}/>` : ''}
  ${fluegelSvg(fl.nah)}
</svg>`;
  }

  global.zeichneFlach = zeichneFlach;
})(window);
