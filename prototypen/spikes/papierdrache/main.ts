/**
 * Spike „Papierdrache“: ein Spieldrache als Gliederfigur aus Papier.
 *
 * Fragen: Wirkt der Drache lebendig, wenn man ihn nur an den Gelenken dreht? Was bringen zusätzliche Morphs? Wie
 * sehen Schnittkante, Schatten und Klammern aus? Die Teile entstehen einmal je Drache aus dem vorhandenen Renderer,
 * bewegt wird danach nur in 2D. Die Gliederfigur liegt inzwischen in packages/darstellung (src/figur/); dieser Spike
 * ist ihre Bühne zum Ausprobieren.
 *
 * URL-Parameter (für Aufnahmen, alle optional):
 *   art=funkendrache|glutdrache|wyvern|lindwurm|himmelsdrache|asche|moos|glutfunke|<Entwurf aus entwuerfe.ts>
 *   Entwürfe ausprobieren, ohne Code zu ändern: aendern=rumpfDicke:16,halsLaenge:90 (Werte des Aussehens) sowie
 *   stand, rollung, stehend als JSON und verjuengung als Zahl (Werte des Haltungsprofils), z. B. stand={"rumpf":0.6}
 *   szene=ruhe|gehen|fluegel|fressen|schlafen|abfolge|fliegen|gleiten|still     t=1.5 (feste Zeit, hält die Uhr an)
 *   kante=keine|tinte|papier|weiss   schatten=0|1|2   klammern=0|1   atmen, stauchen, blinzeln, wackeln=0|1   takt=12|60
 *   auseinander=0…1   gelenke=1 (Drehpunkte zeigen)   grund=papier|karo|<bild-url>   boden=0.8 (Höhe der Bodenlinie)
 *   teile=<ordner> (Satz der Teile: teile/federaquarell ist voreingestellt, leer = die heutigen gemalten Teile;
 *   teile/studienblatt und teile/feldskizze nur, wenn sie mit teile_umzeichnen.py erzeugt wurden – sie liegen nicht
 *   im Repo)   zoom=1
 *   einfaerbung=papier|gemalt (Papier: Lasur über der Zeichnung, Voreinstellung; gemalt: bisheriger Farbverlauf)
 *   halsstumpf=1 (Kopf mit gemaltem Halsstumpf wie vor der Korrektur, zum Vergleich)
 *   standbild=1 (Figur als fertiges Bild über figurBild, mit Rahmen, Bodenpunkt, Auflage und Auge in Rot)
 *   reife=0…1 (Jungtier: Längen wie im Kern mit dem Wachstumsfaktor 0,35 + 0,65 · Reife)
 *   bogen=24&dauer=2.2&spalten=6 (Bildfolge als Bogen für Aufnahmen)   breite, hoehe (Größe der Bühne in Pixeln)
 * Wenn gezeichnet ist, steht data-fertig="1" am <body>.
 */
import {
  type Aussehen, type ArtId, type Individuum, REFERENZ_AUSSEHEN, berechneAussehen, erzeugeGruender, erzeugeNachkomme, erzeugeZufall,
} from '@drachen/kern';
import {
  type Bewegung, type Einfaerbung, type Morphs, type Papierfigur, type TeileQuellen,
  BEWEGUNGEN, DrachenRenderer, SCHATTEN_DEUTLICH, SCHATTEN_LEICHT, TEIL_NAMEN, figurBild, haltungVon, loese, papierfigur, skaliert, stellung, zeichneFigur,
} from '../../../packages/darstellung/src/index.ts';
import { type Entwurf, ENTWUERFE, aussehenMit, mitEntwurf } from './entwuerfe.ts';
import { mitKante } from './figur.ts';

/** Pixel je Welt-Einheit in den Teilebildern. */
const PX = 2.5;

const param = new URLSearchParams(location.search);
const zahl = (name: string, standard: number): number => (param.has(name) ? Number(param.get(name)) : standard);
const an = (name: string, standard: boolean): boolean => (param.has(name) ? param.get(name) !== '0' : standard);

// ------------------------------------------------------------------ Drachen

const gruender = (art: ArtId, seed: number, geschlecht: 'weiblich' | 'maennlich'): Individuum =>
  erzeugeGruender(art, erzeugeZufall(seed), { id: `papier-${art}-${seed}`, geschlecht });
