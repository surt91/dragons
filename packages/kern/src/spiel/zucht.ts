/**
 * Verpaarung und Brut (aufzucht.md, ADR 0007): Gelege mit 1–3 Eiern (Art-Basis, `CLUTCH` ±1),
 * Legepause 12 Wochen, Zuchtreife ab einem Jahr. Eier lagern zunächst ungebrütet im Bruthaus; der
 * Spieler legt sie in ein Nest (`bruteAus`) oder gibt sie ab (`gibEiAb`). Ungebrütete Eier verfallen
 * nach zwei Wochen. Im Nest bestimmt die Bruttemperatur Brutdauer, Temperatur-Umkehr und Schlupfchance.
 */
import { erwarteteInzucht, trageEin } from '../abstammung.ts';
import { ARTEN } from '../daten/arten.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { locusAusdruck, werteLociAus } from '../genetik/ausdruck.ts';
import { GEN_KATALOG } from '../genetik/katalog.ts';
import { verpaare, bestimmeGeschlecht } from '../genetik/vererbung.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import { type Kreuzbarkeit, artanteileNachwuchs, kreuzbarkeit } from '../kreuzbarkeit.ts';
import type { Zufall } from '../zufall.ts';
import { BRUT } from './daten/aufzucht.ts';
import { EIGENHEIT_WIRKUNG } from './daten/drachenleben.ts';
import { KONTOR_VERKAUFSBONUS, MARKT, RUF } from './daten/wirtschaft.ts';
import { hatEigenheit, mitLebensbuch } from './drachenleben.ts';
import { schluepfling } from './erzeugung.ts';
import {
  eigenerDrache, freieNester, gebaeudeStufe, hauptart, idNummer, istZuchtreif, kalender, mitDrache, phaenotypVon,
  zufallsstrom,
} from './grundlagen.ts';
import { ABSENDER, schreibeBrief } from './post.ts';
import { type Drache, type Ei, type Ereignis, type Spielstand, Spielfehler } from './typen.ts';

export function brutdauer(temperatur: number): number {
  for (const stufe of BRUT.brutdauer) if (temperatur < stufe.unter) return stufe.wochen;
  return BRUT.brutdauerHeiss;
}

/** Stellt das Feuerbecken des Bruthauses ein. Gilt für Eier, die ab jetzt ins Nest kommen. */
export function setzeBruttemperatur(stand: Spielstand, temperatur: number): Spielstand {
  if (!(temperatur >= BRUT.temperaturMin && temperatur <= BRUT.temperaturMax)) {
    throw new Spielfehler('ungueltigeTemperatur', `Das Bruthaus regelt ${BRUT.temperaturMin}–${BRUT.temperaturMax} °C.`);
  }
  return { ...stand, bruthaus: { temperatur } };
}

/** Schlupfchance eines Eis bei einer Bruttemperatur: Vitalität · Temperaturfaktor + Brutpflege. */
export function schlupfchance(ei: Pick<Ei, 'vitalitaet' | 'brutpflege'>, temperatur: number): number {
  const t = temperatur < BRUT.optimalMin || temperatur > BRUT.optimalMax ? BRUT.temperaturMalus : 1;
  return Math.min(BRUT.vitalitaetMax, Math.round((ei.vitalitaet * t + 0.03 * ei.brutpflege) * 10000) / 10000);
}

// ---------------------------------------------------------------- Gelegegröße

/** Mittlere Summe beider `CLUTCH`-Allele in einer Art (Wildpopulation). */
function typischeClutchSumme(art: ArtId): number {
  const locus = GEN_KATALOG.loci.find((l) => l.id === 'CLUTCH')!;
  const freq = ARTEN[art]?.frequenzen.CLUTCH ?? locus.standard ?? {};
  let mittel = 0;
  for (const [allel, f] of Object.entries(freq)) mittel += f * (GEN_KATALOG.allele.CLUTCH![allel]?.wert ?? 0);
  return 2 * mittel;
}

