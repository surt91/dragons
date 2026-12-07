/**
 * Trainingsplatz (ADR 0022): je Disziplin eine Anlage in zwei Stufen, Übungsläufe an einer gebauten Anlage und
 * Lehraufträge der Coaches.
 *
 * - **Anlagen** sind Gebäude (`GEBAEUDE`, Stufe 0 = nicht gebaut). Welche zu welcher Disziplin gehört, steht in
 *   `ANLAGE_DER_DISZIPLIN`. Stufe 1 beschleunigt das Plantraining der Disziplin (`anlagenTrainingsFaktor`, im
 *   Wochenlauf), Stufe 2 beschleunigt es stärker (ADR 0037) und erlaubt Lehraufträge für ihre Meistertechnik.
 * - **Übungslauf:** reine Abfrage. Sie liefert für einen Drachen und eine Strecke, Bahn bzw. einen Übungskampf die Aufgabe des Minispiels
 *   mit seinem Bezug, ohne Gegnerfeld (im Übungskampf gegen einen zweiten eigenen Drachen), ohne Start und ohne Änderung am Stand – kein Lohn, kein verbrauchter Tag, keine
 *   Erfahrung, keine Bindung (das hält ADR 0014 ein: Minispiele mit Folgen bleiben die seltenen Höhepunkte).
 * - **Lehrauftrag:** Ein Coach der Disziplin lehrt einem Drachen nebenher eine Meistertechnik, einen Drachen zur Zeit,
 *   `LEHRAUFTRAG.wochen` Wochen lang. Der Auftrag belegt beim Drachen einen der vier Technikplätze. Er endet ohne
 *   Technik, wenn der Coach entlassen wird (der Auftrag hängt am Coach) oder der Drache den Stall verlässt (Verkauf,
 *   Vermittlung, Ruhestand, Abschied); das meldet der Wochenlauf.
 */
import { ANLAGE_DER_DISZIPLIN, GEBAEUDE, PERSONAL_ENTWICKLUNG } from './daten/wirtschaft.ts';
import { DISZIPLIN_NAMEN, RENNKLASSE_REIHENFOLGE, RENNKLASSEN, STRECKENPROFILE, ZIELBAHN_REIHENFOLGE } from './daten/wettbewerb.ts';
import { SPIEL_ARTEN, type SpielArt } from './daten/arten.ts';
import type { KampfZug } from './minispiele/kampf.ts';
import { stellwerte } from './stellwerte.ts';
import { LEHRAUFTRAG, TECHNIK, TECHNIKEN, type TechnikDef } from './daten/zuwendung.ts';
import { lehrauftragFuer, technikLernGrund, wirkungText } from './besondere-tage.ts';
import { mitLebensbuch } from './drachenleben.ts';
import { mitPersonalErfahrung, personalAbwesend } from './gestuet.ts';
import type { Veranstaltung } from './festtage.ts';
import {
  anlagenStufe, anlagenTrainingsFaktor, darfInRennklasse, fuelleText, gebaeudeStufe, idNummer, istEigen, lebensphase, mitDrache, phaenotypVon, rennklasseVon, stallDrachen,
} from './grundlagen.ts';
import {
  type KorridorEinfluss, type Minispielaufgabe, direktesErgebnis, kampfAusZuegen, korridorEinfluesse, schauErgebnis, startbedingungen,
} from './wettbewerb-wertung.ts';
import {
  ANLAGEN, type AnlageId, DISZIPLINEN, type Disziplin, type Drache, type Ereignis, type Kampfart, type Korridor, type Personal, type Rennklasse,
  type Spielstand, Spielfehler, type Streckenprofil, type TrainingsWahl, type Zielbahn,
} from './typen.ts';
import { einsatzGrund } from './unterwegs.ts';
import { anlagenGrund, istRuhewoche, trainingsDisziplin, trainingsFaktor } from './aufzucht.ts';
import { besterCoach } from './wettbewerb.ts';
import { eigenheitErschoepfungsFaktor } from './zuwendung.ts';

// ---------------------------------------------------------------- Anlagen

/** Disziplinen, die an einer Anlage trainieren (der Flugparcours dient Flug- und Bodenrennen). */
export function disziplinenDerAnlage(anlage: AnlageId): Disziplin[] {
  return DISZIPLINEN.filter((d) => ANLAGE_DER_DISZIPLIN[d] === anlage);
}

