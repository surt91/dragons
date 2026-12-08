/**
 * Prüfbogen „Leibhaut“ (Taskliste Leibhaut, L1): alle Arten und die Grauschwinge (Skelett) liegend, schlafend und im
 * Kampf, gezeichnet mit `zeichneFigur`. Unter jeder Zeile Lupen auf Hals und Schwanz (Lücken, Stufen, Schatten).
 * Zum Vergleich mit einem älteren Stand die Seite dort aufnehmen (`?titel=` beschriftet den Bogen).
 * `?arten=a,b` wählt Arten, `?lupe=0` lässt die Lupen weg, `?hinlegen=1` zeigt statt der Spalten das Hinlegen zum Schlaf. Am Ende steht die Zeit je Figur und Bild (ms).
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import { type Aussehen, type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import {
  type Bewegung, DrachenRenderer, type Loesung, type Papierfigur, SCHATTEN_LEICHT, figurGrenzen, loese, papierfigur, skaliert,
  stellung, weltAbbildung, zeichneFigur,
} from '../src/index.ts';
import { auf } from '../src/figur/matrix.ts';
import type { Punkt } from '../src/geometrie/vektor.ts';
import { GRAUSCHWINGE } from './grauschwinge.ts';
import { SKELETT_DATEIEN } from '../src/teile/skelett.ts';

const param = new URLSearchParams(location.search);
const D = 2;
const AUFLOESUNG = 2.4 * D;
const BREITE = Number(param.get('breite') ?? 230);

/** Spalten: Bewegung und Zeitpunkt; Bänder im Kampf. */
type Spalte = { name: string; bewegung: Bewegung; t: number; baender?: boolean };
const HINLEGEN: Spalte[] = [0.6, 1, 1.4, 1.8, 2.2, 2.8, 5].map((t) => ({ name: `schlafen ${t}`, bewegung: 'schlafen', t }));
const SPALTEN: Spalte[] = param.get('hinlegen') === '1' ? HINLEGEN : [
  { name: 'liegen', bewegung: 'liegen', t: 1 },
  { name: 'schlafen 0', bewegung: 'schlafen', t: 0 },
  { name: 'schlafen 3,2', bewegung: 'schlafen', t: 3.2 },
  { name: 'Kampfstand', bewegung: 'kampfstand', t: 2, baender: true },
  { name: 'Vorstoß', bewegung: 'vorstoss', t: 0.8, baender: true },
  { name: 'Abwehr', bewegung: 'abwehr', t: 0.6, baender: true },
  { name: 'Schweifhieb', bewegung: 'schweifhieb', t: 0.7 },
  { name: 'niedergesunken', bewegung: 'niedergesunken', t: 2 },
];

interface Fall { name: string; a: Aussehen; skelett: boolean }
const ARTEN = (param.get('arten')?.split(',') ?? Object.keys(REFERENZ_AUSSEHEN)) as ArtId[];
const FAELLE: Fall[] = [
  ...ARTEN.map((art) => ({ name: art, a: REFERENZ_AUSSEHEN[art], skelett: false })),
  { name: 'Grauschwinge (Skelett)', a: GRAUSCHWINGE, skelett: true },
];

function figurZeichnen(fig: Papierfigur, l: Loesung, gr: ReturnType<typeof figurGrenzen>, baender: boolean): HTMLCanvasElement {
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
  c.dataset.v = JSON.stringify(V);
  return c;
}

