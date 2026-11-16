/**
 * Demo „Bänderkampf“: Bewegungen der Figur für das Kampf-Minispiel (ADR 0028), zur Abnahme durch den Auftraggeber.
 * URL-Parameter:
 * - `?nur=ansagen` – je Bauplan Grundstellung und die vier Ansagen, farbig, als Silhouette und gespiegelt klein
 * - `?nur=fein` – je Bauplan die vier feinen Zeichen (über der Grundstellung und kombiniert mit einer Ansage)
 * - `?nur=ablauf&art=glutdrache` – alle Ausführungen als Bildfolge (`&bilder=8`)
 * - `?nur=baender` – Bänder beider Seiten, ein abreißendes Band, alle ab
 * - `?nur=paar&links=funkendrache&rechts=lindwurm` – zwei Drachen gegenüber, jede Paarung der Kommandos
 * - `?nur=leistung` – Zeit je Bild (Lösen und Zeichnen zweier Figuren) für Gehen ohne Bänder und für Kampfbewegungen
 *   mit Bändern und feinen Zeichen; Ergebnis in `data-leistung`
 * - `&massstab=0.78` – CSS-Pixel je Welt-Einheit (Standard: ein Glutdrache ist etwa 250 px hoch); `&arten=…`
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import { type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import {
  BAND_ORTE, type BandOrt, type BandSeite, DrachenRenderer, KAMPF_AUSFUEHRUNGEN, KAMPF_BEWEGUNG, KAMPF_FEINE_ZEICHEN, KAMPF_KOMMANDOS,
  KAMPF_ZEICHEN, type KampfBewegung, type KampfFeinZeichen, type KampfKommando, type KampfSchritt, type KampfZeichen, type Loesung,
  type Papierfigur, type Rechteck, type Stellung, SCHATTEN_LEICHT, figurGrenzen, kampfFolge, kampfPaar, kampfStellung,
  loese, papierfigur, skaliert, stellung, weltAbbildung, zeichneFigur,
} from '../src/index.ts';

const param = new URLSearchParams(location.search);
const nur = param.get('nur') ?? 'ansagen';
const inhalt = document.getElementById('inhalt')!;
const D = 2;
const M = Number(param.get('massstab') ?? 0.78);

const ARTEN: { id: ArtId; name: string }[] = [
  { id: 'funkendrache', name: 'Funkendrache (Vierbeiner)' },
  { id: 'glutdrache', name: 'Glutdrache (Vierbeiner)' },
  { id: 'wyvern', name: 'Wyvern' },
  { id: 'lindwurm', name: 'Lindwurm (Schlangenleib)' },
  { id: 'himmelsdrache', name: 'Himmelsdrache (Referenzform)' },
];
const arten = param.get('arten')?.split(',') ?? ARTEN.map((a) => a.id);

const ZEICHEN_NAME: Record<KampfZeichen, string> = { ducken: 'duckt sich', zurueckweichen: 'weicht zurück', schweifHeben: 'hebt den Schweif', luftholen: 'holt Luft' };
const FEIN_NAME: Record<KampfFeinZeichen, string> = {
  krallen: 'Krallen graben', schuppen: 'Schuppen sträuben sich', schweifspitze: 'Schweifspitze zuckt', nuestern: 'Nüstern glühen',
};
/** Nur für die Vorschau: Ansage und feines Zeichen je Kommando und wer gewinnt (wie im Kern, Zweig kampf-kern). */
const ZEICHEN_VON: Record<KampfKommando, KampfZeichen> = { vorstoss: 'ducken', abwehr: 'zurueckweichen', ausweichen: 'schweifHeben', odem: 'luftholen' };
const FEIN_VON: Record<KampfKommando, KampfFeinZeichen> = { vorstoss: 'krallen', abwehr: 'schuppen', ausweichen: 'schweifspitze', odem: 'nuestern' };
const SCHLAEGT: Record<KampfKommando, KampfKommando> = { ausweichen: 'vorstoss', vorstoss: 'abwehr', abwehr: 'odem', odem: 'ausweichen' };

