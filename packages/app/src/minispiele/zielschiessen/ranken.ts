/**
 * Dornenranken der Ranken-Probe (C6, L1): Jede Ranke hängt wie ein Vorhang aus dichten Dornensträngen vom Gewölbe
 * bis fast auf den Boden; nebeneinander schließen die Ranken den Torbogen zu einer Wand. Die Zielmitte ist eine dicke
 * rote Dornenknospe an einem der Stränge, je Ranke auf anderer Höhe (`STEHENDE_ZIELE` im Kern). Getroffen wird, was im
 * Umkreis der Knospe liegt (`schiessstand.imZiel`), je näher der Knospe, desto mehr Punkte – wie bei der Scheibe.
 *
 * Ein Treffer setzt die ganze Ranke in Brand, ab dem Einschlag des Odems (`RANKE_BRAND`): Vom Einschlag läuft das Feuer
 * mit hohen Flammen durch die Stränge hinauf und hinab, dahinter schwärzt die Ranke und raucht; dann glimmt sie nach,
 * zerfällt und fällt als Asche herab. Oben im Gewölbe bleiben verkohlte Stümpfe, der Durchgang ist frei. Ein
 * Fehlschuss lässt die Ranke stehen (der Ruß daneben kommt aus `zeichnen.ts`). Ohne Bewegung (Einstellung) stehen
 * gleich die Stümpfe da. Gleiche Lage, gleiche Ranke: Die Form kommt aus einem Seed.
 */
import type { schiessstand } from '@drachen/kern';
import type { RankenGestalt } from './kulisse.ts';

/**
 * Gestalt des Vorhangs je Ort (L1, Auftraggeber 2026-12-07: „den Durchgang sichtbar versperren“; P3: an der Eiche vor
 * der Stammhöhlung). Die Trefferhöhe der Knospe steht im Kern (`STEHENDE_ZIELE.hoehen`), hier nur, wie die Ranke um sie
 * herum hängt, passend zum Bild der Kulisse:
 * - `oben`: Aufhängung (logische Pixel) als Bogen: am `scheitel` über x = `mitte`, je `halbbreite` seitlich davon um
 *   `senkung` tiefer (quadratisch). Am Torbogen gerade über dem oberen Bildrand (die Stränge kommen von oben herein),
 *   an der Eiche im Rand der Höhlung,
 * - `spitze`: über so viele Abschnitte werden die Stränge von oben dicker (0: gleich voll; an der Eiche wachsen sie so
 *   sichtbar aus der Rinde, statt mit stumpfen Enden zu beginnen),
 * - `unten`: wie tief die längsten Stränge reichen, in Zielradien unter dem Boden des Bogens (negativ: darüber),
 * - `kuerzer`: so viel kürzer kann ein Strang höchstens sein (Anteil seiner Länge; die Enden hängen ungleich),
 * - `breite`: Breite des Vorhangs in Zielradien (nebeneinander überlappen die Ranken und schließen den Bogen),
 * - `straenge`: Stränge je Ranke, `querranken`: Schlingen je Strang, die die Stränge zu einem Geflecht verbinden,
 * - `stumpf`: Länge der verkohlten Stümpfe, die nach dem Brand oben bleiben (Anteil der Länge),
 * - `knospe`: Größe der Knospe in Zielradien.
 */
interface Vorhang {
  readonly oben: { readonly scheitel: number; readonly mitte: number; readonly halbbreite: number; readonly senkung: number };
  readonly spitze: number;
  readonly unten: number; readonly kuerzer: number; readonly breite: number; readonly straenge: number; readonly querranken: number;
  readonly stumpf: number; readonly knospe: number;
}

const RANKEN_VORHANG = {
  ranke: {
    oben: { scheitel: -14, mitte: 480, halbbreite: 480, senkung: 0 }, spitze: 0,
    unten: 0.9, kuerzer: 0.25, breite: 1.95, straenge: 8, querranken: 3, stumpf: 0.14, knospe: 0.26,
  },
  // Kulisse `kulisse-probe-eiche`: Innenkante der Höhlung oben bei x ≈ 525, y ≈ 68, seitlich rasch tiefer (x ≈ 380:
  // y ≈ 120); die Ranken kommen aus dem bereiften Rand darüber.
  eichenranke: {
    oben: { scheitel: 50, mitte: 525, halbbreite: 260, senkung: 110 }, spitze: 5,
    unten: 0.9, kuerzer: 0.25, breite: 1.8, straenge: 8, querranken: 3, stumpf: 0.14, knospe: 0.26,
  },
} as const satisfies Readonly<Record<RankenGestalt, Vorhang>>;

