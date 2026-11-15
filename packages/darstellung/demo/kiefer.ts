/**
 * Demo „Kiefergelenk“ (Abnahme). URL-Parameter:
 * - `?nur=plan` – Renderer (Zeichenplan mit `kieferWinkel`): Kopf ganz, in Stücken geschlossen, 12°, 25°; alle Referenzarten
 * - `?nur=ruhe` – Gliederfigur: Abweichung des geteilten Kopfes in Ruhe vom ganzen Kopfbild (Messwert in `data-abweichung`)
 * - `?nur=winkel` – Gliederfigur, Kopf nah: zu, 10°, größter Winkel, Auge zu; dazu Raumgröße (1,75 px je Einheit);
 *   `&nah=2&arten=wyvern,lindwurm` – nur 10° und größter Winkel, doppelt so groß (`&tief=0.8`: Ausschnitt tiefer)
 * - `?nur=ablaeufe&art=glutdrache` – Bildfolgen Fressen, Gähnen, Feuerspucken (`&bilder=8`)
 * - `?nur=faelle` – Mischlinge, Jungtiere, extreme Gene: Feuerspucken und Gähnen
 * - `?nur=diff&art=wyvern` – ganzes Kopfbild, geteilt zusammengesetzt, Abweichung × 8
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import {
  type Aussehen, type ArtId, REFERENZ_AUSSEHEN, berechneAussehen, erzeugeGruender, erzeugeNachkomme, erzeugeZufall,
} from '@drachen/kern';
import {
  type Bewegung, DrachenRenderer, bewegungsGrenzen, type Papierfigur, type PlanOptionen, type Punkt, SCHATTEN_LEICHT, type Stellung, auf, kieferMaximum, loese,
  papierfigur, ruheStellung, skaliert, stellung, zeichenplan, zeichneFigur,
} from '../src/index.ts';

const param = new URLSearchParams(location.search);
const nur = param.get('nur') ?? 'plan';
const inhalt = document.getElementById('inhalt')!;
const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const grad = (g: number): number => (g * Math.PI) / 180;

function feld(eltern: HTMLElement, titel: string, c: HTMLCanvasElement): void {
  const f = document.createElement('div');
  f.className = 'feld';
  f.append(c);
  const p = document.createElement('p');
  p.textContent = titel;
  f.append(p);
  eltern.append(f);
}
function bogen(spalten: number): HTMLElement {
  const b = document.createElement('div');
  b.className = 'bogen';
  b.style.gridTemplateColumns = `repeat(${spalten}, 1fr)`;
  inhalt.append(b);
  return b;
}

/** Kopf nah: Plan mit Optionen, Ausschnitt um das Auge. */
function kopfNah(r: DrachenRenderer, a: Aussehen, o: PlanOptionen, breite = 360, hoehe = 260): HTMLCanvasElement {
  const plan = zeichenplan(a, o);
  const m = (breite * 0.62) / a.kopfLaenge;
  const auge = plan.auge ?? [0, 0];
  return r.zeichnePlan(plan, { breite, hoehe, massstab: m, mitte: [auge[0] + a.kopfLaenge * 0.05, auge[1] - a.kopfHoehe * 0.55], bodenschatten: false });
}

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  if (nur === 'plan') {
    const b = bogen(4);
    for (const art of ARTEN) {
      const a = REFERENZ_AUSSEHEN[art];
      feld(b, `${art}: ganz`, kopfNah(r, a, {}));
      feld(b, `${art}: Stücke, zu`, kopfNah(r, a, { kieferWinkel: 0 }));
      feld(b, `${art}: 12°`, kopfNah(r, a, { kieferWinkel: grad(12) }));
      feld(b, `${art}: 25°`, kopfNah(r, a, { kieferWinkel: grad(25) }));
    }
  }
  if (nur === 'ruhe') ruhe(r);
  if (nur === 'winkel') winkelBogen(r);
  if (nur === 'ablaeufe') ablaeufe(r, (param.get('art') ?? 'glutdrache') as ArtId);
  if (nur === 'faelle') faelle(r);
  if (nur === 'diff') diff(r, (param.get('art') ?? 'glutdrache') as ArtId);
  document.body.dataset.fertig = '1';
}

// ------------------------------------------------------------------ Gliederfigur

const PX = Number(param.get('aufloesung') ?? 4);

