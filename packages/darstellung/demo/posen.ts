/**
 * Demo „Posen, Eier und Porträts“ (Raumansichten, ADR 0008).
 *
 * URL-Parameter für Bildschirmfotos:
 * - `?nur=posen` – alle Posen × die fünf Referenzarten (gemeinsamer Maßstab)
 * - `?nur=individuen` – gezüchtete Individuen und Jungtiere in allen Posen
 * - `?nur=eier` – Eier für verschiedene Genotypen (Beispieldaten)
 * - `?nur=portraets` – Porträt-Ausschnitte in Rahmen
 * - `?nur=animation&art=glutdrache&pose=fliegend` – Bildfolge eines Zyklus nebeneinander (`&massstab=1&spalten=3`)
 * - `?nur=raum` – Probe: Drachen und Eier per Bodenpunkt und Maßstab in einem gemalten Raum
 * - `?nur=boxtuer` – Boxtür-Pose (Stallübersicht): alle Arten, Individuen und Jungtiere in den Varianten wach, dösen, fressen
 * - `?nur=vergleich` – Konzeptbilder neben der neuen Darstellung je Bauplan (Haltungsprofile)
 * - `&setze=fluegelPaare:2,schwanzSpitze:keule` – Merkmale der Referenzarten überschreiben (Zahl oder Text)
 * - `&phase=0.3` – Phase der bewegten Posen in der Posentafel; `&arten=glutdrache,wyvern` bzw. `&posen=liegend,schlafend` – nur diese; `&massstab=1`
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import {
  type Aussehen, type ArtId, type EiAussehen, type Individuum, type Pose, REFERENZ_AUSSEHEN, berechneAussehen, erzeugeGruender,
  erzeugeNachkomme, erzeugeZufall,
} from '@drachen/kern';
import {
  BOXTUER_VARIANTEN, type BoxtuerVariante, DrachenRenderer, POSEN, type RaumBild, type Rechteck, bildDaten, bildInhalt, bildRahmen,
  tuerHoehe, zeichenplan,
} from '../src/index.ts';

const ARTEN: { id: ArtId; name: string }[] = [
  { id: 'glutdrache', name: 'Glutdrache' },
  { id: 'wyvern', name: 'Wyvern' },
  { id: 'funkendrache', name: 'Funkendrache' },
  { id: 'lindwurm', name: 'Lindwurm' },
  { id: 'himmelsdrache', name: 'Himmelsdrache' },
];
const POSE_NAME: Record<Pose, string> = {
  stehend: 'stehend', liegend: 'liegend', schlafend: 'schlafend', fressend: 'fressend', fliegend: 'fliegend', laufend: 'laufend',
  boxtuer: 'an der Boxtür',
};

const param = new URLSearchParams(location.search);
const nur = param.get('nur');
const DICHTE = Number(param.get('dichte') ?? 2);
const PHASE = Number(param.get('phase') ?? 0.15);
const inhalt = document.getElementById('inhalt')!;

// ------------------------------------------------------------------ Beispieldaten

/** Jungtier wie im Kern (aussehenVon): alle Längen mit dem Wachstumsfaktor, Hörner zusätzlich mit der Reife. */
function jungtier(a: Aussehen, reife: number): Aussehen {
  const s = 0.35 + 0.65 * reife;
  const l = (x: number): number => Math.round(x * s * 10) / 10;
  return {
    ...structuredClone(a),
    rumpfLaenge: l(a.rumpfLaenge), rumpfDicke: l(a.rumpfDicke), beinHoehe: l(a.beinHoehe), halsLaenge: l(a.halsLaenge),
    halsDicke: l(a.halsDicke), kopfLaenge: l(a.kopfLaenge), kopfHoehe: l(a.kopfHoehe), schwanzLaenge: l(a.schwanzLaenge),
    schwanzDicke: l(a.schwanzDicke), hornLaenge: l(a.hornLaenge * reife), hornBreite: l(a.hornBreite),
    rueckenGroesse: l(a.rueckenGroesse), spitzenGroesse: l(a.spitzenGroesse),
  };
}

function gruender(art: ArtId, seed: number, geschlecht: 'weiblich' | 'maennlich'): Individuum {
  return erzeugeGruender(art, erzeugeZufall(seed), { id: `demo-${art}-${seed}`, geschlecht });
}
const aussehenVon = (t: Individuum): Aussehen => berechneAussehen(t.genom, { musterSeed: t.musterSeed });