const aussehenVon = (t: Individuum): Aussehen => berechneAussehen(t.genom, { musterSeed: t.musterSeed });

const DRACHEN: { id: string; name: string; aussehen: () => Aussehen; entwurf?: Entwurf }[] = [
  { id: 'funkendrache', name: 'Funkendrache', aussehen: () => REFERENZ_AUSSEHEN.funkendrache },
  { id: 'glutdrache', name: 'Glutdrache', aussehen: () => REFERENZ_AUSSEHEN.glutdrache },
  { id: 'wyvern', name: 'Wyvern', aussehen: () => REFERENZ_AUSSEHEN.wyvern },
  { id: 'lindwurm', name: 'Lindwurm', aussehen: () => REFERENZ_AUSSEHEN.lindwurm },
  { id: 'himmelsdrache', name: 'Himmelsdrache', aussehen: () => REFERENZ_AUSSEHEN.himmelsdrache },
  { id: 'asche', name: 'Aschherz (Glutdrache, Gründerin)', aussehen: () => aussehenVon(gruender('glutdrache', 101, 'weiblich')) },
  { id: 'moos', name: 'Moosschwinge (Wyvern, Gründerin)', aussehen: () => aussehenVon(gruender('wyvern', 303, 'weiblich')) },
  {
    id: 'glutfunke', name: 'Glutfunke (Glut × Funken)',
    aussehen: () => aussehenVon(erzeugeNachkomme(gruender('glutdrache', 101, 'weiblich'), gruender('funkendrache', 202, 'maennlich'), erzeugeZufall(606))),
  },
  ...ENTWUERFE.map((e) => ({ id: e.id, name: `Entwurf: ${e.name}`, aussehen: () => aussehenMit(REFERENZ_AUSSEHEN[e.art], e), entwurf: e })),
];

/** Entwurf aus den URL-Parametern `aendern`, `stand`, `rollung`, `stehend` (zum Ausprobieren), sonst null. */
function probeEntwurf(basis: Entwurf | undefined): Entwurf | null {
  if (!['aendern', 'stand', 'rollung', 'stehend', 'verjuengung'].some((n) => param.has(n))) return null;
  const werte: Record<string, number | string> = {};
  for (const paar of (param.get('aendern') ?? '').split(',').filter(Boolean)) {
    const [name, wert] = paar.split(':');
    if (name && wert !== undefined) werte[name] = Number.isFinite(Number(wert)) ? Number(wert) : wert;
  }
  const json = <T>(name: string): T | undefined => (param.has(name) ? (JSON.parse(param.get(name)!) as T) : undefined);
  return {
    id: 'probe', name: 'Probe', art: basis?.art ?? 'himmelsdrache', absicht: '',
    aussehen: { ...basis?.aussehen, ...(werte as Partial<Aussehen>) },
    stand: { ...basis?.stand, ...json<Entwurf['stand']>('stand') },
    rollung: { ...basis?.rollung, ...json<Entwurf['rollung']>('rollung') },
    verjuengung: param.has('verjuengung') ? zahl('verjuengung', 1) : basis?.verjuengung,
    stehend: { ...basis?.stehend, ...json<Entwurf['stehend']>('stehend') },
  };
}

/** Jungtier wie im Kern (`aussehenVon`): alle Längen mit dem Wachstumsfaktor, Hörner wachsen mit der Reife. */
function jungtier(a: Aussehen, reife: number): Aussehen {
  const s = 0.35 + 0.65 * reife;
  const l = (x: number): number => Math.round(x * s * 10) / 10;
  return {
    ...a,
    rumpfLaenge: l(a.rumpfLaenge), rumpfDicke: l(a.rumpfDicke), beinHoehe: l(a.beinHoehe), halsLaenge: l(a.halsLaenge),
    halsDicke: l(a.halsDicke), kopfLaenge: l(a.kopfLaenge), kopfHoehe: l(a.kopfHoehe), schwanzLaenge: l(a.schwanzLaenge),
    schwanzDicke: l(a.schwanzDicke), hornLaenge: l(a.hornLaenge * reife), hornBreite: l(a.hornBreite),
    rueckenGroesse: l(a.rueckenGroesse), spitzenGroesse: l(a.spitzenGroesse),
  };
}

// ------------------------------------------------------------------ Zustand

