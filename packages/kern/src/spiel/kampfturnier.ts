/**
 * K.-o.-Kampfturnier zur Kampfmeisterschaft (ADR 0034, ADR 0036, ADR 0041: Wintersonnwende): acht Starter aus der Ligatabelle,
 * Baum über Viertelfinale, Halbfinale und Finale, neutral im K.-o.-Kampfmodus mit voller Kraft und vollen LP je Runde.
 *
 * Reine Rechnungen auf Turnierständen; Nennung, Start-Lebenszyklus und Auswertung bleiben in `wettbewerb.ts` (streng
 * abwärts gerichtet ohne Rückimport auf `wettbewerb.ts`).
 */
import type { ArtId } from '../daten/referenz-aussehen.ts';
import type { Stellwerte } from './daten/schwierigkeit.ts';
import {
  NPC_FELD, TURNIERRUNDEN, TURNIER_PAARUNGEN, type RivaleId, type Turnierrunde,
} from './daten/wettbewerb.ts';
import { type Veranstaltung, festtageImJahr } from './festtage.ts';
import { hauptart, kalender } from './grundlagen.ts';
import { standardArtVon } from './standard.ts';
import { ligatabelleBisWoche } from './kampfliga.ts';
import { istGesetztImKampf, mitGeladenen } from './kampfliga-plan.ts';
import { aushaengeschild } from './rivalen.ts';
import { gegnerFuehrungHoechstens, gegnerStaerke, stellwerte } from './stellwerte.ts';
import type {
  Drache, GespieltesTurnierMatch, Liga, Platzierung, Spielstand, TurnierErgebnis, TurnierMatch, TurnierStand, TurnierTeilnehmer, TurnierVerlaufEintrag,
} from './typen.ts';
import { type KampfNpc, gastkaempfer, npcEchtzeitkampf } from './wettbewerb-kampf.ts';
import { gestuetsName } from './wettbewerb-einheit.ts';
import {
  type Basiswert, type KorridorEinfluss, type Minispielaufgabe, erwartungP, kampfNpcFuerRivale, startbedingungen,
} from './wettbewerb-wertung.ts';

export interface SetzlistenEintrag {
  readonly setzplatz: number;
  readonly team: 'eigen' | RivaleId;
  readonly rang: number;
}

/** Setzliste für das Kampfturnier aus der Ligatabelle vor dieser Woche (`vorWoche`, i. d. R. die Woche der Kampfmeisterschaft). */
export function turnierSetzliste(stand: Spielstand, liga: Liga, woche: number): readonly SetzlistenEintrag[] {
  const jahr = kalender(woche).jahr;
  const tab = ligatabelleBisWoche(stand, liga, jahr, woche);
  return tab.zeilen.map((z, i) => ({ setzplatz: i + 1, team: z.team, rang: z.rang }));
}

function rivaleAlsTeilnehmer(
  seed: number, v: Veranstaltung, w: Stellwerte, setzplatz: number, id: RivaleId,
): TurnierTeilnehmer {
  const jahr = kalender(v.woche).jahr;
  const k = kampfNpcFuerRivale(seed, v, w, id);
  const schild = istGesetztImKampf(seed, id, jahr, v.liga) ? aushaengeschild(seed, id, jahr) : null;
  return {
    setzplatz,
    rivale: id,
    name: schild ? schild.schild.name : k.name,
    art: k.art,
  };
}

