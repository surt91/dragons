/* Stil B – Naturkunde-Illustration: gleiche Geometrie wie Stil A, gerendert als Tusche + Aquarell. */
(function (global) {
  'use strict';
  const D = global.Drache;
  let zaehler = 0;
  const TUSCHE = '#3a2a1c';

  // Pigment: etwas entsättigt und aufgehellt, damit es auf Papier wie Lasur wirkt
  const pigment = (c, dl = 0) => D.hsl({ h: c.h, s: Math.min(1, c.s * 0.88), l: Math.min(0.93, c.l + (1 - c.l) * 0.12 + dl) });
  const pigmentDunkel = (c) => D.hsl({ h: c.h + 6, s: Math.min(1, c.s * 0.85), l: c.l * 0.6 });

  function zeichneNaturkunde(g, opts = {}) {
    const id = 'b' + zaehler++;
    const t = D.bauen(g);
    const rand = 26;
    const bb = t.bbox;
    const vb = [bb.x - rand, bb.y - rand, bb.w + 2 * rand, bb.h + 2 * rand];
    const c = g.farbe, m = g.muster, k = t.kopf, fl = t.fluegel, hr = t.hoerner;
    const mUrl = D.musterBild(g, D.hslZuRgb({ h: m.h, s: m.s * 0.7, l: Math.min(0.6, m.l + 0.08) }));
    const mz = 3.1 * m.groesse;
    let clipNr = 0;

    // Aquarell-Lasur: verwackelte Fläche + dunklerer, weicher Pigmentrand nach innen
    const lasur = (d, farbe, rand = pigmentDunkel(c), deckung = 0.9) => {
      const cid = `c${id}_${clipNr++}`;
      return `<g filter="url(#aq${id})">
        <clipPath id="${cid}"><path d="${d}"/></clipPath>
        <path d="${d}" fill="${farbe}" opacity="${deckung}"/>
        <g clip-path="url(#${cid})"><path d="${d}" fill="none" stroke="${rand}" stroke-width="7" opacity="0.38" filter="url(#weich${id})"/></g>
      </g>`;
    };
    const tusche = (d, breite = 1.3, extra = '') =>
      `<path d="${d}" fill="none" stroke="${TUSCHE}" stroke-width="${breite}" stroke-linejoin="round" stroke-linecap="round" filter="url(#wackel${id})" ${extra}/>`;
    const skizze = (d, breite = 1.3) =>
      tusche(d, breite) + `<g transform="translate(0.9 0.6)" opacity="0.3">${tusche(d, breite * 0.7)}</g>`;
    const schraffur = (clipD, band, muster = 'h', deckung = 0.55) => {
      const cid = `c${id}_${clipNr++}`;
      return `<clipPath id="${cid}"><path d="${clipD}"/></clipPath>
        <g clip-path="url(#${cid})"><path d="${band}" fill="url(#${muster}${id})" opacity="${deckung}" filter="url(#wackel${id})"/></g>`;
    };

    const bein = (bn) => `${lasur(bn.d, pigment(c))}${schraffur(bn.d, bn.schatten, 'h', 0.5)}${skizze(bn.d)}
      ${lasur(bn.krallen, pigment(g.horn, -0.15), TUSCHE, 0.9)}${tusche(bn.krallen, 0.9)}`;
    const fluegel = (f) => f ? `${lasur(f.haut, pigment(g.haut, 0.08), pigmentDunkel(g.haut), 0.75)}
      ${schraffur(f.haut, f.haut, 'v', 0.12)}
      ${lasur(f.knochen, pigment(c, -0.05))}${tusche(f.knochen, 1.0)}${tusche(f.haut, 1.3)}
      ${lasur(f.daumen, pigment(g.horn, -0.2))}${tusche(f.daumen, 0.9)}` : '';

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map((x) => x.toFixed(1)).join(' ')}" width="${opts.breite || vb[2]}" height="${opts.breite ? (opts.breite * vb[3]) / vb[2] : vb[3]}" style="mix-blend-mode:multiply">
  <defs>
    <filter id="aq${id}" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="${(g.musterSeed || 1) % 50}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" result="v"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.32" numOctaves="2" seed="4" result="korn"/>
      <feColorMatrix in="korn" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.85 1.2" result="kornA"/>
      <feComposite in="v" in2="kornA" operator="in"/>
    </filter>
    <filter id="wackel${id}" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="7" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="weich${id}"><feGaussianBlur stdDeviation="3.5"/></filter>
    <filter id="scharf${id}" x="0" y="0" width="1" height="1"><feComponentTransfer><feFuncA type="linear" slope="4" intercept="-1.5"/></feComponentTransfer></filter>
    <pattern id="h${id}" patternUnits="userSpaceOnUse" width="4.2" height="4.2" patternTransform="rotate(38)">
      <line x1="0" y1="0" x2="0" y2="4.2" stroke="${TUSCHE}" stroke-width="0.75"/>
    </pattern>
    <pattern id="x${id}" patternUnits="userSpaceOnUse" width="4.2" height="4.2" patternTransform="rotate(-38)">
      <line x1="0" y1="0" x2="0" y2="4.2" stroke="${TUSCHE}" stroke-width="0.65"/>
    </pattern>
    <pattern id="v${id}" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="rotate(70)">
      <line x1="0" y1="0" x2="0" y2="9" stroke="${TUSCHE}" stroke-width="0.6"/>
    </pattern>
    <pattern id="sch${id}" patternUnits="userSpaceOnUse" width="10" height="7">
      <path d="M0 3.5 Q2.5 7 5 3.5 Q7.5 7 10 3.5 M-2.5 0 Q0 3.5 2.5 0 Q5 3.5 7.5 0 Q10 3.5 12.5 0" fill="none" stroke="${TUSCHE}" stroke-width="0.6"/>
    </pattern>
    <pattern id="m${id}" patternUnits="userSpaceOnUse" width="${128 * mz}" height="${96 * mz}">
      <image href="${mUrl}" width="${128 * mz}" height="${96 * mz}" preserveAspectRatio="none"/>
    </pattern>
    <clipPath id="k${id}"><path d="${t.koerper}"/></clipPath>
    <clipPath id="kopf${id}"><path d="${k.d}"/></clipPath>
  </defs>
  <g opacity="0.82">
    ${fluegel(fl.fern)}
    ${lasur(hr.fern.d, pigment(g.horn, -0.12))}${tusche(hr.fern.d, 1.0)}
    ${t.beine.fern.map(bein).join('')}
  </g>
  ${t.ruecken.map((d) => lasur(d, g.rueckenTyp === 'maehne' ? pigment(g.maehne || g.haut) : pigment(c, -0.1)) + tusche(d, 1.0)).join('')}
  ${t.spitze ? lasur(t.spitze, g.schwanzSpitze === 'quaste' ? pigment(g.maehne || g.haut) : pigment(c, -0.08)) + skizze(t.spitze) : ''}
  ${lasur(t.koerper, pigment(c))}
  <g clip-path="url(#k${id})">
    <g filter="url(#aq${id})"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#m${id})" filter="url(#scharf${id})" opacity="${Math.min(0.9, m.kontrast * 1.3).toFixed(2)}"/></g>
    ${lasur(t.bauch, pigment(g.bauch, 0.02), pigmentDunkel(g.bauch), 0.85)}
    <rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#sch${id})" opacity="0.22" filter="url(#wackel${id})"/>
    <path d="${t.schatten}" fill="url(#h${id})" opacity="0.6" filter="url(#wackel${id})"/>
    <path d="${t.tiefschatten}" fill="url(#x${id})" opacity="0.5" filter="url(#wackel${id})"/>
    ${tusche(t.bauchplatten, 0.8)}
  </g>
  ${skizze(t.koerper, 1.5)}
  ${t.beine.nah.map(bein).join('')}
  ${k.wangen || k.kamm ? lasur(k.wangen + k.kamm, pigment(c, -0.1)) + tusche(k.wangen + k.kamm, 1.0) : ''}
  ${lasur(k.d, pigment(c))}
  <g clip-path="url(#kopf${id})">
    ${lasur(k.kehle, pigment(g.bauch, 0.02), pigmentDunkel(g.bauch), 0.85)}
    <rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#sch${id})" opacity="0.16"/>
  </g>
  ${skizze(k.d, 1.5)}
  ${tusche(k.maul, 1.2)}
  ${k.zaehne ? `<path d="${k.zaehne}" fill="#fbf4e2"/>${tusche(k.zaehne, 0.8)}` : ''}
  <path d="${k.nuester}" fill="${TUSCHE}" opacity="0.85"/>
  ${lasur(k.auge, D.hsl({ h: g.auge.h, s: 0.7, l: 0.6 }), TUSCHE, 1)}
  <path d="${k.pupille}" fill="${TUSCHE}"/>
  <path d="${k.lichtpunkt}" fill="#fffaf0"/>
  ${tusche(k.auge, 1.1)}${tusche(k.braue, 1.0)}
  ${lasur(hr.nah.d, pigment(g.horn, -0.05))}${tusche(hr.nah.ringe, 0.7, 'opacity="0.7"')}${skizze(hr.nah.d, 1.2)}
  ${k.barthaare ? lasur(k.barthaare, pigment(g.maehne || g.haut)) + tusche(k.barthaare, 0.8) : ''}
  ${fluegel(fl.nah)}
</svg>`;
    return svg;
  }

  global.zeichneNaturkunde = zeichneNaturkunde;
})(window);
