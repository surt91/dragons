/**
 * Zuchtbuch (ADR 0012): höchstens zwölf eingetragene Halter-Tiere aus eigener Zucht. Eingetragene Tiere zählen für
 * den Farbschlag, eingetragene Männchen können zurückdecken, und ihre Halter schreiben ein- bis zweimal im Jahr über
 * Erfolge (Ruf +1, einfach aus den Anlagen simuliert). Je eingetragenem Tier kostet das Zuchtbuch die
 * Verbandsgebühr (15 Gold bei der Eintragung und zu jedem Jahresbeginn).
 *
 * Die Abfrage `zuchtbuch(stand)` liefert alle Tiere der eigenen Linie – im Stall, auf der Wiese, bei Haltern und
 * verabschiedet – mit dem, was der Spieler über sie weiß (Aussehen, Eltern, Generation, Halter, Alter, Geschlecht,
 * Eintrag, bekannte Gene). Verkaufte Tiere sind aus der Linie verschwunden; Deckrüden erscheinen nur als Eltern.
 */
import type { Aussehen } from '../aussehen.ts';
import { erzeugeVerwandtschaftsrechner } from '../abstammung.ts';
import type { LocusId } from '../genetik/typen.ts';
import type { Zufall } from '../zufall.ts';
import { HALTER, ZUCHTBUCH } from './daten/zucht.ts';
import { mitLebensbuch } from './drachenleben.ts';
import { festtageImJahr, imWettbewerb, mitFesttag } from './festtage.ts';
import {
  WOCHEN_JE_JAHR, alterInWochen, artBezeichnung, artMischung, aussehenVon, festerZufall, fuelleText, hauptart, idNummer, istZuchtreif, kalender,
  lebensphase, lebtInDerLinie, mitDrache, phaenotypVon, unterbringung,
} from './grundlagen.ts';
import { briefschluss, schreibeBrief } from './post.ts';
import { zuchtRuf } from './wettbewerb.ts';
import { standardtreue } from './standard.ts';
import { DISZIPLINEN, type Drache, type EiBesonderheit, LEISTUNGSATTRIBUTE, type Ereignis, type Spielstand, Spielfehler } from './typen.ts';
import { type BekannterGenotyp, type Verweis, bekannteGenotypen, zuchtnotizbuch } from './wissen.ts';

// ---------------------------------------------------------------- Generationen

/**
 * Generation in der eigenen Linie: Gründer, Zukäufe und Deckrüden sind Generation 0, eigene Zucht eine mehr als der
 * jüngere Elternteil.
 */
export function generation(stand: Spielstand, id: string, merk: Map<string, number> = new Map()): number {
  const bekannt = merk.get(id);
  if (bekannt !== undefined) return bekannt;
  const d = stand.drachen[id];
  let g = 0;
  if (d && d.herkunft === 'zucht') {
    g = 1 + Math.max(d.mutter ? generation(stand, d.mutter, merk) : 0, d.vater ? generation(stand, d.vater, merk) : 0);
  }
  merk.set(id, g);
  return g;
}

// ---------------------------------------------------------------- Eintragen und Austragen

export function istEingetragen(stand: Spielstand, id: string): boolean {
  return stand.zucht.zuchtbuch.includes(id);
}

/** Freie Plätze im Zuchtbuch. */
export function freieZuchtbuchPlaetze(stand: Spielstand): number {
  return Math.max(0, ZUCHTBUCH.plaetze - stand.zucht.zuchtbuch.length);
}

/**
 * Prüft eine Eintragung; liefert den Grund oder `null`. Ist das Buch voll, muss `ersetzt` einen eingetragenen
 * Eintrag nennen, der dafür ausgetragen wird.
 */
export function pruefeEintragung(stand: Spielstand, drachenId: string, ersetzt?: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d || d.status !== 'halter') return 'Eintragen lassen sich nur Tiere bei Haltern.';
  if (d.herkunft !== 'zucht') return `${d.rufname} stammt nicht aus eigener Zucht.`;
  if (istEingetragen(stand, drachenId)) return `${d.rufname} ist schon eingetragen.`;
  if (freieZuchtbuchPlaetze(stand) <= 0) {
    if (!ersetzt) return 'Das Zuchtbuch ist voll: Ein Eintrag muss weichen.';
    if (!istEingetragen(stand, ersetzt)) return 'Dieser Eintrag steht nicht im Zuchtbuch.';
  }
  if (stand.gestuet.geld < ZUCHTBUCH.gebuehrJeJahr) return `Für die Gebühr fehlen dir ${Math.ceil(ZUCHTBUCH.gebuehrJeJahr - stand.gestuet.geld)} Gold.`;
  return null;
}

