/**
 * Besuch auf dem Gestüt (ADR 0054): Ab und zu kündigt sich jemand an und möchte einen bestimmten Drachen sehen. Der
 * Spieler zeigt einen passenden (`zeigeBesuch`), sagt ab (`sageBesuchAb`) oder lässt die Frist verstreichen; nur das
 * Zeigen hat Folgen. Gespeichert ist allein der letzte Besuch (`Spielstand.besuch`), ob er vorbei ist, folgt aus der Woche.
 */
import { erfuelltWunsch } from './auftraege.ts';
import { tagesBindung } from './besondere-tage.ts';
import {
  BESUCH_GAESTE, BESUCH_GAESTE_IDS, BESUCH_GEWICHT, BESUCH_GRUENDE, BESUCH_JUNGTIER, BESUCH_REGELN, BESUCH_WUNSCH_TEXT,
  type BesuchsBrief, type BesuchsGast, type BesuchsGastDef, type BesuchsWunsch, DORFKINDER, DORFKINDER_GEWICHT,
} from './daten/besuch.ts';
import type { RivaleId } from './daten/wettbewerb.ts';
import { mitLebensbuch, wesenZuege } from './drachenleben.ts';
import { festtagDerWoche } from './festtage.ts';
import {
  artBezeichnung, eigeneDrachen, festerZufall, fuelleText, hauptart, istEigen, kalender, lebensphase, mitDrache, mitZeitraumEreignis,
} from './grundlagen.ts';
import { briefschluss, schreibeBrief } from './post.ts';
import { rivalenGestuet, zuechter, zuechterName } from './rivalen.ts';
import { mitVerhaeltnis, rivalenVerhaeltnis } from './rivalen-verhaeltnis.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichBesuchsbrief, sprichSzene } from './sprechtexte.ts';
import { type Besuch, type Drache, Spielfehler, type Spielstand } from './typen.ts';
import { abwesenheitsGrund } from './unterwegs.ts';

// ---------------------------------------------------------------- Gäste und Wünsche

/** Der Rivale hinter einem Gast; `null` bei den Dorfkindern. */
export function besuchsRivale(gast: BesuchsGast): RivaleId | null {
  return gast === 'dorfkinder' ? null : gast;
}

interface Auftritt {
  readonly name: string;
  readonly rolle: string;
  readonly gruss: string;
  readonly unterschrift: string;
}

function auftritt(gast: BesuchsGast): Auftritt {
  const rivale = besuchsRivale(gast);
  if (rivale === null) return DORFKINDER;
  const z = zuechter(rivale)!;
  return { name: zuechterName(z), rolle: rivalenGestuet(rivale), gruss: z.gruss, unterschrift: z.unterschrift };
}

/** Der Wunsch in Worten, im Akkusativ („einen goldenen Drachen“). */
export function besuchsWunschText(w: BesuchsWunsch): string {
  switch (w.art) {
    case 'farbe': return BESUCH_WUNSCH_TEXT.farbe[w.wert];
    case 'muster': return BESUCH_WUNSCH_TEXT.muster[w.wert];
    case 'schillern': return BESUCH_WUNSCH_TEXT.schillern;
    case 'drachenart': return BESUCH_WUNSCH_TEXT.drachenart[w.wert];
    case 'wesen': return BESUCH_WUNSCH_TEXT.wesen[w.wert];
    case 'jungtier': return BESUCH_WUNSCH_TEXT.jungtier;
    case 'sieger': return BESUCH_WUNSCH_TEXT.sieger;
    default: return w satisfies never;
  }
}

/** Erfüllt der Drache den Wunsch in dieser Woche? (ohne Rücksicht darauf, ob er da ist) */
export function erfuelltBesuchswunsch(d: Drache, woche: number, w: BesuchsWunsch): boolean {
  switch (w.art) {
    case 'farbe':
    case 'muster':
    case 'schillern':
      return erfuelltWunsch(d, woche, w);
    case 'drachenart': return hauptart(d.artanteile) === w.wert;
    case 'wesen': return wesenZuege(d).includes(w.wert);
    case 'jungtier': return BESUCH_JUNGTIER[lebensphase(d, woche)];
    case 'sieger': return d.titel.some((t) => t.art === 'sieger');
    default: return w satisfies never;
  }
}

// ---------------------------------------------------------------- Der laufende Besuch

/** Letzte Woche, in der der Gast noch vorbeischaut. */
export function besuchBis(b: Pick<Besuch, 'woche'>): number {
  return b.woche + BESUCH_REGELN.frist;
}

export type BesuchsStatus = 'offen' | 'gezeigt' | 'abgesagt' | 'verstrichen';

function status(stand: Spielstand, b: Besuch): BesuchsStatus {
  switch (b.ausgang.art) {
    case 'offen': return stand.woche > besuchBis(b) ? 'verstrichen' : 'offen';
    case 'gezeigt': return 'gezeigt';
    case 'abgesagt': return 'abgesagt';
    default: return b.ausgang satisfies never;
  }
}