/** Die acht Teilnehmer in Setzreihenfolge (ohne eigenen Drachen mit Platzhalter fürs Anschlagbrett). */
export function turnierTeilnehmerListe(
  stand: Spielstand, v: Veranstaltung, w: Stellwerte, eigen?: Pick<Drache, 'rufname' | 'artanteile'>,
): readonly TurnierTeilnehmer[] {
  const liste = turnierSetzliste(stand, v.liga, v.woche);
  // Beim eigenen Hoffest kämpfen die Geladenen sicher mit; sie erben den Setzplatz des Gestüts, das ihnen weicht.
  const rivalen = liste.flatMap((e) => (e.team === 'eigen' ? [] : [e.team]));
  const dabei = mitGeladenen(rivalen, v.gaeste ?? []);
  return liste.map((e): TurnierTeilnehmer => {
    if (e.team === 'eigen') {
      return {
        setzplatz: e.setzplatz,
        eigen: true,
        name: eigen?.rufname ?? stand.gestuet.name,
        gestuetName: stand.gestuet.name,
        art: (eigen ? standardArtVon(eigen.artanteile) ?? hauptart(eigen.artanteile) : null) ?? 'glutdrache',
      };
    }
    return rivaleAlsTeilnehmer(stand.zufall.seed, v, w, e.setzplatz, dabei[rivalen.indexOf(e.team)]!);
  });
}

/** Eröffnet ein neues Turnier für den eigenen Drachen in der Startrunde Viertelfinale. */
export function neuesTurnier(
  stand: Spielstand, v: Veranstaltung, drache: Pick<Drache, 'rufname' | 'artanteile'>, w: Stellwerte = stellwerte(stand),
): TurnierStand {
  const teilnehmer = turnierTeilnehmerListe(stand, v, w, drache);
  const spiele: TurnierMatch[] = TURNIER_PAARUNGEN.map((paar, i) => ({
    runde: 'viertelfinale', paarung: i, teilnehmer: paar,
  }));
  return { teilnehmer, runde: 'viertelfinale', spiele, verlauf: [] };
}

/** Aktives Viertelfinal-, Halbfinal- oder Finalmatch des eigenen Drachen (`null`, falls keines offen). */
export function aktuellesTurnierMatch(turnier: TurnierStand): {
  readonly index: number;
  readonly match: TurnierMatch;
  readonly eigenSide: 0 | 1;
  readonly gegnerIdx: number;
  readonly eigenHoeherGesetzt: boolean;
} | null {
  const eigenIdx = turnier.teilnehmer.findIndex((t) => t.eigen);
  if (eigenIdx < 0) return null;
  const index = turnier.spiele.findIndex(
    (m) => m.runde === turnier.runde && m.sieger === undefined && (m.teilnehmer[0] === eigenIdx || m.teilnehmer[1] === eigenIdx),
  );
  if (index < 0) return null;
  const match = turnier.spiele[index]!;
  const eigenSide: 0 | 1 = match.teilnehmer[0] === eigenIdx ? 0 : 1;
  const gegnerIdx = match.teilnehmer[eigenSide === 0 ? 1 : 0];
  return { index, match, eigenSide, gegnerIdx, eigenHoeherGesetzt: eigenIdx < gegnerIdx };
}

/** Erster Gegner (Viertelfinale) laut Setzliste fürs Anschlagbrett. */
export function turnierViertelfinalGegner(
  stand: Spielstand, v: Veranstaltung, w: Stellwerte = stellwerte(stand), eigen?: Pick<Drache, 'rufname' | 'artanteile'>,
): { readonly setzplatz: number; readonly gegner: TurnierTeilnehmer; readonly teilnehmer: readonly TurnierTeilnehmer[] } {
  const teilnehmer = turnierTeilnehmerListe(stand, v, w, eigen);
  const eigenIdx = teilnehmer.findIndex((t) => t.eigen);
  const paar = TURNIER_PAARUNGEN.find((p) => p[0] === eigenIdx || p[1] === eigenIdx)!;
  const gegnerIdx = paar[0] === eigenIdx ? paar[1] : paar[0];
  return { setzplatz: teilnehmer[eigenIdx]!.setzplatz, gegner: teilnehmer[gegnerIdx]!, teilnehmer };
}