/** Trägt ein Halter-Tier ins Zuchtbuch ein (Verbandsgebühr für das laufende Jahr); bei vollem Buch weicht `ersetzt`. */
export function trageInZuchtbuchEin(stand: Spielstand, drachenId: string, optionen: { readonly ersetzt?: string } = {}): Spielstand {
  const grund = pruefeEintragung(stand, drachenId, optionen.ersetzt);
  if (grund) throw new Spielfehler('eintragungNichtMoeglich', grund);
  let s = stand;
  if (freieZuchtbuchPlaetze(s) <= 0 && optionen.ersetzt) s = trageAusZuchtbuch(s, optionen.ersetzt);
  s = {
    ...s,
    gestuet: { ...s.gestuet, geld: s.gestuet.geld - ZUCHTBUCH.gebuehrJeJahr },
    zucht: { ...s.zucht, zuchtbuch: [...s.zucht.zuchtbuch, drachenId] },
  };
  return mitDrache(s, mitLebensbuch(s.drachen[drachenId]!, { woche: s.woche, art: 'zuchtbuch', text: 'Ins Zuchtbuch des Gestüts eingetragen.' }));
}

export function pruefeAustragung(stand: Spielstand, drachenId: string): string | null {
  return istEingetragen(stand, drachenId) ? null : 'Dieses Tier steht nicht im Zuchtbuch.';
}

/** Trägt ein Tier aus dem Zuchtbuch aus (keine Erstattung). */
export function trageAusZuchtbuch(stand: Spielstand, drachenId: string): Spielstand {
  const grund = pruefeAustragung(stand, drachenId);
  if (grund) throw new Spielfehler('austragungNichtMoeglich', grund);
  const s: Spielstand = { ...stand, zucht: { ...stand.zucht, zuchtbuch: stand.zucht.zuchtbuch.filter((id) => id !== drachenId) } };
  return mitDrache(s, mitLebensbuch(s.drachen[drachenId]!, { woche: s.woche, art: 'zuchtbuch', text: 'Aus dem Zuchtbuch ausgetragen.' }));
}

/** Jahresgebühr des Zuchtbuchs (zu Jahresbeginn): je eingetragenem Tier `ZUCHTBUCH.gebuehrJeJahr`. */
export function zuchtbuchGebuehr(stand: Spielstand): number {
  return stand.zucht.zuchtbuch.length * ZUCHTBUCH.gebuehrJeJahr;
}

// ---------------------------------------------------------------- Briefe der Halter

/** Anlagen eines Tiers (0–100): Mittel aus den drei besten Leistungspotenzialen und der Standardtreue als Erwachsener. */
export function anlagen(d: Drache): number {
  const ph = phaenotypVon(d);
  const besten = LEISTUNGSATTRIBUTE.map((a) => ph.potenzial[a]).sort((a, b) => b - a).slice(0, 3);
  const leistung = besten.reduce((x, y) => x + y, 0) / besten.length;
  return 0.5 * leistung + 0.5 * standardtreue(ph.aussehen, hauptart(d.artanteile) ?? 'offen');
}

/** Chance je Briefwoche, dass der Halter von einem Erfolg schreibt. */
export function erfolgsChance(d: Drache): number {
  const z = ZUCHTBUCH;
  const t = (anlagen(d) - z.anlagenAb) / (z.anlagenVoll - z.anlagenAb);
  return Math.min(z.erfolgMax, Math.max(z.erfolgMin, z.erfolgMin + t * (z.erfolgMax - z.erfolgMin)));
}

