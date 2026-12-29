/**
 * Ablauf der Wettbewerbe (wettbewerbe.md, ADR 0011, 0013, 0014): Nennung, Führung, Auswertung, Ruf aus den Ligen und
 * das Archiv der Ergebnisse. Die Rechnungen (Basiswert, Korridor, Gegnerfeld) stehen in `wettbewerb-wertung.ts`, die
 * Anzeige (Startaussicht, Anschlagbrett, Pokale) in `wettbewerb-anzeige.ts`.
 *
 * Ablauf für die App:
 *   1. `anschlagbrett(stand)` bzw. `festtagInWoche(stand.woche)` – was steht an, wer ist schon genannt?
 *      `startaussicht(stand, veranstaltungId, drachenId)` – Einschätzung und Gegner vor der Nennung
 *   2. `bereiteStartVor(stand, veranstaltungId, drachenId, { fuehrung })` – Nennung, Startgebühr, alles fürs Minispiel.
 *      Je Festtag führt der Züchter höchstens einen Start selbst, alle übrigen das Personal. Ausnahme Kampfliga
 *      (ADR 0033, vorläufig): Der Ligakampf belegt keine Nennung und darf zusätzlich selbst geführt werden.
 *   3. `treteAn(stand, startId)` – das Minispiel beginnt; ab jetzt zählt der Lauf (kein zweiter Versuch)
 *   4. `werteStartAus(stand, startId, p)` – p aus dem Minispiel (0–1, nur der selbst geführte Start) oder `'coach'`
 * Nicht ausgewertete Starts löst am Wochenende das Personal auf (der beste Coach, mindestens der Stallbursche).
 */
import { type Aussehen } from '../aussehen.ts';
import { type ArtId } from '../daten/referenz-aussehen.ts';
import { type Phaenotyp } from '../genetik/phaenotyp.ts';
import { BINDUNG, ERFAHRUNG, ZUWENDUNG } from './daten/drachenleben.ts';
import { PERSONAL_ENTWICKLUNG } from './daten/wirtschaft.ts';
import {
  ANTRETEN_TEXTE, ASSISTENZ_P, AUFGEGEBEN_P, DISZIPLIN, ERGEBNIS_ARCHIV, KAMPFLIGA, LIGAAUSGANG_NAMEN, LIGEN, MITTLERE_FUEHRUNG,
  NENNUNGSLIMIT, type RivaleId, SELBST_GEFUEHRT_JE_FESTTAG, type Wettbewerbsmodus,
} from './daten/wettbewerb.ts';
import { type Zufall } from '../zufall.ts';
import { bindungsZuwachs, bindungsstufe, deckeZufaelligAuf, erfahrungsStufe, erfahrungsZuwachs, mitBindung, mitErfahrung, mitLebensbuch } from './drachenleben.ts';
import { mitPersonalErfahrung, personalAbwesend } from './gestuet.ts';
import {
  type Festtag, type Veranstaltung, festtag, imWettbewerb, mitFesttag, veranstaltung, wettbewerbImAkkusativ, veranstaltungsArt,
} from './festtage.ts';
import {
  JAHRESZEIT_NAMEN, aussehenVon, mitZeitraumEreignis, eigenerDrache, hauptart, kalender, lebensphase, mitDrache, neueId, phaenotypVon,
  festerZufall, zufallsstrom,
} from './grundlagen.ts';
import { ABSENDER, schreibeBrief } from './post.ts';
import { schreibeBindungsmomente } from './bindungsmomente.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichSiegerurkunde } from './sprechtexte.ts';
import {
  type Begegnung, type Bindungsstufe, type Brief, type Disziplin, type Drache, type Fuehrung, type Gegner, type Korridor, type Liga,
  type GestuetVerweis, type Personal, type Platzierung, type RivalenErstbegegnung, type SchauNennung, type Spielstand, Spielfehler, type Start, type StartErgebnis, type Stimmung,
  type TurnierErgebnis, type TurnierStand,
} from './typen.ts';
import {
  type Kampfende,
  type KorridorEinfluss, type Minispielaufgabe, coachP, erwartungP, gegnerImFeld, schauErgebnis, gegnerfeld, imKorridor, kampfBeiP,
  kampfAusEingaben, kampfgegnerIndex, korridorEinfluesse, direktesErgebnis, runde, startbedingungen,
} from './wettbewerb-wertung.ts';
import { type KampfZug, koSiegerAus } from './minispiele/kampf.ts';
import type { Echtzeitzug } from './minispiele/echtzeitkampf.ts';
import {
  type AushaengeschildImFeld, aushaengeschildFuer, aushaengeschilderImFeld, istAushaengeschild, merkeRivalenBegegnungen, mitAushaengeschildern,
  zuechter,
} from './rivalen.ts';
import { stellwerte } from './stellwerte.ts';
import {
  ehrenplatz, ergebnisText, gespeichertesErgebnisText, gestuetVerweis, gestuetsName, ordnung, ordnungFuer, platzUnter, rivaleVon,
} from './wettbewerb-einheit.ts';
import { ligaausgangAus } from './wettbewerb-kampf.ts';
import { ligaGegner } from './kampfliga.ts';
import { alsLeistung, aufgabenSeed, ergebnisBeiP } from './wettbewerb-leistung.ts';
import { rennLauf, schauLauf, schauProgramm, schiessLauf } from './wettbewerb-lauf.ts';
import {
  EINER_JE_GESTUET_TEXT, RUF_JE_FESTTAG_TEXT, belegtNennung, einerJeGestuet, einerJeGestuetText, gestundeteGebuehr, istMeistersieg,
  klassenGrund, ligaRuf, meistertitel, mitChampiontitel, mitTitel, rufDeckelFolge, selbstGruppe,
} from './wettbewerb-ruf.ts';
import { ligaGrund, platzRuf } from './ehrengast.ts';
import {
  aktuellesTurnierMatch, neuesTurnier, schliesseTurnierRunde, turnierKampfaufgabe,
} from './kampfturnier.ts';
import type { Zielschiessaufgabe } from './zielschiessen.ts';
import { einsatzGrund } from './unterwegs.ts';
import { anwesendeTieraerztin, blessurText, mitBlessur, ziehBlessur, ziehKoBlessur } from './blessur.ts';

export {
  CHAMPION_SIEGE, EINER_JE_GESTUET_TEXT, RUF_JE_FESTTAG_TEXT, belegtNennung, championName, einerJeGestuet, einerJeGestuetText, gestundeteGebuehr,
  istChampion, istMeistersieg, klassenGrund, ligaRuf, meistertitel, mitChampiontitel, rufDeckelFolge, rufDeckelText, selbstGruppe,
  veranstaltungFuer, veranstaltungenFuer, zuchtRuf, zuchtRufDeckel, zuchtRufText, zugangsGrund,
} from './wettbewerb-ruf.ts';

// ---------------------------------------------------------------- Personal

/** Bester verfügbarer (anwesender) Coach für eine Disziplin (der Stallbursche kann alle). */
export function besterCoach(stand: Spielstand, disziplin: Disziplin): Personal | null {
  const coaches = stand.personal.filter((p) => p.rolle === 'coach' && !personalAbwesend(stand, p) && (p.disziplin === disziplin || p.disziplin === 'alle'));
  return [...coaches].sort((a, b) => b.stufe - a.stufe)[0] ?? null;
}

/** Wer vom Personal einen Start führen würde (Name, Skill, Erwartungs-p). */
export interface PersonalFuehrung {
  readonly name: string;
  readonly skill: number;
  readonly erwartungP: number;
}

export function personalFuer(stand: Spielstand, disziplin: Disziplin): PersonalFuehrung | null {
  const c = besterCoach(stand, disziplin);
  return c ? { name: c.name, skill: c.stufe, erwartungP: erwartungP(c.stufe) } : null;
}

/** Gegner, wie man sie vor dem Start sieht: Name, Gestüt, Art und die letzte bekannte Begegnung. */
export interface GegnerAnzeige {
  /** Name des Starters; ist er das Aushängeschild eines Rivalen, dessen Name. */
  readonly name: string;
  /** Name des Gestüts (aus dem Katalog). */
  readonly gestuet: string;
  /** Kennung des Rivalen-Gestüts; `null` bei Gastgestüten. */
  readonly rivale: RivaleId | null;
  readonly art: ArtId;
  /** Aushängeschild eines Rivalen mit Züchter (ADR 0027), sonst `null`. */
  readonly aushaengeschild: AushaengeschildImFeld | null;
  /** Letzte Begegnung mit diesem Gestüt in Liga und Disziplin (oder `null`). */
  readonly bekannt: Begegnung | null;
  /** z. B. „Frühling, Jahr 1: Rotwind auf Platz 2 von 9 mit 71,4, wir auf Platz 3“; `null` ohne Begegnung. */
  readonly bekanntText: string | null;
}