/**
 * Eier je Gelege (ADR 0007): Art-Basis (Funkendrache 2, Wyvern 2, Glutdrache 1–2, Lindwurm 1; bei
 * Mischlingen nach Artanteilen), das Gen `CLUTCH` verschiebt gegenüber der Art um höchstens ±1. Immer 1–3.
 */
export function gelegeSpanne(d: Pick<Drache, 'genom' | 'artanteile'>): { readonly min: number; readonly max: number } {
  let min = 0;
  let max = 0;
  let typisch = 0;
  let summe = 0;
  for (const [art, anteil] of Object.entries(d.artanteile) as [ArtId, number][]) {
    if (!anteil) continue;
    const basis = BRUT.gelege[art] ?? { min: 1, max: 2 };
    min += anteil * basis.min;
    max += anteil * basis.max;
    typisch += anteil * typischeClutchSumme(art);
    summe += anteil;
  }
  if (summe <= 0) return { min: 1, max: 2 };
  const clutch = locusAusdruck(werteLociAus(d.genom), 'CLUTCH').summe;
  const abweichung = clutch - typisch / summe;
  const versatz = abweichung >= BRUT.clutchSchwelle ? 1 : abweichung <= -BRUT.clutchSchwelle ? -1 : 0;
  const lo = Math.min(BRUT.gelegeMax, Math.max(BRUT.gelegeMin, Math.round(min / summe) + versatz));
  const hi = Math.min(BRUT.gelegeMax, Math.max(lo, Math.round(max / summe) + versatz));
  return { min: lo, max: hi };
}

// ---------------------------------------------------------------- Verpaarung

/** Prüft eine Verpaarung; liefert den Grund, warum sie nicht geht, oder `null`. */
export function pruefeVerpaarung(stand: Spielstand, mutterId: string, vaterId: string): string | null {
  const m = stand.drachen[mutterId];
  const v = stand.drachen[vaterId];
  if (!m || !v || (m.status !== 'stall' && m.status !== 'ruhestand') || (v.status !== 'stall' && v.status !== 'ruhestand')) {
    return 'Beide Tiere müssen zum Gestüt gehören.';
  }
  if (mutterId === vaterId) return 'Ein Drache kann sich nicht mit sich selbst verpaaren.';
  if (m.geschlecht !== 'weiblich') return `${m.name} ist kein Weibchen.`;
  if (v.geschlecht !== 'maennlich') return `${v.name} ist kein Männchen.`;
  for (const d of [m, v]) if (d.status === 'ruhestand') return `${d.name} ist im Ruhestand.`;
  if (!istZuchtreif(m, stand.woche)) return `${m.name} ist noch nicht zuchtreif (ab einem Jahr).`;
  if (!istZuchtreif(v, stand.woche)) return `${v.name} ist noch nicht zuchtreif (ab einem Jahr).`;
  if (m.letzteVerpaarung === stand.woche) return `${m.name} wurde diese Woche schon verpaart.`;
  if (m.letztesGelege !== null && stand.woche - m.letztesGelege < BRUT.legepause) {
    const wieder = m.letztesGelege + BRUT.legepause;
    const k = kalender(wieder);
    return `${m.name} legt erst wieder ab Woche ${k.wocheImJahr} (Jahr ${k.jahr}) – Legepause nach dem letzten Gelege.`;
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
  /** Freie Nester im Bruthaus (Eier kann man aber auch zwei Wochen lagern). */
  readonly freieNester: number;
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
    eier: gelegeSpanne(m),
    freieNester: freieNester(stand),
    grund: pruefeVerpaarung(stand, mutterId, vaterId),
  };
}

export interface Verpaarungsergebnis {
  readonly erfolg: boolean;
  readonly eier: readonly Ei[];
  readonly text: string;
}

