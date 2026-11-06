/**
 * Debug-Werkzeug (Roadmap Phase 2): erzeugt Gründer, verpaart sie über einige Generationen und
 * zeigt Genotypen, Phänotyp-Kurzform und Inzuchtkoeffizienten.
 *
 * Aufruf (Node 26 führt TypeScript direkt aus):
 *   node packages/kern/werkzeuge/zuechten.ts [--seed 7] [--generationen 3] [--kinder 6] [--temperatur 30] [--ausfuehrlich]
 *
 * Gründer und F1 werden ausführlich gezeigt, spätere Generationen einzeilig (außer mit --ausfuehrlich).
 *
 * Ablauf: Glutdrache ♀ × Wyvern ♂ → F1 („Glutwyvern“), danach Geschwisterpaarungen (F2, F3 …),
 * jeweils mit einer Aufspaltungs-Übersicht. Zum Schluss ein Lehrgen-Beispiel (Albino) und ein
 * Hybrid-Element (Glutdrache × Lindwurm → Magma, nur per Ritual).
 */
import {
  type Artanteile, type ArtId, type AttributId, type Genom, type Individuum, type Phaenotyp, type Stammbaum,
  ARTEN, GEN_KATALOG, ausdruecken, artanteileNachwuchs, artZuordnung, erzeugeGruender, erzeugeNachkomme,
  erzeugeVerwandtschaftsrechner, erzeugeZufall, genotyp, kreuzbarkeit, leererStammbaum, reineArt, setzeGenotyp,
  strangSummen, trageEin,
} from '../src/index.ts';

// Minimale Node-Umgebung, ohne @types/node (der Kern hat bewusst keine DOM-/Node-Typen).
declare const process: { readonly argv: readonly string[] };
declare const console: { log(...werte: unknown[]): void };

// ---------------------------------------------------------------- Aufrufparameter

function zahlArgument(name: string, standard: number): number {
  const i = process.argv.indexOf(`--${name}`);
  const wert = i >= 0 ? Number(process.argv[i + 1]) : standard;
  return Number.isFinite(wert) ? wert : standard;
}

const SEED = zahlArgument('seed', 7);
const GENERATIONEN = Math.max(1, Math.min(8, zahlArgument('generationen', 3)));
const KINDER = Math.max(2, Math.min(20, zahlArgument('kinder', 6)));
const TEMPERATUR = zahlArgument('temperatur', 30);
const AUSFUEHRLICH = process.argv.includes('--ausfuehrlich');

// ---------------------------------------------------------------- Register

interface Eintrag {
  readonly id: string;
  readonly tier: Individuum;
  readonly artanteile: Artanteile;
  readonly phaenotyp: Phaenotyp;
}

const zufall = erzeugeZufall(SEED);
const register = new Map<string, Eintrag>();
let stammbaum: Stammbaum = leererStammbaum();

function registriere(id: string, tier: Individuum, artanteile: Artanteile, mutter: string | null, vater: string | null): Eintrag {
  stammbaum = trageEin(stammbaum, id, { mutter, vater });
  const eintrag = { id, tier, artanteile, phaenotyp: ausdruecken(tier.genom, { musterSeed: tier.musterSeed }) };
  register.set(id, eintrag);
  return eintrag;
}

function gruender(id: string, art: ArtId, geschlecht: 'weiblich' | 'maennlich'): Eintrag {
  return registriere(id, erzeugeGruender(art, zufall, { id, geschlecht }), reineArt(art), null, null);
}

function gelege(praefix: string, mutter: Eintrag, vater: Eintrag, anzahl: number, temperatur = TEMPERATUR): Eintrag[] {
  const anteile = artanteileNachwuchs(mutter.artanteile, vater.artanteile);
  return Array.from({ length: anzahl }, (_, i) => {
    const id = `${praefix}-${i + 1}`;
    const kind = erzeugeNachkomme(mutter.tier, vater.tier, zufall, { kindId: id, bruttemperatur: temperatur });
    for (const m of kind.mutationen) console.log(`  ✦ Mutation bei ${id}: ${m.locus} ${m.von} → ${m.zu}${m.hybridFixierung ? ' (Hybrid-Element fixiert!)' : ''}`);
    return registriere(id, kind, anteile, mutter.id, vater.id);
  });
}

