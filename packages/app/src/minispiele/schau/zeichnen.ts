/**
 * Zeichnet die Ringvorführung (Canvas 2D, logische Größe 960 × 540).
 * Bühne wie ein Bilderbuch: Zeltwand mit Wimpeln, Richterpult, Sandring, Taktleiste.
 */
import type { SchauTeil } from '@drachen/kern';
import { MERKMAL_INFO } from './merkmale.ts';
import { type Programm, type RichterFigur, SCHAU_ABLAUF, type SchauMerkmal, type Treffer, erscheinungsphase, wertungspause } from './logik.ts';
import { aufTelefon } from '../../lib/geraet.ts';
import type { BildId } from '../../raeume/typen.ts';
import { kulissenBild } from '../kulissenbild.ts';
import {
  GREMIUM_PULT_UNTEN, GREMIUM_X, HALTEN, HEBEN, RICHTER_X, type RichterBild, type Tafel, hochgehalten, papptafel, uebergang, zeichnePult, zeichneRichterfigur,
} from '../richterpult.ts';
import { lesbareGroesse, schriftImBild } from '../schrift.ts';

export const BREITE = 960;
export const HOEHE = 540;

const RING = { x: 480, y: 336, rx: 384, ry: 100 };
/** Der Weg der Drachen: hin und her um die Mitte, `weite` nach jeder Seite. */
const BAHN = { x: 480, weite: 330 };
/** Feste Ebene eines Drachen auf dem gemalten Sand: Höhe seiner Füße und Größe. */
interface Ebene { y: number; groesse: number }
/**
 * Jeder Drache bleibt in seiner Ebene und wird unterwegs weder kleiner noch größer: vorn auf dem Sand, damit niemand
 * über Zaun und Tribüne läuft (Auftraggeber 2026-12-29). Die Finalgegner laufen hinter dem eigenen, der fernste zuerst.
 */
const EBENE_EIGEN: Ebene = { y: 446, groesse: 1 };
const EBENEN_GEGNER: readonly [Ebene, Ebene] = [{ y: 406, groesse: 0.86 }, { y: 426, groesse: 0.93 }];
const LEISTE = { x: 40, y: 470, b: 880, h: 54, ziel: 168, pxProS: 300 };
/**
 * Schritte je Weg hin und zurück: so viele, dass ein Drache im Takt (ein Schritt je Schlag) etwa einen bis zwei Gangzyklen je Schritt
 * geht, ohne dass seine Füße rutschen (vorher 16: Der Drache glitt mehr, als er ging).
 */
const SCHRITTE_HIN_UND_HER = 64;
/** Größe des Drachen in der vordersten Ebene (Anteil der Sprite-Größe). */
const DRACHE_GROESSE = 0.78;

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

// ------------------------------------------------------------------ Hilfen

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

function abgerundet(ctx: CanvasRenderingContext2D, x: number, y: number, b: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, b, h, r);
}

/**
 * Gangzyklen, die ein Drache bis zur Schrittposition `pos` geht: sein Weg geteilt durch die Strecke je Zyklus in
 * Bühnenpixeln. Rein, ohne Zustand.
 */
export function gangZyklen(pos: number, gangWeite: number, groesse = DRACHE_GROESSE): number {
  if (!(gangWeite > 0) || !(pos > 0)) return 0;
  const n = Math.max(1, Math.ceil(pos * 8)), d = pos / n;
  let weg = 0, vorher = bahnOrt(0).x;
  for (let i = 1; i <= n; i++) {
    const { x } = bahnOrt(i * d);
    weg += Math.abs(x - vorher);
    vorher = x;
  }
  return weg / (gangWeite * groesse);
}