/** Wo ein Strang bei x aufgehängt ist (y). */
function aufhaengung(v: Vorhang, x: number): number {
  const { scheitel, mitte, halbbreite, senkung } = v.oben;
  return scheitel + senkung * ((x - mitte) / halbbreite) ** 2;
}

/** Zeiten des Brands ab dem Einschlag (s): Feuer läuft durch die Ranke, Nachglimmen, Zerfallen. */
const RANKE_BRAND = { glut: 1.6, glimmen: 0.9, zerfall: 1.2 } as const;

/** So lange (s) lodert eine Stelle der Ranke, nachdem das Feuer sie erreicht hat. */
const BRENNDAUER = 1.0;

/** Stärke der Flamme (0–1) an einer Stelle, die das Feuer vor `seit` Sekunden erreicht hat: schnell auf, langsam ab. */
function lodern(seit: number): number {
  if (seit <= 0 || seit >= BRENNDAUER) return 0;
  return Math.min(1, seit / 0.12) * (1 - seit / BRENNDAUER) ** 0.7;
}

const FARBEN = {
  frisch: { tusche: 'rgba(30, 24, 12, 0.95)', ranke: '#4b5426', hell: '#7d8644', blatt: '#5f6d30', knospe: '#9a2230', rand: 'rgba(255, 240, 205, 0.95)', dorn: '#2e2212' },
  kohle: { tusche: 'rgba(14, 9, 6, 0.95)', ranke: '#2b1e15', hell: '#3a2a1f', blatt: '#30231a', knospe: '#2a1712', rand: null, dorn: '#140d08' },
  glut: { tusche: 'rgba(120, 30, 6, 0.9)', ranke: '#f08a2c', hell: '#ffc35a', blatt: '#e8662a', knospe: '#ffd27a', rand: null, dorn: '#b8400e' },
} as const;
type Farben = (typeof FARBEN)[keyof typeof FARBEN];

type Punkt = readonly [number, number];

interface Bogen { readonly m: Punkt; readonly r: number; readonly von: number; readonly bogen: number }