// ---------------------------------------------------------------- Ausgabe

const zahl = (x: number, stellen = 0) => x.toFixed(stellen).replace('.', ',');
const prozent = (x: number) => `${Math.round(x * 100)} %`;

function geschlechtText(t: Individuum): string {
  return t.geschlecht === 'maennlich' ? '♂' : t.umgekehrt ? '♀ (ZZ, temperatur-umgekehrt)' : '♀';
}

function artText(e: Eintrag): string {
  const anteile = Object.entries(e.artanteile)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .map(([art, x]) => `${prozent(x ?? 0)} ${ARTEN[art as ArtId]?.name ?? art}`)
    .join(' + ');
  const bester = artZuordnung(e.tier.genom)[0]!;
  return `${anteile}; genetisch am ähnlichsten: ${ARTEN[bester.art].name} (${prozent(bester.uebereinstimmung)})`;
}

const PLAN = { vierbeiner: 'Vierbeiner', wyvern: 'Wyvern-Bauplan', wurm: 'Wurm-Bauplan', himmel: 'Himmels-Bauplan' } as const;

function kurzform(p: Phaenotyp): string {
  const a = p.aussehen;
  const element = p.element.element
    ? `${p.element.element}${p.element.hybrid ? (p.element.fixiert ? ' (Hybrid, fixiert)' : ' (Hybrid, mischerbig)') : ''}`
    : `Doppel ${p.element.elemente.join('/')}`;
  const fluegel = a.fluegel === 0 ? 'flügellos' : a.fluegel < 0.7 ? `Stummelflügel ${zahl(a.fluegel, 2)}` : `Flügel ${zahl(a.fluegel, 2)} (${a.fluegelFinger} Finger)`;
  return [
    PLAN[p.bauplan], element, fluegel, `Horn ${a.hornTyp}`, `Rücken ${a.rueckenTyp}`, `Schwanz ${a.schwanzSpitze}`,
    `Farbe h${Math.round(a.farbe.h)} s${zahl(a.farbe.s, 2)} l${zahl(a.farbe.l, 2)}`, `${a.muster.typ}`,
    a.schillern > 0 ? `Schillern ${zahl(a.schillern, 2)}` : '', `Länge ${Math.round(a.rumpfLaenge + a.halsLaenge + a.schwanzLaenge)}`,
  ].filter(Boolean).join(' · ');
}

const KUERZEL: [AttributId, string][] = [
  ['staerke', 'STR'], ['masse', 'MAS'], ['panzerung', 'PAN'], ['ausdauer', 'AUS'], ['geschwindigkeit', 'GES'],
  ['wendigkeit', 'WEN'], ['odemKraft', 'OKR'], ['odemReichweite', 'ORW'], ['praezision', 'PRÄ'], ['konstitution', 'KON'],
];
const WESEN: [AttributId, string][] = [['mut', 'MUT'], ['aggression', 'AGG'], ['gelassenheit', 'GEL'], ['ehrgeiz', 'EHR'], ['intelligenz', 'INT']];

function werteText(p: Phaenotyp): string {
  const z = (liste: [AttributId, string][]) => liste.map(([id, k]) => `${k} ${p.potenzial[id]}`).join(' ');
  return `${z(KUERZEL)} | ${z(WESEN)} | FRU ${p.zucht.fruchtbarkeit} Eier ${p.zucht.eierProGelege.min}–${p.zucht.eierProGelege.max} `
    + `Schlupf ${prozent(p.zucht.schlupfchance)} | SYM ${p.potenzial.symmetrie} SEL ${p.potenzial.seltenheit}`;
}

const ANGEZEIGTE_LOCI = ['LIMB', 'WING', 'WSHAPE', 'WSPAN', 'BODY', 'HORN', 'DORS', 'TAIL', 'ELEM', 'GLAND', 'AGGR', 'HUE', 'ALB', 'MEL', 'PAT', 'IRI'];

function genotypText(genom: Genom, locus: string): string {
  const g = genotyp(genom, locus);
  return g.length === 1 ? `–/${g[0]}` : g.join('/');
}

