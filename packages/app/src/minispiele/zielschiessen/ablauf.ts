/**
 * Ablauf des Zielschießens in der App (rein, ohne DOM): der Schießstand des Kerns und was die Meisterschaft (ADR 0043)
 * darumlegt.
 *
 *   lauf → fertig                              (eine Bahn, Proben)
 *   lauf → cut → lauf → cut → duell → fertig   (Meisterschaft: zwei Etappen, dann das Scheibenduell, bei Gleichstand ein Stechschuss)
 *              → fertig                        (ausgeschieden)
 *
 * Gewertet wird mit den Regeln des Kerns (`etappenGegner`, `stechschuss`, `duellAusgang`). Die Komponente gibt nur Zeit und
 * Eingaben hinein und zeigt den Stand; beim Zuschauen endet derselbe Lauf mit dem gewerteten Ergebnis (`schiessLauf`).
 */
import {
  SCHIESSFORMAT, SCHIESSSTAND, SCHIESS_CUTS, type SchiessGegner, duellAusgang, duellant, etappenGegner, schiessstand, stechschuss,
} from '@drachen/kern';
import { type Zwischenwertung, zwischenwertung } from '../zwischenwertung.ts';

/** Was über den ganzen Lauf fest steht. */
export interface Zielaufgabe<G extends SchiessGegner> {
  readonly stand: schiessstand.Stand;
  readonly drache: string;
  /** Gegner der Meisterschaft; sonst leer. */
  readonly gegner: readonly G[];
  /** Seed des Stands (für die Scheibe im Stechen). */
  readonly seed: number;
  /** Vorlauf (s), bis die Uhr läuft. */
  readonly vorlauf: number;
  /** So lange ist ein Schuss des Gegners im Duell zu sehen (s). */
  readonly gegnerDauer: number;
}

type GegnerSchuss = SchiessGegner['stechen'];

interface Duell<G extends SchiessGegner> {
  readonly gegner: G;
  /** Schüsse des Gegners, die schon eingeschlagen sind. */
  readonly gefallen: number;
  /** Der Schuss des Gegners, der gerade fliegt; solange ruht der eigene Stand. */
  readonly zug: { readonly schuss: GegnerSchuss; readonly ab: number } | null;
  readonly stechen: boolean;
}

export interface ZielAblauf<G extends SchiessGegner> {
  readonly phase: 'lauf' | 'cut' | 'duell' | 'fertig';
  readonly stand: schiessstand.Stand;
  readonly z: schiessstand.Zustand;
  /** Abgeschlossene Etappen der Meisterschaft. */
  readonly etappen: 0 | 1 | 2;
  /** Die letzte Zwischenwertung. */
  readonly cut: Zwischenwertung | null;
  readonly duell: Duell<G> | null;
  /** Spielzeit des letzten Bilds und Zeit, in der der eigene Stand ruhte (s). */
  readonly bis: number;
  readonly geruht: number;
}

/** Ein Schritt, in dem etwas geschah (Schuss, Einschlag, verpufft, Phase): für Ansagen und Banner. */
export interface Uebergang {
  readonly vorher: schiessstand.Zustand;
  readonly nachher: schiessstand.Zustand;
}

/** Erstes Ziel und Zahl der Schüsse im Scheibenduell. */
const DUELL_AB = SCHIESS_CUTS[1];
const DUELL_SCHUESSE = SCHIESSFORMAT.meisterschaft.etappen[2]!.ziele;
/** Mehr Schritte rechnet ein einzelnes Bild nicht nach (nach langem Stocken). */
const SCHRITTE_JE_BILD = 600;

export function beginne<G extends SchiessGegner>(a: Zielaufgabe<G>): ZielAblauf<G> {
  return { phase: 'lauf', stand: a.stand, z: schiessstand.startZustand(a.stand), etappen: 0, cut: null, duell: null, bis: 0, geruht: 0 };
}

export function istMeisterschaft(a: Zielaufgabe<SchiessGegner>): boolean {
  return a.stand.aufgabe.schiessformat === 'meisterschaft' && a.gegner.length > 0;
}

/** Zeit auf der Uhr des Schießstands; im Vorlauf negativ. */
export function standzeit(a: Zielaufgabe<SchiessGegner>, ab: ZielAblauf<SchiessGegner>): number {
  return ab.bis - a.vorlauf - ab.geruht;
}

/** Lässt den Lauf bis zur Spielzeit t laufen. `eingabe` ist die Hand am Fadenkreuz: Spieler, Coach oder Testmodus. */
export function weiter<G extends SchiessGegner>(
  a: Zielaufgabe<G>, ab: ZielAblauf<G>, t: number, eingabe: schiessstand.Schuetze,
): { readonly ab: ZielAblauf<G>; readonly uebergaenge: readonly Uebergang[] } {
  if (ab.phase === 'cut' || ab.phase === 'fertig') return { ab: { ...ab, bis: t }, uebergaenge: [] };
  let x = gegnerImDuell(a, ab, t);
  const uebergaenge: Uebergang[] = [];
  const zeit = standzeit(a, x);
  for (let i = 0; i < SCHRITTE_JE_BILD && !x.duell?.zug && x.z.phase !== 'fertig' && x.z.t + SCHIESSSTAND.dt <= zeit; i++) {
    const vorher = x.z;
    const z = schiessstand.schritt(x.stand, vorher, eingabe(vorher));
    x = { ...x, z };
    if (z.phase !== vorher.phase || z.verpufft > vorher.verpufft || z.schuesse.length > vorher.schuesse.length) uebergaenge.push({ vorher, nachher: z });
    const etappe = x.etappen === 0 ? 1 : 2;
    if (x.phase === 'lauf' && istMeisterschaft(a) && z.ziel > vorher.ziel && z.ziel === SCHIESS_CUTS[etappe - 1]) {
      return { ab: mitCut(a, x, etappe), uebergaenge };
    }
  }
  return { ab: x.z.phase === 'fertig' ? amEnde(a, x) : x, uebergaenge };
}

