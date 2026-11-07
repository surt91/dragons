/**
 * Wettbewerbe Schau und Rennen mit Leistungskorridor (wettbewerbe.md, ADR 0002).
 *
 * Ablauf für die App:
 *   1. `veranstaltungenInWoche(stand)` – was steht diese Woche an?
 *   2. `bereiteStartVor(stand, veranstaltungId, drachenId)` – Nennung, Startgebühr, alles fürs Minispiel
 *   3. `werteStartAus(stand, startId, p)` – p aus dem Minispiel (0–1) oder `'coach'`
 * Nicht ausgewertete Starts löst am Wochenende der beste Coach (mindestens der Stallbursche) auf.
 */
import type { Aussehen } from '../aussehen.ts';
import { ARTEN } from '../daten/arten.ts';
import { REFERENZ_AUSSEHEN, type ArtId } from '../daten/referenz-aussehen.ts';
import type { Phaenotyp } from '../genetik/phaenotyp.ts';
import type { Zufall } from '../zufall.ts';
import { COACH } from './daten/wirtschaft.ts';
import {
  ASSISTENZ_P, BINDUNG_KORRIDOR, ERGEBNIS_RAUSCHEN, KALENDER, KORRIDOR, LIGEN, NENNUNGSLIMIT, NPC_SKILL, NPC_STAERKE,
  RENNEN, RIVALEN_GESTUETE, SCHAU, SOMMER_PREISFAKTOR, STANDARD_MERKMALE, STRECKENPROFILE, TAGESFORM_JE_ERSCHOEPFUNG, TEILNEHMER,
} from './daten/wettbewerb.ts';
import {
  aussehenVon, auspraegung, eigenerDrache, festerZufall, glanzAuspraegung, kalender, lebensphase, mitDrache, neueId,
  phaenotypVon, symmetrieAuspraegung, zufallsname, zufallsstrom,
} from './grundlagen.ts';
import {
  type Disziplin, type Drache, type Gegner, type Korridor, type Liga, type Personal, type Platzierung, type SchauKlasse,
  type Spielstand, Spielfehler, type Start, type StartErgebnis, type Streckenprofil,
} from './typen.ts';

/** Arten des Vertical Slice (Schau-Klassen, Händlerangebot). */
export const SLICE_ARTEN: readonly ArtId[] = ['glutdrache', 'wyvern', 'funkendrache'];

export interface Veranstaltung {
  readonly id: string;
  readonly woche: number;
  readonly name: string;
  readonly disziplin: Disziplin;
  readonly liga: Liga;
  readonly klasse?: SchauKlasse;
  readonly strecke?: Streckenprofil;
  readonly startgebuehr: number;
  /** Preisgeld für Platz 1, 2, 3 … */
  readonly preisgeld: readonly number[];
  readonly rufMindestens: number;
}

// ---------------------------------------------------------------- Kalender

/** Veranstaltungen einer Woche – eine reine Funktion des Kalenders. */
export function veranstaltungenInWoche(woche: number): Veranstaltung[] {
  const { jahr, wocheImJahr, jahreszeit } = kalender(woche);
  const liga: Liga = (KALENDER.regionalWochen as readonly number[]).includes(wocheImJahr) ? 'regional' : 'dorf';
  const l = LIGEN[liga];
  const faktor = jahreszeit === 'sommer' ? SOMMER_PREISFAKTOR : 1;
  const preisgeld = l.preisgeld.map((x) => Math.round(x * faktor));
  const ergebnis: Veranstaltung[] = [];
  if ((KALENDER.schauWochen as readonly number[]).includes(wocheImJahr)) {
    const klassen: readonly SchauKlasse[] = ['offen', ...SLICE_ARTEN];
    const klasse = klassen[(jahr + wocheImJahr) % klassen.length]!;
    const ort = jahreszeit === 'winter' ? 'Hallenschau' : liga === 'regional' ? 'Sommerschau' : 'Dorfschau';
    ergebnis.push({
      id: `J${jahr}-W${wocheImJahr}-schau`, woche, disziplin: 'schau', liga, klasse,
      name: `${ort} (${klasse === 'offen' ? 'offene Klasse' : ARTEN[klasse].name})`,
      startgebuehr: l.startgebuehr, preisgeld, rufMindestens: l.rufMindestens,
    });
  }
  if ((KALENDER.rennWochen as readonly number[]).includes(wocheImJahr)) {
    const profile = Object.keys(STRECKENPROFILE) as Streckenprofil[];
    const strecke = profile[(jahr + wocheImJahr) % profile.length]!;
    ergebnis.push({
      id: `J${jahr}-W${wocheImJahr}-rennen`, woche, disziplin: 'rennen', liga, strecke,
      name: `${liga === 'regional' ? 'Sommerrennen' : 'Dorfrennen'} (${STRECKENPROFILE[strecke].name})`,
      startgebuehr: l.startgebuehr, preisgeld, rufMindestens: l.rufMindestens,
    });
  }
  return ergebnis;
}

