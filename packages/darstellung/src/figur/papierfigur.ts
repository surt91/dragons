/**
 * Papierfigur: die Gliederfigur als Bilder. Jedes Glied wird einmal mit dem WebGL-Renderer gezeichnet und an den
 * Gelenken ausgeschnitten; danach braucht eine Bewegung keinen Renderdurchgang mehr – `zeichneFigur` setzt die Teile
 * in 2D mit den Matrizen einer gelösten Stellung zusammen. Der Leib (Schwanz – Rumpf – Hals) ist dabei kein Satz
 * starrer Teile, sondern eine Haut, die den Leibgliedern weich folgt (`haut.ts`); ebenso Ober- und Unterschenkel jedes
 * Beins, die sich am Knie beugen (`beinhaut.ts`). Nur das Skelett bleibt eine Kette starrer Knochen.
 *
 * Den Schatten zwischen den Teilen zeichnet die Bühne (hier), nicht das Bildmodell; eine gezeichnete Schnittkante gibt
 * es nicht, und Musterklammern an den Gelenken sind abgeschaltet, aber als Option vorhanden (ADR 0015).
 */
import type { Aussehen } from '@drachen/kern';
import type { Rechteck } from '../geometrie/typen.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import type { RaumBild } from '../webgl/bild.ts';
import { falteBreite, falteDeckung, falteFarbe, falteProfil } from '../webgl/kiefer.ts';
import { teilDateienFuer } from '../webgl/bedarf.ts';
import type { Befehl } from '../webgl/plan.ts';
import { type DrachenRenderer, standardRenderer } from '../webgl/renderer.ts';
import { bandUmrisse, zeichneBaender } from './baender.ts';
import { zeichneBodenschatten } from './bodenschatten.ts';
import { flammenUmrisse, zeichneFlamme } from './flamme.ts';
import type { BandSeite } from './kampf-namen.ts';
import { kampfzeichenPunkte, zeichneKampfzeichen } from './kampfzeichen.ts';
import { type Form, type GliederOptionen, type Gliederfigur, type Gruppe, type KopfSchicht, befehlsGrenzen, formGrenzen, gliederfigur } from './gliederung.ts';
import { type Hautauftrag, type Hautbild, type Unterlage, hautebeneSetzen, hautebenenVorbereiten, hautGrenzen, hautnetz, zeichneHautOhneSchatten } from './haut.ts';
import { BILD_UEBERABTASTUNG, RASTER_GRENZE, aufloesungsStufe, begrenzteStufe, mipStufe } from './stufen.ts';
import { type Mat, auf, mal, schiebe } from './matrix.ts';
import { type Papierschatten, mitTeilschatten } from './schatten.ts';
import type { Loesung } from './stellung.ts';

/** Bild eines Teils; (x, y) ist die linke obere Ecke im Raster der Figur (Pixel ab `rahmen.minX`, `rahmen.maxY`). */
export interface Teilbild {
  bild: HTMLCanvasElement;
  x: number;
  y: number;
}

export interface Papierfigur {
  glieder: Gliederfigur;
  /** Pixel je Welt-Einheit in den Teilbildern. */
  aufloesung: number;
  /** Je Glied (Index wie `glieder.teile`) das ausgeschnittene Bild; leer für die Leibglieder, wenn es eine Haut gibt. */
  bilder: Teilbild[];
  /** Leib (Schwanz – Rumpf – Hals) als eine verformte Haut; null: Leibglieder als starre Teile (Skelett). */
  haut: Hautbild | null;
  /** Je Bein (Index wie `glieder.beine`) Ober- und Unterschenkel als Haut; null: starre Knochen (Skelett). */
  beinhaut: (Hautbild | null)[];
  /** Je Flügel (Index wie `glieder.fluegel`) der Innenteil als Haut, die am Rücken bleibt; null: starres Teil. */
  fluegelhaut: (Hautbild | null)[];
  /** Kopfbild mit geschlossenen Augen, deckungsgleich mit dem Kopfteil. */
  kopfZu: HTMLCanvasElement;
  /** Abbildung vom Raster der Teilbilder in die Welt (y nach oben) und zurück. */
  rasterZuWelt: Mat;
  weltZuRaster: Mat;
  /** Kiefergelenk: Schichten des Kopfes im Fenster des Kopfteils; null ohne Kiefergelenk. */
  kiefer: KieferBilder | null;
}

/** Schichten des Kopfes (gleicher Zuschnitt wie das Kopfteil) und das Gelenk in dessen Pixeln. */
export interface KieferBilder {
  schichten: Record<KopfSchicht, HTMLCanvasElement>;
  drehpunkt: [number, number];
  maullinie: [number, number][];
  /** Hinterkante des Unterkiefers (für die Falte an der Wange) und Breite der Falte in Pixeln. */
  hinterkante: [number, number][];
  falteBreite: number;
}

export interface PapierfigurOptionen extends GliederOptionen {
  /**
   * Gewünschte Pixel je Welt-Einheit in den Teilbildern (Standard 2,5); gebaut wird die nächste Auflösungsstufe darüber
   * (`aufloesungsStufe`, höchstens √2-fach), bei sehr großen Figuren gesenkt, bis das Raster in `RASTER_GRENZE` passt.
   * Für einen Anzeigeort: `figurAufloesung(massstab, dichte, zweck)`.
   */
  aufloesung?: number;
  /**
   * Teilegruppen, die kein Bild bekommen (leer bleiben), etwa Beine und Flügel der Boxtür, die ganz hinter der Tür
   * stehen. Spart beim Aufbau die Hälfte der Teile; eine solche Figur taugt nur für Bilder ohne diese Gruppen.
   */
  ohneGruppen?: readonly Gruppe[];
  /**
   * Nur für feste Bilder mit geschlossenem Maul: ohne Kiefergelenk und – ohne `augenZu` – ohne Kopf mit geschlossenen
   * Augen (`kopfZu` ist dann das Kopfbild). Ferne Beine und Flügel (`fern`) bleiben bei `ohneFerne` leer (Porträts
   * blenden sie aus).
   */
  standbild?: { ohneFerne: boolean; augenZu?: boolean };
}

interface Fenster {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const leeresBild = (): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  return c;
};

/** Weltrechteck → Fenster im Raster der Figur mit Rand (Pixel); null, wenn es außerhalb liegt. */
type Fensterung = (w: Rechteck, rand: number) => Fenster | null;

/** Ausschnitt eines Teils im Raster: das Fenster seiner Ebene, bei Schnittformen auf diese verkleinert; null, wenn leer. */
function teilFenster(ebene: Fenster, formen: readonly Form[] | null | undefined, fenster: Fensterung): Fenster | null {
  if (!formen) return ebene;
  const w = formen.map(formGrenzen).reduce((a, b) => ({
    minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY),
  }));
  const m = fenster(w, 2);
  if (!m) return null;
  const f = { x0: Math.max(m.x0, ebene.x0), y0: Math.max(m.y0, ebene.y0), x1: Math.min(m.x1, ebene.x1), y1: Math.min(m.y1, ebene.y1) };
  return f.x1 > f.x0 && f.y1 > f.y0 ? f : null;
}

