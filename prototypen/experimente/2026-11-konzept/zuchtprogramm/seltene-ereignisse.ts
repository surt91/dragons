/**
 * Teil 2: seltene Ereignisse, wie sie im Kern implementiert sind (Monte Carlo über die echte Meiose).
 *
 *   node seltene-ereignisse.ts [--eier 400000] [--versuche 4000]
 *
 * (a) Eier bis zu einer „bemerkenswerten“ Mutation (Design-Ziel: 1 je 15–25 Eier, design/systeme/genetik.md).
 * (b) Gelege bis zur Fixierung eines Hybrid-Elements bei gezielter Verpaarung mischerbiger Träger
 *     (Design-Ziel: 2–4 Gelege).
 *
 * Raten im Kern: packages/kern/src/daten/parameter.ts (VERERBUNGS_PARAMETER), angewandt in
 * packages/kern/src/genetik/meiose.ts (bildeKeimzelle, mutationsziel).
 */
import {
  type Individuum, type Nachkomme, GEN_KATALOG, KREUZUNGSSTUFEN, VERERBUNGS_PARAMETER, ausdruecken, artanteileNachwuchs,
  berechneAnlagen, erzeugeGruender, erzeugeNachkomme, erzeugeZufall, genotyp, kreuzbarkeit, reineArt, setzeGenotyp, werteLociAus,
} from '../../../../packages/kern/src/index.ts';
import { gelegeSpanne } from './modell.ts';

function argument(name: string, standard: number): number {
  const i = process.argv.indexOf(`--${name}`);
  const x = i >= 0 ? Number(process.argv[i + 1]) : standard;
  return Number.isFinite(x) ? x : standard;
}
const EIER = argument('eier', 400000);
const VERSUCHE = argument('versuche', 4000);
const zahl = (x: number, s = 1) => x.toFixed(s).replace('.', ',');

const z = erzeugeZufall(20261111);
const P = VERERBUNGS_PARAMETER;
const autosomenLoci = GEN_KATALOG.autosomenLoci.reduce((s, l) => s + l.length, 0);
const zLoci = GEN_KATALOG.zLoci.length;

console.log('# Seltene Ereignisse – Monte Carlo über die Meiose des Kerns');
console.log();
console.log(`Kern-Parameter (packages/kern/src/daten/parameter.ts): mutationsrate = ${P.mutationsrate} je Locus und Keimzelle, `
  + `anteilBesondereMutation = ${P.anteilBesondereMutation}, hybridFixierungsrate = ${P.hybridFixierungsrate} je Keimzelle eines mischerbigen Hybrid-Trägers.`);
console.log(`Gen-Katalog: ${autosomenLoci} autosomale Loci + ${zLoci} Z-Loci. Erwartete Mutationen je Ei ≈ 2 · ${autosomenLoci + zLoci} · ${P.mutationsrate} ≈ ${zahl(2 * (autosomenLoci + zLoci) * P.mutationsrate * 100, 2)} %.`);

// ---------------------------------------------------------------- (a) Mutationen

const besondereLoci = GEN_KATALOG.loci.filter((l) => l.allele.some((a) => a.defekt || a.entstehung === 'mutation')).map((l) => l.id);

function zurueck(kind: Nachkomme, m: Nachkomme['mutationen'][number]): Individuum {
  const g = genotyp(kind.genom, m.locus);
  const neu = [...g];
  const i = g.length === 1 ? 0 : m.elternteil === 'mutter' ? 0 : 1;
  neu[i] = m.von;
  return { ...kind, genom: setzeGenotyp(kind.genom, m.locus, neu, 'zurueck') };
}

const KOERPER = ['staerke', 'masse', 'panzerung', 'ausdauer', 'geschwindigkeit', 'wendigkeit', 'odemKraft', 'odemReichweite', 'praezision', 'konstitution'] as const;

