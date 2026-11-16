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
 *   3. `werteStartAus(stand, startId, p)` – p aus dem Minispiel (0–1, nur der selbst geführte Start) oder `'coach'`
 * Nicht ausgewertete Starts löst am Wochenende das Personal auf (der beste Coach, mindestens der Stallbursche).
 */
import { type Aussehen } from '../aussehen.ts';
import { ARTEN } from '../daten/arten.ts';
import { type ArtId } from '../daten/referenz-aussehen.ts';
import { type Phaenotyp } from '../genetik/phaenotyp.ts';
import { BINDUNG, ERFAHRUNG, ZUWENDUNG } from './daten/drachenleben.ts';
import { RUF } from './daten/wirtschaft.ts';
import {
  ARTIKEL, ASSISTENZ_P, DISZIPLIN, DISZIPLIN_NAMEN, ERGEBNIS_ARCHIV, KAMPFLIGA, LIGA_REIHENFOLGE, LIGAAUSGANG_NAMEN, LIGEN,
  NENNUNGSLIMIT, RENNKLASSEN, SELBST_GEFUEHRT_JE_FESTTAG, type Wettbewerbsmodus,
} from './daten/wettbewerb.ts';
import { type Zufall } from '../zufall.ts';
import { bindungsZuwachs, bindungsstufe, deckeZufaelligAuf, erfahrungsZuwachs, mitBindung, mitLebensbuch } from './drachenleben.ts';
import {
  type Festtag, type Veranstaltung, artklasse, festtag, imWettbewerb, ligaImDativ, mitFesttag, veranstaltung, wettbewerbImAkkusativ,
} from './festtage.ts';
import {
  JAHRESZEIT_NAMEN, aussehenVon, mitZeitraumEreignis, eigenerDrache, hauptart, kalender, lebensphase, rennklasseVon, mitDrache, neueId, phaenotypVon,
  zufallsstrom,
} from './grundlagen.ts';
import { ABSENDER, schreibeBrief } from './post.ts';
import { schreibeBindungsmomente } from './bindungsmomente.ts';
import {
  type Begegnung, type Bindungsstufe, type Brief, type Disziplin, type Drache, type Fuehrung, type Gegner, type Korridor, type Liga,
  type Personal, type Platzierung, type Spielstand, Spielfehler, type Start, type StartErgebnis, type Stimmung,
} from './typen.ts';
import {
  type KorridorEinfluss, type Minispielaufgabe, coachP, ergebnisImKorridor, erwartungP, gegnerImFeld, gegnerfeld, imKorridor, kampfBeiP,
  kampfAusZuegen, kampfgegnerIndex, korridorEinfluesse, direktesErgebnis, runde, startbedingungen,
} from './wettbewerb-wertung.ts';
import type { KampfZug } from './minispiele/kampf.ts';
import { type AushaengeschildImFeld, aushaengeschildFuer, aushaengeschilderImFeld, istAushaengeschild, mitAushaengeschildern } from './rivalen.ts';
import { stellwerte } from './stellwerte.ts';
import { direktKennzeichen, ehrenplatz, ergebnisText, gespeichertesErgebnisText, inHeutigerEinheit, ordnung, ordnungFuer, platzUnter } from './wettbewerb-einheit.ts';
import { ligaausgangAus } from './wettbewerb-kampf.ts';
import { alsLeistung, ergebnisBeiP } from './wettbewerb-leistung.ts';
import type { Zielschiessaufgabe } from './zielschiessen.ts';
import { einsatzGrund } from './unterwegs.ts';
import { blessurText, mitBlessur, ziehBlessur } from './blessur.ts';

// ---------------------------------------------------------------- Personal

/** Bester verfügbarer Coach für eine Disziplin (der Stallbursche kann alle). */
export function besterCoach(stand: Spielstand, disziplin: Disziplin): Personal | null {
  const coaches = stand.personal.filter((p) => p.rolle === 'coach' && (p.disziplin === disziplin || p.disziplin === 'alle'));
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
  readonly gestuet: string;
  readonly art: ArtId;
  /** Aushängeschild eines Rivalen mit Züchter (ADR 0027), sonst `null`. */
  readonly aushaengeschild: AushaengeschildImFeld | null;
  /** Letzte Begegnung mit diesem Gestüt in Liga und Disziplin (oder `null`). */
  readonly bekannt: Begegnung | null;
  /** z. B. „Frühling, Jahr 1: Rotwind auf Platz 2 von 9 mit 71,4, wir auf Platz 3“; `null` ohne Begegnung. */
  readonly bekanntText: string | null;
}

export function begegnungsSchluessel(gestuet: string, liga: Liga, disziplin: Disziplin): string {
  return `${liga}|${disziplin}|${gestuet}`;
}

/** Letzte bekannte Begegnung mit einem Rivalen-Gestüt in einer Liga und Disziplin. */
export function letzteBegegnung(stand: Spielstand, gestuet: string, liga: Liga, disziplin: Disziplin): Begegnung | null {
  return stand.wettbewerb.begegnungen[begegnungsSchluessel(gestuet, liga, disziplin)] ?? null;
}

/**
 * Kurztext einer Begegnung für das Anschlagbrett. Ein Aushängeschild steht mit seinem Namen da (gespeichert ist der
 * gezogene Name des Starters); dafür braucht es den Weltsamen.
 */
export function begegnungsText(b: Begegnung, seed: number): string {
  const k = kalender(b.woche);
  const name = aushaengeschildFuer(seed, b.veranstaltungId, { gestuet: b.gestuet, art: b.art, eigen: false })?.imJahr.schild.name ?? b.drache;
  return `${JAHRESZEIT_NAMEN[k.jahreszeit]}, Jahr ${k.jahr}: ${name} auf Platz ${b.platz} von ${b.teilnehmer} mit ${gespeichertesErgebnisText(b, b.ergebnis)}, wir auf Platz ${b.unserPlatz}`;
}