/** Gezüchtete Individuen, Mischlinge und Jungtiere; `art`: Referenzart für die Türhöhe der Boxtür (Jungtiere). */
function individuen(): { name: string; aussehen: Aussehen; art?: ArtId }[] {
  const asche = gruender('glutdrache', 101, 'weiblich');
  const funke = gruender('funkendrache', 202, 'maennlich');
  const moos = gruender('wyvern', 303, 'weiblich');
  return [
    { name: 'Aschherz (Glutdrache, Gründerin)', aussehen: aussehenVon(asche) },
    { name: 'Moosschwinge (Wyvern, Gründerin)', aussehen: aussehenVon(moos) },
    { name: 'Glutfunke (Glut × Funken)', aussehen: aussehenVon(erzeugeNachkomme(asche, funke, erzeugeZufall(606))) },
    { name: 'Glutschwinge (Glut × Wyvern)', aussehen: aussehenVon(erzeugeNachkomme(asche, gruender('wyvern', 707, 'maennlich'), erzeugeZufall(808))) },
    { name: 'Moosfunke (Wyvern × Funken)', aussehen: aussehenVon(erzeugeNachkomme(moos, funke, erzeugeZufall(909))) },
    { name: 'Steinklaue (Lindwurm, Gründer)', aussehen: aussehenVon(gruender('lindwurm', 404, 'maennlich')) },
    { name: 'Wolkenfeder (Himmelsdrache, Gründerin)', aussehen: aussehenVon(gruender('himmelsdrache', 505, 'weiblich')) },
    { name: 'Glutdrache, Schlüpfling (Reife 0,1)', aussehen: jungtier(REFERENZ_AUSSEHEN.glutdrache, 0.1), art: 'glutdrache' },
    { name: 'Wyvern, Jungdrache (Reife 0,5)', aussehen: jungtier(REFERENZ_AUSSEHEN.wyvern, 0.5), art: 'wyvern' },
  ];
}

/** Eier für verschiedene Genotypen – eigene Beispieldaten (der Kern liefert später `eiAussehen`). */
export const EIER: { name: string; ei: EiAussehen }[] = [
  { name: 'Glutdrache: Feuer, wenig Melanin, gesprenkelt', ei: { schale: { h: 14, s: 0.62, l: 0.52 }, zeichnung: { h: 2, s: 0.6, l: 0.26 }, muster: 'gesprenkelt', kontrast: 0.75, groesse: 60, form: 0.74, glanz: 0.25, seed: 11 } },
  { name: 'Glutdrache, Melanist: dunkle Zeichnung', ei: { schale: { h: 18, s: 0.45, l: 0.4 }, zeichnung: { h: 10, s: 0.4, l: 0.1 }, muster: 'gesprenkelt', kontrast: 0.95, groesse: 60, form: 0.74, glanz: 0.2, seed: 12 } },
  { name: 'Wyvern: Gift, gestreift, länglich', ei: { schale: { h: 150, s: 0.32, l: 0.62 }, zeichnung: { h: 170, s: 0.45, l: 0.3 }, muster: 'gestreift', kontrast: 0.7, groesse: 52, form: 0.64, glanz: 0.15, seed: 21 } },
  { name: 'Funkendrache: Blitz, glatt, Schillern', ei: { schale: { h: 48, s: 0.55, l: 0.8 }, zeichnung: { h: 40, s: 0.5, l: 0.6 }, muster: 'glatt', kontrast: 0.2, groesse: 40, form: 0.8, glanz: 0.95, seed: 31 } },
  { name: 'Lindwurm: Erde, marmoriert, rundlich', ei: { schale: { h: 34, s: 0.3, l: 0.55 }, zeichnung: { h: 25, s: 0.4, l: 0.27 }, muster: 'marmoriert', kontrast: 0.7, groesse: 68, form: 0.84, glanz: 0.05, seed: 41 } },
  { name: 'Himmelsdrache: Luft, zart marmoriert', ei: { schale: { h: 205, s: 0.3, l: 0.84 }, zeichnung: { h: 220, s: 0.35, l: 0.62 }, muster: 'marmoriert', kontrast: 0.5, groesse: 56, form: 0.7, glanz: 0.6, seed: 51 } },
  { name: 'Albino: kaum Pigment', ei: { schale: { h: 40, s: 0.08, l: 0.93 }, zeichnung: { h: 30, s: 0.1, l: 0.8 }, muster: 'gesprenkelt', kontrast: 0.25, groesse: 60, form: 0.74, glanz: 0.3, seed: 61 } },
  { name: 'Mischling Glut × Funken: Streifen', ei: { schale: { h: 30, s: 0.6, l: 0.62 }, zeichnung: { h: 8, s: 0.6, l: 0.32 }, muster: 'gestreift', kontrast: 0.6, groesse: 50, form: 0.76, glanz: 0.55, seed: 71 } },
];

