/**
 * Der Kampf im Wettbewerb (wettbewerbe.md, Kampf): Kampfwerte aus den Attributen, die Kämpfer der Gegner mit ihrer
 * Neigung, die Paarungen einer Veranstaltung und ein eigener Drache als Gegner im Übungskampf. Die Logik eines Kampfs selbst
 * steht in `minispiele/kampf.ts` (Bänder, rundenweise) und `minispiele/echtzeitkampf.ts` (K. o., Echtzeit); hier entsteht
 * seine Aufgabe.
 *
 * Paarung (Kampfliga, ADR 0033): Wer an einem Spieltag gegen wen kämpft, sagt der Spielplan (`kampfliga-plan.ts`). Je
 * Gestüt kämpft einer, also nie ein eigener gegen einen eigenen. Startet kein eigener Drache, kämpft sein Gegner laut
 * Plan gegen einen Gastkämpfer, der nicht in der Tabelle steht. In jeder Paarung sagt einer an und der andere antwortet;
 * der eigene Drache antwortet immer, sein Gegner sagt an.
 *
 * Ein Aushängeschild (ADR 0027) ist nur Name und Aussehen: Seine Kampfwerte kommen wie bei jedem Gegner aus Art, Liga
 * und Gestüt, nicht aus seinem Genom. So werden Rivalen nicht über die Generationen stärker.
 */
import { type Phaenotyp } from '../genetik/phaenotyp.ts';
import { type Handhabung, KAMPF, KAMPF_ECHTZEIT, KOMMANDO, KOMMANDOS, type Kommando, ANSAGE } from './daten/minispiele.ts';
import { type Kampfattribute, type Ligaausgang, NPC_ARTWERTE, NPC_FELD, type RivaleId } from './daten/wettbewerb.ts';
import type { SpielArt } from './daten/arten.ts';
import { erfahrungsFaktor } from './drachenleben.ts';
import { type Veranstaltung } from './festtage.ts';
import type { Ligapaarung, Ligateam } from './kampfliga-plan.ts';
import { auspraegung, festerZufall, phaenotypVon } from './grundlagen.ts';
import {
  type Kaempfer, type Kampfaufgabe, type Kampfwerte, type Neigung, erzeugePilot, koSiegerAus, simuliereKampf,
} from './minispiele/kampf.ts';
import {
  type EchtzeitKaempfer, type Echtzeitaufgabe, echtzeitWertung, erzeugeEchtzeitpilot, gegnerPilot, spieleEchtzeit,
} from './minispiele/echtzeitkampf.ts';
import type { Drache, Kampfart, Liga } from './typen.ts';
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
    odem: gespreizt('odem'),
    lp: Math.round(KAMPF_ECHTZEIT.lp.grund + KAMPF_ECHTZEIT.lp.jeKonstitution * attr.konstitution + KAMPF_ECHTZEIT.lp.jePanzerung * attr.panzerung),
    kraft: runde1(KAMPF.kraft.grund + KAMPF.kraft.jeAusdauer * attr.ausdauer),
    erholung: Math.round((KAMPF.erholung.grund + KAMPF.erholung.jeKonstitution * attr.konstitution) * 100) / 100, mut: attr.mut,
  };
}

/** Reflexe im K.-o.-Kampf (ADR 0061): abgeleitet aus Wendigkeit und Gelassenheit, kein eigenes Attribut. */
export function kampfreflexe(a: { readonly wendigkeit: number; readonly gelassenheit: number }): number {
  return KAMPF_ECHTZEIT.reflexe.wendigkeit * a.wendigkeit + KAMPF_ECHTZEIT.reflexe.gelassenheit * a.gelassenheit;
}

/** Kampf-Basiswert (für Anzeige und Startaussicht): Mittel der Wucht der vier Kommandos. */
export function kampfBasiswert(w: Kampfwerte): number {
  return runde1(KOMMANDOS.reduce((s, k) => s + w[k], 0) / KOMMANDOS.length);
}

type Kampfhandhabung = Pick<Handhabung, 'vorstossKosten' | 'odemKosten' | 'ausweichenKosten' | 'ruhigesAuge'>;