type Kante = 'keine' | 'tinte' | 'papier' | 'weiss';
const zustand = {
  art: param.get('art') ?? 'funkendrache',
  szene: (param.get('szene') ?? 'abfolge') as Bewegung,
  kante: (param.get('kante') ?? 'keine') as Kante,
  schatten: zahl('schatten', 1),
  klammern: an('klammern', false),
  morphs: { atmen: an('atmen', true), stauchen: an('stauchen', true), blinzeln: an('blinzeln', true) } as Morphs,
  wackeln: an('wackeln', false),
  takt: zahl('takt', 60),
  auseinander: zahl('auseinander', 0),
  gelenke: an('gelenke', false),
  grund: param.get('grund') ?? 'papier',
  boden: zahl('boden', 0.82),
  // Voreinstellung ist die gewählte Optik: Teile als Federzeichnung (5c), Farbe als Lasur darüber
  teile: param.get('teile') ?? 'teile/federaquarell',
  einfaerbung: (param.get('einfaerbung') ?? 'papier') as Einfaerbung,
  zoom: zahl('zoom', 1),
};
const FEST = param.has('t') ? Number(param.get('t')) : null;
const BREITE = zahl('breite', 1200), HOEHE = zahl('hoehe', 675);

// ------------------------------------------------------------------ Renderer und Figuren

const rendererJe = new Map<string, Promise<DrachenRenderer>>();
function renderer(satz: string): Promise<DrachenRenderer> {
  let r = rendererJe.get(satz);
  if (!r) {
    const quellen: TeileQuellen = {};
    if (satz) for (const n of TEIL_NAMEN) if (n !== 'ei') quellen[n] = `./${satz}/${n}.png`;
    r = DrachenRenderer.erzeugen(quellen);
    rendererJe.set(satz, r);
  }
  return r;
}

interface Gezeichnet {
  figur: Papierfigur;
  /** Zeit für das einmalige Zeichnen und Schneiden der Teile (Millisekunden). */
  bauzeit: number;
  /** Je Teil und Kantenart das Bild samt Versatz. */
  bilder: Map<Kante, { bild: HTMLCanvasElement; versatz: number }[]>;
  kopfZu: Map<Kante, { bild: HTMLCanvasElement; versatz: number }>;
}
const figuren = new Map<string, Gezeichnet>();
async function figur(): Promise<Gezeichnet> {
  // Fliegen und Gleiten brauchen die Flugfigur, alles andere die Standfigur
  const haltung = haltungVon(zustand.szene);
  const schluessel = `${zustand.art}|${zustand.teile}|${zustand.einfaerbung}|${haltung}`;
  let g = figuren.get(schluessel);
  if (!g) {
    const d = DRACHEN.find((x) => x.id === zustand.art) ?? DRACHEN[0]!;
    const probe = probeEntwurf(d.entwurf);
    const erwachsen = probe ? { ...d.aussehen(), ...probe.aussehen } : d.aussehen();
    const a = param.has('reife') ? jungtier(erwachsen, Math.max(0, Math.min(1, zahl('reife', 1)))) : erwachsen;
    const r = await renderer(zustand.teile);
    const beginn = performance.now();
    const f = mitEntwurf(a, probe ?? d.entwurf, () => papierfigur(r, a, { aufloesung: PX, haltung, halsstumpf: an('halsstumpf', false), einfaerbung: zustand.einfaerbung }));
    g = { figur: f, bauzeit: performance.now() - beginn, bilder: new Map(), kopfZu: new Map() };
    figuren.set(schluessel, g);
  }
  if (!g.bilder.has(zustand.kante)) {
    const rand = (b: HTMLCanvasElement): { bild: HTMLCanvasElement; versatz: number } =>
      zustand.kante === 'papier' ? mitKante(b, 1.3, '#cdbb97')
        : zustand.kante === 'tinte' ? mitKante(b, 1.0, '#4b3621')
        : zustand.kante === 'weiss' ? mitKante(b, 4.5, '#fffdf6') : { bild: b, versatz: 0 };
    g.bilder.set(zustand.kante, g.figur.bilder.map((t) => rand(t.bild)));
    g.kopfZu.set(zustand.kante, rand(g.figur.kopfZu));
  }
  return g;
}

// ------------------------------------------------------------------ Bühne