/** Schlüssel einer Begegnung: Liga, Disziplin und das Gestüt (ein Rivale mit seiner Kennung, ein Gastgestüt beim Namen). */
export function begegnungsSchluessel(gestuet: GestuetVerweis, liga: Liga, disziplin: Disziplin): string {
  return `${liga}|${disziplin}|${rivaleVon(gestuet) ?? gestuetsName(gestuet)}`;
}

/** Letzte bekannte Begegnung mit einem fremden Gestüt in einer Liga und Disziplin. */
export function letzteBegegnung(stand: Spielstand, gestuet: GestuetVerweis, liga: Liga, disziplin: Disziplin): Begegnung | null {
  return stand.wettbewerb.begegnungen[begegnungsSchluessel(gestuet, liga, disziplin)] ?? null;
}

/**
 * Kurztext einer Begegnung für das Anschlagbrett. Ein Aushängeschild steht mit seinem Namen da (gespeichert ist der
 * gezogene Name des Starters); dafür braucht es den Weltsamen.
 */
export function begegnungsText(b: Begegnung, seed: number): string {
  const k = kalender(b.woche);
  const name = aushaengeschildFuer(seed, b.veranstaltungId, b)?.imJahr.schild.name ?? b.drache;
  return `${JAHRESZEIT_NAMEN[k.jahreszeit]}, Jahr ${k.jahr}: ${name} auf Platz ${b.platz} von ${b.teilnehmer} mit ${gespeichertesErgebnisText(b, b.ergebnis)}, wir auf Platz ${b.unserPlatz}`;
}

export function gegnerAnzeigen(stand: Spielstand, v: Veranstaltung, gegner: readonly Gegner[]): GegnerAnzeige[] {
  const schilder = aushaengeschilderImFeld(stand.zufall.seed, v);
  return gegner.map((g) => {
    const bekannt = letzteBegegnung(stand, gestuetVerweis(g), v.liga, v.disziplin);
    const schild = schilder.find((a) => istAushaengeschild(a, g)) ?? null;
    return {
      name: schild ? schild.imJahr.schild.name : g.name, gestuet: g.gestuet, rivale: g.rivale, art: g.art, aushaengeschild: schild, bekannt,
      bekanntText: bekannt ? begegnungsText(bekannt, stand.zufall.seed) : null,
    };
  });
}

// ---------------------------------------------------------------- Nennungen je Festtag

export interface Nennung {
  readonly startId: string;
  readonly drachenId: string;
  readonly veranstaltungId: string;
  readonly fuehrung: Fuehrung;
  readonly gewertet: boolean;
  /** Wie die Disziplin wertet: Ein Ligakampf (`liga`) belegt keine der Nennungen und hat sein eigenes „selbst geführt“. */
  readonly modus: Wettbewerbsmodus;
}

export interface Nennungen {
  readonly festtag: string;
  /** Alle eigenen Starts des Festtags, auch die Ligakämpfe. */
  readonly starts: readonly Nennung[];
  /** Noch freie Nennungen an diesem Festtag (Ligakämpfe zählen nicht, ADR 0033). */
  readonly frei: number;
  /** Drache, den der Züchter an diesem Festtag in einem Wettbewerb mit Feld selbst führt (oder `null`). */
  readonly selbstGefuehrt: string | null;
}

/** Modus einer gespeicherten Veranstaltung (unbekannte, etwa entfallene Veranstaltungen nutzen den Modus der Disziplin). */
function modusVon(veranstaltungId: string, disziplin?: Disziplin): Wettbewerbsmodus {
  try {
    return veranstaltung(veranstaltungId).modus;
  } catch {
    return disziplin ? DISZIPLIN[disziplin].modus : 'feld';
  }
}

/** Eigene Starts eines Festtags (offen und gewertet). */
export function nennungen(stand: Spielstand, festtagId: string): Nennungen {
  const starts: Nennung[] = [
    ...stand.wettbewerb.ergebnisse.filter((e) => e.festtag === festtagId)
      .map((e) => ({
        startId: e.startId, drachenId: e.drachenId, veranstaltungId: e.veranstaltungId, fuehrung: e.fuehrung, gewertet: true,
        modus: e.turnier ? 'turnier' : modusVon(e.veranstaltungId, e.disziplin),
      })),
    ...stand.wettbewerb.offeneStarts.filter((s) => s.festtag === festtagId)
      .map((s) => ({
        startId: s.id, drachenId: s.drachenId, veranstaltungId: s.veranstaltungId, fuehrung: s.fuehrung, gewertet: false,
        modus: s.turnier ? 'turnier' : modusVon(s.veranstaltungId),
      })),
  ];
  const imFeld = starts.filter((x) => belegtNennung(x.modus));
  return {
    festtag: festtagId, starts, frei: Math.max(0, NENNUNGSLIMIT - imFeld.length),
    selbstGefuehrt: imFeld.find((s) => s.fuehrung === 'selbst')?.drachenId ?? null,
  };
}

/**
 * Kann an diesem Festtag (in seiner Woche) noch ein eigener Drache genannt werden? `false`, wenn alle Nennungen
 * vergeben sind oder kein weiterer Drache starten darf (Alter, Art, Ruf, schon genannt, Ruhestand).
 */
export function festtagNennbar(stand: Spielstand, festtagId: string): boolean {
  let f: Festtag;
  try {
    f = festtag(festtagId);
  } catch {
    return false;
  }
  if (f.woche !== stand.woche) return false;
  return Object.values(stand.drachen).some((d) => d.status === 'stall' && f.veranstaltungen.some((v) => pruefeStart(stand, v.id, d.id) === null));
}

/**
 * Selbst geführter Start dieses Festtags, der noch auf das Minispiel wartet (Start-ID), sonst `null`. Mit Ligakampf kann
 * es zwei geben (ADR 0033): zuerst der Start im Feld, dann der Ligakampf.
 */
export function offenerSelbstStart(stand: Spielstand, festtagId: string): string | null {
  return offeneSelbstStarts(stand, festtagId)[0] ?? null;
}

/** Alle selbst geführten Starts dieses Festtags, die noch auf das Minispiel warten: zuerst im Feld, dann Ligakämpfe. */
export function offeneSelbstStarts(stand: Spielstand, festtagId: string): string[] {
  const offen = stand.wettbewerb.offeneStarts.filter((x) => x.festtag === festtagId && x.fuehrung === 'selbst');
  const imFeld = (x: { readonly veranstaltungId: string }) => belegtNennung(modusVon(x.veranstaltungId));
  return [...offen.filter(imFeld), ...offen.filter((x) => !imFeld(x))].map((x) => x.id);
}

/** Offene Starts eines Festtags, bei denen der Züchter dem Personal zuschauen kann (`personalLauf`). */
export function zuschauStarts(stand: Spielstand, festtagId: string): string[] {
  return stand.wettbewerb.offeneStarts
    .filter((x) => x.festtag === festtagId && x.fuehrung === 'personal')
    .map((x) => x.id);
}

/**
 * Ist am Festtag alles entschieden? Ja, wenn kein weiterer eigener Drache mehr nennbar ist (oder alle Nennungen
 * vergeben sind) und kein selbst geführter Start mehr auf das Minispiel wartet. Starts, die das Personal führt, trägt
 * das Spiel am Wochenende selbst aus.
 */
export function festtagErledigt(stand: Spielstand, festtagId: string): boolean {
  return !festtagNennbar(stand, festtagId) && offenerSelbstStart(stand, festtagId) === null;
}

/**
 * Kann der Züchter in dieser Veranstaltung (noch) selbst führen? Grund oder `null`. Je Festtag ein selbst geführter
 * Start im Feld und einer in der Kampfliga (`SELBST_GEFUEHRT_JE_FESTTAG`, ADR 0014, 0033). `ausser`: Start-ID, die nicht zählt.
 */
export function pruefeSelbstFuehren(stand: Spielstand, veranstaltungId: string, ausser?: string): string | null {
  let v: Veranstaltung;
  try {
    v = veranstaltung(veranstaltungId);
  } catch (e) {
    return (e as Error).message;
  }
  const gruppe = selbstGruppe(v.modus);
  const selbst = nennungen(stand, v.festtag).starts.filter(
    (s) => s.fuehrung === 'selbst' && s.startId !== ausser && selbstGruppe(s.modus) === gruppe,
  );
  if (selbst.length < SELBST_GEFUEHRT_JE_FESTTAG[gruppe]) return null;
  const name = stand.drachen[selbst[0]!.drachenId]?.rufname ?? selbst[0]!.drachenId;
  return SELBST_TEXT[gruppe](name);
}

const SELBST_TEXT = {
  feld: (name: string) => `Du führst heute schon ${name} selbst.`,
  kampf: (name: string) => `Du kämpfst heute schon mit ${name} selbst.`,
} as const satisfies Readonly<Record<keyof typeof SELBST_GEFUEHRT_JE_FESTTAG, (name: string) => string>>;

