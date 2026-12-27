/**
 * Halter und Schlupfbriefe (ADR 0012 „Jedes Ei erzählt“): Kein Ei wird verworfen. Jedes Ei, das nicht zu Hause
 * ausgebrütet wird, geht an einen benannten Halter, brütet dort zwei Wochen mit der normalen Schlupfchance und
 * schlüpft. Der Spieler bekommt einen Schlupfbrief (bzw. die Nachricht, dass das Ei taub war); der Halter gibt den
 * Rufnamen, der Zwingername bleibt. Der Erlös für das Ei bleibt wie bisher (`eiPreis`).
 *
 * Nachzucht bei Haltern (Status `halter`) altert und nimmt Abschied wie eigene Drachen, braucht aber keine Pflege.
 * Eigene Drachen jeden Alters lassen sich an einen Halter vermitteln (etwa 80 % des Händlerpreises, Ruf +1).
 * Was die Geräte gezeigt haben (im Ei bzw. vor der Vermittlung), bleibt bekannt (`Drache.befund`).
 */
import type { Aussehen } from '../aussehen.ts';
import { trageEin } from '../abstammung.ts';
import { bestimmeGeschlecht } from '../genetik/vererbung.ts';
import type { Zufall } from '../zufall.ts';
import { BRUT } from './daten/aufzucht.ts';
import { HALTER, HALTER_BRUT, type HalterDef, VERMITTLUNG } from './daten/zucht.ts';
import { ABGABE_TEXTE } from './daten/wirtschaft.ts';
import { mitLebensbuch, vollerName } from './drachenleben.ts';
import { schluepfling } from './erzeugung.ts';
import {
  WOCHEN_JE_JAHR, alterInWochen, aussehenVon, eigenerDrache, festerWert, festerZufall, fuelleText, geraeteAmEi, idNummer, istEigen, lebensendeAlter,
  gibZuwendungFrei, lebtInDerLinie, letzterImStall, mitDrache, zufallsname,
} from './grundlagen.ts';
import { verkaufspreis } from './markt.ts';
import { briefschluss, schreibeBrief } from './post.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichHalterbrief } from './sprechtexte.ts';
import { zuchtRuf } from './wettbewerb.ts';
import {
  type Brief, type Drache, type Ei, type EiBesonderheit, type Ereignis, type GeraetId, type HalterEi, type Spielstand,
  Spielfehler,
} from './typen.ts';
import { genGeraete } from './wissen.ts';
import { eiPreis, kennzeichenFuer, schlupfchance } from './zucht.ts';
import { abwesenheitsGrund } from './unterwegs.ts';

/** Halter zu einer ID. */
export function halterDef(id: string): HalterDef {
  const h = HALTER.find((x) => x.id === id);
  if (!h) throw new Spielfehler('unbekannterHalter', `Halter ${id} gibt es nicht.`);
  return h;
}

/** Halter für ein Ei bzw. einen Drachen: fest aus Weltsamen und Schlüssel (ohne den Zufallszustand zu verbrauchen). */
export function waehleHalter(stand: Spielstand, schluessel: string): HalterDef {
  return HALTER[Math.floor(festerWert(stand.zufall.seed, `halter:${schluessel}`) * HALTER.length)]!;
}

/** Halter, an den ein Ei ginge (Abgabe oder Eierkiste): steht schon vor der Entscheidung fest. */
export function halterFuerEi(stand: Spielstand, eiId: string): HalterDef {
  return waehleHalter(stand, eiId);
}

/** Halter, zu dem ein Drache vermittelt würde: steht schon vor der Entscheidung fest. */
export function halterFuerVermittlung(stand: Spielstand, drachenId: string): HalterDef {
  return waehleHalter(stand, `vermittlung:${drachenId}`);
}

/** Drachen der eigenen Linie, die bei einem Halter leben. */
export function nachzuchtBeiHaltern(stand: Spielstand): Drache[] {
  return Object.values(stand.drachen).filter((d) => d.status === 'halter').sort((a, b) => idNummer(a.id) - idNummer(b.id));
}

// ---------------------------------------------------------------- Ei abgeben

