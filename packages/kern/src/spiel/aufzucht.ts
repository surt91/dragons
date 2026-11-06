/**
 * Fütterung, Wachstum und Training (aufzucht.md), vereinfacht:
 * - Ausprägung = Potenzial · Entwicklung. Wachstum hebt die Entwicklung bis 0,7 (Reife),
 *   Training darüber hinaus bis 1; je näher am Potenzial, desto langsamer. Intelligenz = Lernrate.
 * - Futterpläne liefern Nährstoffe; Mangel bremst, im kritischen Wachstumsfenster
 *   (Schlüpfling, Jungdrache) sinkt die Endgröße dauerhaft. Überschuss macht dick.
 */
import type { Phaenotyp } from '../genetik/phaenotyp.ts';
import { AUFNAHME, AUFZUCHT, BEDARF, FUTTER, NAEHRSTOFF_JE_ATTRIBUT, TRAINING } from './daten/aufzucht.ts';
import { eigenerDrache, kalender, mitDrache, neueId, reifeZiel } from './grundlagen.ts';
import {
  type Disziplin, type Drache, type Ereignis, type FutterId, type Jahreszeit, LEISTUNGSATTRIBUTE, type Lebensphase,
  type Leistungsattribut, type Naehrstoff, type Plan, type Spielstand, Spielfehler,
} from './typen.ts';

const NAEHRSTOFFE: readonly Naehrstoff[] = ['protein', 'fett', 'mineralien', 'pigmente', 'element'];

export interface Versorgung {
  /** Deckung des Bedarfs je Nährstoff (1 = genau gedeckt). */
  readonly deckung: Readonly<Record<Naehrstoff, number>>;
  /** Allgemeine Versorgung 0–1 (Protein, Fett, Mineralien). */
  readonly gesamt: number;
  /** Futterkosten je Woche. */
  readonly kosten: number;
}

/** Versorgung eines Tieres mit einem Plan in einer Lebensphase und Jahreszeit. */
export function versorgung(plan: Plan, phase: Lebensphase, jahreszeit: Jahreszeit): Versorgung {
  const aufnahme = AUFNAHME[phase];
  const zufuhr = Object.fromEntries(NAEHRSTOFFE.map((n) => [n, 0])) as Record<Naehrstoff, number>;
  let kosten = 0;
  for (const [id, portionen] of Object.entries(plan.futter) as [FutterId, number][]) {
    const f = FUTTER[id];
    for (const n of NAEHRSTOFFE) zufuhr[n] += portionen * f.naehrstoffe[n] * aufnahme;
    kosten += portionen * f.preis * f.saison[jahreszeit] * aufnahme;
  }
  const training = plan.training !== null && trainingsFaktor(phase) > 0;
  const deckung = {} as Record<Naehrstoff, number>;
  for (const n of NAEHRSTOFFE) {
    const bedarf = BEDARF[phase][n] * (training && (n === 'protein' || n === 'fett') ? AUFZUCHT.trainingsBedarf : 1);
    deckung[n] = bedarf > 0 ? zufuhr[n] / bedarf : 1;
  }
  const gesamt = (Math.min(1, deckung.protein) + Math.min(1, deckung.fett) + Math.min(1, deckung.mineralien)) / 3;
  return { deckung, gesamt, kosten: Math.round(kosten * 10) / 10 };
}

/** Trainingswirkung je Lebensphase: Jungdrachen erstes Training, Halbstarke und Adulte voll. */
export function trainingsFaktor(phase: Lebensphase): number {
  return phase === 'schluepfling' ? 0 : phase === 'jungdrache' || phase === 'alt' ? 0.5 : 1;
}

export interface Wochenentwicklung {
  readonly drache: Drache;
  readonly kosten: number;
  readonly ereignisse: readonly Ereignis[];
}

