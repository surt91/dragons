/**
 * Der Kampf im Wettbewerb (wettbewerbe.md, Kampf): Kampfwerte aus den Attributen, die Kämpfer der Gegner mit ihrer
 * Neigung, die Paarungen einer Veranstaltung und der Sparringsgegner des Übungskampfs. Die Logik eines Kampfs selbst
 * steht in `minispiele/kampf.ts`; hier entsteht seine Aufgabe.
 *
 * Paarung (Einzelkampf an jedem Festtag): Die sieben Gegner einer Veranstaltung werden je Spiel und Veranstaltung fest
 * gemischt (`kampfLos`). Der erste ist der Gegner des eigenen Drachen – je Gestüt startet einer, also wird nie gegen
 * einen eigenen gelost; die übrigen sechs kämpfen paarweise gegeneinander. Startet kein eigener Drache, kämpft der
 * erste gegen einen Gastkämpfer, der nicht in der Rangliste steht. In jeder Paarung sagt einer an (der zweite) und der
 * andere antwortet (der erste); der eigene Drache antwortet immer, sein Gegner sagt an.
 *
 * Ein Aushängeschild (ADR 0027) ist nur Name und Aussehen: Seine Kampfwerte kommen wie bei jedem Gegner aus Art, Liga
 * und Gestüt, nicht aus seinem Genom. So werden Rivalen nicht über die Generationen stärker.
 */
import { type Phaenotyp } from '../genetik/phaenotyp.ts';
import { type Handhabung, KAMPF, KOMMANDO, KOMMANDOS, type Kommando, ANSAGE } from './daten/minispiele.ts';
import { type Kampfattribute, NPC_ARTWERTE, NPC_FELD } from './daten/wettbewerb.ts';
import type { SpielArt } from './daten/arten.ts';
import { erfahrungsFaktor } from './drachenleben.ts';
import { type Veranstaltung, ringregelVon } from './festtage.ts';
import { auspraegung, festerZufall, phaenotypVon } from './grundlagen.ts';
import { type Kaempfer, type Kampfaufgabe, type Kampfwerte, type Neigung, erzeugePilot, simuliereKampf } from './minispiele/kampf.ts';
import type { Drache, Liga, Ringregel } from './typen.ts';
import { aufgabenSeed } from './wettbewerb-leistung.ts';
import { rundeErgebnis } from './wettbewerb-einheit.ts';

// ---------------------------------------------------------------- Kampfwerte

/** Kampfattribute eines Drachen in einer Woche: Ausprägungen (der Altersfaktor steckt darin), Mut und Aggression als Wesen. */
export function kampfattributeVon(d: Drache, woche: number, ph: Phaenotyp = phaenotypVon(d)): Kampfattribute {
  const a = auspraegung(d, woche, ph);
  return {
    staerke: a.staerke, masse: Math.min(100, a.masse + 10 * d.uebergewicht), panzerung: a.panzerung, wendigkeit: a.wendigkeit,
    geschwindigkeit: Math.max(0, a.geschwindigkeit - 10 * d.uebergewicht), odemKraft: a.odemKraft, odemReichweite: a.odemReichweite,
    ausdauer: a.ausdauer, konstitution: a.konstitution, mut: ph.potenzial.mut, aggression: ph.potenzial.aggression,
  };
}

const runde1 = (x: number) => Math.round(x * 10) / 10;

/**
 * Kampfwerte aus den Attributen (`KOMMANDO[k].attribute`, `KAMPF`): Wucht je Kommando mal `faktor` (Tagesform,
 * Erfahrung, Bindung und Eigenheiten), Aggression hebt den Vorstoß und schwächt die Abwehr, um ihr Mittel gestaucht
 * (`KAMPF.spreizung`); Kraftvorrat aus der Ausdauer,
 * Erholung aus der Konstitution, Mut wie er ist.
 */
