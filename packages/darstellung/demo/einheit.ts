/**
 * Vergleichsbogen „Einheitliche Drachen“ (Roadmap, Vorschlag `design/vorschlaege/einheitliche-drachen.md`).
 * Je Fall (alle Referenzarten, ein gezüchteter Mischling) und je Anzeigeort in der echten App-Größe:
 *   Standbild heute (Zeichenplan, WebGL, ein Guss) | Figur heute (Teile in Auflösung Maßstab · Dichte, Papierschatten je Teil)
 *   | Prototypen der Ansätze (nur hier in der Demo, nicht in der Paketschnittstelle).
 * Unter jedem Bild: Schärfe (mittlerer Helligkeitssprung je Pixel im Drachen) und Abweichung zum Standbild.
 * `?faelle=glutdrache,mischling` wählt Fälle, `?orte=fenster,rennen` Orte, `?lupe=3` vergrößert (Pixel sichtbar).
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import {
  type Aussehen, type ArtId, REFERENZ_AUSSEHEN, berechneAussehen, erzeugeGruender, erzeugeNachkomme, erzeugeZufall,
} from '@drachen/kern';
import {
  type BildOptionen, DrachenRenderer, type Loesung, type Papierfigur, type RaumBild, bauen, figurAufloesung, figurBild, loese, papierfigur, zeichenplan,
  ruheStellung, stellung, zeichneFigur, SCHATTEN_LEICHT, STANDBILD_MORPHS, skaliert, type Bewegung, type Figurhaltung,
} from '../src/index.ts';

const param = new URLSearchParams(location.search);
const LUPE = Number(param.get('lupe') ?? 1);

interface Fall { id: string; name: string; a: Aussehen }
function mischling(): Aussehen {
  const g = (art: ArtId, seed: number, geschlecht: 'weiblich' | 'maennlich') =>
    erzeugeGruender(art, erzeugeZufall(seed), { id: `l7-${art}-${seed}`, geschlecht });
  const kind = erzeugeNachkomme(g('glutdrache', 101, 'weiblich'), g('wyvern', 707, 'maennlich'), erzeugeZufall(808));
  return berechneAussehen(kind.genom, { musterSeed: kind.musterSeed });
}
const ALLE: Fall[] = [
  ...(Object.keys(REFERENZ_AUSSEHEN) as ArtId[]).map((art) => ({ id: art, name: art, a: REFERENZ_AUSSEHEN[art] })),
  { id: 'mischling', name: 'Glut × Wyvern (gezüchtet)', a: mischling() },
];
const wahlF = param.get('faelle')?.split(',');
const FAELLE = wahlF ? ALLE.filter((f) => wahlF.includes(f.id)) : ALLE;

/**
 * Anzeigeorte in App-Größe. `standbild`: wie das Standbild entsteht (bzw. für Orte, die heute schon Figur zeigen, welches
 * Standbild man dort zeigen würde). Maße aus der App: DrachenBild „klein“ 260 × 168 und „buehne“ 420 × 270 (Dichte 2),
 * Box-Porträt 152 × 205, Hof-Maßstab etwa 0,35 CSS-px je Welt-Einheit, Flugrennen 200 × 128 · 0,85 · 0,9 (Dichte 2).
 */
interface Ort {
  id: string; name: string; haltung: Figurhaltung; bewegung: Bewegung; t: number;
  standbild: () => BildOptionen;
}
const ORTE_ALLE: Ort[] = [
  { id: 'buehne', name: 'Fenster „buehne“ 420 × 270', haltung: 'stehend', bewegung: 'stehen', t: 0,
    standbild: () => ({ passend: { breite: 420, hoehe: 270 }, fest: true, dichte: 2, rand: 10 }) },
  { id: 'fenster', name: 'Fenster „klein“ 260 × 168', haltung: 'stehend', bewegung: 'stehen', t: 0,
    standbild: () => ({ passend: { breite: 260, hoehe: 168 }, fest: true, dichte: 2, rand: 10 }) },
  { id: 'portraet', name: 'Box-Porträt 152 × 205', haltung: 'stehend', bewegung: 'stehen', t: 0,
    standbild: () => ({ ausschnitt: 'portraet', passend: { breite: 152, hoehe: 205 }, fest: true, dichte: 2, rand: 0 }) },
  { id: 'hof', name: 'Hof/Raum, Maßstab 0,35', haltung: 'stehend', bewegung: 'stehen', t: 0,
    standbild: () => ({ massstab: 0.35, dichte: 2, rand: 2 }) },
  { id: 'rennen', name: 'Flugrennen ~150 px', haltung: 'fliegend', bewegung: 'fliegen', t: 0,
    standbild: () => ({ pose: 'fliegend', passend: { breite: 153, hoehe: 98 }, fest: true, dichte: 2, rand: 4 }) },
];
const wahlO = param.get('orte')?.split(',');
const ORTE = wahlO ? ORTE_ALLE.filter((o) => wahlO.includes(o.id)) : ORTE_ALLE;