/** Meistertechniken, die an einer Anlage gelehrt werden (je Disziplin bzw. Rennklasse eine). */
export function meistertechnikenDerAnlage(anlage: AnlageId): TechnikDef[] {
  const disziplinen = disziplinenDerAnlage(anlage);
  return Object.values(TECHNIKEN).filter((t) => t.lernweg.weg === 'lehrauftrag' && disziplinen.includes(t.anwendung.disziplin));
}

export interface AnlagenInfo {
  readonly anlage: AnlageId;
  readonly name: string;
  readonly disziplinen: readonly Disziplin[];
  /** 0: nicht gebaut. */
  readonly stufe: number;
  readonly hoechsteStufe: number;
  /** Faktor auf das Plantraining der Disziplinen (1 ohne Anlage). */
  readonly trainingsFaktor: number;
  /** Ab dieser Stufe lehrt ein Coach hier Meistertechniken. */
  readonly meisterAbStufe: number;
  readonly meistertechniken: readonly { readonly id: string; readonly name: string; readonly wirkungText: string }[];
  /** Coaches dieser Disziplinen (ohne den Stallburschen): Sie stehen an der Anlage und lehren. */
  readonly coaches: readonly Personal[];
}

export interface Trainingsplatz {
  /** Der Trainingsplatz erscheint auf der Übersicht erst mit der ersten gebauten Anlage. */
  readonly sichtbar: boolean;
  readonly anlagen: readonly AnlagenInfo[];
}

/** Der Trainingsplatz mit allen Anlagen (gebaut oder nicht) – für Raum, Übersicht und Bautisch. */
export function trainingsplatz(stand: Spielstand): Trainingsplatz {
  const anlagen = ANLAGEN.map((anlage): AnlagenInfo => {
    const disziplinen = disziplinenDerAnlage(anlage);
    const meister = meistertechnikenDerAnlage(anlage);
    return {
      anlage, name: GEBAEUDE[anlage].name, disziplinen, stufe: gebaeudeStufe(stand, anlage), hoechsteStufe: GEBAEUDE[anlage].stufen.length,
      trainingsFaktor: disziplinen[0] ? anlagenTrainingsFaktor(stand, disziplinen[0]) : 1,
      meisterAbStufe: meister.length > 0 ? Math.min(...meister.map(meisterStufe)) : 0,
      meistertechniken: meister.map((t) => ({ id: t.id, name: t.name, wirkungText: wirkungText(t) ?? '' })),
      coaches: stand.personal.filter((p) => p.rolle === 'coach' && !personalAbwesend(stand, p) && p.disziplin !== undefined && p.disziplin !== 'alle' && disziplinen.includes(p.disziplin)),
    };
  });
  return { sichtbar: anlagen.some((a) => a.stufe > 0), anlagen };
}

/** Anlagenstufe, ab der eine Technik gelehrt wird (Kampftechniken aus besonderen Tagen: 0). */
function meisterStufe(def: TechnikDef): number {
  const l = def.lernweg;
  switch (l.weg) {
    case 'uebung': return 0;
    case 'lehrauftrag': return l.anlagenstufe;
    default: return l satisfies never;
  }
}

/** Name der Anlage in einer Stufe, z. B. „Großer Flugparcours“. */
function anlagenName(anlage: AnlageId, stufe: number): string {
  return GEBAEUDE[anlage].stufen[Math.max(1, stufe) - 1]?.name ?? GEBAEUDE[anlage].name;
}

// ---------------------------------------------------------------- Training nach Plan

/**
 * Wie ein Drache diese Woche trainiert (Spieltest 10, Punkt 7). Das Training läuft im Wochenlauf (`entwickleDrache`):
 * Die Disziplin wählt der Spieler am Drachen (`Drache.training`, ADR 0039), das Personal trainiert ihn jede Woche darin.
 * Ein Coach der Disziplin, eine Anlage, Eigenheiten, Mentoren und die Talentspäherin beschleunigen es; nötig ist keines.
 */
