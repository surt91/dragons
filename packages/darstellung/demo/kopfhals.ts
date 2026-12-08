/**
 * Vergleichsbogen „Kopf mit Halsstumpf“ (Taskliste Leibhaut, L3; nur zur Entscheidung des Auftraggebers, danach samt
 * Seite wieder entfernen). Je Art und Variante eine Zeile: die Figur je Stellung, darunter eine Lupe auf den
 * Kopf-Hals-Übergang. Die Varianten setzt die Seite selbst zusammen, die Paketschnittstelle bleibt unverändert:
 * - A: heute (geschnittener Kopf, Haut schwenkt am Kopfgelenk bis ±25° mit)
 * - B: Kopf mit gemaltem Halsstumpf (`halsstumpf` der Gliederfigur), Haut wie heute
 * - C: wie B, die Haut schwenkt aber bis ±`mitdrehen`° mit (Standard 70)
 * - D: wie A, im Liegen und Schlafen ein flacherer Hals (Grund gebeugt, vorn wieder aufgebogen, Schnauze gleich tief)
 * - E: wie B mit dem flacheren Hals aus D
 * `?arten=a,b` wählt Arten, `?varianten=A,B` Varianten, `?mitdrehen=70` den Winkel für C, `?flach=1.6` das Aufbiegen
 * für D/E (0: gleichmäßig wie heute, 2: letztes Glied so steil nach oben wie das erste nach unten), `?ganz=0` zeigt nur die
 * Lupen (Übersicht zum Vorlegen).
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import { type Aussehen, type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import {
  type Bewegung, DrachenRenderer, type Gliederfigur, type Loesung, type Papierfigur, SCHATTEN_LEICHT, type Stellung,
  figurGrenzen, gliederfigur, loese, papierfigur, skaliert, stellung, weltAbbildung, zeichneFigur,
} from '../src/index.ts';
import { auf } from '../src/figur/matrix.ts';
import { halsAb } from '../src/figur/bewegung-hilfen.ts';

const param = new URLSearchParams(location.search);
const D = 2;
const AUFLOESUNG = 2.4 * D;
const BREITE = Number(param.get('breite') ?? 190);
const MITDREHEN = (Number(param.get('mitdrehen') ?? 70) * Math.PI) / 180;
const FLACH = Number(param.get('flach') ?? 1.6);
const GANZ = param.get('ganz') !== '0';

type Spalte = { name: string; bewegung: Bewegung; t: number; baender?: boolean };
const SPALTEN: Spalte[] = [
  { name: 'liegen', bewegung: 'liegen', t: 1 },
  { name: 'schlafen 1 (Hinlegen)', bewegung: 'schlafen', t: 1 },
  { name: 'schlafen 1,8 (Hinlegen)', bewegung: 'schlafen', t: 1.8 },
  { name: 'schlafen 3,2', bewegung: 'schlafen', t: 3.2 },
  { name: 'Kampfstand', bewegung: 'kampfstand', t: 2, baender: true },
  { name: 'Vorstoß', bewegung: 'vorstoss', t: 0.8, baender: true },
  { name: 'Abwehr', bewegung: 'abwehr', t: 0.6, baender: true },
  { name: 'niedergesunken', bewegung: 'niedergesunken', t: 2 },
];
const LIEGEND = new Set<Bewegung>(['liegen', 'schlafen']);

interface Variante { name: string; stumpf: boolean; mitdrehen: boolean; flach: boolean }
const VARIANTEN: Record<string, Variante> = {
  A: { name: 'A heute', stumpf: false, mitdrehen: false, flach: false },
  B: { name: 'B Halsstumpf', stumpf: true, mitdrehen: false, flach: false },
  C: { name: `C Stumpf, Haut ±${Math.round((MITDREHEN * 180) / Math.PI)}°`, stumpf: true, mitdrehen: true, flach: false },
  D: { name: 'D heute, flacher Schlafhals', stumpf: false, mitdrehen: false, flach: true },
  E: { name: 'E Stumpf, flacher Schlafhals', stumpf: true, mitdrehen: false, flach: true },
};
const GEWAEHLT = (param.get('varianten')?.split(',') ?? Object.keys(VARIANTEN)).map((k) => VARIANTEN[k]!);
const ARTEN = (param.get('arten')?.split(',') ?? Object.keys(REFERENZ_AUSSEHEN)) as ArtId[];

function figur(r: DrachenRenderer, a: Aussehen, v: Variante): Papierfigur {
  const g = gliederfigur(a, { halsstumpf: v.stumpf });
  // Weiter einschwenken: nur die Gewichte am Kopfgelenk (die mit Drehpunkt) bekommen die größere Spanne
  if (v.mitdrehen) for (const gw of g.haut.gewichte) if (gw.um && gw.nachbar === g.kopf) gw.spanne = [-MITDREHEN, MITDREHEN];
  return papierfigur(r, g, { aufloesung: AUFLOESUNG });
}

const schnauzeY = (g: Gliederfigur, p: Stellung): number => auf(loese(g, p).lage[g.kopf]!, g.schnauze)[1];

/**
 * Flacherer Hals: Die Halsglieder beugen sich nicht gleichmäßig, sondern am Grund stark und vorn wieder auf
 * (Anteil 1 − FLACH · k/(n−1)); der Beugewinkel wird so gesucht, dass die Schnauze so tief liegt wie heute. Der Kopf
 * behält seine Lage im Raum, dreht also gegen das letzte Halsglied weniger.
 */
