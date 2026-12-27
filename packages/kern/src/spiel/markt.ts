/**
 * Markt (wirtschaft-und-progression.md): Händlerangebot, Preisformel, Marktsättigung,
 * Kaufen (braucht eine freie Box) und Verkaufen. Fremde Tiere zeigen nur Aussehen und Zertifikate.
 */
import type { Aussehen } from '../aussehen.ts';
import { ERBKRANKHEITEN } from '../daten/erbkrankheiten.ts';
import { genotyp } from '../genetik/genom.ts';
import type { Phaenotyp } from '../genetik/phaenotyp.ts';
import { trageEin } from '../abstammung.ts';
import type { Zufall } from '../zufall.ts';
import { ABGABE_TEXTE, MARKT, RUF, WILDFANG } from './daten/wirtschaft.ts';
import { abwesenheitsGrund } from './unterwegs.ts';
import { mitLebensbuch } from './drachenleben.ts';
import { erzeugeWildDrache } from './erzeugung.ts';
import {
  artBezeichnung, artMischung, auspraegung, aussehenVon, eigenerDrache, erfahrungsSumme, festerZufall, freieBoxen, hauptart, keineBoxText, idNummer, kalender, lebensphase,
  gibZuwendungFrei, istEigen, letzterImStall, mitDrache, phaenotypVon, zufallsname, zufallsstrom,
} from './grundlagen.ts';
import { SELTENE_ARTEN, type SpielArt, VERBREITETE_ARTEN } from './daten/arten.ts';
import { standardtreue } from './standard.ts';
import { stellwerte } from './stellwerte.ts';
import { erloesFaktor } from './zucht.ts';
import { zuchtRuf } from './wettbewerb-ruf.ts';
import {
  type Angebot, DISZIPLINEN, type Drache, type Lebensphase, type Spielstand, Spielfehler, type Zertifikat,
} from './typen.ts';

/** Loci, für die Züchter „reinerbig“-Zertifikate ausstellen. */
const ZERTIFIKAT_LOCI = ['ALB', 'HORN', 'PAT'] as const;

/** Qualität 0–1: drei beste Leistungswerte und Standardtreue (bester Standard, wie für Mischlinge in der Schau). */
export function qualitaet(d: Drache, woche: number, ph: Phaenotyp = phaenotypVon(d)): number {
  const besten = Object.values(auspraegung(d, woche, ph)).sort((a, b) => b - a).slice(0, 3);
  const leistung = besten.reduce((s, x) => s + x, 0) / besten.length;
  return (0.5 * leistung + 0.5 * standardtreue(aussehenVon(d, woche, ph), 'offen')) / 100;
}

/** Marktwert ohne Sättigung und Händleraufschlag. */
export function marktwert(d: Drache, woche: number, ph: Phaenotyp = phaenotypVon(d)): number {
  const art = hauptart(d.artanteile) ?? 'mischling';
  const grund = MARKT.grundwert[art];
  const phase: Lebensphase = lebensphase(d, woche, ph);
  const titel = 1 + Math.min(MARKT.maxTitelBonus, MARKT.jeTitel * d.titel.length);
  const krank = ph.erkrankungen.length > 0 ? MARKT.krankFaktor : 1;
  const erfahrung = 1 + (MARKT.erfahrungsBonus * erfahrungsSumme(d, MARKT.erfahrungsDisziplinen)) / (100 * MARKT.erfahrungsDisziplinen);
  return grund * (MARKT.qualitaetSockel + qualitaet(d, woche, ph)) * MARKT.phase[phase] * (1 + ph.potenzial.seltenheit / 100) * titel * krank * erfahrung;
}

function saettigungsSchluessel(d: Drache): string {
  return hauptart(d.artanteile) ?? 'mischling';
}

/** Erlös beim Verkauf an den Händler (mit Marktsättigung, Kontor- und Ruf-Aufschlag; höchstens `Drache.hoechsterloes`). */
export function verkaufspreis(stand: Spielstand, drachenId: string): number {
  const d = eigenerDrache(stand, drachenId);
  const saettigung = stand.markt.saettigung[saettigungsSchluessel(d)] ?? 0;
  const preis = Math.round(marktwert(d, stand.woche) * (1 - saettigung) * erloesFaktor(stand));
  const kauf = d.gekauft;
  const nachKauf = kauf && stand.woche - kauf.woche < MARKT.rueckkaufWochen ? Math.min(preis, kauf.preis) : preis;
  return Math.min(nachKauf, d.hoechsterloes ?? Infinity);
}

