/**
 * Fotomodus und Album (ADR 0063). Ein Foto ist ein Rezept: Drache, Woche, Ort und Einstellung. Das Bild malt die App
 * jederzeit neu; das Aussehen folgt aus Drache und Woche. Fotos haben keine Wirkung auf das Spiel und verbrauchen keinen
 * Zufall. Das Album ist begrenzt (`ALBUM.plaetze`), wer darin vorkommt, bleibt im Stand (`archiv.ts`).
 */
import { AUSFLUG_SZENEN } from './daten/schatzsuchen.ts';
import {
  ALBUM, FOTO_FLUGPOSEN, FOTO_GRENZEN, FOTO_ORTE, FOTO_POSEN, FOTO_REGLER, FOTO_TEXTE, type FotoOrtDef, type FotoOrtId, type FotoPose,
} from './daten/foto.ts';
import { istFlugfaehig } from './bindungsmomente.ts';
import { aussehenVon, istEigen } from './grundlagen.ts';
import type { Aussehen } from '../aussehen.ts';
import { type Drache, type Foto, type FotoEinstellung, Spielfehler, type Spielstand } from './typen.ts';
import { abwesenheitsGrund } from './unterwegs.ts';

const ORT_IDS = Object.keys(FOTO_ORTE) as FotoOrtId[];

/** Kennt das Gestüt den Ort? Besucht, und wo es etwas abzuschließen gibt, auch abgeschlossen. */
function ortOffen(stand: Spielstand, id: FotoOrtId): boolean {
  const def: FotoOrtDef = FOTO_ORTE[id];
  if (def.szene === null) return true;
  const erlebt = stand.ausfluege.erlebt[def.szene];
  if (!erlebt) return false;
  const abschliessbar = AUSFLUG_SZENEN.find((s) => s.id === def.szene)?.wahl.some((w) => w.ergebnis.schliesstAb) ?? false;
  return !abschliessbar || erlebt.abgeschlossen !== undefined;
}

export interface FotoOrt {
  readonly id: FotoOrtId;
  readonly name: string;
}

/** Orte, an denen der Spieler fotografieren kann, und wie viele noch zu entdecken sind. */
export function fotoOrte(stand: Spielstand): { readonly offen: readonly FotoOrt[]; readonly unentdeckt: number } {
  const offen = ORT_IDS.filter((id) => ortOffen(stand, id)).map((id) => ({ id, name: FOTO_ORTE[id].name }));
  return { offen, unentdeckt: ORT_IDS.length - offen.length };
}

/** Warum sich dieser Drache gerade nicht fotografieren lässt, oder `null`. */
export function pruefeFotoDrache(stand: Spielstand, drachenId: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d) return FOTO_TEXTE.keinDrache;
  return istEigen(d) ? abwesenheitsGrund(stand, drachenId) : FOTO_TEXTE.fremd;
}

/** Posen, die dieser Drache kann. */
export function fotoPosen(d: Pick<Drache, 'genom' | 'musterSeed'>): readonly FotoPose[] {
  return istFlugfaehig(d) ? FOTO_POSEN : FOTO_POSEN.filter((p) => !FOTO_FLUGPOSEN.includes(p));
}

/** Warum das Foto nicht ins Album kommt, oder `null`. */
export function pruefeFoto(stand: Spielstand, drachenId: string, ort: FotoOrtId): string | null {
  const grund = pruefeFotoDrache(stand, drachenId);
  if (grund) return grund;
  if (!ortOffen(stand, ort)) return FOTO_TEXTE.unentdeckt;
  return album(stand).length >= ALBUM.plaetze ? FOTO_TEXTE.voll : null;
}

const klemme = (x: number, [von, bis]: readonly [number, number]): number => (Number.isFinite(x) ? Math.round(Math.max(von, Math.min(bis, x)) * 1000) / 1000 : von);

/** Hält alle Zahlen in ihren Grenzen und kürzt sie auf drei Stellen. */
function geordnet(e: FotoEinstellung): FotoEinstellung {
  const g = FOTO_GRENZEN;
  return {
    pose: e.pose, t: klemme(e.t, [0, 600]), augen: e.augen, format: e.format,
    regler: Object.fromEntries(FOTO_REGLER.map((r) => [r, klemme(e.regler[r] ?? 0, [-1, 1])] as const).filter(([, w]) => w !== 0)),
    platz: { x: klemme(e.platz.x, g.x), hoehe: klemme(e.platz.hoehe, g.hoehe), groesse: klemme(e.platz.groesse, g.groesse), gespiegelt: e.platz.gespiegelt },
    kamera: { zoom: klemme(e.kamera.zoom, g.zoom), x: klemme(e.kamera.x, g.kameraX), y: klemme(e.kamera.y, g.kameraY) },
  };
}

const nummer = (f: Foto): number => Number(f.id.slice(1));

/** Klebt ein Foto ins Album. */
export function macheFoto(stand: Spielstand, drachenId: string, ort: FotoOrtId, einstellung: FotoEinstellung): { stand: Spielstand; foto: Foto } {
  const grund = pruefeFoto(stand, drachenId, ort);
  if (grund) throw new Spielfehler('fotoNichtMoeglich', grund);
  if (!fotoPosen(stand.drachen[drachenId]!).includes(einstellung.pose)) throw new Spielfehler('fotoNichtMoeglich', FOTO_TEXTE.pose);
  const bisher = album(stand);
  const foto: Foto = { id: `F${Math.max(0, ...bisher.map(nummer)) + 1}`, woche: stand.woche, drachenId, ort, einstellung: geordnet(einstellung) };
  return { stand: { ...stand, fotos: [...bisher, foto] }, foto };
}

/** Nimmt ein Foto aus dem Album. */
export function entferneFoto(stand: Spielstand, fotoId: string): Spielstand {
  const bisher = album(stand);
  if (!bisher.some((f) => f.id === fotoId)) throw new Spielfehler('fotoUnbekannt', FOTO_TEXTE.keinFoto);
  return { ...stand, fotos: bisher.filter((f) => f.id !== fotoId) };
}

/** Alle Fotos, ältestes zuerst. */
export function album(stand: Spielstand): readonly Foto[] {
  return stand.fotos ?? [];
}

export interface FotoAnsicht {
  readonly foto: Foto;
  readonly name: string;
  readonly ort: string;
  /** Wie der Drache in der Woche des Fotos aussah. */
  readonly aussehen: Aussehen;
}

/** Ein Foto mit allem, was man zum Malen und Beschriften braucht. */
export function fotoAnsicht(stand: Spielstand, foto: Foto): FotoAnsicht {
  const d = stand.drachen[foto.drachenId];
  if (!d) throw new Spielfehler('fotoOhneDrache', FOTO_TEXTE.keinDrache);
  return { foto, name: d.rufname, ort: FOTO_ORTE[foto.ort].name, aussehen: aussehenVon(d, foto.woche) };
}
