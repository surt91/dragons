/**
 * Verpaarung und Brut (aufzucht.md): Gelege aus den Zuchtwerten der Mutter, Brutkammer mit
 * Temperatur (Brutdauer, Temperatur-Umkehr, Schlupfchance), Schlupf nach der Brutdauer.
 */
import { erwarteteInzucht, trageEin } from '../abstammung.ts';
import { verpaare, bestimmeGeschlecht } from '../genetik/vererbung.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import { type Kreuzbarkeit, artanteileNachwuchs, kreuzbarkeit } from '../kreuzbarkeit.ts';
import type { Zufall } from '../zufall.ts';
import { BRUT } from './daten/aufzucht.ts';
import { schluepfling } from './erzeugung.ts';
import {
  eigenerDrache, istZuchtreif, kalender, lebensphase, mitDrache, phaenotypVon, zufallsname, zufallsstrom,
} from './grundlagen.ts';
import { type Drache, type Ei, type Ereignis, type Spielstand, Spielfehler } from './typen.ts';

/** Laufende Nummer einer ID wie „D17“ – für eine von der Sprache unabhängige Sortierung. */
function idNummer(id: string): number {
  return Number(id.replace(/\D/g, '')) || 0;
}

export function brutdauer(temperatur: number): number {
  for (const stufe of BRUT.brutdauer) if (temperatur < stufe.unter) return stufe.wochen;
  return BRUT.brutdauerHeiss;
}

export function setzeBruttemperatur(stand: Spielstand, temperatur: number): Spielstand {
  if (!(temperatur >= BRUT.temperaturMin && temperatur <= BRUT.temperaturMax)) {
    throw new Spielfehler('ungueltigeTemperatur', `Die Brutkammer regelt ${BRUT.temperaturMin}–${BRUT.temperaturMax} °C.`);
  }
  return { ...stand, brutkammer: { temperatur } };
}

/** Prüft eine Verpaarung; liefert den Grund, warum sie nicht geht, oder `null`. */
export function pruefeVerpaarung(stand: Spielstand, mutterId: string, vaterId: string): string | null {
  const m = stand.drachen[mutterId];
  const v = stand.drachen[vaterId];
  if (!m || m.status !== 'stall' || !v || v.status !== 'stall') return 'Beide Tiere müssen zum Gestüt gehören.';
  if (mutterId === vaterId) return 'Ein Drache kann sich nicht mit sich selbst verpaaren.';
  if (m.geschlecht !== 'weiblich') return `${m.name} ist kein Weibchen.`;
  if (v.geschlecht !== 'maennlich') return `${v.name} ist kein Männchen.`;
  if (!istZuchtreif(lebensphase(m, stand.woche))) return `${m.name} ist noch nicht zuchtreif.`;
  if (!istZuchtreif(lebensphase(v, stand.woche))) return `${v.name} ist noch nicht zuchtreif.`;
  if (m.letzteVerpaarung === stand.woche) return `${m.name} wurde diese Woche schon verpaart.`;
  if (m.letztesGelege !== null && stand.woche - m.letztesGelege < BRUT.erholungNachGelege) {
    return `${m.name} erholt sich noch vom letzten Gelege.`;
  }
  if (kreuzbarkeit(m.artanteile, v.artanteile).ritualNoetig) return 'Diese Kreuzung gelingt nur mit einem Ritual (noch nicht verfügbar).';
  return null;
}

export interface Verpaarungsvorschau {
  readonly kreuzbarkeit: Kreuzbarkeit;
  /** Inzuchtkoeffizient, den der Nachwuchs hätte. */
  readonly inzucht: number;
  /** Chance auf ein Gelege. */
  readonly gelegeChance: number;
  readonly eier: { readonly min: number; readonly max: number };
  readonly grund: string | null;
}

function gelegeChance(stand: Spielstand, m: Drache, v: Drache, k: Kreuzbarkeit): number {
  const fm = phaenotypVon(m).potenzial.fruchtbarkeit;
  const fv = phaenotypVon(v).potenzial.fruchtbarkeit;
  const fruehling = kalender(stand.woche).jahreszeit === 'fruehling' ? BRUT.fruehlingsBonus : 1;
  const p = k.fruchtbarkeit * (0.55 + (0.45 * fm) / 100) * (0.8 + (0.2 * fv) / 100) * m.fruchtbarkeitsFaktor * v.fruchtbarkeitsFaktor * fruehling;
  return Math.min(0.98, Math.max(0, p));
}

/** Vorschau für die App (ohne Zufall): Kreuzbarkeit, Inzucht, Gelegechance, Eierzahl. */
export function verpaarungsvorschau(stand: Spielstand, mutterId: string, vaterId: string): Verpaarungsvorschau {
  const m = eigenerDrache(stand, mutterId);
  const v = eigenerDrache(stand, vaterId);
  const k = kreuzbarkeit(m.artanteile, v.artanteile);
  return {
    kreuzbarkeit: k,
    inzucht: erwarteteInzucht(stand.stammbaum, mutterId, vaterId),
    gelegeChance: gelegeChance(stand, m, v, k),
    eier: phaenotypVon(m).zucht.eierProGelege,
    grund: pruefeVerpaarung(stand, mutterId, vaterId),
  };
}