// ---------------------------------------------------------------- Starts

export interface Startvorbereitung {
  readonly start: Start;
  readonly veranstaltung: Veranstaltung;
  readonly drache: {
    readonly id: string; readonly name: string; readonly aussehen: Aussehen; readonly bindung: number;
    readonly bindungsstufe: Bindungsstufe; readonly stimmung: Stimmung; readonly erfahrung: number;
  };
  /** Für das Minispiel relevante Werte (z. B. Geschwindigkeit, Wendigkeit, Gelassenheit). */
  readonly werte: Readonly<Record<string, number>>;
  /** Basiswert (Schau-Basiswert, Rennwert bzw. Zielwert); in Rennen und Zielschießen nur Auskunft (ADR 0021). */
  readonly basiswert: number;
  /**
   * Nur in der Schau: Basiswert, Korridor und Rauschen aus der Nennung (`Start.schau`). Damit rechnet das Minispiel die
   * Richterpunkte (`schauErgebnis`) genau so, wie die Auswertung sie wertet. `null` in direkt gewerteten Disziplinen.
   */
  readonly schau: SchauNennung | null;
  /** Was das Minispiel braucht: Strecke und Fahrwerte, Aufgabe des Schießens, jeweils mit dem Bezug des Drachen. */
  readonly aufgabe: Minispielaufgabe;
  /**
   * Die anderen Starter mit ihrem Ergebnis: Sie sind schon angetreten, der eigene Start ist der letzte. Zum Anzeigen:
   * Aushängeschilder tragen ihren Namen (`mitAushaengeschildern`).
   */
  readonly feld: readonly Platzierung[];
  /** Was die Korridor-Obergrenze bzw. Tempo und Werte verschiebt (Bindung, Eigenheiten). */
  readonly einfluesse: readonly KorridorEinfluss[];
  /** Die Gegner, wie man sie sieht (keine Zahlen außer aus früheren Begegnungen). */
  readonly gegner: readonly GegnerAnzeige[];
  /** Im Ligakampf der Gegner laut Spielplan (mit Aushängeschild), sonst `null`. Er steht nicht in `feld`: Sein Ergebnis entsteht im Kampf. */
  readonly kampfgegner: GegnerAnzeige | null;
  /** Wer den Start führt: der Züchter selbst (Minispiel) oder das Personal. */
  readonly fuehrung: Fuehrung;
  /** Wer vom Personal führt bzw. führen würde (bester Coach der Disziplin, sonst der Stallbursche). */
  readonly personal: PersonalFuehrung | null;
  /** Nur beim selbst geführten Start: Statt des Minispiels gilt p = 0,5. */
  readonly assistenzmodus: boolean;
  /** Ob Basiswert und Korridor angezeigt werden dürfen (Messstand oder Talentspäher-Experte, ADR 0001). */
  readonly gemessen: boolean;
}

/**
 * Ob der Spieler die eigenen Zahlen (Basiswert, Korridor, Plätze je Spielstärke) sieht: mit Messstand oder einem
 * Talentspäher der Stufe 3 (ADR 0001, 0014).
 */
export function startzahlenSichtbar(stand: Spielstand): boolean {
  return stand.geraete.includes('messstand')
    || stand.personal.some((p) => p.rolle === 'wissenschaftler' && p.fach === 'talentspaeher' && p.stufe >= 3 && !personalAbwesend(stand, p));
}

/** Prüft, ob ein Drache bei einer Veranstaltung starten darf; liefert den Grund oder `null`. */
export function pruefeStart(stand: Spielstand, veranstaltungId: string, drachenId: string): string | null {
  let v: Veranstaltung;
  try {
    v = veranstaltung(veranstaltungId);
  } catch (e) {
    return (e as Error).message;
  }
  const d = stand.drachen[drachenId];
  if (!d || (d.status !== 'stall' && d.status !== 'ruhestand')) return 'Der Drache gehört nicht zum Gestüt.';
  if (d.status === 'ruhestand') return `${d.rufname} genießt den Ruhestand.`;
  const weg = einsatzGrund(stand, drachenId);
  if (weg) return weg;
  if (v.woche !== stand.woche) return 'Dieser Wettbewerb ist nicht in dieser Woche.';
  const phase = lebensphase(d, stand.woche);
  if (phase !== 'halbstarker' && phase !== 'adult' && phase !== 'alt') return `${d.rufname} ist noch zu jung zum Starten.`;
  const zugang = ligaGrund(stand, v, d);
  if (zugang) return zugang;
  const klasse = klassenGrund(d, v);
  if (klasse) return klasse;
  const n = nennungen(stand, v.festtag);
  if (n.starts.some((s) => s.drachenId === drachenId)) return `${d.rufname} ist heute schon angemeldet.`;
  if (einerJeGestuet(v.modus) && n.starts.some((s) => s.veranstaltungId === v.id)) return einerJeGestuetText(v.modus);
  if (belegtNennung(v.modus) && n.frei <= 0) return `Alle ${NENNUNGSLIMIT} Anmeldungen sind vergeben.`;
  if (stand.gestuet.geld < v.startgebuehr && !LIGEN[v.liga].nenngeldStunden) return 'Nicht genug Geld für die Startgebühr.';
  return null;
}

function vorbereitungsDrache(d: Drache, woche: number, disziplin: Disziplin, ph: Phaenotyp): Startvorbereitung['drache'] {
  return {
    id: d.id, name: d.name, aussehen: aussehenVon(d, woche, ph), bindung: d.bindung,
    bindungsstufe: bindungsstufe(d.bindung), stimmung: d.stimmung, erfahrung: d.erfahrung[disziplin],
  };
}

export interface NennungsOptionen {
  /**
   * Wer führt: `'selbst'` (höchstens ein Start je Festtag) oder `'personal'`. Standard: selbst, solange an diesem
   * Festtag noch kein Start selbst geführt wird, sonst das Personal.
   */
  readonly fuehrung?: Fuehrung;
}

/** Nennung: prüft, zahlt die Startgebühr und liefert alles, was Minispiel oder Personal brauchen. */
export function bereiteStartVor(
  stand: Spielstand, veranstaltungId: string, drachenId: string, optionen: NennungsOptionen = {},
): { stand: Spielstand; vorbereitung: Startvorbereitung } {
  const grund = pruefeStart(stand, veranstaltungId, drachenId);
  if (grund) throw new Spielfehler('startNichtMoeglich', grund);
  const v = veranstaltung(veranstaltungId);
  const selbstGrund = pruefeSelbstFuehren(stand, v.id);
  const fuehrung: Fuehrung = optionen.fuehrung ?? (selbstGrund ? 'personal' : 'selbst');
  if (fuehrung === 'selbst' && selbstGrund) throw new Spielfehler('selbstGefuehrtVergeben', selbstGrund);
  const d = eigenerDrache(stand, drachenId);
  const ph = phaenotypVon(d);
  const einfluesse = korridorEinfluesse(stand, d, v);
  const neu = neueId(stand, 'S');
  const w = stellwerte(stand);
  const turnier = v.modus === 'turnier' ? neuesTurnier(stand, v, d, w) : undefined;
  const bed = turnier
    ? turnierKampfaufgabe(stand, v, d, w, turnier, einfluesse)
    : startbedingungen(stand.zufall.seed, d, v, stand.woche, einfluesse, `${v.id}:${drachenId}`, w);
  const gestundet = gestundeteGebuehr(stand, v);
  // Das Rauschen der Richter steht mit der Nennung fest: Minispiel und Auswertung rechnen mit demselben (ADR 0021).
  const schau: SchauNennung | null = bed.korridor
    ? { basiswert: bed.basis.basiswert, korridor: bed.korridor, rauschen: festerZufall(stand.zufall.seed, `schaurauschen:${neu.id}`).gauss() }
    : null;
  const start: Start = {
    id: neu.id, veranstaltungId: v.id, drachenId, woche: stand.woche, fuehrung, festtag: v.festtag,
    ...(schau ? { schau } : {}), ...(gestundet > 0 ? { gestundet } : {}),
    ...(turnier ? { turnier } : {}),
  };
  const naechster: Spielstand = {
    ...neu.stand,
    gestuet: { ...neu.stand.gestuet, geld: neu.stand.gestuet.geld - v.startgebuehr + gestundet },
    wettbewerb: { ...neu.stand.wettbewerb, offeneStarts: [...neu.stand.wettbewerb.offeneStarts, start] },
  };
  return {
    stand: naechster,
    vorbereitung: {
      start, veranstaltung: v, drache: vorbereitungsDrache(d, stand.woche, v.disziplin, ph), werte: bed.basis.werte,
      basiswert: bed.basis.basiswert, schau, aufgabe: bed.aufgabe, feld: feldVor(naechster, v), einfluesse,
      ...gegnerSicht(stand, v, turnier), fuehrung, personal: personalFuer(stand, v.disziplin),
      assistenzmodus: fuehrung === 'selbst' && stand.einstellungen.assistenzmodus, gemessen: startzahlenSichtbar(stand),
    },
  };
}