/** Eine gezeichnete Ebene im Raster der Figur: ihr Bild im Fenster `f` (Raster). */
interface Ebenenbild {
  /** Atlasseite, auf der die Ebene liegt, und ihre linke obere Ecke darin. */
  readonly bild: HTMLCanvasElement;
  readonly qx: number;
  readonly qy: number;
  readonly f: Fenster;
}

/**
 * Bild eines Teils aus seiner Ebene, bei Schnittformen auf deren Fläche beschnitten. Zugeschnitten wird auf das Fenster
 * der Ebene, geschnitten mit den Grenzen der Schnittformen – nicht auf die deckenden Pixel: Sie aus dem Grafikspeicher
 * zurückzulesen kostete beim Aufbau einer Figur mehr als alles Zeichnen (durchsichtige Ränder kosten fast nichts; den
 * Umriss der Figur misst der Schnappschuss mit einer Probe).
 */
function teilbildAus(
  eb: Ebenenbild | null, formen: readonly Form[] | null | undefined, fenster: Fensterung, px: (p: Punkt) => [number, number], s: number,
): Teilbild {
  const f = eb && teilFenster(eb.f, formen, fenster);
  if (!eb || !f) return { bild: leeresBild(), x: 0, y: 0 };
  const bild = document.createElement('canvas');
  bild.width = f.x1 - f.x0;
  bild.height = f.y1 - f.y0;
  const ctx = bild.getContext('2d');
  if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
  if (formen) {
    const x0 = f.x0, y0 = f.y0;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    for (const form of formen) formZeichnen(ctx, form, (p) => { const q = px(p); return [q[0] - x0, q[1] - y0]; }, s);
    ctx.globalCompositeOperation = 'source-in';
  }
  const b = eb.f.x1 - eb.f.x0, h = eb.f.y1 - eb.f.y0;
  ctx.drawImage(eb.bild, eb.qx, eb.qy, b, h, eb.f.x0 - f.x0, eb.f.y0 - f.y0, b, h);
  return { bild, x: f.x0, y: f.y0 };
}

/** Zeichnet eine Schnittform als Maske; der Kontext ist auf das Raster der Figur verschoben. */
function formZeichnen(ctx: CanvasRenderingContext2D, f: Form, px: (p: Punkt) => [number, number], s: number): void {
  const kreis = (m: Punkt, r: number): void => {
    const [x, y] = px(m);
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.5, r * s), 0, Math.PI * 2);
    ctx.fill();
  };
  const vieleck = (punkte: readonly Punkt[], aufblasen: number): void => {
    if (punkte.length < 3) return;
    ctx.beginPath();
    punkte.forEach((p, i) => {
      const [x, y] = px(p);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    if (aufblasen > 0) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2 * aufblasen * s;
      ctx.stroke();
    }
  };
  if (f.art === 'kreis') kreis(f.mitte, f.radius);
  else if (f.art === 'vieleck') vieleck(f.punkte, f.aufblasen);
  else {
    const dx = f.b[0] - f.a[0], dy = f.b[1] - f.a[1];
    const l = Math.hypot(dx, dy) || 1;
    const n: Punkt = [-dy / l, dx / l];
    vieleck([
      [f.a[0] + n[0] * f.ra, f.a[1] + n[1] * f.ra], [f.b[0] + n[0] * f.rb, f.b[1] + n[1] * f.rb],
      [f.b[0] - n[0] * f.rb, f.b[1] - n[1] * f.rb], [f.a[0] - n[0] * f.ra, f.a[1] - n[1] * f.ra],
    ], 0);
    kreis(f.a, f.ra);
    kreis(f.b, f.rb);
  }
}

/**
 * Bekommt der Leib eine Haut? Fleisch ja; das Skelett bleibt eine Kette starrer Knochen (Wirbel biegen sich nicht).
 */
const hatHaut = (g: Gliederfigur): boolean => !g.skelett;

/** Glieder, die über eine Haut gezeichnet werden und kein eigenes Bild haben (Leibglieder, Ober- und Unterschenkel). */
function hautTeile(f: { glieder: Gliederfigur; haut: unknown; beinhaut: readonly unknown[]; fluegelhaut: readonly unknown[] }): Set<number> {
  const aus = new Set(f.haut ? f.glieder.leib : []);
  f.glieder.beine.forEach((b, k) => { if (f.beinhaut[k]) aus.add(b.oben).add(b.unten); });
  f.glieder.fluegel.forEach((r, k) => { if (f.fluegelhaut[k]) aus.add(r.innen); });
  return aus;
}

/** Zeichnet alle Teile einer Gliederfigur einmal mit dem Renderer und schneidet sie aus. */
export function papierfigur(renderer: DrachenRenderer, aussehen: Aussehen | Gliederfigur, optionen: PapierfigurOptionen = {}): Papierfigur {
  const schritte = papierfigurSchritte(renderer, aussehen, optionen);
  let s = schritte.next();
  while (!s.done) s = schritte.next();
  return s.value;
}

/**
 * Wie `papierfigur`, aber in kleinen Schritten: Der Generator hält nach dem Zerlegen und nach jedem Teil an (ein
 * Schritt dauert wenige Millisekunden). Wer zwischen den Schritten dem Browser Zeit gibt, baut viele Drachen auf, ohne
 * dass die Oberfläche hängt. Zwischen zwei Schritten darf der Renderer anderes zeichnen.
 */