/** Gibt ein Ei an einen Halter ab; der Erlös fließt sofort. Eier im Nest lassen sich auch abgeben. */
function uebergibEi(stand: Spielstand, e: Ei, halter: HalterDef): { stand: Spielstand; erloes: number } {
  const erloes = eiPreis(stand, e.id);
  const { [e.id]: _, ...eier } = stand.eier;
  const halterEi: HalterEi = {
    ei: { ...e, zustand: 'nest', brutBeginn: stand.woche, schlupfWoche: stand.woche + HALTER_BRUT.wochen, brutmodus: HALTER_BRUT.modus },
    halter: halter.id, abgegeben: stand.woche, schlupfWoche: stand.woche + HALTER_BRUT.wochen, befund: geraeteAmEi(stand),
  };
  return {
    stand: {
      ...stand,
      eier,
      gestuet: { ...stand.gestuet, geld: stand.gestuet.geld + erloes },
      zucht: { ...stand.zucht, halterEier: [...stand.zucht.halterEier, halterEi] },
    },
    erloes,
  };
}

/**
 * Gibt ein Ei an einen Halter ab (kleiner Erlös wie bisher, mehr bei Eltern mit Titeln). Das Ei schlüpft dort nach
 * zwei Wochen; dann kommt ein Schlupfbrief. Prüfung: `pruefeEiAbgabe`.
 */
export function gibEiAb(stand: Spielstand, eiId: string): { stand: Spielstand; erloes: number; halter: HalterDef } {
  const e = stand.eier[eiId];
  if (!e) throw new Spielfehler('unbekanntesEi', `Ei ${eiId} gibt es nicht (mehr).`);
  const halter = halterFuerEi(stand, eiId);
  return { ...uebergibEi(stand, e, halter), halter };
}

/** Eier bei Haltern (für Anzeigen: wer brütet was bis wann). */
export function eierBeiHaltern(stand: Spielstand): readonly { readonly eiId: string; readonly halter: HalterDef; readonly schlupfWoche: number }[] {
  return stand.zucht.halterEier.map((h) => ({ eiId: h.ei.id, halter: halterDef(h.halter), schlupfWoche: h.schlupfWoche }));
}

// ---------------------------------------------------------------- Schlupf bei Haltern

/** Rufname vom Halter: fest aus dem Weltsamen, ohne Doppelung in der lebenden Linie. */
function rufnameVomHalter(stand: Spielstand, eiId: string): string {
  const z = festerZufall(stand.zufall.seed, `rufname:${eiId}`);
  const vergeben = new Set(Object.values(stand.drachen).filter(lebtInDerLinie).map((d) => d.rufname.toLocaleLowerCase('de')));
  let name = zufallsname(z);
  for (let i = 0; i < 20 && vergeben.has(name.toLocaleLowerCase('de')); i++) name = zufallsname(z);
  return name;
}

function schlupfText(stand: Spielstand, h: HalterEi, halter: HalterDef, kind: Drache | null, besonderheit: EiBesonderheit | undefined): string {
  const name = (id: string) => stand.drachen[id]?.rufname ?? id;
  const eltern = `${name(h.ei.mutter)} und ${name(h.ei.vater)}`;
  const gruss = briefschluss(halter.gruss, halter.name);
  if (!kind) {
    return `Leider ist das Ei von ${eltern} nicht geschlüpft. Ich habe es zwei Wochen gewärmt und gewendet. `
      + `Es sollte wohl nicht sein.\n\n${gruss}`;
  }
  const w = kind.geschlecht === 'weiblich';
  const akzent = fuelleText(halter.schlupfSatz, kind);
  return `Aus dem Ei von ${eltern} ist ${w ? 'ein Weibchen' : 'ein Männchen'} geschlüpft! `
    + `Ich nenne ${w ? 'sie' : 'ihn'} ${kind.rufname}, also ${kind.name}. ${akzent}`
    + (besonderheit ? ` Und das Schönste: ${besonderheit.text}` : '')
    + ` Ein Bild liegt bei.\n\n${gruss}`;
}

