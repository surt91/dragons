/**
 * Auswertung der Leistungsmessung: Statistik über Wiederholungen, Eigenzeit je Funktion aus CPU-Profilen (Browser und
 * Node, gleiches Format), Anteile einer Chromium-Spur (Skript, Stil, Layout, Zeichnen, GPU; lange Aufgaben, erzwungene
 * Layouts) und die Zuordnung minifizierter Stellen zu Quelldateien über Sourcemaps (`node:module` SourceMap).
 */
import { existsSync, readFileSync } from 'node:fs';
import { SourceMap } from 'node:module';
import { basename, join, relative } from 'node:path';

// ------------------------------------------------------------------ Statistik

/** Median, Quartile, Kleinst- und Größtwert einer Zahlenreihe (leere Reihe: null). */
export function statistik(werte) {
  const w = werte.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
  if (!w.length) return null;
  const q = (p) => {
    const i = (w.length - 1) * p, u = Math.floor(i), o = Math.ceil(i);
    return w[u] + (w[o] - w[u]) * (i - u);
  };
  return { n: w.length, median: q(0.5), q1: q(0.25), q3: q(0.75), min: w[0], max: w[w.length - 1] };
}

/** „1234 ms (± 56, n=5)“: Median und halber Quartilsabstand. */
export function alsText(s, einheit = 'ms', stellen = 0) {
  if (!s) return '–';
  const f = (x) => x.toLocaleString('de-DE', { maximumFractionDigits: stellen, minimumFractionDigits: stellen });
  return `${f(s.median)} ${einheit} (± ${f((s.q3 - s.q1) / 2)}, ${f(s.min)}–${f(s.max)}, n=${s.n})`;
}

// ------------------------------------------------------------------ Sourcemaps

const karten = new Map();

/** Sourcemap zu einer Skript-URL im Profil-Build (`dist-profil/assets/x.js` → `x.js.map`) oder null. */
function karteFuer(url, ordner) {
  if (!ordner || !url) return null;
  const datei = basename(url.split('?')[0]);
  if (!datei.endsWith('.js')) return null;
  if (karten.has(datei)) return karten.get(datei);
  const pfad = join(ordner, 'assets', `${datei}.map`);
  const karte = existsSync(pfad) ? new SourceMap(JSON.parse(readFileSync(pfad, 'utf8'))) : null;
  karten.set(datei, karte);
  return karte;
}