function abschnitt(titel: string, stufe: 'h2' | 'h3' = 'h2'): void {
  const h = document.createElement(stufe);
  h.textContent = titel;
  inhalt.append(h);
}
function reihe(): HTMLElement {
  const r = document.createElement('div');
  r.className = 'reihe';
  inhalt.append(r);
  return r;
}
function feld(eltern: HTMLElement, titel: string, c: HTMLCanvasElement, ring = false): void {
  const f = document.createElement('div');
  f.className = ring ? 'feld ring' : 'feld';
  f.append(c);
  const p = document.createElement('p');
  p.textContent = titel;
  f.append(p);
  eltern.append(f);
}

const FIGUREN = new Map<string, Papierfigur>();
function figurVon(r: DrachenRenderer, art: ArtId): Papierfigur {
  let f = FIGUREN.get(art);
  if (!f) {
    f = papierfigur(r, REFERENZ_AUSSEHEN[art], { aufloesung: M * D * 1.1 });
    FIGUREN.set(art, f);
  }
  return f;
}

const vereinige = (a: Rechteck, b: Rechteck): Rechteck => ({
  minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY),
});

interface BildOptionen {
  grenzen: Rechteck;
  massstab?: number;
  silhouette?: boolean;
  gespiegelt?: boolean;
  baender?: BandSeite | null;
}

/** Eine Figur in einer Stellung, im Ausschnitt `grenzen` (Welt), mit Bodenlinie. */
function bild(f: Papierfigur, l: Loesung, o: BildOptionen): HTMLCanvasElement {
  const m = (o.massstab ?? M) * D, rand = 6 * D, g = o.grenzen;
  const c = document.createElement('canvas');
  c.width = Math.ceil((g.maxX - g.minX) * m + 2 * rand);
  c.height = Math.ceil((g.maxY - Math.min(0, g.minY)) * m + 2 * rand);
  c.style.width = `${c.width / D}px`;
  const ctx = c.getContext('2d')!;
  const boden = c.height - rand + Math.min(0, g.minY) * m;
  const V = o.gespiegelt
    ? weltAbbildung(m, [rand + (g.maxX - g.minX) * m, boden], g.minX, true)
    : weltAbbildung(m, [rand, boden], g.minX);
  if (!o.silhouette) {
    ctx.strokeStyle = 'rgba(120, 90, 50, 0.4)';
    ctx.lineWidth = D;
    ctx.beginPath();
    ctx.moveTo(0, boden);
    ctx.lineTo(c.width, boden);
    ctx.stroke();
  }
  zeichneFigur(ctx, f, l, { abbildung: V, schatten: o.silhouette ? null : skaliert(SCHATTEN_LEICHT, D), baender: o.silhouette ? null : o.baender ?? 'eigen' });
  if (o.silhouette) {
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, c.width, c.height);
  }
  return c;
}

const grenzenVon = (f: Papierfigur, ls: readonly Loesung[]): Rechteck => figurGrenzen(f, ls);

// ------------------------------------------------------------------ Bögen

function ansagen(r: DrachenRenderer): void {
  for (const art of ARTEN.filter((a) => arten.includes(a.id))) {
    const f = figurVon(r, art.id), g = f.glieder;
    abschnitt(art.name);
    const stellungen: [string, Stellung][] = [
      ['Grundstellung', kampfStellung(g, 'kampfstand', 2)],
      ...KAMPF_ZEICHEN.map((z): [string, Stellung] => [ZEICHEN_NAME[z], kampfStellung(g, z, 2)]),
    ];
    const ls = stellungen.map(([, p]) => loese(g, p));
    const gr = grenzenVon(f, ls);
    const farbig = reihe(), schwarz = reihe(), klein = reihe();
    const masken: HTMLCanvasElement[] = [];
    stellungen.forEach(([name], i) => {
      feld(farbig, name, bild(f, ls[i]!, { grenzen: gr }));
      const sil = bild(f, ls[i]!, { grenzen: gr, silhouette: true });
      masken.push(sil);
      feld(schwarz, `${name} (Silhouette)`, sil);
      feld(klein, `${name} (gespiegelt, 60 %)`, bild(f, ls[i]!, { grenzen: gr, silhouette: true, gespiegelt: true, massstab: M * 0.6 }));
    });
    aehnlichkeit(stellungen.map(([n]) => n), masken);
  }
}