function flacherHals(g: Gliederfigur, p: Stellung): Stellung {
  const ab = Math.max(0, halsAb(g) - (g.aussehen.bauplan === 'wurm' ? 2 : 0)), n = p.vorn.length - ab;
  if (n < 2) return p;
  const summe = (v: readonly number[]): number => v.slice(ab).reduce((s, x) => s + x, 0);
  const ziel = schnauzeY(g, p), vorher = summe(p.vorn);
  const mit = (A: number): Stellung => {
    const q: Stellung = { ...p, vorn: p.vorn.map((x, j) => (j < ab ? x : -A * (1 - (FLACH * (j - ab)) / (n - 1)))) };
    q.kopf = p.kopf + vorher - summe(q.vorn);
    return q;
  };
  let lo = 0, hi = (3 * Math.abs(vorher)) / n;
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2;
    if (schnauzeY(g, mit(m)) > ziel) lo = m;
    else hi = m;
  }
  return mit((lo + hi) / 2);
}

function zeichnen(fig: Papierfigur, l: Loesung, gr: ReturnType<typeof figurGrenzen>, baender: boolean): { c: HTMLCanvasElement; V: Parameters<typeof auf>[0] } {
  const B = BREITE * D, H = Math.round((B * (gr.maxY - Math.min(0, gr.minY))) / (gr.maxX - gr.minX)) + 16 * D;
  const m = (B - 16 * D) / (gr.maxX - gr.minX);
  const c = document.createElement('canvas');
  c.width = B;
  c.height = H;
  c.style.width = `${B / D}px`;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(0, 0, B, H);
  const V = weltAbbildung(m, [8 * D, H - 8 * D], gr.minX);
  zeichneFigur(ctx, fig, l, { abbildung: V, schatten: skaliert(SCHATTEN_LEICHT, D), baender: baender ? 'eigen' : null });
  return { c, V };
}

/** Lupe (dreifach) um den Punkt q (Leinwandpixel). */
function lupe(c: HTMLCanvasElement, q: readonly [number, number]): HTMLCanvasElement {
  const B = BREITE * D, w = B / 3, h = w * 0.7;
  const lc = document.createElement('canvas');
  lc.width = B;
  lc.height = Math.round(B * 0.7);
  lc.style.width = `${B / D}px`;
  lc.getContext('2d')!.drawImage(c, q[0] - w / 2, q[1] - h / 2, w, h, 0, 0, lc.width, lc.height);
  return lc;
}

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  const tab = document.getElementById('bogen')!;
  const kopf = document.createElement('tr');
  kopf.innerHTML = `<th>${param.get('titel') ?? 'L3 Kopf-Hals'}</th>${SPALTEN.map((s) => `<th>${s.name}</th>`).join('')}`;
  tab.append(kopf);
  for (const art of ARTEN) {
    const a = REFERENZ_AUSSEHEN[art];
    const figuren = GEWAEHLT.map((v) => figur(r, a, v));
    const loesungen = GEWAEHLT.map((v, i) => SPALTEN.map((s) => {
      const g = figuren[i]!.glieder, p = stellung(g, s.bewegung, s.t);
      return loese(g, v.flach && LIEGEND.has(s.bewegung) ? flacherHals(g, p) : p);
    }));
    // gemeinsame Grenzen je Art, damit die Varianten gleich groß stehen
    const gr = figurGrenzen(figuren[0]!, loesungen.flat());
    GEWAEHLT.forEach((v, i) => {
      const fig = figuren[i]!, g = fig.glieder;
      const tr = document.createElement('tr');
      tr.innerHTML = `<td class="fall">${art}<br>${v.name}</td>`;
      loesungen[i]!.forEach((l, k) => {
        const { c, V } = zeichnen(fig, l, gr, SPALTEN[k]!.baender ?? false);
        const td = document.createElement('td');
        td.append(...(GANZ ? [c] : []), lupe(c, auf(V, auf(l.zeichnen[g.kopf]!, g.teile[g.kopf]!.gelenk)) as [number, number]));
        tr.append(td);
      });
      tab.append(tr);
    });
  }
  document.body.dataset.fertig = '1';
}
void start();