/** Veranstaltungen der nächsten Wochen (inklusive der aktuellen). */
export function kalenderVorschau(stand: Spielstand, wochen = 6): Veranstaltung[] {
  return Array.from({ length: wochen }, (_, i) => veranstaltungenInWoche(stand.woche + i)).flat();
}

export function veranstaltung(id: string): Veranstaltung {
  const m = /^J(\d+)-W(\d+)-(schau|rennen)$/.exec(id);
  const v = m ? veranstaltungenInWoche((Number(m[1]) - 1) * 24 + Number(m[2]) - 1).find((x) => x.id === id) : undefined;
  if (!v) throw new Spielfehler('unbekannteVeranstaltung', `Veranstaltung ${id} gibt es nicht.`);
  return v;
}

// ---------------------------------------------------------------- Rassestandard

export interface Rassestandard {
  readonly art: ArtId;
  readonly name: string;
  readonly ideal: Aussehen;
}

/** Rassestandard einer Art: abgeleitet aus dem typischen Aussehen (REFERENZ_AUSSEHEN). */
export function rassestandard(art: ArtId): Rassestandard {
  return { art, name: `Standard ${ARTEN[art].name}`, ideal: REFERENZ_AUSSEHEN[art] };
}

/** Standardtreue 0–100: gewichtete Übereinstimmung von Bauplan, Formen, Farbton, Flügeln und Proportionen. */
export function standardtreue(aussehen: Aussehen, klasse: SchauKlasse): number {
  if (klasse === 'offen') return Math.max(...SLICE_ARTEN.map((art) => standardtreue(aussehen, art)));
  const ideal = rassestandard(klasse).ideal;
  const m = STANDARD_MERKMALE;
  let summe = 0;
  let gewichte = 0;
  const merkmal = (gewicht: number, treffer: number) => {
    summe += gewicht * Math.max(0, Math.min(1, treffer));
    gewichte += gewicht;
  };
  merkmal(m.diskret.bauplan, aussehen.bauplan === ideal.bauplan ? 1 : 0);
  merkmal(m.diskret.hornTyp, aussehen.hornTyp === ideal.hornTyp ? 1 : 0);
  merkmal(m.diskret.rueckenTyp, aussehen.rueckenTyp === ideal.rueckenTyp ? 1 : 0);
  merkmal(m.diskret.schwanzSpitze, aussehen.schwanzSpitze === ideal.schwanzSpitze ? 1 : 0);
  merkmal(m.diskret.musterTyp, aussehen.muster.typ === ideal.muster.typ ? 1 : 0);
  const dh = Math.abs(((aussehen.farbe.h - ideal.farbe.h + 540) % 360) - 180);
  merkmal(m.farbton.gewicht, 1 - dh / m.farbton.toleranz);
  merkmal(m.fluegel.gewicht, 1 - Math.abs(aussehen.fluegel - ideal.fluegel) / m.fluegel.toleranz);
  merkmal(m.rumpfLaenge.gewicht, 1 - Math.abs(aussehen.rumpfLaenge / ideal.rumpfLaenge - 1) / m.rumpfLaenge.toleranz);
  merkmal(m.schnauze.gewicht, 1 - Math.abs(aussehen.schnauze - ideal.schnauze) / m.schnauze.toleranz);
  merkmal(m.kontrast.gewicht, 1 - Math.abs(aussehen.muster.kontrast - ideal.muster.kontrast) / m.kontrast.toleranz);
  return Math.round((100 * summe) / gewichte);
}

// ---------------------------------------------------------------- Basiswert und Korridor

export interface Basiswert {
  readonly basiswert: number;
  /** Für das Minispiel relevante Werte (Ausprägung, 0–100). */
  readonly werte: Readonly<Record<string, number>>;
  readonly tagesform: number;
}