export function kampfwerte(attr: Kampfattribute, faktor = 1): Kampfwerte {
  const wucht = (k: Kommando) => {
    let s = 0;
    for (const [attribut, g] of Object.entries(KOMMANDO[k].attribute)) s += g * attr[attribut as keyof Kampfattribute];
    return s * faktor;
  };
  const aggr = KAMPF.aggression * (attr.aggression - 50) / 100;
  const roh: Record<Kommando, number> = { vorstoss: wucht('vorstoss') * (1 + aggr), abwehr: wucht('abwehr') * (1 - aggr), ausweichen: wucht('ausweichen'), odem: wucht('odem') };
  // Spreizung um das Mittel: Der Abstand der Kommandos eines Drachen wird kleiner, das Mittel bleibt (`KAMPF.spreizung`)
  const mittel = KOMMANDOS.reduce((x, k) => x + roh[k], 0) / KOMMANDOS.length;
  const gespreizt = (k: Kommando) => runde1(mittel <= 0 ? 0 : mittel * (Math.max(0, roh[k]) / mittel) ** KAMPF.spreizung);
  return {
    vorstoss: gespreizt('vorstoss'), abwehr: gespreizt('abwehr'), ausweichen: gespreizt('ausweichen'),
    odem: gespreizt('odem'), kraft: runde1(KAMPF.kraft.grund + KAMPF.kraft.jeAusdauer * attr.ausdauer),
    erholung: Math.round((KAMPF.erholung.grund + KAMPF.erholung.jeKonstitution * attr.konstitution) * 100) / 100, mut: attr.mut,
  };
}

/** Kampf-Basiswert (für Anzeige und Startaussicht): Mittel der Wucht der vier Kommandos. */
export function kampfBasiswert(w: Kampfwerte): number {
  return runde1(KOMMANDOS.reduce((s, k) => s + w[k], 0) / KOMMANDOS.length);
}

/** Kämpfer aus Werten und Handhabung (Kosten nach Techniken, nie unter 0; Ruhiges Auge). */
export function kaempfer(werte: Kampfwerte, h: Pick<Handhabung, 'vorstossKosten' | 'odemKosten' | 'ausweichenKosten' | 'ruhigesAuge'>): Kaempfer {
  const verschiebung: Readonly<Record<Kommando, number>> = { vorstoss: h.vorstossKosten, abwehr: 0, ausweichen: h.ausweichenKosten, odem: h.odemKosten };
  const kosten = {} as Record<Kommando, number>;
  for (const k of KOMMANDOS) kosten[k] = Math.max(0, KOMMANDO[k].kosten + verschiebung[k]);
  return { werte, kosten, auge: Math.max(0, h.ruhigesAuge) };
}

const OHNE_TECHNIK = { vorstossKosten: 0, odemKosten: 0, ausweichenKosten: 0, ruhigesAuge: 0 } as const;

// ---------------------------------------------------------------- Gegner

/** Was ein Gegner im Kampf mitbringt (aus dem Gegnerfeld): Art, Niveau, Erfahrung, Bindung, Führung, Tagesform. */
export interface KampfNpc {
  readonly art: SpielArt;
  readonly niveau: number;
  readonly erfahrung: number;
  readonly bindungO: number;
  readonly p: number;
  readonly tagesform: number;
  /** Schlüssel für Neigung und Pilot (fest je Veranstaltung und Starter). */
  readonly schluessel: string;
}

/** Kampfattribute eines Gegners: Körperwerte der Art mal Niveau (höchstens 100), das Wesen der Art. */
function npcAttribute(n: KampfNpc): Kampfattribute {
  const a = NPC_ARTWERTE[n.art];
  const w = (x: number) => Math.min(100, x * n.niveau);
  return {
    staerke: w(a.staerke), masse: w(a.masse), panzerung: w(a.panzerung), wendigkeit: w(a.wendigkeit), geschwindigkeit: w(a.geschwindigkeit),
    odemKraft: w(a.odemKraft), odemReichweite: w(a.odemReichweite), ausdauer: w(a.ausdauer), konstitution: w(a.konstitution),
    mut: a.mut, aggression: a.aggression,
  };
}

/** Kampfwerte eines Gegners, mit oder ohne seine verborgene Tagesform. */
export function npcKampfwerte(n: KampfNpc, mitTagesform: boolean): Kampfwerte {
  return kampfwerte(npcAttribute(n), erfahrungsFaktor(n.erfahrung) * (1 + n.bindungO) * (mitTagesform ? 1 + n.tagesform : 1));
}

/**
 * Neigung eines Gegners (aus dem Seed, lesbar): Er sagt am liebsten an, was er am besten kann (Wucht im Verhältnis zur
 * besten hoch `ANSAGE.vorliebe.schaerfe`), Aggression zieht zum Vorstoß; wie oft er fintet, ist je Gegner gezogen (`ANSAGE.finte`), wie
 * leicht er sich verrät, folgt aus seiner Gelassenheit.
 */