/**
 * Überdeckung je Paar von Silhouetten (Schnitt durch Vereinigung, gleicher Ausschnitt und Bodenpunkt): 1 = gleich.
 * Was über 0,8 liegt, unterscheidet sich nur in Einzelheiten.
 */
function aehnlichkeit(namen: string[], masken: HTMLCanvasElement[]): void {
  const daten = masken.map((c) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data);
  const tabelle = document.createElement('table');
  tabelle.style.cssText = 'border-collapse: collapse; font-size: 13px; margin: 4px 0 12px;';
  const zeile = (zellen: string[], kopf = false): void => {
    const tr = document.createElement('tr');
    for (const z of zellen) {
      const td = document.createElement(kopf ? 'th' : 'td');
      td.textContent = z;
      td.style.cssText = 'padding: 2px 8px; border: 1px solid #d8ccb8; text-align: right;';
      const wert = Number(z.replace(',', '.'));
      if (!kopf && Number.isFinite(wert) && wert > 0.8) td.style.background = '#f3c1a8';
      tr.append(td);
    }
    tabelle.append(tr);
  };
  zeile(['Überdeckung', ...namen], true);
  namen.forEach((n, i) => {
    const werte = namen.map((_, j) => {
      if (i === j) return '–';
      const a = daten[i]!, b = daten[j]!;
      let schnitt = 0, verein = 0;
      for (let k = 3; k < a.length; k += 4) {
        const x = a[k]! > 128, y = b[k]! > 128;
        if (x && y) schnitt++;
        if (x || y) verein++;
      }
      return (schnitt / Math.max(1, verein)).toFixed(2).replace('.', ',');
    });
    zeile([n, ...werte]);
  });
  inhalt.append(tabelle);
}

function fein(r: DrachenRenderer): void {
  for (const art of ARTEN.filter((a) => arten.includes(a.id))) {
    const f = figurVon(r, art.id), g = f.glieder;
    abschnitt(art.name);
    // je Zeichen der Zeitpunkt, an dem es deutlich ist (Zucken: mitten im Schlag)
    const t = (z: KampfFeinZeichen): number => (z === 'schweifspitze' ? 2.44 : 2.2);
    const roh: [string, Stellung][] = [['ohne Zeichen', kampfStellung(g, 'kampfstand', 2.2)]];
    for (const z of KAMPF_FEINE_ZEICHEN) roh.push([FEIN_NAME[z], kampfStellung(g, 'kampfstand', t(z), { fein: z })]);
    roh.push(['Schweifspitze, Gegenschlag', kampfStellung(g, 'kampfstand', 2.52, { fein: 'schweifspitze' })]);
    const ls = roh.map(([, p]) => loese(g, p));
    const gr = grenzenVon(f, ls);
    const a = reihe(), b = reihe();
    roh.forEach(([name], i) => feld(a, name, bild(f, ls[i]!, { grenzen: gr })));
    roh.forEach(([name], i) => feld(b, `${name} (doppelt)`, bild(f, ls[i]!, { grenzen: gr, massstab: M * 2 })));
    abschnitt('Finte: Ansage mit fremdem feinem Zeichen', 'h3');
    const c = reihe();
    const finten: [KampfZeichen, KampfFeinZeichen][] = [['ducken', 'schuppen'], ['zurueckweichen', 'krallen'], ['schweifHeben', 'nuestern'], ['luftholen', 'schweifspitze']];
    const fl = finten.map(([z, fz]) => loese(g, kampfStellung(g, z, fz === 'schweifspitze' ? 2.44 : 2.2, { fein: fz })));
    const fg = grenzenVon(f, fl);
    finten.forEach(([z, fz], i) => feld(c, `${ZEICHEN_NAME[z]} + ${FEIN_NAME[fz]}`, bild(f, fl[i]!, { grenzen: fg })));
  }
}