/** Ein Bild in der Zielgröße (Gerätepixel) und seine Breite in CSS-Pixeln. */
interface Bild { canvas: HTMLCanvasElement; breite: number; text: string }

function leinwand(b: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(b));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Verkleinern in Halbierungsschritten (wie Mip-Stufen), zuletzt auf die Zielgröße; jeder Schritt bilinear. */
function verkleinere(quelle: HTMLCanvasElement, b: number, h: number): HTMLCanvasElement {
  let c = quelle;
  while (c.width / 2 >= b * 1.001 && c.height / 2 >= h * 1.001) {
    const n = leinwand(c.width / 2, c.height / 2);
    const x = n.getContext('2d')!;
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, n.width, n.height);
    c = n;
  }
  const z = leinwand(b, h);
  const x = z.getContext('2d')!;
  x.imageSmoothingQuality = 'high';
  x.drawImage(c, 0, 0, z.width, z.height);
  return z;
}

const figuren = new Map<string, Papierfigur>();
function figurHolen(r: DrachenRenderer, f: Fall, haltung: Figurhaltung, aufl: number): Papierfigur {
  const s = `${f.id}|${haltung}|${aufl.toFixed(3)}`;
  let fig = figuren.get(s);
  if (!fig) {
    fig = papierfigur(r, f.a, { haltung, aufloesung: aufl });
    figuren.set(s, fig);
  }
  return fig;
}

/** Figur in der Stellung des Orts im Ausschnitt des Standbilds, Auflösung `k`-fach, dann auf Zielgröße verkleinert. */
function figurInZiel(fig: Papierfigur, l: Loesung, stand: RaumBild, mitSchatten: boolean, k: number): HTMLCanvasElement {
  const roh = figurBild(fig, l, {
    massstab: stand.massstab, dichte: stand.dichte * k, rand: 0, grenzen: stand.welt, schatten: mitSchatten ? undefined : null,
  }).canvas;
  return k === 1 ? roh : verkleinere(roh, stand.canvas.width, stand.canvas.height);
}

/**
 * Prototyp (b)/(c): Schnappschuss der Figur, aber die ganze Figur in einem Guss im Zeichenplan gerendert – hier
 * nachgestellt, indem die Figur ohne Schatten je Teil in 3-facher Auflösung zusammengesetzt, dann ein gemeinsamer
 * Schatten für den ganzen Umriss gesetzt und mipartig verkleinert wird.
 */
function schnappschuss(fig: Papierfigur, l: Loesung, stand: RaumBild): HTMLCanvasElement {
  const k = 3;
  const roh = figurBild(fig, l, { massstab: stand.massstab, dichte: stand.dichte * k, rand: 0, grenzen: stand.welt, schatten: null }).canvas;
  return verkleinere(roh, stand.canvas.width, stand.canvas.height);
}

/** Bewegtes Bild wie im Rennen: Figur je Bild mit `zeichneFigur` in eine Leinwand der Zielgröße, Teile in `k`-facher Zielauflösung. */
function bewegtesBild(fig: Papierfigur, l: Loesung, stand: RaumBild): HTMLCanvasElement {
  const c = leinwand(stand.canvas.width, stand.canvas.height);
  const m = stand.massstab * stand.dichte, w = stand.welt;
  zeichneFigur(c.getContext('2d')!, fig, l, {
    abbildung: [m, 0, 0, -m, -w.minX * m, w.maxY * m], schatten: skaliert(SCHATTEN_LEICHT, stand.dichte),
  });
  return c;
}