/** Kampfaufgabe und Basiswert für die laufende Turnierrunde des eigenen Drachen (volle Kraft und LP, K.-o.-Modus). */
export function turnierKampfaufgabe(
  stand: Spielstand, v: Veranstaltung, d: Drache, w: Stellwerte, turnier: TurnierStand,
  einfluesse: readonly KorridorEinfluss[],
): {
  readonly basis: Basiswert;
  readonly korridor: null;
  readonly aufgabe: Extract<Minispielaufgabe, { disziplin: 'kampf' }>;
  readonly gegnerIdx: number;
  readonly eigenHoeherGesetzt: boolean;
  readonly runde: Turnierrunde;
} {
  const aktiv = aktuellesTurnierMatch(turnier);
  if (!aktiv) throw new Error(`Kein offenes Turniermatch in ${turnier.runde}.`);
  const g = turnier.teilnehmer[aktiv.gegnerIdx]!;
  const schuetze = `${v.id}:${d.id}:${turnier.runde}`;
  const npc = npcFuerTeilnehmer(stand.zufall.seed, v, w, g);
  const bed = startbedingungen(stand.zufall.seed, d, v, stand.woche, einfluesse, schuetze, w, {
    art: 'npc', npc, name: g.name, gestuet: gestuetsName(g), artId: npc.art, mitTagesform: true,
  });
  return {
    basis: bed.basis,
    korridor: null,
    aufgabe: bed.aufgabe as Extract<Minispielaufgabe, { disziplin: 'kampf' }>,
    gegnerIdx: aktiv.gegnerIdx,
    eigenHoeherGesetzt: aktiv.eigenHoeherGesetzt,
    runde: turnier.runde,
  };
}

function npcFuerTeilnehmer(seed: number, v: Veranstaltung, w: Stellwerte, t: TurnierTeilnehmer): KampfNpc {
  if ('rivale' in t) return kampfNpcFuerRivale(seed, v, w, t.rivale).npc;
  const [s0, s1] = NPC_FELD[v.liga].skill;
  return gastkaempfer(seed, v.liga, `${v.id}:gast`, gegnerStaerke(w, v.liga, 'kampf').mittel, erwartungP((s0 + s1) / 2));
}

/** Ein Kampf des fertigen Turnierbaums; jeder ist ausgetragen, sonst ist der Baum kaputt. */
function gespielt(m: TurnierMatch): GespieltesTurnierMatch {
  if (m.sieger === undefined || !m.lp || !m.lpMax) throw new Error(`Turnierkampf ${m.runde}/${m.paarung} nicht ausgetragen.`);
  return { ...m, sieger: m.sieger, lp: m.lp, lpMax: m.lpMax };
}

/** Simuliert ein einzelnes NPC-gegen-NPC-Turniermatch im K.-o.-Kampfmodus (LP-Leiste, Setz-Tie-Break). */
export function simuliereNpcTurnierMatch(
  seed: number, v: Veranstaltung, w: Stellwerte, teilnehmer: readonly TurnierTeilnehmer[],
  runde: Turnierrunde, paarung: number, idxA: number, idxB: number,
): GespieltesTurnierMatch {
  const tA = teilnehmer[idxA]!;
  const tB = teilnehmer[idxB]!;
  const npcA = npcFuerTeilnehmer(seed, v, w, tA);
  const npcB = npcFuerTeilnehmer(seed, v, w, tB);
  const { dauer, lp, lpMax, sieger } = npcEchtzeitkampf(
    seed, `${v.id}:turnier:${runde}:${paarung}`, [npcA, npcB], gegnerFuehrungHoechstens(w), idxA < idxB,
  );
  return { runde, paarung, teilnehmer: [idxA, idxB], sieger, lp, lpMax, dauer };
}

function naechsteTurnierrunde(r: Turnierrunde): Turnierrunde | null {
  const idx = TURNIERRUNDEN.indexOf(r);
  return idx >= 0 && idx + 1 < TURNIERRUNDEN.length ? TURNIERRUNDEN[idx + 1]! : null;
}

function siegerDesMatch(m: TurnierMatch): number {
  return m.teilnehmer[m.sieger!];
}