function ablauf(r: DrachenRenderer, art: ArtId): void {
  const f = figurVon(r, art), g = f.glieder, n = Number(param.get('bilder') ?? 8);
  abschnitt(`${ARTEN.find((a) => a.id === art)?.name ?? art}: Ausführungen`);
  for (const b of KAMPF_AUSFUEHRUNGEN) {
    const def = KAMPF_BEWEGUNG[b];
    const dauer = def.dauer + (def.bleibt ? 0.4 : 0);
    const zeiten = Array.from({ length: n }, (_, i) => (dauer * i) / (n - 1));
    if (!zeiten.some((t) => Math.abs(t - def.hoehepunkt) < 0.02)) zeiten.splice(zeiten.findIndex((t) => t > def.hoehepunkt), 0, def.hoehepunkt);
    const ls = zeiten.map((t) => loese(g, kampfStellung(g, b, t)));
    const gr = grenzenVon(f, ls);
    abschnitt(`${def.name} (Höhepunkt ${def.hoehepunkt.toFixed(2)} s)`, 'h3');
    const rr = reihe();
    zeiten.forEach((t, i) => feld(rr, `${t.toFixed(2)} s${Math.abs(t - def.hoehepunkt) < 0.02 ? ' ★' : ''}`, bild(f, ls[i]!, { grenzen: gr, massstab: M * 0.7 })));
  }
}

function baender(r: DrachenRenderer): void {
  for (const art of ARTEN.filter((a) => arten.includes(a.id))) {
    const f = figurVon(r, art.id), g = f.glieder;
    abschnitt(art.name);
    const mit = (band: Partial<Record<BandOrt, number>>, t = 2): Loesung => {
      const p = kampfStellung(g, 'kampfstand', t);
      for (const o of BAND_ORTE) p.band[o] = band[o] ?? 0;
      return loese(g, p);
    };
    const faelle: [string, Loesung, BandSeite, boolean][] = [
      ['eigene Seite', mit({}), 'eigen', false],
      ['gegnerische Seite (gespiegelt)', mit({}), 'gegner', true],
      ['Halsband reißt: 0,15 s', mit({ hals: 0.15 }), 'eigen', false],
      ['0,45 s', mit({ hals: 0.45 }), 'eigen', false],
      ['0,8 s', mit({ hals: 0.8 }), 'eigen', false],
      ['1,25 s', mit({ hals: 1.25 }), 'eigen', false],
      ['Flanke und Schweif ab', mit({ flanke: 9, schweif: 9 }), 'gegner', false],
      ['getroffen, Schweifband reißt', loese(g, kampfFolge(g, [{ bewegung: 'getroffen', ab: 0 }], 0.3, { abriss: { schweif: 0 } })), 'eigen', false],
    ];
    const gr = grenzenVon(f, faelle.map((x) => x[1]));
    const rr = reihe();
    for (const [name, l, seite, gesp] of faelle) feld(rr, name, bild(f, l, { grenzen: gr, baender: seite, gespiegelt: gesp }));
  }
}

/** Zwei Drachen im Ring: links bei x = 0, rechts gespiegelt bei x = abstand. */
function ring(links: Papierfigur, rechts: Papierfigur, abstand: number, pl: Stellung, pr: Stellung, massstab: number, gr: Rechteck): HTMLCanvasElement {
  const m = massstab * D, rand = 6 * D;
  const c = document.createElement('canvas');
  c.width = Math.ceil((gr.maxX - gr.minX) * m + 2 * rand);
  c.height = Math.ceil((gr.maxY - Math.min(0, gr.minY)) * m + 2 * rand);
  c.style.width = `${c.width / D}px`;
  const ctx = c.getContext('2d')!;
  const boden = c.height - rand + Math.min(0, gr.minY) * m;
  ctx.strokeStyle = 'rgba(120, 90, 50, 0.45)';
  ctx.lineWidth = D;
  ctx.beginPath();
  ctx.moveTo(0, boden);
  ctx.lineTo(c.width, boden);
  ctx.stroke();
  const x0 = rand - gr.minX * m;
  const schatten = skaliert(SCHATTEN_LEICHT, D);
  zeichneFigur(ctx, links, loese(links.glieder, pl), { abbildung: weltAbbildung(m, [x0, boden]), schatten, baender: 'eigen' });
  zeichneFigur(ctx, rechts, loese(rechts.glieder, pr), { abbildung: weltAbbildung(m, [x0 + abstand * m, boden], 0, true), schatten, baender: 'gegner' });
  return c;
}