export function gegnerAnzeigen(stand: Spielstand, v: Veranstaltung, gegner: readonly Gegner[]): GegnerAnzeige[] {
  const schilder = aushaengeschilderImFeld(stand.zufall.seed, v);
  return gegner.map((g) => {
    const bekannt = letzteBegegnung(stand, g.gestuet, v.liga, v.disziplin);
    const schild = schilder.find((a) => istAushaengeschild(a, g)) ?? null;
    return {
      name: schild ? schild.imJahr.schild.name : g.name, gestuet: g.gestuet, art: g.art, aushaengeschild: schild, bekannt,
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

/** Modus einer gespeicherten Veranstaltung (unbekannte, etwa entfallene Veranstaltungen zählen wie ein Feld). */
function modusVon(veranstaltungId: string, disziplin?: Disziplin): Wettbewerbsmodus {
  if (disziplin) return DISZIPLIN[disziplin].modus;
  try {
    return DISZIPLIN[veranstaltung(veranstaltungId).disziplin].modus;
  } catch {
    return 'feld';
  }
}

/** Eigene Starts eines Festtags (offen und gewertet). */
export function nennungen(stand: Spielstand, festtagId: string): Nennungen {
  const starts: Nennung[] = [
    ...stand.wettbewerb.ergebnisse.filter((e) => e.festtag === festtagId)
      .map((e) => ({ startId: e.startId, drachenId: e.drachenId, veranstaltungId: e.veranstaltungId, fuehrung: e.fuehrung, gewertet: true, modus: modusVon(e.veranstaltungId, e.disziplin) })),
    ...stand.wettbewerb.offeneStarts.filter((s) => s.festtag === festtagId)
      .map((s) => ({ startId: s.id, drachenId: s.drachenId, veranstaltungId: s.veranstaltungId, fuehrung: s.fuehrung, gewertet: false, modus: modusVon(s.veranstaltungId) })),
  ];
  const imFeld = starts.filter((x) => belegtNennung(x.modus));
  return {
    festtag: festtagId, starts, frei: Math.max(0, NENNUNGSLIMIT - imFeld.length),
    selbstGefuehrt: imFeld.find((s) => s.fuehrung === 'selbst')?.drachenId ?? null,
  };
}

/**
 * Belegt ein Start dieses Modus eine der Nennungen des Festtags? Der Ligakampf nicht (ADR 0033, vorläufig): Er ist ein
 * fester Termin des Gestüts und darf zusätzlich zum selbst geführten Start selbst ausgetragen werden.
 */
export function belegtNennung(modus: Wettbewerbsmodus): boolean {
  switch (modus) {
    case 'feld': return true;
    case 'liga': return false;
    default: return modus satisfies never;
  }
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
  const modus = DISZIPLIN[v.disziplin].modus;
  const selbst = nennungen(stand, v.festtag).starts.filter((s) => s.fuehrung === 'selbst' && s.startId !== ausser && s.modus === modus);
  if (selbst.length < SELBST_GEFUEHRT_JE_FESTTAG[modus]) return null;
  const name = stand.drachen[selbst[0]!.drachenId]?.rufname ?? selbst[0]!.drachenId;
  return SELBST_TEXT[modus](name);
}

const SELBST_TEXT = {
  feld: (name: string) => `Du führst heute schon ${name} selbst.`,
  liga: (name: string) => `Du kämpfst heute schon mit ${name} selbst.`,
} as const satisfies Readonly<Record<Wettbewerbsmodus, (name: string) => string>>;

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
  readonly basiswert: number;
  /** Korridor der Schau; `null` in direkt gewerteten Disziplinen (ADR 0021). */
  readonly korridor: Korridor | null;
  /** Was das Minispiel braucht: Strecke und Fahrwerte, Aufgabe des Schießens, jeweils mit dem Bezug des Drachen. */
  readonly aufgabe: Minispielaufgabe;
  /**
   * Die anderen Starter mit ihrem Ergebnis: Sie sind schon angetreten, der eigene Start ist der letzte. Zum Anzeigen:
   * Aushängeschilder tragen ihren Namen (`mitAushaengeschildern`).
   */
  readonly feld: readonly Platzierung[];
  /**
   * Rauschen der Schau für diesen Start (`schauErgebnis`): Es ist das, das `werteStartAus` mit dem jetzigen Spielstand
   * zieht. Ändert sich der Spielstand bis zur Auswertung nicht, stimmen die Richterpunkte des Minispiels genau.
   */
  readonly rauschen: number;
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
    || stand.personal.some((p) => p.rolle === 'wissenschaftler' && p.fach === 'talentspaeher' && p.stufe >= 3);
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
  if (stand.gestuet.ruf < v.rufMindestens) return zugangsGrund(v);
  const klasse = klassenGrund(d, v);
  if (klasse) return klasse;
  const n = nennungen(stand, v.festtag);
  if (n.starts.some((s) => s.drachenId === drachenId)) return `${d.rufname} ist heute schon angemeldet.`;
  const modus = DISZIPLIN[v.disziplin].modus;
  if (einerJeGestuet(modus) && n.starts.some((s) => s.veranstaltungId === v.id)) return EINER_JE_GESTUET_TEXT;
  if (belegtNennung(modus) && n.frei <= 0) return `Alle ${NENNUNGSLIMIT} Anmeldungen sind vergeben.`;
  if (stand.gestuet.geld < v.startgebuehr && !LIGEN[v.liga].nenngeldStunden) return 'Nicht genug Geld für die Startgebühr.';
  return null;
}

/** Sperrgrund, wenn in der Kampfliga schon ein eigener Drache genannt ist (je Gestüt und Spieltag ein Kämpfer). */
export const EINER_JE_GESTUET_TEXT = 'Je Gestüt kämpft an einem Spieltag ein Drache.';

/** Startet je Gestüt nur ein Drache in dieser Veranstaltung? (Kampfliga, `DisziplinDef.modus`) */
function einerJeGestuet(modus: Wettbewerbsmodus): boolean {
  switch (modus) {
    case 'feld': return false;
    case 'liga': return true;
    default: return modus satisfies never;
  }
}

/**
 * Passt der Drache in die Klasse der Veranstaltung? Artklasse der Schau: seine Art; Rennklasse (ADR 0017): ob er
 * fliegt, aus seinem Aussehen. Liefert den Grund oder `null` (offene Klasse: immer `null`).
 */
export function klassenGrund(d: Drache, v: Veranstaltung, ph: Phaenotyp = phaenotypVon(d)): string | null {
  if (v.klasse && v.klasse !== 'offen') {
    const art = hauptart(d.artanteile);
    if (!art) return 'Heute gibt es keine offene Klasse für Mischlinge.';
    if (art !== v.klasse) {
      const eigene = artklasse(festtag(v.festtag), v.liga, art);
      return eigene
        ? `${d.rufname} startet in der Artklasse ${ARTEN[art].name}.`
        : `Diese Klasse ist nur für die Art ${ARTEN[v.klasse].name}.`;
    }
  }
  if (v.rennklasse) {
    const eigene = rennklasseVon(ph);
    if (eigene !== v.rennklasse) return `${d.rufname} startet im ${RENNKLASSEN[eigene].name}.`;
  }
  return null;
}

/** Startgebühr, die angeschrieben wird (Dorfliga, wenn das Geld fehlt), sonst 0. */
export function gestundeteGebuehr(stand: Spielstand, v: Veranstaltung): number {
  return stand.gestuet.geld < v.startgebuehr && LIGEN[v.liga].nenngeldStunden ? v.startgebuehr : 0;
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
  const bed = startbedingungen(stand.zufall.seed, d, v, stand.woche, einfluesse, `${v.id}:${drachenId}`, stellwerte(stand));
  const gestundet = gestundeteGebuehr(stand, v);
  const start: Start = {
    id: neu.id, veranstaltungId: v.id, drachenId, woche: stand.woche, basiswert: bed.basis.basiswert, fuehrung, festtag: v.festtag,
    ...(bed.korridor ? { korridor: bed.korridor } : {}), ...(gestundet > 0 ? { gestundet } : {}),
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
      basiswert: bed.basis.basiswert, korridor: bed.korridor, aufgabe: bed.aufgabe, feld: feldVor(naechster, v), einfluesse,
      rauschen: zufallsstrom(naechster).zufall.gauss(),
      ...gegnerSicht(stand, v), fuehrung, personal: personalFuer(stand, v.disziplin),
      assistenzmodus: fuehrung === 'selbst' && stand.einstellungen.assistenzmodus, gemessen: startzahlenSichtbar(stand),
    },
  };
}

/** Die Gegner, wie man sie vor dem Start sieht, und im Ligakampf der Gegner laut Spielplan. */
function gegnerSicht(stand: Spielstand, v: Veranstaltung): Pick<Startvorbereitung, 'gegner' | 'kampfgegner'> {
  const gegner = gegnerAnzeigen(stand, v, gegnerfeld(stand.zufall.seed, v, stellwerte(stand)));
  const los = kampfgegnerIndex(stand.zufall.seed, v);
  return { gegner, kampfgegner: los === null ? null : gegner[los] ?? null };
}

/** Prüft, ob ein offener Start auf `fuehrung` umgestellt werden kann; Grund oder `null`. */
export function pruefeFuehrung(stand: Spielstand, startId: string, fuehrung: Fuehrung): string | null {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) return 'Dieser Start ist nicht mehr offen.';
  if (fuehrung === 'selbst') return pruefeSelbstFuehren(stand, start.veranstaltungId, startId);
  return null;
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
 * Minispiel erst später gespielt wird. Basiswert und Korridor stammen aus der Nennung.
 * (Abfrage für die App; ändert den Spielstand nicht.)
 */
export function startvorbereitung(stand: Spielstand, startId: string): Startvorbereitung {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) throw new Spielfehler('unbekannterStart', `Start ${startId} ist nicht offen.`);
  const b = bedingungenDesStarts(stand, start);
  const { v, d } = b;
  return {
    start, veranstaltung: v, drache: vorbereitungsDrache(d, start.woche, v.disziplin, phaenotypVon(d)), werte: b.basis.werte,
    basiswert: start.basiswert, korridor: start.korridor ?? b.korridor, aufgabe: b.aufgabe,
    feld: mitAushaengeschildern(stand.zufall.seed, v, feldVor(stand, v)), einfluesse: b.einfluesse,
    rauschen: zufallsstrom(stand).zufall.gauss(),
    ...gegnerSicht(stand, v), fuehrung: start.fuehrung, personal: personalFuer(stand, v.disziplin),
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
  return { v, d, einfluesse, ...startbedingungen(stand.zufall.seed, d, v, start.woche, einfluesse, `${v.id}:${start.drachenId}`, stellwerte(stand)) };
}

/**
 * Das Feld vor dem eigenen Start: die Gegner mit ihrem Ergebnis und schon gewertete eigene Starts (in der heutigen
 * Einheit), Bester zuerst. So sieht der Spieler im Minispiel, was er schlagen muss. In der Kampfliga ist das Feld leer:
 * Dort zählt der eine Kampf gegen den Gegner laut Spielplan, keine Rangliste.
 */
export function feldVor(stand: Spielstand, v: Veranstaltung): Platzierung[] {
  const modus = DISZIPLIN[v.disziplin].modus;
  switch (modus) {
    case 'feld': break;
    case 'liga': return [];
    default: return modus satisfies never;
  }
  const art = (x: Drache) => hauptart(x.artanteile) ?? undefined;
  return [
    ...gegnerImFeld(stand, v),
    ...stand.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id && inHeutigerEinheit(e)).map((e) => {
      const x = stand.drachen[e.drachenId];
      return { name: x?.name ?? e.drachenId, gestuet: stand.gestuet.name, ergebnis: e.ergebnis, eigen: true, drachenId: e.drachenId, ...(x && art(x) ? { art: art(x) } : {}) };
    }),
  ].sort(ordnung(v.disziplin));
}

// ---------------------------------------------------------------- Ruf aus den Ligen

/**
 * Ruf aus Platzierungen und Jahres-Ehrungen einer Liga (`punkte` laut Tabelle): nur solange der Ruf unter dem Deckel
 * der Liga liegt (`LIGEN[liga].rufBis`: Dorf 25, Regional 60, Königlich 100), und höchstens bis zum Deckel. Bei
 * Platzierungen zählt zudem je Festtag nur der beste eigene Platz (`werteStartAus`, `RUF_JE_FESTTAG_TEXT`).
 * `gedeckelt`: Es hätte Ruf gegeben, der Deckel hat ihn ganz oder teilweise geschluckt.
 */
export function ligaRuf(ruf: number, liga: Liga, punkte: number): { readonly ruf: number; readonly gedeckelt: boolean } {
  if (punkte <= 0) return { ruf: 0, gedeckelt: false };
  const zuwachs = Math.max(0, Math.min(punkte, LIGEN[liga].rufBis - ruf));
  return { ruf: zuwachs, gedeckelt: zuwachs < punkte };
}

/**
 * Zustand, wenn es am Festtag schon Ruf gab (je Festtag nur für den besten eigenen Platz; die Regel erklärt die App).
 */
export const RUF_JE_FESTTAG_TEXT = 'Ruf gab es heute schon.';

/**
 * Zustand, wenn eine Liga bei diesem Ruf keinen Ruf mehr bringt (für Anschlagbrett, Ergebnis und Urkunde), sonst
 * `null`: „Die Dorfliga bringt dir keinen Ruf mehr.“ Die Grenze selbst erklärt die App (Begriff „Ruf“).
 */
export function rufDeckelText(ruf: number, liga: Liga): string | null {
  const l = LIGEN[liga];
  if (ruf < l.rufBis) return null;
  return `Die ${l.bezeichnung} bringt dir keinen Ruf mehr.`;
}

/** Folge-Zeile für Briefe, wenn die Liga keinen Ruf mehr bringt: „Kein Ruf mehr aus der Dorfliga“. */
export function rufDeckelFolge(liga: Liga): string {
  return `Kein Ruf mehr aus der ${ligaImDativ(liga)}`;
}

/** Grund, wenn der Ruf für eine Liga fehlt: „Für die Regionalliga brauchst du Ruf 25.“ */
export function zugangsGrund(v: Veranstaltung): string {
  return `Für die ${LIGEN[v.liga].bezeichnung} brauchst du Ruf ${v.rufMindestens}.`;
}

/**
 * Deckel für Ruf aus Zucht und Handel (Halterbriefe, Vermittlung, Verkäufe, Farbschlag): der Ruf-Deckel der höchsten
 * Liga, in der das Gestüt schon auf dem Podest stand – ohne Podest der Deckel der Dorfliga (25) –, höchstens
 * `RUF.zuchtHoechstens` (60; darüber zählt nur die Königliche Liga). So bringt die Zucht zwar Ruf, hebt ein Gestüt
 * aber nicht an der Leiter der Ligen vorbei.
 */
export function zuchtRufDeckel(stand: Spielstand): number {
  let deckel = LIGEN[LIGA_REIHENFOLGE[0]!].rufBis;
  for (const e of stand.wettbewerb.ergebnisse) {
    const platz = ehrenplatz(e);
    if (platz !== null && platz <= 3) deckel = Math.max(deckel, LIGEN[e.liga].rufBis);
  }
  // Das Podest einer Ligatabelle am Jahresende zählt wie ein Podestplatz (ADR 0033).
  for (const e of stand.wettbewerb.ehrungen) if (tabellenPodestZaehlt(DISZIPLIN[e.disziplin].modus) && e.rang <= 3) deckel = Math.max(deckel, LIGEN[e.liga].rufBis);
  return Math.min(deckel, RUF.zuchtHoechstens);
}

/** Zählt ein Podest der Jahreswertung wie ein Podestplatz (Ruf-Deckel der Zucht)? Nur in der Kampfliga, deren Kämpfe keinen Platz haben. */
function tabellenPodestZaehlt(modus: Wettbewerbsmodus): boolean {
  switch (modus) {
    case 'feld': return false;
    case 'liga': return true;
    default: return modus satisfies never;
  }
}

/**
 * Ruf aus Zucht und Handel (`punkte` > 0) unter dem Deckel `zuchtRufDeckel`; Rufverlust (`punkte` < 0) gilt immer.
 * `gedeckelt`: Der Deckel hat Ruf ganz oder teilweise geschluckt.
 */
export function zuchtRuf(stand: Spielstand, punkte: number): { readonly ruf: number; readonly gedeckelt: boolean } {
  if (punkte <= 0) return { ruf: Math.max(punkte, -stand.gestuet.ruf), gedeckelt: false };
  const zuwachs = Math.max(0, Math.min(punkte, zuchtRufDeckel(stand) - stand.gestuet.ruf, 100 - stand.gestuet.ruf));
  return { ruf: zuwachs, gedeckelt: zuwachs < punkte && stand.gestuet.ruf < 100 };
}

/**
 * Zustand, wenn Ruf aus Zucht und Handel ausbleibt (z. B. nach einer Vermittlung): was für mehr Ruf fehlt. Die Grenze
 * selbst erklärt die App (Begriff „Ruf“).
 */
export function zuchtRufText(stand: Spielstand): string {
  const deckel = zuchtRufDeckel(stand);
  if (deckel >= RUF.zuchtHoechstens) return 'Mehr Ruf bringt dir jetzt nur die Königliche Liga.';
  const naechste = LIGA_REIHENFOLGE.find((l) => LIGEN[l].rufBis > deckel)!;
  return `Für mehr Ruf aus der Zucht fehlt ein Podestplatz in der ${ligaImDativ(naechste)}.`;
}

// ---------------------------------------------------------------- Auswertung

/** Siege in einer Disziplin, ab denen ein Drache den Titel „Champion“ trägt. */
export const CHAMPION_SIEGE = 3;

/** Trägt ein Drache mit so vielen Siegen in einer Disziplin den Championtitel? Die eine Stelle der Regel (Titel, Trophäe, Gedenktafel). */
export function istChampion(siegeInDisziplin: number): boolean {
  return siegeInDisziplin >= CHAMPION_SIEGE;
}

/** Ein Ergebnis, das einen Meistertitel bringt: Sieg in einer Meisterschaft (ein Ligakampf hat keinen Platz). */
export function istMeistersieg(e: { readonly meisterschaft: boolean; readonly platz?: number }): boolean {
  return e.meisterschaft && ehrenplatz(e) === 1;
}

/** Championtitel einer Disziplin, z. B. „Champion Schau“. */
export function championName(disziplin: Disziplin): string {
  return `Champion ${DISZIPLIN_NAMEN[disziplin]}`;
}

/**
 * Meistertitel einer Liga und Disziplin, z. B. „Dorfmeister im Rennen“, „Regionalmeister in der Schau“. Ohne Jahr
 * (Spieltest 2, Nr. 20): Wann er errungen wurde, steht im Lebensbuch und in der Laufbahn.
 */
export function meistertitel(liga: Liga, disziplin: Disziplin): string {
  return `${LIGEN[liga].meister} ${ARTIKEL[DISZIPLIN[disziplin].genus].imDativ} ${DISZIPLIN_NAMEN[disziplin]}`;
}

/** Trägt einen Titel ein, den der Drache noch nicht trägt (Titel stehen ohne Jahr, ein zweiter Sieg ändert nichts). */
function mitTitel(d: Drache, titel: string): Drache {
  return d.titel.includes(titel) ? d : { ...d, titel: [...d.titel, titel] };
}

/**
 * Wie ein Start ausgetragen wurde: die Führungsgüte p (0–1; Schau aus dem Minispiel, sonst simulierte Spieler und
 * Werkzeuge), `'coach'` (das Personal führt) oder das Ergebnis des Minispiels in der Einheit der Disziplin (ADR 0021):
 * die Rennzeit in Sekunden bzw. die Punkte des Schießens; im Kampf die Kommandos der Gänge (der Kern spielt sie nach,
 * fehlende Gänge führt der Assistenzmodus zu Ende).
 */
export type Ausfuehrung = number | 'coach' | { readonly zeit: number } | { readonly punkte: number } | { readonly zuege: readonly KampfZug[] };

/**
 * Wertet einen vorbereiteten Start aus. Selbst geführt liefert das Minispiel die Rennzeit, die Punkte bzw. in der
 * Schau p; mit `'coach'` führt das Personal (der beste Coach der Disziplin, sonst der Stallbursche). Im Assistenzmodus
 * gilt beim selbst geführten Start p = 0,5. Gegner, Personal und Assistenzmodus bekommen ihr Ergebnis in Rennen und
 * Zielschießen aus den Bezugsläufen ihres Drachen (`ergebnisBeiP`). Nur der selbst geführte Start stärkt die Bindung.
 */
export function werteStartAus(
  stand: Spielstand, startId: string, ausfuehrung: Ausfuehrung,
): { stand: Spielstand; ergebnis: StartErgebnis; bindungsmomente: Brief[] } {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) throw new Spielfehler('unbekannterStart', `Start ${startId} ist nicht offen.`);
  const v = veranstaltung(start.veranstaltungId);
  if (ausfuehrung !== 'coach' && start.fuehrung !== 'selbst') {
    const name = stand.drachen[start.drachenId]?.rufname ?? start.drachenId;
    throw new Spielfehler('personalFuehrt', `${name} wird vom Personal geführt.`);
  }
  const strom = zufallsstrom(stand);
  let s = strom.stand;
  const zufall = strom.zufall;

  let pWert: number | null = null;
  let quelleP: StartErgebnis['quelleP'];
  if (ausfuehrung === 'coach') {
    const coach = besterCoach(s, v.disziplin);
    if (!coach) throw new Spielfehler('keinCoach', 'Für diese Disziplin ist niemand angestellt.');
    pWert = coachP(coach.stufe, zufall);
    quelleP = 'coach';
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
  const fuehrung: Fuehrung = quelleP === 'coach' ? 'personal' : 'selbst';

  const d = s.drachen[start.drachenId]!;
  const bed = bedingungenDesStarts(s, start);
  const aus = startErgebnis(v, start, bed, pWert, pWert === null ? ausfuehrung : null, zufall);
  const wert = aus.ergebnis;
  const einbehalten = start.gestundet ?? 0;
  const modus = DISZIPLIN[v.disziplin].modus;
  let w: Wertung;
  switch (modus) {
    case 'feld': w = feldWertung(s, v, d, wert, aus.mittel); break;
    case 'liga': w = ligaWertung(s, v, aus); break;
    default: return modus satisfies never;
  }

  // Nach einer klaren Niederlage im Kampf selten eine leichte Blessur (eigener Zufallsstrom je Start).
  const blessurBis = aus.gegner ? ziehBlessur(s.zufall.seed, startId, d, aus.gegner.rueckstand, s.woche) : null;

  // Erfahrung, Bindung (nur selbst geführt), Lebensbuch, Titel.
  const vorher = d.erfahrung[v.disziplin];
  const erfahrung = erfahrungsZuwachs(vorher, ERFAHRUNG.jeStart + w.erfahrungBonus);
  const ergebnis: StartErgebnis = {
    startId, veranstaltungId: v.id, veranstaltung: v.name, liga: v.liga, disziplin: v.disziplin, festtag: v.festtag,
    meisterschaft: v.meisterschaft, fuehrung, drachenId: d.id, woche: start.woche, p: aus.p, quelleP, ergebnis: wert,
    ...direktKennzeichen(v.disziplin),
    ...(bed.korridor ? { basiswert: start.basiswert, korridor: start.korridor ?? bed.korridor } : {}),
    ...w.felder, preisgeld: w.preisgeld, erfahrung,
    ...(einbehalten > 0 ? { einbehalten } : {}),
    ...(blessurBis !== null ? { blessurBis } : {}),
  };
  const jahr = kalender(v.woche).jahr;
  let x: Drache = { ...d, erfahrung: { ...d.erfahrung, [v.disziplin]: Math.min(ERFAHRUNG.max, vorher + erfahrung) } };
  const bisher = s.wettbewerb.ergebnisse.filter((e) => e.drachenId === d.id);
  if (bisher.length === 0) x = mitLebensbuch(x, { woche: s.woche, art: 'ersterStart', text: `Erster Start: ${v.name}, ${w.kurz}.`, bezug: v.id });
  const platz = w.felder.platz ?? null;
  const meister = istMeistersieg({ meisterschaft: v.meisterschaft, ...(platz !== null ? { platz } : {}) }) ? meistertitel(v.liga, v.disziplin) : null;
  if (platz === 1) {
    x = mitLebensbuch(mitTitel(x, `Sieger ${v.name}`), { woche: s.woche, art: 'sieg', text: `Sieg: ${v.name}.`, bezug: v.id });
    if (meister) x = mitLebensbuch(mitTitel(x, meister), { woche: s.woche, art: 'titel', text: `Titel: ${meister}.`, bezug: v.id });
    const siege = bisher.filter((e) => ehrenplatz(e) === 1 && e.disziplin === v.disziplin).length + 1;
    x = mitChampiontitel(x, v.disziplin, siege, s.woche);
  }
  if (quelleP !== 'coach') x = mitBindung(x, x.bindung + bindungsZuwachs(x, lebensphase(x, s.woche), BINDUNG.startSelbst), s.woche).drache;
  // Beim Start zeigt sich manchmal eine beteiligte, noch unbekannte Eigenheit (z. B. Lampenfieber).
  const ohneDiesen: Spielstand = { ...s, wettbewerb: { ...s.wettbewerb, offeneStarts: s.wettbewerb.offeneStarts.filter((o) => o.id !== startId) } };
  const beteiligt = new Set(korridorEinfluesse(ohneDiesen, d, v).map((e) => e.eigenheit).filter((e) => e !== undefined));
  x = deckeZufaelligAuf(x, zufall, ZUWENDUNG.wettbewerbBeobachtung, s.woche, 'beobachtung', (w) => w.art === 'eigenheit' && beteiligt.has(w.id)).drache;
  if (blessurBis !== null) {
    const anlass = imWettbewerb(v.liga, v.disziplin);
    x = mitBlessur(x, s.woche, blessurBis, anlass);
    s = mitZeitraumEreignis(s, { art: 'blessur', text: blessurText(x, anlass, blessurBis), drachenId: x.id });
  }
  s = mitDrache(s, x);
  // Ein selbst geführter Start kann einen Bindungsmoment auslösen (Brief; die App zeigt ihn als Fenster).
  const momente = schreibeBindungsmomente(s);
  s = momente.stand;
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
      drachenId: d.id, veranstaltungId: v.id,
      text: `Hiermit wird beurkundet: ${d.name} gewinnt ${wettbewerbImAkkusativ(v.liga, v.disziplin)} `
        + `${mitFesttag('bei', fest)}, Jahr ${jahr}. Ergebnis: ${ergebnisText(v.disziplin, wert)}.`
        + (feld.length > 2 ? ` ${feld.length - 1} Drachen hatten das Nachsehen.` : feld.length === 2 ? ' Ein Drache hatte das Nachsehen.' : '')
        + (meister ? ` ${d.rufname} trägt fortan den Titel „${meister}“.` : '')
        + '\n\nDas Festkomitee gratuliert Ihnen herzlich.',
      ...(folgen.length > 0 ? { folgen } : {}),
    });
  }
  return { stand: s, ergebnis, bindungsmomente: momente.briefe };
}