const grundBilder = new Map<string, HTMLImageElement | null>();
function grundBild(url: string): HTMLImageElement | null {
  if (!grundBilder.has(url)) {
    grundBilder.set(url, null);
    const b = new Image();
    b.onload = () => grundBilder.set(url, b);
    b.src = url;
  }
  return grundBilder.get(url) ?? null;
}

/** Höhe der Bodenlinie: bei gemalten Hintergründen steht der Drache etwas weiter oben im Stroh. */
const bodenAnteil = (): number => (param.has('boden') || zustand.grund === 'papier' || zustand.grund === 'karo' ? zustand.boden : 0.8);

function buehne(ctx: CanvasRenderingContext2D, b: number, h: number, laufweg: number): void {
  const boden = h * bodenAnteil();
  if (zustand.grund === 'karo') {
    for (let y = 0; y < h; y += 24) for (let x = 0; x < b; x += 24) {
      ctx.fillStyle = (x / 24 + y / 24) % 2 ? '#d9d2c2' : '#e6e0d2';
      ctx.fillRect(x, y, 24, 24);
    }
    return;
  }
  if (zustand.grund !== 'papier') {
    const bild = grundBild(zustand.grund);
    if (bild) {
      const s = Math.max(b / bild.width, h / bild.height);
      ctx.drawImage(bild, (b - bild.width * s) / 2, (h - bild.height * s) / 2, bild.width * s, bild.height * s);
      return;
    }
  }
  // schlichte Papierbühne: Prospekt und Bodenstreifen
  const himmel = ctx.createLinearGradient(0, 0, 0, boden);
  himmel.addColorStop(0, '#efe5cc');
  himmel.addColorStop(1, '#e6d9b8');
  ctx.fillStyle = himmel;
  ctx.fillRect(0, 0, b, boden);
  const grund = ctx.createLinearGradient(0, boden, 0, h);
  grund.addColorStop(0, '#cdb98c');
  grund.addColorStop(1, '#dccba3');
  ctx.fillStyle = grund;
  ctx.fillRect(0, boden, b, h - boden);
  ctx.strokeStyle = 'rgba(96, 70, 40, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, boden);
  ctx.lineTo(b, boden);
  ctx.stroke();
  // Strichmarken am Boden: wandern beim Gehen nach hinten
  ctx.strokeStyle = 'rgba(96, 70, 40, 0.28)';
  const abstand = 90;
  for (let x = -abstand - (((laufweg % abstand) + abstand) % abstand); x < b + abstand; x += abstand) {
    ctx.beginPath();
    ctx.moveTo(x + 30, boden + 14);
    ctx.lineTo(x, boden + 46);
    ctx.stroke();
  }
}