/** Ein Ei schlüpft beim Halter (oder ist taub): Drache mit Status `halter`, Stammbaum, Lebensbuch, Schlupfbrief. */
function schluepfeBeimHalter(stand: Spielstand, h: HalterEi, zufall: Zufall): { stand: Spielstand; ereignisse: Ereignis[] } {
  const halter = halterDef(h.halter);
  const e = h.ei;
  let s: Spielstand = { ...stand, zucht: { ...stand.zucht, halterEier: stand.zucht.halterEier.filter((x) => x.ei.id !== e.id) } };
  const mutterName = s.drachen[e.mutter]?.rufname ?? e.mutter;
  if (!e.schlupfSicher && !zufall.chance(schlupfchance(e))) {
    s = schreibeBrief(s, {
      art: 'schlupfbrief', absender: halter.name, betreff: `Ein taubes Ei von ${mutterName}`, eiId: e.id, halterId: halter.id,
      text: schlupfText(s, h, halter, null, undefined), aufnahmen: aufnahmen(sprichHalterbrief(halter, 'taub')),
    });
    return { stand: s, ereignisse: [{ art: 'taubesEi', text: `Bei ${halter.name} ist ein Ei von ${mutterName} taub geblieben.` }] };
  }
  const { geschlecht, umgekehrt } = bestimmeGeschlecht(e.genom, BRUT.modi[HALTER_BRUT.modus].temperatur, zufall);
  const kennzeichen = kennzeichenFuer(s, e.id);
  const roh = schluepfling(e, { mutter: s.drachen[e.mutter], vater: s.drachen[e.vater] }, kennzeichen, geschlecht, umgekehrt, s.woche, zufall.abzweigen());
  const rufname = rufnameVomHalter(s, e.id);
  const ort = `${halter.name} in ${halter.ort}`;
  const kind: Drache = {
    ...roh, rufname, name: vollerName(s, roh, rufname), benannt: true, status: 'halter',
    beiHalter: { id: halter.id, seit: s.woche, weg: 'ei' },
    ...(h.befund.length > 0 ? { befund: h.befund } : {}),
    lebensbuch: [
      { woche: s.woche, art: 'schlupf', text: `Geschlüpft bei ${ort} (${geschlecht === 'weiblich' ? 'Weibchen' : 'Männchen'}).`, bezug: e.id },
      { woche: s.woche, art: 'namensgebung', text: `Bekommt von ${halter.name} den Namen ${rufname}.` },
    ],
  };
  s = mitDrache({ ...s, stammbaum: trageEin(s.stammbaum, kind.id, { mutter: e.mutter, vater: e.vater }) }, kind);
  for (const elternId of [e.mutter, e.vater]) {
    const el = s.drachen[elternId];
    if (el && el.status !== 'fremd') s = mitDrache(s, mitLebensbuch(el, { woche: s.woche, art: 'nachkommen', text: `Nachwuchs bei ${ort} geschlüpft: ${rufname}.`, bezug: kind.id }));
  }
  s = schreibeBrief(s, {
    art: 'schlupfbrief', absender: halter.name, betreff: `${rufname} ist geschlüpft`, drachenId: kind.id, eiId: e.id, halterId: halter.id,
    text: schlupfText(s, h, halter, kind, e.besonderheit), aufnahmen: aufnahmen(sprichHalterbrief(halter, 'schlupf')),
  });
  const ereignisse: Ereignis[] = [{ art: 'schlupfbrief', text: `Bei ${halter.name} ist ${rufname} geschlüpft.`, drachenId: kind.id }];
  if (e.besonderheit) ereignisse.push({ art: 'mutation', text: `Etwas Besonderes bei ${rufname}: ${e.besonderheit.text}`, drachenId: kind.id });
  return { stand: s, ereignisse };
}

/**
 * Wochenwechsel bei den Haltern: Ungebrütete Eier, die zwei Wochen gelagert haben, gehen an einen Halter (mit Erlös);
 * Eier bei Haltern schlüpfen nach zwei Wochen (Schlupfbrief).
 */