export function neigung(seed: number, schluessel: string, werte: Kampfwerte, art: SpielArt): Neigung {
  const z = festerZufall(seed, `neigung:${schluessel}`);
  const beste = Math.max(...KOMMANDOS.map((k) => werte[k]));
  const aggr = (NPC_ARTWERTE[art].aggression - 50) / 100;
  const gewichte = {} as Record<Kommando, number>;
  for (const k of KOMMANDOS) gewichte[k] = (werte[k] / Math.max(1, beste)) ** ANSAGE.vorliebe.schaerfe + ANSAGE.vorliebe.grund;
  gewichte.vorstoss *= 1 + aggr;
  const [f0, f1] = ANSAGE.finte;
  const verrat = ANSAGE.verrat.grund + ANSAGE.verrat.jeGelassenheit * (NPC_ARTWERTE[art].gelassenheit - 50);
  return { gewichte, finte: Math.round((f0 + (f1 - f0) * z.zahl()) * 1000) / 1000, verrat: Math.min(0.9, Math.max(0.2, verrat)) };
}

/** Der Gegner als ansagender Kämpfer einer Kampfaufgabe. */
export function npcAnsager(seed: number, n: KampfNpc, fuehrungHoechstens: number, mitTagesform: boolean): Kampfaufgabe['gegner'] {
  const werte = npcKampfwerte(n, mitTagesform);
  return { ...kaempfer(werte, OHNE_TECHNIK), neigung: neigung(seed, n.schluessel, npcKampfwerte(n, false), n.art), fuehrung: Math.min(fuehrungHoechstens, n.p) };
}

// ---------------------------------------------------------------- Los und Paarungen

/** Wie die sieben Gegner gemischt sind: der erste kämpft gegen den eigenen Drachen, die übrigen paarweise. */
export function kampfLos(seed: number, v: Pick<Veranstaltung, 'id'>, anzahl: number): number[] {
  const z = festerZufall(seed, `kampf-los:${v.id}`);
  const x = Array.from({ length: anzahl }, (_, i) => i);
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(z.zahl() * (i + 1));
    [x[i], x[j]] = [x[j]!, x[i]!];
  }
  return x;
}

/** Index (im Gegnerfeld) des Gegners, gegen den der eigene Drache kämpft. */
export function losgegner(seed: number, v: Pick<Veranstaltung, 'id'>, anzahl: number): number {
  return kampfLos(seed, v, anzahl)[0]!;
}

/** Gastkämpfer: ein durchschnittlicher Gegner der Liga (für den Gegner des Spielers, wenn kein eigener startet, und das Sparring). */
export function gastkaempfer(seed: number, liga: Liga, schluessel: string, mittel: number, p: number, art?: SpielArt): KampfNpc {
  const z = festerZufall(seed, `gastkaempfer:${schluessel}`);
  const arten = NPC_FELD[liga].kampfArten;
  let gewaehlt = art;
  if (!gewaehlt) {
    const eintraege = (Object.entries(arten) as [SpielArt, number][]).filter(([, g]) => g > 0);
    let r = z.zahl() * eintraege.reduce((s, [, g]) => s + g, 0);
    for (const [a, g] of eintraege) {
      r -= g;
      if (r < 0) { gewaehlt = a; break; }
    }
    gewaehlt ??= eintraege[eintraege.length - 1]![0];
  }
  const [e0, e1] = NPC_FELD[liga].erfahrung;
  return { art: gewaehlt, niveau: mittel, erfahrung: Math.round((e0 + e1) / 2), bindungO: 0, p, tagesform: 0, schluessel: `gast:${schluessel}` };
}

/** Ergebnis eines Kampfs zwischen zwei Gegnern: der erste antwortet, der zweite sagt an. */
export function npcKampf(
  seed: number, ringregel: Ringregel, schluessel: string, antwortet: KampfNpc, sagtAn: KampfNpc, fuehrungHoechstens: number, mitTagesform: boolean,
): { readonly antwortet: number; readonly sagtAn: number } {
  const a: Kampfaufgabe = {
    ringregel, seed: aufgabenSeed(seed, `kampf:${schluessel}`),
    eigen: kaempfer(npcKampfwerte(antwortet, mitTagesform), OHNE_TECHNIK),
    gegner: npcAnsager(seed, sagtAn, fuehrungHoechstens, mitTagesform),
  };
  const z = simuliereKampf(a, erzeugePilot(Math.min(fuehrungHoechstens, antwortet.p), aufgabenSeed(seed, `pilot:${antwortet.schluessel}`)));
  const e = z.ergebnis!;
  return { antwortet: rundeErgebnis('kampf', e.wertung.eigen), sagtAn: rundeErgebnis('kampf', e.wertung.gegner) };
}