/** Kraft je Kommando nach Techniken, nie unter 0. */
function kostenMit(grund: Readonly<Record<Kommando, number>>, h: Kampfhandhabung): Record<Kommando, number> {
  const verschiebung: Readonly<Record<Kommando, number>> = { vorstoss: h.vorstossKosten, abwehr: 0, ausweichen: h.ausweichenKosten, odem: h.odemKosten };
  const kosten = {} as Record<Kommando, number>;
  for (const k of KOMMANDOS) kosten[k] = Math.max(0, grund[k] + verschiebung[k]);
  return kosten;
}

const GRUNDKOSTEN = {
  vorstoss: KOMMANDO.vorstoss.kosten, abwehr: KOMMANDO.abwehr.kosten, ausweichen: KOMMANDO.ausweichen.kosten, odem: KOMMANDO.odem.kosten,
} as const satisfies Readonly<Record<Kommando, number>>;

/** Kämpfer aus Werten und Handhabung (Kosten nach Techniken; Ruhiges Auge). */
export function kaempfer(werte: Kampfwerte, h: Kampfhandhabung): Kaempfer {
  return { werte, kosten: kostenMit(GRUNDKOSTEN, h), auge: Math.max(0, h.ruhigesAuge) };
}

export const OHNE_TECHNIK = { vorstossKosten: 0, odemKosten: 0, ausweichenKosten: 0, ruhigesAuge: 0 } as const;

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
function npcKampfwerte(n: KampfNpc, mitTagesform: boolean): Kampfwerte {
  return kampfwerte(npcAttribute(n), erfahrungsFaktor(n.erfahrung) * (1 + n.bindungO) * (mitTagesform ? 1 + n.tagesform : 1));
}

/**
 * Neigung eines Gegners (aus dem Seed, lesbar): Er sagt am liebsten an, was er am besten kann (Wucht im Verhältnis zur
 * besten hoch `ANSAGE.vorliebe.schaerfe`), Aggression zieht zum Vorstoß; wie oft er fintet, ist je Gegner gezogen (`ANSAGE.finte`), wie
 * leicht er sich verrät, folgt aus seiner Gelassenheit.
 */
function neigung(seed: number, schluessel: string, werte: Kampfwerte, art: SpielArt): Neigung {
  return neigungMitWesen(seed, schluessel, werte, NPC_ARTWERTE[art]);
}

/** Neigung aus Aggression und Gelassenheit (0–100): beim Gegner die seiner Art, beim eigenen Drachen seine eigenen. */
function neigungMitWesen(
  seed: number, schluessel: string, werte: Kampfwerte, wesen: { readonly aggression: number; readonly gelassenheit: number },
): Neigung {
  const z = festerZufall(seed, `neigung:${schluessel}`);
  const beste = Math.max(...KOMMANDOS.map((k) => werte[k]));
  const aggr = (wesen.aggression - 50) / 100;
  const gewichte = {} as Record<Kommando, number>;
  for (const k of KOMMANDOS) gewichte[k] = (werte[k] / Math.max(1, beste)) ** ANSAGE.vorliebe.schaerfe + ANSAGE.vorliebe.grund;
  gewichte.vorstoss *= 1 + aggr;
  const [f0, f1] = ANSAGE.finte;
  const verrat = ANSAGE.verrat.grund + ANSAGE.verrat.jeGelassenheit * (wesen.gelassenheit - 50);
  return { gewichte, finte: Math.round((f0 + (f1 - f0) * z.zahl()) * 1000) / 1000, verrat: Math.min(0.9, Math.max(0.2, verrat)) };
}

/** Was beide Kampfarten von einem Gegner brauchen: seine Techniken, wie er kämpft und geführt wird und seine Reflexe. */
export interface Kampfgegnerdaten {
  readonly werte: Kampfwerte;
  readonly handhabung: Kampfhandhabung;
  readonly neigung: Neigung;
  readonly fuehrung: number;
  readonly reflexe: number;
}

/** Ein Gegner aus dem Gegnerfeld. */
export function npcGegner(seed: number, n: KampfNpc, fuehrungHoechstens: number, mitTagesform: boolean): Kampfgegnerdaten {
  const werte = npcKampfwerte(n, mitTagesform);
  return {
    werte, handhabung: OHNE_TECHNIK, neigung: neigung(seed, n.schluessel, npcKampfwerte(n, false), n.art), fuehrung: Math.min(fuehrungHoechstens, n.p),
    reflexe: kampfreflexe({ wendigkeit: npcAttribute(n).wendigkeit, gelassenheit: NPC_ARTWERTE[n.art].gelassenheit }),
  };
}