/**
 * Trägt den Championtitel einer Disziplin ein, wenn der Drache mit `siege` Siegen die Schwelle erreicht (`istChampion`)
 * und ihn noch nicht trägt. Für Siege im Feld und für den Ligapokal (`ehreGestuete`, ADR 0033).
 */
export function mitChampiontitel(d: Drache, disziplin: Disziplin, siege: number, woche: number): Drache {
  const champion = championName(disziplin);
  if (!istChampion(siege) || d.titel.includes(champion)) return d;
  return mitLebensbuch({ ...d, titel: [...d.titel, champion] }, { woche, art: 'titel', text: `Titel: ${champion} nach ${siege} Siegen.` });
}

/** Was eine Wertung je Modus zum Ergebnis beiträgt (`werteStartAus`). */
interface Wertung {
  readonly felder: Pick<StartErgebnis, 'platz' | 'platzMittel' | 'teilnehmer' | 'rangliste' | 'rufAenderung' | 'rufGedeckelt' | 'rufAmFesttagVergeben' | 'zweikampf' | 'ligakampf'>;
  readonly preisgeld: number;
  /** Zuschlag auf `ERFAHRUNG.jeStart`. */
  readonly erfahrungBonus: number;
  /** Kurz für das Lebensbuch, z. B. „Platz 2 von 8 mit 71,4 Punkte“ bzw. „Sieg gegen Rotwind“. */
  readonly kurz: string;
  /** Das Feld mit dem eigenen Drachen (für Begegnungen und Urkunde); `null` in der Kampfliga. */
  readonly feld: readonly Platzierung[] | null;
}

