/**
 * Fotomodus (ADR 0063): setzt Kulisse und Drachen zu einem Bild zusammen. Ohne Spielstand; was zu sehen ist, sagt das
 * Rezept des Kerns (`FotoEinstellung`).
 *
 * Die Szene ist immer 1000 Einheiten hoch und so breit wie ihre Kulisse; die Kamera schneidet daraus das Foto.
 */
import { type FotoGriff, figurBild, fotoGriffe, fotoHaltung, fotoStellung, loese } from '@drachen/darstellung';
import type { Aussehen, FotoAnsicht, FotoEinstellung, FotoFormat, FotoOrtId, FotoPose } from '@drachen/kern';
import { szenenbildInWoche } from '../raeume/ausfluege.ts';
import { scharfeBildUrl } from '../raeume/bildquellen.ts';
import type { BildId } from '../raeume/typen.ts';
import { type SpielFigur, drachenSpielFigur } from './drachenbilder.ts';

interface Kulisse {
  readonly bild: BildId;
  /** Höhe, auf der der Drache steht (Anteil der Bildhöhe von oben). */
  readonly boden: number;
}

/** Bild je Ort: ohne Figuren und mit freiem Boden. Szenenbilder zeigen im Winter ihre Winterfassung. */
export const FOTO_KULISSEN = {
  box: { bild: 'box/box-stall', boden: 0.88 },
  wald: { bild: 'ausfluege/wald-eichhoernchen', boden: 0.88 },
  kueste: { bild: 'ausfluege/kueste-ebbe', boden: 0.86 },
  duenen: { bild: 'ausfluege/kueste-duenen', boden: 0.86 },
  bergsee: { bild: 'ausfluege/bergsee-spiegel', boden: 0.93 },
  ruine: { bild: 'ausfluege/ruinen-turm', boden: 0.88 },
  burgtor: { bild: 'ausfluege/ruinen-gewitter', boden: 0.88 },
  wolkenkamm: { bild: 'ausfluege/wolkenkamm-aufstieg', boden: 0.87 },
  gletscherbach: { bild: 'ausfluege/wolkenkamm-gletscherbach', boden: 0.83 },
  heide: { bild: 'ausfluege/nebelinseln-heide', boden: 0.86 },
  basalt: { bild: 'ausfluege/nebelinseln-basalt', boden: 0.9 },
  sternnacht: { bild: 'ausfluege/stern-nacht', boden: 0.86 },
  leuchtbucht: { bild: 'ausfluege/leuchten-feuer', boden: 0.87 },
  leuchtturm: { bild: 'ausfluege/laterne-heimweg', boden: 0.88 },
  eichenhain: { bild: 'ausfluege/namensband-lichtung', boden: 0.9 },
  gruft: { bild: 'ausfluege/gruft-ruhe', boden: 0.88 },
  gewoelbe: { bild: 'ausfluege/gewoelbe-halle', boden: 0.88 },
} as const satisfies Readonly<Record<FotoOrtId, Kulisse>>;

/** Bildformate mit ihrer Größe in Pixeln; „quer“ wie die Szenenbilder der Abenteuer. */
export const FORMATE = {
  quer: { name: 'Quer', breite: 1500, hoehe: 1000 },
  quadrat: { name: 'Quadrat', breite: 1200, hoehe: 1200 },
  hoch: { name: 'Hoch', breite: 1000, hoehe: 1500 },
} as const satisfies Readonly<Record<FotoFormat, { readonly name: string; readonly breite: number; readonly hoehe: number }>>;

const SZENENHOEHE = 1000;
/** Rahmen, in den die Figur eingepasst wird, bevor ihr Platz im Bild sie vergrößert oder verkleinert. */
const RAHMEN = { breite: 1400, hoehe: 900 } as const;

/** Was vor dem Malen geladen sein muss: die Papierfigur in der Haltung der Pose und das Bild des Orts. */
export interface Fotoset {
  readonly figur: SpielFigur;
  readonly kulisse: HTMLImageElement;
  readonly boden: number;
  readonly pose: FotoPose;
}

function ladeBild(url: string): Promise<HTMLImageElement> {
  return new Promise((gut, schlecht) => {
    const b = new Image();
    b.onload = () => gut(b);
    b.onerror = () => schlecht(new Error('Die Kulisse des Fotos ließ sich nicht laden.'));
    b.src = url;
  });
}

export async function ladeFotoset(aussehen: Aussehen, pose: FotoPose, ort: FotoOrtId, woche: number): Promise<Fotoset> {
  const bewegung = fotoHaltung(pose) === 'fliegend' ? 'gleiten' : 'ruhe';
  const k: Kulisse = FOTO_KULISSEN[ort];
  const [figur, kulisse] = await Promise.all([
    drachenSpielFigur(aussehen, { bewegungen: [bewegung], stand: { bewegung, t: 0 }, passend: RAHMEN, dichte: 2, teilesatz: 'lebend' }),
    ladeBild(scharfeBildUrl(szenenbildInWoche(k.bild, woche))),
  ]);
  return { figur, kulisse, boden: k.boden, pose };
}