// ---------------------------------------------------------------- Paarungen

/** Gastkämpfer: ein durchschnittlicher Gegner der Liga (für den Gegner des Spielers, wenn kein eigener startet). */
export function gastkaempfer(seed: number, liga: Liga, schluessel: string, mittel: number, p: number): KampfNpc {
  const z = festerZufall(seed, `gastkaempfer:${schluessel}`);
  const eintraege = (Object.entries(NPC_FELD[liga].kampfArten) as [SpielArt, number][]).filter(([, g]) => g > 0);
  let gewaehlt: SpielArt | undefined;
  let r = z.zahl() * eintraege.reduce((s, [, g]) => s + g, 0);
  for (const [a, g] of eintraege) {
    r -= g;
    if (r < 0) { gewaehlt = a; break; }
  }
  gewaehlt ??= eintraege[eintraege.length - 1]![0];
  const [e0, e1] = NPC_FELD[liga].erfahrung;
  return { art: gewaehlt, niveau: mittel, erfahrung: Math.round((e0 + e1) / 2), bindungO: 0, p, tagesform: 0, schluessel: `gast:${schluessel}` };
}

/** Bänderkampf zwischen zwei Gegnern: der erste antwortet, der zweite sagt an; Wertungen und Bänder am Ende. */
function npcKampf(seed: number, schluessel: string, antwortet: KampfNpc, sagtAn: KampfNpc, fuehrungHoechstens: number, mitTagesform: boolean): {
  readonly antwortet: number;
  readonly sagtAn: number;
  readonly baender: { readonly antwortet: number; readonly sagtAn: number };
} {
  const a = baenderkampf(
    aufgabenSeed(seed, `kampf:${schluessel}`), kaempfer(npcKampfwerte(antwortet, mitTagesform), OHNE_TECHNIK),
    npcGegner(seed, sagtAn, fuehrungHoechstens, mitTagesform),
  );
  const z = simuliereKampf(a, erzeugePilot(Math.min(fuehrungHoechstens, antwortet.p), aufgabenSeed(seed, `pilot:${antwortet.schluessel}`)));
  const e = z.ergebnis!;
  return {
    antwortet: rundeErgebnis('kampf', e.wertung.eigen), sagtAn: rundeErgebnis('kampf', e.wertung.gegner),
    baender: { antwortet: z.eigen.baender, sagtAn: z.gegner.baender },
  };
}

/** K.-o.-Kampf zwischen zwei Gegnern im Turnier: Sieger (0 der erste), Lebenspunkte am Ende und Dauer in Sekunden. */
export function npcEchtzeitkampf(
  seed: number, schluessel: string, npcs: readonly [KampfNpc, KampfNpc], fuehrungHoechstens: number, ersterHoeherGesetzt: boolean,
): { readonly sieger: 0 | 1; readonly lp: readonly [number, number]; readonly lpMax: readonly [number, number]; readonly dauer: number } {
  const [erster, zweiter] = npcs.map((n) => npcGegner(seed, n, fuehrungHoechstens, true)) as [Kampfgegnerdaten, Kampfgegnerdaten];
  const grund = echtzeitkampf(aufgabenSeed(seed, `kampf:${schluessel}`), echtzeitKaempfer(erster, true), zweiter);
  const a: Echtzeitaufgabe = { ...grund, eigen: { ...grund.eigen, finte: erster.neigung.finte } };
  const z = spieleEchtzeit(a, erzeugeEchtzeitpilot(a, 'eigen', erster.fuehrung, aufgabenSeed(seed, `pilot:${npcs[0].schluessel}`)), gegnerPilot(a));
  return {
    sieger: koSiegerAus(z.sieger!, echtzeitWertung(a, z), ersterHoeherGesetzt) === 'eigen' ? 0 : 1,
    lp: [z.eigen.lp, z.gegner.lp], lpMax: [a.eigen.werte.lp, a.gegner.werte.lp], dauer: kampfdauer(z.schritt),
  };
}

/** Dauer eines K.-o.-Kampfs in Sekunden (eine Nachkommastelle) aus seinen Schritten. */
export function kampfdauer(schritte: number): number {
  return Math.round(10 * schritte / KAMPF_ECHTZEIT.schritteJeSekunde) / 10;
}

