/**
 * Variante D „Idealstandard + Liga-Leiter“: Laufzeit-Overrides auf die Kernkopie d/kern (siehe erzeuge-kern-d.py).
 *
 * Überschriebene Datenstellen (alle in d/kern, die Originale bleiben unverändert):
 *  - REFERENZ_AUSSEHEN.funkendrache (daten/referenz-aussehen.ts): farbe.h, rueckenTyp, schwanzSpitze, muster.typ,
 *    fluegel, schnauze, muster.kontrast ← Aussehen eines Funkendrachen, der an den IDEAL-Loci reinerbig ist
 *  - STANDARD_MERKMALE (spiel/daten/wettbewerb.ts): farbton.toleranz 25 → 35, fluegel.toleranz 0,3 → 0,4 (gilt für alle Arten)
 *  - NPC_FELD (spiel/daten/wettbewerb.ts): dorf/regional.niveau neu, neuer Eintrag koeniglich
 *  - LIGEN (spiel/daten/wettbewerb.ts): neuer Eintrag koeniglich; Rufschwelle regional bleibt 20
 *  - KALENDER.ligaSchau (neu, nur in der Kopie ausgewertet): Wochen der höheren Schau-Ligen
 *  - SCHAU.altert = true (neu, nur in der Kopie ausgewertet): Altersfaktor auch auf die Schau
 *
 * Aufruf zum Messen (aus langzeit/): node d/overrides.ts
 */
import * as K from './kern/index.ts';
import { STANDARD_MERKMALE } from './kern/spiel/daten/wettbewerb.ts';

declare const process: { readonly argv: readonly string[] };

/** Ideal-Allele (Locus → Allel), Allelhäufigkeit im Wildbestand der Funkendrachen 10–20 %. */
export const IDEAL: Readonly<Record<string, string>> = {
  HUE: 'bernstein', DORS: 'keine', TAIL: 'quaste', PAT: 'streifen', WSPAN: 'gross', SNOUT: 'lang', PCONT: 'mittel',
};
/** Gewicht des Locus im Standard (STANDARD_MERKMALE), für den genotypischen Zuchtwert. */
export const IDEAL_GEWICHT: Readonly<Record<string, number>> = { HUE: 2, DORS: 1, TAIL: 1, PAT: 1, WSPAN: 1, SNOUT: 0.5, PCONT: 0.5 };

/** Schau-Potenzial wie in langzeit.ts: voll gepflegt und präsentiert, ohne Erfahrung. */
export function schauPotenzial(ph: { aussehen: K.Aussehen; potenzial: Readonly<Record<string, number>> }): number {
  const p = ph.potenzial;
  const st = K.standardtreue(ph.aussehen, 'offen');
  return (0.45 * st + 0.15 * p.glanz! + 0.2 * p.symmetrie! + 0.05 * p.seltenheit! + 0.15 * p.gelassenheit!) * 1.08;
}

/** Genotypischer Zuchtwert 0–1: gewichteter Anteil der Ideal-Allele an den IDEAL-Loci. */
export function idealAnteil(genom: K.Genom): number {
  let s = 0;
  let g = 0;
  for (const [locus, allel] of Object.entries(IDEAL)) {
    const gt = K.genotyp(genom, locus);
    s += IDEAL_GEWICHT[locus]! * gt.filter((x) => x === allel).length / 2;
    g += IDEAL_GEWICHT[locus]!;
  }
  return s / g;
}

function wildbestand(n: number, seed: number) {
  const z = K.erzeugeZufall(seed);
  return Array.from({ length: n }, (_, i) => {
    const ind = K.erzeugeGruender('funkendrache', z, { id: `W${i}` });
    return { ind, ph: K.phaenotypVon({ genom: ind.genom, musterSeed: ind.musterSeed }) };
  });
}

const q = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) * p)]!; };

export interface Einstellung {
  dorfZiel: number; niveau: Record<string, number>;
}

let angewandt: Einstellung | null = null;