export function* papierfigurSchritte(
  renderer: DrachenRenderer, aussehen: Aussehen | Gliederfigur, optionen: PapierfigurOptionen = {},
): Generator<void, Papierfigur, void> {
  const g = 'teile' in aussehen ? aussehen : gliederfigur(aussehen, optionen);
  yield;
  const r = g.rahmen;
  const s = begrenzteStufe(aufloesungsStufe(optionen.aufloesung ?? 2.5), r);
  const breite = Math.ceil((r.maxX - r.minX) * s), hoehe = Math.ceil((r.maxY - r.minY) * s);
  const px = (p: Punkt): [number, number] => [(p[0] - r.minX) * s, (r.maxY - p[1]) * s];
  /** Weltrechteck → Fenster im Raster, auf ganze Pixel gerundet und auf den Rahmen beschnitten. */
  const fenster = (w: Rechteck, rand: number): Fenster | null => {
    const f = {
      x0: Math.max(0, Math.floor((w.minX - r.minX) * s) - rand), y0: Math.max(0, Math.floor((r.maxY - w.maxY) * s) - rand),
      x1: Math.min(breite, Math.ceil((w.maxX - r.minX) * s) + rand), y1: Math.min(hoehe, Math.ceil((r.maxY - w.minY) * s) + rand),
    };
    return f.x1 > f.x0 && f.y1 > f.y0 ? f : null;
  };

  const weg = new Set(optionen.ohneGruppen ?? []);
  const ohneFerne = optionen.standbild?.ohneFerne ?? false;
  /** Bleibt das Teil leer (Gruppe weggelassen oder fernes Glied im Porträt)? */
  const leer = (t: Gliederfigur['teile'][number]): boolean =>
    weg.has(t.gruppe) || (ohneFerne && t.fern && (t.gruppe === 'bein' || t.gruppe === 'fluegel'));
  const mitHaut = hatHaut(g);
  const beinHaut = g.beine.map((b) => b.haut !== null && !leer(g.teile[b.oben]!));
  const fluegelHaut = g.fluegel.map((r) => r.haut !== null && !leer(g.teile[r.innen]!));
  const ohneBild = hautTeile({ glieder: g, haut: mitHaut, beinhaut: beinHaut, fluegelhaut: fluegelHaut });
  const auftraege: Ebenenauftrag[] = [];
  for (const k of benoetigteEbenen(g, { mitHaut, beinHaut, fluegelHaut, ohneBild, leer })) {
    const befehle = g.ebenen[k] ?? [], grenzen = befehlsGrenzen(befehle), f = grenzen && fenster(grenzen, 2);
    if (f) auftraege.push({ schluessel: k, befehle, f });
  }
  const kopfTeil = g.teile[g.kopf]!, sb = optionen.standbild;
  const kopfEbene = auftraege.find((a) => a.schluessel === kopfTeil.ebene);
  const kf = kopfEbene && !leer(kopfTeil) ? teilFenster(kopfEbene.f, kopfTeil.formen, fenster) : null;
  if (kf) auftraege.push(...kopfAuftraege(g, kf, { augenZu: !sb || sb.augenZu === true, kiefer: !sb }));
  const ebenen = ebenenZeichnen(renderer, g, auftraege, s);
  yield;

  const teilbild = (teil: Pick<Gliederfigur['teile'][number], 'ebene' | 'formen'>): Teilbild =>
    teilbildAus(ebenen.get(teil.ebene) ?? null, teil.formen, fenster, px, s);
  // Leib als eine Haut (ungeschnitten bis auf den Umriss); die Leibglieder brauchen dann kein eigenes Bild
  let haut: Hautbild | null = null;
  if (mitHaut) {
    const hb = teilbild({ ebene: g.teile[g.leib[g.wurzel]!]!.ebene, formen: g.haut.formen });
    haut = { ...hb, netz: hautnetz(g) };
    yield;
  }
  // Beine: Ober- und Unterschenkel als eine Haut je Bein
  const beinhaut: (Hautbild | null)[] = [];
  for (const [k, b] of g.beine.entries()) {
    beinhaut.push(b.haut && beinHaut[k] ? { ...teilbild({ ebene: g.teile[b.oben]!.ebene, formen: b.haut.formen }), netz: b.haut.netz } : null);
    yield;
  }
  // Flügel: Arm und innere Membran als Haut, deren Rand am Rücken bleibt
  const fluegelhaut: (Hautbild | null)[] = [];
  for (const [k, r] of g.fluegel.entries()) {
    fluegelhaut.push(r.haut && fluegelHaut[k] ? { ...teilbild(g.teile[r.innen]!), netz: r.haut } : null);
    yield;
  }
  const bilder: Teilbild[] = [];
  for (const [i, teil] of g.teile.entries()) {
    const ohne = ohneBild.has(i) || leer(teil);
    bilder.push(ohne ? { bild: leeresBild(), x: 0, y: 0 } : teilbild(teil));
    if (!ohne) yield;
  }
  const kt = bilder[g.kopf]!;
  /** Eine der Schichten aus `kopfAuftraege`, deckungsgleich mit dem Kopfteil. */
  const schicht = (schluessel: string): HTMLCanvasElement => {
    const eb = ebenen.get(schluessel);
    return eb ? teilbildAus(eb, null, fenster, px, s).bild : leinwand(kt.bild.width, kt.bild.height);
  };
  const kopfZu = !sb || sb.augenZu ? schicht(KOPF_ZU) : kt.bild;
  yield;
  const kiefer = sb ? null : kieferBilder(g, kt, schicht, px, s);

  return {
    glieder: g, aufloesung: s, bilder, haut, beinhaut, fluegelhaut, kopfZu, rasterZuWelt: [1 / s, 0, 0, -1 / s, r.minX, r.maxY],
    weltZuRaster: [s, 0, 0, -s, -r.minX * s, r.maxY * s], kiefer,
  };
}

/** Ebenen, aus denen die Figur Teile schneidet: Häute und die Teile mit eigenem Bild. */
function benoetigteEbenen(g: Gliederfigur, w: {
  mitHaut: boolean; beinHaut: readonly boolean[]; fluegelHaut: readonly boolean[]; ohneBild: ReadonlySet<number>;
  leer: (t: Gliederfigur['teile'][number]) => boolean;
}): Set<string> {
  const aus = new Set<string>();
  if (w.mitHaut) aus.add(g.teile[g.leib[g.wurzel]!]!.ebene);
  g.beine.forEach((b, k) => { if (w.beinHaut[k]) aus.add(g.teile[b.oben]!.ebene); });
  g.fluegel.forEach((r, k) => { if (w.fluegelHaut[k]) aus.add(g.teile[r.innen]!.ebene); });
  g.teile.forEach((t, i) => { if (!w.ohneBild.has(i) && !w.leer(t)) aus.add(t.ebene); });
  return aus;
}

/** Eine zu zeichnende Ebene: ihre Befehle und ihr Fenster im Raster. */
interface Ebenenauftrag { schluessel: string; befehle: Befehl[]; f: Fenster }

/** Schlüssel der Kopfschichten neben den Ebenen der Figur (`Gliederfigur.ebenen`). */
const KOPF_ZU = 'kopf:zu';
const kieferSchluessel = (name: string): string => `kopf:kiefer:${name}`;

/**
 * Kopf mit geschlossenen Augen und Schichten des Kiefergelenks, alle im Fenster des Kopfteils. Sie entstehen mit den
 * Ebenen auf denselben Atlasseiten: Als einzelne Bilder waren sie neun von zehn Kopien aus der WebGL-Leinwand und
 * auf Handys der größte Posten beim Laden (ADR 0066).
 */
function kopfAuftraege(g: Gliederfigur, f: Fenster, was: { augenZu: boolean; kiefer: boolean }): Ebenenauftrag[] {
  const aus: Ebenenauftrag[] = was.augenZu ? [{ schluessel: KOPF_ZU, befehle: g.kopfZu, f }] : [];
  if (was.kiefer && g.kiefer) for (const [name, befehle] of Object.entries(g.kiefer.schichten)) aus.push({ schluessel: kieferSchluessel(name), befehle, f });
  return aus.filter((a) => a.befehle.length > 0);
}

/**
 * Zeichnet die Ebenen in einem Durchgang auf Atlasseiten (F8: statt je Ebene eine eigene Leinwand und Kopie), jede eng
 * gefasst und deckungsgleich mit dem Raster.
 */
