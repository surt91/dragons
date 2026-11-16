/**
 * Zähler in der Seite (Init-Skript vor dem ersten Skript der App; ändert die App nicht, umhüllt nur Browser-Schnittstellen):
 *
 * - Bilder mit Skript: verschiedene Zeitstempel, an denen `requestAnimationFrame`-Rückrufe liefen, und deren Zahl.
 * - WebGL: Kontexte, Zeichenaufrufe (`drawElements`/`drawArrays`), `readPixels` (Zahl und Dauer: synchron, also echt
 *   gemessen), Texturen und Puffer mit Größe (Breite × Höhe × Bytes je Pixel, Mipmaps ×4/3), lebend und je Kontext.
 * - 2D-Leinwände: Zahl und Pixelspeicher der noch erreichbaren (WeakRef, nach erzwungener Speicherbereinigung),
 *   Aufrufe von `drawImage`, `getImageData` (Dauer) und `toBlob`.
 * - Blob-URLs: lebende Zahl und Bytes (`createObjectURL`/`revokeObjectURL`).
 * - Lange Aufgaben (PerformanceObserver `longtask`).
 *
 * `window.__leistung.lesen()` liefert den Stand, `.zuruecksetzen()` setzt die Zähler der Ereignisse zurück (nicht die
 * lebenden Objekte).
 */