/** Wendet alle Overrides an (idempotent) und liefert die abgeleiteten Zahlen. */
export function wendeAn(): Einstellung {
  if (angewandt) return angewandt;
  // 1. Idealstandard: Aussehen eines an allen IDEAL-Loci reinerbigen Funkendrachen.
  const basis = wildbestand(1, 7)[0]!.ind;
  let genom = basis.genom;
  for (const [locus, allel] of Object.entries(IDEAL)) genom = K.setzeGenotyp(genom, locus, [allel, allel], 'ideal');
  const ideal = K.phaenotypVon({ genom, musterSeed: basis.musterSeed }).aussehen;
  const ref = K.REFERENZ_AUSSEHEN.funkendrache as { -readonly [k in keyof K.Aussehen]: K.Aussehen[k] };
  ref.farbe = { ...ref.farbe, h: ideal.farbe.h };
  ref.rueckenTyp = ideal.rueckenTyp;
  ref.schwanzSpitze = ideal.schwanzSpitze;
  ref.muster = { ...ref.muster, typ: ideal.muster.typ, kontrast: ideal.muster.kontrast };
  ref.fluegel = ideal.fluegel;
  ref.schnauze = ideal.schnauze;
  // Etwas mildere Toleranzen für Farbton und Flügel, damit ein typisches Wildtier um 55 % Standardtreue liegt.
  const merkmale = STANDARD_MERKMALE as unknown as { farbton: { toleranz: number }; fluegel: { toleranz: number } };
  merkmale.farbton.toleranz = 35;
  merkmale.fluegel.toleranz = 0.4;

  // 2. Liga-Leiter: Dorf-NPCs auf dem Niveau eines typischen, noch ungeschulten Wildtiers (92 % seines Potenzials),
  //    Regional +12 %, Königlich +25 %. NPC-Basiswert = Artwert 87 · Niveau · Erfahrungsfaktor.
  const wild = wildbestand(400, 1234).map((x) => schauPotenzial(x.ph));
  const dorfZiel = 0.92 * q(wild, 0.5);
  const erfMittel = (a: number, b: number) => 1 + (0.08 * (a + b)) / 200;
  const feld = K.NPC_FELD as unknown as Record<string, K.NpcFeldDef>;
  feld.koeniglich = {
    niveau: { mittel: 1, streuung: 0.03 }, erfahrung: [50, 100], skill: [4, 9],
    bindung: { vertraut: 0.3, verbunden: 0.45, seelenband: 0.25 }, rennArten: feld.regional!.rennArten,
  };
  const niveau: Record<string, number> = {};
  for (const [liga, faktor] of [['dorf', 1], ['regional', 1.12], ['koeniglich', 1.25]] as const) {
    const f = feld[liga]!;
    niveau[liga] = Math.round((dorfZiel * faktor) / (87 * erfMittel(f.erfahrung[0], f.erfahrung[1])) * 1000) / 1000;
    feld[liga] = { ...f, niveau: { mittel: niveau[liga], streuung: f.niveau.streuung } };
  }
  const ligen = K.LIGEN as unknown as Record<string, unknown>;
  ligen.koeniglich = { name: 'Königlich', rufMindestens: 60, startgebuehr: 60, preisgeld: [450, 270, 150], ruf: [8, 4, 3], nenngeldStunden: false };
  // Höhere Schau-Ligen ganzjährig (Dorfschau in jeder Schauwoche, zusätzlich Regional 6×, Königlich 3× im Jahr).
  (K.KALENDER as unknown as Record<string, unknown>).ligaSchau = { regional: [5, 8, 11, 17, 20, 23], koeniglich: [8, 14, 22] };
  // 3. Schau altert wie das Rennen.
  (K.SCHAU as unknown as Record<string, unknown>).altert = true;
  angewandt = { dorfZiel, niveau };
  return angewandt;
}