// ------------------------------------------------------------------ Anzeige-Hilfen

function tafel(titel: string, text?: string): HTMLElement {
  const t = document.createElement('section');
  t.className = 'tafel zeigen';
  t.innerHTML = `<h2>${titel}</h2>${text ? `<p>${text}</p>` : ''}`;
  inhalt.append(t);
  return t;
}

function gitter(eltern: HTMLElement, spalten: string): HTMLElement {
  const g = document.createElement('div');
  g.className = 'gitter';
  g.style.gridTemplateColumns = spalten;
  eltern.append(g);
  return g;
}

/** Bitmap auf hellem Grund, mit Bodenlinie und Bodenpunkt aus den Metadaten. */
function anzeige(bild: Pick<RaumBild, 'canvas' | 'breite' | 'hoehe' | 'dichte' | 'boden'>, quelle?: readonly [number, number, number, number]): HTMLCanvasElement {
  const d = bild.dichte, pad = 10;
  const unten = Math.max(bild.hoehe, bild.boden[1]);
  const c = document.createElement('canvas');
  c.width = Math.ceil((bild.breite + 2 * pad) * d);
  c.height = Math.ceil((unten + 2 * pad) * d);
  c.style.width = `${c.width / d}px`;
  const ctx = c.getContext('2d')!;
  ctx.scale(d, d);
  const by = pad + bild.boden[1];
  ctx.fillStyle = 'rgba(160, 120, 70, 0.10)';
  ctx.fillRect(0, by, c.width, c.height);
  ctx.strokeStyle = 'rgba(120, 80, 40, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, by);
  ctx.lineTo(c.width, by);
  ctx.stroke();
  if (quelle) ctx.drawImage(bild.canvas, ...quelle, pad, pad, bild.breite, bild.hoehe);
  else ctx.drawImage(bild.canvas, pad, pad, bild.breite, bild.hoehe);
  const bx = pad + bild.boden[0];
  ctx.strokeStyle = '#b4232a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bx - 5, by - 5); ctx.lineTo(bx + 5, by + 5);
  ctx.moveTo(bx + 5, by - 5); ctx.lineTo(bx - 5, by + 5);
  ctx.stroke();
  return c;
}

function zelle(eltern: HTMLElement, c: HTMLElement, name?: string): void {
  const z = document.createElement('div');
  z.className = 'zelle';
  z.append(c);
  if (name) z.append(Object.assign(document.createElement('div'), { className: 'name', textContent: name }));
  eltern.append(z);
}

const phaseFuer = (p: Pose): number | undefined => (p === 'fliegend' || p === 'laufend' ? PHASE : undefined);

// ------------------------------------------------------------------ Tafeln

function posenTafel(r: DrachenRenderer, titel: string, liste: { name: string; aussehen: Aussehen }[], massstab: number): void {
  const t = tafel(titel, `Maßstab ${massstab} Pixel je Welt-Einheit; bewegte Posen in Phase ${PHASE}.`);
  const posen = POSEN.filter((p) => !param.get('posen') || param.get('posen')!.split(',').includes(p));
  const g = gitter(t, `150px repeat(${posen.length}, minmax(0, 1fr))`);
  g.append(document.createElement('div'));
  for (const p of posen) g.append(Object.assign(document.createElement('div'), { className: 'kopfzeile', textContent: POSE_NAME[p] }));
  for (const e of liste) {
    g.append(Object.assign(document.createElement('div'), { className: 'zeilenkopf', textContent: e.name }));
    for (const pose of posen) {
      const bild = r.bild(e.aussehen, { pose, phase: phaseFuer(pose), massstab, dichte: DICHTE });
      zelle(g, anzeige(bild));
    }
  }
}

