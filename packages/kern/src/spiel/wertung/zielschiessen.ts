/** Wertung des Zielschießens: Zielwert nach der Zielbahn, Zielwerte und die Gegner auf der Einzelbahn und in der Meisterschaft. */
import type { Phaenotyp } from '../../genetik/phaenotyp.ts';
import { SPIEL_ARTEN, type SpielArt } from '../daten/arten.ts';
import type { Schiessformat } from '../daten/minispiele.ts';
import { NPC_ARTWERTE, NPC_FELD, ZIELBAHNEN, type Zielgewichte, type Zielwerte } from '../daten/wettbewerb.ts';
import { erfahrungsFaktor } from '../drachenleben.ts';
import { type Veranstaltung, schiessformatVon, zielbahnVon } from '../festtage.ts';
import { altersfaktor, auspraegung, begrenzteMap, phaenotypVon } from '../grundlagen.ts';
import { type Bezugspunkte, erzeugeGegnerSchuetze, erzeugeStand, meisterScheibe, simuliere } from '../minispiele/schiessstand.ts';
import { gegnerFuehrungHoechstens } from '../stellwerte.ts';
import { type Drache, Spielfehler, type Zielbahn } from '../typen.ts';
import { rundeErgebnis } from '../wettbewerb-einheit.ts';
import { alsLeistung, aufgabenSeed, ergebnisBeiP, pAusErgebnis, pruefePunkte, schiessaufgabe, schiessbezug } from '../wettbewerb-leistung.ts';
import type { Zielschiessaufgabe } from '../zielschiessen.ts';
import { OHNE_GAESTE, feldSchluessel, runde, schwerpunktOder } from './gemeinsam.ts';
import type { Basiswert, Disziplinwertung, Faktoren, Feld, Npc, NpcErgebnis } from './schnittstelle.ts';

export interface Schiessaufgabe {
  readonly disziplin: 'zielschiessen';
  readonly aufgabe: Zielschiessaufgabe;
  readonly bezug: Bezugspunkte;
  /** Seed des Schießstands (Wackeln der Hand); das Minispiel muss ihn nehmen, damit der Bezug zu ihm passt. */
  readonly seed: number;
  readonly schiessformat: Schiessformat;
  /** In der Zielschieß-Meisterschaft (C10): alle Gegner mit Etappenpunkten und simulierten Finalschüssen. */
  readonly gegnerFeld?: readonly SchiessGegner[];
}

/**
 * Zielwerte eines Drachen in einer Woche: Ausprägungen (der Altersfaktor steckt darin) und die Gelassenheit als Wesen
 * (Potenzial, sie altert nicht).
 */
export function zielwerteVon(d: Drache, woche: number, phaenotyp: Phaenotyp = phaenotypVon(d)): Zielwerte {
  const a = auspraegung(d, woche, phaenotyp);
  return {
    praezision: a.praezision, odemReichweite: a.odemReichweite, odemKraft: a.odemKraft, wendigkeit: a.wendigkeit, ausdauer: a.ausdauer,
    gelassenheit: phaenotyp.potenzial.gelassenheit,
  };
}

function zielBasiswert(d: Drache, v: Veranstaltung, woche: number, phaenotyp: Phaenotyp, f: Faktoren): Basiswert {
  const werte = zielwerteVon(d, woche, phaenotyp);
  const b = zielwert(werte, zielbahnVon(v));
  return {
    basiswert: runde(Math.max(1, b * f.tagesform * f.erfahrung)), werte, alter: altersfaktor(d, woche, phaenotyp), ...f,
  };
}

/** Gewichte der Attribute in einem Zielschießen (nach der Zielbahn) – für Anschlagbrett und Minispiel. */
export function zielGewichte(v: Pick<Veranstaltung, 'id' | 'zielbahn'>): Zielgewichte {
  return ZIELBAHNEN[zielbahnVon(v)].gewichte;
}

/** Basiswert des Zielschießens aus den Zielwerten: gewichtet nach der Zielbahn. */
export function zielwert(werte: Zielwerte, bahn: Zielbahn): number {
  let b = 0;
  for (const [attribut, w] of Object.entries(ZIELBAHNEN[bahn].gewichte)) b += w * werte[attribut as keyof Zielwerte];
  return b;
}