/** Die Gegner, wie man sie vor dem Start sieht, und im Ligakampf bzw. Turnier der aktuelle Kampfgegner. */
function gegnerSicht(stand: Spielstand, v: Veranstaltung, turnier?: TurnierStand): Pick<Startvorbereitung, 'gegner' | 'kampfgegner'> {
  const gegner = gegnerAnzeigen(stand, v, gegnerfeld(stand.zufall.seed, v, stellwerte(stand)));
  if (turnier) {
    const aktiv = aktuellesTurnierMatch(turnier);
    const teil = aktiv ? turnier.teilnehmer[aktiv.gegnerIdx] : undefined;
    const gefunden = teil ? gegner.find((x) => x.gestuet === gestuetsName(teil)) : undefined;
    return {
      gegner,
      kampfgegner: gefunden ?? (teil ? { name: teil.name, gestuet: gestuetsName(teil), rivale: rivaleVon(teil), art: teil.art, bekannt: null, bekanntText: null, aushaengeschild: null } : null),
    };
  }
  const los = kampfgegnerIndex(stand.zufall.seed, v);
  return { gegner, kampfgegner: los === null ? null : gegner[los] ?? null };
}

/** Prüft, ob ein offener Start auf `fuehrung` umgestellt werden kann; Grund oder `null`. */
export function pruefeFuehrung(stand: Spielstand, startId: string, fuehrung: Fuehrung): string | null {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) return 'Dieser Start ist nicht mehr offen.';
  if (start.angetreten) return ANTRETEN_TEXTE.schonAngetreten;
  if (fuehrung === 'selbst') return pruefeSelbstFuehren(stand, start.veranstaltungId, startId);
  return null;
}

/** Prüft, ob der Züchter zu einem offenen Start im Minispiel antreten kann; Grund oder `null`. */
export function pruefeAntreten(stand: Spielstand, startId: string): string | null {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) return 'Dieser Start ist nicht mehr offen.';
  if (start.fuehrung !== 'selbst') return `${stand.drachen[start.drachenId]?.rufname ?? start.drachenId} wird vom Personal geführt.`;
  return start.angetreten ? ANTRETEN_TEXTE.schonAngetreten : null;
}

/**
 * Der Züchter tritt an: Das Minispiel beginnt. Ab jetzt zählt der Lauf; `werteStartAus` bzw. `werteTurnierRundeAus`
 * beendet ihn mit dem Ergebnis oder `'aufgegeben'`. So lässt sich kein Lauf wiederholen, bis er passt.
 */
export function treteAn(stand: Spielstand, startId: string): Spielstand {
  const grund = pruefeAntreten(stand, startId);
  if (grund) throw new Spielfehler('antretenNichtMoeglich', grund);
  return {
    ...stand,
    wettbewerb: { ...stand.wettbewerb, offeneStarts: stand.wettbewerb.offeneStarts.map((s) => (s.id === startId ? { ...s, angetreten: true } : s)) },
  };
}

/** Stellt um, wer einen offenen Start führt (z. B. einen anderen Drachen selbst führen). */
export function setzeFuehrung(stand: Spielstand, startId: string, fuehrung: Fuehrung): Spielstand {
  const grund = pruefeFuehrung(stand, startId, fuehrung);
  if (grund) throw new Spielfehler('fuehrungNichtMoeglich', grund);
  return {
    ...stand,
    wettbewerb: { ...stand.wettbewerb, offeneStarts: stand.wettbewerb.offeneStarts.map((s) => (s.id === startId ? { ...s, fuehrung } : s)) },
  };
}

/**
 * Vorbereitung eines offenen Starts erneut abrufen – z. B. wenn die App neu geladen wurde und das
 * Minispiel erst später gespielt wird. Basiswert, Korridor und Rauschen der Schau stammen aus der Nennung.
 * (Abfrage für die App; ändert den Spielstand nicht.)
 */
export function startvorbereitung(stand: Spielstand, startId: string): Startvorbereitung {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) throw new Spielfehler('unbekannterStart', `Start ${startId} ist nicht offen.`);
  const b = bedingungenDesStarts(stand, start);
  const { v, d } = b;
  return {
    start, veranstaltung: v, drache: vorbereitungsDrache(d, start.woche, v.disziplin, phaenotypVon(d)), werte: b.basis.werte,
    basiswert: start.schau?.basiswert ?? b.basis.basiswert, schau: start.schau ?? null, aufgabe: b.aufgabe,
    feld: mitAushaengeschildern(stand.zufall.seed, v, feldVor(stand, v)), einfluesse: b.einfluesse,
    ...gegnerSicht(stand, v, start.turnier), fuehrung: start.fuehrung, personal: personalFuer(stand, v.disziplin),
    assistenzmodus: start.fuehrung === 'selbst' && stand.einstellungen.assistenzmodus, gemessen: startzahlenSichtbar(stand),
  };
}

/** Aufgabe des Zielschießens für einen offenen Start (wirft bei anderen Disziplinen). */
export function zielschiessAufgabe(stand: Spielstand, startId: string): Zielschiessaufgabe {
  const a = startvorbereitung(stand, startId).aufgabe;
  if (a.disziplin !== 'zielschiessen') throw new Spielfehler('keinZielschiessen', `Start ${startId} ist kein Zielschießen.`);
  return a.aufgabe;
}

/**
 * Bedingungen eines offenen Starts: Bindung und Eigenheiten zählen ohne den Start selbst (so wie bei der Nennung), die
 * Werte des Drachen in der Woche des Starts.
 */
function bedingungenDesStarts(stand: Spielstand, start: Start) {
  const v = veranstaltung(start.veranstaltungId);
  const d = eigenerDrache(stand, start.drachenId);
  const ohne: Spielstand = {
    ...stand,
    wettbewerb: { ...stand.wettbewerb, offeneStarts: stand.wettbewerb.offeneStarts.filter((x) => x.id !== start.id) },
  };
  const einfluesse = korridorEinfluesse(ohne, d, v);
  const w = stellwerte(stand);
  if (start.turnier) {
    return { v, d, einfluesse, ...turnierKampfaufgabe(stand, v, d, w, start.turnier, einfluesse) };
  }
  return { v, d, einfluesse, ...startbedingungen(stand.zufall.seed, d, v, start.woche, einfluesse, `${v.id}:${start.drachenId}`, w) };
}

/**
 * Das Feld vor dem eigenen Start: die Gegner mit ihrem Ergebnis und schon gewertete eigene Starts (in der heutigen
 * Einheit), Bester zuerst. So sieht der Spieler im Minispiel, was er schlagen muss. In Kampfliga und Turnier leer.
 */
export function feldVor(stand: Spielstand, v: Veranstaltung): Platzierung[] {
  switch (v.modus) {
    case 'feld': break;
    case 'liga':
    case 'turnier': return [];
    default: return v.modus satisfies never;
  }
  const art = (x: Drache) => hauptart(x.artanteile) ?? undefined;
  return [
    ...gegnerImFeld(stand, v),
    ...stand.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id).map((e) => {
      const x = stand.drachen[e.drachenId];
      return { name: x?.name ?? e.drachenId, gestuetName: stand.gestuet.name, ergebnis: e.ergebnis, eigen: true, drachenId: e.drachenId, ...(x && art(x) ? { art: art(x) } : {}) };
    }),
  ].sort(ordnung(v.disziplin));
}

// ---------------------------------------------------------------- Auswertung

/**
 * Wie ein Start ausgetragen wurde: die Führungsgüte p (0–1; Schau aus dem Minispiel, sonst simulierte Spieler und
 * Werkzeuge), `'coach'` (das Personal führt) oder das Ergebnis des Minispiels in der Einheit der Disziplin (ADR 0021):
 * die Rennzeit in Sekunden bzw. die Punkte des Schießens; im Bänderkampf die Kommandos der Gänge (der Kern spielt sie nach,
 * fehlende Gänge führt der Assistenzmodus zu Ende), im K.-o.-Kampf die Eingaben mit ihrem Zeitschritt (ADR 0061). `{ gefallen }` meldet nur eine Zielschieß-Probe „alle Ziele“
 * (ADR 0045, `waehleImAusflug`); ein Start lehnt es ab. `'aufgegeben'`: Der Züchter hat den angetretenen Lauf
 * abgebrochen; er zählt wie schwaches Spiel (`AUFGEGEBEN_P`) und stärkt die Bindung nicht.
 */
export type Ausfuehrung =
  | number | 'coach' | 'aufgegeben' | { readonly zeit: number } | { readonly punkte: number } | { readonly gefallen: number }
  | { readonly zuege: readonly KampfZug[] } | { readonly eingaben: readonly Echtzeitzug[] };