export function basiswert(d: Drache, v: Veranstaltung, woche: number, phaenotyp: Phaenotyp = phaenotypVon(d)): Basiswert {
  const tagesform = 1 - TAGESFORM_JE_ERSCHOEPFUNG * d.erschoepfung;
  if (v.disziplin === 'rennen') {
    const a = auspraegung(d, phaenotyp);
    const werte = {
      geschwindigkeit: Math.max(0, a.geschwindigkeit - 10 * d.uebergewicht),
      wendigkeit: a.wendigkeit,
      ausdauer: a.ausdauer,
      masse: Math.min(100, a.masse + 10 * d.uebergewicht),
    };
    const gewichte = STRECKENPROFILE[v.strecke ?? 'sprint'].gewichte;
    let b = 0;
    for (const [attribut, w] of Object.entries(gewichte)) b += w * (werte[attribut as keyof typeof werte] ?? 0);
    b -= RENNEN.masseMalus * Math.max(0, werte.masse - RENNEN.masseSchwelle);
    const aussehen = phaenotyp.aussehen;
    const flugfaehig = aussehen.bauplan === 'himmel' || aussehen.fluegel >= RENNEN.flugMindestFluegel;
    if (!flugfaehig) b *= RENNEN.flugunfaehigFaktor;
    return { basiswert: runde(Math.max(1, b * tagesform)), werte, tagesform };
  }
  const werte = {
    standardtreue: standardtreue(aussehenVon(d, woche, phaenotyp), v.klasse ?? 'offen'),
    glanz: glanzAuspraegung(d, phaenotyp),
    symmetrie: symmetrieAuspraegung(d, phaenotyp),
    seltenheit: phaenotyp.potenzial.seltenheit,
    gelassenheit: phaenotyp.potenzial.gelassenheit,
    praesentation: Math.round(100 * d.praesentation),
  };
  const b = SCHAU.standardtreue * werte.standardtreue + SCHAU.glanz * werte.glanz + SCHAU.symmetrie * werte.symmetrie
    + SCHAU.seltenheit * werte.seltenheit + SCHAU.gelassenheit * werte.gelassenheit;
  return { basiswert: runde(Math.max(1, b * tagesform * (1 + SCHAU.praesentationBonus * d.praesentation))), werte, tagesform };
}

/** Leistungskorridor; hohe Bindung erweitert die obere Grenze. */
export function korridor(disziplin: Disziplin, b: number, bindung: number): Korridor {
  const { u, o } = KORRIDOR[disziplin];
  return { min: runde(b * (1 - u)), max: runde(b * (1 + o + (BINDUNG_KORRIDOR * bindung) / 100)) };
}

function ergebnisImKorridor(k: Korridor, p: number, b: number, zufall: Zufall): number {
  return runde(k.min + Math.min(1, Math.max(0, p)) * (k.max - k.min) + zufall.gauss() * ERGEBNIS_RAUSCHEN * b);
}

/** p aus der Verteilung eines Coaches mit Skill 0–10. */
export function coachP(skill: number, zufall: Zufall): number {
  const mittel = COACH.pBasis + COACH.pJeSkill * skill;
  const streuung = Math.max(COACH.streuungMin, COACH.streuungBasis - COACH.streuungJeSkill * skill);
  return Math.min(1, Math.max(0, mittel + streuung * zufall.gauss()));
}

/** Bester verfügbarer Coach für eine Disziplin (der Stallbursche kann alle). */
export function besterCoach(stand: Spielstand, disziplin: Disziplin): Personal | null {
  const coaches = stand.personal.filter((p) => p.rolle === 'coach' && (p.disziplin === disziplin || p.disziplin === 'alle'));
  return coaches.sort((a, b) => b.stufe - a.stufe)[0] ?? null;
}

// ---------------------------------------------------------------- NPC-Feld

/** Gegnerfeld einer Veranstaltung: fest je Spiel (Seed) und Veranstaltung. */
export function gegnerfeld(seed: number, v: Veranstaltung): Gegner[] {
  const zufall = festerZufall(seed, `gegner:${v.id}`);
  const { mittel, streuung } = NPC_STAERKE[v.disziplin][v.liga];
  const [skillMin, skillMax] = NPC_SKILL[v.liga];
  return Array.from({ length: TEILNEHMER - 1 }, () => {
    const b = runde(Math.max(5, mittel + streuung * zufall.gauss()));
    const k = korridor(v.disziplin, b, 40 + 50 * zufall.zahl());
    const p = coachP(skillMin + (skillMax - skillMin) * zufall.zahl(), zufall);
    return {
      name: zufallsname(zufall),
      gestuet: zufall.auswahl(RIVALEN_GESTUETE),
      art: v.klasse && v.klasse !== 'offen' ? v.klasse : zufall.auswahl(SLICE_ARTEN),
      basiswert: b,
      korridor: k,
      ergebnis: ergebnisImKorridor(k, p, b, zufall),
    };
  });
}

