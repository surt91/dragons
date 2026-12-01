/**
 * Gelege und Brut (aufzucht.md, ADR 0007, 0012): Gelege mit 1–3 Eiern (Art-Basis, `CLUTCH` ±1), seltene
 * Ereignisse je Ei. Eier lagern zunächst ungebrütet im Bruthaus; der Spieler legt sie in ein Nest (`bruteAus`) oder
 * gibt sie an einen Halter ab (`gibEiAb` in halter.ts). Nach zwei Wochen gehen ungebrütete Eier von selbst an einen
 * Halter. Im Nest bestimmt die Bruttemperatur Brutdauer, Temperatur-Umkehr und Schlupfchance.
 * Die Verpaarung selbst (Partner, Prüfung, Vorschau) steht in verpaarung.ts.
 */
import { trageEin } from '../abstammung.ts';
import { ARTEN } from '../daten/arten.ts';
import { ELEMENTE } from '../daten/elemente.ts';
import { RITUAL } from '../daten/verwandtschaft.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { locusAusdruck, werteLociAus } from '../genetik/ausdruck.ts';
import { genotyp } from '../genetik/genom.ts';
import { artFrequenzen } from '../genetik/gruender.ts';
import { GEN_KATALOG } from '../genetik/katalog.ts';
import {
  type AllelId, type Genom, type LocusId, type Mutationsereignis, type Strang, type StrangPaar, mutationsHerkunft,
} from '../genetik/typen.ts';
import { verpaare, bestimmeGeschlecht } from '../genetik/vererbung.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import { type Artanteile, type Kreuzbarkeit, artanteileNachwuchs, kreuzbarkeit } from '../kreuzbarkeit.ts';
import type { Zufall } from '../zufall.ts';
import { BRUT, BRUT_MODI, type BrutModus } from './daten/aufzucht.ts';
import { EIGENHEIT_WIRKUNG } from './daten/drachenleben.ts';
import { KONTOR_VERKAUFSBONUS, MARKT, RUF, WISSENSCHAFTLER_BONUS } from './daten/wirtschaft.ts';
import { BEMERKENSWERTE_MUTATIONEN, type BemerkenswerteMutationDef, SELTENE_EREIGNISSE } from './daten/zucht.ts';
import { hatEigenheit, mitLebensbuch } from './drachenleben.ts';
import { schluepfling } from './erzeugung.ts';
import { personalAbwesend } from './gestuet.ts';
import {
  freieNester, gebaeudeStufe, geraeteAmEi, hauptart, idNummer, kalender, mitDrache, phaenotypVon,
} from './grundlagen.ts';
import { ABSENDER, AMTLICHER_GRUSS, briefschluss, schreibeBrief } from './post.ts';
import { type Drache, type Ei, type EiBesonderheit, type Ereignis, type Spielstand, Spielfehler } from './typen.ts';

export function brutdauer(temperatur: number): number {
  for (const stufe of BRUT.brutdauer) if (temperatur < stufe.unter) return stufe.wochen;
  return BRUT.brutdauerHeiss;
}

/** Ordnet eine (auch ältere) Bruttemperatur einem der beiden Modi zu (ADR 0037). */
export function brutModus(temperatur: number): BrutModus {
  return temperatur >= BRUT.warmAb ? 'warm' : 'normal';
}

/** Bildet jede (auch ältere) Bruttemperatur auf die Temperatur des passenden Brutmodus ab (32 oder 34 °C). */
export function normalisiereBruttemperatur(temperatur: number): number {
  return BRUT.modi[brutModus(temperatur)].temperatur;
}

/** Stellt das Feuerbecken des Bruthauses auf Normal (32 °C) oder Warm (34 °C). Gilt für Eier, die ab jetzt ins Nest kommen. */
export function setzeBrutmodus(stand: Spielstand, modus: BrutModus): Spielstand {
  return { ...stand, bruthaus: { temperatur: BRUT.modi[modus].temperatur } };
}

