/**
 * Ablauf der Wettbewerbe (wettbewerbe.md, ADR 0011, 0013, 0014): Nennung, Führung, Auswertung, Ruf aus den Ligen und
 * das Archiv der Ergebnisse. Die Rechnungen (Basiswert, Korridor, Gegnerfeld) stehen in `wettbewerb-wertung.ts`, die
 * Anzeige (Startaussicht, Anschlagbrett, Pokale) in `wettbewerb-anzeige.ts`.
 *
 * Ablauf für die App:
 *   1. `anschlagbrett(stand)` bzw. `festtagInWoche(stand.woche)` – was steht an, wer ist schon genannt?
 *      `startaussicht(stand, veranstaltungId, drachenId)` – Einschätzung und Gegner vor der Nennung
 *   2. `bereiteStartVor(stand, veranstaltungId, drachenId, { fuehrung })` – Nennung, Startgebühr, alles fürs Minispiel.
 *      Je Festtag führt der Züchter höchstens einen Start selbst, alle übrigen das Personal.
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
  ARTIKEL, ASSISTENZ_P, DISZIPLIN, DISZIPLIN_NAMEN, ERGEBNIS_ARCHIV, LIGA_REIHENFOLGE, LIGEN, NENNUNGSLIMIT, RENNKLASSEN,
  SELBST_GEFUEHRT_JE_FESTTAG,
} from './daten/wettbewerb.ts';
import { bindungsZuwachs, bindungsstufe, deckeZufaelligAuf, erfahrungsZuwachs, mitBindung, mitLebensbuch } from './drachenleben.ts';
import { type Festtag, type Veranstaltung, artklasse, festtag, ligaImDativ, mitFesttag, veranstaltung } from './festtage.ts';
import {
  JAHRESZEIT_NAMEN, aussehenVon, eigenerDrache, hauptart, kalender, lebensphase, rennklasseVon, mitDrache, neueId, phaenotypVon,
  zufallsstrom,
} from './grundlagen.ts';
import { ABSENDER, schreibeBrief } from './post.ts';
import { schreibeBindungsmomente } from './bindungsmomente.ts';
import {
  type Begegnung, type Bindungsstufe, type Brief, type Disziplin, type Drache, type Fuehrung, type Gegner, type Korridor, type Liga,
  type Personal, type Platzierung, type Spielstand, Spielfehler, type Start, type StartErgebnis, type Stimmung,
} from './typen.ts';
import {
  type KorridorEinfluss, basiswert, coachP, ergebnisImKorridor, erwartungP, gegnerfeld, korridorEinfluesse, korridorFuer,
} from './wettbewerb-wertung.ts';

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
  readonly name: string;
  readonly gestuet: string;
  readonly art: ArtId;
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

function zahlText(x: number): string {
  return x.toFixed(1).replace('.', ',');
}

/** Kurztext einer Begegnung für das Anschlagbrett. */
export function begegnungsText(b: Begegnung): string {
  const k = kalender(b.woche);
  return `${JAHRESZEIT_NAMEN[k.jahreszeit]}, Jahr ${k.jahr}: ${b.drache} auf Platz ${b.platz} von ${b.teilnehmer} mit ${zahlText(b.ergebnis)}, wir auf Platz ${b.unserPlatz}`;
}

export function gegnerAnzeigen(stand: Spielstand, v: Veranstaltung, gegner: readonly Gegner[]): GegnerAnzeige[] {
  return gegner.map((g) => {
    const bekannt = letzteBegegnung(stand, g.gestuet, v.liga, v.disziplin);
    return { name: g.name, gestuet: g.gestuet, art: g.art, bekannt, bekanntText: bekannt ? begegnungsText(bekannt) : null };
  });
}

// ---------------------------------------------------------------- Nennungen je Festtag

export interface Nennung {
  readonly startId: string;
  readonly drachenId: string;
  readonly veranstaltungId: string;
  readonly fuehrung: Fuehrung;
  readonly gewertet: boolean;
}