/** Zielwerte eines eigenen Drachen im Zielschießen: mit Tagesform, Erfahrung und Verschiebung o, höchstens 100. */
export function startZielwerte(basis: Basiswert, d: Drache, woche: number, o: number, ph: Phaenotyp = phaenotypVon(d)): Zielwerte {
  const f = basis.tagesform * basis.erfahrung * (1 + o);
  const w = (x: number) => Math.max(0, Math.min(100, Math.round(x * f * 10) / 10));
  const z = zielwerteVon(d, woche, ph);
  return {
    praezision: w(z.praezision), odemReichweite: w(z.odemReichweite), odemKraft: w(z.odemKraft), wendigkeit: w(z.wendigkeit),
    ausdauer: w(z.ausdauer), gelassenheit: w(z.gelassenheit),
  };
}

/** Zielwerte eines NPC: Werte der Art mal Niveau, Erfahrung und Bindung (höchstens 100). */
function npcZielwerte(n: Npc): Zielwerte {
  const a = NPC_ARTWERTE[n.art];
  const f = n.niveau * erfahrungsFaktor(n.erfahrung) * (1 + n.bindungO);
  const w = (x: number) => Math.min(100, Math.round(x * f * 10) / 10);
  return {
    praezision: w(a.praezision), odemReichweite: w(a.odemReichweite), odemKraft: w(a.odemKraft), wendigkeit: w(a.wendigkeit),
    ausdauer: w(a.ausdauer), gelassenheit: w(a.gelassenheit),
  };
}

/** Ein einzelner simulierter Gegnerschuss im Finalduell der Zielschieß-Meisterschaft (C10, ADR 0043). */
export interface GegnerSchuss {
  readonly x: number;
  readonly y: number;
  readonly wert: number;
  readonly abstand: number;
  readonly art: 'treffer' | 'daneben';
}

/** Ein Gegner in der Zielschieß-Meisterschaft (C10, ADR 0043): Etappenpunkte und echte Finalschüsse. */
export interface SchiessGegner {
  readonly name: string;
  readonly gestuet: string;
  readonly art: SpielArt;
  /** Punkte nach Etappe 1 (2 Weitziele, Cut 8 → 5). */
  readonly etappe1: number;
  /** Punkte nach Etappe 1 + 2 (2 Weitziele + 2 Tonkrüge, Cut 5 → 2). */
  readonly etappe2: number;
  /** Die 3 Finalschüsse auf die große Meisterschaftsscheibe (exakte Einschlag-Koordinaten). */
  readonly finaleSchuesse: readonly GegnerSchuss[];
  /** Deterministischer Stechschuss bei Gleichstand im Finalduell. */
  readonly stechen: GegnerSchuss;
  /** Endpunktzahl in der Rangliste. */
  readonly ergebnis: number;
}

/**
 * Alle 7 Gegner der Zielschieß-Meisterschaft, deterministisch über alle 3 Etappen + Stechen (C10, ADR 0043). Die
 * Wertung fragt je Gegner nach dem ganzen Feld (Cut und Finale hängen an allen), darum zwischengespeichert.
 */
export function meisterschaftsgegner(feld: Feld): readonly SchiessGegner[] {
  return MEISTERSCHAFTEN.hole(feldSchluessel(feld.seed, feld.v, feld.w), () => simuliereMeisterschaft(feld));
}

const MEISTERSCHAFTEN = begrenzteMap<string, readonly SchiessGegner[]>(16);

function simuliereMeisterschaft({ seed, v, w, gegner }: Feld): readonly SchiessGegner[] {
  const roh = gegner.map(({ zug: z, npc: n }, i) => {
    const basisAufgabe = schiessaufgabe(seed, v, npcZielwerte(n));
    // 8. Ziel als Stechschuss auf dieselbe große Meisterschaftsscheibe anhängen
    const mitStechen: Zielschiessaufgabe = {
      ...basisAufgabe,
      ziele: [...basisAufgabe.ziele, meisterScheibe()],
    };
    const gSeed = aufgabenSeed(seed, `schiessmeisterschaft:${v.id}:${i}`);
    const stand = erzeugeStand(mitStechen, gSeed);
    const fuehrung = Math.min(gegnerFuehrungHoechstens(w), Math.max(0.05, n.p * (1 + n.tagesform)));
    const lauf = simuliere(stand, erzeugeGegnerSchuetze(fuehrung, stand, gSeed));
    const alsSchuss = (idx: number): GegnerSchuss => {
      const s = lauf.schuesse[idx];
      const l = stand.lagen[idx]!;
      if (!s || s.art === 'zeit') return { x: l.x + l.r * 1.3, y: l.y, wert: 0, abstand: 1.3, art: 'daneben' };
      return { x: s.x, y: s.y, wert: s.wert, abstand: s.abstand, art: s.art };
    };
    const etappe1 = (lauf.schuesse[0]?.wert ?? 0) + (lauf.schuesse[1]?.wert ?? 0);
    const etappe2 = etappe1 + (lauf.schuesse[2]?.wert ?? 0) + (lauf.schuesse[3]?.wert ?? 0);
    const finaleSchuesse = [alsSchuss(4), alsSchuss(5), alsSchuss(6)] as const;
    const stechen = alsSchuss(7);
    return { name: z.name, gestuet: z.rivale.name, art: z.art, etappe1, etappe2, finaleSchuesse, stechen };
  });
  // Rangfolge nach Etappe 1 (3 Schwächste scheiden aus) und Etappe 2 (Bester zieht ins Finale: 40 + Finalsumme)
  const nachE1 = roh.map((g, i) => ({ i, p: g.etappe1 })).sort((a, b) => b.p - a.p || a.i - b.i);
  const rausE1 = new Set(nachE1.slice(4).map((x) => x.i));
  const weiterE2 = roh.map((g, i) => ({ i, p: g.etappe2 })).filter((x) => !rausE1.has(x.i)).sort((a, b) => b.p - a.p || a.i - b.i);
  const finalist = weiterE2[0]?.i ?? 0;
  return roh.map((g, i) => {
    const finaleSumme = g.finaleSchuesse.reduce((a, s) => a + s.wert, 0);
    const ergebnis = i === finalist ? 40 + finaleSumme : rausE1.has(i) ? g.etappe1 : g.etappe2;
    return { ...g, ergebnis };
  });
}

