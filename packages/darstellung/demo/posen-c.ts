/**
 * Vergleichsbogen „Standbild ↔ Stellung der Figur“ (Taskliste Leibhaut, L7; Vorschlag Animationssystem, Variante C).
 * Je Fall (alle Referenzarten, ein gezüchteter Mischling, die Grauschwinge als Skelett) und je fester Pose, die die App
 * noch als Standbild aus dem Zeichenplan zeigt, zwei Bilder nebeneinander: links das Standbild auf demselben Weg wie die
 * App (Größe, Ausschnitt, Dichte), rechts die nächstliegende Stellung der Gliederfigur im selben Maßstab und Ausschnitt.
 * Rot umrandet: Es gibt keine passende Stellung, gezeigt ist nur die nächstliegende.
 * Darunter „großes Porträt“: das Porträt der Box in Raumdichte 2,5, die Figur in zwei Auflösungen, mit Zeit und Speicher.
 * `?faelle=glutdrache,mischling` wählt Fälle, `?gross=0` lässt den unteren Teil weg.
 * Nur interne Demo; Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import {
  type Aussehen, type ArtId, REFERENZ_AUSSEHEN, berechneAussehen, erzeugeGruender, erzeugeNachkomme, erzeugeZufall,
} from '@drachen/kern';
import {
  type Bewegung, type BildOptionen, DrachenRenderer, type Papierfigur, type RaumBild, type Rechteck, figurBild, figurGrenzen, loese,
  papierfigur, stellung, tuerHoehe,
} from '../src/index.ts';
import { STANDBILD_MORPHS } from '../src/figur/raum.ts';
import { SKELETT_DATEIEN } from '../src/teile/skelett.ts';
import { GRAUSCHWINGE } from './grauschwinge.ts';

const param = new URLSearchParams(location.search);

interface Fall { id: string; name: string; a: Aussehen; skelett: boolean }
function mischling(): Aussehen {
  const g = (art: ArtId, seed: number, geschlecht: 'weiblich' | 'maennlich') =>
    erzeugeGruender(art, erzeugeZufall(seed), { id: `l7-${art}-${seed}`, geschlecht });
  const kind = erzeugeNachkomme(g('glutdrache', 101, 'weiblich'), g('wyvern', 707, 'maennlich'), erzeugeZufall(808));
  return berechneAussehen(kind.genom, { musterSeed: kind.musterSeed });
}
const ALLE: Fall[] = [
  ...(Object.keys(REFERENZ_AUSSEHEN) as ArtId[]).map((art) => ({ id: art, name: art, a: REFERENZ_AUSSEHEN[art], skelett: false })),
  { id: 'mischling', name: 'Glut × Wyvern (gezüchtet)', a: mischling(), skelett: false },
  { id: 'grauschwinge', name: 'Grauschwinge (Skelett)', a: GRAUSCHWINGE, skelett: true },
];
const wahl = param.get('faelle')?.split(',');
const FAELLE = wahl ? ALLE.filter((f) => wahl.includes(f.id)) : ALLE;

/** Box-Porträt: lichte Weite des Rahmens (Rahmenhöhe 270, `RAHMEN.innen` der App) in Bühnenpixeln. */
const PORTRAET = { breite: 152, hoehe: 205 };
/** Dichte der Raumbilder (Bühne, höchstens 2,5) und der Fensterbilder (höchstens 2). */
const RAUM_DICHTE = 2, FENSTER_DICHTE = 2, GROSS_DICHTE = 2.5;
/** Maßstab der Boxtür im Stall (CSS-Pixel je Welt-Einheit, grob wie in der Stallübersicht). */
const STALL_MASSSTAB = 0.55;