/** Wertung im Feld: Platz in der Rangliste, Preisgeld und Ruf nach Platz (Ruf je Festtag nur für den besten eigenen Platz). */
function feldWertung(s: Spielstand, v: Veranstaltung, d: Drache, wert: number, mittel: number): Wertung {
  const art = (x: Drache) => hauptart(x.artanteile) ?? undefined;
  const andere = feldVor(s, v);
  const feld: Platzierung[] = [
    ...andere,
    { name: d.name, gestuet: s.gestuet.name, ergebnis: wert, eigen: true, drachenId: d.id, ...(art(d) ? { art: art(d) } : {}) },
  ].sort(ordnung(v.disziplin));
  const platz = platzUnter(v.disziplin, wert, andere.map((x) => x.ergebnis));
  const platzMittel = platzUnter(v.disziplin, mittel, andere.map((x) => x.ergebnis));
  // Ruf: unter dem Deckel der Liga, und je Festtag nur für den besten eigenen Platz (was dort schon vergeben ist, zählt).
  const ligaZuwachs = ligaRuf(s.gestuet.ruf, v.liga, LIGEN[v.liga].ruf[platz - 1] ?? 0);
  const amFesttag = s.wettbewerb.ergebnisse.filter((e) => e.festtag === v.festtag).reduce((x, e) => x + e.rufAenderung, 0);
  const rufAenderung = Math.max(0, ligaZuwachs.ruf - amFesttag);
  const rufSchonVergeben = ligaZuwachs.ruf > 0 && rufAenderung < ligaZuwachs.ruf;
  return {
    felder: {
      platzMittel, platz, teilnehmer: feld.length, rangliste: feld, rufAenderung,
      ...(ligaZuwachs.gedeckelt ? { rufGedeckelt: true } : {}), ...(rufSchonVergeben ? { rufAmFesttagVergeben: true } : {}),
    },
    preisgeld: v.preisgeld[platz - 1] ?? 0,
    erfahrungBonus: ERFAHRUNG.platzBonus[platz - 1] ?? (platz <= feld.length / 2 ? ERFAHRUNG.obereHaelfte : 0),
    kurz: `Platz ${platz} von ${feld.length} mit ${ergebnisText(v.disziplin, wert)}`,
    feld,
  };
}