/** Vitalität eines Eis: Kreuzbarkeit · eigenes Genom · Brutpflege-Instinkt der Mutter, Fürsorgliche Eltern helfen. */
function vitalitaet(m: Drache, v: Drache, k: Kreuzbarkeit, embryoSchlupf: number): number {
  const brutpflege = BRUT.brutpflegeBasis + (BRUT.brutpflegeAnteil * phaenotypVon(m).potenzial.brutpflege) / 100;
  const fuersorge = (hatEigenheit(m, 'fuersorglich') ? EIGENHEIT_WIRKUNG.fuersorglichMutter : 0)
    + (hatEigenheit(v, 'fuersorglich') ? EIGENHEIT_WIRKUNG.fuersorglichVater : 0);
  return Math.min(BRUT.vitalitaetMax, Math.round((k.schlupfrate * embryoSchlupf * brutpflege + fuersorge) * 10000) / 10000);
}

/** Erzeugt die Eier eines Geleges (ungebrütet) – auch für den Spielstart. */
export function legeEier(stand: Spielstand, mutterId: string, vaterId: string, anzahl: number, z: Zufall): { stand: Spielstand; eier: Ei[] } {
  let s = stand;
  const m = s.drachen[mutterId]!;
  const v = s.drachen[vaterId]!;
  const k = kreuzbarkeit(m.artanteile, v.artanteile);
  const eier: Ei[] = [];
  for (let i = 0; i < anzahl; i++) {
    const id = `D${s.naechsteNummer}`;
    s = { ...s, naechsteNummer: s.naechsteNummer + 1 };
    const { genom } = verpaare(m.genom, v.genom, z, { kindId: id });
    const embryo = ausdruecken(genom);
    eier.push({
      id, genom, musterSeed: Math.floor(z.zahl() * 2 ** 31), mutter: m.id, vater: v.id,
      artanteile: artanteileNachwuchs(m.artanteile, v.artanteile),
      gelegt: s.woche, zustand: 'gelagert', brutBeginn: null, schlupfWoche: null, bruttemperatur: null,
      vitalitaet: vitalitaet(m, v, k, embryo.zucht.schlupfchance), brutpflege: 0,
      fruchtbarkeitsFaktor: k.nachwuchsFruchtbarkeit,
    });
  }
  const text = (partner: Drache, rolle: string) => `${anzahl === 1 ? 'Ein Ei' : `Gelege mit ${anzahl} Eiern`} (${rolle} ${partner.rufname}).`;
  s = mitDrache(s, mitLebensbuch({ ...m, letzteVerpaarung: s.woche, letztesGelege: s.woche }, { woche: s.woche, art: 'nachkommen', text: text(v, 'Vater'), bezug: v.id }));
  s = mitDrache(s, mitLebensbuch(s.drachen[v.id]!, { woche: s.woche, art: 'nachkommen', text: text(m, 'Mutter'), bezug: m.id }));
  s = { ...s, eier: { ...s.eier, ...Object.fromEntries(eier.map((e) => [e.id, e])) } };
  return { stand: s, eier };
}

/** Verpaart zwei Tiere. Bei Erfolg legt die Mutter 1–3 Eier ins Bruthaus (zunächst ungebrütet). */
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
  const { min, max } = gelegeSpanne(m);
  const anzahl = z.ganzzahl(min, max);
  const r = legeEier(s, mutterId, vaterId, anzahl, z);
  return {
    stand: r.stand,
    ergebnis: {
      erfolg: true, eier: r.eier,
      text: `${m.name} hat ${anzahl} ${anzahl === 1 ? 'Ei' : 'Eier'} gelegt. Sie liegen im Bruthaus und müssen binnen ${BRUT.lagerWochen} Wochen ins Nest.`,
    },
  };
}

// ---------------------------------------------------------------- Eier: ausbrüten oder abgeben

function ei(stand: Spielstand, eiId: string): Ei {
  const e = stand.eier[eiId];
  if (!e) throw new Spielfehler('unbekanntesEi', `Ei ${eiId} gibt es nicht (mehr).`);
  return e;
}

