/**
 * Zeichnet die Ringvorführung (Canvas 2D, logische Größe 960 × 540).
 * Bühne wie ein Bilderbuch: Zeltwand mit Wimpeln, Richterpult, Sandring, Taktleiste.
 */
import type { SchauTeil } from '@drachen/kern';
import { MERKMAL_INFO, type Programm, type RichterFigur, SCHAU, type SchauMerkmal, type Treffer, erscheinungsphase, wertungspause } from './logik.ts';
import type { BildId } from '../../raeume/typen.ts';
import { kulissenBild } from '../kulissenbild.ts';
import { zeichnePult } from '../richterpult.ts';
import { schriftImBild } from '../schrift.ts';

export const BREITE = 960;
export const HOEHE = 540;

const RING = { x: 480, y: 336, rx: 384, ry: 100 };
/** Laufbahn der Drachen auf dem gemalten Sand: zwischen Zaun und Taktleiste, damit niemand hinter dem Zaun läuft. */
const BAHN = { x: 480, y: 418, rx: 330, ry: 46 };
const LEISTE = { x: 40, y: 470, b: 880, h: 54, ziel: 168, pxProS: 300 };
/**
 * Schritte je Runde: so viele, dass ein Drache im Takt (ein Schritt je Schlag) etwa einen bis zwei Gangzyklen je Schritt
 * geht, ohne dass seine Füße rutschen (vorher 16: Der Drache glitt mehr, als er ging).
 */
const SCHRITTE_JE_RUNDE = 64;
/** Größe des Drachen auf dem Ring (Anteil der Sprite-Größe) und Tiefe am Ort des Rings. */
const DRACHE_GROESSE = 0.78;
const tiefeBei = (winkel: number): number => 0.62 + 0.38 * ((Math.sin(winkel) + 1) / 2);

export interface Sprite {
  /** Ruhendes Bild (bei der Papierfigur ihr Standbild im Rahmen der ganzen Bewegung). */
  bild: CanvasImageSource;
  breite: number;
  hoehe: number;
  /** Papierfigur (Standfigur aus `@drachen/darstellung`): läuft im Takt der Schritte, steht im Moment in der Ringmitte. */
  figur?: {
    /** Bodenpunkt als Anteil von Breite und Höhe des Rahmens; er steht auf dem Ring. */
    boden: readonly [number, number];
    /** Strecke je Gangzyklus in Sprite-Einheiten (Füße rutschen nicht, wenn der Drache so weit vorankommt). */
    gangWeite: number;
    /**
     * Zeichnet die Figur in den Rahmen (0, 0)–(breite, hoehe): `zyklen` sind die bisher gegangenen Gangzyklen (aus dem
     * Weg auf dem Ring), `stehen` der Anteil des Stehens (0 läuft, 1 steht), `zeit` in Sekunden.
     */
    zeichne(ctx: CanvasRenderingContext2D, zyklen: number, stehen: number, zeit: number): void;
  };
}

export interface SchauBild {
  zeit: number;
  programm: Programm;
  /** Gemalte 16:9-Kulisse (bis sie geladen ist, steht der gezeichnete Ring da). */
  kulisseBild: BildId;
  sprite: Sprite | null;
  /** Treffer je Schritt-Index. */
  treffer: ReadonlyMap<number, Treffer>;
  /** Letzte Rückmeldung zum Takt (Stufenname) und ihr Zeitpunkt. */
  rueckmeldung: { text: string; zeit: number; gut: boolean } | null;
  /** Zeitpunkt des letzten Stolperns (Fehltritt oder verpasster Schritt). */
  stolpernSeit: number;
  /** Aktueller Moment (Index) oder -1. */
  moment: number;
  /** Gewähltes Merkmal im aktuellen Moment und Zeitpunkt der Wahl. */
  wahl: { merkmal: SchauMerkmal; zeit: number; qualitaet: number } | null;
  bewegung: boolean;
  /** Gemalte Figur des Richters (`figuren/richter` bzw. `figuren/richterin`); bis sie geladen ist, nur das Pult. */
  richterBild: RichterBild | null;
  /** Gemalte Figuren je Richterrolle für das Dreier-Gremium (C10, ADR 0043). */
  richterBilder?: Partial<Record<RichterFigur, RichterBild>>;
  /** Erscheinung in Teilen (`schauTeilpunkte`, Reihenfolge des Programms) und ihre Summe. */
  erscheinung: { readonly teile: readonly { readonly teil: SchauTeil; readonly punkte: number }[]; readonly summe: number };
  /** Richterpunkte jeder fertigen Runde (Zuwachs), für das Schild in der Wertungspause. */
  rundenPunkte: readonly number[];
  /** Einzel-Punktetafeln der drei Richter je fertiger Runde (C10, ADR 0043). */
  gremiumRundenPunkte?: readonly (readonly number[])[];
  /** Einzelqualitäten der drei Richter für die aktuelle Wahl (eigenes Nicken/Schütteln). */
  wahlQualitaeten?: readonly number[];
  /** Die beiden Finalgegner im gemeinsamen Finalring „Best in Show“ (C10, ADR 0043). */
  finalGegner?: readonly { readonly name: string; readonly sprite: Sprite | null }[];
}

/**
 * Was der Richter bei jedem Teil der Erscheinung sagt, wie das Schild heißt und wie sich der Drache dabei zeigt:
 * Funkeln an diesen Stellen, einmal umdrehen (von beiden Seiten zeigen) bzw. sich strecken.
 */