function jungtier(a: Aussehen, reife: number): Aussehen {
  const s = 0.35 + 0.65 * reife;
  const l = (x: number): number => x * s;
  return {
    ...structuredClone(a),
    rumpfLaenge: l(a.rumpfLaenge), rumpfDicke: l(a.rumpfDicke), beinHoehe: l(a.beinHoehe), halsLaenge: l(a.halsLaenge),
    halsDicke: l(a.halsDicke), kopfLaenge: l(a.kopfLaenge), kopfHoehe: l(a.kopfHoehe), schwanzLaenge: l(a.schwanzLaenge),
    schwanzDicke: l(a.schwanzDicke), hornLaenge: l(a.hornLaenge * reife), hornBreite: l(a.hornBreite),
    rueckenGroesse: l(a.rueckenGroesse), spitzenGroesse: l(a.spitzenGroesse),
  };
}
const gruender = (art: ArtId, seed: number, g: 'weiblich' | 'maennlich') => erzeugeGruender(art, erzeugeZufall(seed), { id: `demo-${art}-${seed}`, geschlecht: g });
function individuen(): { name: string; aussehen: Aussehen }[] {
  const asche = gruender('glutdrache', 101, 'weiblich'), funke = gruender('funkendrache', 202, 'maennlich'), moos = gruender('wyvern', 303, 'weiblich');
  const a = (t: ReturnType<typeof gruender>): Aussehen => berechneAussehen(t.genom, { musterSeed: t.musterSeed });
  return [
    { name: 'Glut × Funken', aussehen: a(erzeugeNachkomme(asche, funke, erzeugeZufall(606))) },
    { name: 'Glut × Wyvern', aussehen: a(erzeugeNachkomme(asche, gruender('wyvern', 707, 'maennlich'), erzeugeZufall(808))) },
    { name: 'Wyvern × Funken', aussehen: a(erzeugeNachkomme(moos, funke, erzeugeZufall(909))) },
    { name: 'Glutdrache, Schlüpfling', aussehen: jungtier(REFERENZ_AUSSEHEN.glutdrache, 0.05) },
    { name: 'Lindwurm, Jungtier', aussehen: jungtier(REFERENZ_AUSSEHEN.lindwurm, 0.3) },
    { name: 'Glutdrache, Schnauze 1,6, Kopf flach', aussehen: { ...REFERENZ_AUSSEHEN.glutdrache, schnauze: 1.6, kopfHoehe: REFERENZ_AUSSEHEN.glutdrache.kopfHoehe * 0.7 } },
    { name: 'Wyvern, Schnauze 0,6, Kopf hoch', aussehen: { ...REFERENZ_AUSSEHEN.wyvern, schnauze: 0.6, kopfHoehe: REFERENZ_AUSSEHEN.wyvern.kopfHoehe * 1.5 } },
    { name: 'Himmelsdrache, Schnauze 1,5', aussehen: { ...REFERENZ_AUSSEHEN.himmelsdrache, schnauze: 1.5 } },
  ];
}

const figuren = new Map<Aussehen, Papierfigur>();
function figurVon(r: DrachenRenderer, a: Aussehen): Papierfigur {
  let f = figuren.get(a);
  if (!f) {
    f = papierfigur(r, a, { aufloesung: PX });
    figuren.set(a, f);
  }
  return f;
}

/** Figur in einer Stellung; `mitte`: Weltpunkt in der Bildmitte (Standard: Kopf in Ruhe), `m`: Pixel je Einheit. */
function figurBild(f: Papierfigur, p: Stellung, breite: number, hoehe: number, m: number, mitte?: Punkt): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = breite;
  c.height = hoehe;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(0, 0, breite, hoehe);
  const g = f.glieder;
  const welt = mitte ?? kopfMitte(f);
  ctx.strokeStyle = '#b9ae9c';
  const boden = hoehe / 2 + welt[1] * m;
  ctx.beginPath();
  ctx.moveTo(0, boden);
  ctx.lineTo(breite, boden);
  ctx.stroke();
  zeichneFigur(ctx, f, loese(g, p), { abbildung: [m, 0, 0, -m, breite / 2 - welt[0] * m, hoehe / 2 + welt[1] * m], schatten: skaliert(SCHATTEN_LEICHT, Math.max(0.4, m / 2.5)) });
  return c;
}
function kopfMitte(f: Papierfigur): Punkt {
  const tb = f.bilder[f.glieder.kopf]!;
  return auf(f.rasterZuWelt, [tb.x + tb.bild.width * 0.55, tb.y + tb.bild.height * 0.6]);
}