export interface Nennungen {
  readonly festtag: string;
  readonly starts: readonly Nennung[];
  /** Noch freie Nennungen an diesem Festtag. */
  readonly frei: number;
  /** Drache, den der Züchter an diesem Festtag selbst führt (oder `null`). */
  readonly selbstGefuehrt: string | null;
}

/** Eigene Starts eines Festtags (offen und gewertet). */
export function nennungen(stand: Spielstand, festtagId: string): Nennungen {
  const starts: Nennung[] = [
    ...stand.wettbewerb.ergebnisse.filter((e) => e.festtag === festtagId)
      .map((e) => ({ startId: e.startId, drachenId: e.drachenId, veranstaltungId: e.veranstaltungId, fuehrung: e.fuehrung, gewertet: true })),
    ...stand.wettbewerb.offeneStarts.filter((s) => s.festtag === festtagId)
      .map((s) => ({ startId: s.id, drachenId: s.drachenId, veranstaltungId: s.veranstaltungId, fuehrung: s.fuehrung, gewertet: false })),
  ];
  return {
    festtag: festtagId, starts, frei: Math.max(0, NENNUNGSLIMIT - starts.length),
    selbstGefuehrt: starts.find((s) => s.fuehrung === 'selbst')?.drachenId ?? null,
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
  if (f.woche !== stand.woche || nennungen(stand, festtagId).frei <= 0) return false;
  return Object.values(stand.drachen).some((d) => d.status === 'stall' && f.veranstaltungen.some((v) => pruefeStart(stand, v.id, d.id) === null));
}

/** Selbst geführter Start dieses Festtags, der noch auf das Minispiel wartet (Start-ID), sonst `null`. */
export function offenerSelbstStart(stand: Spielstand, festtagId: string): string | null {
  return stand.wettbewerb.offeneStarts.find((x) => x.festtag === festtagId && x.fuehrung === 'selbst')?.id ?? null;
}

/**
 * Ist am Festtag alles entschieden? Ja, wenn kein weiterer eigener Drache mehr nennbar ist (oder alle Nennungen
 * vergeben sind) und kein selbst geführter Start mehr auf das Minispiel wartet. Starts, die das Personal führt, trägt
 * das Spiel am Wochenende selbst aus.
 */
export function festtagErledigt(stand: Spielstand, festtagId: string): boolean {
  return !festtagNennbar(stand, festtagId) && offenerSelbstStart(stand, festtagId) === null;
}

/** Kann der Züchter an diesem Festtag (noch) einen Start selbst führen? Grund oder `null`. `ausser`: Start-ID, die nicht zählt. */
export function pruefeSelbstFuehren(stand: Spielstand, festtagId: string, ausser?: string): string | null {
  const selbst = nennungen(stand, festtagId).starts.filter((s) => s.fuehrung === 'selbst' && s.startId !== ausser);
  if (selbst.length < SELBST_GEFUEHRT_JE_FESTTAG) return null;
  const name = stand.drachen[selbst[0]!.drachenId]?.rufname ?? selbst[0]!.drachenId;
  return `Du führst heute schon ${name} selbst.`;
}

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
  readonly korridor: Korridor;
  /** Was die Korridor-Obergrenze verschiebt (Bindung, Eigenheiten). */
  readonly einfluesse: readonly KorridorEinfluss[];
  /** Die Gegner, wie man sie sieht (keine Zahlen außer aus früheren Begegnungen). */
  readonly gegner: readonly GegnerAnzeige[];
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
  if (v.woche !== stand.woche) return 'Dieser Wettbewerb ist nicht in dieser Woche.';
  const phase = lebensphase(d, stand.woche);
  if (phase !== 'halbstarker' && phase !== 'adult' && phase !== 'alt') return `${d.rufname} ist noch zu jung zum Starten.`;
  if (stand.gestuet.ruf < v.rufMindestens) return zugangsGrund(v);
  const klasse = klassenGrund(d, v);
  if (klasse) return klasse;
  const n = nennungen(stand, v.festtag);
  if (n.starts.some((s) => s.drachenId === drachenId)) return `${d.rufname} ist heute schon genannt.`;
  if (n.frei <= 0) return `Alle ${NENNUNGSLIMIT} Nennungen sind vergeben.`;
  if (stand.gestuet.geld < v.startgebuehr && !LIGEN[v.liga].nenngeldStunden) return 'Nicht genug Geld für die Startgebühr.';
  return null;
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
  const selbstGrund = pruefeSelbstFuehren(stand, v.festtag);
  const fuehrung: Fuehrung = optionen.fuehrung ?? (selbstGrund ? 'personal' : 'selbst');
  if (fuehrung === 'selbst' && selbstGrund) throw new Spielfehler('selbstGefuehrtVergeben', selbstGrund);
  const d = eigenerDrache(stand, drachenId);
  const ph = phaenotypVon(d);
  const b = basiswert(d, v, stand.woche, ph);
  const einfluesse = korridorEinfluesse(stand, d, v);
  const k = korridorFuer(stand, d, v, b.basiswert);
  const neu = neueId(stand, 'S');
  const gestundet = gestundeteGebuehr(stand, v);
  const start: Start = {
    id: neu.id, veranstaltungId: v.id, drachenId, woche: stand.woche, basiswert: b.basiswert, korridor: k, fuehrung, festtag: v.festtag,
    ...(gestundet > 0 ? { gestundet } : {}),
  };
  const naechster: Spielstand = {
    ...neu.stand,
    gestuet: { ...neu.stand.gestuet, geld: neu.stand.gestuet.geld - v.startgebuehr + gestundet },
    wettbewerb: { ...neu.stand.wettbewerb, offeneStarts: [...neu.stand.wettbewerb.offeneStarts, start] },
  };
  return {
    stand: naechster,
    vorbereitung: {
      start, veranstaltung: v, drache: vorbereitungsDrache(d, stand.woche, v.disziplin, ph), werte: b.werte,
      basiswert: b.basiswert, korridor: k, einfluesse, gegner: gegnerAnzeigen(stand, v, gegnerfeld(stand.zufall.seed, v)),
      fuehrung, personal: personalFuer(stand, v.disziplin),
      assistenzmodus: fuehrung === 'selbst' && stand.einstellungen.assistenzmodus, gemessen: startzahlenSichtbar(stand),
    },
  };
}