function eierTafel(r: DrachenRenderer): void {
  const t = tafel('Eier aus EiAussehen', 'Grundform (Höhe, Verhältnis), Schalenfarbe, Zeichnung je Muster mit Kontrast und Seed, Glanz. Oben im Raum-Maßstab 1,6 px je Einheit, unten groß (Ei-Fenster).');
  const g = gitter(t, `repeat(${EIER.length}, minmax(0, 1fr))`);
  for (const e of EIER) zelle(g, anzeige(r.eiBild(e.ei, { massstab: 1.6, dichte: DICHTE })), e.name);
  const g2 = gitter(t, `repeat(4, minmax(0, 1fr))`);
  for (const e of EIER.slice(0, 8)) zelle(g2, anzeige(r.eiBild(e.ei, { passend: { breite: 240, hoehe: 300 }, dichte: DICHTE, bodenschatten: true })), e.name);
}

function portraetTafel(r: DrachenRenderer): void {
  const t = tafel('Porträts', 'Ausschnitt „portraet“ mit fester Rahmengröße 170 × 210 (Ahnengalerie, Boxansicht); unten schlafend und fressend.');
  const liste = [...ARTEN.map((a) => ({ name: a.name, aussehen: REFERENZ_AUSSEHEN[a.id] })), ...individuen().slice(0, 4)];
  const g = gitter(t, `repeat(${liste.length}, minmax(0, 1fr))`);
  for (const e of liste) {
    const b = r.bild(e.aussehen, { ausschnitt: 'portraet', passend: { breite: 170, hoehe: 210 }, fest: true, dichte: DICHTE });
    const rahmen = document.createElement('span');
    rahmen.className = 'rahmen';
    b.canvas.style.width = `${b.breite}px`;
    rahmen.append(b.canvas);
    zelle(g, rahmen, e.name);
  }
  const g2 = gitter(t, `repeat(${ARTEN.length}, minmax(0, 1fr))`);
  for (const a of ARTEN) {
    const b = r.bild(REFERENZ_AUSSEHEN[a.id], { pose: 'schlafend', ausschnitt: 'portraet', passend: { breite: 170, hoehe: 130 }, fest: true, dichte: DICHTE });
    const rahmen = document.createElement('span');
    rahmen.className = 'rahmen';
    b.canvas.style.width = `${b.breite}px`;
    rahmen.append(b.canvas);
    zelle(g2, rahmen, `${a.name}, schlafend`);
  }
}

function animationsTafel(r: DrachenRenderer): void {
  const arten = param.get('art') ? [param.get('art') as ArtId] : ARTEN.map((a) => a.id);
  const posen: Pose[] = param.get('pose') ? [param.get('pose') as Pose] : ['fliegend', 'laufend'];
  for (const pose of posen) {
    const text = pose === 'fliegend'
      ? 'Ein Flügelschlag in 8 Bildern (Phase 0 = Flügel oben), dazu das Gleitbild; flügellose Arten mit wandernder Körperwelle.'
      : 'Ein Doppelschritt in 8 Bildern (Trab bzw. Wechselschritt); der Lindwurm schlängelt mit kurzer Beinarbeit.';
    const t = tafel(`Bildfolge „${POSE_NAME[pose]}“`, `${text} Alle Bilder teilen Kamera und Zuschnitt; Linie und Kreuz markieren den festen Anker.`);
    for (const art of arten) {
      const a = REFERENZ_AUSSEHEN[art];
      // 8 Phasen, bei Flügeln dazu das Gleitbild; alle mit derselben Kamera (Vereinigung der Grenzen)
      const phasen: (number | null)[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => i / 8);
      if (pose === 'fliegend' && a.fluegel > 0.05) phasen.push(null);
      const plaene = phasen.map((p) => zeichenplan(a, p === null ? { pose, gleiten: true } : { pose, phase: p }));
      const inhalt = plaene.map((p) => bildInhalt(p)).reduce((x: Rechteck, y) => ({
        minX: Math.min(x.minX, y.minX), minY: Math.min(x.minY, y.minY), maxX: Math.max(x.maxX, y.maxX), maxY: Math.max(x.maxY, y.maxY),
      }));
      const rahmen = bildRahmen(inhalt, { massstab: Number(param.get('massstab') ?? 0.42), dichte: DICHTE });
      const d = rahmen.dichte, w = rahmen.welt;
      const spalten = Number(param.get('spalten') ?? 0);
      const g = gitter(t, spalten > 0 ? `repeat(${spalten}, minmax(0, 1fr))` : `120px repeat(${plaene.length}, minmax(0, 1fr))`);
      if (!spalten) g.append(Object.assign(document.createElement('div'), { className: 'zeilenkopf', textContent: ARTEN.find((x) => x.id === art)?.name ?? art }));
      plaene.forEach((plan, i) => {
        const canvas = r.zeichnePlan(plan, {
          breite: rahmen.breite * d, hoehe: rahmen.hoehe * d, massstab: rahmen.massstab * d,
          mitte: [(w.minX + w.maxX) / 2, (w.minY + w.maxY) / 2], bodenschatten: false, rand: 0,
        });
        const c = anzeige({ canvas, breite: rahmen.breite, hoehe: rahmen.hoehe, dichte: d, boden: bildDaten(plan, rahmen).anker });
        zelle(g, c, phasen[i] === null ? 'Gleiten' : `Phase ${phasen[i]!.toFixed(3)}`);
      });
    }
  }
}

