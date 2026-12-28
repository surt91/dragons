/**
 * Erzählwissen (ADR 0065): Personen, Wesen und Dinge der Abenteuer, die der Spieler erst entdeckt, und die Stellen, an
 * denen er zum ersten Mal von ihnen erfährt. Kein Text darf eines davon nennen, solange keine dieser Stellen erlebt
 * sein kann; `wissensluecken` (`abenteuer-graph.ts`) prüft das für alle Texte der Abenteuer, ein Test hält es fest.
 *
 * Hierher gehört, was ein Geheimnis oder eine Begegnung ist. Leute aus den Orten (Kapitänin Wiebke in Salzhafen,
 * Imker Bode in Lindenau) stehen nicht hier: Man kennt sie, und jeder Text nennt sie mit Beruf und Ort.
 */
export interface ErzaehlwissenDef {
  readonly name: string;
  /** Woran ein Text zu erkennen ist, der dieses Wissen voraussetzt (nur für die Prüfung, nie für Spielregeln). */
  readonly merkmal: RegExp;
  /**
   * Stellen, die es einführen: eine Szene (`odila-stube`; wer sie erlebt, liest es) oder eine ihrer Wahlen
   * (`bergsee-einsiedelei/wahl-2`; nur wer sie trifft). Genannt werden nur die frühesten Stellen.
   */
  readonly eingefuehrtDurch: readonly string[];
  /** Orte (`Erzaehltext.ort`), die das Wort schon vorher nennen dürfen, weil es dort selbst der Fund ist. */
  readonly vorabGenannt?: readonly string[];
}

export const ERZAEHLWISSEN = {
  stummeGlocke: {
    name: 'die stumme Glocke', merkmal: /stummen? (Bronzeg|G)locke/,
    eingefuehrtDurch: ['ruinen-dohlen', 'horn-geschenk/wahl-2', 'ruinen-glockenstuhl'],
  },
  skelettdrache: { name: 'der bleiche Drache auf der Burgmauer', merkmal: /Skelettdrache|bleichen? Drache/, eingefuehrtDurch: ['glocke-sichtung'] },
  odila: { name: 'Odila', merkmal: /Odila/, eingefuehrtDurch: ['bergsee-einsiedelei/wahl-2', 'bergsee-dohle'] },
  odilaGiesserin: { name: 'dass Odila einst Glocken goss', merkmal: /Glockengießer|Glocken gegossen|goss einst|Glocke hat Odila/, eingefuehrtDurch: ['odila-zeichen'] },
  odilasZeichen: { name: 'Odilas Gießerzeichen', merkmal: /Dohle über (einer|der) Welle/, eingefuehrtDurch: ['glocke-kapelle', 'odila-zeichen'] },
  fahler: { name: 'der Name „der Fahle“', merkmal: /\bFahlen?\b/, eingefuehrtDurch: ['odila-stube'] },
  bannstuecke: { name: 'die Bannstücke', merkmal: /Bannst[uü]ck/, eingefuehrtDurch: ['odila-stube'] },
  nebenwarte: { name: 'das Gewölbe unter dem Gestüt', merkmal: /Nebenwarte|(vergessene|alte)[sn]? Gewölbe/, eingefuehrtDurch: ['odila-chronik'] },
  gruft: { name: 'die Gruft', merkmal: /Gruft/, eingefuehrtDurch: ['odila-chronik'] },
  grauschwinge: {
    name: 'der Name Grauschwinge', merkmal: /Grauschwinge/, eingefuehrtDurch: ['odila-name'],
    vorabGenannt: ['rezept:namensbandPolieren', 'fundstueck:bannstueckNamensband'],
  },
  windharfe: { name: 'die Windharfe', merkmal: /Windharfe/, eingefuehrtDurch: ['nebelinseln-lied/wahl-1', 'krone-nebel'] },
  reiterhandschuh: { name: 'der Reiterhandschuh', merkmal: /[Hh]andschuh des letzten|Reiterhandschuh/, eingefuehrtDurch: ['reiter-helm', 'geroell-spuren'] },
  namensband: { name: 'das Namensband', merkmal: /Namensband/, eingefuehrtDurch: ['wald-vogelsang/wahl-2', 'handschuh-schwarm'] },
  steinei: { name: 'das steinerne Ei', merkmal: /Steinei|steinerne[sn]? Ei/, eingefuehrtDurch: ['odila-name'] },
  wilddrache: { name: 'der uralte Wilddrache', merkmal: /Wilddrache/, eingefuehrtDurch: ['wolkenkamm-horst/wahl-1', 'wolkenkamm-abdruck'] },
  till: { name: 'Till', merkmal: /\bTill\b/, eingefuehrtDurch: ['bruch-mitte'] },
  korbinian: { name: 'Hirte Korbinian', merkmal: /Korbinian/, eingefuehrtDurch: ['lichterfest-eis'] },
} as const satisfies Readonly<Record<string, ErzaehlwissenDef>>;
export type ErzaehlwissenId = keyof typeof ERZAEHLWISSEN;
export const ERZAEHLWISSEN_IDS = Object.keys(ERZAEHLWISSEN) as readonly ErzaehlwissenId[];