/** Prüft, ob ein offener Start auf `fuehrung` umgestellt werden kann; Grund oder `null`. */
export function pruefeFuehrung(stand: Spielstand, startId: string, fuehrung: Fuehrung): string | null {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) return 'Dieser Start ist nicht mehr offen.';
  if (fuehrung === 'selbst') return pruefeSelbstFuehren(stand, start.festtag, startId);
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
  const v = veranstaltung(start.veranstaltungId);
  const d = eigenerDrache(stand, start.drachenId);
  const ph = phaenotypVon(d);
  const andere: Spielstand = {
    ...stand,
    wettbewerb: { ...stand.wettbewerb, offeneStarts: stand.wettbewerb.offeneStarts.filter((x) => x.id !== startId) },
  };
  return {
    start, veranstaltung: v, drache: vorbereitungsDrache(d, start.woche, v.disziplin, ph), werte: basiswert(d, v, start.woche, ph).werte,
    basiswert: start.basiswert, korridor: start.korridor, einfluesse: korridorEinfluesse(andere, d, v),
    gegner: gegnerAnzeigen(stand, v, gegnerfeld(stand.zufall.seed, v)), fuehrung: start.fuehrung, personal: personalFuer(stand, v.disziplin),
    assistenzmodus: start.fuehrung === 'selbst' && stand.einstellungen.assistenzmodus, gemessen: startzahlenSichtbar(stand),
  };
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
  for (const e of stand.wettbewerb.ergebnisse) if (e.platz <= 3) deckel = Math.max(deckel, LIGEN[e.liga].rufBis);
  return Math.min(deckel, RUF.zuchtHoechstens);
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

