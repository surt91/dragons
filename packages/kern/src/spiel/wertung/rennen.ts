/** Wertung des Rennens: Rennwert nach Strecke und Rennklasse, Fahrwerte und die Gegner im Zeit- und im Feldrennen. */
import type { Phaenotyp } from '../../genetik/phaenotyp.ts';
import { SPIEL_ARTEN, type SpielArt } from '../daten/arten.ts';
import type { Rennformat } from '../daten/minispiele.ts';
import {
  GAST_GESTUETE, NPC_ARTWERTE, NPC_FELD, RENNEN, RENNKLASSEN, type Renngewichte, type Rennwerte, RIVALE_SCHWERPUNKT,
} from '../daten/wettbewerb.ts';
import { type Veranstaltung, rennart, rennformatVon } from '../festtage.ts';
import { altersfaktor, auspraegung } from '../grundlagen.ts';
import { type Bezugszeiten, type Fahrwerte, type Strecke, erzeugeGegnerPilot, fahrwerte, gegnerStartY, rennzeit, simuliere } from '../minispiele/rennlauf.ts';
import { gegnerFuehrungHoechstens } from '../stellwerte.ts';
import { type Drache, type Rennklasse, Spielfehler, type Streckenprofil } from '../typen.ts';
import { rundeErgebnis } from '../wettbewerb-einheit.ts';
import { alsLeistung, aufgabenSeed, ergebnisBeiP, pAusErgebnis, pruefeRennzeit, rennbezug, rennstrecke } from '../wettbewerb-leistung.ts';
import { gewichtet, runde } from './gemeinsam.ts';
import type { Basiswert, Disziplinwertung, Faktoren, Feld, Npc, NpcErgebnis } from './schnittstelle.ts';

export interface Rennaufgabe {
  readonly disziplin: 'rennen';
  readonly strecke: Strecke;
  readonly fahrwerte: Fahrwerte;
  readonly bezug: Bezugszeiten;
  readonly rennformat: Rennformat;
  /** Im Feldrennen (C8): alle Gegner mit Fahrwerten, Führung und Seed für den Live-Flug im Bild. */
  readonly gegnerFeld?: readonly FeldRenngegner[];
}

function rennBasiswert(d: Drache, v: Veranstaltung, woche: number, phaenotyp: Phaenotyp, f: Faktoren): Basiswert {
  // Der Altersfaktor steckt hier schon in der Ausprägung der Rennattribute.
  const a = auspraegung(d, woche, phaenotyp);
  const werte = {
    geschwindigkeit: Math.max(0, a.geschwindigkeit - 10 * d.uebergewicht),
    wendigkeit: a.wendigkeit,
    ausdauer: a.ausdauer,
    masse: Math.min(100, a.masse + 10 * d.uebergewicht),
    staerke: a.staerke,
    panzerung: a.panzerung,
  };
  const { strecke, rennklasse } = rennart(v);
  const b = rennwert(werte, strecke, rennklasse);
  return {
    basiswert: runde(Math.max(1, b * f.tagesform * f.erfahrung)), werte, alter: altersfaktor(d, woche, phaenotyp), ...f,
  };
}

/** Gewichte der Rennattribute in einem Rennen (Strecke und Rennklasse) – für Anschlagbrett und Minispiel. */
export function rennGewichte(v: Pick<Veranstaltung, 'id' | 'strecke' | 'rennklasse'>): Renngewichte {
  const { strecke, rennklasse } = rennart(v);
  return RENNKLASSEN[rennklasse].gewichte[strecke];
}

/** Renn-Basiswert aus den Rennattributen: gewichtet nach Strecke und Rennklasse, Masse bremst über der Schwelle. */
export function rennwert(werte: Rennwerte, strecke: Streckenprofil, rennklasse: Rennklasse): number {
  const k = RENNKLASSEN[rennklasse];
  let b = 0;
  for (const [attribut, w] of Object.entries(k.gewichte[strecke])) b += w * werte[attribut as keyof Rennwerte];
  return b - RENNEN.masseMalus * Math.max(0, werte.masse - k.masseSchwelle);
}

/** Fahrwerte eines eigenen Drachen im Rennen: Tempo aus Basiswert und Verschiebung o (Bindung, Eigenheiten), Handhabung. */
export function startFahrwerte(basis: Basiswert, v: Pick<Veranstaltung, 'id' | 'strecke' | 'rennklasse'>, o: number): Fahrwerte {
  return fahrwerte(basis.werte, basis.basiswert * (1 + o), rennart(v).rennklasse, basis.handhabung);
}

/** Fahrwerte eines NPC: Werte der Art mal Niveau, Tempo aus seinem Basiswert und seiner Bindung (optional Tagesform). */
function npcFahrwerte(v: Veranstaltung, n: Npc, mitTagesform = false): Fahrwerte {
  const a = NPC_ARTWERTE[n.art];
  const w = (x: number) => Math.min(100, x * n.niveau);
  const werte = { wendigkeit: w(a.wendigkeit), ausdauer: w(a.ausdauer), panzerung: w(a.panzerung), staerke: w(a.staerke) };
  const tagesfaktor = mitTagesform ? 1 + n.tagesform : 1;
  return fahrwerte(werte, n.b * (1 + n.bindungO) * tagesfaktor, rennart(v).rennklasse);
}

