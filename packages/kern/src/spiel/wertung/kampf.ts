/**
 * Wertung des Kampfs (ADR 0033, 0036): Basiswert, der Gegner eines eigenen Drachen und der Ausgang aus Eingaben oder
 * Führungsgüte. Kampfwerte und Paarungen stehen in `wettbewerb-kampf.ts`, die Kampflogik in `minispiele/`.
 */
import type { Phaenotyp } from '../../genetik/phaenotyp.ts';
import { SPIEL_ARTEN, type SpielArt } from '../daten/arten.ts';
import type { Stellwerte } from '../daten/schwierigkeit.ts';
import { ASSISTENZ_P, NPC_ARTWERTE, NPC_FELD, type RivaleId, WETTBEWERBSMODUS } from '../daten/wettbewerb.ts';
import type { Veranstaltung } from '../festtage.ts';
import { altersfaktor, kalender, phaenotypVon } from '../grundlagen.ts';
import { type Ligateam, ligaMitglieder, ligaPaarungen, spieltagIndex } from '../kampfliga-plan.ts';
import { type Echtzeitaufgabe, type Echtzeitzug, type Echtzeitzustand, echtzeitBeiP, echtzeitBezug, echtzeitWertung, spieleNach } from '../minispiele/echtzeitkampf.ts';
import { pAusLeistung } from '../minispiele/fuehrung.ts';
import {
  type Kampfaufgabe, type Kampfbezug, type Kampfzustand, type KampfZug, erzeugePilot, kampfZuEnde, kampfbezug, simuliereKampf,
} from '../minispiele/kampf.ts';
import { gegnerFuehrungHoechstens, gegnerStaerke } from '../stellwerte.ts';
import { type Drache, Spielfehler } from '../typen.ts';
import { kampfwertung, rundeErgebnis } from '../wettbewerb-einheit.ts';
import {
  type JedeKampfaufgabe, type KampfNpc, type Kampfgegnerdaten, eigeneKampfaufgabe, eigenerGegner, gastkaempfer, npcGegner, kampfBasiswert,
  kampfattributeVon, kampfdauer, kampfreflexe, kampfwerte,
} from '../wettbewerb-kampf.ts';
import { alsLeistung } from '../wettbewerb-leistung.ts';
import { faktoren } from './faktoren.ts';
import { type KorridorEinfluss, OHNE_GAESTE, alsObjekt, erwartungP, runde, schwerpunktOder, verschiebung } from './gemeinsam.ts';
import type { Basiswert, Disziplinwertung, Faktoren, Feld, FeldStarter, Npc, Startlage } from './schnittstelle.ts';

export interface Kampfminispiel {
  readonly disziplin: 'kampf';
  readonly aufgabe: JedeKampfaufgabe;
  readonly bezug: Kampfbezug;
  /** Der Gegner (Gestüt, Art, gezogener Name); Name und Aussehen eines Aushängeschilds liefert die Startvorbereitung. */
  readonly gegner: { readonly name: string; readonly gestuet: string; readonly art: SpielArt };
}

function kampfBasis(d: Drache, woche: number, phaenotyp: Phaenotyp, f: Faktoren): Basiswert {
  // Der Altersfaktor steckt in der Ausprägung; Mut und Aggression sind Wesen.
  const werte = kampfattributeVon(d, woche, phaenotyp);
  const b = kampfBasiswert(kampfwerte(werte));
  return {
    basiswert: runde(Math.max(1, b * f.tagesform * f.erfahrung)), werte, alter: altersfaktor(d, woche, phaenotyp), ...f,
  };
}

/** Kampfwerte eines eigenen Drachen: Wucht mit Tagesform, Erfahrung und Verschiebung o (Bindung, Eigenheiten). */
export function startKampfwerte(basis: Basiswert, d: Drache, woche: number, o: number, ph: Phaenotyp = phaenotypVon(d)) {
  return kampfwerte(kampfattributeVon(d, woche, ph), basis.tagesform * basis.erfahrung * (1 + o));
}

// ---------------------------------------------------------------- Gegner

/** Ein Gegner als Kämpfer (Schlüssel aus Veranstaltung und gezogenem Namen). */
export function kampfNpc(v: Pick<Veranstaltung, 'id'>, n: Npc): KampfNpc {
  return { art: n.art, niveau: n.niveau, erfahrung: n.erfahrung, bindungO: n.bindungO, p: n.p, tagesform: n.tagesform, schluessel: `${v.id}:${n.name}` };
}

