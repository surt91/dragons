/**
 * Hilfen für die Vergleichsansicht zweier Drachen (rein, testbar). Verglichen wird nur, was der Spieler weiß:
 * Wertanzeigen und bekannte Genotypen aus `sichtbareInfo`, die Tiere aus der eigenen Linie (`zuchtbuch`).
 */
import { type BekannterGenotyp, type LinienEintrag, type LocusId, type WertAnzeige, fuenfStufen } from '@drachen/kern';

export type Seite = 'links' | 'rechts';

/** Von–bis einer Anzeige, auf Wunsch in Stufen (1–5), damit sich grobe Stufen mit Zahlen vergleichen lassen. */
function bereich(w: WertAnzeige, inStufen: boolean): readonly [number, number] {
  const stufe = (x: number): number => {
    const s = fuenfStufen(x);
    return s.art === 'stufe' ? s.stufe : x;
  };
  const zahl = (x: number): number => (inStufen ? stufe(x) : x);
  switch (w.art) {
    case 'stufe': return [w.stufe, w.stufe];
    case 'spanne': return [zahl(w.von), zahl(w.bis)];
    case 'exakt': return [zahl(w.wert), zahl(w.wert)];
    default: return w satisfies never;
  }
}

/** Welche Seite sicher höher liegt; `null`, wenn gleich oder nach dem Wissen des Spielers nicht zu entscheiden. */
export function hoeher(links: WertAnzeige, rechts: WertAnzeige): Seite | null {
  const inStufen = links.art === 'stufe' || rechts.art === 'stufe';
  const [lVon, lBis] = bereich(links, inStufen);
  const [rVon, rBis] = bereich(rechts, inStufen);
  return lVon > rBis ? 'links' : rVon > lBis ? 'rechts' : null;
}

export interface GenZeile {
  readonly locus: LocusId;
  readonly links: BekannterGenotyp | null;
  readonly rechts: BekannterGenotyp | null;
  /** Beide bekannt und gleich. */
  readonly gleich: boolean;
}

type Genotypen = Readonly<Record<LocusId, BekannterGenotyp>>;

/** Alle Gene, die bei mindestens einem der beiden bekannt sind. */
export function genVergleich(links: Genotypen, rechts: Genotypen): GenZeile[] {
  const allele = (g: BekannterGenotyp): string => [...g.allele].sort().join('/');
  return [...new Set([...Object.keys(links), ...Object.keys(rechts)])].map((locus) => {
    const l = links[locus] ?? null, r = rechts[locus] ?? null;
    return { locus, links: l, rechts: r, gleich: l !== null && r !== null && allele(l) === allele(r) };
  });
}

/** Lebende Tiere der Linie für die Auswahl: erst die im Gestüt, dann die bei Haltern. */
export function vergleichbare(linie: readonly LinienEintrag[]): { readonly gruppe: string; readonly tiere: readonly LinienEintrag[] }[] {
  const lebende = linie.filter((e) => e.lebt);
  return [
    { gruppe: 'Im Gestüt', tiere: lebende.filter((e) => e.ort !== 'halter') },
    { gruppe: 'Bei Haltern', tiere: lebende.filter((e) => e.ort === 'halter') },
  ].filter((g) => g.tiere.length > 0);
}

/** Vorschlag für das zweite Tier: am liebsten dieselbe Art, sonst das erste andere der Auswahl. */
export function vergleichsVorschlag(tiere: readonly LinienEintrag[], id: string): string | undefined {
  const art = tiere.find((e) => e.id === id)?.art;
  const andere = tiere.filter((e) => e.id !== id);
  return (andere.find((e) => e.art === art) ?? andere[0])?.id;
}