/**
 * Beleg der Hauptursache: das Standbild aus derselben Geometrie, aber mit dem Kopfansatz, den die Gliederfigur setzt
 * (`gliederfigur`: `ansatz: 'hinten'`). Deckt sich mit der Figur in Ruhe, nicht mit dem Standbild.
 */
function standbildKopfHinten(r: DrachenRenderer, f: Fall, o: Ort, stand: RaumBild): HTMLCanvasElement {
  const geo = o.haltung === 'fliegend' ? bauen(f.a, { pose: 'fliegend', phase: 0 }) : bauen(f.a, { pose: 'stehend' });
  const plan = zeichenplan(f.a, { geometrie: { ...geo, kopf: { ...geo.kopf, ansatz: 'hinten' } } });
  const w = stand.welt;
  const c = r.zeichnePlan(plan, {
    breite: stand.canvas.width, hoehe: stand.canvas.height, massstab: stand.massstab * stand.dichte,
    mitte: [(w.minX + w.maxX) / 2, (w.minY + w.maxY) / 2], bodenschatten: false, rand: 0,
  });
  const kopie = leinwand(c.width, c.height);
  kopie.getContext('2d')!.drawImage(c, 0, 0);
  return kopie;
}

/** Deckung beider Bilder übereinander: nur im Standbild rot, nur in der Figur blau, in beiden grau. */
function umrisse(a: HTMLCanvasElement, b: HTMLCanvasElement): HTMLCanvasElement {
  const c = leinwand(a.width, a.height), x = c.getContext('2d')!;
  const da = a.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, a.width, a.height).data;
  const db = b.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, a.width, a.height).data;
  const aus = x.createImageData(a.width, a.height);
  for (let i = 0; i < da.length; i += 4) {
    const pa = da[i + 3]! > 128, pb = db[i + 3]! > 128;
    const f = pa && pb ? [150, 150, 150] : pa ? [220, 30, 30] : pb ? [30, 60, 220] : null;
    if (f) aus.data.set([...f, 255], i);
  }
  x.putImageData(aus, 0, 0);
  return c;
}

interface Messung { schaerfe: number; hell: number; saett: number; abw: number | null }
/** Schärfe = mittlerer Helligkeitssprung zum Nachbarn im Drachen; Helligkeit/Sättigung im Mittel; Abweichung zum Standbild. */
function messe(c: HTMLCanvasElement, ref?: HTMLCanvasElement): Messung {
  const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data;
  const r = ref && ref.width === c.width && ref.height === c.height
    ? ref.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data : null;
  const luma = (i: number): number => (0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!) / (d[i + 3]! || 1) * 255;
  let n = 0, g = 0, hell = 0, saett = 0, abw = 0, na = 0;
  for (let y = 1; y < c.height; y++) {
    for (let x = 1; x < c.width; x++) {
      const i = (y * c.width + x) * 4;
      if (r && (d[i + 3]! > 128 || r[i + 3]! > 128)) {
        abw += Math.abs(d[i]! - r[i]!) + Math.abs(d[i + 1]! - r[i + 1]!) + Math.abs(d[i + 2]! - r[i + 2]!) + Math.abs(d[i + 3]! - r[i + 3]!);
        na++;
      }
      if (d[i + 3]! < 250 || d[i - 1]! < 250 || d[i - c.width * 4 + 3]! < 250) continue;
      const L = luma(i);
      g += Math.abs(L - luma(i - 4)) + Math.abs(L - luma(i - c.width * 4));
      const mx = Math.max(d[i]!, d[i + 1]!, d[i + 2]!), mn = Math.min(d[i]!, d[i + 1]!, d[i + 2]!);
      hell += L;
      saett += mx > 0 ? (mx - mn) / mx : 0;
      n++;
    }
  }
  return { schaerfe: g / Math.max(1, n) / 2, hell: hell / Math.max(1, n), saett: saett / Math.max(1, n), abw: r ? abw / Math.max(1, na) / 4 : null };
}