/** Eine Spalte: wie das Standbild entsteht und welche Stellung der Figur ihm am nächsten kommt. */
interface Spalte {
  name: string;
  standbild: (f: Fall) => BildOptionen;
  bewegung: Bewegung;
  t: number;
  /** Ausschnitt der Figur: wie das Standbild (Porträt, Ganzbild) oder ab der Türkante (Boxtür). */
  ausschnitt: 'wie-standbild' | 'tuer';
  /** Keine passende Stellung vorhanden – nur die nächstliegende. */
  luecke?: string;
}
const SPALTEN: Spalte[] = [
  {
    name: 'DrachenBild „klein“ 260 × 168 ↔ Ruhe', bewegung: 'stehen', t: 0, ausschnitt: 'wie-standbild',
    standbild: (f) => ({ passend: { breite: 260, hoehe: 168 }, fest: true, dichte: FENSTER_DICHTE, rand: 10, skelett: f.skelett }),
  },
  {
    name: 'Porträt (Box) ↔ Ruhe im Porträtausschnitt', bewegung: 'stehen', t: 0, ausschnitt: 'wie-standbild',
    standbild: (f) => ({ ausschnitt: 'portraet', passend: PORTRAET, fest: true, dichte: RAUM_DICHTE, rand: 0, skelett: f.skelett }),
  },
  {
    name: 'Boxtür wach ↔ Ruhe ab Türkante', bewegung: 'stehen', t: 0, ausschnitt: 'tuer',
    luecke: 'Hals nicht vorgestreckt, Kopf nicht über der Tür',
    standbild: (f) => ({ pose: 'boxtuer', variante: 'wach', massstab: STALL_MASSSTAB, dichte: RAUM_DICHTE, rand: 2, skelett: f.skelett }),
  },
  {
    name: 'Boxtür dösen ↔ schlummern ab Türkante', bewegung: 'schlummern', t: 5, ausschnitt: 'tuer',
    luecke: 'keine Stellung „Kopf auf der Tür“',
    standbild: (f) => ({ pose: 'boxtuer', variante: 'doesen', massstab: STALL_MASSSTAB, dichte: RAUM_DICHTE, rand: 2, skelett: f.skelett }),
  },
  {
    name: 'Boxtür fressen ↔ fressen ab Türkante', bewegung: 'fressen', t: 3.125, ausschnitt: 'tuer',
    luecke: 'Kopf am Boden statt in der Raufe vor der Tür',
    standbild: (f) => ({ pose: 'boxtuer', variante: 'fressen', massstab: STALL_MASSSTAB, dichte: RAUM_DICHTE, rand: 2, skelett: f.skelett }),
  },
];

/** Summe der Pixel (Bytes RGBA) aller Leinwände in einem Objekt, jede nur einmal. */
function leinwandBytes(o: unknown, gesehen = new Set<unknown>()): number {
  if (!o || typeof o !== 'object' || gesehen.has(o)) return 0;
  gesehen.add(o);
  if (o instanceof HTMLCanvasElement) return o.width * o.height * 4;
  if (o instanceof Float32Array || o instanceof Uint8Array || ArrayBuffer.isView(o)) return 0;
  let s = 0;
  for (const w of Object.values(o as Record<string, unknown>)) s += leinwandBytes(w, gesehen);
  return s;
}
const mb = (b: number): string => `${(b / 1e6).toFixed(1)} MB`;

function figurErzeugen(r: DrachenRenderer, f: Fall, aufloesung: number): { fig: Papierfigur; ms: number } {
  const t0 = performance.now();
  const fig = papierfigur(r, f.a, { aufloesung, skelett: f.skelett });
  return { fig, ms: performance.now() - t0 };
}

/** Bild auf Papiergrund mit Beschriftung; `luecke` rot umrandet. */
function feld(bild: RaumBild, text: string, luecke?: string): HTMLElement {
  const box = document.createElement('figure');
  const c = document.createElement('canvas');
  c.width = bild.canvas.width;
  c.height = bild.canvas.height;
  c.style.width = `${bild.breite}px`;
  c.getContext('2d')!.drawImage(bild.canvas, 0, 0);
  if (luecke) box.className = 'luecke';
  const unter = document.createElement('figcaption');
  unter.textContent = luecke ? `${text} – Lücke: ${luecke}` : text;
  box.append(c, unter);
  return box;
}