/** Stellt das Feuerbecken des Bruthauses ein (erlaubt sind nur die Temperaturen der Brutmodi: 32 °C oder 34 °C). */
export function setzeBruttemperatur(stand: Spielstand, temperatur: number): Spielstand {
  const gueltig = BRUT_MODI.some((m) => BRUT.modi[m].temperatur === temperatur);
  if (!gueltig) {
    const werte = BRUT_MODI.map((m) => `${BRUT.modi[m].temperatur} °C`).join(' oder ');
    throw new Spielfehler('ungueltigeTemperatur', `Das Bruthaus kennt nur ${werte}.`);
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

// ---------------------------------------------------------------- Verpaarung (Grundlagen)

/**
 * Hybrid-Fruchtbarkeit eines Elternteils für ein Gelege: sein `fruchtbarkeitsFaktor`; mit Ritual zählt der niedrige
 * Faktor eines Tiers aus einer Ritual-Kreuzung nicht (`RITUAL.fruchtbarkeitMitRitual`).
 */
export function elternFruchtbarkeit(d: Pick<Drache, 'fruchtbarkeitsFaktor' | 'ausRitual'>, mitRitual = false): number {
  return mitRitual && d.ausRitual ? Math.max(d.fruchtbarkeitsFaktor, RITUAL.fruchtbarkeitMitRitual) : d.fruchtbarkeitsFaktor;
}

/**
 * Chance auf ein Gelege: Kreuzbarkeit, Fruchtbarkeit beider Eltern, Hybrid-Fruchtbarkeit, Frühling. `mitRitual` ist
 * der Schalter für das Ritual (nach 1.0, `RITUAL`): Ohne Ritual gelingt eine Kreuzung mit `ritualNoetig` nie (0), und
 * Eltern aus einer Ritual-Kreuzung tragen ihren niedrigen Faktor bei; mit Ritual gelingt die Kreuzung, und deren
 * Unfruchtbarkeit zählt für dieses Gelege nicht.
 */
export function gelegeChance(stand: Spielstand, m: Drache, v: Drache, k: Kreuzbarkeit, mitRitual = false): number {
  if (k.ritualNoetig && !mitRitual) return 0;
  const fm = phaenotypVon(m).potenzial.fruchtbarkeit;
  const fv = phaenotypVon(v).potenzial.fruchtbarkeit;
  const fruehling = kalender(stand.woche).jahreszeit === 'fruehling' ? BRUT.fruehlingsBonus : 1;
  const hybrid = elternFruchtbarkeit(m, mitRitual) * elternFruchtbarkeit(v, mitRitual);
  const p = k.fruchtbarkeit * (0.55 + (0.45 * fm) / 100) * (0.8 + (0.2 * fv) / 100) * hybrid * fruehling;
  return Math.min(0.98, Math.max(0, p));
}

/** Vitalität eines Eis: Kreuzbarkeit · eigenes Genom · Brutpflege-Instinkt der Mutter, Fürsorgliche Eltern und Anatomin helfen. */
function vitalitaet(m: Drache, v: Drache, k: Kreuzbarkeit, embryoSchlupf: number, bonus = 0): number {
  const brutpflege = BRUT.brutpflegeBasis + (BRUT.brutpflegeAnteil * phaenotypVon(m).potenzial.brutpflege) / 100;
  const fuersorge = (hatEigenheit(m, 'fuersorglich') ? EIGENHEIT_WIRKUNG.fuersorglichMutter : 0)
    + (hatEigenheit(v, 'fuersorglich') ? EIGENHEIT_WIRKUNG.fuersorglichVater : 0) + bonus;
  return Math.min(BRUT.vitalitaetMax, Math.round((k.schlupfrate * embryoSchlupf * brutpflege + fuersorge) * 10000) / 10000);
}

/** Häufigkeit eines Allels in den Arten eines Tiers (nach Artanteilen gewichtet). */
function allelHaeufigkeit(artanteile: Artanteile, locus: LocusId, allel: AllelId): number {
  let summe = 0;
  let gewicht = 0;
  for (const [art, anteil] of Object.entries(artanteile) as [ArtId, number][]) {
    if (!anteil || !ARTEN[art]) continue;
    summe += anteil * (artFrequenzen(art, GEN_KATALOG.nachId[locus]!)[allel] ?? 0);
    gewicht += anteil;
  }
  return gewicht > 0 ? summe / gewicht : 0;
}

/** Setzt ein Allel auf einem Strang (mütterlich oder väterlich) eines Locus. */
function mitAllel(genom: Genom, locus: LocusId, seite: 0 | 1, allel: AllelId, herkunft: string): Genom {
  const def = GEN_KATALOG.nachId[locus]!;
  const neu = (strang: Strang): Strang => ({ ...strang, [locus]: { id: allel, herkunft } });
  if (def.chromosom === 'Z') {
    const [m, v] = genom.gonosomen;
    return { ...genom, gonosomen: seite === 0 && m !== 'W' ? [neu(m), v] : [m, neu(v)] };
  }
  const i = def.chromosom - 1;
  return { ...genom, autosomen: genom.autosomen.map((paar, k): StrangPaar => (k !== i ? paar : seite === 0 ? [neu(paar[0]), paar[1]] : [paar[0], neu(paar[1])])) };
}

/**
 * Bemerkenswerte Mutation (ADR 0012): ein sichtbares, in der Art seltenes Allel aus `BEMERKENSWERTE_MUTATIONEN` auf
 * einem Strang des Eis. Nur Kandidaten, die das Aussehen wirklich ändern; nie Defekte. `null`, wenn keiner passt.
 */
export function bemerkenswerteMutation(
  genom: Genom, artanteile: Artanteile, kindId: string, z: Zufall,
): { genom: Genom; besonderheit: EiBesonderheit } | null {
  const vorher = JSON.stringify(ausdruecken(genom).aussehen);
  const herkunft = mutationsHerkunft(kindId);
  const kandidaten: { def: BemerkenswerteMutationDef; genom: Genom }[] = [];
  for (const def of BEMERKENSWERTE_MUTATIONEN) {
    if (genotyp(genom, def.locus).includes(def.allel)) continue;
    if (allelHaeufigkeit(artanteile, def.locus, def.allel) >= SELTENE_EREIGNISSE.seltenUnter) continue;
    const seite: 0 | 1 = GEN_KATALOG.nachId[def.locus]!.chromosom === 'Z' && genom.gonosomen[0] === 'W' ? 1 : z.chance(0.5) ? 0 : 1;
    const neu = mitAllel(genom, def.locus, seite, def.allel, herkunft);
    if (JSON.stringify(ausdruecken(neu).aussehen) !== vorher) kandidaten.push({ def, genom: neu });
  }
  if (kandidaten.length === 0) return null;
  const summe = kandidaten.reduce((x, k) => x + k.def.gewicht, 0);
  let r = z.zahl() * summe;
  const wahl = kandidaten.find((k) => (r -= k.def.gewicht) < 0) ?? kandidaten[kandidaten.length - 1]!;
  return { genom: wahl.genom, besonderheit: { art: 'mutation', locus: wahl.def.locus, allel: wahl.def.allel, name: wahl.def.name, text: wahl.def.text } };
}

function hybridBesonderheit(m: Mutationsereignis): EiBesonderheit {
  const name = ELEMENTE.find((e) => e.id === m.zu)?.name ?? m.zu;
  return {
    art: 'hybrid', locus: m.locus, allel: m.zu, name: `Hybrid-Element ${name}`,
    text: `In diesem Ei ist das Hybrid-Element ${name} fest verankert.`,
  };
}

/**
 * Erzeugt die Eier eines Geleges (ungebrütet) – auch für den Spielstart. Seltene Ereignisse je Ei: Hybrid-Fixierung
 * (`SELTENE_EREIGNISSE.hybridFixierung` je Keimzelle) und eine bemerkenswerte Mutation (5 % je Ei).
 */
export function legeEier(stand: Spielstand, mutterId: string, vaterId: string, anzahl: number, z: Zufall): { stand: Spielstand; eier: Ei[] } {
  let s = stand;
  const m = s.drachen[mutterId]!;
  const v = s.drachen[vaterId]!;
  const k = kreuzbarkeit(m.artanteile, v.artanteile);
  const artanteile = artanteileNachwuchs(m.artanteile, v.artanteile);
  const anatominBonus = s.personal.some((p) => p.rolle === 'wissenschaftler' && p.fach === 'anatomin' && !personalAbwesend(s, p))
    ? WISSENSCHAFTLER_BONUS.anatominEiVitalitaet : 0;
  const eier: Ei[] = [];
  for (let i = 0; i < anzahl; i++) {
    const id = `D${s.naechsteNummer}`;
    s = { ...s, naechsteNummer: s.naechsteNummer + 1 };
    const zeugung = verpaare(m.genom, v.genom, z, { kindId: id, parameter: { hybridFixierungsrate: SELTENE_EREIGNISSE.hybridFixierung } });
    let genom = zeugung.genom;
    const hybrid = zeugung.mutationen.find((x) => x.hybridFixierung);
    let besonderheit: EiBesonderheit | undefined = hybrid ? hybridBesonderheit(hybrid) : undefined;
    if (!besonderheit && z.chance(SELTENE_EREIGNISSE.bemerkenswerteMutation)) {
      const mutation = bemerkenswerteMutation(genom, artanteile, id, z);
      if (mutation) {
        genom = mutation.genom;
        besonderheit = mutation.besonderheit;
      }
    }
    const embryo = ausdruecken(genom);
    eier.push({
      id, genom, musterSeed: Math.floor(z.zahl() * 2 ** 31), mutter: m.id, vater: v.id, artanteile,
      gelegt: s.woche, zustand: 'gelagert', brutBeginn: null, schlupfWoche: null, bruttemperatur: null,
      vitalitaet: vitalitaet(m, v, k, embryo.zucht.schlupfchance, anatominBonus), brutpflege: 0,
      fruchtbarkeitsFaktor: k.nachwuchsFruchtbarkeit,
      ...(k.ritualNoetig ? { ausRitual: true } : {}),
      ...(besonderheit ? { besonderheit } : {}),
    });
  }
  const text = (partner: Drache, rolle: string) => `${anzahl === 1 ? 'Ein Ei' : `Gelege mit ${anzahl} Eiern`}, ${rolle}: ${partner.rufname}.`;
  s = mitDrache(s, mitLebensbuch({ ...m, letzteVerpaarung: s.woche, letztesGelege: s.woche }, { woche: s.woche, art: 'nachkommen', text: text(v, 'Vater'), bezug: v.id }));
  s = mitDrache(s, mitLebensbuch(s.drachen[v.id]!, { woche: s.woche, art: 'nachkommen', text: text(m, 'Mutter'), bezug: m.id }));
  s = { ...s, eier: { ...s.eier, ...Object.fromEntries(eier.map((e) => [e.id, e])) } };
  return { stand: s, eier };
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
  if (freieNester(stand) <= 0) return 'Kein freies Nest.';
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

/** Prüft die Abgabe eines Eis an einen Halter (`gibEiAb`); liefert den Grund oder `null`. */
export function pruefeEiAbgabe(stand: Spielstand, eiId: string): string | null {
  return stand.eier[eiId] ? null : 'Dieses Ei gibt es nicht mehr.';
}

// ---------------------------------------------------------------- Schlupf

/** Verbandskennzeichen aus Gestüt-Kürzel und laufender Nummer, z. B. „AS-17“. */
export function kennzeichenFuer(stand: Spielstand, id: string): string {
  return `${stand.gestuet.kuerzel}-${idNummer(id)}`;
}

/**
 * Wochenwechsel im Bruthaus: Eier im Nest schlüpfen nach der Brutdauer (Geschlecht nach Bruttemperatur,
 * inkl. Umkehr). Schlüpflinge bleiben im Nest. Ungebrütete Eier, die nächste Woche an einen Halter gehen, werden
 * angekündigt (die Abgabe selbst übernimmt `halterWoche`).
 */
export function brutWoche(stand: Spielstand, zufall: Zufall): { stand: Spielstand; ereignisse: Ereignis[] } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  const eier = Object.values(s.eier).sort((a, b) => idNummer(a.id) - idNummer(b.id));
  const mutterName = (e: Ei) => s.drachen[e.mutter]?.rufname ?? e.mutter;
  const befund = geraeteAmEi(s);
  for (const e of eier) {
    if (e.zustand === 'gelagert') {
      if (s.woche - e.gelegt === BRUT.lagerWochen - 1) {
        ereignisse.push({ art: 'warnung', text: `Ein Ei von ${mutterName(e)} braucht bis nächste Woche ein Nest.` });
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
    let kind = schluepfling(e, { mutter: s.drachen[e.mutter], vater: s.drachen[e.vater] }, kennzeichen, geschlecht, umgekehrt, s.woche, zufall.abzweigen());
    if (befund.length > 0) kind = { ...kind, befund };
    s = mitDrache({ ...s, stammbaum: trageEin(s.stammbaum, kind.id, { mutter: e.mutter, vater: e.vater }) }, kind);
    for (const elternId of [e.mutter, e.vater]) {
      const el = s.drachen[elternId];
      if (el) s = mitDrache(s, mitLebensbuch(el, { woche: s.woche, art: 'nachkommen', text: `Nachwuchs geschlüpft: ${kennzeichen}.`, bezug: kind.id }));
    }
    const geschlechtText = geschlecht === 'weiblich' ? 'ein Weibchen' : 'ein Männchen';
    ereignisse.push({ art: 'schlupf', text: `Im Bruthaus ist ${geschlechtText} geschlüpft.`, drachenId: kind.id });
    if (e.besonderheit) ereignisse.push({ art: 'mutation', text: `Etwas Besonderes bei ${kennzeichen}: ${e.besonderheit.text}`, drachenId: kind.id });
    s = schreibeBrief(s, {
      art: 'verband', absender: ABSENDER.verband, betreff: `Eintragung ${kennzeichen}`, drachenId: kind.id,
      text: `Der Verband beglückwünscht Sie zum Nachwuchs. Das ${geschlecht === 'weiblich' ? 'Weibchen' : 'Männchen'} von ${mutterName(e)} `
        + `und ${s.drachen[e.vater]?.rufname ?? e.vater} ist unter dem Kennzeichen ${kennzeichen} im Zuchtbuch eingetragen.`
        + (e.besonderheit ? ` Besonders vermerkt sei: ${e.besonderheit.text}` : '')
        + `\n\nDen Namen des Tieres erwarten wir mit Interesse.\n\n${briefschluss(AMTLICHER_GRUSS, ABSENDER.verband)}`,
    });
  }
  return { stand: s, ereignisse };
}