function baueFolgePaarungen(spieleDerRunde: readonly TurnierMatch[], naechste: Turnierrunde): TurnierMatch[] {
  const sortiert = [...spieleDerRunde].sort((a, b) => a.paarung - b.paarung);
  const neu: TurnierMatch[] = [];
  for (let i = 0; i < sortiert.length; i += 2) {
    neu.push({
      runde: naechste,
      paarung: i / 2,
      teilnehmer: [siegerDesMatch(sortiert[i]!), siegerDesMatch(sortiert[i + 1]!)],
    });
  }
  return neu;
}

function platzierungFuerRunde(ausgeschiedenIn: Turnierrunde | undefined): number {
  switch (ausgeschiedenIn) {
    case undefined: return 1;
    case 'finale': return 2;
    case 'halbfinale': return 3;
    case 'viertelfinale': return 5;
    default: return ausgeschiedenIn satisfies never;
  }
}

/** Rangliste für ein Turnierergebnis (1 = Sieger, 2 = Finalverlierer, 3 = beide Halbfinalisten, 5 = alle vier Viertelfinalisten). */
export function turnierRangliste(
  teilnehmer: readonly TurnierTeilnehmer[], spiele: readonly TurnierMatch[], verlauf: readonly TurnierVerlaufEintrag[],
  eigenerDrachenId?: string, eigeneWertung?: number,
): Platzierung[] {
  const erreichteRunde = new Map<number, number>();
  const rundenWert = new Map<number, number>();
  for (const m of spiele) {
    const nr = TURNIERRUNDEN.indexOf(m.runde);
    for (const side of [0, 1] as const) {
      const idx = m.teilnehmer[side];
      if (m.sieger === side) {
        erreichteRunde.set(idx, nr + 1);
      } else {
        erreichteRunde.set(idx, Math.max(erreichteRunde.get(idx) ?? 0, nr));
      }
      if (m.lp && m.lpMax) rundenWert.set(idx, (rundenWert.get(idx) ?? 0) + m.lp[side] / Math.max(1, m.lpMax[side]));
    }
  }
  const sortiert = teilnehmer.map((t, idx) => ({ t, idx, tiefe: erreichteRunde.get(idx) ?? 0, b: rundenWert.get(idx) ?? 0 }))
    .sort((a, b) => b.tiefe - a.tiefe || b.b - a.b || a.t.setzplatz - b.t.setzplatz);
  const platzAusTiefe = (tiefe: number): number => (tiefe === 3 ? 1 : tiefe === 2 ? 2 : tiefe === 1 ? 3 : 5);
  return sortiert.map(({ t, tiefe, b }): Platzierung => ({
    name: t.name,
    ...('rivale' in t ? { rivale: t.rivale } : { gestuetName: t.gestuetName }),
    eigen: Boolean(t.eigen),
    ergebnis: t.eigen && eigeneWertung !== undefined ? eigeneWertung : b + (verlauf.length > 0 && t.eigen ? 0 : tiefe * 10),
    art: t.art,
    platz: platzAusTiefe(tiefe),
    ...(t.eigen && eigenerDrachenId ? { drachenId: eigenerDrachenId } : {}),
  }));
}

export interface RundenAusgang {
  readonly lp: {
    readonly eigen: number;
    readonly gegner: number;
    readonly eigenMax: number;
    readonly gegnerMax: number;
  };
  readonly dauer: number;
  readonly sieger: 'eigen' | 'gegner';
  readonly p: number;
  readonly wertung: number;
  readonly gegnerWertung: number;
}

export type TurnierFortschritt =
  | { readonly weiter: true; readonly stand: TurnierStand }
  | {
    readonly weiter: false;
    readonly stand: TurnierStand;
    readonly ergebnis: TurnierErgebnis;
    readonly platz: number;
    readonly rangliste: readonly Platzierung[];
  };