// ---------------------------------------------------------------- Starts

export interface Startvorbereitung {
  readonly start: Start;
  readonly veranstaltung: Veranstaltung;
  readonly drache: { readonly id: string; readonly name: string; readonly aussehen: Aussehen; readonly bindung: number };
  /** Für das Minispiel relevante Werte (z. B. Geschwindigkeit, Wendigkeit, Gelassenheit). */
  readonly werte: Readonly<Record<string, number>>;
  readonly basiswert: number;
  readonly korridor: Korridor;
  readonly gegner: readonly Gegner[];
  readonly coach: { readonly name: string; readonly skill: number; readonly erwartungP: number } | null;
  /** Bei aktivem Assistenzmodus wird jedes Spieler-p durch 0,5 ersetzt. */
  readonly assistenzmodus: boolean;
}

/** Prüft, ob ein Drache bei einer Veranstaltung starten darf; liefert den Grund oder `null`. */
export function pruefeStart(stand: Spielstand, veranstaltungId: string, drachenId: string): string | null {
  let v: Veranstaltung;
  try {
    v = veranstaltung(veranstaltungId);
  } catch (e) {
    return (e as Error).message;
  }
  const d = stand.drachen[drachenId];
  if (!d || d.status !== 'stall') return 'Der Drache gehört nicht zum Gestüt.';
  if (v.woche !== stand.woche) return 'Die Veranstaltung findet nicht in dieser Woche statt.';
  const phase = lebensphase(d, stand.woche);
  if (phase !== 'halbstarker' && phase !== 'adult' && phase !== 'alt') return `${d.name} ist noch zu jung für Wettbewerbe.`;
  if (stand.gestuet.ruf < v.rufMindestens) return `Für die Liga „${LIGEN[v.liga].name}“ ist ein Ruf von ${v.rufMindestens} nötig.`;
  const eigene = [...stand.wettbewerb.offeneStarts, ...stand.wettbewerb.ergebnisse].filter((s) => s.veranstaltungId === v.id);
  if (eigene.some((s) => s.drachenId === drachenId)) return `${d.name} ist bereits genannt.`;
  if (eigene.length >= NENNUNGSLIMIT) return `Höchstens ${NENNUNGSLIMIT} Starts je Veranstaltung.`;
  if (stand.gestuet.geld < v.startgebuehr) return 'Nicht genug Geld für die Startgebühr.';
  return null;
}

/** Nennung: prüft, zahlt die Startgebühr und liefert alles, was Minispiel oder Coach brauchen. */
export function bereiteStartVor(stand: Spielstand, veranstaltungId: string, drachenId: string): { stand: Spielstand; vorbereitung: Startvorbereitung } {
  const grund = pruefeStart(stand, veranstaltungId, drachenId);
  if (grund) throw new Spielfehler('startNichtMoeglich', grund);
  const v = veranstaltung(veranstaltungId);
  const d = eigenerDrache(stand, drachenId);
  const ph = phaenotypVon(d);
  const b = basiswert(d, v, stand.woche, ph);
  const k = korridor(v.disziplin, b.basiswert, d.bindung);
  const neu = neueId(stand, 'S');
  const start: Start = { id: neu.id, veranstaltungId: v.id, drachenId, woche: stand.woche, basiswert: b.basiswert, korridor: k };
  const naechster: Spielstand = {
    ...neu.stand,
    gestuet: { ...neu.stand.gestuet, geld: neu.stand.gestuet.geld - v.startgebuehr },
    wettbewerb: { ...neu.stand.wettbewerb, offeneStarts: [...neu.stand.wettbewerb.offeneStarts, start] },
  };
  const coach = besterCoach(stand, v.disziplin);
  return {
    stand: naechster,
    vorbereitung: {
      start,
      veranstaltung: v,
      drache: { id: d.id, name: d.name, aussehen: aussehenVon(d, stand.woche, ph), bindung: d.bindung },
      werte: b.werte,
      basiswert: b.basiswert,
      korridor: k,
      gegner: gegnerfeld(stand.zufall.seed, v),
      coach: coach ? { name: coach.name, skill: coach.stufe, erwartungP: COACH.pBasis + COACH.pJeSkill * coach.stufe } : null,
      assistenzmodus: stand.einstellungen.assistenzmodus,
    },
  };
}

/**
 * Vorbereitung eines offenen Starts erneut abrufen – z. B. wenn die App neu geladen wurde und das
 * Minispiel erst später gespielt wird. Basiswert und Korridor stammen aus der Nennung.
 * (Abfrage für die App; ändert den Spielstand nicht.)
 */