/** Ergebnis eines Gegners an einem Spieltag: Wertung ohne und mit verborgener Tagesform, Bänder am Ende (mit Tagesform). */
export interface LigaNpcErgebnis {
  readonly erwartet: number;
  readonly ergebnis: number;
  readonly ligakampf: { readonly baender: { readonly eigen: number; readonly gegner: number } };
}

/**
 * Ergebnisse aller Gegner eines Spieltags ohne eigenen Drachen (`npcs` in der Reihenfolge von `mitglieder`): die
 * Paarungen des Spielplans; der Gegner des eigenen Gestüts kämpft gegen den Gastkämpfer.
 */
export function ligaFeld(
  seed: number, v: Veranstaltung, mitglieder: readonly RivaleId[], paarungen: readonly Ligapaarung[], npcs: readonly KampfNpc[], gast: KampfNpc,
  fuehrungHoechstens: number,
): LigaNpcErgebnis[] {
  const index = (t: RivaleId) => mitglieder.indexOf(t);
  const neu: (LigaNpcErgebnis | undefined)[] = npcs.map(() => undefined);
  const teamIndex = (t: Ligateam): number | null => {
    switch (t) {
      case 'eigen': return null;
      default: return index(t);
    }
  };
  for (const p of paarungen) {
    const i = teamIndex(p.antwortet);
    const j = index(p.sagtAn);
    const schluessel = `${v.id}:${i ?? 'gast'}:${j}`;
    const a = i === null ? gast : npcs[i]!;
    const ohne = npcKampf(seed, schluessel, a, npcs[j]!, fuehrungHoechstens, false);
    const mit = npcKampf(seed, schluessel, a, npcs[j]!, fuehrungHoechstens, true);
    neu[j] = { erwartet: ohne.sagtAn, ergebnis: mit.sagtAn, ligakampf: { baender: { eigen: mit.baender.sagtAn, gegner: mit.baender.antwortet } } };
    if (i !== null) neu[i] = { erwartet: ohne.antwortet, ergebnis: mit.antwortet, ligakampf: { baender: { eigen: mit.baender.antwortet, gegner: mit.baender.sagtAn } } };
  }
  return neu.map((x) => x!);
}

// ---------------------------------------------------------------- Aufgaben

/** Aufgabe eines Kampfs, je nach Kampfart (`art`): rundenweise um Bänder oder in Echtzeit bis zum K. o. */
export type JedeKampfaufgabe = Kampfaufgabe | Echtzeitaufgabe;

function baenderkampf(seed: number, eigen: Kaempfer, g: Kampfgegnerdaten): Kampfaufgabe {
  return { art: 'baender', seed, eigen, gegner: { ...kaempfer(g.werte, g.handhabung), neigung: g.neigung, fuehrung: g.fuehrung } };
}

/** Kämpfer im K.-o.-Kampf. Finten gibt ihm die Aufgabe: Der Spieler täuscht selbst. */
function echtzeitKaempfer(k: Pick<Kampfgegnerdaten, 'werte' | 'handhabung' | 'reflexe'>, buesst: boolean): EchtzeitKaempfer {
  return {
    werte: k.werte, reflexe: k.reflexe, kosten: kostenMit(KAMPF_ECHTZEIT.kosten, k.handhabung), auge: Math.max(0, k.handhabung.ruhigesAuge),
    finte: 0, buesst,
  };
}

/** Was der K.-o.-Kampf von einem Gegner braucht. */
export type Echtzeitgegner = Omit<Kampfgegnerdaten, 'neigung'> & { readonly neigung: Pick<Neigung, 'finte'> };

function echtzeitkampf(seed: number, eigen: EchtzeitKaempfer, g: Echtzeitgegner): Echtzeitaufgabe {
  // Das Ruhige Auge hat nur der Spieler, wie im Bänderkampf
  return { art: 'ko', seed, eigen, gegner: { ...echtzeitKaempfer(g, true), auge: 0, finte: g.neigung.finte, fuehrung: g.fuehrung } };
}

/** K.-o.-Kampf eines eigenen Drachen gegen einen Gegner. */
export function eigenerEchtzeitkampf(seed: number, eigen: Pick<Kampfgegnerdaten, 'werte' | 'handhabung' | 'reflexe'>, gegner: Echtzeitgegner): Echtzeitaufgabe {
  return echtzeitkampf(seed, echtzeitKaempfer(eigen, false), gegner);
}