export type StartAusgang = {
  readonly stand: Spielstand;
  readonly ergebnis: StartErgebnis;
  readonly bindungsmomente: Brief[];
  readonly neueRivalen: readonly RivalenErstbegegnung[];
};

export type TurnierRundenAusgang =
  | { readonly weiter: true; readonly stand: Spielstand; readonly turnier: TurnierStand }
  | ({ readonly weiter: false } & StartAusgang);

/** Stärkt ein so geführter Start die Bindung? Nur, wenn der Züchter ihn selbst zu Ende geführt hat. */
function staerktBindung(q: StartErgebnis['quelleP']): boolean {
  switch (q) {
    case 'spieler': case 'assistenz': return true;
    case 'coach': case 'aufgegeben': return false;
    default: return q satisfies never;
  }
}

function loeseFuehrung(stand: Spielstand, startId: string, ausfuehrung: Ausfuehrung): {
  readonly stand: Spielstand;
  readonly zufall: Zufall;
  readonly start: Start;
  readonly v: Veranstaltung;
  readonly pWert: number | null;
  readonly quelleP: StartErgebnis['quelleP'];
  readonly gefuehrtVon: Personal | null;
  readonly fuehrung: Fuehrung;
} {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) throw new Spielfehler('unbekannterStart', `Start ${startId} ist nicht offen.`);
  const v = veranstaltung(start.veranstaltungId);
  if (ausfuehrung !== 'coach' && start.fuehrung !== 'selbst') {
    const name = stand.drachen[start.drachenId]?.rufname ?? start.drachenId;
    throw new Spielfehler('personalFuehrt', `${name} wird vom Personal geführt.`);
  }
  const strom = zufallsstrom(stand);
  const s = strom.stand;
  const zufall = strom.zufall;

  let pWert: number | null = null;
  let quelleP: StartErgebnis['quelleP'];
  let gefuehrtVon: Personal | null = null;
  if (ausfuehrung === 'aufgegeben') {
    if (!start.angetreten) throw new Spielfehler('nichtAngetreten', ANTRETEN_TEXTE.nichtAngetreten);
    pWert = AUFGEGEBEN_P;
    quelleP = 'aufgegeben';
  } else if (ausfuehrung === 'coach') {
    if (start.angetreten) throw new Spielfehler('schonAngetreten', ANTRETEN_TEXTE.schonAngetreten);
    const coach = besterCoach(s, v.disziplin);
    if (!coach) throw new Spielfehler('keinCoach', 'Für diese Disziplin ist niemand angestellt.');
    pWert = coachP(coach.stufe, zufall);
    quelleP = 'coach';
    gefuehrtVon = coach;
  } else if (s.einstellungen.assistenzmodus) {
    pWert = ASSISTENZ_P;
    quelleP = 'assistenz';
  } else if (typeof ausfuehrung === 'number') {
    if (!(ausfuehrung >= 0 && ausfuehrung <= 1)) throw new Spielfehler('ungueltigesP', 'p muss zwischen 0 und 1 liegen.');
    pWert = ausfuehrung;
    quelleP = 'spieler';
  } else {
    quelleP = 'spieler';
  }
  return { stand: s, zufall, start, v, pWert, quelleP, gefuehrtVon, fuehrung: quelleP === 'coach' ? 'personal' : 'selbst' };
}

/**
 * Der Lauf, mit dem `werteStartAus` bzw. `werteTurnierRundeAus` diesen Start von diesem Stand aus mit `'coach'` wertet:
 * wer vom Personal führt, mit welcher Führungsgüte und welchem Seed. Damit zeigt die App den gewerteten Lauf.
 * (Abfrage; ändert den Spielstand nicht.)
 */
export function personalLauf(stand: Spielstand, startId: string): { readonly personal: Personal; readonly p: number; readonly seed: number } {
  const f = loeseFuehrung(stand, startId, 'coach');
  return { personal: f.gefuehrtVon!, p: f.pWert!, seed: laufSeed(stand, startId) };
}

const laufSeed = (stand: Spielstand, startId: string): number => aufgabenSeed(stand.zufall.seed, `lauf:${startId}`);

/**
 * Wertet eine einzelne Runde des K.-o.-Kampfturniers zur Kampfmeisterschaft aus (Viertelfinale → Halbfinale → Finale).
 * Kommt der eigene Drache weiter, bleibt der Start mit aktualisiertem `Start.turnier` offen (`weiter: true`).
 * Bei Ausscheiden oder Turniersieg wird der gesamte Start samt Preisgeld, Ruf, Urkunde und Begegnungen abgeschlossen.
 */
export function werteTurnierRundeAus(
  stand: Spielstand, startId: string, ausfuehrung: Ausfuehrung,
): TurnierRundenAusgang {
  const f = loeseFuehrung(stand, startId, ausfuehrung);
  let s = f.stand;
  const { zufall, start, v, pWert, quelleP, gefuehrtVon, fuehrung } = f;
  if (v.modus !== 'turnier') throw new Spielfehler('keinKampf', `${v.id} ist kein Kampfturnier.`);

  const d = s.drachen[start.drachenId]!;
  const w = stellwerte(s);
  const turnier = start.turnier ?? neuesTurnier(s, v, d, w);
  const akt = aktuellesTurnierMatch(turnier);
  if (!akt) throw new Spielfehler('keinKampf', `Kein offenes Turniermatch für ${startId}.`);
  const bed = bedingungenDesStarts(s, { ...start, turnier });
  const aus = startErgebnis(s, start, bed, pWert, quelleP, ausfuehrung);
  const gegner = aus.gegner!;
  if (gegner.ende.art !== 'ko') throw new Error(`Turnierkampf ${startId} ohne Lebenspunkte.`);
  const sieger = koSiegerAus(gegner.sieger, { eigen: aus.ergebnis, gegner: gegner.ergebnis }, akt.eigenHoeherGesetzt);

  const fortschritt = schliesseTurnierRunde(s, v, w, turnier, {
    sieger, lp: gegner.ende.lp, dauer: gegner.ende.dauer, p: aus.p, wertung: aus.ergebnis, gegnerWertung: gegner.ergebnis,
  }, d.id);

  if (fortschritt.weiter) {
    s = {
      ...s,
      wettbewerb: {
        ...s.wettbewerb,
        // Die nächste Runde ist ein neuer Lauf
        offeneStarts: s.wettbewerb.offeneStarts.map((o) => {
          if (o.id !== startId) return o;
          const { angetreten: _, ...rest } = o;
          return { ...rest, turnier: fortschritt.stand };
        }),
      },
    };
    return { weiter: true, stand: s, turnier: fortschritt.stand };
  }

  const verlauf = fortschritt.stand.verlauf;
  const avgP = verlauf.length > 0
    ? Math.round((verlauf.reduce((sum, x) => sum + x.p, 0) / verlauf.length) * 1000) / 1000
    : aus.p;
  const wertung = turnierWertung(s, v, fortschritt.platz, fortschritt.ergebnis, fortschritt.rangliste);
  // K.-o.-Blessur nach dem niedrigsten eigenen Rest-LP-Anteil aller eigenen Turnierrunden (ADR 0037); greift nach Turnierende.
  const aerztin = anwesendeTieraerztin(s);
  const lpAnteile = verlauf.map((x) => x.lp.eigen / Math.max(1, x.lp.eigenMax));
  const minRestLpAnteil = lpAnteile.length > 0 ? Math.min(...lpAnteile) : 1;
  const blessurBis = ziehKoBlessur(s.zufall.seed, startId, d, minRestLpAnteil, s.woche, aerztin !== null);
  const abschluss = schliesseStartAb(s, zufall, start, v, d, aus.ergebnis, avgP, quelleP, fuehrung, gefuehrtVon, wertung, blessurBis, aerztin?.name ?? null);
  return { weiter: false, ...abschluss };
}

/**
 * Wertet einen vorbereiteten Start aus. Selbst geführt liefert das Minispiel die Rennzeit, die Punkte bzw. in der
 * Schau p; mit `'coach'` führt das Personal (der beste Coach der Disziplin, sonst der Stallbursche). Im Assistenzmodus
 * gilt beim selbst geführten Start p = 0,5. Personal, Assistenzmodus und aufgegebene Läufe bekommen ihr Ergebnis aus einem
 * simulierten Lauf ihrer Führungsgüte (`wettbewerb-lauf.ts`, im Kampf `kampfBeiP`; ADR 0067). Nur der selbst geführte Start stärkt die Bindung.
 */
