/**
 * Eigener Festtag auf dem Gestüt (ADR 0049): einmal im Spieljahr lädt das Gestüt zum Hoffest. Der Spieler wählt Stufe,
 * Wettbewerb und Gäste (`Ausschreibung`) und zahlt alles mit der Einladung. Das Fest selbst ist ein Festtag mit einer
 * Veranstaltung (`baueEigenesFest`) und läuft wie jeder andere; danach bringt es Ruf und ein besseres Verhältnis zu den
 * Gästen (`beendeEigenesFest`, im Wochenablauf).
 */
import {
  type Ausschreibung, FEST_ART, FEST_BRIEF, FEST_GRUENDE, FEST_OHNE_RUF, FEST_STUFE, FEST_STUFEN, FEST_VORLAUF, type FestStufe,
} from './daten/eigenes-fest.ts';
import { JOST_BRIEF } from './daten/post.ts';
import type { RivaleId } from './daten/wettbewerb.ts';
import { baueEigenesFest, festtagInWoche } from './festtage.ts';
import { aufzaehlung, festerZufall, kalender } from './grundlagen.ts';
import { ABSENDER, briefschluss, schreibeBrief } from './post.ts';
import { RIVALEN_MIT_GESICHT, rivaleBegegnet, rivalenGestuet, zuechter, zuechterName } from './rivalen.ts';
import { schreibeFestdank } from './rivalen-post.ts';
import { mitVerhaeltnis, rivalenVerhaeltnis } from './rivalen-verhaeltnis.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichHoffest } from './sprechtexte.ts';
import { preisNachGrad, stellwerte } from './stellwerte.ts';
import { Spielfehler, type Spielstand } from './typen.ts';

/** Was ein Fest kostet. Das Preisgeld kann das eigene Gestüt gewinnen, Bewirtung und Gäste sind weg. */
export interface Festkosten {
  readonly preisgeld: number;
  readonly bewirtung: number;
  readonly gaeste: number;
  readonly gesamt: number;
}

export function festkosten(stand: Pick<Spielstand, 'schwierigkeit'>, stufe: FestStufe, gaeste: number): Festkosten {
  const def = FEST_STUFE[stufe];
  const w = stellwerte(stand);
  const preisgeld = def.preisgeld.reduce((a, b) => a + b, 0);
  const bewirtung = preisNachGrad(w, def.bewirtung);
  const unterbringung = gaeste * preisNachGrad(w, def.jeGast);
  return { preisgeld, bewirtung, gaeste: unterbringung, gesamt: preisgeld + bewirtung + unterbringung };
}

/** Ruf, den ein Fest beim jetzigen Ruf bringt: höchstens bis zum Deckel seiner Stufe (`rufBis`). */
export function festRuf(stand: Spielstand, stufe: FestStufe): number {
  const { ruf, rufBis } = FEST_STUFE[stufe];
  return Math.max(0, Math.min(ruf, rufBis - stand.gestuet.ruf));
}

/** Woche, in der ein Fest stattfände, zu dem jetzt eingeladen wird: nach `FEST_VORLAUF`, nie auf einem Festtag. */
export function naechsterFesttermin(woche: number): number {
  let w = woche + FEST_VORLAUF;
  while (festtagInWoche(w)) w++;
  return w;
}

/** Wen das Gestüt einladen kann: die Rivalen mit Züchter, denen es schon begegnet ist. */
export function moeglicheGaeste(stand: Spielstand): RivaleId[] {
  return RIVALEN_MIT_GESICHT.filter((id) => rivaleBegegnet(stand, id));
}

/** Warum das Gestüt jetzt zu gar keinem Fest einladen kann (unabhängig von der Ausschreibung), oder `null`. */
export function festGrund(stand: Spielstand): string | null {
  const letztes = stand.eigenesFest;
  if (letztes && letztes.woche >= stand.woche) return FEST_GRUENDE.steht;
  if (letztes && kalender(letztes.woche).jahr === kalender(naechsterFesttermin(stand.woche)).jahr) return FEST_GRUENDE.einmalImJahr;
  return festStufeGrund(stand, FEST_STUFEN[0]);
}

/** Warum eine Stufe dem Gestüt noch verschlossen ist (Ruf), oder `null`. */
export function festStufeGrund(stand: Spielstand, stufe: FestStufe): string | null {
  const ruf = FEST_STUFE[stufe].rufMindestens;
  return stand.gestuet.ruf >= ruf ? null : FEST_GRUENDE.ruf.replace('{ruf}', String(ruf));
}