function ebenenZeichnen(renderer: DrachenRenderer, g: Gliederfigur, auftraege: readonly Ebenenauftrag[], s: number): Map<string, Ebenenbild> {
  const r = g.rahmen;
  const orte = renderer.zeichneAtlas(auftraege.map(({ befehle, f }) => {
    const b = f.x1 - f.x0, h = f.y1 - f.y0;
    return { plan: { ...g.plan, befehle }, breite: b, hoehe: h, massstab: s, mitte: [r.minX + (f.x0 + b / 2) / s, r.maxY - (f.y0 + h / 2) / s] as Punkt };
  }));
  return new Map(auftraege.map((e, i) => [e.schluessel, { bild: orte[i]!.bild, qx: orte[i]!.x, qy: orte[i]!.y, f: e.f }]));
}

/** Schichten des Kiefergelenks und seine Maße im Kopfteil `kt`; null ohne Kiefer. */
function kieferBilder(
  g: Gliederfigur, kt: Teilbild, schicht: (schluessel: string) => HTMLCanvasElement, px: (p: Punkt) => [number, number], s: number,
): KieferBilder | null {
  if (!g.kiefer) return null;
  const schichten = {} as Record<KopfSchicht, HTMLCanvasElement>;
  for (const name of Object.keys(g.kiefer.schichten) as KopfSchicht[]) schichten[name] = schicht(kieferSchluessel(name));
  const lokal = (p: Punkt): [number, number] => { const q = px(p); return [q[0] - kt.x, q[1] - kt.y]; };
  const l = g.kiefer.lage;
  return {
    schichten, drehpunkt: lokal(l.drehpunkt), maullinie: l.maullinie.map(lokal), hinterkante: l.hinterkante.map(lokal),
    falteBreite: falteBreite(l.maullinie) * s,
  };
}

/** Papierfigur mit dem gemeinsamen Renderer; lädt vorher die Teile des Drachen. */
export async function renderePapierfigur(aussehen: Aussehen | Gliederfigur, optionen: PapierfigurOptionen = {}): Promise<Papierfigur> {
  const r = await standardRenderer();
  await r.laden(teilDateienFuer('teile' in aussehen ? aussehen.aussehen : aussehen, { skelett: optionen.skelett }));
  return papierfigur(r, aussehen, optionen);
}

// ------------------------------------------------------------------ Zeichnen in 2D

export type { Papierschatten };
/** Der gewählte leichte Schatten (ADR 0015), für ein Bild in CSS-Pixeln; bei höherer Pixeldichte mit `skaliert` anpassen. */
export const SCHATTEN_LEICHT: Papierschatten = { farbe: 'rgba(50, 32, 10, 0.28)', weich: 5, dx: 1.5, dy: 2.5 };
export const SCHATTEN_DEUTLICH: Papierschatten = { farbe: 'rgba(50, 32, 10, 0.5)', weich: 9, dx: 3, dy: 5 };
export const skaliert = (s: Papierschatten, faktor: number): Papierschatten => ({ farbe: s.farbe, weich: s.weich * faktor, dx: s.dx * faktor, dy: s.dy * faktor });

export interface ZeichenOptionen {
  /** Abbildung Welt → Koordinaten des Kontexts (vor dessen eigener Transformation), siehe `weltAbbildung`. */
  abbildung: Mat;
  /** Schatten zwischen den Teilen (Standard: leicht); null = aus. */
  schatten?: Papierschatten | null;
  /** Musterklammern an den Gelenken (Standard: nein). Sie sind nicht Teil der Teilbilder und lassen sich jederzeit zuschalten. */
  klammern?: boolean;
  /** Teile auseinanderziehen (0 … 1), um den Aufbau zu zeigen; die Leibhaut bleibt dabei an ihrem Ort. */
  auseinander?: number;
  /** Drehpunkte markieren (zum Prüfen). */
  gelenke?: boolean;
  /** Bänder des Kampfs in der Farbe dieser Seite (Standard: keine Bänder). Welche fest sind, steht in der Stellung. */
  baender?: BandSeite | null;
  /** Anderes Bild für ein Teil, etwa mit Schnittkante: Bild und Versatz (Pixel, um die es über das Teilbild hinausragt). */
  teilbild?: (index: number, augenZu: boolean) => { bild: CanvasImageSource; versatz: number } | undefined;
  /** Teile, die nicht gezeichnet werden (Indizes in `glieder.teile`), etwa ferne Glieder im Porträt. */
  ohne?: ReadonlySet<number>;
  /**
   * Schnittkante (Welt): Die Teile `frei` erscheinen ganz, alle anderen nur über der Kante und hinter ihr nur rechts
   * von `hinten` – an der Boxtür bleiben so Hals und Kopf, der vor der Tür hängen darf, während Leib, Rücken und
   * Schwanz hinter der Tür verschwinden.
   */
  kante?: Schnittkante;
}

/** Schnittkante der Zeichnung, siehe `ZeichenOptionen.kante`. */
export interface Schnittkante {
  /** Welt-y der waagrechten Kante. */
  y: number;
  /** Welt-x, links davon ist über der Kante nichts außer den freien Teilen zu sehen (−∞: keine Grenze). */
  hinten: number;
  /** Teile, die ganz zu sehen sind. */
  frei: ReadonlySet<number>;
}

/**
 * Abbildung Welt → Bild: `massstab` Pixel je Welt-Einheit, der Weltpunkt (x, 0) am Boden landet auf `boden`.
 * `gespiegelt`: Blick nach links.
 */
export function weltAbbildung(massstab: number, boden: Punkt, weltX = 0, gespiegelt = false): Mat {
  const sx = gespiegelt ? -massstab : massstab;
  return [sx, 0, 0, -massstab, boden[0] - weltX * sx, boden[1]];
}

function klammer(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#f6e3a1');
  g.addColorStop(0.55, '#c9a04a');
  g.addColorStop(1, '#7a5a1f');
  ctx.save();
  ctx.shadowColor = 'rgba(40, 25, 5, 0.45)';
  ctx.shadowBlur = r * 0.8;
  ctx.shadowOffsetY = r * 0.25;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(70, 48, 12, 0.7)';
  ctx.lineWidth = Math.max(0.6, r * 0.14);
  ctx.stroke();
}