/** Prüft, ob ein Ei ins Nest kann; liefert den Grund oder `null`. */
export function pruefeAusbrueten(stand: Spielstand, eiId: string): string | null {
  const e = stand.eier[eiId];
  if (!e) return 'Dieses Ei gibt es nicht mehr.';
  if (e.zustand === 'nest') return 'Das Ei liegt schon im Nest.';
  if (freieNester(stand) <= 0) return 'Im Bruthaus ist kein Nest frei.';
  return null;
}

/** Legt ein gelagertes Ei in ein freies Nest. Brutdauer und Schlupfchance folgen der aktuellen Bruttemperatur. */
export function bruteAus(stand: Spielstand, eiId: string): Spielstand {
  const grund = pruefeAusbrueten(stand, eiId);
  if (grund) throw new Spielfehler('ausbrutenNichtMoeglich', grund);
  const e = ei(stand, eiId);
  const t = stand.bruthaus.temperatur;
  const neu: Ei = { ...e, zustand: 'nest', brutBeginn: stand.woche, schlupfWoche: stand.woche + brutdauer(t), bruttemperatur: t };
  return { ...stand, eier: { ...stand.eier, [eiId]: neu } };
}

/** Kontor: Aufschlag auf Verkaufserlöse. */
export function kontorFaktor(stand: Spielstand): number {
  return 1 + KONTOR_VERKAUFSBONUS * Math.max(0, gebaeudeStufe(stand, 'kontor') - 1);
}

/** Ruf: Aufschlag auf Verkaufserlöse über der Schwelle `RUF.verkaufAb` (Ruf 100: +20 %). */
export function rufFaktor(ruf: number): number {
  return 1 + RUF.verkaufJePunkt * Math.max(0, Math.min(100, ruf) - RUF.verkaufAb);
}

/** Alle Aufschläge auf Verkaufserlöse (Drachen, Eier): Kontor und Ruf. */
export function erloesFaktor(stand: Spielstand): number {
  return kontorFaktor(stand) * rufFaktor(stand.gestuet.ruf);
}

/** Erlös für ein Ei beim Verband: kleiner Anteil am Grundwert der Art, mehr bei Eltern mit Titeln, Kontor und Ruf. */
export function eiPreis(stand: Spielstand, eiId: string): number {
  const e = ei(stand, eiId);
  const art = hauptart(e.artanteile) ?? 'mischling';
  const grund = MARKT.grundwert[art] ?? MARKT.grundwert.mischling!;
  const titel = (stand.drachen[e.mutter]?.titel.length ?? 0) + (stand.drachen[e.vater]?.titel.length ?? 0);
  return Math.round(grund * MARKT.eiFaktor * (1 + Math.min(MARKT.eiTitelMax, MARKT.eiJeTitel * titel)) * erloesFaktor(stand));
}

export function pruefeEiAbgabe(stand: Spielstand, eiId: string): string | null {
  return stand.eier[eiId] ? null : 'Dieses Ei gibt es nicht mehr.';
}

/** Gibt ein Ei an den Verband ab (kleiner Erlös). Auch Eier im Nest lassen sich abgeben. */
export function gibEiAb(stand: Spielstand, eiId: string): { stand: Spielstand; erloes: number } {
  const e = ei(stand, eiId);
  const erloes = eiPreis(stand, eiId);
  const { [e.id]: _, ...eier } = stand.eier;
  return {
    stand: {
      ...stand,
      eier,
      gestuet: { ...stand.gestuet, geld: stand.gestuet.geld + erloes },
      tagewerke: { ...stand.tagewerke, geplant: stand.tagewerke.geplant.filter((t) => t.ziel !== eiId) },
    },
    erloes,
  };
}

// ---------------------------------------------------------------- Schlupf und Verfall

