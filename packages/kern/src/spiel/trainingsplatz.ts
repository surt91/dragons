/**
 * Trainingsplatz (ADR 0022): je Disziplin eine Anlage in zwei Stufen und Lehraufträge der Coaches.
 *
 * - **Anlagen** sind Gebäude (`GEBAEUDE`, Stufe 0 = nicht gebaut). Welche zu welcher Disziplin gehört, steht in
 *   `ANLAGE_DER_DISZIPLIN`. Stufe 1 beschleunigt das Plantraining der Disziplin (`anlagenTrainingsFaktor`, im
 *   Wochenlauf), Stufe 2 erlaubt Lehraufträge für ihre Meistertechnik.
 * - **Lehrauftrag:** Ein Coach der Disziplin lehrt einem Drachen nebenher eine Meistertechnik, einen Drachen zur Zeit,
 *   `LEHRAUFTRAG.wochen` Wochen lang. Der Auftrag belegt beim Drachen einen der vier Technikplätze. Er endet ohne
 *   Technik, wenn der Coach entlassen wird (der Auftrag hängt am Coach) oder der Drache den Stall verlässt (Verkauf,
 *   Vermittlung, Ruhestand, Abschied); das meldet der Wochenlauf.
 */
import { ANLAGE_DER_DISZIPLIN, GEBAEUDE } from './daten/wirtschaft.ts';
import { DISZIPLIN_NAMEN } from './daten/wettbewerb.ts';
import { LEHRAUFTRAG, TECHNIK, TECHNIKEN, type TechnikDef } from './daten/zuwendung.ts';
import { lehrauftragFuer, technikLernGrund, wirkungText } from './besondere-tage.ts';
import { mitLebensbuch } from './drachenleben.ts';
import { anlagenStufe, anlagenTrainingsFaktor, fuelleText, gebaeudeStufe, mitDrache } from './grundlagen.ts';
import {
  ANLAGEN, type AnlageId, DISZIPLINEN, type Disziplin, type Drache, type Ereignis, type Personal, type Spielstand, Spielfehler,
} from './typen.ts';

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
      coaches: stand.personal.filter((p) => p.rolle === 'coach' && p.disziplin !== undefined && p.disziplin !== 'alle' && disziplinen.includes(p.disziplin)),
    };
  });
  return { sichtbar: anlagen.some((a) => a.stufe > 0), anlagen };
}

/** Anlagenstufe, ab der eine Technik gelehrt wird (Übungstechniken: 0). */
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
  }
  return { stand: s, ereignisse };
}
