/**
 * Prototyp (Vorschlag Animationssystem, design/vorschlaege/animationssystem.md): Der Leib (Schwanz – Rumpf – Hals) wird
 * nicht als Kette starrer Papierteile gezeichnet, sondern als **eine** Ebene, die entlang der Mittellinie in dünne
 * Scheiben geteilt und weich verformt wird (2D-Skinning). Jede Scheibe folgt einer gewichteten Mischung der Lagen der
 * benachbarten Leibglieder; Stellungen, Bewegungen und `loese` bleiben unverändert. Alles andere (Kopf, Beine, Flügel,
 * Kamm) zeichnet wie heute als Papierteil.
 *
 * Zeilen: heute (`zeichneFigur`) | Prototyp; Spalten: Zeitpunkte einer Bewegung. `?bewegung=` (Standard: schlafen),
 * `?art=` (Standard: glutdrache). Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import { type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import {
  type Bewegung, DrachenRenderer, type Loesung, type Papierfigur, SCHATTEN_LEICHT, figurGrenzen, loese, papierfigur, skaliert,
  stellung, weltAbbildung, zeichneFigur,
} from '../src/index.ts';
import { type Mat, auf, mal } from '../src/figur/matrix.ts';
import { bogenlaengen } from '../src/geometrie/kurven.ts';
import type { Punkt } from '../src/geometrie/vektor.ts';

const param = new URLSearchParams(location.search);
const D = 2;
const AUFLOESUNG = 2.4 * D;

/** Winkel einer Abbildung (rad). */
const winkelVon = (m: Mat): number => Math.atan2(m[1], m[0]);
const glatt = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Leibebene einmal in Ruhelage, deckungsgleich mit dem Raster der Papierfigur. */
function leibBild(r: DrachenRenderer, fig: Papierfigur): HTMLCanvasElement {
  const g = fig.glieder, R = g.rahmen, s = fig.aufloesung;
  const breite = Math.ceil((R.maxX - R.minX) * s), hoehe = Math.ceil((R.maxY - R.minY) * s);
  return r.zeichnePlan({ ...g.plan, befehle: g.ebenen.leib ?? [] }, {
    breite, hoehe, massstab: s, mitte: [R.minX + breite / s / 2, R.maxY - hoehe / s / 2], bodenschatten: false, rand: 0,
  });
}

/**
 * Gewichte je Stützstelle der Leibröhre: an jeder Grenze zweier Leibglieder wird über etwa einen Leibdurchmesser
 * weich vom einen zum anderen Glied übergeblendet (statt hart zu schneiden).
 */
function gewichte(fig: Papierfigur): { teil: number; nachbar: number; w: number }[] {
  const g = fig.glieder, K = g.geo.koerper, st = g.stelleTeil, s = bogenlaengen(K.mitte);
  const grenzen: number[] = [];
  for (let i = 1; i < st.length; i++) if (st[i] !== st[i - 1]) grenzen.push(i);
  return K.mitte.map((_, i) => {
    let best = { teil: st[i]!, nachbar: st[i]!, w: 0 }, abstand = Infinity;
    for (const j of grenzen) {
      const d = s[i]! - s[j]!;
      // Breite der Überblendung: halber Leibdurchmesser, höchstens das halbe Nachbarstück
      const b = Math.max(1, K.s[j]![2] * (K.s[j]![3] + K.s[j]![4]) * 0.5);
      if (Math.abs(d) < b && Math.abs(d) < abstand) {
        abstand = Math.abs(d);
        // links der Grenze: st[j-1] → st[j]; Gewicht des Gliedes hinter der Grenze
        best = { teil: st[j - 1]!, nachbar: st[j]!, w: glatt((d + b) / (2 * b)) };
      }
    }
    return best;
  });
}

/** Lage einer Stützstelle: Drehung und Ort aus beiden Gliedern gemischt (starr, ohne Schrumpfen). */
function scheibenLage(l: Loesung, c: Punkt, gw: { teil: number; nachbar: number; w: number }): Mat {
  const A = l.zeichnen[gw.teil]!, B = l.zeichnen[gw.nachbar]!;
  const pa = auf(A, c), pb = auf(B, c);
  let wa = winkelVon(A), wb = winkelVon(B);
  if (wb - wa > Math.PI) wb -= 2 * Math.PI;
  if (wa - wb > Math.PI) wb += 2 * Math.PI;
  const w = wa + (wb - wa) * gw.w, p: Punkt = [pa[0] + (pb[0] - pa[0]) * gw.w, pa[1] + (pb[1] - pa[1]) * gw.w];
  const sk = Math.hypot(A[0], A[1]) * (1 - gw.w) + Math.hypot(B[0], B[1]) * gw.w;
  const co = Math.cos(w) * sk, si = Math.sin(w) * sk;
  return [co, si, -si, co, p[0] - co * c[0] + si * c[1], p[1] - si * c[0] - co * c[1]];
}