/** Steht das Gestüt ohne Drachen im Stall und ohne Eier da (etwa nach dem Abschied des letzten)? */
function stehtLeer(stand: Spielstand): boolean {
  return Object.keys(stand.eier).length === 0 && !Object.values(stand.drachen).some((d) => d.status === 'stall');
}

/**
 * Was ein Angebot heute kostet. Steht der Stall leer und reicht das Geld für kein Tier, gibt die Händlerin das günstigste
 * für das, was in der Truhe liegt: So geht es auch nach dem letzten Abschied weiter.
 */
export function kaufpreis(stand: Spielstand, a: Angebot): number {
  if (!stehtLeer(stand)) return a.preis;
  const guenstigstes = stand.markt.angebot.reduce((x, y) => (y.preis < x.preis ? y : x), a);
  return a.id === guenstigstes.id ? Math.min(a.preis, Math.max(0, Math.floor(stand.gestuet.geld))) : a.preis;
}

/** Wahre Zertifikate eines Tieres, aus denen ein Züchter auswählt. */
export function moeglicheZertifikate(d: Drache): Zertifikat[] {
  const ph = phaenotypVon(d);
  const ergebnis: Zertifikat[] = [];
  for (const k of ERBKRANKHEITEN) {
    if (!ph.traeger.includes(k.id) && !ph.erkrankungen.some((e) => e.id === k.id)) ergebnis.push({ typ: 'frei', krankheit: k.id });
  }
  for (const locus of ZERTIFIKAT_LOCI) {
    const g = genotyp(d.genom, locus);
    if (g.length === 2 && g[0] === g[1]) ergebnis.push({ typ: 'reinerbig', locus, allel: g[0]! });
  }
  return ergebnis;
}

/**
 * Erzeugt ein neues Händlerangebot (Wildfänge und Züchtertiere mit Zertifikaten) aus den verbreiteten Arten. Ab dem
 * Ruf einer seltenen Art (`SPIEL_ART[art].verbreitung`) bringt der Händler zusätzlich ein Tier dieser Art mit, aus
 * einem eigenen Zufallsstrom. Ab Ruf `RUF.namhafteZuchtAb` bietet zuletzt eine namhafte Zucht ein gut ausgebildetes
 * Tier mit zwei Zertifikaten an.
 */
export function frischesAngebot(stand: Spielstand, zufall: Zufall): Spielstand {
  const { jahreszeit } = kalender(stand.woche);
  const namhaft = stand.gestuet.ruf >= RUF.namhafteZuchtAb;
  const anzahl = MARKT.angebotGroesse[jahreszeit];
  let s = stand;
  const angebot: Angebot[] = [];
  const neu = (art: SpielArt, z: Zufall, namhaftesTier: boolean) => {
    const r = erzeugeAngebot(s, art, z, namhaftesTier);
    s = r.stand;
    angebot.push(r.angebot);
  };
  for (let i = 0; i < anzahl; i++) neu(zufall.auswahl(VERBREITETE_ARTEN), zufall, false);
  for (const { art, abRuf } of SELTENE_ARTEN) {
    if (stand.gestuet.ruf >= abRuf) neu(art, festerZufall(stand.zufall.seed, `seltene-art:${art}:${stand.woche}`), false);
  }
  if (namhaft) neu(zufall.auswahl(VERBREITETE_ARTEN), zufall, true);
  return { ...s, markt: { ...s.markt, angebot, aufgefrischt: s.woche } };
}