/** Setzt die Figur in einer gelösten Stellung aus ihren Teilen zusammen. Kein Renderdurchgang, nur `drawImage`. */
export function zeichneFigur(ctx: CanvasRenderingContext2D, ganz: Papierfigur, loesung: Loesung, optionen: ZeichenOptionen): void {
  if (optionen.kante) return zeichneMitKante(ctx, ganz, loesung, { ...optionen, kante: optionen.kante });
  // Teile nie stark verkleinert in einem Schritt: die Mip-Stufe, die zur Zielgröße passt (Ersatzbilder gehören zur ganzen Figur)
  const figur = optionen.teilbild ? ganz : mipStufe(ganz, zielAufloesung(ctx, optionen.abbildung));
  const g = figur.glieder, V = optionen.abbildung, L = figur.rasterZuWelt;
  const schatten = optionen.schatten === undefined ? SCHATTEN_LEICHT : optionen.schatten;
  const auseinander = optionen.auseinander ?? 0;
  const massstab = Math.hypot(V[0], V[1]);
  const bb = g.geo.bbox;
  const mitte: Punkt = [(bb.minX + bb.maxX) / 2, (bb.minY + bb.maxY) / 2];
  // Bänder und gesträubte Schuppen liegen auf dem Leib, unter den nahen Beinen, dem Kopf und dem nahen Flügel
  const letzterLeib = g.leib[g.leib.length - 1]!;
  // Der Rückenkamm liegt mit Haut auf ihrer Ebene (ein Schatten für beide)
  const kamm = new Set(figur.haut ? g.anhang.map((x) => x.teil) : []);
  const ohneBild = hautTeile(figur);
  const hautAn = hautStellen(ctx, figur, loesung, V, schatten);
  // Klammern liegen auf ihrer Teilegruppe: erst alle Teile der Gruppe, dann ihre Klammern
  let offen: { x: number; y: number; r: number }[] = [];
  let gruppe = '';
  const klammernZeichnen = (): void => {
    offen.forEach((k) => klammer(ctx, k.x, k.y, k.r));
    offen = [];
  };
  for (const i of g.reihenfolge) {
    if (optionen.ohne?.has(i)) continue;
    const teil = g.teile[i]!, tb = figur.bilder[i]!;
    const schluessel = `${teil.gruppe}-${teil.fern}`;
    if (schluessel !== gruppe) {
      klammernZeichnen();
      gruppe = schluessel;
    }
    let Z = loesung.zeichnen[i]!, G = loesung.lage[i]!;
    if (auseinander > 0) {
      const c = auf(G, auf(L, [tb.x + tb.bild.width / 2, tb.y + tb.bild.height / 2]));
      const weg = schiebe((c[0] - mitte[0]) * auseinander, (c[1] - mitte[1]) * auseinander);
      Z = mal(weg, Z);
      G = mal(weg, G);
    }
    const hautHier = hautAn.get(i);
    if (hautHier) hautHier();
    else if (!kamm.has(i) && !ohneBild.has(i)) teilZeichnen(ctx, figur, i, V, mal(V, mal(Z, L)), loesung, schatten, optionen.teilbild);
    if (teil.klammer > 0 && (optionen.klammern || optionen.gelenke)) {
      const q = auf(mal(V, G), teil.gelenk);
      if (optionen.klammern) offen.push({ x: q[0], y: q[1], r: Math.max(1.6, teil.klammer * massstab) });
      if (optionen.gelenke) {
        ctx.fillStyle = '#d0202a';
        ctx.fillRect(q[0] - 2, q[1] - 2, 4, 4);
      }
    }
    if (i === letzterLeib) {
      zeichneKampfzeichen(ctx, g, loesung, V, 'leib');
      if (optionen.baender) zeichneBaender(ctx, g, loesung, V, optionen.baender, false);
    }
  }
  klammernZeichnen();
  zeichneFlamme(ctx, g, loesung, V, schatten);
  zeichneKampfzeichen(ctx, g, loesung, V, 'oben');
  if (optionen.baender) zeichneBaender(ctx, g, loesung, V, optionen.baender, true);
}

/** Gerätepixel je Welt-Einheit, in denen die Figur im Kontext erscheint (Abbildung samt Transformation des Kontexts). */
function zielAufloesung(ctx: CanvasRenderingContext2D, V: Mat): number {
  const m = ctx.getTransform();
  const P = mal([m.a, m.b, m.c, m.d, m.e, m.f], V);
  return Math.sqrt(Math.abs(P[0] * P[3] - P[1] * P[2]));
}

/**
 * Häute der Figur, je an der Stelle ihres Teils in der Zeichenreihenfolge: der Leib an der des ersten Leibglieds (die
 * Leibglieder folgen aufeinander), jede Beinhaut an der des Oberschenkels. Mit Schatten entstehen alle vorab auf einer
 * gemeinsamen Leinwand der Figur und werden dann einzeln mit ihrem Schatten gesetzt.
 */
/**
 * Zeichnung mit Schnittkante: erst alle Teile außer den freien, beschnitten auf den Bereich über der Kante und rechts
 * von `hinten` (Clip-Rechteck in Weltkoordinaten), dann die freien Teile ganz.
 */
function zeichneMitKante(
  ctx: CanvasRenderingContext2D, figur: Papierfigur, loesung: Loesung, optionen: ZeichenOptionen & { kante: Schnittkante },
): void {
  const { kante, ...rest } = optionen, V = optionen.abbildung, weit = 1e5;
  const ohneFrei = new Set<number>(rest.ohne);
  kante.frei.forEach((i) => ohneFrei.add(i));
  ctx.save();
  const vorher = ctx.getTransform();
  ctx.transform(V[0], V[1], V[2], V[3], V[4], V[5]);
  ctx.beginPath();
  const x0 = Math.max(-weit, kante.hinten);
  ctx.rect(x0, kante.y, weit - x0, weit);
  ctx.setTransform(vorher);
  ctx.clip();
  zeichneFigur(ctx, figur, loesung, { ...rest, ohne: ohneFrei });
  ctx.restore();
  if (kante.frei.size === 0) return;
  const nurFrei = new Set<number>(rest.ohne);
  figur.glieder.teile.forEach((_, i) => { if (!kante.frei.has(i)) nurFrei.add(i); });
  zeichneFigur(ctx, figur, loesung, { ...rest, ohne: nurFrei });
}

function hautStellen(
  ctx: CanvasRenderingContext2D, figur: Papierfigur, loesung: Loesung, V: Mat, schatten: Papierschatten | null,
): Map<number, () => void> {
  const g = figur.glieder, leib = new Set(g.leib);
  const auftraege: { teil: number; auftrag: Hautauftrag }[] = [];
  const ersterLeib = g.reihenfolge.find((i) => leib.has(i));
  if (figur.haut && ersterLeib !== undefined) auftraege.push({ teil: ersterLeib, auftrag: { haut: figur.haut, unter: kammUnterlagen(figur, loesung) } });
  g.beine.forEach((b, k) => { const h = figur.beinhaut[k]; if (h) auftraege.push({ teil: b.oben, auftrag: { haut: h, unter: [] } }); });
  g.fluegel.forEach((r, k) => { const h = figur.fluegelhaut[k]; if (h) auftraege.push({ teil: r.innen, auftrag: { haut: h, unter: [] } }); });
  const stellen = new Map<number, () => void>();
  if (!schatten) {
    for (const { teil, auftrag } of auftraege) stellen.set(teil, () => zeichneHautOhneSchatten(ctx, auftrag, loesung, V, figur.weltZuRaster));
    return stellen;
  }
  const ebenen = hautebenenVorbereiten(ctx, figur, auftraege.map((a) => a.auftrag), loesung, V, figur.weltZuRaster, schatten);
  auftraege.forEach(({ teil }, k) => {
    const e = ebenen[k];
    stellen.set(teil, () => { if (e) hautebeneSetzen(ctx, e, schatten); });
  });
  return stellen;
}

/** Platz eines Bildes auf einem gemeinsamen Blatt. */
interface Blattplatz { sx: number; sy: number; b: number; h: number }
/** Breite des Kammblatts (Pixel), solange kein Bild breiter ist, und Abstand der Bilder darauf. */
const KAMMBLATT_BREITE = 512, KAMMBLATT_FUGE = 2;
const kammblaetter = new WeakMap<Papierfigur, { bild: HTMLCanvasElement; plaetze: Map<number, Blattplatz> }>();

