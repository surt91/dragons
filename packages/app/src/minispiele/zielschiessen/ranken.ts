/**
 * Dornenranken der Ranken-Probe (C6): Die Ziele hängen von Anfang an am Torbogen über der gemalten Kulisse, jede als
 * Ranke von oben herab mit einem Büschel aus Dornenschlingen und einer roten Knospe in der Mitte. Getroffen wird, was im
 * Umkreis des Ziels liegt (`schiessstand.imZiel`), je näher der Knospe, desto mehr Punkte – wie bei der Scheibe.
 *
 * Ein Treffer verbrennt die Ranke sichtbar, ab dem Einschlag des Odems (`RANKE_BRAND`): Erst läuft eine Glutfront mit
 * kurzen Flammenzungen vom Einschlag durch das Büschel (K3, abzunehmen), dahinter schwärzt es; dann glimmt es nach,
 * zerfällt und fällt als Asche herab. Oben am
 * Bogen bleibt ein verkohlter Stumpf. Ein Fehlschuss lässt die Ranke stehen (der Ruß daneben kommt aus `zeichnen.ts`).
 * Ohne Bewegung (Einstellung) steht gleich der Stumpf da. Gleiche Lage, gleiche Ranke: Die Form kommt aus einem Seed.
 */
import type { schiessstand } from '@drachen/kern';

/** Zeiten des Brands ab dem Einschlag (s): Glutfront, Nachglimmen, Zerfallen. */
export const RANKE_BRAND = { glut: 0.7, glimmen: 0.6, zerfall: 1.0 } as const;

/** Wie weit der Brand reicht, in Zielradien um den Einschlag; darüber bleibt die Ranke als Stumpf am Bogen. */
const BRAND_WEITE = 2.4;

const FARBEN = {
  frisch: { tusche: 'rgba(30, 24, 12, 0.95)', ranke: '#4b5426', hell: '#7d8644', blatt: '#5f6d30', knospe: '#8e1f2a', dorn: '#2e2212' },
  kohle: { tusche: 'rgba(14, 9, 6, 0.95)', ranke: '#2b1e15', hell: '#3a2a1f', blatt: '#30231a', knospe: '#2a1712', dorn: '#140d08' },
  glut: { tusche: 'rgba(120, 30, 6, 0.9)', ranke: '#f08a2c', hell: '#ffc35a', blatt: '#e8662a', knospe: '#ffd27a', dorn: '#b8400e' },
} as const;
type Farben = (typeof FARBEN)[keyof typeof FARBEN];

type Punkt = readonly [number, number];

/** Form einer Ranke, fest aus Lage und Nummer. */
interface Form {
  /** Ranke vom oberen Rand bis ins Büschel, geschwungen (Linienzug von oben nach unten). */
  readonly stiel: readonly Punkt[];
  /** Seitentriebe am unteren Stiel: Ansatz, Bogenmitte, Radius, Anfangswinkel, Bogenlänge. */
  readonly triebe: readonly { readonly m: Punkt; readonly r: number; readonly von: number; readonly bogen: number }[];
  /** Schlingen des Büschels: Mitte, Radius, Anfangswinkel, Bogenlänge (rad). */
  readonly schlingen: readonly { readonly m: Punkt; readonly r: number; readonly von: number; readonly bogen: number }[];
  readonly blaetter: readonly { readonly p: Punkt; readonly winkel: number; readonly groesse: number }[];
  readonly dornen: readonly { readonly p: Punkt; readonly winkel: number }[];
  /** Punkte auf der Ranke für Glutfunken und Asche. */
  readonly funken: readonly Punkt[];
}