if (process.argv[1]?.endsWith('overrides.ts')) {
  const vorher = wildbestand(200, 555);
  const stVorher = vorher.map((x) => K.standardtreue(x.ph.aussehen, 'funkendrache'));
  const potVorher = vorher.map((x) => schauPotenzial(x.ph));
  const e = wendeAn();
  const stNachher = vorher.map((x) => K.standardtreue(x.ph.aussehen, 'funkendrache'));
  const potNachher = vorher.map((x) => schauPotenzial(x.ph));
  const r = (xs: number[]) => `${q(xs, 0.05).toFixed(1)} / ${q(xs, 0.5).toFixed(1)} / ${q(xs, 0.95).toFixed(1)} (max ${Math.max(...xs).toFixed(1)})`;
  console.log('Idealstandard Funkendrache:', JSON.stringify({
    h: K.REFERENZ_AUSSEHEN.funkendrache.farbe.h, ruecken: K.REFERENZ_AUSSEHEN.funkendrache.rueckenTyp, schwanz: K.REFERENZ_AUSSEHEN.funkendrache.schwanzSpitze,
    muster: K.REFERENZ_AUSSEHEN.funkendrache.muster.typ, kontrast: K.REFERENZ_AUSSEHEN.funkendrache.muster.kontrast,
    fluegel: K.REFERENZ_AUSSEHEN.funkendrache.fluegel, schnauze: K.REFERENZ_AUSSEHEN.funkendrache.schnauze,
  }));
  console.log('200 Wild-Funkendrachen, 5 % / Median / 95 %:');
  console.log(`  Standardtreue vorher ${r(stVorher)}, nachher ${r(stNachher)}`);
  console.log(`  Schau-Potenzial vorher ${r(potVorher)}, nachher ${r(potNachher)}`);
  // Theoretisches Maximum: Standardtreue 100 mit den besten bzw. typischen übrigen Anlagen (aus 5000 Wildtieren).
  const viele = wildbestand(5000, 777);
  const rest = viele.map((x) => schauPotenzial(x.ph) - 0.45 * 1.08 * K.standardtreue(x.ph.aussehen, 'offen'));
  console.log(`  Theoretisches Maximum: Standardtreue 100 + beste übrige Anlagen (5000 Wildtiere) = ${(0.45 * 108 + Math.max(...rest)).toFixed(1)}; mit typischen übrigen Anlagen ${(0.45 * 108 + q(rest, 0.5)).toFixed(1)}`);
  console.log(`  Max. Standardtreue unter 5000 Wildtieren: ${Math.max(...viele.map((x) => K.standardtreue(x.ph.aussehen, 'funkendrache')))}; Anteil ≥ 90: ${(100 * viele.filter((x) => K.standardtreue(x.ph.aussehen, 'funkendrache') >= 90).length / 5000).toFixed(2)} %`);
  const ideal = viele.map((x) => idealAnteil(x.ind.genom));
  console.log(`  Ideal-Allel-Anteil (gewichtet) im Wildbestand: Median ${q(ideal, 0.5).toFixed(2)}, 95 % ${q(ideal, 0.95).toFixed(2)}`);
  // Trägt ein zufälliges Gründerpaar die Ideal-Allele?
  const paare = 2000;
  const traeger: Record<string, number> = {};
  for (let i = 0; i < paare; i++) {
    const a = viele[2 * i]!.ind.genom; const b = viele[2 * i + 1]!.ind.genom;
    for (const [locus, allel] of Object.entries(IDEAL)) if ([...K.genotyp(a, locus), ...K.genotyp(b, locus)].includes(allel)) traeger[locus] = (traeger[locus] ?? 0) + 1;
  }
  let alle = 0;
  for (let i = 0; i < paare; i++) {
    const a = viele[2 * i]!.ind.genom; const b = viele[2 * i + 1]!.ind.genom;
    if (Object.entries(IDEAL).every(([l, al]) => [...K.genotyp(a, l), ...K.genotyp(b, l)].includes(al))) alle++;
  }
  console.log(`  Zufälliges Gründerpaar trägt das Ideal-Allel: ${Object.entries(traeger).map(([l, n]) => `${l} ${Math.round((100 * n) / paare)} %`).join(', ')}; alle sieben: ${(100 * alle / paare).toFixed(1)} %`);
  console.log(`Liga-Leiter: Dorf-Ziel (NPC-Median) ${e.dorfZiel.toFixed(1)}, Niveau ${JSON.stringify(e.niveau)}`);
  const feldStaerke: Record<string, number[][]> = {};
  for (let w = 0; w < 15 * 24; w++) for (const v of K.veranstaltungenInWoche(w)) {
    if (v.disziplin !== 'schau' || !(v.klasse === 'offen' || v.klasse === 'funkendrache')) continue;
    const g = K.gegnerfeld(1, v).map((x) => x.basiswert).sort((a, b) => b - a);
    (feldStaerke[v.liga] ??= []).push([g[0]!, g[2]!, g[3]!]);
  }
  for (const [l, xs] of Object.entries(feldStaerke)) {
    console.log(`  ${l}: ${xs.length / 15} Schauen/Jahr (offen + Funkendrache), NPC-B stärkster ${q(xs.map((x) => x[0]!), 0.5).toFixed(1)}, Dritter ${q(xs.map((x) => x[1]!), 0.5).toFixed(1)}, Vierter ${q(xs.map((x) => x[2]!), 0.5).toFixed(1)}`);
  }
}