export interface TrainingsZeile {
  readonly drachenId: string;
  /** Disziplin, die er trainieren soll; `null` ohne Training. */
  readonly disziplin: Disziplin | null;
  /** Die Wahl des Spielers (ADR 0039). */
  readonly wahl: TrainingsWahl;
  /** Wer trainiert: der beste Coach der Disziplin (auch der Stallbursche); `null` ohne Coach. */
  readonly coach: string | null;
  /** Gebaute Anlage der Disziplin mit ihrem Namen in der Stufe; `null` ohne Anlage. */
  readonly anlage: string | null;
  /** Jungdrachen und alte Drachen lernen halb so schnell (`trainingsFaktor`). */
  readonly langsam: boolean;
  /** Warum der Drache diese Woche nicht trainiert; `null`, wenn er trainiert. */
  readonly grund: string | null;
}

/** Training nach Plan je Drache im Stall (ohne Ruheständler), in der Reihenfolge des Stalls. */
export function trainingsstand(stand: Spielstand): TrainingsZeile[] {
  return stallDrachen(stand).sort((a, b) => idNummer(a.id) - idNummer(b.id)).map((d): TrainingsZeile => {
    const phase = lebensphase(d, stand.woche);
    const disziplin = trainingsDisziplin(d);
    const stufe = disziplin ? anlagenStufe(stand, disziplin) : 0;
    return {
      drachenId: d.id, disziplin, wahl: d.training,
      coach: disziplin ? besterCoach(stand, disziplin)?.name ?? null : null,
      anlage: disziplin && stufe > 0 ? anlagenName(ANLAGE_DER_DISZIPLIN[disziplin], stufe) : null,
      langsam: trainingsFaktor(phase) > 0 && trainingsFaktor(phase) < 1,
      grund: trainingsGrund(stand, d, phase, disziplin),
    };
  });
}

/** Warum ein Drache diese Woche nicht nach Plan trainiert (in der Reihenfolge des Wochenlaufs); sonst `null`. */
function trainingsGrund(stand: Spielstand, d: Drache, phase: ReturnType<typeof lebensphase>, disziplin: Disziplin | null): string | null {
  if (disziplin === null) return 'Kein Training gewählt.';
  const anlage = anlagenGrund(stand, disziplin);
  if (anlage) return anlage;
  const einsatz = einsatzGrund(stand, d.id);
  if (einsatz) return einsatz;
  if (trainingsFaktor(phase) === 0) return 'Noch zu jung für Training.';
  if (istRuhewoche(d.erschoepfung, eigenheitErschoepfungsFaktor(d))) return 'Ruhewoche zur Erholung.';
  return null;
}

// ---------------------------------------------------------------- Übungslauf

/** Wer den Gegner im Übungskampf führt (Entscheidung 2026-11-25): KI-Coach oder ein zweiter Mensch am selben Rechner. */
export const GEGNER_FUEHRUNGEN = ['ki', 'selbst'] as const;
export type GegnerFuehrung = (typeof GEGNER_FUEHRUNGEN)[number];

export const GEGNER_FUEHRUNG_NAMEN = {
  ki: 'KI-Coach',
  selbst: 'Selbst führen (2 Spieler)',
} as const satisfies Readonly<Record<GegnerFuehrung, string>>;

/**
 * Was geübt wird: Schau (gegen den Standard der eigenen Art bzw. den bestpassenden), ein Rennen auf einer Strecke (in einer Rennklasse, die der Drache laufen darf;
 * ohne Angabe seine eigene, ADR 0044), ein Zielschießen auf einer Bahn oder ein
 * Übungskampf gegen einen anderen eigenen Drachen (`gegnerId`, Spieltest 2, Nr. 29; `null`, solange
 * keiner gewählt ist). Ohne Lohn und ohne Blessur.
 */
export type Uebungsziel =
  | { readonly disziplin: 'schau' }
  | { readonly disziplin: 'rennen'; readonly strecke: Streckenprofil; readonly rennklasse?: Rennklasse }
  | { readonly disziplin: 'zielschiessen'; readonly zielbahn: Zielbahn }
  | {
    readonly disziplin: 'kampf';
    readonly art?: Kampfart;
    readonly gegnerId: string | null;
    readonly fuehrung?: GegnerFuehrung;
  };