/** Prüft eine Einladung zum Hoffest; Grund oder `null`. */
export function pruefeEigenesFest(stand: Spielstand, a: Ausschreibung): string | null {
  const grund = festGrund(stand) ?? festStufeGrund(stand, a.stufe);
  if (grund) return grund;
  const hoechstens = FEST_STUFE[a.stufe].gaesteHoechstens;
  const gaeste = new Set(a.gaeste);
  if (gaeste.size === 0) return FEST_GRUENDE.keinGast;
  if ([...gaeste].some((id) => !moeglicheGaeste(stand).includes(id))) return FEST_GRUENDE.unbekannterGast;
  if (gaeste.size > hoechstens) return FEST_GRUENDE.zuVieleGaeste.replace('{anzahl}', String(hoechstens));
  return stand.gestuet.geld < festkosten(stand, a.stufe, gaeste.size).gesamt ? FEST_GRUENDE.geld : null;
}

/** Lädt zum Hoffest ein: bezahlt alles und setzt den Termin (`naechsterFesttermin`). */
export function richteFestAus(stand: Spielstand, a: Ausschreibung): Spielstand {
  const grund = pruefeEigenesFest(stand, a);
  if (grund) throw new Spielfehler('festNichtMoeglich', grund);
  const gaeste = RIVALEN_MIT_GESICHT.filter((id) => a.gaeste.includes(id));
  return {
    ...stand,
    gestuet: { ...stand.gestuet, geld: stand.gestuet.geld - festkosten(stand, a.stufe, gaeste.length).gesamt },
    eigenesFest: { stufe: a.stufe, art: a.art, gaeste, woche: naechsterFesttermin(stand.woche) },
  };
}

/** Das angesetzte Fest mit allem, was der Kalender zeigt; `null`, wenn keines bevorsteht. */
export function angesetztesFest(stand: Spielstand): { readonly woche: number; readonly name: string; readonly art: string; readonly gaeste: readonly RivaleId[] } | null {
  const e = stand.eigenesFest;
  if (!e || e.woche < stand.woche) return null;
  return { woche: e.woche, name: FEST_STUFE[e.stufe].name, art: FEST_ART[e.art].name, gaeste: e.gaeste };
}

function gastName(id: RivaleId): string {
  const z = zuechter(id);
  return z ? zuechterName(z) : rivalenGestuet(id);
}

/** Brief des Stallburschen, wenn die Woche des Fests beginnt; sonst unverändert. */
export function meldeEigenesFest(stand: Spielstand): Spielstand {
  const e = stand.eigenesFest;
  if (e?.woche !== stand.woche) return stand;
  return schreibeBrief(stand, {
    art: 'einladung', absender: ABSENDER.stallbursche, betreff: FEST_BRIEF.betreff, aufnahmen: aufnahmen(sprichHoffest()), festtagId: baueEigenesFest(e.woche, e).id,
    text: `${FEST_BRIEF.text.replace('{gaeste}', aufzaehlung(e.gaeste.map(gastName)))}\n\n${briefschluss(JOST_BRIEF.gruss, JOST_BRIEF.name)}`,
  });
}

/**
 * Nach dem Fest (`woche` ist die eben beendete Woche): Ruf bis zum Deckel der Stufe, ein besseres Verhältnis zu allen
 * Gästen und der Dankesbrief eines Gasts (eigener Zufallsstrom).
 */
export function beendeEigenesFest(stand: Spielstand, woche: number): Spielstand {
  const e = stand.eigenesFest;
  if (e?.woche !== woche) return stand;
  const def = FEST_STUFE[e.stufe];
  const ruf = festRuf(stand, e.stufe);
  let s: Spielstand = { ...stand, gestuet: { ...stand.gestuet, ruf: stand.gestuet.ruf + ruf } };
  for (const id of e.gaeste) s = mitVerhaeltnis(s, id, def.verhaeltnis);
  const folgen = [
    ...(ruf > 0 ? [`Ruf +${ruf}`] : [FEST_OHNE_RUF]),
    ...e.gaeste.flatMap((id) => {
      const v = rivalenVerhaeltnis(s, id);
      return v ? [`${gastName(id)}: Verhältnis +${def.verhaeltnis}, ${v.name}`] : [];
    }),
  ];
  const schreiber = festerZufall(stand.zufall.seed, `hoffest-dank:${woche}`).auswahl(e.gaeste);
  return schreibeFestdank(s, schreiber, folgen);
}