/** Meistertitel einer Liga und Disziplin, z. B. „Dorfmeister Schau“. */
export function meistertitel(liga: Liga, disziplin: Disziplin): string {
  return `${LIGEN[liga].meister} ${DISZIPLIN_NAMEN[disziplin]}`;
}

/**
 * Wertet einen vorbereiteten Start aus. `p` (0–1) kommt aus dem Minispiel und ist nur beim selbst geführten
 * Start erlaubt; mit `'coach'` führt das Personal (der beste Coach der Disziplin, sonst der Stallbursche).
 * Im Assistenzmodus gilt beim selbst geführten Start p = 0,5. Nur der selbst geführte Start stärkt die Bindung.
 */
export function werteStartAus(
  stand: Spielstand, startId: string, p: number | 'coach',
): { stand: Spielstand; ergebnis: StartErgebnis; bindungsmomente: Brief[] } {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) throw new Spielfehler('unbekannterStart', `Start ${startId} ist nicht offen.`);
  const v = veranstaltung(start.veranstaltungId);
  if (p !== 'coach' && start.fuehrung !== 'selbst') {
    const name = stand.drachen[start.drachenId]?.rufname ?? start.drachenId;
    throw new Spielfehler('personalFuehrt', `${name} wird vom Personal geführt.`);
  }
  const strom = zufallsstrom(stand);
  let s = strom.stand;
  const zufall = strom.zufall;

  let pWert: number;
  let quelleP: StartErgebnis['quelleP'];
  if (p === 'coach') {
    const coach = besterCoach(s, v.disziplin);
    if (!coach) throw new Spielfehler('keinCoach', 'Für diese Disziplin ist niemand angestellt.');
    pWert = coachP(coach.stufe, zufall);
    quelleP = 'coach';
  } else if (s.einstellungen.assistenzmodus) {
    pWert = ASSISTENZ_P;
    quelleP = 'assistenz';
  } else {
    if (!(p >= 0 && p <= 1)) throw new Spielfehler('ungueltigesP', 'p muss zwischen 0 und 1 liegen.');
    pWert = p;
    quelleP = 'spieler';
  }
  const fuehrung: Fuehrung = quelleP === 'coach' ? 'personal' : 'selbst';

  const d = s.drachen[start.drachenId]!;
  const wert = ergebnisImKorridor(start.korridor, pWert, start.basiswert, zufall);
  const eigeneFrueher = s.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id);
  const art = (x: Drache) => hauptart(x.artanteile) ?? undefined;
  const feld: Platzierung[] = [
    ...gegnerfeld(s.zufall.seed, v).map((g) => ({ name: g.name, gestuet: g.gestuet, ergebnis: g.ergebnis, eigen: false, art: g.art, ...(g.gast ? { gast: true } : {}) })),
    ...eigeneFrueher.map((e) => {
      const x = s.drachen[e.drachenId];
      return { name: x?.name ?? e.drachenId, gestuet: s.gestuet.name, ergebnis: e.ergebnis, eigen: true, drachenId: e.drachenId, ...(x && art(x) ? { art: art(x) } : {}) };
    }),
    { name: d.name, gestuet: s.gestuet.name, ergebnis: wert, eigen: true, drachenId: d.id, ...(art(d) ? { art: art(d) } : {}) },
  ].sort((a, b) => b.ergebnis - a.ergebnis);
  const platz = 1 + feld.filter((x) => x.ergebnis > wert).length;
  const preisgeld = v.preisgeld[platz - 1] ?? 0;
  const einbehalten = start.gestundet ?? 0;
  // Ruf: unter dem Deckel der Liga, und je Festtag nur für den besten eigenen Platz (was dort schon vergeben ist, zählt).
  const ligaZuwachs = ligaRuf(s.gestuet.ruf, v.liga, LIGEN[v.liga].ruf[platz - 1] ?? 0);
  const amFesttag = s.wettbewerb.ergebnisse.filter((e) => e.festtag === v.festtag).reduce((x, e) => x + e.rufAenderung, 0);
  const rufAenderung = Math.max(0, ligaZuwachs.ruf - amFesttag);
  const rufSchonVergeben = ligaZuwachs.ruf > 0 && rufAenderung < ligaZuwachs.ruf;

  // Erfahrung, Bindung (nur selbst geführt), Lebensbuch, Titel.
  const vorher = d.erfahrung[v.disziplin];
  const platzBonus = ERFAHRUNG.platzBonus[platz - 1] ?? (platz <= feld.length / 2 ? ERFAHRUNG.obereHaelfte : 0);
  const erfahrung = erfahrungsZuwachs(vorher, ERFAHRUNG.jeStart + platzBonus);
  const ergebnis: StartErgebnis = {
    startId, veranstaltungId: v.id, veranstaltung: v.name, liga: v.liga, disziplin: v.disziplin, festtag: v.festtag,
    meisterschaft: v.meisterschaft, fuehrung, drachenId: d.id, woche: start.woche, p: pWert, quelleP, ergebnis: wert,
    platz, teilnehmer: feld.length, rangliste: feld, preisgeld, rufAenderung, erfahrung,
    ...(einbehalten > 0 ? { einbehalten } : {}), ...(ligaZuwachs.gedeckelt ? { rufGedeckelt: true } : {}),
    ...(rufSchonVergeben ? { rufAmFesttagVergeben: true } : {}),
  };
  const jahr = kalender(v.woche).jahr;
  let x: Drache = { ...d, erfahrung: { ...d.erfahrung, [v.disziplin]: Math.min(ERFAHRUNG.max, vorher + erfahrung) } };
  const bisher = s.wettbewerb.ergebnisse.filter((e) => e.drachenId === d.id);
  if (bisher.length === 0) x = mitLebensbuch(x, { woche: s.woche, art: 'ersterStart', text: `Erster Start: ${v.name}, Platz ${platz} von ${feld.length}.`, bezug: v.id });
  const meister = v.meisterschaft && platz === 1 ? `${meistertitel(v.liga, v.disziplin)}, Jahr ${jahr}` : null;
  if (platz === 1) {
    x = mitLebensbuch({ ...x, titel: [...x.titel, `Sieger ${v.name}, Jahr ${jahr}`] }, { woche: s.woche, art: 'sieg', text: `Sieg: ${v.name}.`, bezug: v.id });
    if (meister) x = mitLebensbuch({ ...x, titel: [...x.titel, meister] }, { woche: s.woche, art: 'titel', text: `Titel: ${meister}.`, bezug: v.id });
    const siege = bisher.filter((e) => e.platz === 1 && e.disziplin === v.disziplin).length + 1;
    const champion = `Champion ${DISZIPLIN_NAMEN[v.disziplin]}`;
    if (siege >= CHAMPION_SIEGE && !x.titel.includes(champion)) {
      x = mitLebensbuch({ ...x, titel: [...x.titel, champion] }, { woche: s.woche, art: 'titel', text: `Titel: ${champion} nach ${siege} Siegen.` });
    }
  }
  if (quelleP !== 'coach') x = mitBindung(x, x.bindung + bindungsZuwachs(x, lebensphase(x, s.woche), BINDUNG.startSelbst), s.woche).drache;
  // Beim Start zeigt sich manchmal eine beteiligte, noch unbekannte Eigenheit (z. B. Lampenfieber).
  const ohneDiesen: Spielstand = { ...s, wettbewerb: { ...s.wettbewerb, offeneStarts: s.wettbewerb.offeneStarts.filter((o) => o.id !== startId) } };
  const beteiligt = new Set(korridorEinfluesse(ohneDiesen, d, v).map((e) => e.eigenheit).filter((e) => e !== undefined));
  x = deckeZufaelligAuf(x, zufall, ZUWENDUNG.wettbewerbBeobachtung, s.woche, 'beobachtung', (w) => w.art === 'eigenheit' && beteiligt.has(w.id)).drache;
  s = mitDrache(s, x);
  // Ein selbst geführter Start kann einen Bindungsmoment auslösen (Brief; die App zeigt ihn als Fenster).
  const momente = schreibeBindungsmomente(s);
  s = momente.stand;
  s = {
    ...s,
    gestuet: {
      ...s.gestuet,
      geld: s.gestuet.geld + preisgeld - einbehalten,
      ruf: Math.min(100, Math.max(0, s.gestuet.ruf + rufAenderung)),
    },
    wettbewerb: {
      ...s.wettbewerb,
      offeneStarts: s.wettbewerb.offeneStarts.filter((o) => o.id !== startId),
      ergebnisse: [...s.wettbewerb.ergebnisse, ergebnis],
      begegnungen: merkeBegegnungen(s.wettbewerb.begegnungen, v, feld, start.woche),
    },
  };
  if (platz === 1) {
    const fest = festtag(v.festtag).name;
    const folgen = [
      ...(preisgeld > 0 ? [`Preisgeld ${preisgeld} Gold`] : []),
      ...(einbehalten > 0 ? [`Davon ${einbehalten} Gold für das angeschriebene Nenngeld`] : []),
      ...(rufAenderung > 0 ? [`Ruf +${rufAenderung}`] : ligaZuwachs.gedeckelt ? [rufDeckelFolge(v.liga)] : rufSchonVergeben ? [RUF_JE_FESTTAG_TEXT] : []),
    ];
    s = schreibeBrief(s, {
      art: 'urkunde', absender: `${ABSENDER.festkomitee} ${v.name}`, betreff: `Siegerurkunde für ${d.rufname}`,
      drachenId: d.id, veranstaltungId: v.id,
      text: `Hiermit wird beurkundet: ${d.name} gewinnt ${ARTIKEL[DISZIPLIN[v.disziplin].genus].nominativ} ${LIGEN[v.liga][v.disziplin]} `
        + `${mitFesttag('bei', fest)}, Jahr ${jahr}.`
        + (feld.length > 2 ? ` ${feld.length - 1} Drachen hatten das Nachsehen.` : feld.length === 2 ? ' Ein Drache hatte das Nachsehen.' : '')
        + (meister ? ` ${d.rufname} trägt fortan den Titel „${meister}“.` : '')
        + '\n\nDas Festkomitee gratuliert Ihnen herzlich.',
      ...(folgen.length > 0 ? { folgen } : {}),
    });
  }
  return { stand: s, ergebnis, bindungsmomente: momente.briefe };
}