export const ERSCHEINUNG_TEIL = {
  standardtreue: { name: 'Standard', satz: 'Wie nah am Standard der Art?', funkeln: [], drehen: true, strecken: false },
  glanz: { name: 'Glanz', satz: 'Wie glänzen die Schuppen?', funkeln: ['farbe', 'fluegel', 'schwanz'], drehen: false, strecken: false },
  symmetrie: { name: 'Symmetrie', satz: 'Ist alles ebenmäßig gewachsen?', funkeln: ['hoerner', 'fluegel'], drehen: false, strecken: true },
  seltenheit: { name: 'Seltenheit', satz: 'Etwas Seltenes dabei?', funkeln: ['muster'], drehen: false, strecken: false },
  gelassenheit: { name: 'Gelassenheit', satz: 'Bleibt der Drache ruhig?', funkeln: [], drehen: false, strecken: false },
  praesentation: { name: 'Auftreten', satz: 'Und wie tritt der Drache auf?', funkeln: ['haltung'], drehen: false, strecken: true },
} as const satisfies Readonly<Record<SchauTeil, {
  readonly name: string; readonly satz: string; readonly funkeln: readonly SchauMerkmal[]; readonly drehen: boolean; readonly strecken: boolean;
}>>;

/** Punkte mit Komma und einer Nachkommastelle, auf Wunsch mit Vorzeichen: „12,4“, „+4,1“, „−0,3“. */
export function punkteText(x: number, vorzeichen = false): string {
  const z = Math.abs(x).toFixed(1).replace('.', ',');
  if (!vorzeichen) return z;
  return `${x < -0.05 ? '−' : '+'}${z}`;
}

export interface RichterBild {
  bild: CanvasImageSource;
  breite: number;
  hoehe: number;
}

/** Richterfigur hinter dem Pult: ganze Figur in dieser Höhe, Hutkrone bei `oben`; das Pult verdeckt Hüfte und Beine. */
const RICHTER_FIGUR = { hoehe: 270, oben: 26 };

// ------------------------------------------------------------------ Hilfen

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

function abgerundet(ctx: CanvasRenderingContext2D, x: number, y: number, b: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, b, h, r);
}

/** Position auf dem Ring zu einer (gleitenden) Schrittzahl. */
/**
 * Gangzyklen, die ein Drache bis zur Schrittposition `pos` auf dem Ring geht: waagrechter Weg (die Seitenansicht zeigt
 * nur ihn) geteilt durch die Strecke je Zyklus in Bühnenpixeln, die mit der Tiefe kleiner wird. Rein, ohne Zustand.
 */
export function gangZyklen(pos: number, gangWeite: number, groesse = DRACHE_GROESSE): number {
  if (!(gangWeite > 0) || !(pos > 0)) return 0;
  const n = Math.max(1, Math.ceil(pos * 8)), d = pos / n;
  let zyklen = 0, vorher = ringPunkt(0);
  for (let i = 1; i <= n; i++) {
    const p = ringPunkt(i * d);
    const k = gangWeite * groesse * tiefeBei((p.winkel + vorher.winkel) / 2);
    zyklen += Math.abs(p.x - vorher.x) / k;
    vorher = p;
  }
  return zyklen;
}

function ringPunkt(schritte: number): { x: number; y: number; winkel: number } {
  const winkel = Math.PI * 0.62 - (schritte / SCHRITTE_JE_RUNDE) * Math.PI * 2;
  return { x: BAHN.x + BAHN.rx * Math.cos(winkel), y: BAHN.y + BAHN.ry * Math.sin(winkel), winkel };
}

/** Gleitende Schrittzahl zur Zeit t: Schritt i ist bei Schlag i erreicht, dazwischen weich. */
function schrittPosition(schlaege: readonly number[], t: number): { pos: number; phase: number } {
  if (schlaege.length === 0 || t <= schlaege[0]!) return { pos: 0, phase: 0 };
  let i = 0;
  while (i + 1 < schlaege.length && schlaege[i + 1]! <= t) i++;
  const a = schlaege[i]!;
  const b = schlaege[i + 1];
  if (b === undefined || b - a > 1.2) {
    // nach dem letzten Schritt eines Abschnitts: ausrollen
    const u = Math.min(1, (t - a) / SCHAU.grundtakt);
    return { pos: i + glatt(u) * 0.6, phase: Math.min(1, u) };
  }
  const u = (t - a) / (b - a);
  return { pos: i + glatt(u), phase: u };
}

// ------------------------------------------------------------------ Hintergrund