/** Linke obere Ecke und Vergrößerung (Pixel je Szeneneinheit) des Ausschnitts, ganz in der Kulisse. */
export function ausschnitt(szenenbreite: number, format: FotoFormat, k: FotoEinstellung['kamera']): { x: number; y: number; pixel: number } {
  const { breite, hoehe } = FORMATE[format];
  // ist die Kulisse schmaler als das Format, rückt die Kamera so weit heran, dass kein Rand entsteht
  const pixel = Math.max((hoehe / SZENENHOEHE) * Math.max(1, k.zoom), breite / szenenbreite);
  const b = breite / pixel, h = hoehe / pixel;
  const halte = (mitte: number, ganz: number, teil: number): number => Math.max(0, Math.min(ganz - teil, mitte * ganz - teil / 2));
  return { x: halte(k.x, szenenbreite, b), y: halte(k.y, SZENENHOEHE, h), pixel };
}

/** Größte `platz.groesse`, bei der der ganze Drache in ein Foto dieses Formats passt (Kamera auf „Ganzes Bild“). */
export function passendeGroesse(set: Fotoset, format: FotoFormat): number {
  const { breite, hoehe } = FORMATE[format];
  return (0.94 * SZENENHOEHE * breite) / hoehe / set.figur.bild.breite;
}

/** Punkt im Foto, in Anteilen seiner Breite und Höhe. */
export type Fotopunkt = readonly [x: number, y: number];

export interface GemaltesFoto {
  /** Wo man den Drachen greifen kann. */
  readonly griffe: Readonly<Partial<Record<FotoGriff, Fotopunkt>>>;
  /** Auge in der Szene (Anteile), damit die Kamera es suchen kann. */
  readonly auge: Fotopunkt | null;
  /** So weit (Anteil der Szenenbreite bzw. -höhe) wandert der Drache, wenn der Zeiger das ganze Foto quert. */
  readonly weg: Fotopunkt;
}

/** Malt das Foto in `canvas`; `skala` 1 = volle Größe des Formats. */
export function maleFoto(canvas: HTMLCanvasElement, set: Fotoset, e: FotoEinstellung, skala = 1): GemaltesFoto {
  const { breite, hoehe } = FORMATE[e.format];
  canvas.width = Math.round(breite * skala);
  canvas.height = Math.round(hoehe * skala);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  const bild = set.kulisse, szenenbreite = (SZENENHOEHE * bild.naturalWidth) / bild.naturalHeight;
  const s0 = ausschnitt(szenenbreite, e.format, e.kamera), s = { ...s0, pixel: s0.pixel * skala };
  ctx.drawImage(bild, -s.x * s.pixel, -s.y * s.pixel, szenenbreite * s.pixel, SZENENHOEHE * s.pixel);

  const g = set.figur.figur.glieder, massstab = set.figur.bild.massstab * e.platz.groesse * s.pixel;
  const grund = fotoStellung(g, e.pose, e.regler, e.t);
  const l = loese(g, e.augen === 'pose' ? grund : { ...grund, augenZu: e.augen === 'zu' ? 1 : 0 });
  const f = figurBild(set.figur.figur, l, { massstab, bodenschatten: g.haltung === 'stehend' && e.platz.hoehe === 0 });
  // fester Bezugspunkt, die Mitte der Ruhelage am Boden: So bleibt der Drache beim Stellen der Regler an seinem Platz
  const mitte = (g.geo.bbox.minX + g.geo.bbox.maxX) / 2;
  const ziel = [(e.platz.x * szenenbreite - s.x) * s.pixel, ((set.boden - e.platz.hoehe) * SZENENHOEHE - s.y) * s.pixel] as const;
  const richtung = e.platz.gespiegelt ? -1 : 1;
  ctx.save();
  ctx.translate(ziel[0], ziel[1]);
  ctx.scale(richtung, 1);
  ctx.drawImage(f.canvas, -(mitte - f.welt.minX) * massstab, -f.welt.maxY * massstab, f.breite, f.hoehe);
  ctx.restore();

  const imFoto = (p: readonly [number, number]): Fotopunkt => [
    (ziel[0] + richtung * (p[0] - mitte) * massstab) / canvas.width, (ziel[1] - p[1] * massstab) / canvas.height,
  ];
  const griffe = Object.fromEntries(Object.entries(fotoGriffe(g, l)).map(([k, p]) => [k, imFoto(p)])) as GemaltesFoto['griffe'];
  const auge = f.auge ? imFoto([f.auge[0] / massstab + f.welt.minX, f.welt.maxY - f.auge[1] / massstab]) : null;
  const weg = [canvas.width / s.pixel / szenenbreite, canvas.height / s.pixel / SZENENHOEHE] as const;
  return { griffe, weg, auge: auge && [auge[0] * weg[0] + s.x / szenenbreite, auge[1] * weg[1] + s.y / SZENENHOEHE] };
}

/** Name der Bilddatei: Drache und Woche. */
export const fotoDateiname = (name: string, woche: number): string => `foto-${name.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '')}-woche-${woche + 1}.png`;

export function alsBilddatei(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((gut, schlecht) => canvas.toBlob((b) => (b ? gut(b) : schlecht(new Error('Das Bild ließ sich nicht erzeugen.'))), 'image/png'));
}

/** Malt ein Foto aus dem Album in voller Größe und liefert es als Bilddatei. */
export async function fotoAlsDatei(a: FotoAnsicht): Promise<Blob> {
  const e = a.foto.einstellung, canvas = document.createElement('canvas');
  maleFoto(canvas, await ladeFotoset(a.aussehen, e.pose, a.foto.ort, a.foto.woche), e);
  return alsBilddatei(canvas);
}