/**
 * Alle Bilder des Rückenkamms auf einem Blatt, einmal je Figur: Aus rund vierzig einzelnen Leinwänden je Drache und Bild
 * gezeichnet, brachten sie Chrome auf einem Handy allein über sein Budget (ADR 0066).
 */
function kammblatt(figur: Papierfigur): { bild: HTMLCanvasElement; plaetze: Map<number, Blattplatz> } {
  const alt = kammblaetter.get(figur);
  if (alt) return alt;
  const teile = figur.glieder.anhang.map(({ teil }) => ({ teil, bild: figur.bilder[teil]!.bild }));
  const breite = Math.max(KAMMBLATT_BREITE, ...teile.map((t) => t.bild.width));
  const plaetze = new Map<number, Blattplatz>();
  let x = 0, y = 0, reihe = 0;
  for (const { teil, bild } of teile) {
    if (x + bild.width > breite) { x = 0; y += reihe + KAMMBLATT_FUGE; reihe = 0; }
    plaetze.set(teil, { sx: x, sy: y, b: bild.width, h: bild.height });
    x += bild.width + KAMMBLATT_FUGE;
    reihe = Math.max(reihe, bild.height);
  }
  const blatt = leinwand(breite, Math.max(1, y + reihe)), ctx = blatt.getContext('2d');
  if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
  for (const { teil, bild } of teile) {
    const p = plaetze.get(teil)!;
    if (p.b > 0 && p.h > 0) ctx.drawImage(bild, p.sx, p.sy);
  }
  const neu = { bild: blatt, plaetze };
  kammblaetter.set(figur, neu);
  return neu;
}

/** Rückenkamm als Unterlage der Haut: je Teil sein Bild und die Abbildung Bildpixel → Welt in der Stellung. */
function kammUnterlagen(figur: Papierfigur, loesung: Loesung): Unterlage[] {
  if (figur.glieder.anhang.length === 0) return [];
  const { bild, plaetze } = kammblatt(figur);
  return figur.glieder.anhang.map(({ teil }) => {
    const tb = figur.bilder[teil]!;
    return { bild, ...plaetze.get(teil)!, M: mal(loesung.zeichnen[teil]!, mal(figur.rasterZuWelt, schiebe(tb.x, tb.y))) };
  });
}

/** Ein starres Teil mit der Abbildung `C` (Raster → Kontext, `V`: Welt → Kontext) und seinem Schatten. */
function teilZeichnen(
  ctx: CanvasRenderingContext2D, figur: Papierfigur, i: number, V: Mat, C: Mat, loesung: Loesung, schatten: Papierschatten | null,
  ersatz: ZeichenOptionen['teilbild'],
): void {
  const g = figur.glieder, tb = figur.bilder[i]!;
  const augenZu = i === g.kopf && loesung.augenZu;
  const geoeffnet = i === g.kopf && loesung.kiefer > KIEFER_ZU ? kopfMitKiefer(figur, loesung.kiefer, augenZu) : null;
  const wechselnd = ersatz?.(i, augenZu) ?? geoeffnet;
  const fest = augenZu ? figur.kopfZu : tb.bild;
  const quelle = wechselnd ?? { bild: fest, versatz: 0 };
  ctx.save();
  if (schatten && !wechselnd) {
    const sk = zielAufloesung(ctx, mal(V, figur.rasterZuWelt));
    ctx.transform(C[0], C[1], C[2], C[3], C[4], C[5]);
    mitTeilschatten(ctx, fest, tb.x, tb.y, schatten, sk);
    ctx.restore();
    return;
  }
  ctx.transform(C[0], C[1], C[2], C[3], C[4], C[5]);
  if (schatten) {
    ctx.shadowColor = schatten.farbe;
    ctx.shadowBlur = schatten.weich;
    ctx.shadowOffsetX = schatten.dx;
    ctx.shadowOffsetY = schatten.dy;
  }
  ctx.drawImage(quelle.bild, tb.x - quelle.versatz, tb.y - quelle.versatz);
  ctx.restore();
}

/** Falte an der Wange (wie `falteBefehl` im Zeichenplan): spitz zulaufender Tuschestrich entlang der Hinterkante. */
function falteZeichnen(ctx: CanvasRenderingContext2D, k: KieferBilder, deckung: number): void {
  const p = k.hinterkante, n = p.length;
  if (deckung <= 0 || n < 2) return;
  ctx.save();
  ctx.strokeStyle = falteFarbe(deckung);
  ctx.lineCap = 'round';
  for (let i = 1; i < n; i++) {
    ctx.lineWidth = k.falteBreite * falteProfil((i - 0.5) / (n - 1));
    ctx.beginPath();
    ctx.moveTo(p[i - 1]![0], p[i - 1]![1]);
    ctx.lineTo(p[i]![0], p[i]![1]);
    ctx.stroke();
  }
  ctx.restore();
}

/** Unter diesem Winkel (rad) bleibt das ganze Kopfbild stehen: in Ruhe ist der Kopf genau das ungeteilte Original. */
const KIEFER_ZU = 0.002;
/** Zwischenbild des geöffneten Kopfes je Figur (eine Leinwand je Figur, jedes Bild neu belegt). */
const KOPF_LEINWAND = new WeakMap<Papierfigur, { kopf: HTMLCanvasElement; rand: number }>();

function leinwand(b: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = b;
  c.height = h;
  return c;
}

/** Ecken eines Achtecks (Ersatz für den Kreis: Bögen im Zuschnitt kosten spürbar Zeit). */
const ACHTECK = Array.from({ length: 8 }, (_, i): Punkt => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);

/**
 * Pfad des um `breite / 2` aufgeweiteten Polygons, als Zuschnitt statt Füllen plus Umriss mit runden Ecken: jede Ecke
 * entlang der gemittelten Kantennormalen nach außen versetzt (Gehrung); wo die Gehrung zu lang würde (spitze Ecken),
 * deckt ein Achteck um die Ecke den runden Umriss. Alle Teilpfade laufen gleich um, die Regel „nonzero“ vereinigt sie.
 */