export function werteStartAus(stand: Spielstand, startId: string, ausfuehrung: Ausfuehrung): StartAusgang {
  const offen = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (offen && veranstaltung(offen.veranstaltungId).modus === 'turnier') {
    let s = stand;
    let wie = ausfuehrung;
    while (true) {
      const r = werteTurnierRundeAus(s, startId, wie);
      s = r.stand;
      // Aufgegeben ist nur die laufende Runde; kommt der Drache trotzdem weiter, führt das Personal die übrigen
      if (wie === 'aufgegeben') wie = 'coach';
      if (!r.weiter) return { stand: s, ergebnis: r.ergebnis, bindungsmomente: r.bindungsmomente, neueRivalen: r.neueRivalen };
    }
  }
  const f = loeseFuehrung(stand, startId, ausfuehrung);
  const s = f.stand;
  const { zufall, start, v, pWert, quelleP, gefuehrtVon, fuehrung } = f;
  const d = s.drachen[start.drachenId]!;
  const bed = bedingungenDesStarts(s, start);
  const aus = startErgebnis(s, start, bed, pWert, quelleP, ausfuehrung);
  const wert = aus.ergebnis;
  let w: Wertung;
  switch (v.modus) {
    case 'feld': w = feldWertung(s, v, d, wert, aus.mittel); break;
    case 'liga': w = ligaWertung(s, v, aus); break;
    case 'turnier': throw new Spielfehler('falscheWertung', 'Das Kampfturnier wird über werteTurnierRundeAus ausgewertet.');
    default: return v.modus satisfies never;
  }

  // Nach einer klaren Niederlage im Kampf selten eine leichte Blessur (eigener Zufallsstrom je Start).
  const aerztin = anwesendeTieraerztin(s);
  // Der K.-o.-Kampf des Turniers zieht seine Blessur in `werteTurnierRundeAus`
  const ende = aus.gegner?.ende;
  const blessurBis = ende?.art === 'baender'
    ? ziehBlessur(s.zufall.seed, startId, d, ende.baender.gegner - ende.baender.eigen, s.woche, aerztin !== null) : null;
  return schliesseStartAb(s, zufall, start, v, d, wert, aus.p, quelleP, fuehrung, gefuehrtVon, w, blessurBis, aerztin?.name ?? null);
}

function schliesseStartAb(
  stand: Spielstand, zufall: Zufall, start: Start, v: Veranstaltung, d: Drache,
  wert: number, p: number, quelleP: StartErgebnis['quelleP'], fuehrung: Fuehrung, gefuehrtVon: Personal | null,
  w: Wertung, blessurBis: number | null, tieraerztin: string | null = null,
): StartAusgang {
  let s = stand;
  const startId = start.id;
  // Nur vom Preisgeld: Ohne Preisgeld verfällt die angeschriebene Gebühr, sonst riefe schon der Start den Gönner.
  const einbehalten = Math.min(start.gestundet ?? 0, w.preisgeld);

  // Erfahrung, Bindung (nur selbst geführt), Lebensbuch, Titel.
  const vorher = d.erfahrung[v.disziplin];
  const erfahrung = erfahrungsZuwachs(vorher, ERFAHRUNG.jeStart + w.erfahrungBonus);
  const ergebnis: StartErgebnis = {
    startId, veranstaltungId: v.id, veranstaltung: v.name, liga: v.liga, disziplin: v.disziplin, festtag: v.festtag,
    meisterschaft: v.meisterschaft, fuehrung, drachenId: d.id, woche: start.woche, p, quelleP, ergebnis: wert,
    ...(start.schau ? { basiswert: start.schau.basiswert, korridor: start.schau.korridor } : {}),
    ...w.felder, preisgeld: w.preisgeld, erfahrung,
    ...(erfahrungsStufe(vorher + erfahrung).stufe > erfahrungsStufe(vorher).stufe ? { neueStufe: erfahrungsStufe(vorher + erfahrung).stufe } : {}),
    ...(einbehalten > 0 ? { einbehalten } : {}),
    ...(blessurBis !== null ? { blessurBis } : {}),
  };
  const jahr = kalender(v.woche).jahr;
  let x: Drache = mitErfahrung(d, v.disziplin, erfahrung, start.woche);
  const bisher = s.wettbewerb.ergebnisse.filter((e) => e.drachenId === d.id);
  if (bisher.length === 0) x = mitLebensbuch(x, { woche: s.woche, art: 'ersterStart', text: `Erster Start: ${v.name}, ${w.kurz}.`, bezug: v.id });
  const platz = w.felder.platz ?? null;
  const meister = istMeistersieg({ meisterschaft: v.meisterschaft, ...(platz !== null ? { platz } : {}) }) ? meistertitel(v.liga, v.disziplin) : null;
  if (platz === 1) {
    x = mitLebensbuch(mitTitel(x, { art: 'sieger', ...veranstaltungsArt(v) }), { woche: s.woche, art: 'sieg', text: `Sieg: ${v.name}.`, bezug: v.id });
    if (meister) x = mitLebensbuch(mitTitel(x, { art: 'meister', liga: v.liga, disziplin: v.disziplin }), { woche: s.woche, art: 'titel', text: `Titel: ${meister}.`, bezug: v.id });
    const siege = bisher.filter((e) => ehrenplatz(e) === 1 && e.disziplin === v.disziplin).length + 1;
    x = mitChampiontitel(x, v.disziplin, siege, s.woche);
  }
  if (staerktBindung(quelleP)) x = mitBindung(x, x.bindung + bindungsZuwachs(x, lebensphase(x, s.woche), BINDUNG.startSelbst), s.woche).drache;
  // Beim Start zeigt sich manchmal eine beteiligte, noch unbekannte Eigenheit (z. B. Lampenfieber).
  const ohneDiesen: Spielstand = { ...s, wettbewerb: { ...s.wettbewerb, offeneStarts: s.wettbewerb.offeneStarts.filter((o) => o.id !== startId) } };
  const beteiligt = new Set(korridorEinfluesse(ohneDiesen, d, v).map((e) => e.eigenheit).filter((e) => e !== undefined));
  x = deckeZufaelligAuf(x, zufall, ZUWENDUNG.wettbewerbBeobachtung, s.woche, 'beobachtung', (wa) => wa.art === 'eigenheit' && beteiligt.has(wa.id)).drache;
  if (blessurBis !== null) {
    const anlass = imWettbewerb(v.liga, v.disziplin, v.modus);
    x = mitBlessur(x, s.woche, blessurBis, anlass, tieraerztin !== null);
    s = mitZeitraumEreignis(s, { art: 'blessur', text: blessurText(x, anlass, blessurBis, tieraerztin), drachenId: x.id });
  }
  s = mitDrache(s, x);
  if (gefuehrtVon) {
    const r = mitPersonalErfahrung(s, gefuehrtVon.id, PERSONAL_ENTWICKLUNG.jeStart);
    s = r.stand;
    if (r.ereignis) s = mitZeitraumEreignis(s, r.ereignis);
  }
  // Ein selbst geführter Start kann einen Bindungsmoment auslösen (Brief; die App zeigt ihn als Fenster).
  const momente = schreibeBindungsmomente(s);
  s = momente.stand;
  // Erstbegegnungen vor dem Eintragen des neuen Ergebnisses prüfen (sonst leitet `alleErstbegegnungen` es schon ab).
  const begegnung = merkeRivalenBegegnungen(s, rivalenKandidaten(s.zufall.seed, v, x, start.woche, ergebnis));
  s = begegnung.stand;
  const rufAenderung = w.felder.rufAenderung;
  s = {
    ...s,
    gestuet: {
      ...s.gestuet,
      geld: s.gestuet.geld + w.preisgeld - einbehalten,
      ruf: Math.min(100, Math.max(0, s.gestuet.ruf + rufAenderung)),
    },
    wettbewerb: {
      ...s.wettbewerb,
      offeneStarts: s.wettbewerb.offeneStarts.filter((o) => o.id !== startId),
      ergebnisse: [...s.wettbewerb.ergebnisse, ergebnis],
      begegnungen: w.feld ? merkeBegegnungen(s.wettbewerb.begegnungen, v, w.feld, start.woche) : s.wettbewerb.begegnungen,
    },
  };
  if (platz === 1 && w.feld) {
    const fest = festtag(v.festtag).name;
    const feld = w.feld;
    const folgen = [
      ...(w.preisgeld > 0 ? [`Preisgeld ${w.preisgeld} Gold`] : []),
      ...(einbehalten > 0 ? [`Davon ${einbehalten} Gold für die angeschriebene Startgebühr`] : []),
      ...(rufAenderung > 0 ? [`Ruf +${rufAenderung}`] : w.felder.rufGedeckelt ? [rufDeckelFolge(v.liga)] : w.felder.rufAmFesttagVergeben ? [RUF_JE_FESTTAG_TEXT] : []),
    ];
    s = schreibeBrief(s, {
      art: 'urkunde', absender: `${ABSENDER.festkomitee} ${v.name}`, betreff: `Siegerurkunde für ${d.rufname}`,
      drachenId: d.id, veranstaltungId: v.id, aufnahmen: aufnahmen(sprichSiegerurkunde()),
      text: `Hiermit wird beurkundet: ${d.name} gewinnt ${wettbewerbImAkkusativ(v.liga, v.disziplin, v.modus)} `
        + `${mitFesttag('bei', fest)}, Jahr ${jahr}. Ergebnis: ${ergebnisText(v.disziplin, wert)}.`
        + (feld.length > 2 ? ` ${feld.length - 1} Drachen hatten das Nachsehen.` : feld.length === 2 ? ' Ein Drache hatte das Nachsehen.' : '')
        + (meister ? ` ${d.rufname} trägt fortan den Titel „${meister}“.` : '')
        + '\n\nDas Festkomitee gratuliert Ihnen herzlich.',
      ...(folgen.length > 0 ? { folgen } : {}),
    });
  }
  return { stand: s, ergebnis, bindungsmomente: momente.briefe, neueRivalen: begegnung.neu };
}