/** Was man in einer Disziplin üben kann: die Schau, jede Strecke, jede Zielbahn bzw. den Übungskampf (Gegner noch offen). */
export function uebungsziele(d: Disziplin): Uebungsziel[] {
  switch (d) {
    case 'schau': return [{ disziplin: 'schau' }];
    case 'rennen': return (Object.keys(STRECKENPROFILE) as Streckenprofil[]).map((strecke) => ({ disziplin: 'rennen', strecke }));
    case 'zielschiessen': return ZIELBAHN_REIHENFOLGE.map((zielbahn) => ({ disziplin: 'zielschiessen', zielbahn }));
    case 'kampf': return [{ disziplin: 'kampf', art: 'baender', gegnerId: null, fuehrung: 'ki' }];
    default: return d satisfies never;
  }
}

/**
 * Rennklassen, in denen der Drache üben kann (ADR 0044): seine eigene zuerst, dazu die Bodenklasse für Vierbeiner
 * (`darfInRennklasse`, wie am Anschlagbrett). Leer, wenn es den Drachen nicht gibt.
 */
export function uebungsRennklassen(stand: Spielstand, drachenId: string): Rennklasse[] {
  const d = stand.drachen[drachenId];
  if (!d) return [];
  const ph = phaenotypVon(d);
  const eigene = rennklasseVon(ph);
  return [eigene, ...RENNKLASSE_REIHENFOLGE.filter((k) => k !== eigene && darfInRennklasse(ph, k))];
}

export interface Uebungslauf {
  readonly drachenId: string;
  readonly ziel: Uebungsziel;
  readonly anlage: AnlageId;
  /** Rennklasse des Laufs (nur Rennen): die gewählte bzw. die eigene des Drachen. */
  readonly rennklasse: Rennklasse | null;
  /** Für das Minispiel relevante Werte (wie `Startvorbereitung.werte`). */
  readonly werte: Readonly<Record<string, number>>;
  readonly basiswert: number;
  /** Korridor der Schau (für die Richterpunkte), sonst `null`. */
  readonly korridor: Korridor | null;
  /** Aufgabe des Minispiels mit dem Bezug des Drachen – ohne Gegnerfeld. */
  readonly aufgabe: Minispielaufgabe;
  /** Bindung, Eigenheiten und Techniken, die hier wirken (wie vor einem Start). */
  readonly einfluesse: readonly KorridorEinfluss[];
}

/**
 * Kann dieser Drache an der Anlage der Disziplin üben (gebaut, eigen, nicht im Ruhestand, da und gesund, ab halbstark)?
 * Grund oder `null`. Gilt für den Übenden und im Übungskampf auch für den Gegner.
 */
export function pruefeUebenden(stand: Spielstand, drachenId: string, disziplin: Disziplin): string | null {
  const anlage = ANLAGE_DER_DISZIPLIN[disziplin];
  if (gebaeudeStufe(stand, anlage) < 1) return `Zum Üben braucht es einen ${GEBAEUDE[anlage].name}.`;
  const d = stand.drachen[drachenId];
  if (!d || !istEigen(d)) return 'Der Drache gehört nicht zum Gestüt.';
  if (d.status === 'ruhestand') return `${d.rufname} genießt den Ruhestand.`;
  const weg = einsatzGrund(stand, drachenId);
  if (weg) return weg;
  const phase = lebensphase(d, stand.woche);
  if (phase !== 'halbstarker' && phase !== 'adult' && phase !== 'alt') return `${d.rufname} ist noch zu jung zum Üben.`;
  return null;
}

/** Wer im Übungskampf gegen diesen Drachen antreten kann: die anderen eigenen Drachen im Stall, je mit Grund oder `null`. */
export function uebungsgegner(stand: Spielstand, drachenId: string): { readonly id: string; readonly name: string; readonly grund: string | null }[] {
  return stallDrachen(stand)
    .filter((d) => d.id !== drachenId && istEigen(d))
    .map((d) => ({ id: d.id, name: d.rufname, grund: pruefeUebenden(stand, d.id, 'kampf') }));
}

/** Texte zum Gegner im Übungskampf. */
const UEBUNGSKAMPF_TEXTE = {
  keinGegner: 'Für einen Übungskampf braucht es einen zweiten Drachen, der kämpfen kann.',
  gegnerWaehlen: 'Wähle einen Gegner aus deinem Gestüt.',
  selbst: 'Ein Drache kann nicht gegen sich selbst kämpfen.',
} as const;