/** Gastkämpfer einer Veranstaltung: durchschnittlich für die Liga, geführt wie von einem mittleren Coach der Liga. */
export function kampfGast(seed: number, v: Veranstaltung, w: Stellwerte): KampfNpc {
  const [s0, s1] = NPC_FELD[v.liga].skill;
  return gastkaempfer(seed, v.liga, v.id, gegnerStaerke(w, v.liga, 'kampf').mittel, erwartungP((s0 + s1) / 2));
}

/** Mitglieder und Paarungen des Spieltags einer Veranstaltung der Kampfliga. */
export function spieltagsplan(seed: number, v: Veranstaltung): { readonly jahr: number; readonly runde: number; readonly mitglieder: readonly RivaleId[]; readonly paarungen: ReturnType<typeof ligaPaarungen> } {
  const k = kalender(v.woche);
  const runde = spieltagIndex(k.wocheImJahr);
  if (runde === null) throw new Spielfehler('keinSpieltag', `${v.id} ist kein Spieltag der Kampfliga.`);
  return { jahr: k.jahr, runde, mitglieder: ligaMitglieder(seed, k.jahr, v.liga), paarungen: ligaPaarungen(seed, k.jahr, v.liga, runde) };
}

/** Der Gegner eines eigenen Drachen im Ligakampf (laut Spielplan): Index im Gegnerfeld, wer er ist und was er mitbringt. */
export interface Kampfgegner {
  readonly index: number;
  readonly starter: FeldStarter;
  readonly npc: KampfNpc;
}

/** Der Gegner, den der Spielplan der Kampfliga einem eigenen Drachen zulost. */
export function losgegner({ seed, v, gegner }: Feld): Kampfgegner {
  const index = kampfgegnerIndex(seed, v);
  if (index === null) throw new Spielfehler('keinKampf', `${v.id} ist kein Kampf.`);
  const { zug, npc } = gegner[index]!;
  return { index, starter: { rivale: zug.rivale, gast: zug.gast, art: zug.art, name: zug.name }, npc: kampfNpc(v, npc) };
}

/**
 * Der Gegner, gegen den ein eigener Drache an einem Spieltag der Kampfliga kämpft (Index im Gegnerfeld = in den
 * Mitgliedern der Liga, laut Spielplan). Nur in der Kampfliga; sonst `null`.
 */
export function kampfgegnerIndex(seed: number, v: Veranstaltung): number | null {
  switch (v.modus) {
    case 'feld':
    case 'turnier':
      return null;
    case 'liga': {
      const plan = spieltagsplan(seed, v);
      const eigen = plan.paarungen.find((p) => p.antwortet === EIGEN)!;
      return plan.mitglieder.indexOf(eigen.sagtAn);
    }
    default: return v.modus satisfies never;
  }
}

const EIGEN: Ligateam = 'eigen';

/**
 * Gegen wen ein Kampf geht: den Losgegner der Veranstaltung (`los`, mit oder ohne seine verborgene Tagesform – die
 * Startaussicht rechnet ohne), einen bestimmten Kämpfer (`npc`, etwa ein Gegner im Turnierbaum) oder einen anderen
 * eigenen Drachen (Übungskampf am Kampfring, Spieltest 2, Nr. 29).
 */
export type Kampfgegnerwahl =
  | { readonly art: 'los'; readonly mitTagesform: boolean }
  | {
    readonly art: 'npc'; readonly npc: KampfNpc; readonly name: string; readonly gestuet: string; readonly artId: SpielArt;
    readonly mitTagesform: boolean;
  }
  | {
    readonly art: 'eigen'; readonly drache: Drache; readonly einfluesse: readonly KorridorEinfluss[]; readonly gestuet: string;
    readonly anzeigeArt: SpielArt;
  };

/** Was außer der Wucht zählt: Aggression und Gelassenheit (Wesen) und die Wendigkeit für die Reflexe. */
function kampfwesen(d: Drache, woche: number, ph: Phaenotyp): { readonly aggression: number; readonly gelassenheit: number; readonly wendigkeit: number } {
  return { aggression: ph.potenzial.aggression, gelassenheit: ph.potenzial.gelassenheit, wendigkeit: kampfattributeVon(d, woche, ph).wendigkeit };
}

