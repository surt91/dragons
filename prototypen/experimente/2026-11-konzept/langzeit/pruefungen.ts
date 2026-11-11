/**
 * Gezielte Regelprüfungen zum Langzeit-Experiment (ohne Spielerstrategie):
 *  1. Wirkt das Alter auf den Schau- bzw. Renn-Basiswert?
 *  2. Verteilung von „Alt“-Beginn und Lebensende bei Funkendrachen (Wildtiere wie die Gründer).
 *  3. Kosten eines Ruheständlers, der seinen Trainingsplan behält.
 *  4. Erwartete Mutationen je Ei nach den Parametern.
 *  5. Stärke der NPC-Felder (Schau offen/Artklasse, Rennen) je Liga gegen den besten eigenen Drachen.
 *
 * Aufruf: node pruefungen.ts
 */
import {
  GEN_KATALOG, LEBEN, NPC_ARTWERTE, VERERBUNGS_PARAMETER, WOCHEN_JE_JAHR, altAbWochen, basiswert, beendeWoche, erzeugeGruender,
  erzeugeZufall, gegnerfeld, lebensendeAlter, neuesSpiel, phaenotypVon, schickeInRuhestand, veranstaltungenInWoche, weisePlanZu,
  type Spielstand, type Veranstaltung,
} from '../../../../packages/kern/src/index.ts';

const probe = (s: Spielstand, d: 'schau' | 'rennen'): Veranstaltung => ({
  id: 'probe', woche: s.woche, name: 'Probe', disziplin: d, liga: 'dorf', klasse: 'offen', strecke: 'sprint',
  startgebuehr: 0, preisgeld: [], rufMindestens: 0,
});
const q = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) * p)]!; };

// 1. Alter und Basiswert: derselbe Gründer, nur das Schlupfdatum verschoben.
{
  const s = neuesSpiel(7);
  const d = s.drachen.D1!;
  const ph = phaenotypVon(d);
  console.log('1. Basiswert des Gründers D1 bei gleichem Zustand, nur älter (Schau offen / Rennen Sprint):');
  for (const jahre of [3, 7, 9, 12, 15, 18]) {
    const x = { ...d, geschluepft: s.woche - jahre * WOCHEN_JE_JAHR };
    console.log(`   ${jahre} Jahre: Schau ${basiswert(x, probe(s, 'schau'), s.woche, ph).basiswert}, Rennen ${basiswert(x, probe(s, 'rennen'), s.woche, ph).basiswert}`
      + ` (alt ab ${(altAbWochen(ph.potenzial.lebensdauer) / WOCHEN_JE_JAHR).toFixed(1)} J.)`);
  }
}

// 2. Lebensspannen wilder Funkendrachen.
{
  const z = erzeugeZufall(4242);
  const alt: number[] = [];
  const ende: number[] = [];
  for (let i = 0; i < 2000; i++) {
    const ind = erzeugeGruender('funkendrache', z, { id: `X${i}` });
    const ph = phaenotypVon({ genom: ind.genom, musterSeed: ind.musterSeed });
    alt.push(altAbWochen(ph.potenzial.lebensdauer) / WOCHEN_JE_JAHR);
    ende.push(lebensendeAlter({ genom: ind.genom, musterSeed: ind.musterSeed }) / WOCHEN_JE_JAHR);
  }
  console.log(`\n2. Funkendrachen (n = 2000): „Alt“ ab ${[0.05, 0.25, 0.5, 0.75, 0.95].map((p) => q(alt, p).toFixed(1)).join(' / ')} Jahren (5/25/50/75/95 %),`
    + ` Lebensende ${[0.05, 0.25, 0.5, 0.75, 0.95].map((p) => q(ende, p).toFixed(1)).join(' / ')} Jahre. Ruhestand ab ${LEBEN.ruhestandAbJahre} Jahren erlaubt.`);
  console.log('   Gründer starten mit 2,0–3,25 Jahren; das Lebensende der Gründer liegt also im Median bei Spieljahr', (q(ende, 0.5) - 2.6).toFixed(1));
}

// 3. Ruheständler mit Trainingsplan: Futterkosten je Woche.
{
  let s = neuesSpiel(3);
  const id = 'D1';
  s = { ...s, drachen: { ...s.drachen, [id]: { ...s.drachen[id]!, geschluepft: -9 * WOCHEN_JE_JAHR } } };
  const kosten = (st: Spielstand) => beendeWoche(st).bericht.finanzen.futter;
  const mitPlan = schickeInRuhestand(weisePlanZu(s, 'plan-schau', [id]), id);
  const ohnePlan = weisePlanZu(mitPlan, null, [id]);
  console.log(`\n3. Futterkosten der Woche (ganzes Gestüt): Ruheständler behält „Schautraining“ ${kosten(mitPlan)} Gold, mit Standardplan ${kosten(ohnePlan)} Gold.`
    + ' schickeInRuhestand setzt den Plan nicht zurück; der Ruheständler trainiert nicht, frisst aber weiter den Trainingsplan.');
}

// 4. Mutationen
{
  const loci = GEN_KATALOG.autosomenLoci.flat().length + GEN_KATALOG.zLoci.length;
  const r = VERERBUNGS_PARAMETER.mutationsrate;
  console.log(`\n4. ${loci} Loci, Mutationsrate ${r} je Locus und Keimzelle → erwartet ${(2 * loci * r).toFixed(4)} Mutationen je Ei (eine je ${Math.round(1 / (2 * loci * r))} Eier),`
    + ` davon ${VERERBUNGS_PARAMETER.anteilBesondereMutation * 100} % besondere Allele (sofern der Locus welche hat). Hybrid-Fixierung ${VERERBUNGS_PARAMETER.hybridFixierungsrate} nur bei mischerbigen Element-Trägern.`);
}

// 5. NPC-Felder: bester NPC-Basiswert je Veranstaltungsart über 15 Jahre (Seed 1).
{
  const zeilen: Record<string, number[]> = {};
  for (let w = 0; w < 15 * WOCHEN_JE_JAHR; w++) {
    for (const v of veranstaltungenInWoche(w)) {
      const g = gegnerfeld(1, v);
      const k = `${v.liga} ${v.disziplin}${v.disziplin === 'schau' ? (v.klasse === 'offen' ? ' offen' : ' Artklasse') : ''}`;
      (zeilen[k] ??= []).push(Math.max(...g.map((x) => x.basiswert)));
      (zeilen[`${k} (Ergebnis Sieger-NPC)`] ??= []).push(Math.max(...g.map((x) => x.ergebnis)));
    }
  }
  console.log('\n5. Stärkster NPC je Veranstaltung (Seed 1, 15 Jahre; Median [Min–Max]) – das Feld wird über die Jahre nicht stärker:');
  for (const [k, xs] of Object.entries(zeilen)) console.log(`   ${k}: ${q(xs, 0.5)} [${Math.min(...xs)}–${Math.max(...xs)}], n = ${xs.length}`);
  console.log('   NPC-Artwerte Schau:', Object.entries(NPC_ARTWERTE).map(([a, w]) => `${a} ${w!.schau}`).join(', '));
}