/** Ein Gegner im Feldrennen (C8, ADR 0042): dieselben Fahrwerte, Führung und Seed wie in der Wertung. */
export interface FeldRenngegner {
  readonly name: string;
  readonly gestuet: string;
  readonly gast: boolean;
  readonly art: SpielArt;
  readonly fahrwerte: Fahrwerte;
  readonly fuehrung: number;
  readonly seed: number;
  /** Starthöhe in der Aufstellung (`gegnerStartY`): Die Starter verteilen sich über die Höhe. */
  readonly startY: number;
}

/** Deterministische Daten für den simulierten Lauf eines Gegners im Feldrennen (eine Wahrheit für Bild und Wertung). */
function feldgegnerDaten({ seed, v, w, gegner }: Feld, index: number): {
  readonly fahrwerte: Fahrwerte; readonly fuehrung: number; readonly seed: number; readonly startY: number;
} {
  const n = gegner[index]!.npc;
  return {
    fahrwerte: npcFahrwerte(v, n, true),
    fuehrung: Math.min(gegnerFuehrungHoechstens(w), n.p),
    seed: aufgabenSeed(seed, `feldrennen:${v.id}:${index}`),
    startY: gegnerStartY(rennstrecke(seed, v), index),
  };
}

/** Alle Gegner eines Feldrennens für das Minispiel (C8, ADR 0042): fliegen im Bild genau ihre gewertete Zeit. */
function feldRenngegner(feld: Feld): readonly FeldRenngegner[] {
  return feld.gegner.map(({ zug: z }, i) => ({ name: z.name, gestuet: z.rivale.name, gast: z.gast, art: z.art, ...feldgegnerDaten(feld, i) }));
}

function npcErgebnis(feld: Feld, index: number): NpcErgebnis {
  const { seed, v, w } = feld;
  const n = feld.gegner[index]!.npc;
  const format = rennformatVon(v);
  switch (format) {
    case 'zeit': {
      const bezug = alsLeistung('rennen', rennbezug(seed, v, npcFahrwerte(v, n, false)));
      const erwartet = ergebnisBeiP('rennen', bezug, Math.min(gegnerFuehrungHoechstens(w), n.p));
      // Tagesform: so viel schneller bzw. langsamer
      return { korridor: null, erwartet, ergebnis: rundeErgebnis('rennen', erwartet / (1 + n.tagesform)) };
    }
    case 'feld': {
      // Echter simulierter Flug ohne Windschatten (C8, ADR 0042): im Bild und in der Wertung dieselbe Zeit.
      const strecke = rennstrecke(seed, v);
      const d = feldgegnerDaten(feld, index);
      const zeit = (fw: Fahrwerte): number => rundeErgebnis('rennen', rennzeit(
        simuliere(strecke, fw, erzeugeGegnerPilot(strecke, fw, d.fuehrung, d.seed, d.startY), d.startY),
      ));
      return { korridor: null, erwartet: zeit(npcFahrwerte(v, n, false)), ergebnis: zeit(d.fahrwerte) };
    }
    default: return format satisfies never;
  }
}

export const RENN_WERTUNG: Disziplinwertung<'rennen'> = {
  basiswert: rennBasiswert,
  arten: (v): readonly SpielArt[] => {
    const { rennklasse } = rennart(v);
    return SPIEL_ARTEN.filter((a) => NPC_FELD[v.liga].rennArten[rennklasse][a] > 0);
  },
  // Im Bodenrennen laufen nur die Arten der Rennklasse, nicht die Lieblingsart des Gestüts.
  npcArt: (v, rivale, zufall): SpielArt => {
    const { rennklasse } = rennart(v);
    if (RENNKLASSEN[rennklasse].lieblingsart && zufall.chance(RIVALE_SCHWERPUNKT)) return rivale.schwerpunkt;
    return gewichtet(zufall, NPC_FELD[v.liga].rennArten[rennklasse]);
  },
  // Gestüte der Gastart (`RENNKLASSEN[k].gastArt`, ADR 0044)
  gaeste: (v) => {
    const { rennklasse } = rennart(v);
    const { gastArt } = RENNKLASSEN[rennklasse];
    return {
      gestuete: gastArt === null ? [] : GAST_GESTUETE.filter((g) => g.schwerpunkt === gastArt),
      anzahl: NPC_FELD[v.liga].rennGaeste[rennklasse],
    };
  },
  npcGrundwert: (art, v) => {
    const { strecke, rennklasse } = rennart(v);
    return rennwert(NPC_ARTWERTE[art], strecke, rennklasse);
  },
  npcErgebnis,
  start: ({ seed, v, basis, o, feld }) => {
    const fw = startFahrwerte(basis, v, o);
    const rennformat = rennformatVon(v);
    return {
      korridor: null,
      aufgabe: {
        disziplin: 'rennen', strecke: rennstrecke(seed, v), fahrwerte: fw, bezug: rennbezug(seed, v, fw), rennformat,
        ...(rennformat === 'feld' ? { gegnerFeld: feldRenngegner(feld()) } : {}),
      },
    };
  },
  direktesErgebnis: (a, ausfuehrung) => {
    if (!('zeit' in ausfuehrung) || typeof ausfuehrung.zeit !== 'number') throw new Spielfehler('falscheWertung', 'Im Rennen zählt die Zeit.');
    const grund = pruefeRennzeit(ausfuehrung.zeit, a.bezug);
    if (grund) throw new Spielfehler('ungueltigeWertung', grund);
    const zeit = rundeErgebnis('rennen', ausfuehrung.zeit);
    return { ergebnis: zeit, p: pAusErgebnis('rennen', alsLeistung('rennen', a.bezug), zeit) };
  },
  leistungsbezug: (a) => alsLeistung('rennen', a.bezug),
};
