/**
 * Typische Gründerpaare der Werkstatt für die Langzeit-Probe (ADR 0031): Wie stark ist ein Paar einer Voreinstellung
 * gegenüber dem klassischen Start? Ein „Spieler“ der Werkstatt gibt seine Punkte auf eine von vier Arten aus:
 *
 * - `wildtyp`: nichts geändert (0 Punkte),
 * - `schau`: Ideal-Allele, zuerst je eine Kopie in beiden Tieren (billigste zuerst), dann reinerbig,
 * - `leistung`: Leistungsanlagen eine Stufe über dem Wildtyp, zuerst die für Rennen und Schießen,
 * - `zufall`: „Überrasch mich“ (`zufallsPaar`),
 * - `perfekt`: alle Ideal-Allele reinerbig und jede Leistungsanlage so hoch, wie die Art sie trägt (nur Sandbox sinnvoll).
 *
 * `schau` und `leistung` nehmen vorher die Rückgabe für verdeckte Last-Allele mit (mischerbig, ohne sichtbare Wirkung) –
 * so rechnet ein Spieler, der das Punktesystem ausreizt.
 *
 * Aufruf über die Langzeit-Probe: `--gruendung werkstatt:<schwer|ausgewogen|sandbox>:<profil>[:<budget>]` bzw. `--gruendung
 * markt:<grad>` (das teuerste Paar derselben Art, das in die Punkte passt).
 */
import {
  type GruenderEntwurf, type GruenderPaar, type NeuesSpielOptionen, type Schwierigkeit, type SpielArt, GEN_KATALOG, IDEALSTANDARD, entwurfGenotyp,
  erzeugeZufall, gruendungsPunkte, gruendungsmarkt, istWaehlbar, punktestand, setzeEntwurfGen, werkstattGene, wildtypEntwurf, wildtypGenotyp, zufallsPaar,
  pruefeMarktwahl,
} from '../src/index.ts';

export const PAAR_PROFILE = ['wildtyp', 'schau', 'leistung', 'zufall', 'perfekt'] as const;
export type PaarProfil = (typeof PAAR_PROFILE)[number];

/** Leistungsanlagen in der Reihenfolge, in der der Spieler der Probe sie kauft. */
const LEISTUNG = ['SPD', 'AGI', 'END', 'NERV', 'MUSK', 'LUNG', 'PRE', 'BRK', 'BRW', 'STR', 'CONST', 'ARM', 'KNOCH', 'STOFF', 'MASS'];

type Paar = [GruenderEntwurf, GruenderEntwurf];
type Schritt = (p: Paar) => Paar | null;

/** Wendet Schritte an, solange die Punkte reichen (ein Schritt, der nicht passt, wird übersprungen). */
function gierig(start: Paar, schritte: readonly Schritt[], budget: number): Paar {
  let paar = start;
  for (const s of schritte) {
    const neu = s(paar);
    if (neu && punktestand(neu).summe <= budget) paar = neu;
  }
  return paar;
}

/** Eine Kopie an Stelle `i` eines Gens auf `allel` setzen. */
function kopie(seite: 0 | 1, locus: string, i: number, allel: string): Schritt {
  return (p) => {
    const e = p[seite];
    const g = [...entwurfGenotyp(e, locus)];
    if (i >= g.length || g[i] === allel || !istWaehlbar(e.art, locus, allel, 'sandbox')) return null;
    g[i] = allel;
    const neu: Paar = [...p];
    neu[seite] = setzeEntwurfGen(e, locus, g);
    return neu;
  };
}

function lastRueckgabe(): Schritt[] {
  return GEN_KATALOG.loci.filter((l) => l.last).flatMap((l) => [kopie(0, l.id, 0, l.last!.allel), kopie(1, l.id, 0, l.last!.allel)]);
}

function schauSchritte(art: SpielArt): Schritt[] {
  const ideal = Object.entries(IDEALSTANDARD[art].ideal);
  return [0, 1].flatMap((i) => ideal.flatMap(([locus, allel]) => [kopie(0, locus, i, allel), kopie(1, locus, i, allel)]));
}

/** Leistungsanlagen: `stufen` Stufen über dem Wildtyp (bis zur höchsten, die die Art trägt), erst eine Kopie, dann beide. */
function leistungSchritte(art: SpielArt, grad: Schwierigkeit, hoechste: boolean): Schritt[] {
  const gene = werkstattGene(art, grad);
  const ziel = (locus: string): string | null => {
    const gen = gene.find((g) => g.locus === locus);
    if (!gen) return null;
    const auf = gen.allele.filter((a) => a.kostenart === 'stufe' && a.kosten > 0).sort((a, b) => a.kosten - b.kosten);
    return (hoechste ? auf[auf.length - 1] : auf[0])?.id ?? null;
  };
  return [0, 1].flatMap((i) => LEISTUNG.flatMap((locus) => {
    const a = ziel(locus);
    return a ? [kopie(0, locus, i, a), kopie(1, locus, i, a)] : [];
  }));
}