export const ZAEHLER = String.raw`(() => {
  if (window.__leistung) return;
  const jetzt = () => performance.now();
  const flaeche = (s) => { const [b, h] = s.split('x').map(Number); return b * h; };
  const z = {
    rafAufrufe: 0, rafBilder: 0, letzterRaf: -1,
    zeichenaufrufe: 0, dreiecke: 0, readPixels: 0, readPixelsMs: 0, texUploads: 0, texUploadMs: 0,
    drawImage: 0, getImageData: 0, getImageDataMs: 0, toBlob: 0, langeAufgaben: [], letzteLangeAufgabe: 0,
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((t) => {
    z.rafAufrufe++;
    if (t !== z.letzterRaf) { z.rafBilder++; z.letzterRaf = t; }
    return f(t);
  });

  // ---- WebGL: Texturen und Puffer je Kontext
  const kontexte = new Set();
  const info = new WeakMap(); // Kontext → { texturen: Map<tex, bytes>, puffer: Map<buf, bytes>, gebunden, einheit, gebPuffer }
  const BPP = { 6408: 4, 6407: 3, 6403: 1, 33321: 1, 6409: 1, 6410: 2, 6406: 1, 32856: 4, 34842: 8, 34836: 16 };
  const zustand = (gl) => {
    let i = info.get(gl);
    if (!i) { i = { texturen: new Map(), puffer: new Map(), einheit: 0, gebunden: new Map(), gebPuffer: new Map(), canvas: gl.canvas }; info.set(gl, i); kontexte.add(gl); }
    return i;
  };
  const getContext = HTMLCanvasElement.prototype.getContext;
  const leinwaende = [];
  HTMLCanvasElement.prototype.getContext = function (art, ...rest) {
    const k = getContext.call(this, art, ...rest);
    if (k && !this.__gezaehlt) {
      this.__gezaehlt = true;
      if (art === 'webgl' || art === 'webgl2') zustand(k);
      else if (art === '2d') leinwaende.push(new WeakRef(this));
    }
    return k;
  };
  for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    const h = (name, f) => { const alt = proto[name]; if (alt) proto[name] = function (...a) { return f.call(this, alt, a); }; };
    h('activeTexture', function (alt, a) { zustand(this).einheit = a[0]; return alt.apply(this, a); });
    h('bindTexture', function (alt, a) { zustand(this).gebunden.set(zustand(this).einheit, a[1]); return alt.apply(this, a); });
    h('deleteTexture', function (alt, a) { zustand(this).texturen.delete(a[0]); return alt.apply(this, a); });
    h('texImage2D', function (alt, a) {
      const i = zustand(this), tex = i.gebunden.get(i.einheit);
      let b = 0, h2 = 0, fmt = a[2];
      if (a.length >= 9) { b = a[3]; h2 = a[4]; } else { const q = a[5]; b = q.naturalWidth || q.videoWidth || q.width; h2 = q.naturalHeight || q.videoHeight || q.height; }
      const t0 = jetzt();
      const r = alt.apply(this, a);
      z.texUploads++; z.texUploadMs += jetzt() - t0;
      if (tex && a[1] === 0) i.texturen.set(tex, { bytes: b * h2 * (BPP[fmt] ?? 4), mip: false, b, h: h2 });
      return r;
    });
    h('generateMipmap', function (alt, a) { const i = zustand(this), t = i.texturen.get(i.gebunden.get(i.einheit)); if (t) t.mip = true; return alt.apply(this, a); });
    h('bindBuffer', function (alt, a) { zustand(this).gebPuffer.set(a[0], a[1]); return alt.apply(this, a); });
    h('deleteBuffer', function (alt, a) { zustand(this).puffer.delete(a[0]); return alt.apply(this, a); });
    h('bufferData', function (alt, a) { const i = zustand(this), buf = i.gebPuffer.get(a[0]); if (buf) i.puffer.set(buf, typeof a[1] === 'number' ? a[1] : a[1].byteLength); return alt.apply(this, a); });
    h('drawElements', function (alt, a) { z.zeichenaufrufe++; z.dreiecke += a[1] / 3; return alt.apply(this, a); });
    h('drawArrays', function (alt, a) { z.zeichenaufrufe++; z.dreiecke += a[2] / 3; return alt.apply(this, a); });
    h('readPixels', function (alt, a) { const t0 = jetzt(); const r = alt.apply(this, a); z.readPixels++; z.readPixelsMs += jetzt() - t0; return r; });
  }
  const c2 = CanvasRenderingContext2D.prototype;
  const drawImage = c2.drawImage, getImageData = c2.getImageData;
  c2.drawImage = function (...a) { z.drawImage++; return drawImage.apply(this, a); };
  c2.getImageData = function (...a) { const t0 = jetzt(); const r = getImageData.apply(this, a); z.getImageData++; z.getImageDataMs += jetzt() - t0; return r; };
  const toBlob = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function (...a) { z.toBlob++; return toBlob.apply(this, a); };

  // ---- Blob-URLs
  const blobs = new Map();
  const create = URL.createObjectURL, revoke = URL.revokeObjectURL;
  URL.createObjectURL = (o) => { const u = create(o); blobs.set(u, o?.size ?? 0); return u; };
  URL.revokeObjectURL = (u) => { blobs.delete(u); return revoke(u); };

  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { z.langeAufgaben.push(e.duration); z.letzteLangeAufgabe = Math.max(z.letzteLangeAufgabe, e.startTime + e.duration); } }).observe({ type: 'longtask', buffered: true });
  } catch {}

  window.__leistung = {
    zuruecksetzen() {
      for (const k of Object.keys(z)) if (typeof z[k] === 'number' && k !== 'letzterRaf' && k !== 'letzteLangeAufgabe') z[k] = 0;
      z.langeAufgaben = [];
    },
    /** Millisekunden seit dem Ende der letzten langen Aufgabe (bzw. seit dem Laden). */
    ruhigSeit: () => jetzt() - z.letzteLangeAufgabe,
    letzteLangeAufgabe: () => z.letzteLangeAufgabe,
    lesen() {
      let texBytes = 0, texN = 0, pufBytes = 0, pufN = 0, puffer = 0, glN = 0;
      const texturenGross = [];
      for (const gl of kontexte) {
        if (gl.isContextLost()) continue;
        glN++;
        const i = info.get(gl);
        for (const t of i.texturen.values()) { const b = t.mip ? t.bytes * 4 / 3 : t.bytes; texBytes += b; texN++; texturenGross.push(t.b + 'x' + t.h); }
        for (const b of i.puffer.values()) { pufBytes += b; pufN++; }
        // Zeichenpuffer: Farbe (4 B), mit Kantenglättung vierfach, mit preserveDrawingBuffer doppelt (grobe Schätzung)
        const at = gl.getContextAttributes?.() ?? {};
        puffer += gl.drawingBufferWidth * gl.drawingBufferHeight * 4 * ((at.antialias ? 4 : 1) + (at.preserveDrawingBuffer ? 1 : 0) + (at.depth ? 1 : 0));
      }
      let lw = 0, lwBytes = 0, lwImDok = 0;
      for (const r of leinwaende) { const c = r.deref(); if (!c) continue; lw++; lwBytes += c.width * c.height * 4; if (c.isConnected) lwImDok++; }
      let blobBytes = 0;
      for (const b of blobs.values()) blobBytes += b;
      const la = z.langeAufgaben;
      return {
        rafAufrufe: z.rafAufrufe, rafBilder: z.rafBilder, zeichenaufrufe: z.zeichenaufrufe, dreiecke: Math.round(z.dreiecke),
        readPixels: z.readPixels, readPixelsMs: z.readPixelsMs, texUploads: z.texUploads, texUploadMs: z.texUploadMs,
        drawImage: z.drawImage, getImageData: z.getImageData, getImageDataMs: z.getImageDataMs, toBlob: z.toBlob,
        langeAufgabenN: la.length, langeAufgabenMs: la.reduce((a, b) => a + b, 0), langeAufgabeMax: la.length ? Math.max(...la) : 0,
        glKontexte: glN, texturen: texN, texturBytes: Math.round(texBytes), puffer: pufN, pufferBytes: pufBytes, zeichenpufferBytes: puffer,
        leinwaende2d: lw, leinwaende2dImDokument: lwImDok, leinwand2dBytes: lwBytes, blobUrls: blobs.size, blobBytes,
        bilderImDokument: document.images.length,
        groessteTexturen: texturenGross.sort((a, b) => flaeche(b) - flaeche(a)).slice(0, 5),
      };
    },
  };
})();`;