/** Ablauf eines Gangs je Seite: Ansage, Ausführung (Ausweichen mit Schweifhieb, wenn es gewinnt), Getroffen beim Verlierer. */
function gang(eigen: KampfKommando, gegner: KampfKommando, gewinnt: boolean | null, start: number): { schritte: KampfSchritt[]; treffer: number | null } {
  const schritte: KampfSchritt[] = [{ bewegung: ZEICHEN_VON[eigen], ab: 0, fein: FEIN_VON[eigen] }, { bewegung: eigen, ab: start }];
  let treffer: number | null = null;
  if (gewinnt === true && eigen === 'ausweichen') schritte.push({ bewegung: 'schweifhieb', ab: start + 0.55 });
  if (gewinnt === false) {
    const sieger: KampfBewegung = gegner === 'ausweichen' ? 'schweifhieb' : gegner;
    treffer = start + (gegner === 'ausweichen' ? 0.55 : 0) + KAMPF_BEWEGUNG[sieger].hoehepunkt;
    schritte.push({ bewegung: 'getroffen', ab: treffer });
  }
  return { schritte, treffer };
}

function paar(r: DrachenRenderer): void {
  const la = (param.get('links') ?? 'funkendrache') as ArtId, ra = (param.get('rechts') ?? 'lindwurm') as ArtId;
  const L = figurVon(r, la), R = figurVon(r, ra);
  const p = kampfPaar(L.glieder, R.glieder);
  abschnitt(`${la} (links, Bänder blau) gegen ${ra} (rechts, rot): Abstand ${p.abstand.toFixed(0)}, Lücke ${p.luecke.toFixed(0)}, Weite ${p.weite.map((w) => w.toFixed(0)).join(' / ')}`);
  const start = 1.2;
  const massstab = M * 0.55;
  for (const a of KAMPF_KOMMANDOS) {
    for (const b of KAMPF_KOMMANDOS) {
      const linksGewinnt = SCHLAEGT[a] === b ? true : SCHLAEGT[b] === a ? false : null;
      const gl = gang(a, b, linksGewinnt, start), gr = gang(b, a, linksGewinnt === null ? null : !linksGewinnt, start);
      const treffer = gl.treffer ?? gr.treffer;
      const abriss = (t: number | null): Partial<Record<BandOrt, number>> => (t === null ? {} : { hals: t });
      const zeiten = [0.9, start + 0.3, treffer ?? start + 0.6, (treffer ?? start + 0.6) + 0.45, start + 2.2];
      const stl = (t: number): [Stellung, Stellung] => [
        kampfFolge(L.glieder, gl.schritte, t, { weite: p.weite[0], abriss: abriss(gl.treffer) }),
        kampfFolge(R.glieder, gr.schritte, t, { weite: p.weite[1], abriss: abriss(gr.treffer) }),
      ];
      // gemeinsamer Ausschnitt: beide Figuren über alle Bilder
      let g: Rechteck | null = null;
      for (const t of zeiten) {
        const [sl, sr] = stl(t);
        const gl1 = figurGrenzen(L, [loese(L.glieder, sl)]);
        const gr1 = figurGrenzen(R, [loese(R.glieder, sr)]);
        const rechtsWelt: Rechteck = { minX: p.abstand - gr1.maxX, maxX: p.abstand - gr1.minX, minY: gr1.minY, maxY: gr1.maxY };
        g = vereinige(g ?? gl1, vereinige(gl1, rechtsWelt));
      }
      const ergebnis = linksGewinnt === null ? 'Wertevergleich' : linksGewinnt ? 'links gewinnt' : 'rechts gewinnt';
      abschnitt(`${KAMPF_BEWEGUNG[a].name} gegen ${KAMPF_BEWEGUNG[b].name} (${ergebnis})`, 'h3');
      const rr = reihe();
      const namen = ['Ansage', 'Ausführung', 'Höhepunkt', 'danach', 'zurück'];
      zeiten.forEach((t, i) => {
        const [sl, sr] = stl(t);
        feld(rr, `${namen[i]} ${t.toFixed(2)} s`, ring(L, R, p.abstand, sl, sr, massstab, g!), true);
      });
    }
  }
}

