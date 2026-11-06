/**
 * Wirtschaft, Personal, Labor und Markt (wirtschaft-und-progression.md, forschung-und-wissen.md).
 * Startwerte fürs Balancing.
 */
import type { Disziplin, GeraetId, Lebensphase, WissenschaftlerFach } from '../typen.ts';

export const START = {
  geld: 1500,
  ruf: 10,
  stallplaetze: 6,
  gestuetName: 'Aschenhorst',
} as const;

export const KOSTEN = {
  /** Grundpflege je Drache und Woche (Schlüpflinge in der Brutkammer zählen mit). */
  unterhaltJeDrache: 4,
  /** Zusatzkosten je Tier über der Stallplatzgrenze und Woche. */
  notunterbringung: 15,
  /** Verbandsgebühr je erwachsenem Zuchttier, fällig zu Jahresbeginn. */
  verbandsgebuehr: 10,
  /** Neuer Stallplatz: basis + jeWeiterem · (Plätze − Startplätze). */
  stallplatzBasis: 400,
  stallplatzJeWeiterem: 100,
  /** Weiche Insolvenz: Rufverlust, wenn der Gönner Schulden übernimmt. */
  goennerRufverlust: 8,
} as const;

export interface GeraetDef {
  readonly id: GeraetId;
  readonly name: string;
  readonly preis: number;
  readonly zeigt: string;
}

export const GERAETE: Readonly<Record<GeraetId, GeraetDef>> = {
  messstand: { id: 'messstand', name: 'Messstand', preis: 300, zeigt: 'exakte Attributwerte (Ausprägung)' },
  pigmentprisma: { id: 'pigmentprisma', name: 'Pigmentprisma', preis: 400, zeigt: 'Farbgene (Grundton, Sättigung, Melanin, Albino, Schillern)' },
  blutprobenkasten: { id: 'blutprobenkasten', name: 'Blutprobenkasten', preis: 350, zeigt: 'Trägerstatus für Erbkrankheiten' },
  erbfolgeAbakus: { id: 'erbfolgeAbakus', name: 'Erbfolge-Abakus', preis: 600, zeigt: 'Prognosen für Verpaarungen (nur bekannte Gene)' },
};

/** Loci, die das Pigmentprisma zeigt. */
export const PIGMENT_LOCI = ['HUE', 'SAT', 'MEL', 'ALB', 'IRI'] as const;

/** Was ein Wissenschaftler abdeckt (entspricht einem Gerät). */
export const FACHGEBIETE: Readonly<Record<WissenschaftlerFach, { readonly name: string; readonly deckt: GeraetId }>> = {
  talentspaeher: { name: 'Talentspäher', deckt: 'messstand' },
  tieraerztin: { name: 'Tierärztin', deckt: 'blutprobenkasten' },
};

/** Breite der Spannen je Wissenschaftler-Stufe (Stufe 3 = exakt). */
export const SPANNE_JE_STUFE: Readonly<Record<number, { readonly attribut: number; readonly traeger: number }>> = {
  1: { attribut: 24, traeger: 0.3 },
  2: { attribut: 10, traeger: 0.12 },
  3: { attribut: 0, traeger: 0 },
};

export interface PersonalKandidat {
  readonly id: string;
  readonly name: string;
  readonly rolle: 'coach' | 'wissenschaftler';
  readonly disziplin?: Disziplin | 'alle';
  readonly fach?: WissenschaftlerFach;
  readonly stufe: number;
  readonly gehalt: number;
  /** Einstellungsgebühr (Handgeld). */
  readonly handgeld: number;
}

export const STALLBURSCHE: PersonalKandidat = {
  id: 'stallbursche', name: 'Stallbursche Jost', rolle: 'coach', disziplin: 'alle', stufe: 0, gehalt: 5, handgeld: 0,
};

export const PERSONAL_KANDIDATEN: readonly PersonalKandidat[] = [
  { id: 'flugjockey-wendel', name: 'Flugjockey Wendel', rolle: 'coach', disziplin: 'rennen', stufe: 3, gehalt: 18, handgeld: 100 },
  { id: 'flugjockey-ilka', name: 'Flugjockey Ilka', rolle: 'coach', disziplin: 'rennen', stufe: 6, gehalt: 40, handgeld: 300 },
  { id: 'handlerin-ammerland', name: 'Schau-Handlerin Ammerland', rolle: 'coach', disziplin: 'schau', stufe: 3, gehalt: 18, handgeld: 100 },
  { id: 'talentspaeher-rudi', name: 'Talentspäher Rudi (Anfänger)', rolle: 'wissenschaftler', fach: 'talentspaeher', stufe: 1, gehalt: 12, handgeld: 50 },
  { id: 'talentspaeherin-marga', name: 'Talentspäherin Marga (Expertin)', rolle: 'wissenschaftler', fach: 'talentspaeher', stufe: 3, gehalt: 35, handgeld: 250 },
  { id: 'tieraerztin-hella', name: 'Tierärztin Hella (Gesellin)', rolle: 'wissenschaftler', fach: 'tieraerztin', stufe: 2, gehalt: 22, handgeld: 120 },
];

/** Coach-Verteilung von p (wettbewerbe.md): Erwartung 0,30 + 0,06 · Skill, Streuung sinkt mit dem Skill. */
export const COACH = {
  pBasis: 0.3,
  pJeSkill: 0.06,
  streuungBasis: 0.2,
  streuungJeSkill: 0.015,
  streuungMin: 0.05,
} as const;

export const MARKT = {
  /** Grundwert je Art; Mischlinge (keine Art ≥ 75 %) erhalten `mischling`. */
  grundwert: { glutdrache: 320, wyvern: 300, funkendrache: 260, lindwurm: 300, himmelsdrache: 360, mischling: 220 } as Readonly<Record<string, number>>,
  phase: { schluepfling: 0.35, jungdrache: 0.55, halbstarker: 0.8, adult: 1, alt: 0.5 } as Readonly<Record<Lebensphase, number>>,
  /** Händleraufschlag beim Ankauf. */
  aufschlag: 1.3,
  wildfangRabatt: 0.8,
  jeZertifikat: 0.1,
  krankFaktor: 0.6,
  jeTitel: 0.2,
  maxTitelBonus: 1,
  /** Sättigung steigt je Verkauf einer Art und erholt sich wöchentlich. */
  saettigungJeVerkauf: 0.1,
  saettigungMax: 0.6,
  saettigungErholung: 0.02,
  /** Ruf durch Verkäufe: mittelmäßige Tiere („Vermehrer“) kosten Ruf, gute bringen Ruf. */
  qualitaetSchlecht: 0.4,
  qualitaetGut: 0.65,
  /** Angebot: alle n Wochen neu, Größe je Jahreszeit. */
  auffrischenAlleWochen: 3,
  angebotGroesse: { fruehling: 5, sommer: 3, herbst: 5, winter: 3 } as Readonly<Record<string, number>>,
} as const;