/** Prüft einen Übungslauf: der Übende (`pruefeUebenden`), im Übungskampf dazu der Gegner. Grund oder `null`. */
export function pruefeUebungslauf(stand: Spielstand, drachenId: string, ziel: Uebungsziel): string | null {
  const grund = pruefeUebenden(stand, drachenId, ziel.disziplin);
  if (grund) return grund;
  switch (ziel.disziplin) {
    case 'schau': case 'zielschiessen': return null;
    case 'rennen': {
      if (ziel.rennklasse === undefined || uebungsRennklassen(stand, drachenId).includes(ziel.rennklasse)) return null;
      return `${stand.drachen[drachenId]!.rufname} kann nicht im ${RENNKLASSEN[ziel.rennklasse].name} laufen.`;
    }
    case 'kampf': {
      if (ziel.gegnerId === drachenId) return UEBUNGSKAMPF_TEXTE.selbst;
      if (ziel.gegnerId !== null) return pruefeUebenden(stand, ziel.gegnerId, 'kampf');
      return uebungsgegner(stand, drachenId).some((g) => g.grund === null) ? UEBUNGSKAMPF_TEXTE.gegnerWaehlen : UEBUNGSKAMPF_TEXTE.keinGegner;
    }
    default: return ziel satisfies never;
  }
}

/** Veranstaltung ohne Wettbewerb, auf der der Übungslauf rechnet (eigene Strecke bzw. Ziele je Lauf). */
function uebungsVeranstaltung(stand: Spielstand, d: Drache, ziel: Uebungsziel, lauf: number): Veranstaltung {
  const kennung = `uebung-${d.id}-${lauf}`;
  const basis = {
    woche: stand.woche, name: 'Übungslauf', liga: 'dorf' as const, modus: 'feld' as const, startgebuehr: 0, preisgeld: [], rufMindestens: 0,
    festtag: kennung, meisterschaft: false,
  };
  switch (ziel.disziplin) {
    case 'schau': return { ...basis, id: `${kennung}-schau`, disziplin: 'schau' };
    case 'rennen': {
      const rennklasse = ziel.rennklasse ?? rennklasseVon(phaenotypVon(d));
      return { ...basis, id: `${kennung}-rennen-${ziel.strecke}`, disziplin: 'rennen', strecke: ziel.strecke, rennklasse };
    }
    case 'zielschiessen': return { ...basis, id: `${kennung}-zielschiessen-${ziel.zielbahn}`, disziplin: 'zielschiessen', zielbahn: ziel.zielbahn };
    case 'kampf': {
      const art: Kampfart = ziel.art ?? 'baender';
      switch (art) {
        case 'baender':
          return { ...basis, id: `${kennung}-kampf-baender`, disziplin: 'kampf', kampfart: 'baender' };
        case 'ko':
          return { ...basis, id: `${kennung}-kampf-ko`, disziplin: 'kampf', kampfart: 'ko' };
        default: return art satisfies never;
      }
    }
    default: return ziel satisfies never;
  }
}

/**
 * Übungslauf (reine Abfrage): Aufgabe und Bezug des Minispiels für den Drachen auf der gewählten Strecke bzw. Bahn,
 * mit seinen Werten, Techniken und seiner Tagesform von heute. `lauf` (0, 1, 2 …) wählt eine andere Strecke bzw. andere
 * Ziele. Ändert den Stand nicht; wirft mit dem Grund aus `pruefeUebungslauf`.
 */