/** Trägt das Ergebnis unserer aktiven Runde in den Turnierbaum ein und simuliert alle anderen Spiele dieser Runde (und bei Ende den Rest). */
export function schliesseTurnierRunde(
  stand: Spielstand, v: Veranstaltung, w: Stellwerte, turnier: TurnierStand, ausgang: RundenAusgang,
  drachenId?: string,
): TurnierFortschritt {
  const aktiv = aktuellesTurnierMatch(turnier);
  if (!aktiv) throw new Error(`Kein offenes Turniermatch in ${turnier.runde}.`);
  const seed = stand.zufall.seed;

  const spiele = turnier.spiele.map((m, i): TurnierMatch => {
    if (i === aktiv.index) {
      const siegerSide: 0 | 1 = ausgang.sieger === 'eigen'
        ? aktiv.eigenSide
        : (aktiv.eigenSide === 0 ? 1 : 0);
      const l = ausgang.lp;
      const lp: readonly [number, number] = aktiv.eigenSide === 0 ? [l.eigen, l.gegner] : [l.gegner, l.eigen];
      const lpMax: readonly [number, number] = aktiv.eigenSide === 0 ? [l.eigenMax, l.gegnerMax] : [l.gegnerMax, l.eigenMax];
      return { ...m, sieger: siegerSide, lp, lpMax, dauer: ausgang.dauer };
    }
    if (m.runde === turnier.runde && m.sieger === undefined) {
      return simuliereNpcTurnierMatch(seed, v, w, turnier.teilnehmer, m.runde, m.paarung, m.teilnehmer[0], m.teilnehmer[1]);
    }
    return m;
  });

  const verlauf: TurnierVerlaufEintrag[] = [
    ...turnier.verlauf,
    {
      runde: turnier.runde,
      gegner: aktiv.gegnerIdx,
      lp: ausgang.lp,
      dauer: ausgang.dauer,
      p: ausgang.p,
      wertung: ausgang.wertung,
      gegnerWertung: ausgang.gegnerWertung,
    },
  ];

  const naechste = naechsteTurnierrunde(turnier.runde);
  if (ausgang.sieger === 'eigen' && naechste !== null) {
    const aktuelleSpiele = spiele.filter((m) => m.runde === turnier.runde);
    const folgeSpiele = baueFolgePaarungen(aktuelleSpiele, naechste);
    return {
      weiter: true,
      stand: { teilnehmer: turnier.teilnehmer, runde: naechste, spiele: [...spiele, ...folgeSpiele], verlauf },
    };
  }

  // Entweder ausgeschieden oder Finale gewonnen: offene Runden des Baums fertig simulieren.
  const ausgeschiedenIn: Turnierrunde | undefined = ausgang.sieger === 'eigen' ? undefined : turnier.runde;
  let alleSpiele = spiele;
  let laufendeRunde: Turnierrunde | null = turnier.runde;
  while (true) {
    const folge = naechsteTurnierrunde(laufendeRunde);
    if (!folge) break;
    const vorherigeSpiele = alleSpiele.filter((m) => m.runde === laufendeRunde);
    const neu = baueFolgePaarungen(vorherigeSpiele, folge).map((m) =>
      simuliereNpcTurnierMatch(seed, v, w, turnier.teilnehmer, folge, m.paarung, m.teilnehmer[0], m.teilnehmer[1]),
    );
    alleSpiele = [...alleSpiele, ...neu];
    laufendeRunde = folge;
  }

  const platz = platzierungFuerRunde(ausgeschiedenIn);
  const fertigerStand: TurnierStand = { teilnehmer: turnier.teilnehmer, runde: turnier.runde, spiele: alleSpiele, verlauf };
  const ergebnis: TurnierErgebnis = {
    teilnehmer: turnier.teilnehmer,
    spiele: alleSpiele.map(gespielt),
    ...(ausgeschiedenIn ? { ausgeschiedenIn } : {}),
  };
  return {
    weiter: false,
    stand: fertigerStand,
    ergebnis,
    platz,
    rangliste: turnierRangliste(turnier.teilnehmer, alleSpiele, verlauf, drachenId, ausgang.wertung),
  };
}

/** Simulierte Turniere je Stellwerte; der Schlüssel nennt alles Übrige, wovon der Ausgang abhängt. */
const SIMULIERT = new WeakMap<Stellwerte, Map<string, TurnierErgebnis>>();
const SIMULIERT_HOECHSTENS = 30;