/** Abweichung des aus den Schichten zusammengesetzten, geschlossenen Kopfes vom ganzen Kopfbild (8-Bit, vormultipliziert). */
function abweichung(f: Papierfigur, zu: boolean): { max: number; mittel: number; ueber8: number; pixel: number } {
  const k = f.kiefer!, tb = f.bilder[f.glieder.kopf]!;
  const b = tb.bild.width, h = tb.bild.height;
  const leinwand = (): CanvasRenderingContext2D => {
    const c = document.createElement('canvas');
    c.width = b;
    c.height = h;
    return c.getContext('2d', { willReadFrequently: true })!;
  };
  const a = leinwand();
  for (const s of ['hinten', 'kehle', 'unterkiefer', zu ? 'oberkopf-zu' : 'oberkopf', 'vorn'] as const) a.drawImage(k.schichten[s], 0, 0);
  const o = leinwand();
  o.drawImage(zu ? f.kopfZu : tb.bild, 0, 0);
  const x = a.getImageData(0, 0, b, h).data, y = o.getImageData(0, 0, b, h).data;
  let max = 0, summe = 0, ueber8 = 0, pixel = 0;
  for (let i = 0; i < x.length; i += 4) {
    if (x[i + 3] === 0 && y[i + 3] === 0) continue;
    pixel++;
    let d = 0;
    for (let j = 0; j < 4; j++) {
      const p = j === 3 ? x[i + 3]! : (x[i + j]! * x[i + 3]!) / 255, q = j === 3 ? y[i + 3]! : (y[i + j]! * y[i + 3]!) / 255;
      d = Math.max(d, Math.abs(p - q));
    }
    max = Math.max(max, d);
    summe += d;
    if (d > 8) ueber8++;
  }
  return { max: Math.round(max), mittel: Math.round((summe / Math.max(1, pixel)) * 1000) / 1000, ueber8, pixel };
}

function zusammengesetzt(f: Papierfigur): HTMLCanvasElement {
  const k = f.kiefer!, tb = f.bilder[f.glieder.kopf]!;
  const c = document.createElement('canvas');
  c.width = tb.bild.width;
  c.height = tb.bild.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  for (const s of ['hinten', 'kehle', 'unterkiefer', 'oberkopf', 'vorn'] as const) ctx.drawImage(k.schichten[s], 0, 0);
  return c;
}

function diff(r: DrachenRenderer, art: ArtId): void {
  const f = figurVon(r, REFERENZ_AUSSEHEN[art]), tb = f.bilder[f.glieder.kopf]!;
  const a = zusammengesetzt(f);
  const b = document.createElement('canvas');
  b.width = a.width;
  b.height = a.height;
  const bc = b.getContext('2d', { willReadFrequently: true })!;
  bc.drawImage(tb.bild, 0, 0);
  const x = a.getContext('2d')!.getImageData(0, 0, a.width, a.height), y = bc.getImageData(0, 0, a.width, a.height);
  const d = bc.createImageData(a.width, a.height);
  for (let i = 0; i < x.data.length; i += 4) {
    let m = 0;
    for (let j = 0; j < 4; j++) m = Math.max(m, Math.abs(x.data[i + j]! * (j === 3 ? 1 : x.data[i + 3]! / 255) - y.data[i + j]! * (j === 3 ? 1 : y.data[i + 3]! / 255)));
    d.data[i] = Math.min(255, m * 8);
    d.data[i + 3] = 255;
  }
  bc.putImageData(d, 0, 0);
  const g = bogen(3);
  const c = document.createElement('canvas');
  c.width = a.width;
  c.height = a.height;
  c.getContext('2d')!.drawImage(tb.bild, 0, 0);
  feld(g, 'ganz', c);
  feld(g, 'geteilt', a);
  feld(g, 'Abweichung × 8', b);
}

function ruhe(r: DrachenRenderer): void {
  const tabelle = document.createElement('pre');
  const werte: Record<string, unknown> = {};
  const alle = [...ARTEN.map((art) => ({ name: art as string, aussehen: REFERENZ_AUSSEHEN[art] })), ...individuen()];
  for (const { name, aussehen } of alle) {
    const f = figurVon(r, aussehen);
    werte[name] = { offen: abweichung(f, false), zu: abweichung(f, true) };
  }
  tabelle.textContent = `Abweichung in Ruhe (Auflösung ${PX} px/E; max, Mittel, Pixel > 8 von deckenden Pixeln)\n`
    + Object.entries(werte).map(([n, w]) => `${n.padEnd(40)} ${JSON.stringify(w)}`).join('\n');
  inhalt.append(tabelle);
  document.body.dataset.abweichung = JSON.stringify(werte);
}