/** Leibhaut verformt zeichnen: je Abschnitt der Mittellinie eine Scheibe mit eigener Lage, leicht überlappend. */
function zeichneHaut(ctx: CanvasRenderingContext2D, fig: Papierfigur, haut: HTMLCanvasElement, l: Loesung, V: Mat, gw: ReturnType<typeof gewichte>): void {
  const K = fig.glieder.geo.koerper, L = fig.rasterZuWelt, n = K.mitte.length;
  for (let i = 0; i + 1 < n; i++) {
    const a = K.mitte[i]!, b = K.mitte[i + 1]!;
    const ta = K.tang[i]!, tb = K.tang[i + 1]!, na = K.norm[i]!, nb = K.norm[i + 1]!;
    const ha = K.s[i]![2] * 3 + 12, hb = K.s[i + 1]![2] * 3 + 12;
    // Enden offen lassen (Schwanzspitze, Halsende): dort reicht die Scheibe weit hinaus
    const ea = i === 0 ? 40 : 0.6, eb = i + 2 === n ? 40 : 0.6;
    const A: Punkt = [a[0] - ta[0] * ea, a[1] - ta[1] * ea], B: Punkt = [b[0] + tb[0] * eb, b[1] + tb[1] * eb];
    const mitte: Punkt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const gm = gw[i]!.w <= gw[i + 1]!.w ? { ...gw[i]!, w: (gw[i]!.w + gw[i + 1]!.w) / 2 } : gw[i + 1]!;
    const M = mal(V, scheibenLage(l, mitte, gm.teil === gw[i]!.teil ? gm : gw[i]!));
    const C = mal(M, L);
    ctx.save();
    ctx.beginPath();
    const ecken: Punkt[] = [
      [A[0] + na[0] * ha, A[1] + na[1] * ha], [B[0] + nb[0] * hb, B[1] + nb[1] * hb],
      [B[0] - nb[0] * hb, B[1] - nb[1] * hb], [A[0] - na[0] * ha, A[1] - na[1] * ha],
    ];
    ecken.forEach((p, k) => {
      const q = auf(M, p);
      if (k === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    ctx.clip();
    ctx.transform(C[0], C[1], C[2], C[3], C[4], C[5]);
    ctx.drawImage(haut, 0, 0);
    ctx.restore();
  }
}

/** Ganze Figur: wie `zeichneFigur`, aber die Leibglieder als eine verformte Haut (mit gemeinsamem Schatten). */
function zeichnePrototyp(ctx: CanvasRenderingContext2D, fig: Papierfigur, haut: HTMLCanvasElement, l: Loesung, V: Mat, gw: ReturnType<typeof gewichte>): void {
  const g = fig.glieder, leib = new Set(g.leib);
  const ersterLeib = g.reihenfolge.find((i) => leib.has(i));
  const leer = document.createElement('canvas');
  leer.width = leer.height = 1;
  // Teile vor bzw. nach dem Leib: über `teilbild` ausblenden und die Haut dazwischen legen
  const vor = new Set(g.reihenfolge.slice(0, g.reihenfolge.indexOf(ersterLeib!)));
  const schatten = skaliert(SCHATTEN_LEICHT, D);
  zeichneFigur(ctx, fig, l, { abbildung: V, schatten, baender: null, teilbild: (i) => (vor.has(i) ? undefined : { bild: leer, versatz: 0 }) });
  const ebene = document.createElement('canvas');
  ebene.width = ctx.canvas.width;
  ebene.height = ctx.canvas.height;
  zeichneHaut(ebene.getContext('2d')!, fig, haut, l, V, gw);
  ctx.save();
  ctx.shadowColor = schatten.farbe;
  ctx.shadowBlur = schatten.weich;
  ctx.shadowOffsetX = schatten.dx;
  ctx.shadowOffsetY = schatten.dy;
  ctx.drawImage(ebene, 0, 0);
  ctx.restore();
  zeichneFigur(ctx, fig, l, { abbildung: V, schatten, baender: null, teilbild: (i) => (vor.has(i) || leib.has(i) ? { bild: leer, versatz: 0 } : undefined) });
}

function start(): void {
  void (async () => {
    const r = await DrachenRenderer.erzeugen();
    const art = (param.get('art') ?? 'glutdrache') as ArtId;
    const bewegung = (param.get('bewegung') ?? 'schlafen') as Bewegung;
    const zeiten = (param.get('t') ?? '0,2.2,3.2,4.4,6').split(',').map(Number);
    const fig = papierfigur(r, REFERENZ_AUSSEHEN[art], { aufloesung: AUFLOESUNG });
    const haut = leibBild(r, fig);
    const gw = gewichte(fig);
    const loesungen = zeiten.map((t) => loese(fig.glieder, stellung(fig.glieder, bewegung, t)));
    const gr = figurGrenzen(fig, loesungen);
    const B = 340 * D, H = Math.round((B * (gr.maxY - Math.min(0, gr.minY))) / (gr.maxX - gr.minX)) + 20 * D;
    const m = (B - 20 * D) / (gr.maxX - gr.minX);
    const tab = document.getElementById('bogen')!;
    const kopf = document.createElement('tr');
    kopf.innerHTML = `<th></th>${zeiten.map((t) => `<th>${bewegung}, t = ${t} s</th>`).join('')}`;
    tab.append(kopf);
    const g = fig.glieder;
    /** Weltpunkte für die Lupen: Halsmitte und Schwanzmitte in der Stellung. */
    const lupen: { name: string; punkt: (l: Loesung) => Punkt }[] = [
      { name: 'Hals', punkt: (l) => auf(l.zeichnen[g.leib[g.leib.length - 2]!]!, g.teile[g.leib[g.leib.length - 2]!]!.gelenk) },
      { name: 'Schwanz', punkt: (l) => auf(l.zeichnen[g.leib[2]!]!, g.teile[g.leib[2]!]!.gelenk) },
    ];
    for (const [name, prototyp] of [['heute: Gliederkette', false], ['Prototyp: durchgehende Haut', true]] as const) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td class="fall">${name}</td>`;
      const zeilen = lupen.map((z) => {
        const zr = document.createElement('tr');
        zr.innerHTML = `<td class="fall">${name}<br>Lupe ${z.name}</td>`;
        return zr;
      });
      for (const l of loesungen) {
        const c = document.createElement('canvas');
        c.width = B;
        c.height = H;
        c.style.width = `${B / D}px`;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#efe6d2';
        ctx.fillRect(0, 0, B, H);
        const V = weltAbbildung(m, [10 * D, H - 10 * D], gr.minX);
        if (prototyp) zeichnePrototyp(ctx, fig, haut, l, V, gw);
        else zeichneFigur(ctx, fig, l, { abbildung: V, schatten: skaliert(SCHATTEN_LEICHT, D), baender: null });
        const td = document.createElement('td');
        td.append(c);
        tr.append(td);
        lupen.forEach((z, k) => {
          const q = auf(V, z.punkt(l)), w = 70 * D, h = 50 * D;
          const lc = document.createElement('canvas');
          lc.width = B;
          lc.height = Math.round((B * h) / w);
          lc.style.width = `${B / D}px`;
          lc.getContext('2d')!.drawImage(c, q[0] - w / 2, q[1] - h / 2, w, h, 0, 0, lc.width, lc.height);
          const ltd = document.createElement('td');
          ltd.append(lc);
          zeilen[k]!.append(ltd);
        });
      }
      tab.append(tr, ...zeilen);
    }
    // Grobe Zeitmessung je Figur und Bild (heute | Prototyp), im selben Maßstab wie oben
    const probe = document.createElement('canvas');
    probe.width = B;
    probe.height = H;
    const pctx = probe.getContext('2d')!;
    const V = weltAbbildung(m, [10 * D, H - 10 * D], gr.minX);
    const messen = (f: () => void): number => {
      const t0 = performance.now();
      for (let k = 0; k < 40; k++) f();
      return (performance.now() - t0) / 40;
    };
    const l = loesungen[loesungen.length - 1]!;
    const heute = messen(() => zeichneFigur(pctx, fig, l, { abbildung: V, schatten: skaliert(SCHATTEN_LEICHT, D), baender: null }));
    const proto = messen(() => zeichnePrototyp(pctx, fig, haut, l, V, gw));
    const p = document.createElement('p');
    p.textContent = `Zeit je Bild (${fig.glieder.geo.koerper.mitte.length} Scheiben): heute ${heute.toFixed(1)} ms, Prototyp ${proto.toFixed(1)} ms`;
    document.body.append(p);
    document.body.dataset.fertig = '1';
  })();
}
start();