/** Der Besuch, der gerade auf einen Drachen wartet, oder `null`. */
export function offenerBesuch(stand: Spielstand): Besuch | null {
  const b = stand.besuch;
  return b && status(stand, b) === 'offen' ? b : null;
}

export interface BesuchsKandidat {
  readonly drachenId: string;
  readonly name: string;
  readonly art: string;
  /** Warum er sich jetzt nicht zeigen kann, sonst `null`. */
  readonly grund: string | null;
}

export interface BesuchInfo {
  readonly gast: BesuchsGast;
  readonly rivale: RivaleId | null;
  readonly name: string;
  readonly rolle: string;
  /** Der Wunsch im Akkusativ. */
  readonly wunsch: string;
  /** Wer kommt und warum, mit seiner Aufnahme. */
  readonly anlass: { readonly text: string; readonly aufnahmen: readonly string[] };
  readonly status: BesuchsStatus;
  /** Woche der Ankündigung und letzte Woche der Frist (absolut). */
  readonly woche: number;
  readonly bis: number;
  /** Alle eigenen Drachen, die den Wunsch erfüllen (nur solange der Besuch offen ist). */
  readonly kandidaten: readonly BesuchsKandidat[];
  /** Nach dem Zeigen: der Drache und der Moment in Worten. */
  readonly moment: { readonly drachenId: string; readonly name: string; readonly text: string; readonly aufnahmen: readonly string[]; readonly folgen: readonly string[] } | null;
}

const nameVon = (d: Drache): string => fuelleText('{name}', d);

/** Der Brief, mit dem sich der Gast angekündigt hat; Anlass und Moment gehören dazu. */
function briefVon(b: Besuch): BesuchsBrief {
  const def: BesuchsGastDef = BESUCH_GAESTE[b.gast];
  return def.briefe[b.brief ?? 0]!;
}

function moment(stand: Spielstand, b: Besuch): BesuchInfo['moment'] {
  if (b.ausgang.art !== 'gezeigt') return null;
  const d = stand.drachen[b.ausgang.drachenId];
  if (!d) return null;
  const text = briefVon(b).moment;
  const rivale = besuchsRivale(b.gast);
  const v = rivale ? rivalenVerhaeltnis(stand, rivale) : null;
  return {
    drachenId: d.id, name: nameVon(d), text: fuelleText(text, d), aufnahmen: aufnahmen(sprichSzene(text)),
    folgen: [`${nameVon(d)}: Bindung gestärkt`, ...(v ? [`${auftritt(b.gast).name}: Verhältnis ${v.name}`] : [])],
  };
}

/** Der letzte Besuch mit allem, was die Oberfläche zeigt; `null`, wenn noch nie jemand kam. */
export function besuchInfo(stand: Spielstand): BesuchInfo | null {
  const b = stand.besuch;
  if (!b) return null;
  const wer = auftritt(b.gast);
  const st = status(stand, b);
  return {
    gast: b.gast, rivale: besuchsRivale(b.gast), name: wer.name, rolle: wer.rolle, wunsch: besuchsWunschText(b.wunsch), status: st,
    anlass: { text: briefVon(b).anlass, aufnahmen: aufnahmen(sprichSzene(briefVon(b).anlass)) },
    woche: b.woche, bis: besuchBis(b),
    kandidaten: st !== 'offen' ? [] : eigeneDrachen(stand)
      .filter((d) => erfuelltBesuchswunsch(d, stand.woche, b.wunsch))
      .map((d) => ({ drachenId: d.id, name: nameVon(d), art: artBezeichnung(d.artanteile), grund: pruefeBesuchZeigen(stand, d.id) })),
    moment: moment(stand, b),
  };
}

// ---------------------------------------------------------------- Aktionen

/** Prüft, ob sich dieser Drache dem Besuch zeigen kann; Grund oder `null`. Geschonte Drachen dürfen (Zeigen strengt nicht an). */
export function pruefeBesuchZeigen(stand: Spielstand, drachenId: string): string | null {
  if (stand.besuch?.ausgang.art === 'gezeigt') return BESUCH_GRUENDE.schonGezeigt;
  const b = offenerBesuch(stand);
  if (!b) return BESUCH_GRUENDE.keinBesuch;
  const d = stand.drachen[drachenId];
  if (!d || !istEigen(d)) return BESUCH_GRUENDE.fremd;
  if (!erfuelltBesuchswunsch(d, stand.woche, b.wunsch)) return BESUCH_GRUENDE.passtNicht.replace('{wunsch}', besuchsWunschText(b.wunsch));
  return abwesenheitsGrund(stand, drachenId);
}