export function halterWoche(stand: Spielstand, zufall: Zufall): { stand: Spielstand; ereignisse: Ereignis[]; erloes: number } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  let erloes = 0;
  for (const e of Object.values(s.eier).filter((x) => x.zustand === 'gelagert' && s.woche - x.gelegt >= BRUT.lagerWochen).sort((a, b) => idNummer(a.id) - idNummer(b.id))) {
    const halter = halterFuerEi(s, e.id);
    const r = uebergibEi(s, e, halter);
    s = r.stand;
    erloes += r.erloes;
    ereignisse.push({ art: 'eiAbgegeben', text: `Ein Ei von ${s.drachen[e.mutter]?.rufname ?? e.mutter} ging für ${r.erloes} Gold an ${halter.name}.` });
  }
  for (const h of [...s.zucht.halterEier].sort((a, b) => idNummer(a.ei.id) - idNummer(b.ei.id))) {
    if (h.schlupfWoche > s.woche) continue;
    const r = schluepfeBeimHalter(s, h, zufall);
    s = r.stand;
    ereignisse.push(...r.ereignisse);
  }
  return { stand: s, ereignisse, erloes };
}

/** Nachzucht bei Haltern nimmt am Lebensende Abschied (eingetragene Tiere mit Brief des Halters); ruht im Modus „Ohne Abschied“. */
export function abschiedBeiHaltern(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[] } {
  if (stand.einstellungen.ohneAbschied) return { stand, ereignisse: [] };
  let s = stand;
  const ereignisse: Ereignis[] = [];
  for (const d of nachzuchtBeiHaltern(s)) {
    if (alterInWochen(d, s.woche) < lebensendeAlter(d)) continue;
    const jahre = Math.floor(alterInWochen(d, s.woche) / WOCHEN_JE_JAHR);
    const eingetragen = s.zucht.zuchtbuch.includes(d.id);
    s = mitDrache(s, mitLebensbuch({ ...d, status: 'verabschiedet' }, { woche: s.woche, art: 'abschied', text: `Fliegt mit ${jahre} Jahren ein letztes Mal zur Drachenruh.` }));
    if (!eingetragen) continue;
    s = { ...s, zucht: { ...s.zucht, zuchtbuch: s.zucht.zuchtbuch.filter((id) => id !== d.id) } };
    const halter = d.beiHalter ? halterDef(d.beiHalter.id) : null;
    s = schreibeBrief(s, {
      art: 'abschied', absender: halter?.name ?? 'Ein Halter', betreff: `Abschied von ${d.rufname}`, drachenId: d.id, halterId: halter?.id,
      text: `${d.name} ist mit ${jahre} Jahren zur Drachenruh geflogen. Es waren gute Jahre${halter ? ` in ${halter.ort}` : ''}. `
        + `Danke, dass ${d.geschlecht === 'weiblich' ? 'sie' : 'er'} bei uns sein durfte.\n\n`
        + (halter ? briefschluss(`In Dankbarkeit grüßt aus ${halter.ort}`, halter.name) : 'In Dankbarkeit'),
      folgen: ['Ein Platz im Zuchtbuch ist frei'],
      ...(halter ? { aufnahmen: aufnahmen(sprichHalterbrief(halter, 'abschied')) } : {}),
    });
    ereignisse.push({ art: 'abschied', text: `${d.rufname} ist bei ${halter?.name ?? 'einem Halter'} zur Drachenruh geflogen.`, drachenId: d.id });
  }
  return { stand: s, ereignisse };
}

// ---------------------------------------------------------------- Vermittlung

/** Erlös einer Vermittlung an einen Halter: etwa 80 % des Händlerpreises (`VERMITTLUNG`). */
export function vermittlungspreis(stand: Spielstand, drachenId: string): number {
  return Math.round(verkaufspreis(stand, drachenId) * VERMITTLUNG.preisAnteil);
}

/** Prüft eine Vermittlung; liefert den Grund oder `null`. */
export function pruefeVermittlung(stand: Spielstand, drachenId: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d || !istEigen(d)) return 'Der Drache gehört nicht zum Gestüt.';
  const weg = abwesenheitsGrund(stand, drachenId);
  if (weg) return weg;
  if (stand.wettbewerb.offeneStarts.some((x) => x.drachenId === drachenId)) return `${d.rufname} ist für einen Start angemeldet.`;
  return letzterImStall(stand, drachenId) ? ABGABE_TEXTE.letzterDrache : null;
}