/** Ein Angebot des Händlers: Wildfang oder Züchtertier (mit Zertifikaten) bzw. das Tier der namhaften Zucht. */
function erzeugeAngebot(stand: Spielstand, art: SpielArt, zufall: Zufall, namhaftesTier: boolean): { stand: Spielstand; angebot: Angebot } {
  const id = `D${stand.naechsteNummer}`;
  const s: Spielstand = { ...stand, naechsteNummer: stand.naechsteNummer + 1 };
  const wildfang = !namhaftesTier && zufall.chance(0.4);
  const alter = namhaftesTier ? 20 + zufall.ganzzahl(0, 20)
    : wildfang ? 14 + zufall.ganzzahl(0, 60) : zufall.chance(0.5) ? 7 + zufall.ganzzahl(0, 4) : 14 + zufall.ganzzahl(0, 30);
  const [erfahrungMin, erfahrungMax] = RUF.namhaftErfahrung;
  let d = erzeugeWildDrache(art, zufall, {
    id, name: zufallsname(zufall), woche: s.woche, alter, herkunft: 'markt',
    kennzeichen: `${wildfang ? WILDFANG.kennzeichenPraefix : 'ZB'}-${idNummer(id)}`,
    bindung: wildfang ? WILDFANG.bindung : 30,
    trainiert: namhaftesTier ? RUF.namhaftTrainiert : wildfang ? WILDFANG.trainiertMarkt : 0.15,
    erfahrung: namhaftesTier ? zufall.ganzzahl(erfahrungMin, erfahrungMax) : wildfang ? WILDFANG.erfahrung : zufall.ganzzahl(0, 15),
  });
  let zertifikate: Zertifikat[] = [];
  if (!wildfang) {
    const moeglich = moeglicheZertifikate(d);
    const n = Math.min(moeglich.length, namhaftesTier ? RUF.namhaftZertifikate : zufall.ganzzahl(1, 2));
    for (let k = 0; k < n; k++) {
      const z = zufall.auswahl(moeglich.filter((x) => !zertifikate.includes(x)));
      zertifikate = [...zertifikate, z];
    }
    d = { ...d, zertifikate };
  }
  // Der Preis steht danach im Angebot; der Faktor des Grads (`stellwerte`) gilt also ab dem nächsten Angebot.
  const preis = Math.round(
    marktwert(d, s.woche) * MARKT.aufschlag * (wildfang ? MARKT.wildfangRabatt : 1) * (1 + MARKT.jeZertifikat * zertifikate.length) * stellwerte(s).preise,
  );
  return { stand: s, angebot: { id, drache: d, preis, quelle: wildfang ? 'wildfang' : 'zuechter' } };
}

/** Was man vor dem Kauf sieht: Aussehen, grobe Art, Geschlecht, Alter, Zertifikate, Preis. */
export interface Angebotsinfo {
  readonly id: string;
  readonly name: string;
  readonly art: string;
  /** Mischung eines Mischlings oder Hybrids („Wyvern × Lindwurm“), `null` bei einer Art (`artMischung`). */
  readonly mischung: string | null;
  readonly geschlecht: Drache['geschlecht'];
  readonly alterWochen: number;
  readonly lebensphase: Lebensphase;
  readonly aussehen: Aussehen;
  readonly zertifikate: readonly Zertifikat[];
  readonly preis: number;
  readonly quelle: Angebot['quelle'];
}

export function angebotsInfo(stand: Spielstand, angebotId: string): Angebotsinfo {
  const a = stand.markt.angebot.find((x) => x.id === angebotId);
  if (!a) throw new Spielfehler('unbekanntesAngebot', `Angebot ${angebotId} gibt es nicht (mehr).`);
  const d = a.drache;
  return {
    id: a.id, name: d.name, art: artBezeichnung(d.artanteile), mischung: artMischung(d.artanteile), geschlecht: d.geschlecht,
    alterWochen: stand.woche - d.geschluepft, lebensphase: lebensphase(d, stand.woche),
    aussehen: aussehenVon(d, stand.woche), zertifikate: d.zertifikate, preis: kaufpreis(stand, a), quelle: a.quelle,
  };
}

/**
 * Prüft einen Kauf; liefert den Grund, warum er nicht geht, oder `null`.
 * (Abfrage für Knöpfe, entspricht den Prüfungen in `kaufeDrache`.)
 */
export function pruefeKauf(stand: Spielstand, angebotId: string): string | null {
  const a = stand.markt.angebot.find((x) => x.id === angebotId);
  if (!a) return 'Dieses Angebot gibt es nicht mehr.';
  const preis = kaufpreis(stand, a);
  if (stand.gestuet.geld < preis) return `Dir fehlen ${Math.ceil(preis - stand.gestuet.geld)} Gold.`;
  if (freieBoxen(stand) <= 0) return keineBoxText(stand);
  return null;
}