/** Zeigt dem Besuch einen Drachen: Bindung, bei einem Züchter Verhältnis, ein Eintrag im Lebensbuch. Einmal je Besuch. */
export function zeigeBesuch(stand: Spielstand, drachenId: string): Spielstand {
  const grund = pruefeBesuchZeigen(stand, drachenId);
  if (grund) throw new Spielfehler('besuchNichtMoeglich', grund);
  const b = offenerBesuch(stand)!;
  const def: BesuchsGastDef = BESUCH_GAESTE[b.gast];
  const vorher = stand.drachen[drachenId]!;
  const gebucht = mitLebensbuch(vorher, { woche: stand.woche, art: 'besuch', text: fuelleText(def.lebensbuch, vorher) });
  const s = mitDrache(stand, tagesBindung(gebucht, stand.woche, def.bindung).drache);
  const rivale = besuchsRivale(b.gast);
  const t = rivale ? mitVerhaeltnis(s, rivale, def.verhaeltnis) : s;
  return mitZeitraumEreignis({ ...t, besuch: { ...b, ausgang: { art: 'gezeigt', drachenId } } }, {
    art: 'besuch', text: `${auftritt(b.gast).name}: Besuch bei ${nameVon(vorher)}.`, drachenId,
  });
}

/** Prüft, ob es einen Besuch abzusagen gibt; Grund oder `null`. */
export function pruefeBesuchAbsagen(stand: Spielstand): string | null {
  return offenerBesuch(stand) ? null : BESUCH_GRUENDE.keinBesuch;
}

/** Sagt den Besuch ab. Ohne Folgen; der nächste kommt so spät, als wäre dieser gekommen. */
export function sageBesuchAb(stand: Spielstand): Spielstand {
  const grund = pruefeBesuchAbsagen(stand);
  if (grund) throw new Spielfehler('besuchNichtMoeglich', grund);
  return { ...stand, besuch: { ...stand.besuch!, ausgang: { art: 'abgesagt' } } };
}

// ---------------------------------------------------------------- Wochenlauf

/** Wünsche eines Gasts, die ein anwesender Drache jetzt erfüllt und am Ende der Frist noch erfüllte. */
function erfuellbareWuensche(stand: Spielstand, gast: BesuchsGast): readonly BesuchsWunsch[] {
  const da = eigeneDrachen(stand).filter((d) => abwesenheitsGrund(stand, d.id) === null);
  const def: BesuchsGastDef = BESUCH_GAESTE[gast];
  return def.wuensche.filter((w) => da.some((d) => erfuelltBesuchswunsch(d, stand.woche, w) && erfuelltBesuchswunsch(d, besuchBis(stand), w)));
}

/** Gewicht eines Gasts in der Auslosung; 0, wenn das Gestüt ihm noch nicht begegnet ist. */
function gewicht(stand: Spielstand, gast: BesuchsGast): number {
  const rivale = besuchsRivale(gast);
  if (rivale === null) return DORFKINDER_GEWICHT;
  const v = rivalenVerhaeltnis(stand, rivale);
  return v ? BESUCH_GEWICHT[v.stufe] : 0;
}

/**
 * Wochenwechsel: Vielleicht kündigt sich ein Besuch an (eigener Zufallsstrom je Woche). Nie in einer Festwoche, nie vor
 * `BESUCH_REGELN.abstand` Wochen seit dem letzten und nur mit einem Wunsch, den das Gestüt erfüllen kann.
 */
export function besuchImWochenwechsel(stand: Spielstand): Spielstand {
  const letzter = stand.besuch;
  if (stand.woche < BESUCH_REGELN.abWoche || (letzter && stand.woche - letzter.woche < BESUCH_REGELN.abstand)) return stand;
  if (festtagDerWoche(stand, stand.woche)) return stand;
  const z = festerZufall(stand.zufall.seed, `besuch:W${stand.woche}`);
  if (!z.chance(BESUCH_REGELN.chanceJeWoche)) return stand;

  // Die ganze Frist zählt: Wer im Spätherbst schreibt, kommt vielleicht erst im Winter
  const zeiten = [stand.woche, besuchBis(stand)].map((w) => kalender(w).jahreszeit);
  const kommt = (gast: BesuchsGast): boolean => {
    const { nichtIm }: BesuchsGastDef = BESUCH_GAESTE[gast];
    return !zeiten.some((z) => nichtIm?.includes(z));
  };
  const alle = BESUCH_GAESTE_IDS
    .filter(kommt)
    .map((gast) => ({ gast, gewicht: gewicht(stand, gast), wuensche: erfuellbareWuensche(stand, gast) }))
    .filter((x) => x.gewicht > 0 && x.wuensche.length > 0);
  const andere = alle.filter((x) => x.gast !== letzter?.gast);
  const lose = (andere.length > 0 ? andere : alle).flatMap((x) => Array.from({ length: x.gewicht }, () => x));
  if (lose.length === 0) return stand;
  const { gast, wuensche } = z.auswahl(lose);
  const wunsch = z.auswahl(wuensche);

  const def: BesuchsGastDef = BESUCH_GAESTE[gast];
  const brief = z.auswahl(def.briefe);
  const wer = auftritt(gast);
  return schreibeBrief({ ...stand, besuch: { gast, wunsch, brief: def.briefe.indexOf(brief), woche: stand.woche, ausgang: { art: 'offen' } } }, {
    art: 'besuch', absender: wer.name, betreff: brief.betreff,
    text: `${fuelleText(brief.text, null, { wunsch: besuchsWunschText(wunsch) })}\n\n${briefschluss(wer.gruss, wer.unterschrift)}`,
    aufnahmen: aufnahmen(sprichBesuchsbrief(gast, brief.text)),
  });
}