/** Quellpfad kürzen: `../../darstellung/src/webgl/renderer.ts` → `darstellung/src/webgl/renderer.ts`. */
export function kurzerPfad(p) {
  if (!p) return p;
  const s = p.replace(/^.*?\/packages\//, '').replace(/^(\.\.\/)+/, '').replace(/^.*node_modules\//, 'node_modules/');
  return s.replace(/^src\//, 'app/src/');
}

/** Stelle (url, Zeile, Spalte; 0-basiert wie im Profil) → Quelle, Zeile (1-basiert) und Name. */
export function stelle(url, zeile, spalte, distOrdner, wurzel) {
  const k = karteFuer(url, distOrdner);
  if (k && zeile >= 0) {
    const e = k.findEntry(zeile, spalte);
    if (e && e.originalSource) return { datei: kurzerPfad(e.originalSource), zeile: e.originalLine + 1, name: e.name ?? null };
  }
  if (url?.startsWith('file://')) return { datei: relative(wurzel, url.slice(7)), zeile: zeile + 1, name: null };
  if (url) return { datei: url.replace(/^https?:\/\/[^/]+\//, ''), zeile: zeile + 1, name: null };
  return { datei: '', zeile: 0, name: null };
}

// ------------------------------------------------------------------ CPU-Profil

const SONDER = new Set(['(idle)', '(program)', '(garbage collector)', '(root)']);

/**
 * Eigenzeit je Funktion eines CPU-Profils (Chrome- bzw. V8-Format): Zeit der Stichproben, die in der Funktion selbst
 * lagen. Zusammengefasst nach Quelle und Zeile; dazu Leerlauf, „(program)“ (Browser intern) und Speicherbereinigung.
 */
export function eigenzeiten(profil, { distOrdner = null, wurzel = process.cwd(), filter = null } = {}) {
  const knoten = new Map(profil.nodes.map((n) => [n.id, n]));
  // Eltern merken: Eingebaute Funktionen (getImageData, readPixels …) haben keinen Ort; sie zählen beim Aufrufer mit
  const eltern = new Map();
  for (const n of profil.nodes) for (const k of n.children ?? []) eltern.set(k, n);
  const zeit = new Map();
  const { samples = [], timeDeltas = [] } = profil;
  for (let i = 0; i < samples.length; i++) {
    // die Zeit bis zur nächsten Stichprobe gehört zu dieser
    const dt = (timeDeltas[i + 1] ?? 0) / 1000;
    zeit.set(samples[i], (zeit.get(samples[i]) ?? 0) + dt);
  }
  const sonder = { '(idle)': 0, '(program)': 0, '(garbage collector)': 0 };
  const je = new Map();
  let skript = 0;
  for (const [id, ms] of zeit) {
    const n = knoten.get(id);
    const cf = n.callFrame;
    if (SONDER.has(cf.functionName)) {
      if (cf.functionName in sonder) sonder[cf.functionName] += ms;
      continue;
    }
    const s = stelle(cf.url, cf.lineNumber, cf.columnNumber, distOrdner, wurzel);
    if (filter && !filter(s, cf)) continue;
    let name = cf.functionName || s.name || '(anonym)';
    let ort = s.datei ? `${s.datei}:${s.zeile}` : '';
    if (!ort) {
      // nativ: Ort des nächsten Aufrufers mit Quelle
      let a = eltern.get(id);
      while (a && !a.callFrame.url) a = eltern.get(a.id);
      if (a) {
        const q = stelle(a.callFrame.url, a.callFrame.lineNumber, a.callFrame.columnNumber, distOrdner, wurzel);
        name = `${name} ← ${a.callFrame.functionName || q.name || '(anonym)'}`;
        ort = `${q.datei}:${q.zeile}`;
      } else ort = '(nativ)';
    }
    const schluessel = `${name}|${ort}`;
    const e = je.get(schluessel) ?? { funktion: name, ort, ms: 0 };
    e.ms += ms;
    je.set(schluessel, e);
    skript += ms;
  }
  const gesamt = skript + sonder['(program)'] + sonder['(garbage collector)'];
  const liste = [...je.values()].sort((a, b) => b.ms - a.ms).map((e) => ({ ...e, anteil: gesamt ? e.ms / gesamt : 0 }));
  // je Datei
  const dateien = new Map();
  for (const e of liste) {
    const d = e.ort.replace(/:\d+$/, '');
    dateien.set(d, (dateien.get(d) ?? 0) + e.ms);
  }
  return {
    gesamtMs: gesamt, skriptMs: skript, leerlaufMs: sonder['(idle)'], programmMs: sonder['(program)'], gcMs: sonder['(garbage collector)'],
    funktionen: liste,
    dateien: [...dateien].sort((a, b) => b[1] - a[1]).map(([datei, ms]) => ({ datei, ms, anteil: gesamt ? ms / gesamt : 0 })),
  };
}

/** Mehrere Auswertungen (gleiche Szene, mehrere Läufe oder Prozesse) zusammenlegen. */
export function eigenzeitenVereinen(liste) {
  const je = new Map(), dateien = new Map();
  const summe = { gesamtMs: 0, skriptMs: 0, leerlaufMs: 0, programmMs: 0, gcMs: 0 };
  for (const a of liste) {
    for (const k of Object.keys(summe)) summe[k] += a[k];
    for (const f of a.funktionen) {
      const k = `${f.funktion}|${f.ort}`;
      je.set(k, { ...f, ms: (je.get(k)?.ms ?? 0) + f.ms });
    }
    for (const d of a.dateien) dateien.set(d.datei, (dateien.get(d.datei) ?? 0) + d.ms);
  }
  const g = summe.gesamtMs;
  return {
    ...summe,
    funktionen: [...je.values()].sort((a, b) => b.ms - a.ms).map((f) => ({ ...f, anteil: g ? f.ms / g : 0 })),
    dateien: [...dateien].sort((a, b) => b[1] - a[1]).map(([datei, ms]) => ({ datei, ms, anteil: g ? ms / g : 0 })),
  };
}

// ------------------------------------------------------------------ Spur (Trace)

/** Ereignisnamen der Spur → Bereich. Was hier fehlt, zählt als „sonstiges“. */
const BEREICH = {
  skript: ['FunctionCall', 'EvaluateScript', 'v8.compile', 'v8.compileModule', 'v8.evaluateModule', 'TimerFire', 'FireAnimationFrame', 'EventDispatch',
    'RunMicrotasks', 'v8.run', 'V8.GCFinalizeMC', 'MajorGC', 'MinorGC', 'GCEvent', 'BlinkGC.AtomicPhase', 'FireIdleCallback', 'v8.produceCache',
    'CompileScript', 'CompileCode', 'OptimizeCode', 'CacheScript', 'ParseHTML', 'XHRReadyStateChange', 'RunMicrotask', 'V8.GC_SCAVENGER', 'ScheduleStyleRecalculation'],
  stil: ['UpdateLayoutTree', 'RecalculateStyles', 'ParseAuthorStyleSheet', 'StyleRecalcInvalidationTracking'],
  layout: ['Layout', 'UpdateLayerTree', 'IntersectionObserverController::computeIntersections', 'ComputeIntersections'],
  zeichnen: ['Paint', 'PaintImage', 'PrePaint', 'Layerize', 'CompositeLayers', 'Decode Image', 'Decode LazyPixelRef', 'ImageDecodeTask', 'Rasterize',
    'RasterTask', 'Commit', 'UpdateLayer', 'PaintSetup', 'Draw LazyPixelRef'],
};
const NAME_BEREICH = new Map(Object.entries(BEREICH).flatMap(([b, namen]) => namen.map((n) => [n, b])));
const SKRIPT_HUELLE = new Set(['FunctionCall', 'EvaluateScript', 'TimerFire', 'FireAnimationFrame', 'EventDispatch', 'RunMicrotasks', 'v8.run', 'FireIdleCallback', 'v8.evaluateModule']);

/**
 * Spur von Chromium (`browser.startTracing`) auswerten: Eigenzeit je Bereich auf dem Hauptthread der Seite, lange
 * Aufgaben (> 50 ms), erzwungene Layouts (Stil/Layout innerhalb von Skript) mit Ort, Bilder (DrawFrame) und die
 * beschäftigte Zeit des GPU-Prozesses und der Rasterthreads.
 */
export function spurAuswerten(spur, { distOrdner = null, wurzel = process.cwd() } = {}) {
  const ereignisse = (Array.isArray(spur) ? spur : spur.traceEvents) ?? [];
  const threadName = new Map(), prozessName = new Map();
  for (const e of ereignisse) {
    if (e.ph === 'M' && e.name === 'thread_name') threadName.set(`${e.pid}:${e.tid}`, e.args.name);
    if (e.ph === 'M' && e.name === 'process_name') prozessName.set(e.pid, e.args.name);
  }
  // Hauptthread der Seite: der CrRendererMain mit den meisten Ereignissen
  const zaehl = new Map();
  for (const e of ereignisse) {
    const k = `${e.pid}:${e.tid}`;
    if (threadName.get(k) === 'CrRendererMain' && e.ph === 'X') zaehl.set(k, (zaehl.get(k) ?? 0) + 1);
  }
  const haupt = [...zaehl].sort((a, b) => b[1] - a[1])[0]?.[0];
  const x = (filter) => ereignisse.filter((e) => e.ph === 'X' && typeof e.dur === 'number' && filter(e)).sort((a, b) => a.ts - b.ts || b.dur - a.dur);

  // Eigenzeit je Ereignis auf dem Hauptthread (Kinder abziehen) und Verschachtelung in Skript
  const hauptEr = x((e) => `${e.pid}:${e.tid}` === haupt);
  const bereiche = { skript: 0, stil: 0, layout: 0, zeichnen: 0, sonstiges: 0 };
  const stapel = [];
  const erzwungen = new Map();
  let erzwungenMs = 0, erzwungenN = 0;
  const lang = [];
  let fensterAnfang = Infinity, fensterEnde = -Infinity;
  const eigen = new Map();
  const sonstige = new Map();
  for (const e of hauptEr) {
    while (stapel.length && stapel.at(-1).ende <= e.ts) stapel.pop();
    const eltern = stapel.at(-1);
    if (eltern) eltern.kinder += e.dur;
    const eintrag = { e, ende: e.ts + e.dur, kinder: 0 };
    stapel.push(eintrag);
    eigen.set(e, eintrag);
    if (e.name === 'RunTask' && stapel.length === 1) {
      fensterAnfang = Math.min(fensterAnfang, e.ts);
      fensterEnde = Math.max(fensterEnde, e.ts + e.dur);
      if (e.dur > 50_000) lang.push(e.dur / 1000);
    }
    if ((e.name === 'Layout' || e.name === 'UpdateLayoutTree') && stapel.slice(0, -1).some((s) => SKRIPT_HUELLE.has(s.e.name))) {
      erzwungenN++;
      erzwungenMs += e.dur / 1000;
      const st = e.args?.beginData?.stackTrace?.[0] ?? e.args?.data?.stackTrace?.[0];
      const ort = st ? (() => {
        const s = stelle(st.url, st.lineNumber - 1, st.columnNumber - 1, distOrdner, wurzel);
        return `${st.functionName || s.name || '(anonym)'} ${s.datei}:${s.zeile}`;
      })() : '(ohne Stapel)';
      const k = `${e.name} ${ort}`;
      const v = erzwungen.get(k) ?? { art: e.name, ort, n: 0, ms: 0 };
      v.n++;
      v.ms += e.dur / 1000;
      erzwungen.set(k, v);
    }
  }
  for (const { e, kinder } of eigen.values()) {
    const ms = Math.max(0, e.dur - kinder) / 1000;
    const b = NAME_BEREICH.get(e.name) ?? (e.name.startsWith('V8.') || e.name.startsWith('v8') ? 'skript' : e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask' ? null : 'sonstiges');
    if (b) bereiche[b] += ms;
    if (b === 'sonstiges') sonstige.set(e.name, (sonstige.get(e.name) ?? 0) + ms);
  }
  // GPU-Prozess und Raster: beschäftigte Zeit oberster Ereignisse
  const beschaeftigt = (pred) => {
    let summe = 0;
    const offen = new Map();
    for (const e of x((e) => pred(`${e.pid}:${e.tid}`, e.pid))) {
      const k = `${e.pid}:${e.tid}`;
      const bis = offen.get(k) ?? -Infinity;
      if (e.ts >= bis) {
        summe += e.dur;
        offen.set(k, e.ts + e.dur);
      } else if (e.ts + e.dur > bis) {
        summe += e.ts + e.dur - bis;
        offen.set(k, e.ts + e.dur);
      }
    }
    return summe / 1000;
  };
  const gpuMs = beschaeftigt((k, pid) => /GPU/i.test(prozessName.get(pid) ?? '') && /CrGpuMain|VizCompositor|GpuMain/i.test(threadName.get(k) ?? ''));
  const rasterMs = beschaeftigt((k) => /CompositorTileWorker|Raster/i.test(threadName.get(k) ?? ''));
  const bilder = ereignisse.filter((e) => e.name === 'DrawFrame' && (e.ph === 'X' || e.ph === 'I' || e.ph === 'b' || e.ph === 'n')).length;
  const dauerMs = Number.isFinite(fensterAnfang) ? (fensterEnde - fensterAnfang) / 1000 : 0;
  return {
    hauptthreadMs: Object.values(bereiche).reduce((a, b) => a + b, 0),
    bereiche,
    sonstige: [...sonstige].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, ms]) => ({ name, ms })),
    gpuMs, rasterMs, bilder, spanneMs: dauerMs,
    langeAufgaben: { n: lang.length, summeMs: lang.reduce((a, b) => a + b, 0), maxMs: lang.length ? Math.max(...lang) : 0 },
    erzwungen: { n: erzwungenN, ms: erzwungenMs, orte: [...erzwungen.values()].sort((a, b) => b.ms - a.ms).slice(0, 12) },
  };
}

// ------------------------------------------------------------------ Tabellen

/** Einfache Texttabelle mit rechtsbündigen Zahlenspalten. */
export function tabelle(kopf, zeilen) {
  const alle = [kopf, ...zeilen].map((z) => z.map((x) => String(x ?? '')));
  const breiten = kopf.map((_, i) => Math.max(...alle.map((z) => z[i].length)));
  const zahl = (s) => /^[-+±\d.,%\s]+[a-zA-Z%]*/.test(s) && /\d/.test(s);
  return alle.map((z, j) => z.map((x, i) => (zahl(x) && i > 0 ? x.padStart(breiten[i]) : x.padEnd(breiten[i]))).join('  ').trimEnd()
    + (j === 0 ? `\n${breiten.map((b) => '-'.repeat(b)).join('  ')}` : '')).join('\n');
}

export const prozent = (x) => `${(100 * x).toLocaleString('de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} %`;
export const mb = (bytes) => `${(bytes / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} MB`;