let mitMutation = 0;
let neuesAllel = 0;
let sichtbar = 0;
let deutlich = 0;
let leistung5 = 0;
let bemerkenswert = 0;
const jeLocus = new Map<string, number>();
let mutter: Individuum = erzeugeGruender('funkendrache', z, { id: 'm', geschlecht: 'weiblich' });
let vater: Individuum = erzeugeGruender('funkendrache', z, { id: 'v', geschlecht: 'maennlich' });
for (let i = 0; i < EIER; i++) {
  if (i % 40 === 0) {
    mutter = erzeugeGruender('funkendrache', z, { id: `m${i}`, geschlecht: 'weiblich' });
    vater = erzeugeGruender('funkendrache', z, { id: `v${i}`, geschlecht: 'maennlich' });
  }
  const kind = erzeugeNachkomme(mutter, vater, z, { kindId: `k${i}` });
  if (kind.mutationen.length === 0) continue;
  mitMutation++;
  let istNeu = false;
  let istSichtbar = false;
  let istDeutlich = false;
  let istLeistung = false;
  const p = ausdruecken(kind.genom, { musterSeed: kind.musterSeed });
  for (const m of kind.mutationen) {
    jeLocus.set(m.locus, (jeLocus.get(m.locus) ?? 0) + 1);
    const def = GEN_KATALOG.allele[m.locus]![m.zu]!;
    if (def.defekt || def.entstehung === 'mutation') istNeu = true;
    const r = ausdruecken(zurueck(kind, m).genom, { musterSeed: kind.musterSeed });
    if (JSON.stringify(p.aussehen) !== JSON.stringify(r.aussehen)) istSichtbar = true;
    if (p.bauplan !== r.bauplan || p.element.element !== r.element.element || JSON.stringify(p.merkmale) !== JSON.stringify(r.merkmale)
      || p.besonderheiten.some((b) => b.ausgepraegt && b.locus === m.locus && b.entstehung === 'mutation')) istDeutlich = true;
    if (KOERPER.some((a) => Math.abs(p.potenzial[a] - r.potenzial[a]) >= 5)) istLeistung = true;
  }
  if (istNeu) neuesAllel++;
  if (istSichtbar) sichtbar++;
  if (istDeutlich) deutlich++;
  if (istLeistung) leistung5++;
  if (istNeu || istDeutlich) bemerkenswert++;
}

console.log();
console.log(`## (a) Mutationen (${EIER.toLocaleString('de-DE')} Eier aus Funkendrachen-Paaren)`);
console.log();
console.log('| Ereignis je Ei | Anzahl | Wahrscheinlichkeit | Eier je Ereignis | nötiger Faktor auf mutationsrate für 1 je 20 Eier |');
console.log('|---|---|---|---|---|');
const zeile = (titel: string, n: number) => {
  const p = n / EIER;
  console.log(`| ${titel} | ${n} | ${zahl(p * 100, 3)} % | ${n ? Math.round(1 / p).toLocaleString('de-DE') : '–'} | ${n ? `× ${zahl(1 / 20 / p, 0)}` : '–'} |`);
};
zeile('irgendeine Mutation', mitMutation);
zeile('Aussehen verändert (auch feine Verschiebung von Farbe, Leibform, Spannweite …)', sichtbar);
zeile('deutlich sichtbar (Mendel-Merkmal, Bauplan, Element oder ausgeprägtes Mutations-Allel)', deutlich);
zeile('neues besonderes Allel (Mutations-Allel oder Defekt)', neuesAllel);
zeile('Körper-Potenzial ändert sich um ≥ 5 Punkte', leistung5);
zeile('**bemerkenswert** = deutlich sichtbar oder neues Allel', bemerkenswert);
console.log();
console.log(`Loci mit besonderen Allelen (Ziel einer „besonderen“ Mutation möglich): ${besondereLoci.join(', ')}.`);
console.log(`Häufigste mutierte Loci: ${[...jeLocus.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([l, n]) => `${l} ${n}`).join(', ')}.`);

// ---------------------------------------------------------------- (b) Hybrid-Element fixieren

/** F1-Träger Licht/Wind (Polarlicht, mischerbig) aus Funkendrache × Wyvern mit Wind-Allel – ohne Ritual erreichbar. */
function polarlichtTraeger(weiblich: boolean, i: number): Individuum {
  const f = erzeugeGruender('funkendrache', z, { id: `pf${i}`, geschlecht: 'weiblich' });
  let w = erzeugeGruender('wyvern', z, { id: `pw${i}`, geschlecht: 'maennlich' });
  w = { ...w, genom: setzeGenotyp(w.genom, 'ELEM', ['wind', 'wind'], `pw${i}`) };
  const fl = { ...f, genom: setzeGenotyp(f.genom, 'ELEM', ['licht', 'licht'], `pf${i}`) };
  for (;;) {
    const k = erzeugeNachkomme(fl, w, z, { kindId: `pk${i}` });
    if ((k.geschlecht === 'weiblich') === weiblich) return k;
  }
}

const anteileF1 = artanteileNachwuchs(reineArt('funkendrache'), reineArt('wyvern'));
const fruchtF1 = kreuzbarkeit(reineArt('funkendrache'), reineArt('wyvern')).nachwuchsFruchtbarkeit;
const kF1 = kreuzbarkeit(anteileF1, anteileF1);
const clutchSumme = (ind: Individuum) => genotyp(ind.genom, 'CLUTCH').reduce((s, a) => s + (GEN_KATALOG.allele.CLUTCH![a]!.wert ?? 0), 0);