/** Probe einer Raumansicht: Stall mit drei Boxen und ein Nest – Platzierung nur über Bodenpunkt und Maßstab. */
function raumTafel(r: DrachenRenderer): void {
  const t = tafel('Raumprobe', 'Drachen und Eier werden nur über Bodenpunkt und Maßstab gesetzt (ein Maßstab je Tiefe). Hinten kleiner, vorn größer.');
  t.classList.add('raum');
  const B = 1600, H = 900, d = DICHTE;
  const c = document.createElement('canvas');
  c.width = B * d;
  c.height = H * d;
  t.append(c);
  const ctx = c.getContext('2d')!;
  ctx.scale(d, d);
  // Hintergrund: Holzwand, Boden aus Stroh
  const wand = ctx.createLinearGradient(0, 0, 0, 560);
  wand.addColorStop(0, '#5d3b22');
  wand.addColorStop(1, '#8a5b34');
  ctx.fillStyle = wand;
  ctx.fillRect(0, 0, B, 600);
  for (let x = 0; x < B; x += 46) {
    ctx.fillStyle = x % 92 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, 0, 44, 600);
  }
  const boden = ctx.createLinearGradient(0, 560, 0, H);
  boden.addColorStop(0, '#b8925a');
  boden.addColorStop(1, '#d9b779');
  ctx.fillStyle = boden;
  ctx.fillRect(0, 560, B, H - 560);
  // Boxwände
  ctx.fillStyle = '#4a2e18';
  for (const x of [20, 540, 1060, 1580]) ctx.fillRect(x - 10, 180, 20, 450);
  ctx.fillRect(0, 170, B, 16);

  const setze = (bild: RaumBild, x: number, y: number, schatten = true): void => {
    if (schatten && bild.amBoden) {
      const [a, b] = bild.auflage;
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 1);
      g.addColorStop(0, 'rgba(40, 25, 10, 0.4)');
      g.addColorStop(1, 'rgba(40, 25, 10, 0)');
      ctx.save();
      ctx.translate(x + (a + b) / 2 - bild.boden[0], y);
      ctx.scale(Math.max(10, (b - a) * 0.62), Math.max(4, (b - a) * 0.07));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.drawImage(bild.canvas, x - bild.boden[0], y - bild.boden[1], bild.breite, bild.hoehe);
  };
  // Boxen: Fußlinie bei y = 640 (hinten), Maßstab 0,62 px je Einheit
  const hinten = 0.62;
  const boxen: [ArtId, Pose, number][] = [['glutdrache', 'fressend', 280], ['wyvern', 'schlafend', 800], ['funkendrache', 'liegend', 1320]];
  for (const [art, pose, x] of boxen) setze(r.bild(REFERENZ_AUSSEHEN[art], { pose, massstab: hinten, dichte: d }), x, 640);
  // Trog vor der ersten Box
  ctx.fillStyle = '#6b4424';
  ctx.beginPath();
  ctx.roundRect(400, 610, 130, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#c9a14a';
  ctx.fillRect(408, 606, 114, 10);
  // Vorn: Nest mit Eiern und ein liegender Lindwurm, größerer Maßstab (näher)
  const vorn = 0.95;
  ctx.fillStyle = '#7a5a2c';
  ctx.beginPath();
  ctx.ellipse(380, 830, 190, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  EIER.slice(0, 5).forEach((e, i) => setze(r.eiBild(e.ei, { massstab: vorn * 1.5, dichte: d }), 250 + i * 66, 832));
  ctx.fillStyle = 'rgba(150, 110, 50, 0.9)';
  ctx.beginPath();
  ctx.ellipse(380, 840, 190, 18, 0, 0, Math.PI);
  ctx.fill();
  setze(r.bild(REFERENZ_AUSSEHEN.lindwurm, { pose: 'liegend', massstab: vorn, dichte: d }), 1150, 860);
  setze(r.bild(REFERENZ_AUSSEHEN.himmelsdrache, { pose: 'stehend', massstab: hinten * 0.8, dichte: d }), 1250, 560, false);
}

const VARIANTE_NAME: Record<BoxtuerVariante, string> = { wach: 'wach', doesen: 'dösend', fressen: 'fressend' };

/** Boxtür-Bild über einer gezeichneten Halbtür: die Türkante liegt bei `tuerkante`, die Halsbreite ist rot markiert. */
function tuerAnzeige(bild: RaumBild, tuerUnten = 46): HTMLCanvasElement {
  const d = bild.dichte, pad = 10;
  const kante = bild.tuerkante ?? bild.boden;
  const c = document.createElement('canvas');
  c.width = Math.ceil((bild.breite + 2 * pad) * d);
  c.height = Math.ceil((pad + kante[1] + tuerUnten) * d);
  c.style.width = `${c.width / d}px`;
  const ctx = c.getContext('2d')!;
  ctx.scale(d, d);
  const ky = pad + kante[1];
  ctx.drawImage(bild.canvas, pad, pad, bild.breite, bild.hoehe);
  // Halbtür: Bretter, oben ein Abschlussbalken
  const w = c.width / d;
  ctx.fillStyle = '#7a4f2a';
  ctx.fillRect(0, ky, w, tuerUnten);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let x = 0; x < w; x += 22) ctx.fillRect(x, ky, 2, tuerUnten);
  ctx.fillStyle = '#5c3a1c';
  ctx.fillRect(0, ky - 2, w, 7);
  // Türkante und Halsbreite aus den Metadaten
  if (bild.tuerkante && bild.halsBreite !== undefined) {
    ctx.strokeStyle = '#b4232a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad + bild.auflage[0], ky + 9);
    ctx.lineTo(pad + bild.auflage[1], ky + 9);
    ctx.moveTo(pad + kante[0], ky + 4);
    ctx.lineTo(pad + kante[0], ky + 14);
    ctx.stroke();
  }
  return c;
}