/** Kampfaufgabe des eigenen Drachen gegen einen Gegner (seine Kampfwerte, seine Handhabung, seine Reflexe). */
export function eigeneKampfaufgabe(
  seed: number, schluessel: string, eigen: Pick<Kampfgegnerdaten, 'werte' | 'handhabung' | 'reflexe'>, gegner: Kampfgegnerdaten, art: Kampfart,
): JedeKampfaufgabe {
  const s = aufgabenSeed(seed, `kampf:${schluessel}`);
  switch (art) {
    case 'baender': return baenderkampf(s, kaempfer(eigen.werte, eigen.handhabung), gegner);
    case 'ko': return eigenerEchtzeitkampf(s, eigen, gegner);
    default: return art satisfies never;
  }
}

/** Zweispieler-Übungskampf: Beide Drachen führt ein Mensch, zu gleichen Bedingungen. */
export function alsZweispieler(a: JedeKampfaufgabe): JedeKampfaufgabe {
  switch (a.art) {
    case 'baender': return { ...a, zweispieler: true };
    case 'ko': return { ...a, zweispieler: true, eigen: { ...a.eigen, auge: 0, buesst: true } };
    default: return a satisfies never;
  }
}

/**
 * Ein eigener Drache als ansagender Gegner (Übungskampf am Kampfring, Spieltest 2, Nr. 29): seine Kampfwerte und
 * Techniken, die Neigung aus seinem eigenen Wesen, geführt mit `fuehrung`.
 */
export function eigenerGegner(
  seed: number, schluessel: string, werte: Kampfwerte, handhabung: Handhabung,
  wesen: { readonly aggression: number; readonly gelassenheit: number; readonly wendigkeit: number }, fuehrung: number,
): Kampfgegnerdaten {
  return { werte, handhabung, neigung: neigungMitWesen(seed, schluessel, werte, wesen), fuehrung, reflexe: kampfreflexe(wesen) };
}

/** Ein Kampf ohne Start (Entwicklerseite, Tests): eigene Attribute und Techniken gegen einen Gegner aus den Artwerten. */
export interface Probekampf {
  readonly seed: number;
  readonly eigen: Kampfattribute & { readonly gelassenheit?: number };
  readonly handhabung?: Kampfhandhabung;
  readonly gegnerart: SpielArt;
  /** Faktor auf die Körperwerte des Gegners (sonst 1). */
  readonly niveau?: number;
  readonly fuehrung?: number;
  /** Ersetzt, wie oft er fintet (sonst aus dem Seed gezogen), damit sich Finten gezielt ausprobieren lassen. */
  readonly finte?: number;
}

function probegegner(o: Probekampf): Kampfgegnerdaten {
  const npc: KampfNpc = {
    art: o.gegnerart, niveau: o.niveau ?? 1, erfahrung: 0, bindungO: 0, p: o.fuehrung ?? 0.5, tagesform: 0, schluessel: `probe:${o.gegnerart}`,
  };
  const g = npcGegner(o.seed, npc, 1, false);
  const finte = o.finte === undefined ? g.neigung.finte : Math.min(ANSAGE.finteHoechstens, Math.max(0, o.finte));
  return { ...g, neigung: { ...g.neigung, finte } };
}

export function probeKampfaufgabe(o: Probekampf): Kampfaufgabe {
  return baenderkampf(o.seed, kaempfer(kampfwerte(o.eigen), o.handhabung ?? OHNE_TECHNIK), probegegner(o));
}

export function probeEchtzeitaufgabe(o: Probekampf): Echtzeitaufgabe {
  const reflexe = kampfreflexe({ wendigkeit: o.eigen.wendigkeit, gelassenheit: o.eigen.gelassenheit ?? 50 });
  return eigenerEchtzeitkampf(o.seed, { werte: kampfwerte(o.eigen), handhabung: o.handhabung ?? OHNE_TECHNIK, reflexe }, probegegner(o));
}

/**
 * Ausgang eines Ligakampfs nach den Bändern am Ende (ADR 0033): mehr Bänder ist ein Sieg, gleich viele ein Unentschieden.
 * Die feine Wertung (Punkte der Gänge) entscheidet hier nicht; sie misst nur noch die Führung.
 */
export function ligaausgangAus(baender: { readonly eigen: number; readonly gegner: number }): Ligaausgang {
  if (baender.eigen > baender.gegner) return 'sieg';
  return baender.eigen < baender.gegner ? 'niederlage' : 'unentschieden';
}