function lupe(c: HTMLCanvasElement, q: Punkt): HTMLCanvasElement {
  const w = (BREITE / 4) * D, h = (BREITE / 5.5) * D, B = (BREITE / 2) * D;
  const lc = document.createElement('canvas');
  lc.width = B;
  lc.height = Math.round((B * h) / w);
  lc.style.width = `${B / D}px`;
  lc.getContext('2d')!.drawImage(c, q[0] - w / 2, q[1] - h / 2, w, h, 0, 0, lc.width, lc.height);
  return lc;
}

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  await r.laden(SKELETT_DATEIEN);
  const tab = document.getElementById('bogen')!;
  const kopf = document.createElement('tr');
  kopf.innerHTML = `<th>${param.get('titel') ?? ''}</th>${SPALTEN.map((s) => `<th>${s.name}</th>`).join('')}`;
  tab.append(kopf);
  const mitLupe = param.get('lupe') !== '0';
  const zeiten: number[] = [];
  for (const fall of FAELLE) {
    const fig = papierfigur(r, fall.a, { aufloesung: AUFLOESUNG, skelett: fall.skelett });
    const g = fig.glieder;
    const loesungen = SPALTEN.map((s) => loese(g, stellung(g, s.bewegung, s.t)));
    const gr = figurGrenzen(fig, loesungen);
    const tr = document.createElement('tr'), trLupe = document.createElement('tr');
    tr.innerHTML = `<td class="fall">${fall.name}</td>`;
    trLupe.innerHTML = '<td class="fall">Lupe Hals | Schwanz | Knie</td>';
    const hals = g.leib[g.leib.length - 2]!, schwanz = g.leib[Math.min(2, g.leib.length - 1)]!;
    // Knie des letzten nahen Beins (bei vier Beinen das Vorderbein)
    const bein = g.beine.filter((b) => !b.bein.fern).at(-1);
    loesungen.forEach((l, k) => {
      const c = figurZeichnen(fig, l, gr, SPALTEN[k]!.baender ?? false);
      const td = document.createElement('td');
      td.append(c);
      tr.append(td);
      if (mitLupe) {
        const V = JSON.parse(c.dataset.v!) as Parameters<typeof auf>[0];
        const ltd = document.createElement('td');
        ltd.style.whiteSpace = 'nowrap';
        const l1 = lupe(c, auf(V, auf(l.zeichnen[hals]!, g.teile[hals]!.gelenk)));
        const l2 = lupe(c, auf(V, auf(l.zeichnen[schwanz]!, g.teile[schwanz]!.gelenk)));
        const l3 = bein ? lupe(c, auf(V, auf(l.zeichnen[bein.oben]!, bein.bein.knie))) : null;
        for (const x of [l1, l2, l3]) if (x) x.style.display = 'inline-block';
        ltd.append(l1, l2, ...(l3 ? [l3] : []));
        trLupe.append(ltd);
      }
    });
    tab.append(tr);
    if (mitLupe) tab.append(trLupe);
    // Zeit je Figur und Bild im Maßstab der Bilder
    const probe = document.createElement('canvas');
    probe.width = BREITE * D;
    probe.height = BREITE * D;
    const pctx = probe.getContext('2d')!;
    const V = weltAbbildung((BREITE * D) / (gr.maxX - gr.minX), [0, BREITE * D], gr.minX);
    const l = loesungen[2]!;
    for (let k = 0; k < 5; k++) zeichneFigur(pctx, fig, l, { abbildung: V, schatten: skaliert(SCHATTEN_LEICHT, D) });
    const t0 = performance.now();
    for (let k = 0; k < 40; k++) zeichneFigur(pctx, fig, l, { abbildung: V, schatten: skaliert(SCHATTEN_LEICHT, D) });
    zeiten.push((performance.now() - t0) / 40);
  }
  const p = document.createElement('p');
  p.id = 'zeit';
  p.textContent = `Zeit je Figur und Bild: Mittel ${(zeiten.reduce((a, b) => a + b, 0) / zeiten.length).toFixed(2)} ms, `
    + `größte ${Math.max(...zeiten).toFixed(2)} ms (${FAELLE.map((f, i) => `${f.name} ${zeiten[i]!.toFixed(2)}`).join(', ')})`;
  document.body.append(p);
  document.body.dataset.fertig = '1';
}
void start();