function zeichneZelt(ctx: CanvasRenderingContext2D, zeit: number, bewegung: boolean): void {
  // Zeltwand mit Streifen
  const himmel = ctx.createLinearGradient(0, 0, 0, 230);
  himmel.addColorStop(0, '#f1dfbd');
  himmel.addColorStop(1, '#e8cf9f');
  ctx.fillStyle = himmel;
  ctx.fillRect(0, 0, BREITE, 240);
  for (let x = 0; x < BREITE; x += 64) {
    ctx.fillStyle = 'rgba(168, 64, 28, 0.13)';
    ctx.fillRect(x, 0, 32, 240);
  }
  // Wimpelketten
  for (const [y0, durchhang, versatz] of [[8, 16, 0], [30, 12, 20]] as const) {
    ctx.strokeStyle = 'rgba(74, 50, 28, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(BREITE / 2, y0 + durchhang * 2, BREITE, y0);
    ctx.stroke();
    const farben = ['#a8401c', '#c99a3a', '#48652a', '#285e70', '#e9a46a'];
    for (let i = 0; i < 22; i++) {
      const u = (i + 0.5) / 22;
      const x = u * BREITE + versatz * 0.3;
      const y = y0 + durchhang * 4 * u * (1 - u) + (bewegung ? Math.sin(zeit * 2 + i) * 1.2 : 0);
      ctx.fillStyle = farben[(i + versatz) % farben.length]!;
      ctx.beginPath();
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x + 10, y);
      ctx.lineTo(x, y + 18);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Boden hinter dem Ring (Wiese)
  const wiese = ctx.createLinearGradient(0, 200, 0, HOEHE);
  wiese.addColorStop(0, '#a9b57a');
  wiese.addColorStop(1, '#8a9d5e');
  ctx.fillStyle = wiese;
  ctx.fillRect(0, 206, BREITE, HOEHE - 206);
}

/** Waagrechte Lagen der drei Richter im Meisterschafts-Gremium (C10, ADR 0043). */
const GREMIUM_X = [310, 480, 650] as const;

function zeichneRichter(ctx: CanvasRenderingContext2D, b: SchauBild): void {
  const { programm, zeit, wahl, bewegung, richterBild, richterBilder, wahlQualitaeten } = b;
  const boden = 198;
  const seit = wahl ? zeit - wahl.zeit : Infinity;
  const mehr = programm.gremium.length > 1;
  const lagen = mehr ? GREMIUM_X : [480];

  // Figuren hinter dem Pult
  programm.gremium.forEach((r, idx) => {
    const x = lagen[idx] ?? 480;
    const bild = richterBilder?.[r.figur] ?? richterBild;
    if (!bild) return;
    const q = wahlQualitaeten?.[idx] ?? wahl?.qualitaet ?? 0.5;
    const nicken = wahl && q >= 0.5 && bewegung && seit < 1.2 ? Math.sin(seit * 14 + idx) * 3 * (1 - seit / 1.2) : 0;
    const schuetteln = wahl && q < 0.5 && bewegung && seit < 1.2 ? Math.sin(seit * 16 + idx) * 4 * (1 - seit / 1.2) : 0;
    const h = mehr ? RICHTER_FIGUR.hoehe * 0.9 : RICHTER_FIGUR.hoehe;
    const w = (h * bild.breite) / bild.hoehe;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 130, 0, 260, boden - 20);
    ctx.clip();
    ctx.translate(x, boden - 50);
    ctx.rotate(schuetteln * 0.012);
    ctx.drawImage(bild.bild, -w / 2, RICHTER_FIGUR.oben + (mehr ? 14 : 0) - (boden - 50) + nicken * 0.6, w, h);
    ctx.restore();
  });

  // Schilder in der Hand des Richters / Gremiums (die Stäbe enden hinter dem Pult)
  zeichneRichterSchilder(ctx, b);

  // Pult mit Namensschild(ern); im Gremium hat jeder sein eigenes, sie stehen Kante an Kante
  for (const x of lagen) zeichnePult(ctx, x, boden - 52, mehr ? GREMIUM_X[1] - GREMIUM_X[0] : 184);
  programm.gremium.forEach((r, idx) => {
    const x = lagen[idx] ?? 480;
    const schildB = mehr ? 156 : 160;
    ctx.fillStyle = '#fbf6ea';
    abgerundet(ctx, x - schildB / 2, boden - 32, schildB, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#2a1f16';
    ctx.font = schriftImBild('schild', mehr ? 12 : 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.name, x, boden - 19, schildB - 10);
  });
}

// ------------------------------------------------------------------ Schilder des Richters

/** Das gerade gezeigte Schild hält der Richter links neben sich hoch; der Stab endet hinter dem Pult. */
const HALTEN = { x: 398, mitteY: 70, breite: 104, hoehe: 74, hand: 168 };
const SUMME = { breite: 132, hoehe: 90, kleinsteHoehe: 90 };
/** Bewertete Teile steckt er links vor dem Pult in einer Reihe in den Boden. */
const REIHE = { von: 72, abstand: 60, unten: 196, breite: 56, hoehe: 40, pflock: 16 };
/** Das Pult des Gremiums reicht fast über die ganze Breite: Dort steckt die Reihe mittig vor dem Pult, nicht dahinter. */
const REIHE_GREMIUM = { unten: 274 };

function reiheFuer(gremium: boolean, n: number): typeof REIHE {
  return gremium ? { ...REIHE, ...REIHE_GREMIUM, von: 480 - ((n - 1) * REIHE.abstand) / 2 } : REIHE;
}
const HEBEN = 0.35;

interface Schild {
  readonly x: number;
  readonly mitteY: number;
  readonly breite: number;
  readonly hoehe: number;
  /** Kleinste Höhe, die das Schild im Lauf hat (in der Reihe): danach richtet sich die Schrift des Titels. */
  readonly kleinsteHoehe: number;
  /** Unteres Ende des Stabs. */
  readonly stabBis: number;
  readonly titel: string;
  readonly wert: string;
  readonly deckkraft: number;
  readonly hervor: boolean;
}

/** Schriftgröße des Titels auf einem Schild dieser Höhe. */
const titelGroesse = (hoehe: number): number => Math.round(hoehe * 0.21);

function papptafel(ctx: CanvasRenderingContext2D, s: Schild, bewegung: boolean, zeit: number): void {
  if (s.deckkraft <= 0) return;
  const kipp = bewegung && s.hervor ? Math.sin(zeit * 2.2) * 0.02 : 0;
  ctx.save();
  ctx.globalAlpha = Math.min(1, s.deckkraft);
  // Stab
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = Math.max(3, s.breite * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s.x, s.mitteY + s.hoehe / 2 - 4);
  ctx.lineTo(s.x, s.stabBis);
  ctx.stroke();
  // Karton, leicht schief geschnitten
  ctx.translate(s.x, s.mitteY);
  ctx.rotate(kipp);
  const b = s.breite, h = s.hoehe;
  ctx.shadowColor = 'rgba(45, 32, 16, 0.3)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = s.hervor ? '#fdebd8' : '#fbf6ea';
  ctx.beginPath();
  ctx.moveTo(-b / 2 + 2, -h / 2);
  ctx.lineTo(b / 2, -h / 2 + 2);
  ctx.lineTo(b / 2 - 1, h / 2);
  ctx.lineTo(-b / 2, h / 2 - 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = s.hervor ? '#a1261b' : '#4a321c';
  ctx.lineWidth = s.hervor ? 3 : 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#55432f';
  ctx.font = schriftImBild('schild', titelGroesse(h), titelGroesse(s.kleinsteHoehe));
  ctx.fillText(s.titel, 0, -h * 0.27, b - 8);
  ctx.fillStyle = s.hervor ? '#a1261b' : '#2a1f16';
  ctx.font = schriftImBild('anzeige', Math.round(h * 0.48));
  ctx.fillText(s.wert, 0, h * 0.15, b - 8);
  ctx.restore();
}

/** Anteil 0–1 eines Übergangs, der zur Zeit `ab` beginnt (ohne Bewegung sofort). */
function uebergang(zeit: number, ab: number, bewegung: boolean): number {
  if (zeit < ab) return 0;
  return bewegung ? glatt((zeit - ab) / HEBEN) : 1;
}

/** Ein hochgehaltenes Schild: hebt sich ab `ab` aus dem Pult, senkt sich ab `senken` wieder. */
function hochgehalten(zeit: number, ab: number, senken: number, bewegung: boolean, groesse: { breite: number; hoehe: number; kleinsteHoehe: number }, titel: string, wert: string): Schild {
  const hoch = Math.min(uebergang(zeit, ab, bewegung), 1 - uebergang(zeit, senken, bewegung));
  return {
    x: HALTEN.x, mitteY: HALTEN.mitteY + (1 - hoch) * 60, ...groesse, stabBis: HALTEN.hand,
    titel, wert, deckkraft: hoch * 1.6, hervor: true,
  };
}

function zeichneRichterSchilder(ctx: CanvasRenderingContext2D, b: SchauBild): void {
  const { programm, zeit, bewegung, erscheinung } = b;
  const e = programm.erscheinung;
  const n = Math.min(e.teile, erscheinung.teile.length);
  const reihe = reiheFuer(programm.gremium.length > 1, n);
  const gehalten: Schild[] = [];
  const gesteckt: Schild[] = [];

  // Erscheinung: je Teil ein Schild hochhalten, dann in die Reihe stecken; zuletzt die Summe hochhalten
  if (n > 0 && zeit >= e.beginn && zeit < e.ende + HEBEN) {
    const summeAb = e.beginn + n * SCHAU.erscheinungJeTeil;
    const weg = uebergang(zeit, e.ende, bewegung);
    for (let i = 0; i < n; i++) {
      const t = erscheinung.teile[i]!;
      const ab = e.beginn + i * SCHAU.erscheinungJeTeil;
      const fertig = ab + SCHAU.erscheinungJeTeil - HEBEN;
      const titel = ERSCHEINUNG_TEIL[t.teil].name;
      const wert = punkteText(t.punkte);
      if (zeit < ab) continue;
      if (zeit < fertig) {
        gehalten.push(hochgehalten(zeit, ab, Infinity, bewegung, { ...HALTEN, kleinsteHoehe: reihe.hoehe }, titel, wert));
        continue;
      }
      // Vom Halten in die Reihe: Lage und Größe gleiten hinüber
      const u = uebergang(zeit, fertig, bewegung);
      const zielX = reihe.von + i * reihe.abstand;
      const zielY = reihe.unten - reihe.pflock - reihe.hoehe / 2;
      const mix = (a: number, z: number) => a + (z - a) * u;
      gesteckt.push({
        x: mix(HALTEN.x, zielX), mitteY: mix(HALTEN.mitteY, zielY), breite: mix(HALTEN.breite, reihe.breite), hoehe: mix(HALTEN.hoehe, reihe.hoehe), kleinsteHoehe: reihe.hoehe,
        stabBis: mix(HALTEN.hand, reihe.unten), titel, wert, deckkraft: 1 - weg, hervor: false,
      });
    }
    if (zeit >= summeAb) gehalten.push(hochgehalten(zeit, summeAb + 0.15, e.ende - HEBEN, bewegung, SUMME, 'Erscheinung', punkteText(erscheinung.summe)));
  }

  // Wertungspause: das Schild (bzw. alle drei Tafeln im Gremium) mit den Punkten der Runde
  const pause = wertungspause(programm, zeit);
  if (pause && b.rundenPunkte[pause.runde] !== undefined) {
    const von = rundenBeginnDerPause(programm, pause.runde);
    const bis = programm.abschnitte[pause.runde + 1]?.beginn ?? Infinity;
    const einzel = b.gremiumRundenPunkte?.[pause.runde];
    if (programm.gremium.length > 1 && einzel && einzel.length === programm.gremium.length) {
      einzel.forEach((pkt, idx) => {
        const rx = GREMIUM_X[idx] ?? 480;
        const schild = hochgehalten(zeit, von + idx * 0.08, bis - HEBEN - 0.2, bewegung, { breite: 102, hoehe: 74, kleinsteHoehe: 74 }, `Runde ${pause.runde + 1}`, punkteText(pkt, true));
        gehalten.push({ ...schild, x: rx - 46 });
      });
    } else {
      gehalten.push(hochgehalten(zeit, von, bis - HEBEN - 0.2, bewegung, SUMME, `Runde ${pause.runde + 1}`, punkteText(b.rundenPunkte[pause.runde]!, true)));
    }
  }

  for (const s of gesteckt) papptafel(ctx, s, bewegung, zeit);
  for (const s of gehalten) papptafel(ctx, s, bewegung, zeit);
}

/** Beginn der Wertungspause nach Runde r (Ende der Runde). */
function rundenBeginnDerPause(programm: Programm, r: number): number {
  const m = programm.momente[r]!;
  return m.beginn + m.dauer + SCHAU.momentPause;
}

function zeichneRing(ctx: CanvasRenderingContext2D): void {
  // Schatten und Sand
  ctx.fillStyle = 'rgba(74, 48, 20, 0.18)';
  ctx.beginPath();
  ctx.ellipse(RING.x, RING.y + 10, RING.rx + 34, RING.ry + 34, 0, 0, Math.PI * 2);
  ctx.fill();
  const sand = ctx.createRadialGradient(RING.x, RING.y - 20, 40, RING.x, RING.y, RING.rx + 40);
  sand.addColorStop(0, '#f2dfb4');
  sand.addColorStop(1, '#dcc08a');
  ctx.fillStyle = sand;
  ctx.beginPath();
  ctx.ellipse(RING.x, RING.y, RING.rx + 26, RING.ry + 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Laufspur
  ctx.strokeStyle = 'rgba(140, 100, 50, 0.28)';
  ctx.lineWidth = 16;
  ctx.setLineDash([2, 10]);
  ctx.beginPath();
  ctx.ellipse(RING.x, RING.y, RING.rx, RING.ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Präsentationsteppich in der Mitte
  ctx.fillStyle = 'rgba(125, 44, 16, 0.85)';
  ctx.beginPath();
  ctx.ellipse(RING.x, RING.y + 58, 170, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c99a3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(RING.x, RING.y + 58, 160, 32, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.ellipse(RING.x, RING.y + 58, 146, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Zaunpfosten
  for (let i = 0; i < 40; i++) {
    const w = (i / 40) * Math.PI * 2;
    const px = RING.x + (RING.rx + 30) * Math.cos(w);
    const py = RING.y + (RING.ry + 30) * Math.sin(w);
    const s = 0.7 + 0.3 * ((Math.sin(w) + 1) / 2);
    ctx.fillStyle = '#7d5530';
    ctx.fillRect(px - 2.5 * s, py - 16 * s, 5 * s, 16 * s);
  }
  ctx.strokeStyle = '#8a6239';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(RING.x, RING.y - 12, RING.rx + 30, RING.ry + 30, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// ------------------------------------------------------------------ Drache

/** Wo der eigene Drache gerade steht: auf dem Ring oder (im Moment und in der Erscheinung) in der Ringmitte. */
function drachenOrt(b: SchauBild) {
  const { programm, zeit } = b;
  const { pos, phase } = schrittPosition(programm.schlaege, zeit);
  const ring = ringPunkt(pos);

  // Im Moment: in die Ringmitte, Richtung Richter
  const m = programm.momente[b.moment] ?? programm.momente.find((x) => zeit >= x.beginn - 0.1 && zeit <= x.beginn + x.dauer + SCHAU.momentPause);
  let mitteAnteil = 0;
  if (m) {
    const rein = glatt((zeit - m.beginn) / 0.6);
    const raus = glatt((m.beginn + m.dauer + SCHAU.momentPause - zeit) / 0.6);
    mitteAnteil = Math.min(rein, raus);
  }
  // In der Erscheinung steht der Drache in der Ringmitte und zeigt, was der Richter gerade bewertet
  const e = programm.erscheinung;
  const ersch = erscheinungsphase(programm, zeit);
  const teil = ersch?.schritt.art === 'teil' ? b.erscheinung.teile[ersch.schritt.teil]?.teil : undefined;
  const zeigt = teil ? ERSCHEINUNG_TEIL[teil] : null;
  const zeigtSeit = ersch?.seit ?? 0;
  if (e.teile > 0 && zeit < e.ende + 0.8) mitteAnteil = Math.max(mitteAnteil, glatt((e.ende + 0.8 - zeit) / 0.8));
  const ziel = { x: RING.x, y: RING.y + 60 };
  const x = ring.x + (ziel.x - ring.x) * mitteAnteil;
  const y = ring.y + (ziel.y - ring.y) * mitteAnteil;
  return { pos, phase, ring, mitteAnteil, x, y, ersch, zeigt, zeigtSeit };
}

function zeichneDrache(ctx: CanvasRenderingContext2D, b: SchauBild): void {
  const { programm, zeit, sprite } = b;
  if (!sprite) return;
  const { pos, phase, ring, mitteAnteil, x, y, ersch, zeigt, zeigtSeit } = drachenOrt(b);
  // Standard: einmal umdrehen, um sich von beiden Seiten zu zeigen
  const umgedreht = b.bewegung && zeigt?.drehen === true && zeigtSeit > 0.35 && zeigtSeit < 1.15;
  const nachRechts = (mitteAnteil > 0.5 || Math.sin(ring.winkel) > 0) !== umgedreht;
  const tiefe = tiefeBei(ring.winkel);
  const massstab = tiefe + (1.05 - tiefe) * mitteAnteil;

  // Schritt-Wippen (die Papierfigur wippt im Gang selbst), Stolpern, Unruhe
  const wippen = b.bewegung && !sprite.figur ? -Math.abs(Math.sin(Math.PI * phase)) * 5 * (1 - mitteAnteil) : 0;
  const seitStolpern = zeit - b.stolpernSeit;
  const stolpern = seitStolpern >= 0 && seitStolpern < 0.5 ? (1 - seitStolpern / 0.5) : 0;
  const unruhe = b.bewegung && !ersch ? programm.unruhe * Math.sin(zeit * 7.3) * Math.sin(zeit * 2.1) * 0.05 : 0;
  const drehung = (b.bewegung ? Math.sin(seitStolpern * 30) * 0.12 * stolpern : 0) + unruhe;

  const bb = sprite.breite * DRACHE_GROESSE * massstab;
  const bh = sprite.hoehe * DRACHE_GROESSE * massstab;

  // Schatten
  ctx.fillStyle = 'rgba(74, 48, 20, 0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, bb * 0.42, 10 * massstab, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lichtkegel im Moment
  if (mitteAnteil > 0) {
    const licht = ctx.createRadialGradient(x, y - bh * 0.4, 10, x, y - bh * 0.4, bb * 0.75);
    licht.addColorStop(0, `rgba(255, 245, 210, ${0.55 * mitteAnteil})`);
    licht.addColorStop(1, 'rgba(255, 245, 210, 0)');
    ctx.fillStyle = licht;
    ctx.fillRect(x - bb, y - bh * 1.4, bb * 2, bh * 1.8);
  }

  ctx.save();
  ctx.translate(x, y + wippen);
  ctx.rotate(drehung);
  if (!nachRechts) ctx.scale(-1, 1);
  const posiert = b.wahl && mitteAnteil > 0.5 ? glatt((zeit - b.wahl.zeit) / 0.4) : 0;
  const strecken = zeigt?.strecken && b.bewegung ? 0.05 * Math.sin(Math.PI * Math.min(1, zeigtSeit / SCHAU.erscheinungJeTeil)) : 0;
  const haltung = (b.wahl?.merkmal === 'haltung' ? 1 + 0.06 * posiert : 1) + strecken;
  ctx.scale(haltung, haltung);
  // Bezugspunkt des Bildes auf (x, y): bei der Papierfigur ihr Bodenpunkt, sonst unten in der Mitte
  const ursprung = sprite.figur?.boden ?? [0.5, 0.92];
  ctx.translate(-bb * ursprung[0], -bh * ursprung[1]);
  if (sprite.figur && b.bewegung) {
    ctx.scale(bb / sprite.breite, bh / sprite.hoehe);
    sprite.figur.zeichne(ctx, gangZyklen(pos, sprite.figur.gangWeite), mitteAnteil, zeit);
  } else {
    ctx.drawImage(sprite.bild, 0, 0, bb, bh);
  }
  ctx.restore();

  // Erscheinung: Funkeln an den Stellen, die der Richter gerade ansieht (nacheinander)
  if (zeigt) {
    zeigt.funkeln.forEach((stelle, i) => {
      const seit = zeigtSeit - 0.2 - i * 0.35;
      if (seit < 0 || seit > 1) return;
      const [sx0, sy0] = STELLEN[stelle];
      const sx = x + (nachRechts ? sx0 - ursprung[0] : ursprung[0] - sx0) * bb;
      const sy = y + (sy0 - ursprung[1]) * bh;
      funkeln(ctx, sx, sy, 18 + 22 * Math.sin(Math.PI * seit), zeit, b.bewegung);
    });
  }

  // Präsentation: Funkeln an der gezeigten Stelle
  if (b.wahl && posiert > 0) {
    const stelle = STELLEN[b.wahl.merkmal];
    const sx = x + (stelle[0] - ursprung[0]) * bb;
    const sy = y + (stelle[1] - ursprung[1]) * bh;
    funkeln(ctx, sx, sy, 26 + 30 * posiert, zeit, b.bewegung);
  }
}

/** Ungefähre Lage der Merkmale im Sprite (Anteile von Breite/Höhe, Drache blickt nach rechts). */
const STELLEN: Record<SchauMerkmal, [number, number]> = {
  hoerner: [0.84, 0.18],
  fluegel: [0.48, 0.14],
  muster: [0.5, 0.58],
  farbe: [0.6, 0.45],
  schwanz: [0.12, 0.62],
  haltung: [0.5, 0.4],
};

function funkeln(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, zeit: number, bewegung: boolean): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 236, 170, 0.95)';
  ctx.fillStyle = 'rgba(255, 246, 214, 0.9)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const w = (i / 7) * Math.PI * 2 + (bewegung ? zeit * 1.5 : 0);
    const rr = r * (0.6 + 0.4 * ((i * 37) % 10) / 10);
    const px = x + Math.cos(w) * rr;
    const py = y + Math.sin(w) * rr * 0.7;
    const g = 4 + ((i * 13) % 5);
    ctx.beginPath();
    ctx.moveTo(px - g, py);
    ctx.lineTo(px + g, py);
    ctx.moveTo(px, py - g);
    ctx.lineTo(px, py + g);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------------ Sprechblase

function sprechblase(ctx: CanvasRenderingContext2D, x: number, y: number, text: string): void {
  ctx.font = schriftImBild('schild', 17);
  const b = Math.min(360, ctx.measureText(text).width + 28);
  const h = 38;
  ctx.fillStyle = 'rgba(251, 246, 234, 0.97)';
  ctx.strokeStyle = 'rgba(74, 50, 28, 0.6)';
  ctx.lineWidth = 1.5;
  abgerundet(ctx, x, y - h / 2, b, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 4);
  ctx.lineTo(x - 14, y + 2);
  ctx.lineTo(x + 2, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a1f16';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 14, y + 1, b - 24);
}

export function richterSatz(qualitaet: number): string {
  if (qualitaet >= 0.99) return 'Prächtig!';
  if (qualitaet >= 0.5) return 'Hm, ordentlich.';
  return 'Na ja …';
}

// ------------------------------------------------------------------ Taktleiste

/**
 * Krallenabdruck eines Drachen: Ballen, drei gespreizte Zehen mit je einer sichelförmigen Kralle.
 * Gezeichnet um (x, y), etwa 24·s hoch, Größe über `s`.
 */
function kralle(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const by = y + 7 * s;
  ctx.beginPath();
  ctx.ellipse(x, by, 6 * s, 4.6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const w of [-0.5, 0, 0.5]) {
    const dx = Math.sin(w);
    const dy = -Math.cos(w);
    const nx = -dy;
    const ny = dx;
    const z = w === 0 ? 10 : 9;
    ctx.beginPath();
    ctx.ellipse(x + dx * z * s, by + dy * z * s, 2.3 * s, 3.6 * s, w, 0, Math.PI * 2);
    ctx.fill();
    // Kralle: Sichel ab der Zehenspitze, die Spitze leicht zur Mitte gebogen
    const a = z + 3.2;
    const b = z + 9;
    const ax = x + dx * a * s;
    const ay = by + dy * a * s;
    const tx = x + dx * b * s - nx * Math.sign(w) * 1.5 * s;
    const ty = by + dy * b * s - ny * Math.sign(w) * 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(ax - nx * 1.6 * s, ay - ny * 1.6 * s);
    ctx.quadraticCurveTo(x + dx * (a + 4) * s - nx * 1.4 * s, by + dy * (a + 4) * s - ny * 1.4 * s, tx, ty);
    ctx.quadraticCurveTo(x + dx * (a + 3) * s + nx * 0.6 * s, by + dy * (a + 3) * s + ny * 0.6 * s, ax + nx * 1.6 * s, ay + ny * 1.6 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function zeichneLeiste(ctx: CanvasRenderingContext2D, b: SchauBild): void {
  const { zeit, programm } = b;
  const L = LEISTE;
  const mitteY = L.y + L.h / 2;
  // Streifen
  ctx.fillStyle = 'rgba(251, 246, 234, 0.95)';
  ctx.strokeStyle = 'rgba(90, 62, 30, 0.55)';
  ctx.lineWidth = 2;
  abgerundet(ctx, L.x, L.y, L.b, L.h, 14);
  ctx.fill();
  ctx.stroke();

  // Zielmarke
  ctx.fillStyle = 'rgba(201, 154, 58, 0.25)';
  ctx.beginPath();
  ctx.arc(L.ziel, mitteY, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5714';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#5b4936';
  ctx.font = schriftImBild('schild', 12);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('Takt', L.ziel - 32, mitteY);

  // Noten (Krallenabdrücke)
  ctx.save();
  abgerundet(ctx, L.x + 2, L.y + 2, L.b - 4, L.h - 4, 12);
  ctx.clip();
  programm.schlaege.forEach((s, i) => {
    const x = L.ziel + (s - zeit) * L.pxProS;
    if (x < L.x - 30 || x > L.x + L.b + 30) return;
    const treffer = b.treffer.get(i);
    const vorbei = zeit > s + SCHAU.fenster;
    if (treffer) {
      // getroffen: Haken, verblasst
      const alter = Math.max(0, zeit - s);
      ctx.globalAlpha = Math.max(0, 1 - alter * 1.5);
      ctx.strokeStyle = '#48652a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 9, mitteY);
      ctx.lineTo(x - 2, mitteY + 8);
      ctx.lineTo(x + 11, mitteY - 9);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }
    if (vorbei) {
      // verpasst: Kreuz
      ctx.strokeStyle = 'rgba(161, 38, 27, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 7, mitteY - 7);
      ctx.lineTo(x + 7, mitteY + 7);
      ctx.moveTo(x + 7, mitteY - 7);
      ctx.lineTo(x - 7, mitteY + 7);
      ctx.stroke();
      return;
    }
    ctx.fillStyle = '#4a321c';
    kralle(ctx, x, mitteY, 1.25);
  });
  ctx.restore();

  // Rückmeldung
  if (b.rueckmeldung && zeit - b.rueckmeldung.zeit < 0.7) {
    const a = 1 - (zeit - b.rueckmeldung.zeit) / 0.7;
    const y = L.y - 26 - (b.bewegung ? (1 - a) * 10 : 0);
    ctx.globalAlpha = Math.min(1, a * 1.5);
    ctx.font = schriftImBild('anzeige', 20);
    const text = b.rueckmeldung.gut ? `${b.rueckmeldung.text}!` : b.rueckmeldung.text;
    const breite = ctx.measureText(text).width + 26;
    ctx.fillStyle = 'rgba(251, 246, 234, 0.95)';
    ctx.strokeStyle = b.rueckmeldung.gut ? '#48652a' : '#a1261b';
    ctx.lineWidth = 2;
    abgerundet(ctx, L.ziel - breite / 2, y - 17, breite, 34, 17);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = b.rueckmeldung.gut ? '#2f4419' : '#7d2c10';
    ctx.fillText(text, L.ziel, y + 1);
    ctx.globalAlpha = 1;
  }
}

/** Zeichnet die beiden Finalgegner im gemeinsamen Finalring „Best in Show“ links und rechts im Hintergrund (C10, ADR 0043). */
/**
 * Die Finalgegner laufen auf derselben Ringbahn im Takt mit, um je ein Drittel der Runde versetzt; in den Momenten
 * bleiben sie stehen, während der eigene Drache in der Mitte zeigt. `vorn`: nur die, die vor dem eigenen Drachen
 * laufen (näher am Betrachter), sonst nur die dahinter.
 */
function zeichneFinalGegner(ctx: CanvasRenderingContext2D, b: SchauBild, vorn: boolean): void {
  const gegner = b.finalGegner;
  if (!gegner || gegner.length === 0) return;
  const { pos } = schrittPosition(b.programm.schlaege, b.zeit);
  const eigen = drachenOrt(b);
  const eigenY = eigen.y;
  gegner.slice(0, 2).forEach((g, idx) => {
    const gpos = pos + ((idx + 1) * SCHRITTE_JE_RUNDE) / 3;
    const p = ringPunkt(gpos);
    if (p.y > eigenY !== vorn) return;
    const tiefe = tiefeBei(p.winkel);
    const richtung = Math.sin(p.winkel) > 0 ? 1 : -1;
    ctx.save();
    // Zeigt der eigene Drache in der Mitte, treten Gegner davor zurück, damit sie ihn nicht verdecken
    if (vorn) ctx.globalAlpha = 1 - 0.65 * eigen.mitteAnteil;
    ctx.translate(p.x, p.y);
    // Schatten auf dem Sand
    ctx.fillStyle = 'rgba(74, 48, 20, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 62 * tiefe, 14 * tiefe, 0, 0, Math.PI * 2);
    ctx.fill();
    let kopfHoehe = 104 * tiefe;
    if (g.sprite) {
      const sb = g.sprite.breite * DRACHE_GROESSE * tiefe;
      const sh = g.sprite.hoehe * DRACHE_GROESSE * tiefe;
      kopfHoehe = sh * 0.95;
      ctx.save();
      ctx.scale(richtung, 1);
      if (g.sprite.figur && b.bewegung) {
        const boden = g.sprite.figur.boden;
        ctx.translate(-sb * boden[0], -sh * boden[1]);
        ctx.scale(sb / g.sprite.breite, sh / g.sprite.hoehe);
        g.sprite.figur.zeichne(ctx, gangZyklen(gpos, g.sprite.figur.gangWeite), 0, b.zeit + idx * 1.3);
      } else {
        ctx.drawImage(g.sprite.bild, -sb / 2, -sh * 0.85, sb, sh);
      }
      ctx.restore();
    }
    // Kompaktes Namensfähnchen über dem Finalgegner
    ctx.font = schriftImBild('schild', 12);
    const tw = Math.min(130, ctx.measureText(g.name).width + 16);
    ctx.fillStyle = 'rgba(251, 246, 234, 0.9)';
    ctx.strokeStyle = 'rgba(74, 50, 28, 0.6)';
    ctx.lineWidth = 1.2;
    abgerundet(ctx, -tw / 2, -kopfHoehe - 22, tw, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2a1f16';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(g.name, 0, -kopfHoehe - 11, tw - 10);
    ctx.restore();
  });
}

// ------------------------------------------------------------------ Gesamtbild

export function zeichneSchau(ctx: CanvasRenderingContext2D, massstab: number, b: SchauBild): void {
  // Ganze Leinwand leeren: Ist sie höher als HOEHE × Maßstab, bliebe sonst die unterste Pixelzeile stehen.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(massstab, 0, 0, massstab, 0, 0);
  const gemalt = kulissenBild(b.kulisseBild);
  if (gemalt) {
    ctx.drawImage(gemalt, 0, 0, BREITE, HOEHE);
    zeichneRichter(ctx, b);
  } else {
    zeichneZelt(ctx, b.zeit, b.bewegung);
    zeichneRichter(ctx, b);
    zeichneRing(ctx);
  }
  zeichneFinalGegner(ctx, b, false);
  zeichneDrache(ctx, b);
  zeichneFinalGegner(ctx, b, true);
  zeichneLeiste(ctx, b);

  const { zeit, programm } = b;
  // Sprechblase des Richters: in der Erscheinung, was er gerade bewertet; in Momenten, worauf er achtet
  const m = programm.momente[b.moment];
  const ersch = erscheinungsphase(programm, zeit);
  if (ersch) {
    const teil = ersch.schritt.art === 'teil' ? b.erscheinung.teile[ersch.schritt.teil] : undefined;
    sprechblase(ctx, 530, 78, teil ? ERSCHEINUNG_TEIL[teil.teil].satz : `Erscheinung: ${punkteText(b.erscheinung.summe)} Punkte.`);
  } else if (m) {
    const text = b.wahl ? richterSatz(b.wahl.qualitaet) : `Ich achte auf: ${MERKMAL_INFO[m.blick].name}`;
    sprechblase(ctx, 530, 78, text);
  }

  // Countdown: im Vorlauf (nach der Erscheinung) und in der Wertungspause bis zum nächsten Takt
  const pause = wertungspause(programm, zeit);
  const ersterTakt = programm.abschnitte[0]?.beginn ?? programm.ende;
  const bisTakt = zeit >= programm.erscheinung.ende && zeit < ersterTakt ? ersterTakt - zeit : pause?.naechsterTakt ? pause.rest : null;
  if (bisTakt !== null) {
    const rest = Math.ceil(bisTakt - 1e-6);
    ctx.font = schriftImBild('anzeige', 84);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(251, 246, 234, 0.92)';
    ctx.strokeStyle = 'rgba(74, 50, 28, 0.8)';
    ctx.lineWidth = 6;
    ctx.strokeText(String(rest), RING.x, RING.y - 30);
    ctx.fillText(String(rest), RING.x, RING.y - 30);
  }
}