/** Zeichnet die Figur zur Zeit t in das Rechteck (0, 0, b, h) des Kontexts. */
function zeichne(ctx: CanvasRenderingContext2D, g: Gezeichnet, t: number, b: number, h: number): void {
  const f = g.figur.glieder, bb = f.geo.bbox;
  const zeit = zustand.takt < 60 ? Math.floor(t * zustand.takt) / zustand.takt : t;
  const takt = Math.floor(t * Math.min(zustand.takt, 12));
  const p = stellung(f, zustand.szene, zeit, zustand.morphs);
  const l = loese(f, p, { wackeln: zustand.wackeln ? 0.007 : 0, takt });

  const schrittweite = zustand.szene === 'gehen' ? 1 : 0;
  // Maßstab: der stehende Drache füllt gut zwei Drittel der Breite bzw. der Höhe über dem Boden
  const boden = h * bodenAnteil();
  const z = Math.min((b * 0.72) / (bb.maxX - bb.minX), (boden * 0.86) / Math.max(bb.maxY, bb.maxY - bb.minY)) * zustand.zoom;
  const mx = (bb.minX + bb.maxX) / 2;

  buehne(ctx, b, h, schrittweite * zeit * 150);

  // Bodenschatten unter dem Rumpf
  if (zustand.grund !== 'karo') {
    const breit = (bb.maxX - bb.minX) * z * 0.36;
    ctx.save();
    ctx.translate(b / 2 + p.dx * z, boden + 6);
    ctx.scale(1, 0.12);
    const s = ctx.createRadialGradient(0, 0, breit * 0.2, 0, 0, breit);
    s.addColorStop(0, 'rgba(60, 40, 15, 0.32)');
    s.addColorStop(1, 'rgba(60, 40, 15, 0)');
    ctx.fillStyle = s;
    ctx.beginPath();
    ctx.arc(0, 0, breit, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (an('standbild', false)) {
    // Prüfbild für den Einbau in Räume: die Figur als fertiges Bild (figurBild), gesetzt allein über seinen Bodenpunkt
    const bild = figurBild(g.figur, l, { massstab: z, dichte: devicePixelRatio, klammern: zustand.klammern });
    const x0 = b / 2 - bild.boden[0], y0 = boden - bild.boden[1];
    ctx.drawImage(bild.canvas, x0, y0, bild.breite, bild.hoehe);
    ctx.strokeStyle = '#d0202a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x0, y0, bild.breite, bild.hoehe);
    ctx.beginPath();
    ctx.moveTo(x0 + bild.auflage[0], boden);
    ctx.lineTo(x0 + bild.auflage[1], boden);
    ctx.stroke();
    ctx.fillStyle = '#d0202a';
    for (const q of [bild.boden, ...(bild.auge ? [bild.auge] : [])]) ctx.fillRect(x0 + q[0] - 4, y0 + q[1] - 4, 8, 8);
    return;
  }
  const kanten = zustand.kante === 'keine' ? null : g.bilder.get(zustand.kante)!;
  zeichneFigur(ctx, g.figur, l, {
    abbildung: [z, 0, 0, -z, b / 2 - mx * z, boden],
    schatten: zustand.schatten === 0 ? null : skaliert(zustand.schatten === 1 ? SCHATTEN_LEICHT : SCHATTEN_DEUTLICH, devicePixelRatio),
    klammern: zustand.klammern, auseinander: zustand.auseinander, gelenke: zustand.gelenke,
    teilbild: kanten ? (i, augenZu) => (augenZu ? g.kopfZu.get(zustand.kante)! : kanten[i]!) : undefined,
  });
}

// ------------------------------------------------------------------ Seite

const canvas = document.getElementById('buehne') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const status = document.getElementById('status')!;

function groesse(b: number, h: number): void {
  canvas.width = Math.round(b * devicePixelRatio);
  canvas.height = Math.round(h * devicePixelRatio);
  canvas.style.width = `${b}px`;
  canvas.style.height = `${h}px`;
}

async function einmal(t: number): Promise<void> {
  const g = await figur();
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  ctx.clearRect(0, 0, BREITE, HOEHE);
  zeichne(ctx, g, t, BREITE, HOEHE);
  const glieder = g.figur.glieder, fest = glieder.anhang.length;
  status.textContent = `${glieder.teile.length - fest} bewegliche Papierteile${fest > 0 ? ` (dazu ${fest} aufgeklebte Stücke Rückenkamm)` : ''} · `
    + `${glieder.teile.filter((x) => x.klammer > 0).length} Gelenke · Bewegung in 2D, die Teile wurden einmal gezeichnet (${Math.round(g.bauzeit)} ms)`;
}

/** Bildfolge als Bogen: `anzahl` Bilder über `dauer` Sekunden, für Aufnahmen. */
async function bogen(anzahl: number, dauer: number, spalten: number): Promise<void> {
  const g = await figur();
  const zeilen = Math.ceil(anzahl / spalten);
  groesse(BREITE * spalten, HOEHE * zeilen);
  for (let i = 0; i < anzahl; i++) {
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, (i % spalten) * BREITE * devicePixelRatio, Math.floor(i / spalten) * HOEHE * devicePixelRatio);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, BREITE, HOEHE);
    ctx.clip();
    zeichne(ctx, g, zahl('von', 0) + (i / anzahl) * dauer, BREITE, HOEHE);
    ctx.restore();
  }
}