export function uebungslauf(stand: Spielstand, drachenId: string, ziel: Uebungsziel, lauf = 0): Uebungslauf {
  const grund = pruefeUebungslauf(stand, drachenId, ziel);
  if (grund) throw new Spielfehler('uebungslaufNichtMoeglich', grund);
  const d = stand.drachen[drachenId]!;
  const v = uebungsVeranstaltung(stand, d, ziel, lauf);
  const einfluesse = korridorEinfluesse(stand, d, v);
  const bed = startbedingungen(stand.zufall.seed, d, v, stand.woche, einfluesse, v.id, stellwerte(stand), gegnerFuer(stand, ziel, v));
  const fuehrung: GegnerFuehrung = ziel.disziplin === 'kampf' ? (ziel.fuehrung ?? 'ki') : 'ki';
  let aufgabe = bed.aufgabe;
  if (aufgabe.disziplin === 'kampf') {
    switch (fuehrung) {
      case 'ki': break;
      case 'selbst': aufgabe = { ...aufgabe, aufgabe: { ...aufgabe.aufgabe, zweispieler: true as const } }; break;
      default: fuehrung satisfies never;
    }
  }
  return {
    drachenId, ziel, anlage: ANLAGE_DER_DISZIPLIN[ziel.disziplin], rennklasse: v.rennklasse ?? null, werte: bed.basis.werte,
    basiswert: bed.basis.basiswert, korridor: bed.korridor, aufgabe, einfluesse,
  };
}

/** Gegen wen ein Übungskampf geht: den gewählten eigenen Drachen (für andere Ziele ohne Bedeutung). */
function gegnerFuer(stand: Spielstand, ziel: Uebungsziel, v: Veranstaltung): Parameters<typeof startbedingungen>[7] {
  switch (ziel.disziplin) {
    case 'kampf': {
      // `uebungslauf` hat geprüft: Der Gegner ist gewählt und kann kämpfen.
      const g = stand.drachen[ziel.gegnerId!]!;
      return { art: 'eigen', drache: g, einfluesse: korridorEinfluesse(stand, g, v), gestuet: stand.gestuet.name, anzeigeArt: ueberwiegendeArt(g) };
    }
    case 'schau': case 'rennen': case 'zielschiessen': return undefined;
    default: return ziel satisfies never;
  }
}

/** Die Art mit dem größten Anteil (Beschriftung des Gegners, auch bei Mischlingen). */
function ueberwiegendeArt(d: Drache): SpielArt {
  return [...SPIEL_ARTEN].sort((a, b) => (d.artanteile[b] ?? 0) - (d.artanteile[a] ?? 0))[0]!;
}

/** Ergebnis eines Übungslaufs: in der Einheit der Disziplin, dazu die Führungsgüte p (für die Worte). */
export interface Uebungsergebnis {
  readonly ergebnis: number;
  readonly p: number;
  /** Im Übungskampf die Wertung des Gegners. */
  readonly gegner?: number;
}

/**
 * Wertet einen Übungslauf aus, ohne den Stand zu berühren: Schau aus p (Richterpunkte ohne Rauschen), Rennen aus der
 * Zeit, Zielschießen aus den Punkten – jeweils am eigenen Bezug gemessen. Kein Platz, kein Gegnerfeld.
 */
export function uebungsErgebnis(
  lauf: Uebungslauf, ausfuehrung: number | { readonly zeit: number } | { readonly punkte: number } | { readonly zuege: readonly KampfZug[] },
): Uebungsergebnis {
  const a = lauf.aufgabe;
  switch (a.disziplin) {
    case 'schau': {
      if (typeof ausfuehrung !== 'number' || !(ausfuehrung >= 0 && ausfuehrung <= 1)) throw new Spielfehler('falscheWertung', 'Die Schau wertet die Vorführung (p zwischen 0 und 1).');
      return { ergebnis: schauErgebnis(lauf.korridor!, lauf.basiswert, 0, ausfuehrung), p: ausfuehrung };
    }
    case 'rennen':
    case 'zielschiessen':
      return direktesErgebnis(a, ausfuehrung);
    case 'kampf': {
      const k = kampfAusZuegen(a, ausfuehrung);
      return { ergebnis: k.ergebnis, p: k.p, gegner: k.gegner };
    }
    default: return a satisfies never;
  }
}

// ---------------------------------------------------------------- Lehrauftrag

function coachVon(stand: Spielstand, coachId: string): Personal | string {
  const c = stand.personal.find((p) => p.id === coachId);
  if (!c || c.rolle !== 'coach') return 'Dieser Coach ist nicht angestellt.';
  return c;
}

/**
 * Prüft einen Lehrauftrag: Ein Coach der Disziplin (nicht der Stallbursche) lehrt einem Drachen eine Meistertechnik,
 * wenn die Anlage der Disziplin die nötige Stufe hat, er gerade niemanden sonst lehrt und der Drache die Technik lernen
 * kann (Alter, Rennklasse, freier Technikplatz). Grund oder `null`.
 */