/** Rivalen-Kandidaten einer Veranstaltung: im Zweikampf (Ligakampf oder Turnier) die Gegner, sonst Podestplätze (Platz 1–3). */
export function rivalenKandidaten(
  seed: number, v: Veranstaltung, drache: Drache, woche: number, ergebnis: StartErgebnis,
): RivalenErstbegegnung[] {
  if (ergebnis.turnier) {
    const eigenIdx = ergebnis.turnier.teilnehmer.findIndex((t) => t.eigen);
    const liste: RivalenErstbegegnung[] = [];
    for (const m of ergebnis.turnier.spiele) {
      if (m.sieger === undefined || (m.teilnehmer[0] !== eigenIdx && m.teilnehmer[1] !== eigenIdx)) continue;
      const g = ergebnis.turnier.teilnehmer[m.teilnehmer[0] === eigenIdx ? m.teilnehmer[1] : m.teilnehmer[0]]!;
      const rivale = rivaleVon(g);
      if (rivale && zuechter(rivale)) liste.push({ rivale, anlass: 'zweikampf', woche, veranstaltungId: v.id, drache: g.name, unser: drache.rufname });
    }
    return liste;
  }
  if (ergebnis.ligakampf) {
    const g = ergebnis.ligakampf.gegner.rivale;
    return zuechter(g) ? [{ rivale: g, anlass: 'zweikampf', woche, veranstaltungId: v.id, drache: ergebnis.ligakampf.gegner.name, unser: drache.rufname }] : [];
  }
  const platz = ehrenplatz(ergebnis);
  if (platz === null || platz > ERGEBNIS_ARCHIV.podest) return [];
  const schilder = aushaengeschilderImFeld(seed, v);
  const vor = ordnungFuer(ergebnis);
  const liste: RivalenErstbegegnung[] = [];
  for (const x of ergebnis.rangliste) {
    if (x.eigen) continue;
    const seinPlatz = x.platz ?? 1 + ergebnis.rangliste.filter((y) => vor(y, x) < 0).length;
    if (seinPlatz > ERGEBNIS_ARCHIV.podest) continue;
    const g = rivaleVon(x);
    if (!g || !zuechter(g)) continue;
    const schild = schilder.find((a) => istAushaengeschild(a, x));
    liste.push({
      rivale: g, anlass: 'podest', woche, veranstaltungId: v.id,
      drache: schild ? schild.imJahr.schild.name : x.name, unser: drache.rufname,
    });
  }
  return liste;
}

/** Was eine Wertung je Modus zum Ergebnis beiträgt (`werteStartAus`). */
interface Wertung {
  readonly felder: Pick<StartErgebnis, 'platz' | 'platzMittel' | 'teilnehmer' | 'rangliste' | 'rufAenderung' | 'rufGedeckelt' | 'rufAmFesttagVergeben' | 'zweikampf' | 'ligakampf' | 'turnier'>;
  readonly preisgeld: number;
  /** Zuschlag auf `ERFAHRUNG.jeStart`. */
  readonly erfahrungBonus: number;
  /** Kurz für das Lebensbuch, z. B. „Platz 2 von 8 mit 71,4 Punkte“ bzw. „Sieg gegen Rotwind“. */
  readonly kurz: string;
  /** Das Feld mit dem eigenen Drachen (für Begegnungen und Urkunde); `null` in der Kampfliga. */
  readonly feld: readonly Platzierung[] | null;
}

/** Ruf eines Starts aus den Punkten seines Platzes (`platzRuf`): unter dem Deckel der Liga, je Festtag nur für den besten Platz. */
function platzRufBerechnen(s: Spielstand, v: Veranstaltung, punkte: number): {
  readonly rufAenderung: number;
  readonly rufGedeckelt?: true;
  readonly rufAmFesttagVergeben?: true;
} {
  const ligaZuwachs = ligaRuf(s.gestuet.ruf, v.liga, punkte);
  const amFesttag = s.wettbewerb.ergebnisse.filter((e) => e.festtag === v.festtag).reduce((x, e) => x + e.rufAenderung, 0);
  const rufAenderung = Math.max(0, ligaZuwachs.ruf - amFesttag);
  const rufSchonVergeben = ligaZuwachs.ruf > 0 && rufAenderung < ligaZuwachs.ruf;
  return {
    rufAenderung,
    ...(ligaZuwachs.gedeckelt ? { rufGedeckelt: true as const } : {}),
    ...(rufSchonVergeben ? { rufAmFesttagVergeben: true as const } : {}),
  };
}

/** Wertung im Feld: Platz in der Rangliste, Preisgeld und Ruf nach Platz (Ruf je Festtag nur für den besten eigenen Platz). */
function feldWertung(s: Spielstand, v: Veranstaltung, d: Drache, wert: number, mittel: number): Wertung {
  const art = (x: Drache) => hauptart(x.artanteile) ?? undefined;
  const andere = feldVor(s, v);
  const feld: Platzierung[] = [
    ...andere,
    { name: d.name, gestuetName: s.gestuet.name, ergebnis: wert, eigen: true, drachenId: d.id, ...(art(d) ? { art: art(d) } : {}) },
  ].sort(ordnung(v.disziplin));
  const platz = platzUnter(v.disziplin, wert, andere.map((x) => x.ergebnis));
  const platzMittel = platzUnter(v.disziplin, mittel, andere.map((x) => x.ergebnis));
  const ruf = platzRufBerechnen(s, v, platzRuf(d, v, platz, feld.length));
  return {
    felder: {
      platzMittel, platz, teilnehmer: feld.length, rangliste: feld, ...ruf,
    },
    preisgeld: v.preisgeld[platz - 1] ?? 0,
    erfahrungBonus: ERFAHRUNG.platzBonus[platz - 1] ?? (platz <= feld.length / 2 ? ERFAHRUNG.obereHaelfte : 0),
    kurz: `Platz ${platz} von ${feld.length} mit ${ergebnisText(v.disziplin, wert)}`,
    feld,
  };
}

/** Wertung des K.-o.-Kampfturniers zur Kampfmeisterschaft: Platz 1/2/3/5, Meisterschafts-Preisgeld und Ruf für Plätze 1–3. */
function turnierWertung(
  s: Spielstand, v: Veranstaltung, platz: number, turnier: TurnierErgebnis, rangliste: readonly Platzierung[],
): Wertung {
  const ruf = platz <= 3 ? platzRufBerechnen(s, v, LIGEN[v.liga].ruf[platz - 1] ?? 0) : { rufAenderung: 0 };
  const preisgeld = platz <= 3 ? (v.preisgeld[platz - 1] ?? 0) : 0;
  const kurz = platz === 1 ? 'Turniersieg' : platz === 2 ? 'Finale (Platz 2)' : platz === 3 ? 'Halbfinale (Platz 3)' : 'Viertelfinale';
  return {
    felder: {
      platz,
      teilnehmer: turnier.teilnehmer.length,
      rangliste,
      turnier,
      ...ruf,
    },
    preisgeld,
    erfahrungBonus: ERFAHRUNG.platzBonus[platz - 1] ?? (platz === 3 ? ERFAHRUNG.obereHaelfte : 0),
    kurz,
    feld: rangliste,
  };
}

/**
 * Wertung eines Ligakampfs (ADR 0033): Sieg, Unentschieden oder Niederlage nach Bändern, die Siegprämie (beim
 * Unentschieden ein Teil), Erfahrung mit Zuschlag nach Ausgang; kein Platz, kein Ruf (Ruf gibt die Ehrung am Jahresende).
 */
function ligaWertung(s: Spielstand, v: Veranstaltung, aus: ReturnType<typeof startErgebnis>): Wertung {
  if (!aus.gegner) throw new Spielfehler('keinKampf', `${v.id} hat keinen Gegner.`);
  if (aus.gegner.ende.art !== 'baender') throw new Spielfehler('keinKampf', `${v.id} ist kein Bänderkampf.`);
  const baender = aus.gegner.ende.baender;
  const ausgang = ligaausgangAus(baender);
  const g = ligaGegner(s.zufall.seed, v);
  const gegner = { rivale: g.rivale, name: g.name, art: g.art, aushaengeschild: g.aushaengeschild !== null };
  return {
    felder: {
      teilnehmer: 2, rangliste: [], rufAenderung: 0,
      zweikampf: { gegnerErgebnis: aus.gegner.ergebnis, baender },
      ligakampf: { gegner, ausgang },
    },
    preisgeld: Math.round(KAMPFLIGA.siegpraemie[v.liga] * KAMPFLIGA.praemie[ausgang]),
    erfahrungBonus: KAMPFLIGA.erfahrung[ausgang],
    kurz: `${LIGAAUSGANG_NAMEN[ausgang]} gegen ${gegner.name}`,
    feld: null,
  };
}