export function startvorbereitung(stand: Spielstand, startId: string): Startvorbereitung {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) throw new Spielfehler('unbekannterStart', `Start ${startId} ist nicht offen.`);
  const v = veranstaltung(start.veranstaltungId);
  const d = eigenerDrache(stand, start.drachenId);
  const ph = phaenotypVon(d);
  const coach = besterCoach(stand, v.disziplin);
  return {
    start,
    veranstaltung: v,
    drache: { id: d.id, name: d.name, aussehen: aussehenVon(d, start.woche, ph), bindung: d.bindung },
    werte: basiswert(d, v, start.woche, ph).werte,
    basiswert: start.basiswert,
    korridor: start.korridor,
    gegner: gegnerfeld(stand.zufall.seed, v),
    coach: coach ? { name: coach.name, skill: coach.stufe, erwartungP: COACH.pBasis + COACH.pJeSkill * coach.stufe } : null,
    assistenzmodus: stand.einstellungen.assistenzmodus,
  };
}

/**
 * Wertet einen vorbereiteten Start aus. `p` (0–1) kommt aus dem Minispiel; mit `'coach'` übernimmt
 * der beste Coach. Im Assistenzmodus gilt für Spieler-p immer 0,5.
 */
export function werteStartAus(stand: Spielstand, startId: string, p: number | 'coach'): { stand: Spielstand; ergebnis: StartErgebnis } {
  const start = stand.wettbewerb.offeneStarts.find((s) => s.id === startId);
  if (!start) throw new Spielfehler('unbekannterStart', `Start ${startId} ist nicht offen.`);
  const v = veranstaltung(start.veranstaltungId);
  const strom = zufallsstrom(stand);
  let s = strom.stand;
  const zufall = strom.zufall;

  let pWert: number;
  let quelleP: StartErgebnis['quelleP'];
  if (p === 'coach') {
    const coach = besterCoach(s, v.disziplin);
    if (!coach) throw new Spielfehler('keinCoach', 'Kein Coach für diese Disziplin angestellt.');
    pWert = coachP(coach.stufe, zufall);
    quelleP = 'coach';
  } else if (s.einstellungen.assistenzmodus) {
    pWert = ASSISTENZ_P;
    quelleP = 'assistenz';
  } else {
    if (!(p >= 0 && p <= 1)) throw new Spielfehler('ungueltigesP', 'p muss zwischen 0 und 1 liegen.');
    pWert = p;
    quelleP = 'spieler';
  }

  const d = s.drachen[start.drachenId]!;
  const wert = ergebnisImKorridor(start.korridor, pWert, start.basiswert, zufall);
  const eigeneFrueher = s.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id);
  const feld: Platzierung[] = [
    ...gegnerfeld(s.zufall.seed, v).map((g) => ({ name: g.name, gestuet: g.gestuet, ergebnis: g.ergebnis, eigen: false })),
    ...eigeneFrueher.map((e) => ({ name: s.drachen[e.drachenId]?.name ?? e.drachenId, gestuet: s.gestuet.name, ergebnis: e.ergebnis, eigen: true })),
    { name: d.name, gestuet: s.gestuet.name, ergebnis: wert, eigen: true },
  ].sort((a, b) => b.ergebnis - a.ergebnis);
  const platz = 1 + feld.filter((x) => x.ergebnis > wert).length;
  const preisgeld = v.preisgeld[platz - 1] ?? 0;
  const rufAenderung = LIGEN[v.liga].ruf[platz - 1] ?? 0;

  const ergebnis: StartErgebnis = {
    startId, veranstaltungId: v.id, drachenId: d.id, woche: start.woche, p: pWert, quelleP, ergebnis: wert,
    platz, teilnehmer: feld.length, rangliste: feld, preisgeld, rufAenderung,
  };
  const titel = platz === 1 ? [...d.titel, `Sieger ${v.name}, Jahr ${kalender(v.woche).jahr}`] : d.titel;
  s = mitDrache(s, { ...d, titel });
  s = {
    ...s,
    gestuet: {
      ...s.gestuet,
      geld: s.gestuet.geld + preisgeld,
      ruf: Math.min(100, Math.max(0, s.gestuet.ruf + rufAenderung)),
    },
    wettbewerb: {
      offeneStarts: s.wettbewerb.offeneStarts.filter((x) => x.id !== startId),
      ergebnisse: [...s.wettbewerb.ergebnisse, ergebnis],
    },
  };
  return { stand: s, ergebnis };
}

function runde(x: number): number {
  return Math.round(x * 10) / 10;
}