/**
 * Simuliert das Turnier rein mit NPCs (+ Gastkämpfer auf Setzplatz 8), wenn das eigene Gestüt im Turnier nicht gestartet
 * ist. Sieben ganze Kämpfe: Dasselbe Turnier wird nur einmal gespielt (die Pinnwand fragt jede Woche danach).
 */
export function turnierSimuliereOhneUns(
  stand: Spielstand, v: Veranstaltung, w: Stellwerte = stellwerte(stand),
): TurnierErgebnis {
  const seed = stand.zufall.seed;
  const ohneEigen = turnierSetzliste(stand, v.liga, v.woche).filter((e) => e.team !== 'eigen');
  let je = SIMULIERT.get(w);
  if (!je) SIMULIERT.set(w, (je = new Map()));
  const schluessel = [seed, v.id, ...ohneEigen.map((e) => e.team)].join('|');
  const da = je.get(schluessel);
  if (da) return da;
  const gast = npcFuerTeilnehmer(seed, v, w, { setzplatz: 8, name: 'Gastkämpfer', gestuetName: 'Gastgestüt', art: 'wyvern' });
  const teilnehmer: TurnierTeilnehmer[] = [
    ...ohneEigen.map((e, i) => rivaleAlsTeilnehmer(seed, v, w, i + 1, e.team as RivaleId)),
    { setzplatz: 8, name: 'Gastkämpfer', gestuetName: 'Gastgestüt', art: gast.art },
  ];
  let spiele: GespieltesTurnierMatch[] = TURNIER_PAARUNGEN.map((paar, i) =>
    simuliereNpcTurnierMatch(seed, v, w, teilnehmer, 'viertelfinale', i, paar[0], paar[1]),
  );
  for (const [vor, nach] of [['viertelfinale', 'halbfinale'], ['halbfinale', 'finale']] as const) {
    const vorherige = spiele.filter((m) => m.runde === vor);
    const folge = baueFolgePaarungen(vorherige, nach).map((m) =>
      simuliereNpcTurnierMatch(seed, v, w, teilnehmer, nach, m.paarung, m.teilnehmer[0], m.teilnehmer[1]),
    );
    spiele = [...spiele, ...folge];
  }
  const ergebnis: TurnierErgebnis = { teilnehmer, spiele };
  if (je.size >= SIMULIERT_HOECHSTENS) je.delete(je.keys().next().value!);
  je.set(schluessel, ergebnis);
  return ergebnis;
}

/** Zustand und Ergebnis des Kampfturniers eines Jahres und einer Liga (eigener Baum falls gestartet, sonst NPC-Simulation nach dem Turniertag). */
export function turnierStatusImJahr(
  stand: Spielstand, liga: Liga, jahr: number,
): { readonly v: Veranstaltung; readonly ergebnis: TurnierErgebnis; readonly sieger: TurnierTeilnehmer; readonly eigen: boolean } | null {
  const turnierTag = festtageImJahr(jahr).find((f) => f.veranstaltungen.some((x) => x.modus === 'turnier' && x.liga === liga));
  const v = turnierTag?.veranstaltungen.find((x) => x.modus === 'turnier' && x.liga === liga);
  if (!v) return null;
  const eigenes = stand.wettbewerb.ergebnisse.find((e) => e.veranstaltungId === v.id && e.turnier);
  if (eigenes?.turnier) {
    const finale = eigenes.turnier.spiele.find((m) => m.runde === 'finale');
    const sieger = finale?.sieger !== undefined ? eigenes.turnier.teilnehmer[siegerDesMatch(finale)]! : eigenes.turnier.teilnehmer[0]!;
    return { v, ergebnis: eigenes.turnier, sieger, eigen: true };
  }
  if (stand.woche <= v.woche) return null;
  const ergebnis = turnierSimuliereOhneUns(stand, v);
  const finale = ergebnis.spiele.find((m) => m.runde === 'finale')!;
  return { v, ergebnis, sieger: ergebnis.teilnehmer[siegerDesMatch(finale)]!, eigen: false };
}