/** Eine Woche Fütterung, Wachstum und Training für einen Drachen. */
export function entwickleDrache(
  d: Drache, plan: Plan, phase: Lebensphase, woche: number, ph: Phaenotyp,
): Wochenentwicklung {
  const { jahreszeit } = kalender(woche);
  const v = versorgung(plan, phase, jahreszeit);
  const c = v.deckung;
  const ereignisse: Ereignis[] = [];
  const alter = woche + 1 - d.geschluepft;
  const ziel = reifeZiel(alter);
  const elementZiel = 0.85 + 0.15 * Math.min(1, c.element);

  // Wachstum bis zur Reife; Odem-Anlagen brauchen Elementarstoff.
  const entwicklung = { ...d.entwicklung } as Record<Leistungsattribut, number>;
  for (const a of LEISTUNGSATTRIBUTE) {
    const naehrstoff = NAEHRSTOFF_JE_ATTRIBUT[a];
    const n = naehrstoff ? Math.min(1, c[naehrstoff]) * v.gesamt : v.gesamt;
    const z = a === 'odemKraft' || a === 'odemReichweite' ? ziel * elementZiel : ziel;
    if (entwicklung[a] < z) entwicklung[a] += Math.min(z - entwicklung[a], AUFZUCHT.wachstumJeWoche) * n;
  }

  // Training über die Reife hinaus.
  let erschoepfung = d.erschoepfung;
  let praesentation = d.praesentation;
  let bindung = d.bindung + AUFZUCHT.bindungJeWoche[phase];
  const tf = plan.training ? trainingsFaktor(phase) : 0;
  if (plan.training && tf > 0) {
    const t = TRAINING[plan.training];
    const uebertrainiert = erschoepfung >= AUFZUCHT.uebertraining;
    const lern = (0.6 + (0.8 * ph.potenzial.intelligenz) / 100) * tf * (uebertrainiert ? 0.3 : 1) * Math.max(0.5, v.gesamt);
    for (const [a, w] of Object.entries(t.attribute) as [Leistungsattribut, number][]) {
      entwicklung[a] = Math.min(1, entwicklung[a] + AUFZUCHT.trainingK * lern * w * (1 - entwicklung[a]));
    }
    praesentation = Math.min(1, praesentation + 0.08 * lern * t.praesentation * (1 - praesentation));
    erschoepfung = Math.min(1, erschoepfung + AUFZUCHT.erschoepfungJeTraining);
    if (uebertrainiert) {
      bindung -= 2;
      ereignisse.push({ art: 'warnung', text: `${d.name} ist übertrainiert – Pause empfohlen.`, drachenId: d.id });
    }
  } else {
    erschoepfung = Math.max(0, erschoepfung - AUFZUCHT.erholungJeWoche);
    praesentation = Math.max(0, praesentation - 0.01);
    for (const a of LEISTUNGSATTRIBUTE) {
      if (entwicklung[a] > AUFZUCHT.reifeOhneTraining && alter >= AUFZUCHT.reifeWochen) {
        entwicklung[a] = Math.max(AUFZUCHT.reifeOhneTraining, entwicklung[a] - AUFZUCHT.trainingsAbbau);
      }
    }
  }

  // Kritisches Wachstumsfenster: Mangel kostet dauerhaft Endgröße.
  let endgroesse = d.endgroesse;
  const mangel = Math.min(c.protein, v.gesamt);
  if ((phase === 'schluepfling' || phase === 'jungdrache') && mangel < AUFZUCHT.mangelSchwelle) {
    endgroesse = Math.max(AUFZUCHT.endgroesseMin, endgroesse - (AUFZUCHT.endgroesseVerlust * (AUFZUCHT.mangelSchwelle - mangel)) / AUFZUCHT.mangelSchwelle);
    ereignisse.push({ art: 'mangel', text: `${d.name} ist im Wachstumsfenster unterversorgt – die Endgröße leidet.`, drachenId: d.id });
  }

  // Überschuss → Übergewicht; zu viel Elementarstoff → Verdauungsprobleme.
  const ueberschuss = (c.protein + c.fett) / 2;
  let uebergewicht = ueberschuss > AUFZUCHT.ueberschussAb
    ? d.uebergewicht + 0.1 * Math.min(2, (ueberschuss - AUFZUCHT.ueberschussAb) / 0.5)
    : d.uebergewicht - 0.05;
  uebergewicht = Math.min(1, Math.max(0, uebergewicht));
  if (uebergewicht >= 0.3 && d.uebergewicht < 0.3) {
    ereignisse.push({ art: 'warnung', text: `${d.name} setzt Speck an (Masse ↑, Geschwindigkeit ↓).`, drachenId: d.id });
  }
  if (c.element > AUFZUCHT.elementGrenze) {
    bindung -= 2;
    erschoepfung = Math.min(1, erschoepfung + 0.1);
    ereignisse.push({ art: 'warnung', text: `${d.name} hat Verdauungsprobleme (zu viel Elementarstoff).`, drachenId: d.id });
  }

  // Glanz aus Fett und Pigmenten, Farbintensität aus Pigmenten.
  const glanzZiel = 0.4 + 0.3 * Math.min(1, c.fett) + 0.3 * Math.min(1, c.pigmente);
  const pigmentZiel = Math.min(1, Math.max(0, (c.pigmente - 1) / 2));
  const r = (x: number) => Math.round(x * 10000) / 10000;

  return {
    drache: {
      ...d,
      entwicklung: Object.fromEntries(LEISTUNGSATTRIBUTE.map((a) => [a, r(entwicklung[a])])) as Record<Leistungsattribut, number>,
      glanz: r(d.glanz + (glanzZiel - d.glanz) * 0.3),
      pigmentierung: r(d.pigmentierung + (pigmentZiel - d.pigmentierung) * 0.25),
      endgroesse: r(endgroesse),
      bindung: Math.min(100, Math.max(0, bindung)),
      erschoepfung: r(erschoepfung),
      uebergewicht: r(uebergewicht),
      praesentation: r(praesentation),
    },
    kosten: v.kosten,
    ereignisse,
  };
}