/** Ein typisches Werkstatt-Paar (Funkendrachen, die Art des simulierten Spielers). */
export function typischesPaar(art: SpielArt, grad: Schwierigkeit, profil: PaarProfil, seed: number, budgetVorgabe?: number): GruenderPaar {
  const z = erzeugeZufall((seed * 7919 + 17) >>> 0);
  const start: Paar = [wildtypEntwurf(art, 'weiblich', z.ganzzahl(0, 2 ** 31 - 1)), wildtypEntwurf(art, 'maennlich', z.ganzzahl(0, 2 ** 31 - 1))];
  const budget = budgetVorgabe ?? gruendungsPunkte(grad) ?? Infinity;
  switch (profil) {
    case 'wildtyp': return start;
    case 'schau': return gierig(start, [...lastRueckgabe(), ...schauSchritte(art)], budget);
    case 'leistung': return gierig(start, [...lastRueckgabe(), ...leistungSchritte(art, grad, false)], budget);
    case 'zufall': return zufallsPaar(art, grad, z);
    case 'perfekt': return gierig(start, [...schauSchritte(art), ...leistungSchritte(art, grad, true)], budget);
    default: return profil satisfies never;
  }
}

/** Optionen für `neuesSpiel` aus einer Angabe wie `werkstatt:ausgewogen:schau` oder `markt:schwer`. */
export function gruendungAusText(text: string, seed: number): NeuesSpielOptionen {
  const [weg, gradText, profilText, budgetText] = text.split(':');
  const grad = (['schwer', 'ausgewogen', 'sandbox'] as const).find((g) => g === gradText) ?? 'ausgewogen';
  if (weg === 'markt') {
    // Der Spieler der Probe nimmt das teuerste Paar derselben Art, das in die Punkte passt (mehr Preis = bessere Anlagen).
    const angebote = gruendungsmarkt(seed, grad);
    let beste: [string, string] | null = null;
    let besterPreis = -1;
    for (const w of angebote.filter((a) => a.entwurf.geschlecht === 'weiblich')) {
      for (const m of angebote.filter((a) => a.entwurf.geschlecht === 'maennlich' && a.entwurf.art === w.entwurf.art)) {
        if (pruefeMarktwahl(angebote, [w.id, m.id], grad) === null && w.preis + m.preis > besterPreis) {
          beste = [w.id, m.id];
          besterPreis = w.preis + m.preis;
        }
      }
    }
    if (!beste) throw new Error(`Gründungsmarkt ${seed} (${grad}): kein Paar derselben Art`);
    return { schwierigkeit: grad, gruender: { weg: 'markt', angebote: beste } };
  }
  const profil = PAAR_PROFILE.find((p) => p === profilText) ?? 'zufall';
  // Mit eigenem Budget (`werkstatt:ausgewogen:schau:60`, zum Abstimmen der Punktwerte): Allele nach der Voreinstellung, das
  // Spiel als Sandbox, damit die Grenze der Voreinstellung nicht greift (die Grade verstellen das laufende Spiel nicht).
  if (budgetText !== undefined) {
    return { schwierigkeit: 'sandbox', gruender: { weg: 'werkstatt', paar: typischesPaar('funkendrache', grad, profil, seed, Number(budgetText)) } };
  }
  return { schwierigkeit: grad, gruender: { weg: 'werkstatt', paar: typischesPaar('funkendrache', grad, profil, seed) } };
}

/** Kurzbeschreibung eines Paars für die Ausgabe: Punkte, Ideal-Kopien, Leistungsstufen über dem Wildtyp. */
export function paarText(paar: GruenderPaar): string {
  const p = punktestand(paar);
  let ideal = 0;
  let stufen = 0;
  for (const e of paar) {
    for (const [locus, allel] of Object.entries(IDEALSTANDARD[e.art].ideal)) ideal += entwurfGenotyp(e, locus).filter((a) => a === allel).length;
    for (const locus of LEISTUNG) {
      const wild = GEN_KATALOG.allele[locus]![wildtypGenotyp(e.art, e.geschlecht, locus)[0]!]!.wert ?? 0;
      for (const a of entwurfGenotyp(e, locus)) stufen += Math.max(0, (GEN_KATALOG.allele[locus]![a]!.wert ?? 0) - wild);
    }
  }
  return `${p.summe} Punkte (Aufschlag ${p.kosten}, Rückgabe ${p.rueckgabe}), Ideal-Kopien ${ideal}, Leistungsstufen ${stufen}`;
}