function boxtuerTafel(r: DrachenRenderer, massstab: number): void {
  const t = tafel(
    'Boxtür-Pose (Stallübersicht)',
    `Hals und Kopf im Profil über der Halbtür, der Körper steckt dahinter. Maßstab ${massstab} Pixel je Welt-Einheit. Rot: Türkante (Kreuzung der Halsmitte) und Halsbreite aus den Bildmetadaten. Jungtiere mit der Türhöhe des erwachsenen Referenztiers.`,
  );
  const liste = [...ARTEN.map((a) => ({ name: a.name, aussehen: REFERENZ_AUSSEHEN[a.id], art: undefined as ArtId | undefined })), ...individuen()];
  const g = gitter(t, `190px repeat(${BOXTUER_VARIANTEN.length}, minmax(0, 1fr))`);
  g.append(document.createElement('div'));
  for (const v of BOXTUER_VARIANTEN) g.append(Object.assign(document.createElement('div'), { className: 'kopfzeile', textContent: VARIANTE_NAME[v] }));
  for (const e of liste) {
    g.append(Object.assign(document.createElement('div'), { className: 'zeilenkopf', textContent: e.name }));
    const hoehe = e.art ? tuerHoehe(REFERENZ_AUSSEHEN[e.art]) : undefined;
    for (const variante of BOXTUER_VARIANTEN) {
      const bild = r.bild(e.aussehen, { pose: 'boxtuer', variante, tuerHoehe: hoehe, massstab, dichte: DICHTE });
      zelle(g, tuerAnzeige(bild));
    }
  }
}