export function pruefeLehrauftrag(stand: Spielstand, coachId: string, drachenId: string, technikId: string): string | null {
  const coach = coachVon(stand, coachId);
  if (typeof coach === 'string') return coach;
  if (personalAbwesend(stand, coach)) return `${coach.name} ist auf Fortbildung.`;
  const def = TECHNIKEN[technikId];
  if (!def) return 'Diese Technik gibt es nicht.';
  const l = def.lernweg;
  switch (l.weg) {
    case 'uebung': return `${def.name} lernt man an besonderen Tagen, nicht vom Coach.`;
    case 'lehrauftrag': break;
    default: return l satisfies never;
  }
  const disziplin = def.anwendung.disziplin;
  if (coach.disziplin === 'alle' || coach.disziplin === undefined) {
    return `${coach.name} lehrt keine Meistertechniken; das kann nur ein Coach für ${DISZIPLIN_NAMEN[disziplin]}.`;
  }
  if (coach.disziplin !== disziplin) return `${coach.name} lehrt nur Techniken für ${DISZIPLIN_NAMEN[coach.disziplin]}.`;
  const anlage = ANLAGE_DER_DISZIPLIN[disziplin];
  if (anlagenStufe(stand, disziplin) < l.anlagenstufe) return `Dafür braucht es die Ausbaustufe „${anlagenName(anlage, l.anlagenstufe)}“.`;
  const laufend = laufenderLehrauftrag(stand, coach);
  if (laufend) return `${coach.name} lehrt schon ${laufend.drache.rufname} ${TECHNIKEN[laufend.auftrag.technikId]?.name ?? 'eine Technik'}.`;
  return technikLernGrund(stand, drachenId, def);
}

/** Der Coach beginnt den Lehrauftrag in dieser Woche. */
export function beginneLehrauftrag(stand: Spielstand, coachId: string, drachenId: string, technikId: string): Spielstand {
  const grund = pruefeLehrauftrag(stand, coachId, drachenId, technikId);
  if (grund) throw new Spielfehler('lehrauftragNichtMoeglich', grund);
  return mitCoach(stand, coachId, (c) => ({ ...c, lehrauftrag: { drachenId, technikId, seit: stand.woche } }));
}

/** Prüft, ob ein Coach seinen Lehrauftrag abbrechen kann (er hat einen); Grund oder `null`. */
export function pruefeLehrauftragAbbruch(stand: Spielstand, coachId: string): string | null {
  const coach = coachVon(stand, coachId);
  if (typeof coach === 'string') return coach;
  if (!coach.lehrauftrag) return `${coach.name} lehrt gerade niemanden.`;
  return null;
}

/** Bricht einen Lehrauftrag ab; der Drache lernt die Technik nicht, der Fortschritt verfällt. */
export function brecheLehrauftragAb(stand: Spielstand, coachId: string): Spielstand {
  const grund = pruefeLehrauftragAbbruch(stand, coachId);
  if (grund) throw new Spielfehler('lehrauftragAbbruchNichtMoeglich', grund);
  return mitCoach(stand, coachId, ohneLehrauftrag);
}

function ohneLehrauftrag(c: Personal): Personal {
  const { lehrauftrag: _, ...rest } = c;
  return rest;
}

function mitCoach(stand: Spielstand, coachId: string, aendere: (c: Personal) => Personal): Spielstand {
  return { ...stand, personal: stand.personal.map((p) => (p.id === coachId ? aendere(p) : p)) };
}

/** Laufender, noch gültiger Lehrauftrag eines Coaches (der Drache steht im Stall), sonst `null`. */
function laufenderLehrauftrag(stand: Spielstand, coach: Personal): { auftrag: NonNullable<Personal['lehrauftrag']>; drache: Drache } | null {
  const auftrag = coach.lehrauftrag;
  if (!auftrag) return null;
  const gelehrt = lehrauftragFuer(stand, auftrag.drachenId);
  return gelehrt?.coach.id === coach.id ? { auftrag, drache: stand.drachen[auftrag.drachenId]! } : null;
}