/** Merkt sich je Rivalen-Gestüt die Begegnung bei dieser Veranstaltung (Platz in der vollständigen Rangliste). */
function merkeBegegnungen(
  vorher: Readonly<Record<string, Begegnung>>, v: Veranstaltung, feld: readonly Platzierung[], woche: number,
): Record<string, Begegnung> {
  const neu: Record<string, Begegnung> = { ...vorher };
  const platzVon = (x: Platzierung) => platzUnter(v.disziplin, x.ergebnis, feld.filter((y) => y !== x).map((y) => y.ergebnis));
  const unserPlatz = Math.min(...feld.filter((x) => x.eigen).map(platzVon));
  for (const x of feld) {
    if (x.eigen || !x.art) continue;
    neu[begegnungsSchluessel(x, v.liga, v.disziplin)] = {
      ...('rivale' in x ? { rivale: x.rivale } : { gestuetName: x.gestuetName }), liga: v.liga, disziplin: v.disziplin, woche, veranstaltungId: v.id, veranstaltung: v.name,
      drache: x.name, art: x.art, platz: platzVon(x), teilnehmer: feld.length, ergebnis: x.ergebnis, unserPlatz,
    };
  }
  return neu;
}

// ---------------------------------------------------------------- Archiv der Ergebnisse

/**
 * Gekürzte Rangliste: Podest und eigene Drachen mit ihrem Platz; unverändert, wenn nichts wegfiele. `wertung` sagt,
 * wie sortiert ist (Einheit der Disziplin). Die Starter der Rivalen, die wegfallen, behalten ihren Platz in
 * `archivierteRivalen` (für die Bilanz).
 */
export function archivierteRangliste(
  rangliste: readonly Platzierung[], wertung: { readonly disziplin: Disziplin } = { disziplin: 'schau' },
): Pick<StartErgebnis, 'rangliste' | 'archivierteRivalen'> {
  // Der Platz in der vollständigen Liste; Gleichstand teilt sich den Platz wie in `ranglistenZeilen`.
  const vor = ordnungFuer(wertung);
  const mitPlatz = rangliste.map((x) => ({ ...x, platz: x.platz ?? 1 + rangliste.filter((y) => vor(y, x) < 0).length }));
  const bleibt = mitPlatz.filter((x, i) => i < ERGEBNIS_ARCHIV.podest || x.eigen);
  if (bleibt.length === rangliste.length) return { rangliste };
  const archivierteRivalen = mitPlatz.flatMap((x) => {
    const rivale = bleibt.includes(x) || x.eigen ? null : rivaleVon(x);
    return rivale ? [{ rivale, name: x.name, ...(x.art ? { art: x.art } : {}), platz: x.platz }] : [];
  });
  return { rangliste: bleibt, ...(archivierteRivalen.length > 0 ? { archivierteRivalen } : {}) };
}

/**
 * Archiviert die Ranglisten aller Ergebnisse, die mindestens `ERGEBNIS_ARCHIV.nachWochen` alt sind (im Wochenablauf,
 * deterministisch). Liefert dieselbe Liste, wenn nichts zu tun ist.
 */
export function archiviereErgebnisse(ergebnisse: readonly StartErgebnis[], woche: number): readonly StartErgebnis[] {
  let geaendert = false;
  const neu = ergebnisse.map((e) => {
    if (woche - e.woche < ERGEBNIS_ARCHIV.nachWochen || !Array.isArray(e.rangliste)) return e;
    const archiv = archivierteRangliste(e.rangliste, e);
    if (archiv.rangliste === e.rangliste) return e;
    geaendert = true;
    return { ...e, ...archiv };
  });
  return geaendert ? neu : ergebnisse;
}

/** Wochenablauf: alte Ranglisten archivieren (`archiviereErgebnisse`). */
export function archiviereWettbewerb(stand: Spielstand): Spielstand {
  const ergebnisse = archiviereErgebnisse(stand.wettbewerb.ergebnisse, stand.woche);
  return ergebnisse === stand.wettbewerb.ergebnisse ? stand : { ...stand, wettbewerb: { ...stand.wettbewerb, ergebnisse } };
}

// ---------------------------------------------------------------- Ergebnis eines Starts

/** Wird der Start simuliert (`wettbewerb-lauf.ts`)? Nur, was der Spieler selbst geführt hat, bringt sein Ergebnis mit. */
const SIMULIERT = { spieler: false, coach: true, assistenz: true, aufgegeben: true } as const satisfies Readonly<Record<StartErgebnis['quelleP'], boolean>>;

/**
 * Ergebnis eines Starts in der Einheit der Disziplin, seine Führungsgüte p und das Ergebnis bei mittlerer Führung
 * (für die Worte zum Drachen im Feld). Führt nicht der Spieler, entsteht es aus einem simulierten Lauf der Güte `p`, und
 * p ist danach, was dieser Lauf erreicht hat (im Kampf bleibt es die Güte des Piloten). Vom Spieler kommt p (Schau,
 * simulierte Spieler) oder mit `ausfuehrung` das Ergebnis des Minispiels, das der Kern prüft.
 */
function startErgebnis(
  s: Spielstand, start: Start, bed: ReturnType<typeof bedingungenDesStarts>, p: number | null, quelle: StartErgebnis['quelleP'],
  ausfuehrung: Ausfuehrung,
): {
  readonly ergebnis: number; readonly p: number; readonly mittel: number;
  /** Nur im Kampf: Ergebnis des Losgegners (aus diesem Kampf und bei mittlerer Führung), Sieger und Ende. */
  readonly gegner?: {
    readonly ergebnis: number; readonly mittel: number; readonly sieger: 'eigen' | 'gegner' | 'keiner'; readonly ende: Kampfende;
  };
} {
  const a = bed.aufgabe;
  const lauf = p !== null && SIMULIERT[quelle] ? { p, seed: laufSeed(s, start.id) } : null;
  switch (a.disziplin) {
    case 'schau': {
      if (p === null) throw new Spielfehler('falscheWertung', 'Die Schau wertet die Vorführung, keine Zeit und keine Punkte.');
      if (!start.schau) throw new Spielfehler('falscheWertung', `Start ${start.id} ist ohne Schau-Nennung gespeichert.`);
      const { korridor: k, basiswert: b, rauschen } = start.schau;
      const mittel = runde(imKorridor(k, MITTLERE_FUEHRUNG));
      if (!lauf) return { ergebnis: schauErgebnis(k, b, rauschen, p), p, mittel };
      const programm = schauProgramm(a, aussehenVon(bed.d, start.woche, phaenotypVon(bed.d)), bed.basis.werte, start.schau);
      return { ...schauLauf(a, programm, start.schau, lauf.p, lauf.seed), mittel };
    }
    case 'rennen': {
      const bezug = alsLeistung('rennen', a.bezug);
      const mittel = ergebnisBeiP('rennen', bezug, MITTLERE_FUEHRUNG);
      if (lauf) return { ...rennLauf(a, lauf.p, lauf.seed), mittel };
      if (p !== null) return { ergebnis: ergebnisBeiP('rennen', bezug, p), p, mittel };
      const r = direktesErgebnis(a, ausfuehrung);
      return { ergebnis: r.ergebnis, p: r.p, mittel };
    }
    case 'zielschiessen': {
      const bezug = alsLeistung('zielschiessen', a.bezug);
      const mittel = ergebnisBeiP('zielschiessen', bezug, MITTLERE_FUEHRUNG);
      if (lauf) return { ...schiessLauf(a, lauf.p, lauf.seed), mittel };
      if (p !== null) return { ergebnis: ergebnisBeiP('zielschiessen', bezug, p), p, mittel };
      const r = direktesErgebnis(a, ausfuehrung);
      return { ergebnis: r.ergebnis, p: r.p, mittel };
    }
    case 'kampf': {
      // Personal und Assistenzmodus kämpfen mit einem simulierten Piloten ihrer Führungsgüte; der Spieler mit seinen Kommandos.
      const mittel = kampfBeiP(a, MITTLERE_FUEHRUNG);
      const k = p !== null ? { ...kampfBeiP(a, p), p } : kampfAusEingaben(a, ausfuehrung);
      return { ergebnis: k.eigen, p: k.p, mittel: mittel.eigen, gegner: { ergebnis: k.gegner, mittel: mittel.gegner, sieger: k.sieger, ende: k.ende } };
    }
    default: return a satisfies never;
  }
}