/** Kauft ein Tier vom Händler. Braucht Geld und eine freie Box. */
export function kaufeDrache(stand: Spielstand, angebotId: string): Spielstand {
  const a = stand.markt.angebot.find((x) => x.id === angebotId);
  if (!a) throw new Spielfehler('unbekanntesAngebot', `Angebot ${angebotId} gibt es nicht (mehr).`);
  const preis = kaufpreis(stand, a);
  if (stand.gestuet.geld < preis) throw new Spielfehler('zuWenigGeld', `Für ${a.drache.name} fehlen dir ${preis - stand.gestuet.geld} Gold.`);
  if (freieBoxen(stand) <= 0) throw new Spielfehler('stallVoll', keineBoxText(stand));
  const s: Spielstand = {
    ...stand,
    gestuet: { ...stand.gestuet, geld: stand.gestuet.geld - preis },
    markt: { ...stand.markt, angebot: stand.markt.angebot.filter((x) => x.id !== angebotId) },
    stammbaum: trageEin(stand.stammbaum, a.drache.id),
  };
  const herkunft = a.quelle === 'wildfang' ? 'Als Wildfang vom Händler gekauft.' : 'Vom Händler aus einer fremden Zucht gekauft.';
  return mitDrache(s, mitLebensbuch({ ...a.drache, gekauft: { woche: stand.woche, preis } }, { woche: stand.woche, art: 'ankunft', text: herkunft }));
}

/** Prüft einen Verkauf an den Händler: eigener Drache, nicht genannt, nicht unterwegs; Grund oder `null`. */
export function pruefeVerkauf(stand: Spielstand, drachenId: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d || !istEigen(d)) return 'Der Drache gehört nicht zum Gestüt.';
  if (stand.wettbewerb.offeneStarts.some((x) => x.drachenId === drachenId)) return `${d.rufname} ist für einen Wettbewerb angemeldet.`;
  const weg = abwesenheitsGrund(stand, drachenId);
  if (weg) return weg;
  return letzterImStall(stand, drachenId) ? ABGABE_TEXTE.letzterDrache : null;
}

/**
 * Was ein Verkauf am Ruf ändert (für die Nachfrage vor dem Verkauf): Mittelmaß kostet Ruf, Qualität bringt Ruf, unter
 * dem Deckel für Zucht und Handel (`zuchtRuf`).
 */
export function verkaufsRuf(stand: Spielstand, drachenId: string): number {
  const q = qualitaet(eigenerDrache(stand, drachenId), stand.woche);
  return zuchtRuf(stand, q < MARKT.qualitaetSchlecht ? -1 : q > MARKT.qualitaetGut ? 1 : 0).ruf;
}

/**
 * Verkauft ein eigenes Tier. Marktsättigung drückt den Preis; der Ruf ändert sich nach der Qualität (`verkaufsRuf`).
 */
export function verkaufeDrache(stand: Spielstand, drachenId: string): { stand: Spielstand; erloes: number; rufAenderung: number } {
  const d = eigenerDrache(stand, drachenId);
  const grund = pruefeVerkauf(stand, drachenId);
  if (grund) throw new Spielfehler('verkaufNichtMoeglich', grund);
  const erloes = verkaufspreis(stand, drachenId);
  const rufAenderung = verkaufsRuf(stand, drachenId);
  const schluessel = saettigungsSchluessel(d);
  const saettigung = Math.min(MARKT.saettigungMax, (stand.markt.saettigung[schluessel] ?? 0) + MARKT.saettigungJeVerkauf);
  const s: Spielstand = gibZuwendungFrei({
    ...stand,
    gestuet: { ...stand.gestuet, geld: stand.gestuet.geld + erloes, ruf: Math.min(100, Math.max(0, stand.gestuet.ruf + rufAenderung)) },
    markt: { ...stand.markt, saettigung: { ...stand.markt.saettigung, [schluessel]: saettigung } },
  }, drachenId, `${d.rufname} wurde verkauft.`);
  const { kinderstube: _, ...ohneKinderstube } = d;
  const abgabe = mitLebensbuch({ ...ohneKinderstube, status: 'verkauft' }, { woche: stand.woche, art: 'abgabe', text: `An den Händler abgegeben (${erloes} Gold).` });
  return { stand: mitDrache(s, abgabe), erloes, rufAenderung };
}

/** Wöchentliche Markt-Erholung und Auffrischung des Angebots. */
export function marktWoche(stand: Spielstand): { stand: Spielstand; aufgefrischt: boolean } {
  const saettigung = Object.fromEntries(
    Object.entries(stand.markt.saettigung).map(([k, x]) => [k, Math.max(0, Math.round((x - MARKT.saettigungErholung) * 1000) / 1000)]),
  );
  let s: Spielstand = { ...stand, markt: { ...stand.markt, saettigung } };
  if (s.woche - s.markt.aufgefrischt < MARKT.auffrischenAlleWochen) return { stand: s, aufgefrischt: false };
  const strom = zufallsstrom(s);
  s = frischesAngebot(strom.stand, strom.zufall);
  return { stand: s, aufgefrischt: true };
}