/** Verbandskennzeichen aus Gestüt-Kürzel und laufender Nummer, z. B. „AS-17“. */
export function kennzeichenFuer(stand: Spielstand, id: string): string {
  return `${stand.gestuet.kuerzel}-${idNummer(id)}`;
}

/**
 * Wochenwechsel im Bruthaus: Eier im Nest schlüpfen nach der Brutdauer (Geschlecht nach Bruttemperatur,
 * inkl. Umkehr), ungebrütete Eier verfallen nach zwei Wochen. Schlüpflinge bleiben im Nest.
 */
export function brutWoche(stand: Spielstand, zufall: Zufall): { stand: Spielstand; ereignisse: Ereignis[] } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  const eier = Object.values(s.eier).sort((a, b) => idNummer(a.id) - idNummer(b.id));
  const mutterName = (e: Ei) => s.drachen[e.mutter]?.rufname ?? e.mutter;
  for (const e of eier) {
    if (e.zustand === 'gelagert') {
      const alter = s.woche - e.gelegt;
      if (alter >= BRUT.lagerWochen) {
        const { [e.id]: _, ...rest } = s.eier;
        s = { ...s, eier: rest };
        ereignisse.push({ art: 'eiVerfallen', text: `Ein ungebrütetes Ei von ${mutterName(e)} ist verdorben.` });
      } else if (alter === BRUT.lagerWochen - 1) {
        ereignisse.push({ art: 'warnung', text: `Ein Ei von ${mutterName(e)} verdirbt nächste Woche, wenn es nicht ins Nest kommt.` });
      }
      continue;
    }
    if (e.schlupfWoche === null || e.schlupfWoche > s.woche) continue;
    const { [e.id]: _, ...rest } = s.eier;
    s = { ...s, eier: rest };
    const temperatur = e.bruttemperatur ?? s.bruthaus.temperatur;
    if (!e.schlupfSicher && !zufall.chance(schlupfchance(e, temperatur))) {
      ereignisse.push({ art: 'taubesEi', text: `Ein Ei von ${mutterName(e)} ist nicht geschlüpft.` });
      continue;
    }
    const { geschlecht, umgekehrt } = bestimmeGeschlecht(e.genom, temperatur, zufall);
    const kennzeichen = kennzeichenFuer(s, e.id);
    const kind = schluepfling(e, { mutter: s.drachen[e.mutter], vater: s.drachen[e.vater] }, kennzeichen, geschlecht, umgekehrt, s.woche, zufall.abzweigen());
    s = mitDrache({ ...s, stammbaum: trageEin(s.stammbaum, kind.id, { mutter: e.mutter, vater: e.vater }) }, kind);
    for (const elternId of [e.mutter, e.vater]) {
      const el = s.drachen[elternId];
      if (el) s = mitDrache(s, mitLebensbuch(el, { woche: s.woche, art: 'nachkommen', text: `Nachwuchs geschlüpft: ${kennzeichen}.`, bezug: kind.id }));
    }
    const geschlechtText = geschlecht === 'weiblich' ? 'ein Weibchen' : 'ein Männchen';
    ereignisse.push({ art: 'schlupf', text: `Im Bruthaus ist ${geschlechtText} geschlüpft (${kennzeichen}). Es wartet auf seinen Namen.`, drachenId: kind.id });
    s = schreibeBrief(s, {
      art: 'verband', absender: ABSENDER.verband, betreff: `Eintragung ${kennzeichen}`, drachenId: kind.id,
      text: `Der Schlüpfling von ${mutterName(e)} und ${s.drachen[e.vater]?.rufname ?? e.vater} ist unter dem Kennzeichen ${kennzeichen} `
        + `ins Zuchtbuch eingetragen (${geschlecht === 'weiblich' ? 'Weibchen' : 'Männchen'}).\n\nBitte teilen Sie uns bei Gelegenheit seinen Namen mit.`,
    });
  }
  return { stand: s, ereignisse };
}
