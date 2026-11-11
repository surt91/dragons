/** Regel-Varianten und Zuchtziele, wie sie lauf.ts und die Auswertung verwenden. */
import type { Regeln, Ziel } from './modell.ts';
import { Z1, Z2, z3, z4, z5 } from './ziele.ts';

export const VARIANTEN: Readonly<Record<string, Partial<Regeln>>> = {
  'V0': {},
  'V0b': { albinoAmEi: true },
  'V1-M2-N12': { partner: { plaetze: 12, zuchtrechtJeJahr: 2 } },
  'V1-M4-N12': { partner: { plaetze: 12, zuchtrechtJeJahr: 4 } },
  'V1-M2-Noo': { partner: { plaetze: Infinity, zuchtrechtJeJahr: 2 } },
  'V1-M4-Noo': { partner: { plaetze: Infinity, zuchtrechtJeJahr: 4 } },
  'V2': { gelegeFaktor: 2, eiGenotypSichtbar: true, nurBestesEi: true },
  'V3': { laufbahn: { abJahren: 5, wiesePlaetze: 4, zuchtBisJahren: 10 } },
  'V4-M2-N12': { partner: { plaetze: 12, zuchtrechtJeJahr: 2 }, laufbahn: { abJahren: 5, wiesePlaetze: 4, zuchtBisJahren: 10 } },
  'V4-M4-Noo': { partner: { plaetze: Infinity, zuchtrechtJeJahr: 4 }, laufbahn: { abJahren: 5, wiesePlaetze: 4, zuchtBisJahren: 10 } },
  // Schlanke Varianten (Gegenprüfung zu V1)
  'V5': { schlupfbriefe: true },
  'V5-L8': { schlupfbriefe: true, legepause: 8 },
  'V6-D2': { schlupfbriefe: true, rueckdeckungJeJahr: 2 },
  'V6-D4': { schlupfbriefe: true, rueckdeckungJeJahr: 4 },
  'V7': { schlupfbriefe: true, rueckdeckungJeJahr: 2, kinderstube: 1 },
  // V8 = V7 + a) Auswahl am Ei (Genotyp und Potenzial sichtbar) + b) Leistungsbriefe ab 1,5 Jahren + c) Deckel 12 Halter-Tiere
  'V8': { schlupfbriefe: true, rueckdeckungJeJahr: 2, kinderstube: 1, eiGenotypSichtbar: true, leistungsbriefeAbWochen: 36, halterDeckel: 12 },
  'V8-ohne-a': { schlupfbriefe: true, rueckdeckungJeJahr: 2, kinderstube: 1, leistungsbriefeAbWochen: 36, halterDeckel: 12 },
  'V8-ohne-b': { schlupfbriefe: true, rueckdeckungJeJahr: 2, kinderstube: 1, eiGenotypSichtbar: true, halterDeckel: 12 },
  // Empfindlichkeit: Abgabebereitschaft im Status quo
  'V0-abgabe0': { abgabenJeJahr: 0 },
  'V0-abgabe3': { abgabenJeJahr: 3 },
  // Empfindlichkeit: Gentest beim Schlupf (nur Information, keine Auswahl am Ei)
  'V0-gentest': { genotypBekannt: true },
  // Empfindlichkeit: Boxen sofort 5
  'V0-5boxen': { boxen: [[1, 5], [5, 8]] },
};

export const ZIELE: Readonly<Record<string, () => Ziel>> = {
  Z1: () => Z1,
  Z2: () => Z2,
  Z3: () => z3('funkendrache'),
  'Z3-wyvern': () => z3('wyvern'),
  Z4: () => z4(),
  Z5: () => z5(),
};