export interface Verpaarungsergebnis {
  readonly erfolg: boolean;
  readonly eier: readonly Ei[];
  readonly text: string;
}

/** Verpaart zwei Tiere. Bei Erfolg legt die Mutter ein Gelege in die Brutkammer. */
export function verpaareDrachen(stand: Spielstand, mutterId: string, vaterId: string): { stand: Spielstand; ergebnis: Verpaarungsergebnis } {
  const grund = pruefeVerpaarung(stand, mutterId, vaterId);
  if (grund) throw new Spielfehler('verpaarungNichtMoeglich', grund);
  const strom = zufallsstrom(stand);
  let s = strom.stand;
  const z = strom.zufall;
  const m = s.drachen[mutterId]!;
  const v = s.drachen[vaterId]!;
  const k = kreuzbarkeit(m.artanteile, v.artanteile);

  if (!z.chance(gelegeChance(s, m, v, k))) {
    s = mitDrache(s, { ...m, letzteVerpaarung: s.woche });
    return { stand: s, ergebnis: { erfolg: false, eier: [], text: `${m.name} und ${v.name}: kein Gelege diesmal.` } };
  }

  const phM = phaenotypVon(m);
  const { min, max } = phM.zucht.eierProGelege;
  const anzahl = z.ganzzahl(min, max);
  const temperatur = s.brutkammer.temperatur;
  const temperaturFaktor = temperatur < BRUT.optimalMin || temperatur > BRUT.optimalMax ? BRUT.temperaturMalus : 1;
  const brutpflege = 0.9 + (0.1 * phM.potenzial.brutpflege) / 100;
  const eier: Ei[] = [];
  for (let i = 0; i < anzahl; i++) {
    const id = `D${s.naechsteNummer}`;
    s = { ...s, naechsteNummer: s.naechsteNummer + 1 };
    const { genom } = verpaare(m.genom, v.genom, z, { kindId: id });
    const embryo = ausdruecken(genom);
    eier.push({
      id, genom, musterSeed: Math.floor(z.zahl() * 2 ** 31), mutter: m.id, vater: v.id,
      artanteile: artanteileNachwuchs(m.artanteile, v.artanteile),
      gelegt: s.woche, schlupfWoche: s.woche + brutdauer(temperatur), bruttemperatur: temperatur,
      schlupfchance: Math.min(0.99, k.schlupfrate * embryo.zucht.schlupfchance * brutpflege * temperaturFaktor),
      fruchtbarkeitsFaktor: k.nachwuchsFruchtbarkeit,
    });
  }
  s = mitDrache(s, { ...m, letzteVerpaarung: s.woche, letztesGelege: s.woche });
  s = { ...s, eier: { ...s.eier, ...Object.fromEntries(eier.map((e) => [e.id, e])) } };
  return { stand: s, ergebnis: { erfolg: true, eier, text: `${m.name} hat ${anzahl} ${anzahl === 1 ? 'Ei' : 'Eier'} gelegt.` } };
}

/** Was die Brutkammer ohne Schierlampe zeigt: Eltern, Legewoche, erwarteter Schlupf. */
export interface EiInfo {
  readonly id: string;
  readonly mutter: string;
  readonly vater: string;
  readonly gelegt: number;
  readonly schlupfWoche: number;
  readonly bruttemperatur: number;
}

export function brutkammerInfo(stand: Spielstand): EiInfo[] {
  return Object.values(stand.eier)
    .map(({ id, mutter, vater, gelegt, schlupfWoche, bruttemperatur }) => ({ id, mutter, vater, gelegt, schlupfWoche, bruttemperatur }))
    .sort((a, b) => a.schlupfWoche - b.schlupfWoche || idNummer(a.id) - idNummer(b.id));
}

/** Schlupf aller fälligen Eier (am Wochenwechsel). Geschlecht nach Bruttemperatur, inkl. Umkehr. */
export function brutWoche(stand: Spielstand, zufall: Zufall): { stand: Spielstand; ereignisse: Ereignis[] } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  const faellig = Object.values(s.eier).filter((e) => e.schlupfWoche <= s.woche).sort((a, b) => idNummer(a.id) - idNummer(b.id));
  for (const ei of faellig) {
    const { [ei.id]: _, ...rest } = s.eier;
    s = { ...s, eier: rest };
    if (!zufall.chance(ei.schlupfchance)) {
      ereignisse.push({ art: 'taubesEi', text: `Ein Ei von ${s.drachen[ei.mutter]?.name ?? ei.mutter} ist nicht geschlüpft.` });
      continue;
    }
    const { geschlecht, umgekehrt } = bestimmeGeschlecht(ei.genom, ei.bruttemperatur, zufall);
    const name = `${zufallsname(zufall)} vom ${s.gestuet.name}`;
    const kind = schluepfling(ei, name, geschlecht, umgekehrt, s.woche);
    s = mitDrache({ ...s, stammbaum: trageEin(s.stammbaum, kind.id, { mutter: ei.mutter, vater: ei.vater }) }, kind);
    ereignisse.push({
      art: 'schlupf',
      text: `${name} ist geschlüpft (${geschlecht === 'weiblich' ? 'Weibchen' : 'Männchen'}).`,
      drachenId: kind.id,
    });
  }
  return { stand: s, ereignisse };
}