function winkelBogen(r: DrachenRenderer): void {
  const nah = Number(param.get('nah') ?? 1);
  const b = bogen(nah > 1 ? 2 : 5);
  const arten = param.has('arten') ? (param.get('arten')!.split(',') as ArtId[]) : ARTEN;
  for (const art of arten) {
    const a = REFERENZ_AUSSEHEN[art], f = figurVon(r, a), max = kieferMaximum(f.glieder);
    const m = (300 * nah) / a.kopfLaenge;
    const p = (w: number, zu = false): Stellung => ({ ...ruheStellung(f.glieder), kiefer: w, augenZu: zu ? 1 : 0 });
    const B = 340 * nah, H = 260 * nah;
    if (nah > 1) {
      // `&tief=0.8`: Bildmitte tiefer (Anteil der Kopfbildhöhe), damit Kinn und Hinterkante ganz zu sehen sind
      const tb = f.bilder[f.glieder.kopf]!, tief = Number(param.get('tief') ?? 0.6);
      const mitte = auf(f.rasterZuWelt, [tb.x + tb.bild.width * 0.55, tb.y + tb.bild.height * tief]);
      feld(b, `${art}: 10°`, figurBild(f, p(grad(10)), B, H, m, mitte));
      feld(b, `${art}: ${Math.round((max * 180) / Math.PI)}°`, figurBild(f, p(max), B, H, m, mitte));
      continue;
    }
    feld(b, `${art}: zu`, figurBild(f, p(0), B, H, m));
    feld(b, `${art}: 10°`, figurBild(f, p(grad(10)), B, H, m));
    feld(b, `${art}: ${Math.round((max * 180) / Math.PI)}°`, figurBild(f, p(max), B, H, m));
    feld(b, `${art}: Gähnen (Auge zu)`, figurBild(f, p(max * 0.8, true), B, H, m));
    const raum = figurBild(f, { ...stellung(f.glieder, 'feuerspucken', 2.6), dx: 0 }, 340, 260, 1.75, [kopfMitte(f)[0] + a.kopfLaenge * 0.8, kopfMitte(f)[1] * 0.6]);
    feld(b, `${art}: Raumgröße 1,75 px/E, Feuer`, raum);
  }
}

const ABLAEUFE: Bewegung[] = ['fressen', 'gaehnen', 'feuerspucken'];
function ablaeufe(r: DrachenRenderer, art: ArtId): void {
  const a = REFERENZ_AUSSEHEN[art], f = figurVon(r, a), n = Number(param.get('bilder') ?? 6);
  const b = bogen(n);
  for (const bew of ABLAEUFE) {
    // vordere Hälfte der Figur in allen Bildern der Bewegung (samt Flamme)
    const g = bewegungsGrenzen(f, bew);
    const x0 = Math.max(g.minX, kopfMitte(f)[0] - (a.kopfLaenge + a.halsLaenge) * 1.3);
    const m = Math.min(420 / (g.maxX - x0), 340 / (g.maxY - g.minY));
    const mitte: Punkt = [(x0 + g.maxX) / 2, (g.minY + g.maxY) / 2];
    const dauer = bew === 'fressen' ? 7 : 6;
    for (let i = 0; i < n; i++) {
      const t = (dauer * i) / n;
      feld(b, `${bew} t=${t.toFixed(2)}`, figurBild(f, stellung(f.glieder, bew, t), 420, 340, m, mitte));
    }
  }
}

function faelle(r: DrachenRenderer): void {
  const b = bogen(4);
  for (const { name, aussehen } of individuen()) {
    const f = figurVon(r, aussehen);
    const m = 240 / aussehen.kopfLaenge / (aussehen.kopfLaenge < 30 ? 1.2 : 1.6);
    const mitte: Punkt = [kopfMitte(f)[0] + aussehen.kopfLaenge * 0.7, kopfMitte(f)[1] * 0.75];
    feld(b, `${name}: Feuer`, figurBild(f, stellung(f.glieder, 'feuerspucken', 2.6), 340, 260, m, mitte));
    feld(b, `${name}: Gähnen`, figurBild(f, stellung(f.glieder, 'gaehnen', 2.4), 340, 260, m, mitte));
  }
}
void start();