export interface LehrauftragInfo {
  readonly coachId: string;
  readonly coach: string;
  readonly drachenId: string;
  readonly drache: string;
  readonly technikId: string;
  readonly technik: string;
  /** Gelehrte Wochen und Wochen bis zur Technik. */
  readonly wochen: number;
  readonly gesamt: number;
  /** Woche (absolut), in der der Drache die Technik beherrscht. */
  readonly fertigInWoche: number;
}

/** Laufende Lehraufträge aller Coaches – für den Trainingsplatz und die Boxansicht. */
export function lehrauftraege(stand: Spielstand): LehrauftragInfo[] {
  const liste: LehrauftragInfo[] = [];
  for (const coach of stand.personal) {
    const l = laufenderLehrauftrag(stand, coach);
    if (!l) continue;
    liste.push({
      coachId: coach.id, coach: coach.name, drachenId: l.drache.id, drache: l.drache.rufname, technikId: l.auftrag.technikId,
      technik: TECHNIKEN[l.auftrag.technikId]?.name ?? l.auftrag.technikId,
      wochen: Math.min(LEHRAUFTRAG.wochen, stand.woche - l.auftrag.seit), gesamt: LEHRAUFTRAG.wochen, fertigInWoche: l.auftrag.seit + LEHRAUFTRAG.wochen,
    });
  }
  return liste;
}

/** Satz für den Bericht, wenn der Drache die Technik beherrscht. */
function gelerntSatz(def: TechnikDef, d: Drache, coach: Personal): string {
  const l = def.lernweg;
  switch (l.weg) {
    case 'lehrauftrag': return fuelleText(l.gelernt, d, { coach: coach.name });
    case 'uebung': return `${d.rufname} beherrscht ${def.name}.`;
    default: return l satisfies never;
  }
}

/** Warum ein Lehrauftrag endet, weil der Drache nicht mehr im Stall steht (nach seinem Status). */
const AUFTRAG_ENDET: Readonly<Record<Drache['status'], string | null>> = {
  stall: null,
  ruhestand: 'genießt den Ruhestand',
  halter: 'lebt jetzt bei einem Halter',
  verkauft: 'wurde verkauft',
  verabschiedet: 'ist nicht mehr da',
  fremd: 'gehört nicht zum Gestüt',
};

/**
 * Wochenlauf (nach dem Wechsel in die neue Woche): Lehraufträge, deren Drache den Stall verlassen hat, enden ohne
 * Technik. Nach `LEHRAUFTRAG.wochen` Wochen beherrscht der Drache die Technik (Lebensbuch, Bericht).
 */
export function lehrauftraegeImWochenwechsel(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[] } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  for (const coach of stand.personal) {
    const auftrag = coach.lehrauftrag;
    if (!auftrag) continue;
    const d = s.drachen[auftrag.drachenId];
    const def = TECHNIKEN[auftrag.technikId];
    const weg = d ? AUFTRAG_ENDET[d.status] : 'ist nicht mehr da';
    if (weg !== null || !d || !def) {
      s = mitCoach(s, coach.id, ohneLehrauftrag);
      if (d && weg) ereignisse.push({ art: 'lehrauftrag', text: `${coach.name} lehrt ${d.rufname} nicht mehr: ${d.rufname} ${weg}.`, drachenId: d.id });
      continue;
    }
    if (s.woche - auftrag.seit < LEHRAUFTRAG.wochen) continue;
    s = mitCoach(s, coach.id, ohneLehrauftrag);
    let x: Drache = { ...d, techniken: { ...(d.techniken ?? {}), [def.id]: TECHNIK.tage } };
    x = mitLebensbuch(x, { woche: s.woche, art: 'technik', text: `Meistertechnik gelernt: ${def.name}, gelehrt von ${coach.name}.`, bezug: def.id });
    s = mitDrache(s, x);
    ereignisse.push({ art: 'lehrauftrag', text: gelerntSatz(def, d, coach), drachenId: d.id });
    const erfahrung = mitPersonalErfahrung(s, coach.id, PERSONAL_ENTWICKLUNG.jeLehrauftrag);
    s = erfahrung.stand;
    if (erfahrung.ereignis) ereignisse.push(erfahrung.ereignis);
  }
  return { stand: s, ereignisse };
}