/**
 * Briefe der Halter (Wochen `ZUCHTBUCH.briefWochen`): Jedes eingetragene, erwachsene Tier hat je Briefwoche die
 * Erfolgschance aus seinen Anlagen; bei Erfolg schreibt der Halter (Platz 1–3 bei einem Festtag) und der Ruf steigt.
 * Fest aus dem Weltsamen, damit ein Brief nicht vom übrigen Spielverlauf abhängt.
 */
export function halterBriefe(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[] } {
  const k = kalender(stand.woche);
  if (!ZUCHTBUCH.briefWochen.includes(k.wocheImJahr)) return { stand, ereignisse: [] };
  let s = stand;
  const ereignisse: Ereignis[] = [];
  const feste = festtageImJahr(k.jahr).filter((f) => f.woche < s.woche);
  const fest = feste[feste.length - 1];
  for (const id of s.zucht.zuchtbuch) {
    const d = s.drachen[id];
    const phase = d ? lebensphase(d, s.woche) : null;
    if (!d || d.status !== 'halter' || (phase !== 'adult' && phase !== 'alt')) continue;
    const z: Zufall = festerZufall(s.zufall.seed, `halterbrief:${id}:${s.woche}`);
    if (!z.chance(erfolgsChance(d))) continue;
    const halter = HALTER.find((h) => h.id === d.beiHalter?.id);
    const liga = anlagen(d) >= ZUCHTBUCH.regionalAb ? 'regional' : 'dorf';
    const disziplin = halter?.vorliebe ?? z.auswahl(DISZIPLINEN);
    const platz = z.chance(erfolgsChance(d) / 2) ? 1 : z.chance(0.5) ? 2 : 3;
    const erfolg = `Platz ${platz} ${imWettbewerb(liga, disziplin)}${fest ? ` ${mitFesttag('bei', fest.name)}` : ''}`;
    const ruf = zuchtRuf(s, ZUCHTBUCH.erfolgRuf).ruf;
    s = { ...s, gestuet: { ...s.gestuet, ruf: Math.min(100, s.gestuet.ruf + ruf) } };
    s = mitDrache(s, mitLebensbuch(d, { woche: s.woche, art: 'erfolg', text: `${erfolg}, bei ${halter?.name ?? 'seinem Halter'}.` }));
    const akzent = halter ? fuelleText(halter.erfolgSatz, d) : `Alle wollten wissen, aus welcher Zucht ${d.geschlecht === 'weiblich' ? 'sie' : 'er'} stammt.`;
    s = schreibeBrief(s, {
      art: 'halterbrief', absender: halter?.name ?? 'Ein Halter', betreff: `${d.rufname} auf Platz ${platz}`, drachenId: id, halterId: halter?.id,
      text: `Gute Nachrichten: ${d.rufname} holt ${erfolg}. ${akzent}\n\n`
        + (halter ? briefschluss(halter.gruss, halter.name) : 'Herzliche Grüße'),
      ...(ruf > 0 ? { folgen: [`Ruf +${ruf}`] } : {}),
    });
    ereignisse.push({ art: 'zuchtbuch', text: `${erfolg} für ${d.rufname} bei ${halter?.name ?? 'einem Halter'}.`, drachenId: id });
  }
  return { stand: s, ereignisse };
}

// ---------------------------------------------------------------- Abfrage: die eigene Linie

export type LinienOrt = 'box' | 'notunterbringung' | 'bruthaus' | 'kinderstube' | 'sonnenwiese' | 'halter' | 'verabschiedet';