function zeige(e: Eintrag, f: number): void {
  const p = e.phaenotyp;
  console.log(`  ${e.id} ${geschlechtText(e.tier)}  F = ${zahl(f, 4)}  ${artText(e)}`);
  console.log(`     Phänotyp: ${kurzform(p)}`);
  console.log(`     Potenzial: ${werteText(p)}`);
  console.log(`     Genotyp (mütterlich/väterlich): ${ANGEZEIGTE_LOCI.map((l) => `${l} ${genotypText(e.tier.genom, l)}`).join('  ')}`);
  const polygen = KUERZEL.slice(0, 6).map(([id, k]) => {
    const s = strangSummen(e.tier.genom, id);
    return `${k} ${s.mutter}|${s.vater}`;
  });
  console.log(`     Polygen je Strang (♀|♂): ${polygen.join('  ')}`);
  const gesundheit = [
    p.erkrankungen.length ? `krank: ${p.erkrankungen.map((k) => `${k.id} (${zahl(k.schwere, 2)})`).join(', ')}` : '',
    p.traeger.length ? `Träger: ${p.traeger.join(', ')}` : '',
    `Last-Loci reinerbig: ${p.lastLoci.length ? p.lastLoci.join(', ') : 'keine'}`,
    `Mischerbigkeit ${prozent(p.mischerbigkeit)}, Heterosis ${prozent(p.heterosis)}`,
    p.besonderheiten.length ? `Besonderheiten: ${p.besonderheiten.map((b) => `${b.locus}:${b.allel} (${b.entstehung}${b.ausgepraegt ? ', sichtbar' : ''})`).join(', ')}` : '',
  ].filter(Boolean);
  console.log(`     Gesundheit: ${gesundheit.join(' · ')}`);
}

function zeigeKurz(e: Eintrag, f: number): void {
  const p = e.phaenotyp;
  const last = p.lastLoci.length ? p.lastLoci.join(',') : '–';
  const krank = p.erkrankungen.length ? ` · krank: ${p.erkrankungen.map((k) => k.id).join(',')}` : '';
  console.log(`  ${e.id.padEnd(6)} ${geschlechtText(e.tier).padEnd(2)} F=${zahl(f, 4)} | ${kurzform(p)}`);
  console.log(`  ${''.padEnd(9)} ${werteText(p)} | Last ${last}${krank}`);
}

function zeigeGeneration(titel: string, eintraege: readonly Eintrag[], ausfuehrlich = true): void {
  const rechner = erzeugeVerwandtschaftsrechner(stammbaum);
  console.log(`\n== ${titel} ==`);
  for (const e of eintraege) (ausfuehrlich ? zeige : zeigeKurz)(e, rechner.inzucht(e.id));
}

function aufspaltung(eintraege: readonly Eintrag[]): void {
  const zaehle = (schluessel: (p: Phaenotyp) => string) => {
    const h = new Map<string, number>();
    for (const e of eintraege) h.set(schluessel(e.phaenotyp), (h.get(schluessel(e.phaenotyp)) ?? 0) + 1);
    return [...h.entries()].map(([k, n]) => `${k} ${n}`).join(', ');
  };
  console.log('  Aufspaltung:');
  console.log(`    Bauplan: ${zaehle((p) => PLAN[p.bauplan])}`);
  console.log(`    Element: ${zaehle((p) => p.element.element ?? `Doppel ${p.element.elemente.join('/')}`)}`);
  console.log(`    Horn: ${zaehle((p) => p.aussehen.hornTyp)} · Muster: ${zaehle((p) => p.aussehen.muster.typ)} · Schwanz: ${zaehle((p) => p.aussehen.schwanzSpitze)}`);
}

function paar(eintraege: readonly Eintrag[]): [Eintrag, Eintrag] | null {
  const w = eintraege.find((e) => e.tier.geschlecht === 'weiblich');
  const m = eintraege.find((e) => e.tier.geschlecht === 'maennlich');
  return w && m ? [w, m] : null;
}

function zeigeKreuzbarkeit(a: Eintrag, b: Eintrag): void {
  const k = kreuzbarkeit(a.artanteile, b.artanteile);
  console.log(`  Kreuzbarkeit ${a.id} × ${b.id}: Distanz ${zahl(k.distanz, 2)}, Stufe ${k.stufe}, Fruchtbarkeit ${prozent(k.fruchtbarkeit)}, `
    + `Schlupfrate ${prozent(k.schlupfrate)}, Nachwuchs fruchtbar ${prozent(k.nachwuchsFruchtbarkeit)}${k.ritualNoetig ? ', nur mit Ritual' : ''}`
    + `, erwartete Inzucht ${zahl(erzeugeVerwandtschaftsrechner(stammbaum).verwandtschaft(a.id, b.id), 4)}`);
}

