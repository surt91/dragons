/* Gemeinsamer Seitenaufbau für die prozeduralen Stilproben (A, B, D1). */
(function (global) {
  'use strict';
  const D = global.Drache;

  function arten() {
    const A = D.ARTEN;
    const kopie = (g, seed) => Object.assign(JSON.parse(JSON.stringify(g)), { musterSeed: seed });
    const hybrid = D.mische(A.wyvern, A.glutdrache, 0.5, 'Glutwyvern');
    Object.assign(hybrid, {
      latein: 'Draco ignifer × Wyvernus aculeatus', musterSeed: 77, hornTyp: 'gebogen', hornLaenge: 40,
      farbe: { h: 16, s: 0.72, l: 0.5 }, bauch: { ...A.glutdrache.bauch }, haut: { ...A.glutdrache.haut },
      muster: { ...A.wyvern.muster, h: 0, s: 0.7, l: 0.26, kontrast: 0.5 }, auge: { h: 50 },
    });
    return [
      { key: 'glutdrache', g: kopie(A.glutdrache, 11), text: 'Vierbeinig, geflügelt, Feuer' },
      { key: 'wyvern', g: kopie(A.wyvern, 12), text: 'Zweibeinig, Flügel als Arme, Giftstachel' },
      { key: 'lindwurm', g: kopie(A.lindwurm, 13), text: 'Flügellos, Schlangenleib, gepanzert' },
      { key: 'himmelsdrache', g: kopie(A.himmelsdrache, 14), text: 'Lang, schwebend, Barthaare und Mähne' },
      { key: 'hybrid', g: hybrid, text: 'Hybrid: Körperbau gemittelt, Feuerfarbe dominant, Streifen vom Wyvern' },
    ];
  }

  function geschwister() {
    const basis = D.ARTEN.glutdrache;
    const out = [];
    for (let i = 0; i < 6; i++) {
      const g = D.variiere(basis, 200 + i, 1.1);
      let label = `Geschwister ${i + 1}`;
      if (i === 4) {
        g.farbe = { h: g.farbe.h, s: 0.08, l: 0.9 }; g.bauch = { h: 40, s: 0.15, l: 0.94 };
        g.haut = { h: 350, s: 0.35, l: 0.86 }; g.muster.kontrast *= 0.35; g.muster.l = 0.75; g.muster.s = 0.1;
        g.auge = { h: 350 }; label += ' · Albino (aa)';
      }
      if (i === 5) {
        g.farbe = { h: g.farbe.h, s: 0.35, l: 0.17 }; g.bauch = { h: 20, s: 0.35, l: 0.34 };
        g.haut = { h: 5, s: 0.45, l: 0.3 }; g.muster.l = 0.07; label += ' · Melanist';
      }
      out.push({ key: 'g' + i, g, text: label });
    }
    return out;
  }

  async function aufbauen(opts) {
    const param = new URLSearchParams(location.search);
    const nur = param.get('nur');
    const ziel = document.getElementById('inhalt');
    const karte = async (eintrag, breite, mitText = true) => {
      const div = document.createElement('figure');
      div.className = 'karte';
      const inhalt = await opts.zeichne(eintrag.g, breite);
      if (typeof inhalt === 'string') div.innerHTML = inhalt; else div.appendChild(inhalt);
      if (mitText) {
        const cap = document.createElement('figcaption');
        cap.innerHTML = opts.beschriftung ? opts.beschriftung(eintrag) : `<b>${eintrag.g.name}</b> <span>${eintrag.text}</span>`;
        div.appendChild(cap);
      }
      return div;
    };
    if (nur && nur !== 'variation') {
      document.body.classList.add('einzeln');
      const e = arten().find((a) => a.key === nur);
      ziel.appendChild(await karte(e, Number(param.get('breite') || 1000), param.get('text') !== '0'));
    } else if (nur === 'variation') {
      document.body.classList.add('einzeln');
      const grid = document.createElement('section');
      grid.className = 'raster';
      for (const e of geschwister()) grid.appendChild(await karte(e, 560));
      ziel.appendChild(grid);
    } else {
      const h1 = document.createElement('h2'); h1.textContent = opts.titelArten || 'Arten und ein Hybrid'; ziel.appendChild(h1);
      const grid = document.createElement('section'); grid.className = 'raster';
      for (const e of arten()) grid.appendChild(await karte(e, 560));
      ziel.appendChild(grid);
      const h2 = document.createElement('h2'); h2.textContent = opts.titelVariation || 'Ein Gelege: sechs Glutdrachen-Geschwister'; ziel.appendChild(h2);
      const grid2 = document.createElement('section'); grid2.className = 'raster';
      for (const e of geschwister()) grid2.appendChild(await karte(e, 560));
      ziel.appendChild(grid2);
    }
    document.body.dataset.fertig = '1';
  }

  global.Seite = { aufbauen, arten, geschwister };
})(window);