/** Ort auf der Bahn zu einer (gleitenden) Schrittzahl; vor dem Umkehren wird der Drache langsamer. */
export function bahnOrt(schritte: number): { x: number; nachRechts: boolean } {
  const winkel = Math.PI * 0.62 - (schritte / SCHRITTE_HIN_UND_HER) * Math.PI * 2;
  return { x: BAHN.x + BAHN.weite * Math.cos(winkel), nachRechts: Math.sin(winkel) > 0 };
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
    const u = Math.min(1, (t - a) / SCHAU_ABLAUF.grundtakt);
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

function zeichneRichter(ctx: CanvasRenderingContext2D, b: SchauBild): void {
  const { programm, zeit, wahl, bewegung, richterBild, richterBilder, wahlQualitaeten } = b;
  const seit = wahl ? zeit - wahl.zeit : Infinity;
  const besetzung = programm.gremium.length > 1 ? 'gremium' : 'allein';
  const lage = (idx: number): number => (besetzung === 'gremium' ? GREMIUM_X[idx] : undefined) ?? RICHTER_X;

  // Figuren hinter dem Pult: nicken oder schütteln den Kopf zur Wahl
  programm.gremium.forEach((r, idx) => {
    const bild = richterBilder?.[r.figur] ?? richterBild;
    if (!bild) return;
    const q = wahlQualitaeten?.[idx] ?? wahl?.qualitaet ?? 0.5;
    const nicken = wahl && q >= 0.5 && bewegung && seit < 1.2 ? Math.sin(seit * 14 + idx) * 3 * (1 - seit / 1.2) : 0;
    const schuetteln = wahl && q < 0.5 && bewegung && seit < 1.2 ? Math.sin(seit * 16 + idx) * 4 * (1 - seit / 1.2) : 0;
    zeichneRichterfigur(ctx, bild, lage(idx), besetzung, { nicken, schuetteln });
  });

  // Schilder in der Hand des Richters / Gremiums (die Stäbe enden hinter dem Pult)
  zeichneRichterSchilder(ctx, b);
  programm.gremium.forEach((r, idx) => zeichnePult(ctx, lage(idx), besetzung, r.name));
}

// ------------------------------------------------------------------ Schilder des Richters

const SUMME = { breite: 132, hoehe: 90 };
/** Einzeltafel je Richter im Gremium. */
const EINZEL = { breite: 102, hoehe: 74 };
/** Bewertete Teile steckt er links vor dem Pult in einer Reihe in den Boden (`von`: Mitte der ersten Tafel). */
const REIHE = { von: 72, abstand: 60, unten: 196, breite: 56, hoehe: 40, pflock: 16 };
/** Auf dem Smartphone so groß, dass der Titel zu lesen ist; links vor dem Pult stehen sie dann in zwei Zeilen. */
const REIHE_TELEFON = { ...REIHE, von: 64, abstand: 108, unten: 238, breite: 104, hoehe: 62 };
/** Die Pulte des Gremiums reichen fast über die ganze Breite: Dort steckt die Reihe mittig davor, so weit unter ihrer Unterkante, dass sie nichts verdecken. */
const REIHE_GREMIUM = { abstandPult: 12 };

/** Maße der gesteckten Tafeln und je Tafel Mitte (`x`) und Fuß (`unten`); die letzte Zeile steht vorn. */
export function gesteckteReihe(n: number, gremium: boolean, telefon: boolean): typeof REIHE & { readonly plaetze: readonly { x: number; unten: number }[] } {
  const grund = telefon ? REIHE_TELEFON : REIHE;
  const unten = GREMIUM_PULT_UNTEN + REIHE_GREMIUM.abstandPult + grund.hoehe + grund.pflock;
  const reihe = gremium ? { ...grund, unten, von: BREITE / 2 - ((n - 1) * grund.abstand) / 2 } : grund;
  const jeZeile = telefon && !gremium ? Math.ceil(n / 2) : n;
  const plaetze = Array.from({ length: n }, (_, i) => {
    const zeilenDavor = Math.ceil(n / jeZeile) - 1 - Math.floor(i / jeZeile);
    return { x: reihe.von + (i % jeZeile) * reihe.abstand, unten: reihe.unten - zeilenDavor * (reihe.hoehe + reihe.pflock) };
  });
  return { ...reihe, plaetze };
}

/** Eine Tafel mit Titel und Punkten. */
interface Schild extends Tafel {
  /** Kleinste Höhe, die das Schild im Lauf hat (in der Reihe): danach richtet sich die Schrift des Titels. */
  readonly kleinsteHoehe: number;
  readonly titel: string;
  readonly wert: string;
}

/** Schriftgröße des Titels auf einem Schild dieser Höhe. */
const titelGroesse = (hoehe: number): number => lesbareGroesse(Math.round(hoehe * 0.21));

function punktetafel(ctx: CanvasRenderingContext2D, s: Schild, bewegung: boolean, zeit: number): void {
  papptafel(ctx, s, bewegung, zeit, () => {
    const b = s.breite, h = s.hoehe;
    ctx.fillStyle = '#55432f';
    ctx.font = schriftImBild('schild', titelGroesse(h), titelGroesse(s.kleinsteHoehe));
    ctx.fillText(s.titel, 0, -h * 0.27, b - 8);
    ctx.fillStyle = s.hervor ? '#a1261b' : '#2a1f16';
    ctx.font = schriftImBild('anzeige', Math.round(h * 0.48));
    ctx.fillText(s.wert, 0, h * 0.15, b - 8);
  });
}

function zeichneRichterSchilder(ctx: CanvasRenderingContext2D, b: SchauBild): void {
  const { programm, zeit, bewegung, erscheinung } = b;
  const e = programm.erscheinung;
  const n = Math.min(e.teile, erscheinung.teile.length);
  const reihe = gesteckteReihe(n, programm.gremium.length > 1, aufTelefon());
  const gehalten: Schild[] = [];
  const gesteckt: Schild[] = [];

  // Erscheinung: je Teil ein Schild hochhalten, dann in die Reihe stecken; zuletzt die Summe hochhalten
  if (n > 0 && zeit >= e.beginn && zeit < e.ende + HEBEN) {
    const summeAb = e.beginn + n * SCHAU_ABLAUF.erscheinungJeTeil;
    const weg = uebergang(zeit, e.ende, bewegung);
    for (let i = 0; i < n; i++) {
      const t = erscheinung.teile[i]!;
      const ab = e.beginn + i * SCHAU_ABLAUF.erscheinungJeTeil;
      const fertig = ab + SCHAU_ABLAUF.erscheinungJeTeil - HEBEN;
      const titel = ERSCHEINUNG_TEIL[t.teil].name;
      const wert = punkteText(t.punkte);
      if (zeit < ab) continue;
      if (zeit < fertig) {
        // blendet auf der Stelle ein, statt sich zu heben: Die Teile folgen schnell aufeinander
        gehalten.push({ ...hochgehalten(zeit, ab, Infinity, bewegung, HALTEN), mitteY: HALTEN.mitteY, kleinsteHoehe: reihe.hoehe, titel, wert });
        continue;
      }
      // Vom Halten in die Reihe: Lage und Größe gleiten hinüber
      const u = uebergang(zeit, fertig, bewegung);
      const ziel = reihe.plaetze[i]!;
      const zielY = ziel.unten - reihe.pflock - reihe.hoehe / 2;
      const mix = (a: number, z: number) => a + (z - a) * u;
      gesteckt.push({
        x: mix(HALTEN.x, ziel.x), mitteY: mix(HALTEN.mitteY, zielY), breite: mix(HALTEN.breite, reihe.breite), hoehe: mix(HALTEN.hoehe, reihe.hoehe), kleinsteHoehe: reihe.hoehe,
        stabBis: mix(HALTEN.hand, ziel.unten), titel, wert, deckkraft: 1 - weg, hervor: false,
      });
    }
    if (zeit >= summeAb) {
      gehalten.push({ ...hochgehalten(zeit, summeAb + 0.15, e.ende - HEBEN, bewegung, SUMME), kleinsteHoehe: SUMME.hoehe, titel: 'Erscheinung', wert: punkteText(erscheinung.summe) });
    }
  }

  // Wertungspause: das Schild (bzw. alle drei Tafeln im Gremium) mit den Punkten der Runde
  const pause = wertungspause(programm, zeit);
  if (pause && b.rundenPunkte[pause.runde] !== undefined) {
    const von = rundenBeginnDerPause(programm, pause.runde);
    const bis = programm.abschnitte[pause.runde + 1]?.beginn ?? Infinity;
    const einzel = b.gremiumRundenPunkte?.[pause.runde];
    if (programm.gremium.length > 1 && einzel && einzel.length === programm.gremium.length) {
      einzel.forEach((pkt, idx) => {
        const tafel = hochgehalten(zeit, von + idx * 0.08, bis - HEBEN - 0.2, bewegung, EINZEL);
        gehalten.push({ ...tafel, x: (GREMIUM_X[idx] ?? RICHTER_X) - 46, kleinsteHoehe: EINZEL.hoehe, titel: `Runde ${pause.runde + 1}`, wert: punkteText(pkt, true) });
      });
    } else {
      const tafel = hochgehalten(zeit, von, bis - HEBEN - 0.2, bewegung, SUMME);
      gehalten.push({ ...tafel, kleinsteHoehe: SUMME.hoehe, titel: `Runde ${pause.runde + 1}`, wert: punkteText(b.rundenPunkte[pause.runde]!, true) });
    }
  }

  for (const s of gesteckt) punktetafel(ctx, s, bewegung, zeit);
  for (const s of gehalten) punktetafel(ctx, s, bewegung, zeit);
}

/** Beginn der Wertungspause nach Runde r (Ende der Runde). */
function rundenBeginnDerPause(programm: Programm, r: number): number {
  const m = programm.momente[r]!;
  return m.beginn + m.dauer + SCHAU_ABLAUF.momentPause;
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

/** Wo der eigene Drache gerade steht: auf seiner Bahn oder (im Moment und in der Erscheinung) in der Ringmitte. */
function drachenOrt(b: SchauBild) {
  const { programm, zeit } = b;
  const { pos, phase } = schrittPosition(programm.schlaege, zeit);
  const bahn = bahnOrt(pos);

  // Im Moment: in die Ringmitte, Richtung Richter
  const m = programm.momente[b.moment] ?? programm.momente.find((x) => zeit >= x.beginn - 0.1 && zeit <= x.beginn + x.dauer + SCHAU_ABLAUF.momentPause);
  let mitteAnteil = 0;
  if (m) {
    const rein = glatt((zeit - m.beginn) / 0.6);
    const raus = glatt((m.beginn + m.dauer + SCHAU_ABLAUF.momentPause - zeit) / 0.6);
    mitteAnteil = Math.min(rein, raus);
  }
  // In der Erscheinung steht der Drache in der Ringmitte und zeigt, was der Richter gerade bewertet
  const e = programm.erscheinung;
  const ersch = erscheinungsphase(programm, zeit);
  const teil = ersch?.schritt.art === 'teil' ? b.erscheinung.teile[ersch.schritt.teil]?.teil : undefined;
  const zeigt = teil ? ERSCHEINUNG_TEIL[teil] : null;
  const zeigtSeit = ersch?.seit ?? 0;
  if (e.teile > 0 && zeit < e.ende + 0.8) mitteAnteil = Math.max(mitteAnteil, glatt((e.ende + 0.8 - zeit) / 0.8));
  const x = bahn.x + (BAHN.x - bahn.x) * mitteAnteil;
  return { pos, phase, bahn, mitteAnteil, x, y: EBENE_EIGEN.y, ersch, zeigt, zeigtSeit };
}

function zeichneDrache(ctx: CanvasRenderingContext2D, b: SchauBild): void {
  const { programm, zeit, sprite } = b;
  if (!sprite) return;
  const { pos, phase, bahn, mitteAnteil, x, y, ersch, zeigt, zeigtSeit } = drachenOrt(b);
  // Standard: einmal umdrehen, um sich von beiden Seiten zu zeigen
  const umgedreht = b.bewegung && zeigt?.drehen === true && zeigtSeit > 0.35 && zeigtSeit < 1.15;
  const nachRechts = (mitteAnteil > 0.5 || bahn.nachRechts) !== umgedreht;
  const massstab = EBENE_EIGEN.groesse;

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
  const strecken = zeigt?.strecken && b.bewegung ? 0.05 * Math.sin(Math.PI * Math.min(1, zeigtSeit / SCHAU_ABLAUF.erscheinungJeTeil)) : 0;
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

/** Linker Rand und Mitte der Sprechblase: neben der einen Richterin bzw. rechts neben dem dritten des Gremiums, über dem Pult. */
const SPRECHBLASE = { allein: { x: 530, y: 78 }, gremium: { x: 706, y: 122 } } as const;

function sprechblase(ctx: CanvasRenderingContext2D, gremium: boolean, text: string): void {
  const { x, y } = gremium ? SPRECHBLASE.gremium : SPRECHBLASE.allein;
  ctx.font = schriftImBild('schild', 17);
  const b = Math.min(360, BREITE - 6 - x, ctx.measureText(text).width + 28);
  const h = 38;
  ctx.fillStyle = 'rgba(251, 246, 234, 0.97)';
  ctx.strokeStyle = 'rgba(74, 50, 28, 0.6)';
  ctx.lineWidth = 1.5;
  // Blase und Zipfel in einem Zug, damit der Rand um beide läuft
  const [oben, unten, rechts, r] = [y - h / 2, y + h / 2, x + b, 12];
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + r, oben);
  ctx.arcTo(rechts, oben, rechts, unten, r);
  ctx.arcTo(rechts, unten, x, unten, r);
  ctx.arcTo(x, unten, x, oben, r);
  ctx.lineTo(x, y + 7);
  ctx.lineTo(x - 15, y + 2);
  ctx.lineTo(x, y - 4);
  ctx.arcTo(x, oben, rechts, oben, r);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineJoin = 'miter';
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
  ctx.font = schriftImBild('schild', lesbareGroesse(12));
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
    const vorbei = zeit > s + SCHAU_ABLAUF.fenster;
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

/**
 * Die beiden Gegner im gemeinsamen Finalring „Best in Show“ (C10, ADR 0043): Sie laufen im Takt mit, jeder in seiner
 * Ebene hinter dem eigenen Drachen und um je ein Drittel des Wegs versetzt. In den Momenten bleiben sie stehen, während
 * der eigene Drache in der Mitte zeigt.
 */
function zeichneFinalGegner(ctx: CanvasRenderingContext2D, b: SchauBild): void {
  const { pos } = schrittPosition(b.programm.schlaege, b.zeit);
  const groesseSchrift = lesbareGroesse(12);
  const schilder: (Namensschild & { readonly name: string })[] = [];
  EBENEN_GEGNER.forEach((ebene, idx) => {
    const g = b.finalGegner?.[idx];
    if (!g) return;
    const gpos = pos + ((idx + 1) * SCHRITTE_HIN_UND_HER) / 3;
    const p = bahnOrt(gpos), groesse = DRACHE_GROESSE * ebene.groesse;
    ctx.save();
    ctx.translate(p.x, ebene.y);
    // Schatten auf dem Sand
    ctx.fillStyle = 'rgba(74, 48, 20, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 62 * ebene.groesse, 14 * ebene.groesse, 0, 0, Math.PI * 2);
    ctx.fill();
    let kopfHoehe = 104 * ebene.groesse;
    if (g.sprite) {
      const sb = g.sprite.breite * groesse;
      const sh = g.sprite.hoehe * groesse;
      kopfHoehe = sh * 0.95;
      ctx.save();
      ctx.scale(p.nachRechts ? 1 : -1, 1);
      if (g.sprite.figur && b.bewegung) {
        const boden = g.sprite.figur.boden;
        ctx.translate(-sb * boden[0], -sh * boden[1]);
        ctx.scale(sb / g.sprite.breite, sh / g.sprite.hoehe);
        g.sprite.figur.zeichne(ctx, gangZyklen(gpos, g.sprite.figur.gangWeite, groesse), 0, b.zeit + idx * 1.3);
      } else {
        ctx.drawImage(g.sprite.bild, -sb / 2, -sh * 0.85, sb, sh);
      }
      ctx.restore();
    }
    ctx.restore();
    ctx.font = schriftImBild('schild', groesseSchrift);
    schilder.push({ name: g.name, x: p.x, unten: ebene.y - kopfHoehe, b: Math.min(130, ctx.measureText(g.name).width + 16) });
  });
  // erst alle Drachen, dann die Schilder: Kein Gegner läuft vor dem Namen des anderen
  zeichneNamensschilder(ctx, schilder, groesseSchrift);
}

/** Namensschild über einem Drachen: Mitte `x`, Unterkante `unten`, Breite `b`. */
export interface Namensschild { readonly x: number; readonly unten: number; readonly b: number }

/** Abstand zweier Namensschilder übereinander und der Weg, über den das obere vor der Begegnung aufsteigt. */
const SCHILD_ABSTAND = 4, SCHILD_ANLAUF = 60;

/**
 * Unterkanten der Schilder (Höhe `h`), sodass sich keine überdecken: Das untere bleibt, das obere steigt, je näher sie
 * sich kommen. Der Übergang ist weich, damit beim Vorbeilaufen nichts springt.
 */
export function versetzteSchilder(schilder: readonly Namensschild[], h: number): number[] {
  const unten = schilder.map((s) => s.unten);
  const vonUnten = schilder.map((_, k) => k).sort((a, b) => schilder[b]!.unten - schilder[a]!.unten);
  vonUnten.forEach((k, rang) => {
    for (const v of vonUnten.slice(0, rang)) {
      const luecke = Math.abs(schilder[k]!.x - schilder[v]!.x) - (schilder[k]!.b + schilder[v]!.b) / 2;
      const naehe = Math.min(1, Math.max(0, 1 - luecke / SCHILD_ANLAUF));
      const frei = unten[v]! - h - SCHILD_ABSTAND;
      if (unten[k]! > frei) unten[k] = unten[k]! + (frei - unten[k]!) * naehe * naehe * (3 - 2 * naehe);
    }
  });
  return unten;
}

function zeichneNamensschilder(ctx: CanvasRenderingContext2D, schilder: readonly (Namensschild & { readonly name: string })[], groesseSchrift: number): void {
  const h = Math.max(22, groesseSchrift * 1.5);
  const unten = versetzteSchilder(schilder, h);
  ctx.save();
  ctx.font = schriftImBild('schild', groesseSchrift);
  ctx.lineWidth = 1.2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  schilder.forEach((s, k) => {
    ctx.fillStyle = 'rgba(251, 246, 234, 0.9)';
    ctx.strokeStyle = 'rgba(74, 50, 28, 0.6)';
    abgerundet(ctx, s.x - s.b / 2, unten[k]! - h, s.b, h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2a1f16';
    ctx.fillText(s.name, s.x, unten[k]! - h / 2, s.b - 10);
  });
  ctx.restore();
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
  zeichneFinalGegner(ctx, b);
  zeichneDrache(ctx, b);
  zeichneLeiste(ctx, b);

  const { zeit, programm } = b;
  // Sprechblase des Richters: in der Erscheinung, was er gerade bewertet; in Momenten, worauf er achtet
  const m = programm.momente[b.moment];
  const gremium = programm.gremium.length > 1;
  const ersch = erscheinungsphase(programm, zeit);
  if (ersch) {
    const teil = ersch.schritt.art === 'teil' ? b.erscheinung.teile[ersch.schritt.teil] : undefined;
    sprechblase(ctx, gremium, teil ? ERSCHEINUNG_TEIL[teil.teil].satz : `Erscheinung: ${punkteText(b.erscheinung.summe)} Punkte.`);
  } else if (m) {
    const text = b.wahl ? richterSatz(b.wahl.qualitaet) : `Ich achte auf: ${MERKMAL_INFO[m.blick].name}`;
    sprechblase(ctx, gremium, text);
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