/**
 * Wertung eines Ligakampfs (ADR 0033): Sieg, Unentschieden oder Niederlage nach Bändern, die Siegprämie (beim
 * Unentschieden ein Teil), Erfahrung mit Zuschlag nach Ausgang; kein Platz, kein Ruf (Ruf gibt die Ehrung am Jahresende).
 */
function ligaWertung(s: Spielstand, v: Veranstaltung, aus: ReturnType<typeof startErgebnis>): Wertung {
  if (!aus.gegner) throw new Spielfehler('keinKampf', `${v.id} hat keinen Gegner.`);
  const ausgang = ligaausgangAus(aus.gegner.baender);
  const g = gegnerSicht(s, v).kampfgegner;
  if (!g) throw new Spielfehler('keinKampf', `${v.id} hat keinen Gegner.`);
  const gegner = { name: g.name, gestuet: g.gestuet, art: g.art };
  return {
    felder: {
      teilnehmer: 2, rangliste: [], rufAenderung: 0,
      zweikampf: { gegnerErgebnis: aus.gegner.ergebnis, baender: aus.gegner.baender },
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
  const direkt = direktKennzeichen(v.disziplin);
  for (const x of feld) {
    if (x.eigen || !x.art) continue;
    neu[begegnungsSchluessel(x.gestuet, v.liga, v.disziplin)] = {
      gestuet: x.gestuet, liga: v.liga, disziplin: v.disziplin, woche, veranstaltungId: v.id, veranstaltung: v.name,
      drache: x.name, art: x.art, platz: platzVon(x), teilnehmer: feld.length, ergebnis: x.ergebnis, ...direkt, unserPlatz,
    };
  }
  return neu;
}

/**
 * Veranstaltung, in der ein Drache an einem Festtag in Liga und Disziplin starten würde: das Rennen seiner Rennklasse
 * (Flug- oder Bodenrennen), die Schau der offenen Klasse bzw. an Artklassen-Festtagen die Schau der Artklasse seiner
 * Art. `null` für Mischlinge an Artklassen-Festtagen (sie starten nur in der offenen Klasse) und für unbekannte
 * Drachen oder Festtage. Ob der Start erlaubt ist, sagt `pruefeStart`.
 */
export function veranstaltungFuer(stand: Spielstand, festtagId: string, liga: Liga, disziplin: Disziplin, drachenId: string): Veranstaltung | null {
  let f: Festtag;
  try {
    f = festtag(festtagId);
  } catch {
    return null;
  }
  const d = stand.drachen[drachenId];
  if (!d) return null;
  const ph = phaenotypVon(d);
  return f.veranstaltungen.find((v) => v.liga === liga && v.disziplin === disziplin && klassenGrund(d, v, ph) === null) ?? null;
}

// ---------------------------------------------------------------- Archiv der Ergebnisse

/**
 * Gekürzte Rangliste: Podest und eigene Drachen mit ihrem Platz; unverändert, wenn nichts wegfiele. `wertung` sagt,
 * wie sortiert ist (Einheit der Disziplin); ohne Angabe gilt „größer ist besser“ (alte Leistungszahl).
 */
export function archivierteRangliste(
  rangliste: readonly Platzierung[], wertung: { readonly disziplin: Disziplin; readonly direkt?: boolean } = { disziplin: 'schau' },
): readonly Platzierung[] {
  // Der Platz in der vollständigen Liste; Gleichstand teilt sich den Platz wie in `ranglistenZeilen`.
  const vor = ordnungFuer(wertung);
  const bleibt = rangliste.map((x) => ({ ...x, platz: x.platz ?? 1 + rangliste.filter((y) => vor(y, x) < 0).length }))
    .filter((x, i) => i < ERGEBNIS_ARCHIV.podest || x.eigen);
  return bleibt.length < rangliste.length ? bleibt : rangliste;
}

/**
 * Archiviert die Ranglisten aller Ergebnisse, die mindestens `ERGEBNIS_ARCHIV.nachWochen` alt sind (im Wochenablauf,
 * deterministisch). Liefert dieselbe Liste, wenn nichts zu tun ist.
 */
export function archiviereErgebnisse(ergebnisse: readonly StartErgebnis[], woche: number): readonly StartErgebnis[] {
  let geaendert = false;
  const neu = ergebnisse.map((e) => {
    if (woche - e.woche < ERGEBNIS_ARCHIV.nachWochen || !Array.isArray(e.rangliste)) return e;
    const rangliste = archivierteRangliste(e.rangliste, e);
    if (rangliste === e.rangliste) return e;
    geaendert = true;
    return { ...e, rangliste };
  });
  return geaendert ? neu : ergebnisse;
}

/** Wochenablauf: alte Ranglisten archivieren (`archiviereErgebnisse`). */
export function archiviereWettbewerb(stand: Spielstand): Spielstand {
  const ergebnisse = archiviereErgebnisse(stand.wettbewerb.ergebnisse, stand.woche);
  return ergebnisse === stand.wettbewerb.ergebnisse ? stand : { ...stand, wettbewerb: { ...stand.wettbewerb, ergebnisse } };
}

// ---------------------------------------------------------------- Ergebnis eines Starts

/**
 * Ergebnis eines Starts in der Einheit der Disziplin, seine Führungsgüte p und das Ergebnis bei mittlerer Führung
 * (für die Worte zum Drachen im Feld). `p` ist bekannt (Personal, Assistenzmodus, Schau, simulierte Spieler) oder
 * `ausfuehrung` bringt das Ergebnis des Minispiels (Rennzeit, Punkte), das der Kern prüft.
 */
function startErgebnis(
  v: Veranstaltung, start: Start, bed: ReturnType<typeof bedingungenDesStarts>, p: number | null, ausfuehrung: Ausfuehrung | null,
  zufall: Zufall,
): {
  readonly ergebnis: number; readonly p: number; readonly mittel: number;
  /** Nur im Kampf: Ergebnis des Losgegners (aus diesem Kampf und bei mittlerer Führung) und der Rückstand in Bändern. */
  readonly gegner?: { readonly ergebnis: number; readonly mittel: number; readonly rueckstand: number; readonly baender: { readonly eigen: number; readonly gegner: number } };
} {
  const a = bed.aufgabe;
  switch (a.disziplin) {
    case 'schau': {
      if (p === null) throw new Spielfehler('falscheWertung', 'Die Schau wertet die Vorführung, keine Zeit und keine Punkte.');
      const k = start.korridor ?? bed.korridor!;
      return { ergebnis: ergebnisImKorridor(k, p, start.basiswert, zufall), p, mittel: runde(imKorridor(k, ASSISTENZ_P)) };
    }
    case 'rennen': {
      const bezug = alsLeistung('rennen', a.bezug);
      const mittel = ergebnisBeiP('rennen', bezug, ASSISTENZ_P);
      if (p !== null) return { ergebnis: ergebnisBeiP('rennen', bezug, p), p, mittel };
      const r = direktesErgebnis(a, ausfuehrung);
      return { ergebnis: r.ergebnis, p: r.p, mittel };
    }
    case 'zielschiessen': {
      const bezug = alsLeistung('zielschiessen', a.bezug);
      const mittel = ergebnisBeiP('zielschiessen', bezug, ASSISTENZ_P);
      if (p !== null) return { ergebnis: ergebnisBeiP('zielschiessen', bezug, p), p, mittel };
      const r = direktesErgebnis(a, ausfuehrung);
      return { ergebnis: r.ergebnis, p: r.p, mittel };
    }
    case 'kampf': {
      // Personal und Assistenzmodus kämpfen mit einem simulierten Piloten ihrer Führungsgüte; der Spieler mit seinen Kommandos.
      const mittel = kampfBeiP(a, ASSISTENZ_P);
      if (p !== null) {
        const k = kampfBeiP(a, p);
        return { ergebnis: k.eigen, p, mittel: mittel.eigen, gegner: { ergebnis: k.gegner, mittel: mittel.gegner, rueckstand: k.rueckstand, baender: k.baender } };
      }
      const r = kampfAusZuegen(a, ausfuehrung);
      return { ergebnis: r.ergebnis, p: r.p, mittel: mittel.eigen, gegner: { ergebnis: r.gegner, mittel: mittel.gegner, rueckstand: r.rueckstand, baender: r.baender } };
    }
    default: return a satisfies never;
  }
}