/** Form einer Ranke, fest aus Lage und Nummer. */
interface Form {
  /** Stränge von oben nach unten (Linienzüge); der erste trägt die Knospe. */
  readonly straenge: readonly { readonly punkte: readonly Punkt[]; readonly dicke: number }[];
  /** Schlingen zwischen den Strängen: Mitte, Radius, Anfangswinkel, Bogenlänge (rad). */
  readonly quer: readonly Bogen[];
  readonly blaetter: readonly { readonly p: Punkt; readonly winkel: number; readonly groesse: number }[];
  readonly dornen: readonly { readonly p: Punkt; readonly winkel: number }[];
  /** Punkte auf der Ranke für Flammen, Glut und Asche. */
  readonly funken: readonly Punkt[];
  /** Bis hierher (y) bleiben nach dem Brand die Stümpfe. */
  readonly stumpfY: number;
  /** Größe der Knospe (px). */
  readonly knospe: number;
  /** Über so viele Abschnitte werden die Stränge von oben dicker (`Vorhang.spitze`). */
  readonly spitze: number;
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

function form(gestalt: RankenGestalt, l: schiessstand.ZielLage, nummer: number): Form {
  const schluessel = `${gestalt}|${nummer}|${l.x.toFixed(1)}|${l.y.toFixed(1)}|${l.r.toFixed(1)}`;
  const vorhanden = FORMEN.get(schluessel);
  if (vorhanden) return vorhanden;
  const v: Vorhang = RANKEN_VORHANG[gestalt];
  const z = zufall(nummer * 9973 + Math.round(l.x * 7) + Math.round(l.y * 13));
  const r = l.r;
  const breite = v.breite * r;
  const tiefste = l.boden + v.unten * r;
  // Der Knospenstrang zuerst (so liegt die Knospe beim Zeichnen oben auf), dann die übrigen von links nach rechts.
  const knospenPlatz = Math.floor(v.straenge / 2);
  const plaetze = [knospenPlatz, ...Array.from({ length: v.straenge }, (_, j) => j).filter((j) => j !== knospenPlatz)];
  const straenge = plaetze.map((j) => {
    const welle = { phase: z() * 6.28, weite: r * (0.08 + z() * 0.1), takt: 0.018 + z() * 0.014 };
    const traegt = j === knospenPlatz;
    // durch die Knospe: an ihrer Höhe genau in ihrer Mitte; sonst gleichmäßig über die Breite verteilt
    const x0 = traegt
      ? l.x - Math.sin(welle.phase + l.y * welle.takt) * welle.weite
      : l.x - breite / 2 + breite * ((j + 0.5) / v.straenge) + (z() - 0.5) * r * 0.12;
    const oben = aufhaengung(v, x0);
    const ende = Math.max(traegt ? l.y + r * 0.7 : -Infinity, tiefste - (tiefste - oben) * v.kuerzer * z());
    const n = Math.max(8, Math.ceil((ende - oben) / 9));
    const punkte = Array.from({ length: n + 1 }, (_, k): Punkt => {
      const y = oben + (ende - oben) * (k / n);
      return [x0 + Math.sin(welle.phase + y * welle.takt) * welle.weite, y];
    });
    return { punkte, dicke: Math.max(2, r * (traegt ? 0.1 : 0.065 + z() * 0.03)) };
  });
  const quer: Bogen[] = [];
  const blaetter: { p: Punkt; winkel: number; groesse: number }[] = [];
  const dornen: { p: Punkt; winkel: number }[] = [];
  for (const s of straenge) {
    for (let k = 0; k < v.querranken; k++) {
      const p = s.punkte[Math.floor((0.15 + 0.8 * z()) * (s.punkte.length - 1))]!;
      const rr = r * (0.16 + z() * 0.2), seite = z() < 0.5 ? -1 : 1;
      quer.push({ m: [p[0] + seite * rr, p[1]], r: rr, von: seite > 0 ? Math.PI : 0, bogen: seite * Math.PI * (0.8 + z() * 0.8) });
    }
    for (let k = 0; k < 3; k++) {
      const p = s.punkte[Math.floor((0.1 + 0.85 * z()) * (s.punkte.length - 1))]!;
      const w = z() < 0.5 ? Math.PI * (0.65 + z() * 0.3) : Math.PI * (0.05 + z() * 0.3);
      blaetter.push({ p, winkel: w, groesse: r * (0.11 + z() * 0.06) });
    }
    s.punkte.forEach((p, k) => {
      if (k % 2 === 1 && k > 1) dornen.push({ p, winkel: (k % 4 === 1 ? 0 : Math.PI) + (z() - 0.3) * 0.7 });
    });
  }
  for (const q of quer) {
    for (let k = 0; k < 3; k++) {
      const w = q.von + q.bogen * ((k + 0.5) / 3);
      dornen.push({ p: [q.m[0] + Math.cos(w) * q.r, q.m[1] + Math.sin(w) * q.r], winkel: w });
    }
  }
  const funken = straenge.flatMap((s) => s.punkte.filter((_, k) => k % 2 === 0 && k > 0));
  // Die Stümpfe reichen bis unter die tiefste Aufhängung der Ranke.
  const oben = Math.max(...straenge.map((s) => s.punkte[0]![1]));
  const f: Form = { straenge, quer, blaetter, dornen, funken, stumpfY: oben + (l.boden - oben) * v.stumpf, knospe: Math.max(4, l.r * v.knospe), spitze: v.spitze };
  FORMEN.set(schluessel, f);
  return f;
}

function linie(ctx: CanvasRenderingContext2D, punkte: readonly Punkt[]): void {
  punkte.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
}

/** Zeichnet die Ranke in einer Farbe (frisch, verkohlt, glühend): Stränge, Schlingen, Blätter, Dornen, Knospe. */
function ranke(ctx: CanvasRenderingContext2D, f: Form, l: schiessstand.ZielLage, c: Farben): void {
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
  // Ein Strang, oben über `f.spitze` Abschnitte spitz zulaufend: erst der Umriss ganz, dann die Farbe darüber.
  const strang = (s: Form['straenge'][number]) => {
    for (const [breite, farbe] of [[2, c.tusche], [0, c.ranke]] as const) {
      ctx.strokeStyle = farbe;
      for (let k = 0; k < Math.min(f.spitze, s.punkte.length - 1); k++) {
        ctx.lineWidth = s.dicke * (0.2 + 0.8 * (k + 1) / (f.spitze + 1)) + breite;
        ctx.beginPath();
        linie(ctx, s.punkte.slice(k, k + 2));
        ctx.stroke();
      }
      ctx.lineWidth = s.dicke + breite;
      ctx.beginPath();
      linie(ctx, s.punkte.slice(f.spitze));
      ctx.stroke();
    }
  };
  // hinten die Stränge ohne Knospe, dann die Schlingen, vorn der Knospenstrang
  for (const s of f.straenge.slice(1)) strang(s);
  const dicke = Math.max(1.5, l.r * 0.06);
  for (const q of f.quer) strich(() => ctx.arc(q.m[0], q.m[1], q.r, q.von, q.von + q.bogen, q.bogen < 0), dicke, c.ranke);
  const traeger = f.straenge[0]!;
  strang(traeger);
  // Lichtkante links an den Strängen (Aquarell)
  ctx.strokeStyle = c.hell;
  for (const s of f.straenge) {
    ctx.lineWidth = Math.max(0.8, s.dicke * 0.3);
    ctx.beginPath();
    linie(ctx, s.punkte.slice(f.spitze).map(([x, y]) => [x - s.dicke * 0.22, y] as const));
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
  const dorn = Math.max(3, l.r * 0.13);
  for (const d2 of f.dornen) dornSpitze(ctx, d2.p, d2.winkel, dorn);
  knospe(ctx, l, f.knospe, c);
}

function dornSpitze(ctx: CanvasRenderingContext2D, p: Punkt, winkel: number, laenge: number): void {
  const nx = Math.cos(winkel), ny = Math.sin(winkel);
  ctx.beginPath();
  ctx.moveTo(p[0] - ny * laenge * 0.35, p[1] + nx * laenge * 0.35);
  ctx.lineTo(p[0] + nx * laenge, p[1] + ny * laenge);
  ctx.lineTo(p[0] + ny * laenge * 0.35, p[1] - nx * laenge * 0.35);
  ctx.closePath();
  ctx.fill();
}

/**
 * Die Knospe am Strang, dorthin zielen: ein dicker, nach unten spitzer Tropfen in Rot mit gefalteten Blütenblättern,
 * oben vom Kelch umfasst, mit Dornen an den Flanken – Teil der Ranke, kein Abzeichen.
 */
function knospe(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, k: number, c: Farben): void {
  const { x, y } = l;
  // Dornen an den Flanken
  ctx.fillStyle = c.dorn;
  for (const [u, s] of [[-0.2, -1], [0.35, -1], [0, 1], [0.5, 1]] as const) {
    dornSpitze(ctx, [x + s * k * 0.78, y + u * k], s > 0 ? -0.25 : Math.PI + 0.25, k * 0.45);
  }
  const tropfen = () => {
    ctx.beginPath();
    ctx.moveTo(x, y - k * 0.95);
    ctx.bezierCurveTo(x + k * 1.0, y - k * 0.85, x + k * 0.85, y + k * 0.55, x, y + k * 1.3);
    ctx.bezierCurveTo(x - k * 0.85, y + k * 0.55, x - k * 1.0, y - k * 0.85, x, y - k * 0.95);
    ctx.closePath();
  };
  tropfen();
  // heller Rand hinter dem Tropfen: Rot auf Grün allein trennt die Knospe bei Rot-Grün-Schwäche nicht von der Ranke
  if (c.rand) {
    ctx.strokeStyle = c.rand;
    ctx.lineWidth = Math.max(5, k * 0.5);
    ctx.stroke();
  }
  ctx.fillStyle = c.knospe;
  ctx.fill();
  ctx.strokeStyle = c.tusche;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // gefaltete Blütenblätter
  ctx.save();
  tropfen();
  ctx.clip();
  ctx.strokeStyle = c.tusche;
  ctx.globalAlpha *= 0.55;
  ctx.lineWidth = 1;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * k * 0.15, y - k * 0.6);
    ctx.quadraticCurveTo(x + s * k * 0.75, y + k * 0.1, x + s * k * 0.05, y + k * 1.2);
    ctx.stroke();
  }
  ctx.fillStyle = c.hell;
  ctx.beginPath();
  ctx.ellipse(x - k * 0.35, y - k * 0.2, k * 0.16, k * 0.4, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Kelch: drei spitze Blätter, die die Knospe oben umfassen
  ctx.fillStyle = c.blatt;
  ctx.strokeStyle = c.tusche;
  ctx.lineWidth = 1;
  for (const s of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(x - k * 0.45 + s * k * 0.3, y - k * 0.9);
    ctx.quadraticCurveTo(x + s * k * 0.75, y - k * 0.55, x + s * k * 0.55, y + k * (s === 0 ? -0.05 : 0.2));
    ctx.quadraticCurveTo(x + s * k * 0.2, y - k * 0.6, x + k * 0.45 + s * k * 0.3, y - k * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

/**
 * Das Feuer läuft an der Ranke schneller hinauf als hinab und zur Seite: Die Brandfläche bei Reichweite f ist eine
 * Ellipse um den Einschlag, um `BRAND_FORM.hoch`·f nach oben verschoben, `BRAND_FORM.quer`·f breit und f hoch.
 */
const BRAND_FORM = { quer: 0.7, hoch: 0.3 } as const;

/** Reichweite, ab der das Feuer den Punkt erreicht hat (kleinste f, deren Brandfläche ihn enthält). */
function brandAbstand(p: Punkt, e: Punkt): number {
  const { quer, hoch } = BRAND_FORM;
  const dx = (p[0] - e[0]) / quer, dy = p[1] - e[1];
  const a = 1 - hoch * hoch, b = 2 * hoch * dy;
  return (b + Math.sqrt(b * b + 4 * a * (dx * dx + dy * dy))) / (2 * a);
}

/** Brandfläche bei Reichweite f (als Pfad); `innen` > 0 macht einen Ring (Regel `evenodd`). */
function brandFlaeche(e: Punkt, f: number, innen = 0): Path2D {
  const p = new Path2D();
  const ellipse = (r: number) => p.ellipse(e[0], e[1] - BRAND_FORM.hoch * r, BRAND_FORM.quer * r, r, 0, 0, Math.PI * 2);
  ellipse(Math.max(0, f));
  if (innen > 0) ellipse(innen);
  return p;
}

/** Alles außerhalb der Brandfläche (für Ausschnitte, Regel `evenodd`). */
function ungebrannt(e: Punkt, f: number): Path2D {
  const p = brandFlaeche(e, f);
  p.rect(-10000, -10000, 20000, 20000);
  return p;
}

/** Waagerechter Streifen ober- bzw. unterhalb von y (für Ausschnitte). */
function streifen(y: number, oben: boolean): Path2D {
  const p = new Path2D();
  p.rect(-10000, oben ? -10000 : y, 20000, oben ? y + 10000 : 10000);
  return p;
}

function mitAusschnitt(ctx: CanvasRenderingContext2D, pfad: Path2D, zeichne: () => void, regel: CanvasFillRule = 'nonzero'): void {
  ctx.save();
  ctx.clip(pfad, regel);
  zeichne();
  ctx.restore();
}

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

/** Glutfunken auf der verkohlten Ranke; `staerke` 0–1, nur innerhalb `reichweite` um den Einschlag. */
function glimmen(ctx: CanvasRenderingContext2D, f: Form, l: schiessstand.ZielLage, einschlag: Punkt, reichweite: number, staerke: number, zeit: number): void {
  if (staerke <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  f.funken.forEach((p, i) => {
    if (i % 4 || brandAbstand(p, einschlag) > reichweite) return;
    const flackern = 0.5 + 0.5 * Math.sin(zeit * 13 + i * 2.1);
    ctx.fillStyle = `rgba(255, ${90 + Math.round(90 * flackern)}, 30, ${(0.2 + 0.5 * flackern) * staerke})`;
    ctx.beginPath();
    ctx.arc(p[0] + Math.sin(i) * l.r * 0.04, p[1], Math.max(1, l.r * 0.03) * (0.6 + flackern * 0.7), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

/**
 * Flammen an der Ranke: an jedem Punkt, dessen Feuer `an(abstand)` (0–1) stärker als null ist, schlägt eine Flamme
 * nach oben, flackert und wirft einen warmen Schein; die Flammen sind so hoch wie eine halbe bis ganze Knospenweite.
 */
function flammen(ctx: CanvasRenderingContext2D, f: Form, l: schiessstand.ZielLage, einschlag: Punkt, an: (abstand: number) => number, zeit: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  f.funken.forEach((p, i) => {
    const staerke = an(brandAbstand(p, einschlag));
    if (staerke <= 0.02) return;
    const flackern = 0.7 + 0.3 * Math.sin(zeit * 17 + i * 2.7) * Math.sin(zeit * 9.3 + i);
    // ungleich hohe Zungen: einige lodern hoch, dazwischen kleine
    const wuchs = ((i * 7919) % 11) / 10;
    const h = l.r * (0.35 + 1.0 * wuchs * wuchs) * staerke * flackern;
    const w = Math.max(3, l.r * (0.08 + 0.08 * wuchs)) * (0.6 + 0.4 * staerke);
    const neig = Math.sin(zeit * 6 + i * 1.3) * w * 0.7;
    const [x, y] = p;
    // Schein
    const schein = ctx.createRadialGradient(x, y - h * 0.3, 0, x, y - h * 0.3, h * 0.9 + w);
    schein.addColorStop(0, `rgba(255, 140, 40, ${0.1 * staerke})`);
    schein.addColorStop(1, 'rgba(255, 100, 20, 0)');
    ctx.fillStyle = schein;
    ctx.beginPath();
    ctx.arc(x, y - h * 0.3, h * 0.9 + w, 0, Math.PI * 2);
    ctx.fill();
    // Zunge: außen rot-orange, innen hellgelb
    ctx.globalCompositeOperation = 'source-over';
    for (const [faktor, farbe] of [[1, [236, 84, 18]], [0.5, [255, 214, 110]]] as const) {
      const hh = h * faktor, ww = w * faktor;
      const verlauf = ctx.createLinearGradient(x, y, x, y - hh);
      verlauf.addColorStop(0, `rgba(${farbe[0]}, ${farbe[1]}, ${farbe[2]}, ${0.9 * Math.min(1, staerke * 1.4)})`);
      verlauf.addColorStop(0.6, `rgba(${farbe[0]}, ${farbe[1] + 30}, ${farbe[2] + 30}, ${0.6 * staerke})`);
      verlauf.addColorStop(1, 'rgba(255, 240, 170, 0)');
      ctx.fillStyle = verlauf;
      ctx.beginPath();
      ctx.moveTo(x - ww, y);
      ctx.quadraticCurveTo(x - ww * 0.9, y - hh * 0.5, x + neig * faktor, y - hh);
      ctx.quadraticCurveTo(x + ww * 0.9, y - hh * 0.5, x + ww, y);
      ctx.quadraticCurveTo(x, y + ww * 0.7, x - ww, y);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
  });
  ctx.restore();
}

/** Rauch steigt von den brennenden Stellen auf; `reichweite`: so weit ist das Feuer schon. */
function rauch(ctx: CanvasRenderingContext2D, f: Form, l: schiessstand.ZielLage, einschlag: Punkt, reichweite: number, seit: number): void {
  const dauer = RANKE_BRAND.glut + RANKE_BRAND.glimmen + RANKE_BRAND.zerfall;
  if (seit <= 0 || seit >= dauer) return;
  const abklingen = 1 - glatt((seit - RANKE_BRAND.glut) / (dauer - RANKE_BRAND.glut));
  f.funken.forEach((p, i) => {
    if (i % 4 || brandAbstand(p, einschlag) > reichweite) return;
    const u = (seit * 0.6 + i * 0.137) % 1;
    const a = Math.min(1, u * 6) * (1 - u) * 0.42 * abklingen;
    ctx.fillStyle = `rgba(150, 142, 134, ${a})`;
    ctx.beginPath();
    ctx.arc(p[0] + Math.sin(i * 1.9 + u * 3) * l.r * 0.4, p[1] - l.r * 0.2 - u * l.r * 1.8, l.r * (0.18 + u * 0.4), 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Asche, die von der zerfallenden Ranke herabrieselt. */
function asche(ctx: CanvasRenderingContext2D, f: Form, l: schiessstand.ZielLage, v: number): void {
  f.funken.forEach((p, i) => {
    if (p[1] < f.stumpfY) return;
    const fall = v * v * l.r * (2 + (i % 5));
    const a = Math.max(0, 0.75 * (1 - v));
    ctx.fillStyle = i % 3 ? `rgba(60, 52, 46, ${a})` : `rgba(240, 120, 40, ${a * (1 - v)})`;
    ctx.fillRect(p[0] + Math.sin(i * 3.1 + v * 4) * l.r * 0.3 * v, p[1] + fall, Math.max(1.5, l.r * 0.05), Math.max(1.5, l.r * 0.05));
  });
}

/**
 * Eine Ranke zur Zeit `zeit` (Spielzeit, s): `brandSeit` ist die Zeit seit dem Einschlag eines Treffers (`null`: nicht
 * getroffen oder der Odem fliegt noch). `dran` hebt die Ranke hervor, auf die gerade geschossen wird.
 */
export function zeichneRanke(
  ctx: CanvasRenderingContext2D, gestalt: RankenGestalt, l: schiessstand.ZielLage, nummer: number,
  zustand: { readonly dran: boolean; readonly brandSeit: number | null; readonly einschlag: Punkt | null; readonly bewegung: boolean }, zeit: number,
): void {
  const f = form(gestalt, l, nummer);
  ctx.save();
  if (zustand.brandSeit === null || zustand.einschlag === null) {
    if (!zustand.dran) ctx.globalAlpha = 0.9;
    ranke(ctx, f, l, FARBEN.frisch);
    if (zustand.dran) {
      // Wo gewertet wird: ein heller, gestrichelter Kreis um die Knospe
      ctx.strokeStyle = 'rgba(255, 244, 214, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
    return;
  }
  const seit = zustand.bewegung ? zustand.brandSeit : Infinity;
  const e = zustand.einschlag;
  const { glut, glimmen: nachglimmen, zerfall } = RANKE_BRAND;
  // So weit muss das Feuer laufen, bis die ganze Ranke brennt.
  const weite = f.funken.reduce((m, p) => Math.max(m, brandAbstand(p, e)), 0) + l.r * 0.3;
  const saum = l.r * 0.55;
  if (seit < glut) {
    // Feuer läuft vom Einschlag durch die Ranke: dahinter verkohlt, an der Front glühend, davor noch frisch
    // Die Front läuft gleichmäßig; jede Stelle lodert ab dem Erreichen `BRENNDAUER` lang.
    const front = weite * (seit / glut) + saum * 0.5;
    mitAusschnitt(ctx, ungebrannt(e, front), () => ranke(ctx, f, l, FARBEN.frisch), 'evenodd');
    mitAusschnitt(ctx, brandFlaeche(e, front - saum), () => ranke(ctx, f, l, FARBEN.kohle));
    mitAusschnitt(ctx, brandFlaeche(e, front, Math.max(0.01, front - saum)), () => {
      ctx.shadowColor = 'rgba(255, 140, 40, 0.95)';
      ctx.shadowBlur = 10;
      ranke(ctx, f, l, FARBEN.glut);
    }, 'evenodd');
    // Lichtschein am Einschlag
    const schein = ctx.createRadialGradient(e[0], e[1], 0, e[0], e[1], l.r * 1.6);
    schein.addColorStop(0, `rgba(255, 170, 60, ${0.5 * (1 - seit / glut)})`);
    schein.addColorStop(1, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = schein;
    ctx.beginPath();
    ctx.arc(e[0], e[1], l.r * 1.6, 0, Math.PI * 2);
    ctx.fill();
    glimmen(ctx, f, l, e, front - saum, 1, zeit);
    flammen(ctx, f, l, e, (d) => lodern(seit - (d - saum * 0.5) / weite * glut), zeit);
    rauch(ctx, f, l, e, front, seit);
  } else if (seit < glut + nachglimmen) {
    // Nachglimmen: alles verkohlt, die Flammen fallen in sich zusammen
    ranke(ctx, f, l, FARBEN.kohle);
    const staerke = 1 - (seit - glut) / nachglimmen;
    glimmen(ctx, f, l, e, Infinity, staerke, zeit);
    flammen(ctx, f, l, e, (d) => lodern(seit - (d - saum * 0.5) / weite * glut), zeit);
    rauch(ctx, f, l, e, Infinity, seit);
  } else {
    // Oben bleiben die Stümpfe; der Rest zerfällt, sackt ab und wird zu Asche
    mitAusschnitt(ctx, streifen(f.stumpfY, true), () => ranke(ctx, f, l, FARBEN.kohle));
    if (seit < glut + nachglimmen + zerfall) {
      const v = glatt((seit - glut - nachglimmen) / zerfall);
      mitAusschnitt(ctx, streifen(f.stumpfY, false), () => {
        ctx.globalAlpha = 1 - v;
        ctx.translate(0, v * v * l.r * 2);
        ranke(ctx, f, l, FARBEN.kohle);
      });
      asche(ctx, f, l, v);
      rauch(ctx, f, l, e, Infinity, seit);
    }
  }
  ctx.restore();
}