/** Figur in der Stellung einer Spalte, im Maßstab und Ausschnitt des Standbilds. */
function figurFuer(fig: Papierfigur, s: Spalte, stand: RaumBild, f: Fall): RaumBild {
  const g = fig.glieder;
  const l = loese(g, stellung(g, s.bewegung, s.t, STANDBILD_MORPHS));
  if (s.ausschnitt === 'wie-standbild') return figurBild(fig, l, { massstab: stand.massstab, dichte: stand.dichte, rand: 0, grenzen: stand.welt });
  const gr = figurGrenzen(fig, [l]);
  const kante = tuerHoehe(f.a);
  const grenzen: Rechteck = { ...gr, minY: Math.min(gr.maxY - 1, kante) };
  return figurBild(fig, l, { massstab: stand.massstab, dichte: stand.dichte, rand: 2, grenzen });
}

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  await r.laden(SKELETT_DATEIEN);
  const tab = document.getElementById('bogen')!;
  const kopf = document.createElement('tr');
  kopf.innerHTML = `<th></th>${SPALTEN.map((s) => `<th>${s.name}<br><small>links Standbild heute, rechts Gliederfigur</small></th>`).join('')}`;
  tab.append(kopf);
  for (const f of FAELLE) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="fall">${f.name}</td>`;
    const figuren = new Map<number, Papierfigur>();
    for (const s of SPALTEN) {
      const stand = r.bild(f.a, s.standbild(f));
      // wie in der App: Auflösung der Teilbilder = Maßstab · Dichte
      const aufl = Math.round(stand.massstab * stand.dichte * 100) / 100;
      let fig = figuren.get(aufl);
      if (!fig) {
        fig = figurErzeugen(r, f, aufl).fig;
        figuren.set(aufl, fig);
      }
      const td = document.createElement('td');
      const paar = document.createElement('div');
      paar.className = 'paar';
      paar.append(feld(stand, 'Standbild'), feld(figurFuer(fig, s, stand, f), `${s.bewegung} t=${s.t}`, s.luecke));
      td.append(paar);
      tr.append(td);
    }
    tab.append(tr);
  }
  if (param.get('gross') !== '0') grossesPortraet(r);
  document.body.dataset.fertig = '1';
}

/** Box-Porträt in Bühnendichte 2,5: Standbild, Figur in Raumauflösung, Figur in Porträtauflösung; Zeit und Speicher. */
function grossesPortraet(r: DrachenRenderer): void {
  const h = document.createElement('h2');
  h.textContent = `Großes Porträt: Box-Rahmen ${PORTRAET.breite} × ${PORTRAET.hoehe} in Dichte ${GROSS_DICHTE}`;
  const tab = document.createElement('table');
  document.body.append(h, tab);
  tab.innerHTML = '<tr><th></th><th>Standbild (Zeichenplan, WebGL)</th><th>Figur in Raumauflösung</th><th>Figur in Porträtauflösung</th></tr>';
  const zeilen: string[] = [];
  for (const f of FAELLE.filter((x) => ['glutdrache', 'lindwurm', 'himmelsdrache', 'mischling'].includes(x.id))) {
    const o: BildOptionen = { ausschnitt: 'portraet', passend: PORTRAET, fest: true, dichte: GROSS_DICHTE, rand: 0, skelett: f.skelett };
    r.bild(f.a, o);
    const t0 = performance.now();
    const stand = r.bild(f.a, o);
    const msStand = performance.now() - t0;
    // Raum: so groß, wie der Drache in der Box steht (Maßstab des DrachenBilds „mittel“ etwa), Dichte 2,5
    const raumMassstab = r.bild(f.a, { passend: { breite: 420, hoehe: 270 }, fest: true, dichte: 1, rand: 10 }).massstab;
    const auflRaum = raumMassstab * GROSS_DICHTE, auflPortraet = stand.massstab * GROSS_DICHTE;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="fall">${f.name}</td>`;
    const td0 = document.createElement('td');
    td0.append(feld(stand, `${msStand.toFixed(1)} ms`));
    tr.append(td0);
    for (const aufl of [auflRaum, auflPortraet]) {
      const { fig, ms } = figurErzeugen(r, f, aufl);
      const g = fig.glieder;
      const l = loese(g, stellung(g, 'stehen', 0, STANDBILD_MORPHS));
      const t1 = performance.now();
      const bild = figurBild(fig, l, { massstab: stand.massstab, dichte: GROSS_DICHTE, rand: 0, grenzen: stand.welt });
      const msBild = performance.now() - t1;
      const bytes = leinwandBytes(fig);
      const td = document.createElement('td');
      td.append(feld(bild, `Auflösung ${aufl.toFixed(2)} px/E · Figur ${ms.toFixed(0)} ms, ${mb(bytes)} · Bild ${msBild.toFixed(1)} ms`));
      tr.append(td);
      zeilen.push(`${f.id} aufl ${aufl.toFixed(2)}: figur ${ms.toFixed(0)} ms ${mb(bytes)} bild ${msBild.toFixed(1)} ms; standbild ${msStand.toFixed(1)} ms`);
    }
    tab.append(tr);
  }
  const p = document.createElement('p');
  p.id = 'zeit';
  p.textContent = zeilen.join(' | ');
  document.body.append(p);
}

void start();