function npcErgebnis(feld: Feld, index: number): NpcErgebnis {
  const { seed, v, w } = feld;
  const n = feld.gegner[index]!.npc;
  const aufgabe = schiessaufgabe(seed, v, npcZielwerte(n));
  const roh = schiessbezug(aufgabe, aufgabenSeed(seed, `schuetze:${v.id}:${n.name}`));
  const erwartet = ergebnisBeiP('zielschiessen', alsLeistung('zielschiessen', roh), Math.min(gegnerFuehrungHoechstens(w), n.p));
  const format = schiessformatVon(v);
  switch (format) {
    case 'einzelbahn':
      // Tagesform: ein paar Punkte mehr oder weniger, nie über den besten Schützen dieses Drachen
      return { korridor: null, erwartet, ergebnis: rundeErgebnis('zielschiessen', Math.min(roh.ideal, erwartet * (1 + n.tagesform))) };
    case 'meisterschaft':
      return { korridor: null, erwartet, ergebnis: meisterschaftsgegner(feld)[index]!.ergebnis };
    default: return format satisfies never;
  }
}

export const SCHIESS_WERTUNG: Disziplinwertung<'zielschiessen'> = {
  basiswert: zielBasiswert,
  arten: (v) => SPIEL_ARTEN.filter((a) => NPC_FELD[v.liga].zielArten[a] > 0),
  npcArt: (v, rivale, zufall): SpielArt => schwerpunktOder(rivale, NPC_FELD[v.liga].zielArten, zufall),
  gaeste: () => OHNE_GAESTE,
  npcGrundwert: (art, v) => zielwert(NPC_ARTWERTE[art], zielbahnVon(v)),
  npcErgebnis,
  start: ({ seed, drache, phaenotyp, v, woche, basis, o, schuetze, feld }) => {
    const aufgabe = schiessaufgabe(seed, v, startZielwerte(basis, drache, woche, o, phaenotyp), basis.handhabung);
    const standSeed = aufgabenSeed(seed, `schuetze:${schuetze}`);
    const schiessformat = schiessformatVon(v);
    return {
      korridor: null,
      aufgabe: {
        disziplin: 'zielschiessen', aufgabe, bezug: schiessbezug(aufgabe, standSeed), seed: standSeed, schiessformat,
        ...(schiessformat === 'meisterschaft' ? { gegnerFeld: meisterschaftsgegner(feld()) } : {}),
      },
    };
  },
  direktesErgebnis: (a, ausfuehrung) => {
    if (!('punkte' in ausfuehrung) || typeof ausfuehrung.punkte !== 'number') throw new Spielfehler('falscheWertung', 'Im Zielschießen zählen die Punkte.');
    const grund = pruefePunkte(ausfuehrung.punkte, a.aufgabe);
    if (grund) throw new Spielfehler('ungueltigeWertung', grund);
    return { ergebnis: ausfuehrung.punkte, p: pAusErgebnis('zielschiessen', alsLeistung('zielschiessen', a.bezug), ausfuehrung.punkte) };
  },
  leistungsbezug: (a) => alsLeistung('zielschiessen', a.bezug),
};