function bezugDesKampfs(a: JedeKampfaufgabe): Kampfbezug {
  switch (a.art) {
    case 'baender': return kampfbezug(a);
    case 'ko': return echtzeitBezug(a);
    default: return a satisfies never;
  }
}

/** Der Gegner eines Kampfs und wie er heißt. */
function kampfwahl(
  { seed, v, woche, w, kampf: wahl, feld }: Startlage,
): { readonly daten: Kampfgegnerdaten; readonly gegner: { readonly name: string; readonly gestuet: string; readonly art: SpielArt } } {
  switch (wahl.art) {
    case 'los': {
      const g = losgegner(feld());
      return {
        daten: npcGegner(seed, g.npc, gegnerFuehrungHoechstens(w), wahl.mitTagesform),
        gegner: { name: g.starter.name, gestuet: g.starter.rivale.name, art: g.starter.art },
      };
    }
    case 'npc':
      return {
        daten: npcGegner(seed, wahl.npc, gegnerFuehrungHoechstens(w), wahl.mitTagesform),
        gegner: { name: wahl.name, gestuet: wahl.gestuet, art: wahl.artId },
      };
    case 'eigen': {
      const d = wahl.drache;
      const ph = phaenotypVon(d);
      const basis = kampfBasis(d, woche, ph, faktoren(d, v));
      const werte = startKampfwerte(basis, d, woche, verschiebung(wahl.einfluesse), ph);
      // Geführt wie der Gastkämpfer der Liga (ein mittlerer Coach), nicht besser, als der Grad Gegner führen lässt
      const fuehrung = Math.min(gegnerFuehrungHoechstens(w), kampfGast(seed, v, w).p);
      return {
        daten: eigenerGegner(seed, `${v.id}:${d.id}`, werte, basis.handhabung, kampfwesen(d, woche, ph), fuehrung),
        gegner: { name: d.rufname, gestuet: wahl.gestuet, art: wahl.anzeigeArt },
      };
    }
    default: return wahl satisfies never;
  }
}

// ---------------------------------------------------------------- Ausgang

/**
 * Ergebnis eines Kampfs aus den Eingaben des Spielers (`{ zuege }` im Bänderkampf, `{ eingaben }` im K.-o.-Kampf),
 * geprüft, mit der Führungsgüte p. p misst die Kampfpunkte ohne den Sieg am Bezug desselben Kampfs, damit nicht allein
 * der Ausgang zählt.
 */
export function kampfAusEingaben(a: Kampfminispiel, ausfuehrung: unknown): Kampfausgang & { readonly p: number } {
  const objekt = alsObjekt(ausfuehrung);
  const k = ((): Kampfausgang => {
    switch (a.aufgabe.art) {
      case 'baender':
        if (!('zuege' in objekt)) throw new Spielfehler('falscheWertung', 'Im Kampf zählen die Kommandos.');
        return kampfMitZuegen(a.aufgabe, objekt.zuege as readonly KampfZug[]);
      case 'ko':
        if (!('eingaben' in objekt)) throw new Spielfehler('falscheWertung', 'Im Kampf zählen die Kommandos.');
        return echtzeitausgang(a.aufgabe, spieleNach(a.aufgabe, objekt.eingaben as readonly Echtzeitzug[]));
      default: return a.aufgabe satisfies never;
    }
  })();
  return { ...k, p: kampfFuehrung(a.bezug, k.eigen) };
}

/** Führungsgüte eines Kampfs: Punkte ohne Sieg, gemessen an den Punkten der Bezugspiloten im selben Kampf. */
function kampfFuehrung(bezug: Kampfbezug, wertung: number): number {
  const punkte = (x: number) => kampfwertung(x).punkte;
  const b = { null: punkte(bezug.null), sauber: punkte(bezug.sauber), ideal: punkte(bezug.ideal) };
  return pAusLeistung(punkte(wertung), { null: Math.min(b.null, b.sauber), sauber: b.sauber, ideal: Math.max(b.sauber, b.ideal) });
}

/**
 * Spielt einen Bänderkampf mit den Kommandos des Spielers nach. Fehlen Gänge (die App wurde geschlossen, der Spieler hat
 * aufgegeben), führt der Assistenzmodus sie zu Ende (`ASSISTENZ_P`); so gibt es immer ein Ergebnis.
 */