/** Im Duell schießt der Gegner vor jedem eigenen Schuss. */
function gegnerImDuell<G extends SchiessGegner>(a: Zielaufgabe<G>, ab: ZielAblauf<G>, t: number): ZielAblauf<G> {
  const { duell } = ab;
  if (!duell) return { ...ab, bis: t };
  const runde = ab.z.ziel - DUELL_AB;
  const schuss = runde < DUELL_SCHUESSE ? duell.gegner.finaleSchuesse[runde] : duell.gegner.stechen;
  const zug = duell.zug ?? (schuss && duell.gefallen <= runde ? { schuss, ab: t } : null);
  if (!zug) return { ...ab, bis: t };
  const gelandet = t - zug.ab >= a.gegnerDauer;
  return {
    ...ab, bis: t, geruht: ab.geruht + Math.max(0, t - ab.bis),
    duell: gelandet ? { ...duell, zug: null, gefallen: duell.gefallen + 1 } : { ...duell, zug },
  };
}

function mitCut<G extends SchiessGegner>(a: Zielaufgabe<G>, ab: ZielAblauf<G>, etappe: 1 | 2): ZielAblauf<G> {
  return {
    ...ab, phase: 'cut', etappen: etappe,
    cut: zwischenwertung(
      a.drache, schiessstand.punkte(ab.z),
      etappenGegner(a.gegner, etappe).map(({ gegner: g, punkte }) => ({ name: g.name, gestuet: g.gestuet, punkte })),
      SCHIESSFORMAT.meisterschaft.etappen[etappe - 1]!.weiter,
    ),
  };
}

/** Nach der Zwischenwertung: in die nächste Etappe, ins Duell oder, ausgeschieden, ans Ende. */
export function nachCut<G extends SchiessGegner>(a: Zielaufgabe<G>, ab: ZielAblauf<G>): ZielAblauf<G> {
  if (ab.phase !== 'cut') return ab;
  if (!ab.cut?.weiter) return { ...ab, phase: 'fertig' };
  const gegner = ab.etappen === 2 ? duellant(a.gegner) : null;
  return gegner ? { ...ab, phase: 'duell', duell: { gegner, gefallen: 0, zug: null, stechen: false } } : { ...ab, phase: 'lauf' };
}

/** Alle Ziele sind durch: Bei Gleichstand im Duell kommt ein Stechschuss dazu, sonst ist der Lauf fertig. */
function amEnde<G extends SchiessGegner>(a: Zielaufgabe<G>, ab: ZielAblauf<G>): ZielAblauf<G> {
  if (!ab.duell || ab.duell.stechen) return { ...ab, phase: 'fertig' };
  const d = duellAusgang(ab.z, ab.duell.gegner);
  if (d.eigen !== d.gegner) return { ...ab, phase: 'fertig' };
  return { ...ab, ...stechschuss(ab.stand, ab.z, a.seed), duell: { ...ab.duell, stechen: true } };
}

/** Punkte des Laufs in der Rangliste. */
export function punkte(ab: ZielAblauf<SchiessGegner>): number {
  return ab.duell ? duellAusgang(ab.z, ab.duell.gegner).ergebnis : schiessstand.punkte(ab.z);
}

/** Schüsse, die schon eingeschlagen sind (der letzte fliegt beim Flug noch). */
export function eingeschlagen(z: schiessstand.Zustand): readonly schiessstand.Schuss[] {
  return z.phase === 'flug' ? z.schuesse.slice(0, -1) : z.schuesse;
}

/** Einschlag auf der Scheibe des Duells. */
export interface Duellspur extends Pick<GegnerSchuss, 'x' | 'y' | 'wert'> {
  readonly art: Exclude<schiessstand.Schuss['art'], 'zeit'>;
  readonly eigen: boolean;
}

/** Stand des Scheibenduells, wie er gerade zu sehen ist: Summen ohne Stechen und alle Einschläge der Reihe nach. */
export function duellstand(ab: ZielAblauf<SchiessGegner>): { readonly eigen: number; readonly gegner: number; readonly spuren: readonly Duellspur[] } {
  if (!ab.duell) return { eigen: 0, gegner: 0, spuren: [] };
  const eigene = eingeschlagen(ab.z).slice(DUELL_AB);
  const fremde = [...ab.duell.gegner.finaleSchuesse, ab.duell.gegner.stechen].slice(0, ab.duell.gefallen);
  const summe = (x: readonly { readonly wert: number }[]): number => x.slice(0, DUELL_SCHUESSE).reduce((s, y) => s + y.wert, 0);
  const spuren = fremde.flatMap((f, i): Duellspur[] => {
    const e = eigene[i];
    return [
      { x: f.x, y: f.y, wert: f.wert, art: f.art, eigen: false },
      ...(e && e.art !== 'zeit' ? [{ x: e.x, y: e.y, wert: e.wert, art: e.art, eigen: true }] : []),
    ];
  });
  return { eigen: summe(eigene), gegner: summe(fremde), spuren };
}