/** Konzeptbilder (prototypen/grafikproben/bilder) je Bauplan. */
const KONZEPTE: { name: string; art: ArtId; bilder: string[] }[] = [
  { name: 'Vierbeiner (Glutdrache)', art: 'glutdrache', bilder: [new URL('../../../prototypen/grafikproben/bilder/c-glutdrache.jpg', import.meta.url).href] },
  { name: 'Wyvern', art: 'wyvern', bilder: [new URL('../../../prototypen/grafikproben/bilder/c-wyvern.jpg', import.meta.url).href] },
  {
    name: 'Lindwurm', art: 'lindwurm',
    bilder: [new URL('../../../prototypen/grafikproben/bilder/c-lindwurm.jpg', import.meta.url).href, new URL('../../../prototypen/grafikproben/bilder/a-lindwurm.png', import.meta.url).href],
  },
  {
    name: 'Himmelsdrache', art: 'himmelsdrache',
    bilder: [new URL('../../../prototypen/grafikproben/bilder/c-himmelsdrache.jpg', import.meta.url).href, new URL('../../../prototypen/grafikproben/bilder/a-himmelsdrache.png', import.meta.url).href],
  },
];

function vergleichTafel(r: DrachenRenderer): void {
  const t = tafel('Konzept und neue Darstellung je Bauplan', 'Links die Konzeptbilder, rechts die Haltungsprofile im Renderer (stehend, liegend, schlafend; jede Spalte eingepasst).');
  const g = gitter(t, '150px 1.25fr 1.25fr 1.4fr 1fr 0.8fr');
  g.append(document.createElement('div'));
  for (const k of ['Konzept', 'Konzept (2)', 'neu: stehend', 'neu: liegend', 'neu: schlafend']) g.append(Object.assign(document.createElement('div'), { className: 'kopfzeile', textContent: k }));
  for (const k of KONZEPTE) {
    g.append(Object.assign(document.createElement('div'), { className: 'zeilenkopf', textContent: k.name }));
    for (let i = 0; i < 2; i++) {
      const url = k.bilder[i];
      const z = document.createElement('div');
      z.className = 'zelle';
      if (url) z.append(Object.assign(document.createElement('img'), { src: url, className: 'konzept', alt: k.name }));
      g.append(z);
    }
    for (const pose of ['stehend', 'liegend', 'schlafend'] as const) {
      zelle(g, anzeige(r.bild(REFERENZ_AUSSEHEN[k.art], { pose, passend: { breite: pose === 'stehend' ? 380 : 320, hoehe: 260 }, dichte: DICHTE })));
    }
  }
}

// ------------------------------------------------------------------ Start

/** Überschreibt Merkmale nach `&setze=feld:wert,…` (Zahlen als Zahl, sonst Text). */
function gesetzt(a: Aussehen): Aussehen {
  const paare = (param.get('setze') ?? '').split(',').filter(Boolean).map((x) => x.split(':') as [string, string]);
  return { ...a, ...Object.fromEntries(paare.map(([k, v]) => [k, Number.isNaN(Number(v)) ? v : Number(v)])) } as Aussehen;
}

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  if (nur) document.body.classList.add('einzeln');
  const auswahl = param.get('arten')?.split(',') ?? null;
  const referenz = ARTEN.filter((a) => !auswahl || auswahl.includes(a.id)).map((a) => ({ name: a.name, aussehen: gesetzt(REFERENZ_AUSSEHEN[a.id]) }));
  if (!nur || nur === 'posen') posenTafel(r, 'Posen der Referenzarten', referenz, Number(param.get('massstab') ?? 0.36));
  if (!nur || nur === 'individuen') posenTafel(r, 'Gezüchtete Individuen und Jungtiere', individuen(), Number(param.get('massstab') ?? 0.36));
  if (!nur || nur === 'eier') eierTafel(r);
  if (!nur || nur === 'portraets') portraetTafel(r);
  if (!nur || nur === 'animation') animationsTafel(r);
  if (!nur || nur === 'raum') raumTafel(r);
  if (!nur || nur === 'boxtuer') boxtuerTafel(r, Number(param.get('massstab') ?? 0.75));
  if (!nur || nur === 'vergleich') vergleichTafel(r);
  document.body.dataset.fertig = '1';
}

start().catch((f: unknown) => {
  const pre = document.createElement('pre');
  pre.className = 'fehler';
  pre.id = 'fehler';
  pre.textContent = f instanceof Error ? (f.stack ?? f.message) : String(f);
  document.body.prepend(pre);
  console.error(f);
});
