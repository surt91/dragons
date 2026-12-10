/**
 * Vergleichsbogen „Einheitliche Drachen“ (Taskliste Einheitliche Drachen, E7): je Drache eine Zeile mit Ganzbild und
 * Porträt (`figurSchnappschuss`), Boxtür in allen Haltungen (`figurBoxtuerSchritte`), Ruhebildern der Räume
 * (`posenFigur`/`standStellung`, `figurBild`) und Bildern der bewegten Figur (`zeichneFigur`) – dieselben Funktionen wie
 * in der App. Alle Arten, ein Jungtier und die Grauschwinge (Skelett).
 * `?massstab=0.45` – CSS-Pixel je Welt-Einheit für Boxtür, Ruhebilder und Bewegung.
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import { type Aussehen, type ArtId, type Drache, type Phaenotyp, REFERENZ_AUSSEHEN, aussehenVon } from '@drachen/kern';
import {
  BOXTUER_VARIANTEN, type Bewegung, DrachenRenderer, type Papierfigur, type RaumBild, SCHATTEN_LEICHT, figurAufloesung, figurBild,
  figurBoxtuerSchritte, figurGrenzen, figurSchnappschuss, loese, papierfigur, posenFigur, skaliert, standStellung, stellung,
  tuerHoehe, weltAbbildung, zeichneFigur,
} from '../src/index.ts';
import { GRAUSCHWINGE } from './grauschwinge.ts';
import { SKELETT_DATEIEN } from '../src/teile/skelett.ts';

const param = new URLSearchParams(location.search);
const D = 2;
const M = Number(param.get('massstab') ?? 0.45);
const GANZ = { breite: 200, hoehe: 140 };
const PORTRAET = { breite: 110, hoehe: 110 };

/** Jungtier wie im Spiel (`aussehenVon`): ein Drittel der Aufzucht. */
function jungtier(art: ArtId, woche: number): Aussehen {
  return aussehenVon({ geschluepft: 0, endgroesse: 1 } as Drache, woche, { aussehen: REFERENZ_AUSSEHEN[art] } as Phaenotyp);
}

interface Fall { name: string; a: Aussehen; skelett: boolean; tuer?: number }
const FAELLE: Fall[] = [
  ...(Object.keys(REFERENZ_AUSSEHEN) as ArtId[]).map((art) => ({ name: art, a: REFERENZ_AUSSEHEN[art], skelett: false })),
  { name: 'Jungtier (funkendrache)', a: jungtier('funkendrache', 6), skelett: false, tuer: tuerHoehe(REFERENZ_AUSSEHEN.funkendrache) },
  { name: 'Grauschwinge (Skelett)', a: GRAUSCHWINGE, skelett: true },
];

const RUHE: readonly ('stehend' | 'liegend' | 'schlafend')[] = ['stehend', 'liegend', 'schlafend'];
const BEWEGT: readonly { name: string; bewegung: Bewegung; t: number }[] = [
  { name: 'gehen 0', bewegung: 'gehen', t: 0 },
  { name: 'gehen 0,4', bewegung: 'gehen', t: 0.4 },
  { name: 'fliegen 0', bewegung: 'fliegen', t: 0 },
  { name: 'fliegen 0,5', bewegung: 'fliegen', t: 0.5 },
];

function zelle(tr: HTMLElement, c: HTMLCanvasElement, breite?: number): void {
  if (breite !== undefined) c.style.width = `${breite}px`;
  const td = document.createElement('td');
  td.append(c);
  tr.append(td);
}
const bild = (tr: HTMLElement, b: RaumBild, gespiegelt = false): void => {
  if (gespiegelt) b.canvas.style.transform = 'scaleX(-1)';
  zelle(tr, b.canvas, b.breite);
};

/** Bewegte Figur wie im Raum: Schatten je Teil, Füße auf dem Boden (unterer Rand). */
function bewegt(fig: Papierfigur, bewegung: Bewegung, t: number): HTMLCanvasElement {
  const g = fig.glieder, l = loese(g, stellung(g, bewegung, t)), gr = figurGrenzen(fig, [l]);
  const rand = 6, B = Math.ceil((gr.maxX - gr.minX) * M + 2 * rand), H = Math.ceil((gr.maxY - Math.min(0, gr.minY)) * M + 2 * rand);
  const c = document.createElement('canvas');
  c.width = B * D;
  c.height = H * D;
  zeichneFigur(c.getContext('2d')!, fig, l, {
    abbildung: weltAbbildung(M * D, [rand * D, (H - rand + Math.min(0, gr.minY) * M) * D], gr.minX), schatten: skaliert(SCHATTEN_LEICHT, D),
  });
  c.style.width = `${B}px`;
  return c;
}

function ausfuehren<T>(gen: Generator<void, T, void>): T {
  for (;;) {
    const it = gen.next();
    if (it.done) return it.value;
  }
}

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  await r.laden(SKELETT_DATEIEN);
  const tab = document.getElementById('bogen')!;
  const kopf = document.createElement('tr');
  kopf.innerHTML = ['', 'Ganzbild', 'Porträt', ...BOXTUER_VARIANTEN.map((v) => `Boxtür ${v}`), ...RUHE, ...BEWEGT.map((b) => b.name)]
    .map((s) => `<th>${s}</th>`).join('');
  tab.append(kopf);
  for (const fall of FAELLE) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="fall">${fall.name}</td>`;
    const stand = papierfigur(r, fall.a, { aufloesung: figurAufloesung(1.2, D, 'bild'), skelett: fall.skelett });
    const ruhe = loese(stand.glieder, standStellung(stand.glieder, posenFigur('stehend')!));
    bild(tr, figurSchnappschuss(stand, ruhe, { ausschnitt: 'ganz', passend: GANZ, dichte: D, rand: 4 }));
    bild(tr, figurSchnappschuss(stand, ruhe, { ausschnitt: 'portraet', passend: PORTRAET, dichte: D }));
    for (const variante of BOXTUER_VARIANTEN) {
      bild(tr, ausfuehren(figurBoxtuerSchritte(stand, { variante, massstab: M, dichte: D, ...(fall.tuer ? { tuerHoehe: fall.tuer } : {}) })));
    }
    for (const pose of RUHE) {
      bild(tr, figurBild(stand, loese(stand.glieder, standStellung(stand.glieder, posenFigur(pose)!)), { massstab: M, dichte: D }));
    }
    const flug = papierfigur(r, fall.a, { aufloesung: figurAufloesung(M, D, 'bewegt'), skelett: fall.skelett, haltung: 'fliegend' });
    for (const b of BEWEGT) zelle(tr, bewegt(b.bewegung === 'fliegen' ? flug : stand, b.bewegung, b.t));
    tab.append(tr);
  }
  document.body.dataset.fertig = '1';
}
void start();