// ---------------------------------------------------------------- Ablauf

console.log(`Drachenzucht – Debug-Werkzeug  (Seed ${SEED}, ${GENERATIONEN} Generationen nach F1, ${KINDER} Kinder je Gelege, Brut ${TEMPERATUR} °C)`);
console.log(`Gen-Katalog: ${GEN_KATALOG.loci.length} Loci auf ${GEN_KATALOG.anzahlAutosomen} Autosomen + Z`);

const glutWeibchen = gruender('Glut-1', 'glutdrache', 'weiblich');
const wyvernMaennchen = gruender('Wyvern-1', 'wyvern', 'maennlich');
zeigeGeneration('Gründer', [glutWeibchen, wyvernMaennchen]);
zeigeKreuzbarkeit(glutWeibchen, wyvernMaennchen);

let generation = gelege('F1', glutWeibchen, wyvernMaennchen, KINDER);
zeigeGeneration('F1 – Glutwyvern', generation);
aufspaltung(generation);

for (let g = 2; g <= GENERATIONEN + 1; g++) {
  const eltern = paar(generation);
  if (!eltern) {
    console.log(`\nKein Paar in F${g - 1} – Abbruch.`);
    break;
  }
  console.log(`\nGeschwisterpaarung ${eltern[0].id} × ${eltern[1].id}`);
  zeigeKreuzbarkeit(eltern[0], eltern[1]);
  generation = gelege(`F${g}`, eltern[0], eltern[1], KINDER * 2);
  zeigeGeneration(`F${g}`, generation, AUSFUEHRLICH);
  aufspaltung(generation);
}

// Lehrgen: Albino. Zwei mischerbige Träger ergeben etwa ein Viertel Albinos.
console.log('\n== Lehrgen Albino: A/a × A/a ==');
const traegerin = gruender('Funke-1', 'funkendrache', 'weiblich');
const traeger = gruender('Funke-2', 'funkendrache', 'maennlich');
const mitAlb = (e: Eintrag): Individuum => ({ ...e.tier, genom: setzeGenotyp(e.tier.genom, 'ALB', ['A', 'a'], e.id) });
let albinos = 0;
const n = 40;
for (let i = 0; i < n; i++) {
  const k = erzeugeNachkomme(mitAlb(traegerin), mitAlb(traeger), zufall, { bruttemperatur: TEMPERATUR });
  if (genotyp(k.genom, 'ALB').every((a) => a === 'a')) albinos++;
}
console.log(`  ${albinos} von ${n} Schlüpflingen sind Albinos (erwartet etwa ${n / 4}).`);

// Hybrid-Element: Glutdrache × Lindwurm (nur per Ritual) → Magma, spaltet in der F2 1 : 2 : 1.
console.log('\n== Hybrid-Element: Glutdrache × Lindwurm ==');
const glut2 = gruender('Glut-2', 'glutdrache', 'weiblich');
const lind = gruender('Lind-1', 'lindwurm', 'maennlich');
zeigeKreuzbarkeit(glut2, lind);
const magma = gelege('MW', glut2, lind, 6);
console.log(`  F1: ${magma.map((e) => `${e.id} ${e.phaenotyp.element.element ?? '?'} (${genotypText(e.tier.genom, 'ELEM')})`).join(', ')}`);
const magmaPaar = paar(magma);
if (magmaPaar) {
  const f2 = gelege('MW2', magmaPaar[0], magmaPaar[1], 24);
  const h = new Map<string, number>();
  for (const e of f2) h.set(e.phaenotyp.element.element ?? 'Doppel', (h.get(e.phaenotyp.element.element ?? 'Doppel') ?? 0) + 1);
  console.log(`  F2 (Geschwister): ${[...h.entries()].map(([k, x]) => `${k} ${x}`).join(', ')}  (erwartet ≈ 1 : 2 : 1)`);
}