/** Merkt sich je Rivalen-Gestüt die Begegnung bei dieser Veranstaltung (Platz in der vollständigen Rangliste). */
function merkeBegegnungen(
  vorher: Readonly<Record<string, Begegnung>>, v: Veranstaltung, feld: readonly Platzierung[], woche: number,
): Record<string, Begegnung> {
  const neu: Record<string, Begegnung> = { ...vorher };
  const unserPlatz = 1 + feld.findIndex((x) => x.eigen);
  feld.forEach((x, i) => {
    if (x.eigen || !x.art) return;
    neu[begegnungsSchluessel(x.gestuet, v.liga, v.disziplin)] = {
      gestuet: x.gestuet, liga: v.liga, disziplin: v.disziplin, woche, veranstaltungId: v.id, veranstaltung: v.name,
      drache: x.name, art: x.art, platz: i + 1, teilnehmer: feld.length, ergebnis: x.ergebnis, unserPlatz,
    };
  });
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

/** Gekürzte Rangliste: Podest und eigene Drachen mit ihrem Platz; unverändert, wenn nichts wegfiele. */
export function archivierteRangliste(rangliste: readonly Platzierung[]): readonly Platzierung[] {
  const bleibt = rangliste.map((x, i) => ({ ...x, platz: x.platz ?? i + 1 })).filter((x, i) => i < ERGEBNIS_ARCHIV.podest || x.eigen);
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
    const rangliste = archivierteRangliste(e.rangliste);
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