const gelegeBisFix: number[] = [];
const eierBisFix: number[] = [];
const jahreBisFix: number[] = [];
for (let t = 0; t < VERSUCHE; t++) {
  const m = polarlichtTraeger(true, t);
  const v = polarlichtTraeger(false, t);
  const pm = berechneAnlagen(werteLociAus(m.genom)).potenzial;
  const pv = berechneAnlagen(werteLociAus(v.genom)).potenzial;
  const spanne = gelegeSpanne({ artanteile: anteileF1, clutch: clutchSumme(m) });
  let woche = 0;
  let letztes = -999;
  let gelege = 0;
  let eier = 0;
  for (;;) {
    if (woche - letztes < 12) { woche++; continue; }
    const fruehling = woche % 24 < 6 ? 1.15 : 1;
    const chance = Math.min(0.98, kF1.fruchtbarkeit * (0.55 + 0.45 * pm.fruchtbarkeit / 100) * (0.8 + 0.2 * pv.fruchtbarkeit / 100) * fruchtF1 * fruchtF1 * fruehling);
    if (!z.chance(chance)) { woche++; continue; }
    letztes = woche;
    gelege++;
    const n = z.ganzzahl(spanne.min, spanne.max);
    let fix = false;
    for (let e = 0; e < n; e++) {
      eier++;
      const kind = erzeugeNachkomme(m, v, z, { kindId: `h${t}-${e}` });
      if (kind.mutationen.some((x) => x.hybridFixierung)) fix = true;
    }
    if (fix) break;
    woche++;
  }
  gelegeBisFix.push(gelege);
  eierBisFix.push(eier);
  jahreBisFix.push(woche / 24);
}
const mittel = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!;
const anteilBis = (a: number[], k: number) => a.filter((x) => x <= k).length / a.length;

console.log();
console.log(`## (b) Hybrid-Element fixieren (${VERSUCHE} Zuchtpaare)`);
console.log();
console.log('Weg ohne Ritual: Funkendrache (Licht) × Wyvern mit Wind-Allel (Wildfrequenz 2 %) → F1 Licht/Wind = Polarlicht, mischerbig. '
  + `Dann F1 × F1 (beide mischerbig), ${spanneText()} Eier je Gelege, Gelegechance nach spiel/zucht.ts mit Fruchtbarkeitsfaktor ${zahl(fruchtF1, 2)} je F1-Elternteil, Legepause 12 Wochen.`);
function spanneText() {
  return '1–3 (Art-Basis 2, CLUTCH ±1)';
}
console.log();
console.log('| Kennzahl | Mittel | Median | Anteil ≤ 4 Gelege |');
console.log('|---|---|---|---|');
console.log(`| Gelege bis zum ersten Ei mit fixiertem Allel | ${zahl(mittel(gelegeBisFix))} | ${med(gelegeBisFix)} | ${Math.round(100 * anteilBis(gelegeBisFix, 4))} % |`);
console.log(`| Eier bis dahin | ${zahl(mittel(eierBisFix))} | ${med(eierBisFix)} | |`);
console.log(`| Spieljahre für **ein** Paar (Gelegechance, Legepause) | ${zahl(mittel(jahreBisFix))} | ${zahl(med(jahreBisFix))} | |`);
const pEi = 1 - (1 - P.hybridFixierungsrate) ** 2;
console.log();
console.log(`Analytisch: je Ei 1 − (1 − ${P.hybridFixierungsrate})² = ${zahl(pEi * 100, 2)} % → ≈ ${zahl(1 / pEi, 0)} Eier.`);
const eierJeGelege = mittel(eierBisFix) / mittel(gelegeBisFix);
for (const ziel of [2, 3, 4]) {
  // E[Gelege] = 1 / (1 − (1 − r)^(2·e)) = ziel  →  r = 1 − (1 − 1/ziel)^(1/(2e))
  const r = 1 - (1 - 1 / ziel) ** (1 / (2 * eierJeGelege));
  console.log(`- Für im Mittel ${ziel} Gelege (bei ${zahl(eierJeGelege, 2)} Eiern je Gelege) bräuchte hybridFixierungsrate ≈ ${zahl(r, 3)} (heute ${P.hybridFixierungsrate}).`);
}
console.log();
console.log('Andere Wege (Hybrid aus zwei Grundarten, die nur per Ritual kreuzbar sind):');
for (const [a, b, h] of [['glutdrache', 'lindwurm', 'Magma'], ['funkendrache', 'himmelsdrache', 'Polarlicht (direkt)']] as const) {
  const k = kreuzbarkeit(reineArt(a), reineArt(b));
  const f1 = artanteileNachwuchs(reineArt(a), reineArt(b));
  const kk = kreuzbarkeit(f1, f1);
  const chance = kk.fruchtbarkeit * 0.8 * 0.9 * k.nachwuchsFruchtbarkeit ** 2;
  console.log(`- ${h}: ${a} × ${b}: Distanz ${k.distanz}, Ritual nötig: ${k.ritualNoetig ? 'ja' : 'nein'}, Nachwuchs-Fruchtbarkeit ${k.nachwuchsFruchtbarkeit} → `
    + `Gelegechance F1 × F1 je Versuch ≈ ${zahl(chance * 100, 3)} % (≈ ${Math.round(1 / chance)} Versuche je Gelege).`);
}
console.log(`(Kreuzungsstufen: packages/kern/src/daten/verwandtschaft.ts KREUZUNGSSTUFEN, ${KREUZUNGSSTUFEN.length} Stufen.)`);