/** Zeit je Bild: zwei Figuren lösen und zeichnen, über viele Bilder gemittelt (Millisekunden). */
function leistung(r: DrachenRenderer): void {
  const L = figurVon(r, 'glutdrache'), R = figurVon(r, 'wyvern');
  const p = kampfPaar(L.glieder, R.glieder);
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 600;
  const ctx = c.getContext('2d')!;
  const schatten = skaliert(SCHATTEN_LEICHT, D);
  const messe = (name: string, sl: (t: number) => Stellung, sr: (t: number) => Stellung, baender: boolean): number => {
    const bilder = 600;
    const runde = (): number => {
      const start = performance.now();
      for (let i = 0; i < bilder; i++) {
        const t = i / 60;
        ctx.clearRect(0, 0, c.width, c.height);
        zeichneFigur(ctx, L, loese(L.glieder, sl(t)), { abbildung: weltAbbildung(M * D, [400, 560]), schatten, baender: baender ? 'eigen' : null });
        zeichneFigur(ctx, R, loese(R.glieder, sr(t)), { abbildung: weltAbbildung(M * D, [400 + p.abstand * M * D, 560], 0, true), schatten, baender: baender ? 'gegner' : null });
      }
      ctx.getImageData(0, 0, 1, 1);
      return (performance.now() - start) / bilder;
    };
    runde();
    const werte = [runde(), runde(), runde()].sort((a, b) => a - b);
    const ms = werte[1]!;
    const zeile = document.createElement('p');
    zeile.textContent = `${name}: ${ms.toFixed(3)} ms je Bild (Median aus 3 × ${bilder} Bildern)`;
    inhalt.append(zeile);
    return ms;
  };
  const ergebnis = {
    gehen: messe('Gehen, ohne Bänder', (t) => stellungVon(L, 'gehen', t), (t) => stellungVon(R, 'gehen', t), false),
    ruhe: messe('Ruhe, ohne Bänder', (t) => stellungVon(L, 'ruhe', t), (t) => stellungVon(R, 'ruhe', t), false),
    feuer: messe('Feuerspucken (vorhandene Bewegung mit Flamme), ohne Bänder', (t) => stellungVon(L, 'feuerspucken', t), (t) => stellungVon(R, 'feuerspucken', t), false),
    kampfOhne: messe('Kampf: Vorstoß gegen Odem, ohne Bänder und feine Zeichen', (t) => kampfStellung(L.glieder, 'vorstoss', t % 1.6, { weite: p.weite[0] }),
      (t) => kampfStellung(R.glieder, 'odem', t % 1.6), false),
    baender: messe('Grundstellung mit Bändern', (t) => kampfStellung(L.glieder, 'kampfstand', t), (t) => kampfStellung(R.glieder, 'kampfstand', t), true),
    kampf: messe('Kampf: Gang mit Ansage, feinem Zeichen, Ausführung, Bändern', (t) => kampfFolge(L.glieder, [{ bewegung: 'ducken', ab: 0, fein: 'krallen' }, { bewegung: 'vorstoss', ab: 4 }], t % 6, { weite: p.weite[0] }),
      (t) => kampfFolge(R.glieder, [{ bewegung: 'luftholen', ab: 0, fein: 'nuestern' }, { bewegung: 'odem', ab: 4 }, { bewegung: 'getroffen', ab: 4.5 }], t % 6, { weite: p.weite[1], abriss: { hals: 4.5 } }), true),
    schuppen: messe('Kampf: Abwehr mit gesträubten Schuppen', (t) => kampfStellung(L.glieder, 'abwehr', 0.6 + (t % 0.3)), (t) => kampfStellung(R.glieder, 'abwehr', 0.6 + (t % 0.3)), true),
  };
  document.body.dataset.leistung = JSON.stringify(ergebnis);
}
const stellungVon = (f: Papierfigur, b: 'gehen' | 'ruhe' | 'feuerspucken', t: number): Stellung => stellung(f.glieder, b, t);

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  if (nur === 'ansagen') ansagen(r);
  if (nur === 'fein') fein(r);
  if (nur === 'ablauf') ablauf(r, (param.get('art') ?? 'glutdrache') as ArtId);
  if (nur === 'baender') baender(r);
  if (nur === 'paar') paar(r);
  if (nur === 'leistung') leistung(r);
  document.body.dataset.fertig = '1';
}
void start();