/**
 * Ergebnisse aller Gegner einer Kampf-Veranstaltung ohne eigenen Drachen (erwartet: ohne, Ergebnis: mit verborgener
 * Tagesform): Der Losgegner kämpft gegen einen Gastkämpfer, die übrigen paarweise.
 */
export function kampfFeld(
  seed: number, v: Veranstaltung, npcs: readonly KampfNpc[], gast: KampfNpc, fuehrungHoechstens: number,
): { readonly erwartet: number; readonly ergebnis: number }[] {
  const los = kampfLos(seed, v, npcs.length);
  const ringregel = ringregelVon(v);
  const erwartet: number[] = new Array<number>(npcs.length).fill(0);
  const ergebnis: number[] = new Array<number>(npcs.length).fill(0);
  const kaempfe: [number, KampfNpc, number | null, KampfNpc][] = [[los[0]!, npcs[los[0]!]!, null, gast]];
  for (let i = 1; i + 1 < los.length; i += 2) kaempfe.push([los[i]!, npcs[los[i]!]!, los[i + 1]!, npcs[los[i + 1]!]!]);
  if (los.length % 2 === 0) kaempfe.push([los[los.length - 1]!, npcs[los[los.length - 1]!]!, null, gast]);
  for (const [i, a, j, b] of kaempfe) {
    // Der Losgegner sagt an wie gegen den eigenen Drachen; in den übrigen Paarungen antwortet der erste.
    const schluessel = `${v.id}:${i}:${j ?? 'gast'}`;
    for (const mit of [false, true]) {
      const r = j === null ? npcKampf(seed, ringregel, schluessel, b, a, fuehrungHoechstens, mit) : npcKampf(seed, ringregel, schluessel, a, b, fuehrungHoechstens, mit);
      const ziel = mit ? ergebnis : erwartet;
      if (j === null) ziel[i] = r.sagtAn;
      else {
        ziel[i] = r.antwortet;
        ziel[j] = r.sagtAn;
      }
    }
  }
  return npcs.map((_, i) => ({ erwartet: erwartet[i]!, ergebnis: ergebnis[i]! }));
}

/** Kampfaufgabe des eigenen Drachen gegen einen Gegner (seine Kampfwerte, seine Handhabung). */
export function eigeneKampfaufgabe(
  seed: number, schluessel: string, ringregel: Ringregel, werte: Kampfwerte, handhabung: Handhabung, gegner: KampfNpc,
  fuehrungHoechstens: number, mitTagesform: boolean,
): Kampfaufgabe {
  return {
    ringregel, seed: aufgabenSeed(seed, `kampf:${schluessel}`), eigen: kaempfer(werte, handhabung),
    gegner: npcAnsager(seed, gegner, fuehrungHoechstens, mitTagesform),
  };
}

/**
 * Ein Kampf ohne Start (Entwicklerseite): der eigene Drache mit diesen Kampfattributen und Techniken gegen einen Gegner
 * der Art mit den Werten seiner Art (Niveau 1, ohne Erfahrung), geführt mit `fuehrung`. `finte` ersetzt, wie oft er
 * fintet (sonst aus dem Seed gezogen), damit sich Finten gezielt ausprobieren lassen.
 */
export function probeKampfaufgabe(o: {
  readonly seed: number; readonly ringregel: Ringregel; readonly eigen: Kampfattribute;
  readonly handhabung?: Pick<Handhabung, 'vorstossKosten' | 'odemKosten' | 'ausweichenKosten' | 'ruhigesAuge'>;
  readonly gegnerart: SpielArt; readonly fuehrung?: number; readonly finte?: number;
}): Kampfaufgabe {
  const npc: KampfNpc = { art: o.gegnerart, niveau: 1, erfahrung: 0, bindungO: 0, p: o.fuehrung ?? 0.5, tagesform: 0, schluessel: `probe:${o.gegnerart}` };
  const gegner = npcAnsager(o.seed, npc, 1, false);
  const finte = o.finte === undefined ? gegner.neigung.finte : Math.min(ANSAGE.finteHoechstens, Math.max(0, o.finte));
  return {
    ringregel: o.ringregel, seed: o.seed, eigen: kaempfer(kampfwerte(o.eigen), o.handhabung ?? OHNE_TECHNIK),
    gegner: { ...gegner, neigung: { ...gegner.neigung, finte } },
  };
}