function aufgeweitetePfad(ctx: CanvasRenderingContext2D, punkte: readonly Punkt[], breite: number): void {
  const p = punkte.filter((q, i) => {
    const v = punkte[(i + punkte.length - 1) % punkte.length]!;
    return Math.hypot(q[0] - v[0], q[1] - v[1]) > 1e-6;
  });
  let flaeche = 0;
  p.forEach(([x, y], i) => {
    const [x2, y2] = p[(i + 1) % p.length]!;
    flaeche += x * y2 - x2 * y;
  });
  // positiv umlaufend wie die Achtecke (Bildkoordinaten, y nach unten); die Kantennormale zeigt dann nach außen
  if (flaeche < 0) p.reverse();
  const r = breite / 2;
  const normale = (a: Punkt, b: Punkt): Punkt => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  };
  const spitz: Punkt[] = [];
  ctx.beginPath();
  p.forEach((q, i) => {
    const n1 = normale(p[(i + p.length - 1) % p.length]!, q), n2 = normale(q, p[(i + 1) % p.length]!);
    const mx = n1[0] + n2[0], my = n1[1] + n2[1], ml = Math.hypot(mx, my);
    // Gehrung: Länge 1 / cos(halber Knickwinkel) = 2 / ml; länger als 1,2 · r nur über ein Achteck
    const lang = ml < 1e-6 ? Infinity : 2 / ml;
    if (lang > 1.2) spitz.push(q);
    const k = ml < 1e-6 ? 0 : Math.min(1.2, lang) / ml;
    const x = q[0] + mx * k * r, y = q[1] + my * k * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  for (const [x, y] of spitz) {
    ACHTECK.forEach(([cx, cy], j) => (j === 0 ? ctx.moveTo(x + cx * r, y + cy * r) : ctx.lineTo(x + cx * r, y + cy * r)));
    ctx.closePath();
  }
}

/**
 * Kopf mit um `winkel` (rad) geöffnetem Kiefer, aus den Schichten zusammengesetzt: hinten (Kamm, fernes Horn),
 * Maulinneres – nur im Keil zwischen Maullinie und gedrehter Maullinie –, Kehle, um das Gelenk gedrehter Unterkiefer,
 * Oberkopf und was davor liegt. Das Bild ragt um `versatz` Pixel über das Kopfteil hinaus (der Kiefer schwingt aus).
 */
function kopfMitKiefer(figur: Papierfigur, winkel: number, augenZu: boolean): { bild: HTMLCanvasElement; versatz: number } | null {
  const k = figur.kiefer;
  if (!k) return null;
  const b = k.schichten.oberkopf.width, h = k.schichten.oberkopf.height;
  let l = KOPF_LEINWAND.get(figur);
  if (!l) {
    const rand = Math.ceil(Math.max(b, h) * 0.45);
    l = { kopf: leinwand(b + 2 * rand, h + 2 * rand), rand };
    KOPF_LEINWAND.set(figur, l);
  }
  const { rand } = l;
  const [dx, dy] = k.drehpunkt;
  const umGelenk = (ctx: CanvasRenderingContext2D): void => {
    ctx.translate(dx, dy);
    ctx.rotate(winkel);
    ctx.translate(-dx, -dy);
  };
  const ctx = l.kopf.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, l.kopf.width, l.kopf.height);
  ctx.translate(rand, rand);
  ctx.drawImage(k.schichten.hinten, 0, 0);
  // Maulinneres: oben am Oberkopf, unten am Kiefer; beschnitten auf den Keil, um ein paar Pixel unter die Lippen erweitert.
  const c = Math.cos(winkel), s = Math.sin(winkel);
  const gedreht = k.maullinie.map(([x, y]): Punkt => [dx + (x - dx) * c - (y - dy) * s, dy + (x - dx) * s + (y - dy) * c]);
  ctx.save();
  aufgeweitetePfad(ctx, [...k.maullinie, ...gedreht.reverse()], Math.max(1.5, b * 0.011));
  ctx.clip();
  ctx.drawImage(k.schichten['maul-oben'], 0, 0);
  umGelenk(ctx);
  ctx.drawImage(k.schichten['maul-unten'], 0, 0);
  ctx.restore();
  ctx.drawImage(k.schichten.kehle, 0, 0);
  ctx.save();
  umGelenk(ctx);
  ctx.drawImage(k.schichten.unterkiefer, 0, 0);
  ctx.restore();
  ctx.drawImage(augenZu ? k.schichten['oberkopf-zu'] : k.schichten.oberkopf, 0, 0);
  falteZeichnen(ctx, k, falteDeckung(figur.glieder.kiefer!.lage, winkel));
  ctx.drawImage(k.schichten.vorn, 0, 0);
  return { bild: l.kopf, versatz: rand };
}

// ------------------------------------------------------------------ Standbild für Räume

const vereinigt = (a: Rechteck, b: Rechteck): Rechteck => ({
  minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY),
});

/** Grenzen der Figur in der Welt über eine oder mehrere gelöste Stellungen (z. B. alle Bilder einer Bewegung). */
export function figurGrenzen(figur: Papierfigur, loesungen: readonly Loesung[]): Rechteck {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const ohneBild = hautTeile(figur);
  const haeute = [figur.haut, ...figur.beinhaut, ...figur.fluegelhaut].filter((h) => h !== null);
  for (const l of loesungen) {
    for (const h of haeute) ({ minX, minY, maxX, maxY } = vereinigt({ minX, minY, maxX, maxY }, hautGrenzen(h.netz, l)));
    figur.bilder.forEach((tb, i) => {
      if (ohneBild.has(i)) return;
      const M = mal(l.zeichnen[i]!, figur.rasterZuWelt);
      for (const ecke of [[tb.x, tb.y], [tb.x + tb.bild.width, tb.y], [tb.x, tb.y + tb.bild.height], [tb.x + tb.bild.width, tb.y + tb.bild.height]] as Punkt[]) {
        const p = auf(M, ecke);
        minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
      }
    });
    const zusatz = [...flammenUmrisse(figur.glieder, l).flat(), ...bandUmrisse(figur.glieder, l).flatMap((b) => b.punkte), ...kampfzeichenPunkte(figur.glieder, l)];
    for (const p of zusatz) {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
    }
  }
  return { minX, minY, maxX, maxY };
}

export interface FigurBildOptionen extends Pick<ZeichenOptionen, 'klammern' | 'ohne' | 'kante'> {
  /** Bodenschatten unter Rumpf und Füßen, nach der Lösung (Standard: nein). */
  bodenschatten?: boolean;
  /**
   * Gesamtschatten: Feste Bilder werfen nur einen Schatten des ganzen Umrisses, keinen je Teil (Entscheidung des
   * Auftraggebers 2026-12-09). Standard: leicht, wie der äußere Schatten der bewegten Figur; null = aus.
   */
  schatten?: Papierschatten | null;
  /** CSS-Pixel je Welt-Einheit (wie `BildOptionen.massstab`). */
  massstab: number;
  /** Pixeldichte der Bitmap (Standard 1). */
  dichte?: number;
  /** Transparenter Rand in CSS-Pixeln (Standard 8: Platz für den Schatten). */
  rand?: number;
  /**
   * Weltausschnitt des Bildes. Standard: die Grenzen dieser Stellung. Für eine Bewegung die gemeinsamen Grenzen aller
   * Bilder übergeben (`figurGrenzen`), dann bleiben Bodenpunkt und Anker von Bild zu Bild an derselben Stelle.
   */
  grenzen?: Rechteck;
}

/**
 * Die Papierfigur in einer Stellung als Bild für Räume – mit denselben Platzierungsdaten wie `DrachenRenderer.bild`
 * (Bodenpunkt, Auflage, Anker, Auge in CSS-Pixeln). Räume können es genauso setzen wie die bisherigen Drachenbilder;
 * Anker, Masken und Klickflächen der Raumdaten bleiben gültig. Für laufende Bewegung zeichnet die Bühne stattdessen je
 * Bild mit `zeichneFigur` in ein Canvas derselben Größe.
 */