function schalter(): void {
  const wahl = <T extends string>(id: string, werte: { id: T; name: string }[], aktuell: T, setze: (w: T) => void): void => {
    const s = document.getElementById(id) as HTMLSelectElement;
    s.innerHTML = werte.map((w) => `<option value="${w.id}"${w.id === aktuell ? ' selected' : ''}>${w.name}</option>`).join('');
    s.onchange = () => setze(s.value as T);
  };
  const haken = (id: string, aktuell: boolean, setze: (w: boolean) => void): void => {
    const c = document.getElementById(id) as HTMLInputElement;
    c.checked = aktuell;
    c.onchange = () => setze(c.checked);
  };
  wahl('art', DRACHEN, zustand.art, (w) => (zustand.art = w));
  wahl('szene', BEWEGUNGEN, zustand.szene, (w) => { zustand.szene = w; start = performance.now(); });
  wahl('kante', [
    { id: 'keine', name: 'keine' }, { id: 'tinte', name: 'feine Tuschelinie' }, { id: 'papier', name: 'schmal, papierfarben' },
    { id: 'weiss', name: 'breit, weiß' },
  ], zustand.kante, (w) => (zustand.kante = w as Kante));
  wahl('schatten', [{ id: '0', name: 'aus' }, { id: '1', name: 'leicht' }, { id: '2', name: 'deutlich' }], String(zustand.schatten), (w) => (zustand.schatten = Number(w)));
  wahl('takt', [{ id: '60', name: 'flüssig' }, { id: '12', name: '12 Bilder je Sekunde (Legetrick)' }], String(zustand.takt), (w) => (zustand.takt = Number(w)));
  wahl('grund', [
    { id: 'papier', name: 'schlichte Papierbühne' }, { id: './grund/box-federaquarell.webp', name: 'Box in kolorierter Federzeichnung (5c, gewählt)' },
    { id: './grund/box-studienblatt.webp', name: 'Box in Federzeichnung (5a)' }, { id: './grund/box-feldskizze.webp', name: 'Box in Aquarell (5b)' },
    { id: 'karo', name: 'ohne' },
  ], zustand.grund, (w) => (zustand.grund = w));
  wahl('teile', [
    { id: 'teile/federaquarell', name: 'Federzeichnung (5c, umgezeichnet)' }, { id: '', name: 'heutige Teile (gemalt)' },
  ], zustand.teile, (w) => (zustand.teile = w));
  wahl('einfaerbung', [
    { id: 'papier', name: 'Papier: Lasur über der Zeichnung' }, { id: 'gemalt', name: 'gemalt: Farbverlauf, weich schattiert (bisher)' },
  ], zustand.einfaerbung, (w) => (zustand.einfaerbung = w as Einfaerbung));
  haken('klammern', zustand.klammern, (w) => (zustand.klammern = w));
  haken('atmen', zustand.morphs.atmen, (w) => (zustand.morphs.atmen = w));
  haken('stauchen', zustand.morphs.stauchen, (w) => (zustand.morphs.stauchen = w));
  haken('blinzeln', zustand.morphs.blinzeln, (w) => (zustand.morphs.blinzeln = w));
  haken('wackeln', zustand.wackeln, (w) => (zustand.wackeln = w));
  haken('gelenke', zustand.gelenke, (w) => (zustand.gelenke = w));
  const r = document.getElementById('auseinander') as HTMLInputElement;
  r.value = String(zustand.auseinander);
  r.oninput = () => (zustand.auseinander = Number(r.value));
}

let start = performance.now();
async function schleife(): Promise<void> {
  try {
    await einmal((performance.now() - start) / 1000);
  } catch (fehler) {
    status.textContent = `Fehler: ${String(fehler)}`;
    console.error(fehler);
  }
  requestAnimationFrame(() => void schleife());
}

async function los(): Promise<void> {
  if (param.has('nackt')) document.body.classList.add('nackt');
  if (param.has('bogen')) {
    document.body.classList.add('nackt');
    if (zustand.grund !== 'papier' && zustand.grund !== 'karo') {
      await new Promise<void>((ok) => { const b = new Image(); b.onload = () => { grundBilder.set(zustand.grund, b); ok(); }; b.onerror = () => ok(); b.src = zustand.grund; });
    }
    await bogen(zahl('bogen', 24), zahl('dauer', 2), zahl('spalten', 6));
    document.body.dataset.fertig = '1';
    return;
  }
  groesse(BREITE, HOEHE);
  schalter();
  if (FEST !== null) {
    if (zustand.grund !== 'papier' && zustand.grund !== 'karo') {
      await new Promise<void>((ok) => { const b = new Image(); b.onload = () => { grundBilder.set(zustand.grund, b); ok(); }; b.onerror = () => ok(); b.src = zustand.grund; });
    }
    await einmal(FEST);
    document.body.dataset.fertig = '1';
    return;
  }
  void schleife();
}

los().catch((fehler) => {
  status.textContent = `Fehler: ${String(fehler)}`;
  console.error(fehler);
  document.body.dataset.fertig = 'fehler';
});