function kampfMitZuegen(a: Kampfaufgabe, zuege: readonly KampfZug[]): Kampfausgang {
  return baenderausgang(kampfZuEnde(a, zuege, erzeugePilot(ASSISTENZ_P, a.seed)));
}

/** Kampf mit einem simulierten Piloten der Führungsgüte p (Personal, Assistenzmodus, Startaussicht). */
export function kampfBeiP(a: Kampfminispiel, p: number, seed = a.aufgabe.seed): Kampfausgang {
  switch (a.aufgabe.art) {
    case 'baender': return baenderausgang(simuliereKampf(a.aufgabe, erzeugePilot(p, seed)));
    case 'ko': return echtzeitausgang(a.aufgabe, echtzeitBeiP(a.aufgabe, p, seed));
    default: return a.aufgabe satisfies never;
  }
}

/** Womit ein Kampf endete: Bänder, die beide noch tragen, oder Lebenspunkte und Dauer (s). */
export type Kampfende =
  | { readonly art: 'baender'; readonly baender: { readonly eigen: number; readonly gegner: number } }
  | {
    readonly art: 'ko'; readonly dauer: number;
    readonly lp: { readonly eigen: number; readonly gegner: number; readonly eigenMax: number; readonly gegnerMax: number };
  };

/** Ausgang eines Kampfs für die Wertung: beide Wertungen, der Sieger und das Ende. */
export interface Kampfausgang {
  readonly eigen: number;
  readonly gegner: number;
  readonly sieger: 'eigen' | 'gegner' | 'keiner';
  readonly ende: Kampfende;
}

function baenderausgang(z: Kampfzustand): Kampfausgang {
  const e = z.ergebnis!;
  return {
    eigen: rundeErgebnis('kampf', e.wertung.eigen), gegner: rundeErgebnis('kampf', e.wertung.gegner), sieger: e.sieger,
    ende: { art: 'baender', baender: { eigen: z.eigen.baender, gegner: z.gegner.baender } },
  };
}

function echtzeitausgang(a: Echtzeitaufgabe, z: Echtzeitzustand): Kampfausgang {
  const w = echtzeitWertung(a, z);
  return {
    eigen: rundeErgebnis('kampf', w.eigen), gegner: rundeErgebnis('kampf', w.gegner), sieger: z.sieger!,
    ende: {
      art: 'ko', dauer: kampfdauer(z.schritt),
      lp: { eigen: z.eigen.lp, gegner: z.gegner.lp, eigenMax: a.eigen.werte.lp, gegnerMax: a.gegner.werte.lp },
    },
  };
}

export const KAMPF_WERTUNG: Disziplinwertung<'kampf'> = {
  basiswert: (d, _v, woche, phaenotyp, f) => kampfBasis(d, woche, phaenotyp, f),
  arten: (v) => SPIEL_ARTEN.filter((a) => NPC_FELD[v.liga].kampfArten[a] > 0),
  npcArt: (v, rivale, zufall): SpielArt => schwerpunktOder(rivale, NPC_FELD[v.liga].kampfArten, zufall),
  gaeste: () => OHNE_GAESTE,
  npcGrundwert: (art) => kampfBasiswert(kampfwerte(NPC_ARTWERTE[art])),
  npcErgebnis: () => {
    throw new Spielfehler('falscheWertung', 'Im Kampf entsteht das Ergebnis aus der Paarung.');
  },
  start: (x) => {
    const { seed, drache: d, phaenotyp: ph, v, woche, basis, o, schuetze } = x;
    const werte = startKampfwerte(basis, d, woche, o, ph);
    const g = kampfwahl(x);
    const art = v.kampfart ?? (WETTBEWERBSMODUS[v.modus].ko ? 'ko' : 'baender');
    const aufgabe = eigeneKampfaufgabe(seed, schuetze, { werte, handhabung: basis.handhabung, reflexe: kampfreflexe(kampfwesen(d, woche, ph)) }, g.daten, art);
    return { korridor: null, aufgabe: { disziplin: 'kampf', aufgabe, bezug: bezugDesKampfs(aufgabe), gegner: g.gegner } };
  },
  direktesErgebnis: (a, ausfuehrung) => {
    const k = kampfAusEingaben(a, ausfuehrung);
    return { ergebnis: k.eigen, p: k.p };
  },
  leistungsbezug: (a) => alsLeistung('kampf', a.bezug),
};
