/*
 * Stil D1 – prozedurale Pixelart. Der Drache wird mit dem Vektor-Generator (Stil A, Pixel-Variante)
 * in sehr kleiner Auflösung gerastert, auf eine begrenzte Palette reduziert (k-Means) und hart
 * freigestellt. Ergebnis: echte Pixelart mit voller Gen-Variation, ohne handgezeichnete Sprites.
 */
(function (global) {
  'use strict';
  const D = global.Drache;

  function kmeans(pixel, k, runden = 12) {
    // pixel: Array von [r, g, b]; Start: nach Helligkeit gleichmäßig verteilt
    const sortiert = pixel.slice().sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
    let zentren = [];
    for (let i = 0; i < k; i++) zentren.push(sortiert[Math.floor(((i + 0.5) / k) * sortiert.length)].slice());
    const zuordnung = new Int32Array(pixel.length);
    for (let r = 0; r < runden; r++) {
      const summe = zentren.map(() => [0, 0, 0, 0]);
      for (let i = 0; i < pixel.length; i++) {
        const p = pixel[i];
        let best = 0, bestD = Infinity;
        for (let j = 0; j < zentren.length; j++) {
          const z = zentren[j];
          const d = (p[0] - z[0]) ** 2 * 0.3 + (p[1] - z[1]) ** 2 * 0.59 + (p[2] - z[2]) ** 2 * 0.11;
          if (d < bestD) { bestD = d; best = j; }
        }
        zuordnung[i] = best;
        const s = summe[best]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
      }
      zentren = summe.map((s, j) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : zentren[j]));
    }
    return { zentren: zentren.map((z) => z.map(Math.round)), zuordnung };
  }

  async function zeichnePixel(g, anzeigeBreite = 560, opts = {}) {
    const pxBreite = opts.pixelBreite || 128;
    const t = D.bauen(g);
    const vbw = t.bbox.w + 52;
    const skala = pxBreite / vbw;
    const svg = zeichneFlach(g, { pixel: true, linienBreite: 1.25 / skala, breite: pxBreite });
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    const w = pxBreite, h = Math.round(img.naturalHeight || (pxBreite * (t.bbox.h + 52)) / vbw);
    const can = document.createElement('canvas');
    can.width = w; can.height = h;
    const ctx = can.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const daten = ctx.getImageData(0, 0, w, h);
    const d = daten.data;
    const idx = [], farben = [];
    for (let i = 0; i < w * h; i++) {
      if (d[i * 4 + 3] >= 120) {
        // vor der Quantisierung leicht entmultiplizieren, damit Kanten nicht vergrauen
        const a = d[i * 4 + 3] / 255;
        idx.push(i);
        farben.push([Math.min(255, d[i * 4] / Math.max(a, 0.6)), Math.min(255, d[i * 4 + 1] / Math.max(a, 0.6)), Math.min(255, d[i * 4 + 2] / Math.max(a, 0.6))]);
      }
    }
    const { zentren, zuordnung } = kmeans(farben, opts.farben || 14);
    for (let i = 0; i < w * h; i++) d[i * 4 + 3] = 0;
    idx.forEach((i, n) => {
      const z = zentren[zuordnung[n]];
      d[i * 4] = z[0]; d[i * 4 + 1] = z[1]; d[i * 4 + 2] = z[2]; d[i * 4 + 3] = 255;
    });
    // äußere Kontur: transparente Pixel neben dem Drachen werden dunkel (1 px)
    const deckend = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] === 255;
    const kontur = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!deckend(x, y) && (deckend(x - 1, y) || deckend(x + 1, y) || deckend(x, y - 1) || deckend(x, y + 1))) kontur.push(y * w + x);
    }
    const dunkel = zentren.slice().sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]))[0];
    for (const i of kontur) { d[i * 4] = dunkel[0] * 0.8; d[i * 4 + 1] = dunkel[1] * 0.8; d[i * 4 + 2] = dunkel[2] * 0.8; d[i * 4 + 3] = 255; }
    ctx.putImageData(daten, 0, 0);
    // Bodenschatten als Pixelreihe
    if (!t.schwebt) {
      const bodenY = Math.round(h - 26 * skala);
      ctx.fillStyle = 'rgba(60,45,30,0.18)';
      const x0 = Math.round(w * 0.18), x1 = Math.round(w * 0.86);
      for (let x = x0; x < x1; x++) if (!deckend(x, bodenY)) ctx.fillRect(x, bodenY, 1, 1);
    }
    can.style.width = anzeigeBreite + 'px';
    can.style.imageRendering = 'pixelated';
    can.className = 'pixel';
    return can;
  }

  global.zeichnePixel = zeichnePixel;
})(window);