export interface LinienEintrag {
  readonly id: string;
  readonly name: string;
  readonly rufname: string;
  readonly kennzeichen: string;
  readonly geschlecht: Drache['geschlecht'];
  readonly art: string;
  /** Mischung eines Mischlings oder Hybrids („Wyvern × Lindwurm“), `null` bei einer Art (`artMischung`). */
  readonly mischung: string | null;
  /** Aussehen heute (bei Verabschiedeten: zuletzt). */
  readonly aussehen: Aussehen;
  readonly herkunft: Drache['herkunft'];
  readonly eltern: { readonly mutter: Verweis | null; readonly vater: Verweis | null };
  /** Generation in der eigenen Linie (Gründer, Zukäufe 0). */
  readonly generation: number;
  readonly inzucht: number;
  readonly ort: LinienOrt;
  readonly lebt: boolean;
  readonly halter: { readonly id: string; readonly name: string; readonly ort: string; readonly seit: number } | null;
  readonly alterWochen: number;
  readonly alterJahre: number;
  readonly zuchtreif: boolean;
  readonly geschluepft: number;
  /** Woche des Abschieds (nur Verabschiedete). */
  readonly verabschiedet: number | null;
  readonly eingetragen: boolean;
  /** Grund, warum sich das Tier gerade nicht eintragen lässt (`null` = eintragbar, bei vollem Buch mit Ersatz). */
  readonly eintragGrund: string | null;
  /** Eingetragenes, zuchtreifes Männchen bei einem Halter: kann zurückdecken. */
  readonly rueckdecker: boolean;
  /** Bekannte Genotypen (Geräte, früherer Befund, Zertifikate, Notizbuch). */
  readonly gene: Readonly<Record<LocusId, BekannterGenotyp>>;
  readonly besonderheit: EiBesonderheit | null;
}

function lebensende(d: Drache): number | null {
  const e = [...d.lebensbuch].reverse().find((x) => x.art === 'abschied');
  return e ? e.woche : null;
}

/**
 * Alle Tiere der eigenen Linie (Gründer, eigene Zucht, Zukäufe; ohne verkaufte und fremde Tiere), nach Ankunft
 * sortiert – mit dem, was der Spieler über sie weiß.
 */
export function zuchtbuch(stand: Spielstand): LinienEintrag[] {
  const notizbuch = zuchtnotizbuch(stand);
  const rechner = erzeugeVerwandtschaftsrechner(stand.stammbaum);
  const gen = new Map<string, number>();
  const u = unterbringung(stand);
  const verweis = (id: string | null): Verweis | null => (id ? { id, name: stand.drachen[id]?.name ?? id } : null);
  return Object.values(stand.drachen)
    .filter((d) => d.status !== 'verkauft' && d.status !== 'fremd')
    .sort((a, b) => idNummer(a.id) - idNummer(b.id))
    .map((d): LinienEintrag => {
      const ende = d.status === 'verabschiedet' ? lebensende(d) : null;
      const bezug = ende ?? stand.woche;
      const phase = lebensphase(d, bezug);
      const ort: LinienOrt = d.status === 'verabschiedet' ? 'verabschiedet' : d.status === 'halter' ? 'halter'
        : d.status === 'ruhestand' ? 'sonnenwiese' : phase === 'schluepfling' ? 'bruthaus' : d.kinderstube ? 'kinderstube'
          : u.notunterbringung.includes(d.id) ? 'notunterbringung' : 'box';
      const h = d.beiHalter ? HALTER.find((x) => x.id === d.beiHalter!.id) : undefined;
      const eingetragen = istEingetragen(stand, d.id);
      const alter = alterInWochen(d, bezug);
      return {
        id: d.id, name: d.name, rufname: d.rufname, kennzeichen: d.kennzeichen, geschlecht: d.geschlecht,
        art: artBezeichnung(d.artanteile), mischung: artMischung(d.artanteile), aussehen: aussehenVon(d, bezug), herkunft: d.herkunft,
        eltern: { mutter: verweis(d.mutter), vater: verweis(d.vater) },
        generation: generation(stand, d.id, gen), inzucht: rechner.inzucht(d.id), ort, lebt: lebtInDerLinie(d),
        halter: d.status === 'halter' && d.beiHalter ? { id: d.beiHalter.id, name: h?.name ?? d.beiHalter.id, ort: h?.ort ?? '', seit: d.beiHalter.seit } : null,
        alterWochen: alter, alterJahre: Math.floor(alter / WOCHEN_JE_JAHR), zuchtreif: istZuchtreif(d, bezug), geschluepft: d.geschluepft,
        verabschiedet: ende, eingetragen,
        eintragGrund: eingetragen ? `${d.rufname} ist schon eingetragen.` : pruefeEintragung(stand, d.id, stand.zucht.zuchtbuch[0]),
        rueckdecker: eingetragen && d.status === 'halter' && d.geschlecht === 'maennlich' && istZuchtreif(d, stand.woche),
        gene: bekannteGenotypen(stand, d.id, notizbuch),
        besonderheit: d.besonderheit ?? null,
      };
    });
}