function feld(b: Bild, ref?: HTMLCanvasElement): HTMLElement {
  const box = document.createElement('figure');
  const c = leinwand(b.canvas.width, b.canvas.height);
  c.style.width = `${b.breite * LUPE}px`;
  c.style.imageRendering = LUPE > 1 ? 'pixelated' : 'auto';
  c.getContext('2d')!.drawImage(b.canvas, 0, 0);
  const m = messe(b.canvas, ref);
  const unter = document.createElement('figcaption');
  unter.textContent = `${b.text} · S ${m.schaerfe.toFixed(1)} · H ${m.hell.toFixed(0)} · Sä ${m.saett.toFixed(2)}${m.abw === null ? '' : ` · Δ ${m.abw.toFixed(1)}`}`;
  messwerte.push(`${b.text}: S=${m.schaerfe.toFixed(1)} H=${m.hell.toFixed(0)} Sä=${m.saett.toFixed(2)} Δ=${m.abw?.toFixed(1) ?? '-'}`);
  box.append(c, unter);
  return box;
}
const messwerte: string[] = [];

/** Spalten des Bogens je Ort: Name und wie das Bild aus Standbild, Figur und Stellung entsteht. */
const SPALTEN: { name: string; bild: (r: DrachenRenderer, f: Fall, o: Ort, stand: RaumBild) => HTMLCanvasElement }[] = [
  { name: 'Standbild heute', bild: (_r, _f, _o, stand) => stand.canvas },
  { name: 'Figur (Stufe „bild“: 2× + Halbieren)', bild: (r, f, o, stand) => figurInZiel(bildFigur(r, f, o, stand), ruhe(r, f, o, stand), stand, true, 1) },
  { name: 'Figur in ruheStellung (ohne Bewegung)', bild: (r, f, o, stand) => {
    const fig = bildFigur(r, f, o, stand);
    return figurInZiel(fig, loese(fig.glieder, ruheStellung(fig.glieder)), stand, true, 1);
  } },
  { name: 'Umriss: rot Standbild, blau Figur', bild: (r, f, o, stand) => umrisse(stand.canvas, figurInZiel(bildFigur(r, f, o, stand), ruhe(r, f, o, stand), stand, false, 1)) },
  { name: 'Standbild mit Kopfansatz der Figur („hinten“)', bild: (r, f, o, stand) => standbildKopfHinten(r, f, o, stand) },
  { name: '(b) Schnappschuss 3× ohne Teilschatten', bild: (r, f, o, stand) => schnappschuss(figurHolen(r, f, o.haltung, 3 * stand.massstab * stand.dichte), ruhe(r, f, o, stand), stand) },
  { name: 'bewegt: Stufe „bewegt“', bild: (r, f, o, stand) => bewegtesBild(figurHolen(r, f, o.haltung, figurAufloesung(stand.massstab, stand.dichte, 'bewegt')), ruhe(r, f, o, stand), stand) },
  { name: 'bewegt: Teile 6,5× (Mip-Stufe)', bild: (r, f, o, stand) => bewegtesBild(figurHolen(r, f, o.haltung, 6.5 * stand.massstab * stand.dichte), ruhe(r, f, o, stand), stand) },
];
/** Figur für feste Bilder des Orts (Teile in der Stufe „bild“), wie die App sie für Raumbilder baut. */
function bildFigur(r: DrachenRenderer, f: Fall, o: Ort, stand: RaumBild): Papierfigur {
  return figurHolen(r, f, o.haltung, figurAufloesung(stand.massstab, stand.dichte, 'bild'));
}
function ruhe(r: DrachenRenderer, f: Fall, o: Ort, stand: RaumBild): Loesung {
  const fig = figurHolen(r, f, o.haltung, stand.massstab * stand.dichte);
  return loese(fig.glieder, stellung(fig.glieder, o.bewegung, o.t, STANDBILD_MORPHS));
}