export function figurBild(figur: Papierfigur, loesung: Loesung, optionen: FigurBildOptionen): RaumBild {
  const g = figur.glieder, plan = g.plan;
  const m = Math.max(1e-4, optionen.massstab), d = Math.max(0.25, Math.min(4, optionen.dichte ?? 1));
  const rand = Math.max(0, optionen.rand ?? 8) / m;
  const eng = optionen.grenzen ?? figurGrenzen(figur, [loesung]);
  // ganze Pixel; Rundungsreste der Grenzen (etwa eines auf feste Größe gerechneten Rahmens) ergeben kein Pixel mehr
  const ganz = (x: number): number => Math.max(1, Math.ceil(x - 1e-6));
  const pxB = ganz((eng.maxX - eng.minX + 2 * rand) * m * d), pxH = ganz((eng.maxY - eng.minY + 2 * rand) * m * d);
  const welt: Rechteck = { minX: eng.minX - rand, maxY: eng.maxY + rand, maxX: eng.minX - rand + pxB / (m * d), minY: eng.maxY + rand - pxH / (m * d) };
  const schatten = optionen.schatten === undefined ? SCHATTEN_LEICHT : optionen.schatten;
  const canvas = ueberabgetastet(pxB, pxH, (ctx, k) => {
    const abbildung: Mat = [m * d * k, 0, 0, -m * d * k, -welt.minX * m * d * k, welt.maxY * m * d * k];
    if (optionen.bodenschatten) zeichneBodenschatten(ctx, g, loesung, abbildung);
    const zeichne = (z: CanvasRenderingContext2D): void => zeichneFigur(z, figur, loesung, {
      abbildung, schatten: null, klammern: optionen.klammern, ohne: optionen.ohne, ...(optionen.kante ? { kante: optionen.kante } : {}),
    });
    if (schatten) mitGesamtschatten(ctx, skaliert(schatten, d * k), zeichne);
    else zeichne(ctx);
  });
  const zuBild = (p: Punkt): Punkt => [(p[0] - welt.minX) * m, (welt.maxY - p[1]) * m];
  // Bodenpunkt und Auflage wandern mit dem Rumpf, das Auge mit dem Kopf; der Anker ist der feste Bezugspunkt der Ruhelage
  const rumpf = loesung.lage[g.leib[g.wurzel]!]!;
  const amBoden = (x: number): number => zuBild([auf(rumpf, [x, plan.boden.amBoden ? 0 : g.geo.koerper.mitte[g.geo.index.schulter]![1]])[0], 0])[0];
  return {
    canvas, breite: pxB / d, hoehe: pxH / d, dichte: d, massstab: m, weltProPixel: 1 / m,
    boden: [amBoden(plan.boden.x), zuBild([0, 0])[1]],
    auflage: [amBoden(plan.boden.von), amBoden(plan.boden.bis)],
    amBoden: plan.boden.amBoden,
    anker: zuBild(plan.anker),
    auge: plan.auge ? zuBild(auf(loesung.lage[g.kopf]!, plan.auge)) : null,
    welt,
  };
}

/**
 * Übergang vom festen Bild (nur Gesamtschatten) zur bewegten Figur (Schatten je Teil): Die Schatten je Teil decken mit
 * `innen` (0 … 1), der Gesamtschatten des Umrisses mit dem Rest. Bei 0 gleicht der Schatten dem von `figurBild`, bei 1
 * ist es `zeichneFigur`. Der äußere Schatten bleibt dabei fast gleich (beide Schatten liegen dort übereinander, der
 * Einbruch in der Mitte ist höchstens ein Viertel des Quadrats der Deckung). Der Kontext ist untransformiert.
 */
export function zeichneFigurEinblendend(
  ctx: CanvasRenderingContext2D, figur: Papierfigur, loesung: Loesung, optionen: ZeichenOptionen, innen: number,
): void {
  const schatten = optionen.schatten === undefined ? SCHATTEN_LEICHT : optionen.schatten;
  if (!schatten || innen >= 1) return zeichneFigur(ctx, figur, loesung, optionen);
  const a = Math.max(0, innen);
  mitGesamtschatten(ctx, gedeckt(schatten, 1 - a), (z) => zeichneFigur(z, figur, loesung, { ...optionen, schatten: a > 0 ? gedeckt(schatten, a) : null }));
}

/** Der Schatten mit dem Anteil `a` seiner Deckung (die Farbe ist `rgba(…)`). */
function gedeckt(s: Papierschatten, a: number): Papierschatten {
  const m = /^rgba\((.+),\s*([\d.]+)\)$/.exec(s.farbe);
  if (!m) throw new Error(`Schattenfarbe ohne Deckung: ${s.farbe}`);
  return { ...s, farbe: `rgba(${m[1]}, ${Number(m[2]) * a})` };
}

/** Zwischenbild je Ziel: Beim Einblenden wird es in jedem Bild gebraucht, eine neue Leinwand je Bild wäre teuer. */
const SCHATTEN_LEINWAND = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

/** Zeichnet die Figur ohne Schatten je Teil auf eine eigene Leinwand und setzt sie mit einem Schatten des ganzen Umrisses. */
function mitGesamtschatten(ctx: CanvasRenderingContext2D, schatten: Papierschatten, zeichne: (z: CanvasRenderingContext2D) => void): void {
  const { width: b, height: h } = ctx.canvas;
  let ohne = SCHATTEN_LEINWAND.get(ctx.canvas);
  if (!ohne || ohne.width !== b || ohne.height !== h) {
    ohne = leinwand(b, h);
    SCHATTEN_LEINWAND.set(ctx.canvas, ohne);
  }
  const z = ohne.getContext('2d');
  if (!z) throw new Error('2D-Kontext nicht verfügbar');
  z.clearRect(0, 0, b, h);
  zeichne(z);
  ctx.save();
  ctx.shadowColor = schatten.farbe;
  ctx.shadowBlur = schatten.weich;
  ctx.shadowOffsetX = schatten.dx;
  ctx.shadowOffsetY = schatten.dy;
  ctx.drawImage(ohne, 0, 0);
  ctx.restore();
}

/**
 * Bild der Größe `b` × `h`, in `BILD_UEBERABTASTUNG`-facher Größe gezeichnet (`zeichne` bekommt den Faktor) und in
 * Halbierungsschritten verkleinert: Die Teile werden so zweimal abgetastet, ohne weich zu werden. Würde das große
 * Bild die Leinwandgrenze überschreiten, wird direkt gezeichnet.
 */
function ueberabgetastet(b: number, h: number, zeichne: (ctx: CanvasRenderingContext2D, k: number) => void): HTMLCanvasElement {
  const k = Math.max(b, h) * BILD_UEBERABTASTUNG <= RASTER_GRENZE ? BILD_UEBERABTASTUNG : 1;
  let c = leinwand(b * k, h * k);
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
  zeichne(ctx, k);
  for (let s = k; s > 1; s /= 2) {
    const n = leinwand(Math.round((b * s) / 2), Math.round((h * s) / 2));
    const x = n.getContext('2d')!;
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, n.width, n.height);
    c = n;
  }
  return c;
}
