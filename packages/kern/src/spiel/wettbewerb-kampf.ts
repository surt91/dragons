/**
 * Der Kampf im Wettbewerb (wettbewerbe.md, Kampf): Kampfwerte aus den Attributen, die Kämpfer der Gegner mit ihrer
 * Neigung, die Paarungen einer Veranstaltung und ein eigener Drache als Gegner im Übungskampf. Die Logik eines Kampfs selbst
 * steht in `minispiele/kampf.ts`; hier entsteht seine Aufgabe.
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
import { type Handhabung, KAMPF, KAMPF_ECHTZEIT, KAMPF_KO, KOMMANDO, KOMMANDOS, type Kommando, ANSAGE } from './daten/minispiele.ts';
import { type Kampfattribute, type Ligaausgang, NPC_ARTWERTE, NPC_FELD, type RivaleId } from './daten/wettbewerb.ts';
import type { SpielArt } from './daten/arten.ts';
import { erfahrungsFaktor } from './drachenleben.ts';
import { type Veranstaltung } from './festtage.ts';
import type { Ligapaarung, Ligateam } from './kampfliga-plan.ts';
import { auspraegung, festerZufall, phaenotypVon } from './grundlagen.ts';
import {
  type Kaempfer, type Kampfaufgabe, type Kampfwerte, type Neigung, erzeugePilot, koSieger, simuliereKampf,
} from './minispiele/kampf.ts';
import type { Echtzeitaufgabe } from './minispiele/echtzeitkampf.ts';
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
    lp: Math.round(KAMPF_KO.lp.grund + KAMPF_KO.lp.jeKonstitution * attr.konstitution + KAMPF_KO.lp.jePanzerung * attr.panzerung),
    kraft: runde1(KAMPF.kraft.grund + KAMPF.kraft.jeAusdauer * attr.ausdauer),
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

/** Der Gegner als ansagender Kämpfer einer Kampfaufgabe. */
export function npcAnsager(seed: number, n: KampfNpc, fuehrungHoechstens: number, mitTagesform: boolean): Kampfaufgabe['gegner'] {
  const werte = npcKampfwerte(n, mitTagesform);
  return { ...kaempfer(werte, OHNE_TECHNIK), neigung: neigung(seed, n.schluessel, npcKampfwerte(n, false), n.art), fuehrung: Math.min(fuehrungHoechstens, n.p) };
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

/** Ergebnis eines Kampfs zwischen zwei Gegnern: der erste antwortet, der zweite sagt an; dazu Bänder bzw. LP am Ende. */
export function npcKampf(
  seed: number, schluessel: string, antwortet: KampfNpc, sagtAn: KampfNpc, fuehrungHoechstens: number, mitTagesform: boolean,
  ko?: { readonly antwortetHoeherGesetzt: boolean },
): {
  readonly antwortet: number;
  readonly sagtAn: number;
  readonly baender: { readonly antwortet: number; readonly sagtAn: number };
  readonly lp?: { readonly antwortet: number; readonly sagtAn: number };
  readonly lpMax?: { readonly antwortet: number; readonly sagtAn: number };
  readonly gaenge: number;
  readonly sieger?: 'antwortet' | 'sagtAn';
} {
  const a: Kampfaufgabe = {
    seed: aufgabenSeed(seed, `kampf:${schluessel}`),
    eigen: kaempfer(npcKampfwerte(antwortet, mitTagesform), OHNE_TECHNIK),
    gegner: npcAnsager(seed, sagtAn, fuehrungHoechstens, mitTagesform),
    ...(ko ? { art: 'ko' as const } : {}),
  };
  const z = simuliereKampf(a, erzeugePilot(Math.min(fuehrungHoechstens, antwortet.p), aufgabenSeed(seed, `pilot:${antwortet.schluessel}`)));
  const e = z.ergebnis!;
  return {
    antwortet: rundeErgebnis('kampf', e.wertung.eigen), sagtAn: rundeErgebnis('kampf', e.wertung.gegner),
    baender: { antwortet: z.eigen.baender, sagtAn: z.gegner.baender },
    ...(ko ? {
      lp: { antwortet: z.eigen.lp, sagtAn: z.gegner.lp },
      lpMax: { antwortet: a.eigen.werte.lp, sagtAn: a.gegner.werte.lp },
      sieger: koSieger(z, ko.antwortetHoeherGesetzt) === 'eigen' ? 'antwortet' as const : 'sagtAn' as const,
    } : {}),
    gaenge: z.gaenge.length,
  };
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

/** Kampfaufgabe des eigenen Drachen gegen einen Gegner (seine Kampfwerte, seine Handhabung). */
export function eigeneKampfaufgabe(
  seed: number, schluessel: string, werte: Kampfwerte, handhabung: Handhabung, gegner: Kampfaufgabe['gegner'],
  art?: Kampfart,
): Kampfaufgabe {
  return { seed: aufgabenSeed(seed, `kampf:${schluessel}`), eigen: kaempfer(werte, handhabung), gegner, ...(art ? { art } : {}) };
}

/**
 * Ein eigener Drache als ansagender Gegner (Übungskampf am Kampfring, Spieltest 2, Nr. 29): seine Kampfwerte und
 * Techniken, die Neigung aus seinem eigenen Wesen, geführt mit `fuehrung`.
 */
export function eigenerAnsager(
  seed: number, schluessel: string, werte: Kampfwerte, handhabung: Handhabung, wesen: { readonly aggression: number; readonly gelassenheit: number },
  fuehrung: number,
): Kampfaufgabe['gegner'] {
  return { ...kaempfer(werte, handhabung), neigung: neigungMitWesen(seed, schluessel, werte, wesen), fuehrung };
}

/**
 * Ein Kampf ohne Start (Entwicklerseite): der eigene Drache mit diesen Kampfattributen und Techniken gegen einen Gegner
 * der Art mit den Werten seiner Art (Niveau 1, ohne Erfahrung), geführt mit `fuehrung`. `finte` ersetzt, wie oft er
 * fintet (sonst aus dem Seed gezogen), damit sich Finten gezielt ausprobieren lassen.
 */
export function probeKampfaufgabe(o: {
  readonly seed: number; readonly eigen: Kampfattribute;
  readonly handhabung?: Pick<Handhabung, 'vorstossKosten' | 'odemKosten' | 'ausweichenKosten' | 'ruhigesAuge'>;
  readonly gegnerart: SpielArt; readonly fuehrung?: number; readonly finte?: number; readonly art?: Kampfart;
}): Kampfaufgabe {
  const npc: KampfNpc = { art: o.gegnerart, niveau: 1, erfahrung: 0, bindungO: 0, p: o.fuehrung ?? 0.5, tagesform: 0, schluessel: `probe:${o.gegnerart}` };
  const gegner = npcAnsager(o.seed, npc, 1, false);
  const finte = o.finte === undefined ? gegner.neigung.finte : Math.min(ANSAGE.finteHoechstens, Math.max(0, o.finte));
  return {
    seed: o.seed, eigen: kaempfer(kampfwerte(o.eigen), o.handhabung ?? OHNE_TECHNIK),
    gegner: { ...gegner, neigung: { ...gegner.neigung, finte } },
    ...(o.art ? { art: o.art } : {}),
  };
}

/** Reflexe im Echtzeit-Kampf (ADR 0061): abgeleitet aus Wendigkeit und Gelassenheit, kein eigenes Attribut. */
export function kampfreflexe(a: { readonly wendigkeit: number; readonly gelassenheit: number }): number {
  return KAMPF_ECHTZEIT.reflexe.wendigkeit * a.wendigkeit + KAMPF_ECHTZEIT.reflexe.gelassenheit * a.gelassenheit;
}

/** Echtzeit-Kampf ohne Start (Prototyp auf der Entwicklerseite): eigene Attribute gegen einen Gegner aus den Artwerten. */
export function probeEchtzeitaufgabe(o: {
  readonly seed: number; readonly eigen: Kampfattribute & { readonly gelassenheit: number }; readonly gegnerart: SpielArt; readonly niveau: number; readonly fuehrung: number;
  /** Wie oft der eigene Drache das Ruhige Auge hat. */
  readonly auge?: number;
}): Echtzeitaufgabe {
  const npc: KampfNpc = { art: o.gegnerart, niveau: o.niveau, erfahrung: 0, bindungO: 0, p: o.fuehrung, tagesform: 0, schluessel: `probe:${o.gegnerart}` };
  return {
    seed: o.seed,
    eigen: { werte: kampfwerte(o.eigen), reflexe: kampfreflexe(o.eigen), auge: o.auge ?? 0, finte: 0 },
    gegner: {
      werte: npcKampfwerte(npc, false), fuehrung: o.fuehrung, auge: 0,
      finte: neigung(o.seed, npc.schluessel, npcKampfwerte(npc, false), npc.art).finte,
      reflexe: kampfreflexe({ wendigkeit: npcAttribute(npc).wendigkeit, gelassenheit: NPC_ARTWERTE[o.gegnerart].gelassenheit }),
    },
  };
}

/**
 * Ausgang eines Ligakampfs nach den Bändern am Ende (ADR 0033): mehr Bänder ist ein Sieg, gleich viele ein Unentschieden.
 * Die feine Wertung (Punkte der Gänge) entscheidet hier nicht; sie misst nur noch die Führung.
 */
export function ligaausgangAus(baender: { readonly eigen: number; readonly gegner: number }): Ligaausgang {
  if (baender.eigen > baender.gegner) return 'sieg';
  return baender.eigen < baender.gegner ? 'niederlage' : 'unentschieden';
}