// ---------------------------------------------------------------- Pläne

export interface PlanEingabe {
  readonly name: string;
  readonly futter: Readonly<Partial<Record<FutterId, number>>>;
  readonly training: Disziplin | null;
}

function pruefePlan(p: PlanEingabe): void {
  for (const [id, n] of Object.entries(p.futter)) {
    if (!(id in FUTTER)) throw new Spielfehler('unbekanntesFutter', `Futter ${id} gibt es nicht.`);
    if (!(typeof n === 'number' && n >= 0 && n <= 10)) throw new Spielfehler('ungueltigePortion', 'Portionen je Woche: 0–10.');
  }
  if (p.training !== null && !(p.training in TRAINING)) throw new Spielfehler('unbekanntesTraining', `Training ${p.training} gibt es nicht.`);
}

/** Legt einen neuen Futter- und Trainingsplan an. */
export function legePlanAn(stand: Spielstand, eingabe: PlanEingabe): { stand: Spielstand; planId: string } {
  pruefePlan(eingabe);
  const neu = neueId(stand, 'P');
  const plan: Plan = { id: neu.id, name: eingabe.name, futter: { ...eingabe.futter }, training: eingabe.training };
  return { stand: { ...neu.stand, plaene: { ...neu.stand.plaene, [plan.id]: plan } }, planId: plan.id };
}

export function aenderePlan(stand: Spielstand, planId: string, eingabe: PlanEingabe): Spielstand {
  if (!stand.plaene[planId]) throw new Spielfehler('unbekannterPlan', `Plan ${planId} ist unbekannt.`);
  pruefePlan(eingabe);
  return { ...stand, plaene: { ...stand.plaene, [planId]: { id: planId, name: eingabe.name, futter: { ...eingabe.futter }, training: eingabe.training } } };
}

/** Weist einer Gruppe von Drachen einen Plan zu (`null` = Standardplan ihrer Lebensphase). */
export function weisePlanZu(stand: Spielstand, planId: string | null, drachenIds: readonly string[]): Spielstand {
  if (planId !== null && !stand.plaene[planId]) throw new Spielfehler('unbekannterPlan', `Plan ${planId} ist unbekannt.`);
  let s = stand;
  for (const id of drachenIds) s = mitDrache(s, { ...eigenerDrache(s, id), planId });
  return s;
}

/** Standardplan einer Lebensphase (z. B. „Jungdrachen: Aufzucht“). */
export function setzeStandardplan(stand: Spielstand, phase: Lebensphase, planId: string): Spielstand {
  if (!stand.plaene[planId]) throw new Spielfehler('unbekannterPlan', `Plan ${planId} ist unbekannt.`);
  return { ...stand, standardPlaene: { ...stand.standardPlaene, [phase]: planId } };
}

export function entfernePlan(stand: Spielstand, planId: string): Spielstand {
  if (!stand.plaene[planId]) throw new Spielfehler('unbekannterPlan', `Plan ${planId} ist unbekannt.`);
  if (Object.values(stand.standardPlaene).includes(planId)) throw new Spielfehler('planInBenutzung', 'Der Plan ist Standardplan einer Lebensphase.');
  const { [planId]: _, ...plaene } = stand.plaene;
  const drachen = Object.fromEntries(Object.entries(stand.drachen).map(([id, d]) => [id, d.planId === planId ? { ...d, planId: null } : d]));
  return { ...stand, plaene, drachen };
}