/**
 * Vermittelt einen eigenen Drachen (jeden Alters, auch aus der Kinderstube) an einen Halter: etwa 80 % des
 * Händlerpreises und Ruf +1 (unter dem Deckel für Zucht und Handel, `zuchtRuf`; `rufGedeckelt`, wenn er ausbleibt). Das Tier bleibt als Nachzucht sichtbar und lässt sich ins Zuchtbuch eintragen (wenn es
 * aus eigener Zucht stammt). Was die Geräte jetzt zeigen, bleibt bekannt.
 */
export function vermittleDrache(
  stand: Spielstand, drachenId: string,
): { stand: Spielstand; erloes: number; rufAenderung: number; rufGedeckelt: boolean; halter: HalterDef } {
  const grund = pruefeVermittlung(stand, drachenId);
  if (grund) throw new Spielfehler('vermittlungNichtMoeglich', grund);
  const d = eigenerDrache(stand, drachenId);
  const halter = halterFuerVermittlung(stand, drachenId);
  const erloes = vermittlungspreis(stand, drachenId);
  const befund: GeraetId[] = [...new Set<GeraetId>([...(d.befund ?? []), ...genGeraete(stand)])];
  const { kinderstube: _, ...ohneKinderstube } = d;
  const neu: Drache = mitLebensbuch(
    { ...ohneKinderstube, status: 'halter', planId: null, beiHalter: { id: halter.id, seit: stand.woche, weg: 'vermittelt' }, ...(befund.length > 0 ? { befund } : {}) },
    { woche: stand.woche, art: 'abgabe', text: `An ${halter.name} in ${halter.ort} vermittelt (${erloes} Gold).` },
  );
  const ruf = zuchtRuf(stand, VERMITTLUNG.ruf);
  const rufAenderung = ruf.ruf;
  const s: Spielstand = gibZuwendungFrei({
    ...stand,
    gestuet: { ...stand.gestuet, geld: stand.gestuet.geld + erloes, ruf: Math.min(100, Math.max(0, stand.gestuet.ruf + rufAenderung)) },
  }, drachenId, `${d.rufname} lebt jetzt bei ${halter.name}.`);
  return { stand: mitDrache(s, neu), erloes, rufAenderung, rufGedeckelt: ruf.gedeckelt, halter };
}

// ---------------------------------------------------------------- Schlupfbrief für die App

export interface SchlupfbriefInfo {
  readonly brief: Brief;
  readonly halter: HalterDef | null;
  /** `false`: Das Ei war taub. */
  readonly geschluepft: boolean;
  /** Der Schlüpfling (nur bei Schlupf): Aussehen beim Schlupf zum Zeichnen und heute. */
  readonly drache: {
    readonly id: string;
    readonly name: string;
    readonly rufname: string;
    readonly kennzeichen: string;
    readonly geschlecht: Drache['geschlecht'];
    readonly aussehenBeimSchlupf: Aussehen;
    readonly aussehen: Aussehen;
    /** Lebt noch (beim Halter oder inzwischen wieder im Gestüt)? */
    readonly lebt: boolean;
    readonly eingetragen: boolean;
  } | null;
  readonly besonderheit: EiBesonderheit | null;
}

/** Alles für die Darstellung eines Schlupfbriefs: Halter, Bild des Schlüpflings bzw. taubes Ei. */
export function schlupfbriefInfo(stand: Spielstand, briefId: string): SchlupfbriefInfo {
  const brief = stand.post.find((b) => b.id === briefId);
  if (!brief || brief.art !== 'schlupfbrief') throw new Spielfehler('keinSchlupfbrief', `Brief ${briefId} ist kein Schlupfbrief.`);
  const halter = brief.halterId ? HALTER.find((h) => h.id === brief.halterId) ?? null : null;
  const d = brief.drachenId ? stand.drachen[brief.drachenId] : undefined;
  return {
    brief, halter, geschluepft: d !== undefined,
    drache: d ? {
      id: d.id, name: d.name, rufname: d.rufname, kennzeichen: d.kennzeichen, geschlecht: d.geschlecht,
      aussehenBeimSchlupf: aussehenVon(d, d.geschluepft), aussehen: aussehenVon(d, stand.woche), lebt: lebtInDerLinie(d),
      eingetragen: stand.zucht.zuchtbuch.includes(d.id),
    } : null,
    besonderheit: d?.besonderheit ?? null,
  };
}