/** Lage des Auges: Figur (Bewegung t und ruheStellung) gegen Standbild, in CSS-Pixeln und Anteil der Bildhöhe. */
function augeVergleich(r: DrachenRenderer, f: Fall, o: Ort, stand: RaumBild): void {
  if (!stand.auge) return;
  const fig = figurHolen(r, f, o.haltung, stand.massstab * stand.dichte);
  const text = (l: Loesung): string => {
    const a = figurBild(fig, l, { massstab: stand.massstab, dichte: 1, rand: 0, grenzen: stand.welt, schatten: null }).auge!;
    const dx = a[0] - stand.auge![0], dy = a[1] - stand.auge![1];
    return `dx ${dx.toFixed(1)} dy ${dy.toFixed(1)} px (${((100 * dy) / stand.hoehe).toFixed(1)} % Höhe)`;
  };
  messwerte.push(`AUGE ${o.id}/${f.id}: Bewegung ${text(ruhe(r, f, o, stand))}; ruheStellung ${text(loese(fig.glieder, ruheStellung(fig.glieder)))}`);
}

/** Zeichenzeit je Bild der bewegten Figur (Flügelschlag) bei Teilen in 1-, 2- und 6,5-facher Zielauflösung (gestuft), samt Speicher ohne Mip-Stufen. */
function zeitJeBild(r: DrachenRenderer, f: Fall, o: Ort, stand: RaumBild): void {
  const teile: string[] = [];
  for (const k of [1, 2, 6.5]) {
    const fig = figurHolen(r, f, o.haltung, k * stand.massstab * stand.dichte);
    const c = leinwand(stand.canvas.width, stand.canvas.height), x = c.getContext('2d')!;
    const m = stand.massstab * stand.dichte, w = stand.welt;
    const abbildung = [m, 0, 0, -m, -w.minX * m, w.maxY * m] as const;
    const n = 40;
    const t0 = performance.now();
    for (let i = 0; i < n; i++) {
      x.clearRect(0, 0, c.width, c.height);
      zeichneFigur(x, fig, loese(fig.glieder, stellung(fig.glieder, o.bewegung, i / 30)), { abbildung: [...abbildung], schatten: skaliert(SCHATTEN_LEICHT, stand.dichte) });
    }
    x.getImageData(0, 0, 1, 1);
    teile.push(`${k}×: ${((performance.now() - t0) / n).toFixed(2)} ms/Bild, ${mb(leinwandBytes(fig))}`);
  }
  messwerte.push(`ZEIT ${o.id}/${f.id}: ${teile.join(' | ')}`);
}

/** Summe der Pixel (Bytes RGBA) aller Leinwände in einem Objekt, jede nur einmal. */
function leinwandBytes(o: unknown, gesehen = new Set<unknown>()): number {
  if (!o || typeof o !== 'object' || gesehen.has(o)) return 0;
  gesehen.add(o);
  if (o instanceof HTMLCanvasElement) return o.width * o.height * 4;
  if (ArrayBuffer.isView(o)) return 0;
  let s = 0;
  for (const v of Object.values(o as Record<string, unknown>)) s += leinwandBytes(v, gesehen);
  return s;
}
const mb = (b: number): string => `${(b / 1e6).toFixed(1)} MB`;

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  const tab = document.getElementById('bogen')!;
  for (const o of ORTE) {
    const kopf = document.createElement('tr');
    kopf.innerHTML = `<th>${o.name}</th>${SPALTEN.map((s) => `<th>${s.name}</th>`).join('')}`;
    tab.append(kopf);
    for (const f of FAELLE) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td class="fall">${f.name}</td>`;
      const stand = r.bild(f.a, o.standbild());
      augeVergleich(r, f, o, stand);
      if (o.id === 'rennen') zeitJeBild(r, f, o, stand);
      for (const s of SPALTEN) {
        const td = document.createElement('td');
        const t0 = performance.now();
        const c = s.bild(r, f, o, stand);
        const ms = performance.now() - t0;
        td.append(feld({ canvas: c, breite: stand.breite, text: `${o.id}/${f.id}/${s.name} ${ms.toFixed(0)} ms` }, s.name === 'Standbild heute' ? undefined : stand.canvas));
        tr.append(td);
      }
      tab.append(tr);
    }
  }
  const p = document.getElementById('zeit')!;
  p.textContent = messwerte.join('\n');
  document.body.dataset.fertig = '1';
}

void start();