/** Kleiner fester Zufall (LCG) für die Form. */
function zufall(saat: number): () => number {
  let x = (saat >>> 0) || 1;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

const FORMEN = new Map<string, Form>();

function form(l: schiessstand.ZielLage, nummer: number): Form {
  const schluessel = `${nummer}|${l.x.toFixed(1)}|${l.y.toFixed(1)}|${l.r.toFixed(1)}`;
  const vorhanden = FORMEN.get(schluessel);
  if (vorhanden) return vorhanden;
  const z = zufall(nummer * 9973 + Math.round(l.x * 7) + Math.round(l.y * 13));
  const r = l.r;
  const obenX = l.x + (z() - 0.5) * r * 1.2, untenY = l.y - r * 0.5;
  const welle = { phase: z() * 6.28, weite: r * (0.25 + z() * 0.2), takt: 0.022 + z() * 0.012 };
  const stiel: Punkt[] = Array.from({ length: 33 }, (_, k) => {
    const u = k / 32, y = -6 + (untenY + 6) * u;
    // oben gerade vom Bogen, nach unten schwingt sie stärker und läuft in die Mitte des Büschels
    return [obenX + (l.x - obenX) * u * u + Math.sin(welle.phase + y * welle.takt) * welle.weite * Math.sin(Math.PI * u), y];
  });
  const triebe = [0.62, 0.74, 0.86].map((u, k) => {
    const p = stielPunkt(stiel, u), seite = k % 2 ? 1 : -1, rr = r * (0.14 + z() * 0.08);
    return { m: [p[0] + seite * rr, p[1]] as Punkt, r: rr, von: seite > 0 ? Math.PI : 0, bogen: seite * Math.PI * (0.55 + z() * 0.35) };
  });
  const schlingen = Array.from({ length: 9 }, (_, i) => {
    const w = (i / 9) * Math.PI * 2 + z() * 0.6;
    const abstand = i === 0 ? 0 : r * (0.28 + z() * 0.32);
    return {
      m: [l.x + Math.cos(w) * abstand, l.y + Math.sin(w) * abstand * 0.9] as Punkt,
      r: r * (0.3 + z() * 0.28),
      von: z() * Math.PI * 2,
      bogen: Math.PI * (1.1 + z() * 0.7),
    };
  });
  const blaetter = Array.from({ length: 7 }, () => {
    const w = z() * Math.PI * 2, a = r * (0.45 + z() * 0.5);
    return { p: [l.x + Math.cos(w) * a, l.y + Math.sin(w) * a] as Punkt, winkel: w + (z() - 0.5), groesse: r * (0.13 + z() * 0.07) };
  });
  const dornen: { p: Punkt; winkel: number }[] = [];
  for (const s of schlingen) {
    for (let k = 0; k < 4; k++) {
      const w = s.von + s.bogen * ((k + 0.5) / 4);
      dornen.push({ p: [s.m[0] + Math.cos(w) * s.r, s.m[1] + Math.sin(w) * s.r], winkel: w });
    }
  }
  for (let k = 1; k < 14; k++) {
    const p = stielPunkt(stiel, 0.2 + 0.8 * (k / 14));
    dornen.push({ p, winkel: (k % 2 ? 0 : Math.PI) + (z() - 0.5) * 0.8 });
  }
  const funken = [
    ...schlingen.flatMap((s) => [0.2, 0.6, 0.9].map((u) => [s.m[0] + Math.cos(s.von + s.bogen * u) * s.r, s.m[1] + Math.sin(s.von + s.bogen * u) * s.r] as Punkt)),
    ...[0.6, 0.7, 0.8, 0.9].map((u) => stielPunkt(stiel, u)),
  ];
  const f = { stiel, triebe, schlingen, blaetter, dornen, funken };
  FORMEN.set(schluessel, f);
  return f;
}

/** Punkt auf dem Stiel bei u ∈ [0, 1] (oben bis unten). */
function stielPunkt(stiel: readonly Punkt[], u: number): Punkt {
  return stiel[Math.max(0, Math.min(stiel.length - 1, Math.round(u * (stiel.length - 1))))]!;
}

/** Zeichnet die Ranke in einer Farbe (frisch, verkohlt, glühend): Stiel, Schlingen, Blätter, Dornen, Knospe. */
function ranke(ctx: CanvasRenderingContext2D, f: Form, l: schiessstand.ZielLage, c: Farben): void {
  const dicke = Math.max(2, l.r * 0.13);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const strich = (zeichne: () => void, breite: number, farbe: string) => {
    ctx.beginPath();
    zeichne();
    ctx.strokeStyle = c.tusche;
    ctx.lineWidth = breite + 2;
    ctx.stroke();
    ctx.strokeStyle = farbe;
    ctx.lineWidth = breite;
    ctx.stroke();
  };
  strich(() => f.stiel.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))), dicke * 1.4, c.ranke);
  for (const t of f.triebe) strich(() => ctx.arc(t.m[0], t.m[1], t.r, t.von, t.von + t.bogen, t.bogen < 0), dicke * 0.7, c.ranke);
  for (const s of f.schlingen) strich(() => ctx.arc(s.m[0], s.m[1], s.r, s.von, s.von + s.bogen), dicke, c.ranke);
  // Lichtkante auf den Schlingen (Aquarell)
  ctx.strokeStyle = c.hell;
  ctx.lineWidth = Math.max(0.8, dicke * 0.35);
  for (const s of f.schlingen) {
    ctx.beginPath();
    ctx.arc(s.m[0], s.m[1], s.r - dicke * 0.2, s.von + 0.2, s.von + s.bogen * 0.6);
    ctx.stroke();
  }
  for (const bl of f.blaetter) {
    ctx.save();
    ctx.translate(bl.p[0], bl.p[1]);
    ctx.rotate(bl.winkel);
    ctx.beginPath();
    ctx.ellipse(bl.groesse, 0, bl.groesse, bl.groesse * 0.45, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.blatt;
    ctx.fill();
    ctx.strokeStyle = c.tusche;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = c.dorn;
  const dorn = Math.max(3, l.r * 0.17);
  for (const d2 of f.dornen) {
    const nx = Math.cos(d2.winkel), ny = Math.sin(d2.winkel);
    ctx.beginPath();
    ctx.moveTo(d2.p[0] - ny * dorn * 0.35, d2.p[1] + nx * dorn * 0.35);
    ctx.lineTo(d2.p[0] + nx * dorn, d2.p[1] + ny * dorn);
    ctx.lineTo(d2.p[0] + ny * dorn * 0.35, d2.p[1] - nx * dorn * 0.35);
    ctx.closePath();
    ctx.fill();
  }
  // Knospe in der Mitte: dorthin zielen
  const k = Math.max(3.5, l.r * 0.22);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const w = (i / 10) * Math.PI * 2, rr = i % 2 ? k * 0.75 : k * 1.15;
    if (i === 0) ctx.moveTo(l.x + Math.cos(w) * rr, l.y + Math.sin(w) * rr);
    else ctx.lineTo(l.x + Math.cos(w) * rr, l.y + Math.sin(w) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = c.knospe;
  ctx.fill();
  ctx.strokeStyle = c.tusche;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = c.hell;
  ctx.globalAlpha *= 0.6;
  ctx.beginPath();
  ctx.arc(l.x - k * 0.3, l.y - k * 0.3, k * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha /= 0.6;
}

/** Kreis um den Einschlag als Pfad (für Ausschnitte); `innen` > 0 macht einen Ring. */
function kreis(x: number, y: number, r: number, innen = 0): Path2D {
  const p = new Path2D();
  p.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  if (innen > 0) {
    p.moveTo(x + innen, y);
    p.arc(x, y, innen, 0, Math.PI * 2, true);
  }
  return p;
}

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

/** Glutfunken und Rauch auf der verbrannten Ranke; `staerke` 0–1. */
function glimmen(ctx: CanvasRenderingContext2D, f: Form, l: schiessstand.ZielLage, einschlag: Punkt, reichweite: number, staerke: number, zeit: number): void {
  if (staerke <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  f.funken.forEach((p, i) => {
    if (i % 2 || Math.hypot(p[0] - einschlag[0], p[1] - einschlag[1]) > reichweite) return;
    const flackern = 0.5 + 0.5 * Math.sin(zeit * 13 + i * 2.1);
    ctx.fillStyle = `rgba(255, ${110 + Math.round(90 * flackern)}, 40, ${(0.2 + 0.5 * flackern) * staerke})`;
    ctx.beginPath();
    ctx.arc(p[0], p[1], Math.max(1, l.r * 0.045) * (0.6 + flackern * 0.7), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

/**
 * Kurze Flammenzungen an der Glutfront: an den Punkten der Ranke, die die Front gerade erreicht, züngelt je eine
 * Flamme nach oben und flackert; `staerke` 0–1 (beim Nachglimmen fallen sie in sich zusammen).
 */
function flammen(ctx: CanvasRenderingContext2D, f: Form, l: schiessstand.ZielLage, einschlag: Punkt, front: number, staerke: number, zeit: number): void {
  if (staerke <= 0) return;
  const breite = l.r * 0.55;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  f.funken.forEach((p, i) => {
    const d = Math.hypot(p[0] - einschlag[0], p[1] - einschlag[1]);
    // nur an der Front und knapp dahinter
    const an = 1 - Math.abs(d - (front - breite * 0.4)) / breite;
    if (an <= 0) return;
    const flackern = 0.65 + 0.35 * Math.sin(zeit * 17 + i * 2.7) * Math.sin(zeit * 9.3 + i);
    const h = l.r * (0.42 + 0.26 * ((i * 7) % 5) / 4) * an * flackern * staerke;
    const w = Math.max(2, l.r * 0.09) * (0.6 + 0.4 * an);
    const neig = Math.sin(zeit * 6 + i * 1.3) * w * 0.6;
    const [x, y] = p;
    const verlauf = ctx.createLinearGradient(x, y, x, y - h);
    verlauf.addColorStop(0, `rgba(255, 120, 30, ${0.85 * staerke})`);
    verlauf.addColorStop(0.5, `rgba(255, 190, 70, ${0.7 * staerke})`);
    verlauf.addColorStop(1, 'rgba(255, 240, 170, 0)');
    ctx.fillStyle = verlauf;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.quadraticCurveTo(x - w * 0.9, y - h * 0.5, x + neig, y - h);
    ctx.quadraticCurveTo(x + w * 0.9, y - h * 0.5, x + w, y);
    ctx.quadraticCurveTo(x, y + w * 0.6, x - w, y);
    ctx.fill();
  });
  ctx.restore();
}

function rauch(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, einschlag: Punkt, seit: number): void {
  const dauer = RANKE_BRAND.glut + RANKE_BRAND.glimmen + RANKE_BRAND.zerfall;
  if (seit <= 0 || seit >= dauer) return;
  for (let i = 0; i < 5; i++) {
    const u = ((seit / dauer) * 1.6 + i * 0.2) % 1;
    const a = (1 - u) * 0.32 * (1 - seit / dauer);
    ctx.fillStyle = `rgba(92, 84, 76, ${a})`;
    ctx.beginPath();
    ctx.arc(einschlag[0] + Math.sin(i * 1.9 + u * 3) * l.r * 0.5, einschlag[1] - u * l.r * 3, l.r * (0.25 + u * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Asche, die vom zerfallenden Büschel herabrieselt. */
function asche(ctx: CanvasRenderingContext2D, f: Form, l: schiessstand.ZielLage, v: number): void {
  f.funken.forEach((p, i) => {
    const fall = v * v * l.r * (3 + (i % 5)) ;
    const a = Math.max(0, 0.75 * (1 - v));
    ctx.fillStyle = i % 3 ? `rgba(60, 52, 46, ${a})` : `rgba(240, 120, 40, ${a * (1 - v)})`;
    ctx.fillRect(p[0] + Math.sin(i * 3.1 + v * 4) * l.r * 0.3 * v, p[1] + fall, Math.max(1.5, l.r * 0.06), Math.max(1.5, l.r * 0.06));
  });
}

/**
 * Eine Ranke zur Zeit `zeit` (Spielzeit, s): `brandSeit` ist die Zeit seit dem Einschlag eines Treffers (`null`: nicht
 * getroffen oder der Odem fliegt noch). `dran` hebt die Ranke hervor, auf die gerade geschossen wird.
 */
export function zeichneRanke(
  ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, nummer: number,
  zustand: { readonly dran: boolean; readonly brandSeit: number | null; readonly einschlag: Punkt | null; readonly bewegung: boolean }, zeit: number,
): void {
  const f = form(l, nummer);
  ctx.save();
  if (zustand.brandSeit === null || zustand.einschlag === null) {
    if (zustand.dran) {
      // Wo gewertet wird: ein heller, gestrichelter Kreis um das Büschel
      ctx.strokeStyle = 'rgba(255, 244, 214, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.globalAlpha = 0.88;
    }
    ranke(ctx, f, l, FARBEN.frisch);
    ctx.restore();
    return;
  }
  const seit = zustand.bewegung ? zustand.brandSeit : Infinity;
  const e = zustand.einschlag;
  const weite = l.r * BRAND_WEITE;
  const { glut, glimmen: nachglimmen, zerfall } = RANKE_BRAND;
  // Was außerhalb des Brands bleibt: der Stiel oben am Bogen, an der Grenze verkohlt
  ctx.save();
  ctx.clip(kreis(e[0], e[1], 4000, weite), 'evenodd');
  ranke(ctx, f, l, FARBEN.frisch);
  ctx.restore();
  ctx.save();
  ctx.clip(kreis(e[0], e[1], weite + l.r * 0.25, weite));
  ranke(ctx, f, l, FARBEN.kohle);
  ctx.restore();
  if (seit < glut + nachglimmen) {
    // Glutfront: innen verkohlt, an der Front glühend, außen noch frisch
    const front = weite * glatt(seit / glut);
    ctx.save();
    ctx.clip(kreis(e[0], e[1], weite, front), 'evenodd');
    ranke(ctx, f, l, FARBEN.frisch);
    ctx.restore();
    ctx.save();
    ctx.clip(kreis(e[0], e[1], front));
    ranke(ctx, f, l, FARBEN.kohle);
    ctx.restore();
    if (seit < glut) {
      ctx.save();
      ctx.clip(kreis(e[0], e[1], front, Math.max(0, front - l.r * 0.45)), 'evenodd');
      ctx.shadowColor = 'rgba(255, 140, 40, 0.9)';
      ctx.shadowBlur = 8;
      ranke(ctx, f, l, FARBEN.glut);
      ctx.restore();
      // Lichtschein am Einschlag
      const schein = ctx.createRadialGradient(e[0], e[1], 0, e[0], e[1], front + l.r * 0.4);
      schein.addColorStop(0, `rgba(255, 170, 60, ${0.45 * (1 - seit / glut)})`);
      schein.addColorStop(1, 'rgba(255, 120, 30, 0)');
      ctx.fillStyle = schein;
      ctx.beginPath();
      ctx.arc(e[0], e[1], front + l.r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    const staerke = seit < glut ? 1 : 1 - (seit - glut) / nachglimmen;
    glimmen(ctx, f, l, e, front, staerke, zeit);
    flammen(ctx, f, l, e, front, staerke * staerke, zeit);
  } else if (seit < glut + nachglimmen + zerfall) {
    // Zerfallen: das verkohlte Büschel sackt ab, zerbröselt und wird zu Asche
    const v = glatt((seit - glut - nachglimmen) / zerfall);
    ctx.save();
    ctx.clip(kreis(e[0], e[1], weite));
    ctx.globalAlpha = 1 - v;
    ctx.translate(0, v * v * l.r * 1.6);
    ctx.translate(l.x, l.y);
    ctx.rotate(v * 0.25 * (nummer % 2 ? 1 : -1));
    ctx.scale(1 - v * 0.15, 1 - v * 0.15);
    ctx.translate(-l.x, -l.y);
    ranke(ctx, f, l, FARBEN.kohle);
    ctx.restore();
    asche(ctx, f, l, v);
  }
  rauch(ctx, l, e, seit);
  ctx.restore();
}
