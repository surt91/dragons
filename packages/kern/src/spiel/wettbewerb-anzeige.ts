/**
 * Anzeige der Wettbewerbe: Startaussicht vor der Nennung (ADR 0001, 0014), Anschlagbrett, Pokale und Ranglisten.
 * Abfragen, die den Spielstand nicht ändern.
 */
import { ASSISTENZ_P, AUSSICHT_STUFEN, DRACHE_IM_FELD, FUEHRUNG_WORTE, KAMPFLIGA } from './daten/wettbewerb.ts';
import { type Festtag, type Veranstaltung, festtagInWoche, veranstaltung } from './festtage.ts';
import { eigenerDrache, kalender } from './grundlagen.ts';
import { type Disziplin, type Korridor, type Liga, type Platzierung, type Spielstand, type StartErgebnis, type TurnierTeilnehmer } from './typen.ts';
import {
  type KorridorEinfluss, type Minispielaufgabe, gegnerfeld, imKorridor, kampfBeiP, kampfNpcFuerRivale, kampfgegnerIndex, korridorEinfluesse,
  leistungsbezug, runde, startbedingungen,
} from './wettbewerb-wertung.ts';
import { SPIELTAG_WOCHEN, spieltagIndex } from './kampfliga-plan.ts';
import { turnierViertelfinalGegner } from './kampfturnier.ts';
import { KAMPF_AUSSICHT, RINGREGELN, type RingregelDef } from './daten/minispiele.ts';
import { erzeugePilot } from './minispiele/kampf.ts';
import { ringregelVon } from './festtage.ts';
import { stellwerte } from './stellwerte.ts';
import { ehrenplatz, inHeutigerEinheit, ordnung, ordnungFuer, platzUnter } from './wettbewerb-einheit.ts';
import { aufgabenSeed, ergebnisBeiP } from './wettbewerb-leistung.ts';
import { ligaausgangAus } from './wettbewerb-kampf.ts';
import {
  type GegnerAnzeige, type Nennung, type Nennungen, gegnerAnzeigen, gestundeteGebuehr, nennungen, personalFuer, pruefeSelbstFuehren,
  pruefeStart, rufDeckelText, startzahlenSichtbar, zugangsGrund,
} from './wettbewerb.ts';

// ---------------------------------------------------------------- Startaussicht

/** Ergebnis, Platz und Preisgeld bei einer bestimmten Führungsgüte. */
export interface Aussichtsstufe {
  readonly p: number;
  /** „schwach“, „durchschnittlich“, „geübt“ bzw. der Name aus dem Personal. */
  readonly name: string;
  /** Erwartetes Ergebnis in der Einheit der Disziplin. */
  readonly ergebnis: number;
  readonly platz: number;
  readonly preisgeld: number;
}

/**
 * Einschätzung vor der Nennung: `favorit` (Platz 1 schon bei durchschnittlichem Spiel), `podium` (Platz 1–3 bei
 * durchschnittlichem Spiel), `aussenseiter` (aufs Podest nur mit gutem Spiel), `chancenlos` (selbst mit p = 1
 * kein Preisgeld).
 */
export type Einschaetzung = 'favorit' | 'podium' | 'aussenseiter' | 'chancenlos';

export const EINSCHAETZUNG_NAMEN: Readonly<Record<Einschaetzung, string>> = {
  favorit: 'Favorit', podium: 'Podestkandidat', aussenseiter: 'Außenseiter', chancenlos: 'chancenlos',
};

/** Die eigenen Zahlen – nur mit Messstand (ADR 0001). */
export interface AussichtZahlen {
  readonly basiswert: number;
  /** Korridor der Schau; `null` in direkt gewerteten Disziplinen. */
  readonly korridor: Korridor | null;
  /** Platz bei p = 1 bzw. p = 0 (ohne Rauschen und ohne die Tagesform der Gegner). */
  readonly bestenfalls: number;
  readonly schlechtestenfalls: number;
  /** Platz und Preisgeld bei schwachem (p = 0,3), durchschnittlichem (0,5) und geübtem Spiel (0,8). */
  readonly stufen: readonly Aussichtsstufe[];
  /** Wenn das Personal führt (Erwartungswert seines p). */
  readonly personal: Aussichtsstufe | null;
}

export interface Startaussicht {
  readonly veranstaltung: Veranstaltung;
  readonly drachenId: string;
  /** Grund, warum die Nennung nicht möglich ist (wie `pruefeStart`), sonst `null`. */
  readonly grund: string | null;
  /** `true` mit Messstand bzw. Talentspäher-Expertin: Dann gibt es `zahlen`. */
  readonly gemessen: boolean;
  readonly zahlen: AussichtZahlen | null;
  /** Bindung und Eigenheiten (sichtbar, Texte; unbekannte Eigenheiten heißen „unbekannte Eigenheit“). */
  readonly einfluesse: readonly KorridorEinfluss[];
  /** Die Gegner: Gestüt, Art, Name und die letzte Begegnung mit diesem Gestüt in Liga und Disziplin. */
  readonly gegner: readonly GegnerAnzeige[];
  /** Im Ligakampf der Gegner laut Spielplan (er steht auch in `gegner`), sonst `null`. */
  readonly kampfgegner: GegnerAnzeige | null;
  /** Teilnehmer der Rangliste: NPCs, bereits gewertete eigene Starts und dieser Drache. */
  readonly teilnehmer: number;
  readonly startgebuehr: number;
  /** Teil der Startgebühr, der angeschrieben würde (Dorfliga bei leerer Truhe). */
  readonly gestundet: number;
  /** Ob dieser Start selbst geführt werden könnte (an diesem Festtag ist noch keiner selbst geführt). */
  readonly selbstMoeglich: boolean;
  /** Nur für den selbst geführten Start. */
  readonly assistenzmodus: boolean;
  readonly einschaetzung: Einschaetzung;
  /**
   * Was zu schlagen ist, in der Einheit der Disziplin: das beste erwartete Ergebnis im Feld und das, was fürs Podest
   * reicht (das drittbeste; `null` bei weniger als drei anderen). Erwartet heißt: ohne die verborgene Tagesform.
   */
  readonly zuSchlagen: { readonly sieg: number; readonly podest: number | null } | null;
  /** Ein Satz für die Anzeige, z. B. „Podestkandidat.“ bzw. mit Messstand „Podestkandidat: je nach Spiel Platz 1 bis 5 von 9.“ */
  readonly text: string;
}

/**
 * Erfolgsaussicht eines Drachen vor der Nennung (Abfrage, ändert nichts), nach ADR 0001 und 0014:
 * Ohne Messstand nur die Einschätzung in Worten und die Gegner (Gestüt, Art, letzte Begegnung); mit Messstand
 * zusätzlich Basiswert, Korridor und Plätze je Spielstärke. Gerechnet wird wie in `werteStartAus`, aber ohne das
 * kleine Rauschen und ohne die verborgene Tagesform der Gegner; bereits gewertete eigene Starts zählen mit.
 * Auch wenn die Nennung nicht möglich ist, gibt es eine Aussicht (`grund` ≠ `null`).
 */
export function startaussicht(stand: Spielstand, veranstaltungId: string, drachenId: string): Startaussicht {
  const v = veranstaltung(veranstaltungId);
  const d = eigenerDrache(stand, drachenId);
  const w = stellwerte(stand);
  const gegner = gegnerfeld(stand.zufall.seed, v, w);
  const anzeigen = gegnerAnzeigen(stand, v, gegner);
  // Ohne die verborgene Tagesform der Gegner (auch im Kampfturnier: Viertelfinalgegner aus der Setzliste).
  let los: number | null = null;
  let kampfgegnerAnzeige: GegnerAnzeige | null = null;
  let kampfwahl: Parameters<typeof startbedingungen>[7] = { art: 'los', mitTagesform: false };
  if (v.modus === 'turnier') {
    const qf = turnierViertelfinalGegner(stand, v, w, d);
    const idx = qf.gegner.rivale ? gegner.findIndex((_, i) => anzeigen[i]?.gestuet === qf.gegner.gestuet) : -1;
    los = idx >= 0 ? idx : null;
    kampfgegnerAnzeige = (idx >= 0 ? anzeigen[idx] : undefined)
      ?? { name: qf.gegner.name, gestuet: qf.gegner.gestuet, art: qf.gegner.art, bekannt: null, bekanntText: null, aushaengeschild: null };
    if (qf.gegner.rivale) {
      const k = kampfNpcFuerRivale(stand.zufall.seed, v, w, qf.gegner.rivale);
      kampfwahl = { art: 'npc', npc: k.npc, name: qf.gegner.name, gestuet: qf.gegner.gestuet, artId: k.art, mitTagesform: false };
    }
  } else {
    los = kampfgegnerIndex(stand.zufall.seed, v);
    kampfgegnerAnzeige = los === null ? null : anzeigen[los] ?? null;
  }
  const bed = startbedingungen(stand.zufall.seed, d, v, stand.woche, korridorEinfluesse(stand, d, v), `${v.id}:${drachenId}`, w, kampfwahl);
  const bezug = leistungsbezug(bed.aufgabe);
  const k = bed.korridor;
  const eigene = stand.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id && inHeutigerEinheit(e)).map((e) => e.ergebnis);
  const andere = [...gegner.map((g) => g.erwartet), ...eigene];
  const ohneLos = [...gegner.filter((_, i) => i !== los).map((g) => g.erwartet), ...eigene];
  /** Eigenes Ergebnis bei einer Führungsgüte und die Ergebnisse der anderen dabei (im Kampf mit dem des Losgegners). */
  const lauf = (p: number): { readonly ergebnis: number; readonly andere: readonly number[] } => {
    const a = bed.aufgabe;
    switch (a.disziplin) {
      case 'kampf': {
        const r = kampfBeiP(a, p);
        return { ergebnis: r.eigen, andere: [...ohneLos, r.gegner] };
      }
      case 'schau': case 'rennen': case 'zielschiessen':
        return { ergebnis: bezug ? ergebnisBeiP(v.disziplin, bezug, p) : runde(imKorridor(k!, p)), andere };
      default: return a satisfies never;
    }
  };
  const platzBei = (p: number) => {
    const r = lauf(p);
    return platzUnter(v.disziplin, r.ergebnis, r.andere);
  };
  const stufe = (p: number, name: string): Aussichtsstufe => {
    const platz = platzBei(p);
    return { p, name, ergebnis: lauf(p).ergebnis, platz, preisgeld: v.preisgeld[platz - 1] ?? 0 };
  };
  const bestenZuerst = andere.map((ergebnis) => ({ ergebnis })).sort(ordnung(v.disziplin)).map((x) => x.ergebnis);
  const stufen = AUSSICHT_STUFEN.map((x) => stufe(x.p, x.name));
  const personal = personalFuer(stand, v.disziplin);
  const teilnehmer = ohneLos.length + (los === null ? 0 : 1) + 1;
  const bestenfalls = platzBei(1);
  const mittel = platzBei(ASSISTENZ_P);
  const nachPlatz: Einschaetzung = bestenfalls > v.preisgeld.length ? 'chancenlos'
    : mittel === 1 ? 'favorit' : mittel <= v.preisgeld.length ? 'podium' : 'aussenseiter';
  const { einschaetzung, siegquote } = einschaetzungDerDisziplin(bed.aufgabe, nachPlatz);
  const gemessen = startzahlenSichtbar(stand);
  let text: string;
  if (!gemessen) {
    text = einschaetzung === 'chancenlos' ? 'Chancenlos: Für einen Preis reicht es wohl nicht.' : `${EINSCHAETZUNG_NAMEN[einschaetzung]}.`;
  } else {
    const plaetze = stufen.map((x) => x.platz);
    const besterPlatz = Math.min(...plaetze);
    const schlechtesterPlatz = Math.max(...plaetze);
    text = siegquote !== null
      ? `${EINSCHAETZUNG_NAMEN[einschaetzung].charAt(0).toUpperCase()}${EINSCHAETZUNG_NAMEN[einschaetzung].slice(1)}: gewinnt etwa ${Math.round(siegquote * 10) * 10} % der Kämpfe gegen diesen Gegner.`
      : einschaetzung === 'chancenlos'
      ? `Chancenlos: bestenfalls Platz ${bestenfalls} von ${teilnehmer}.`
      : besterPlatz === schlechtesterPlatz
        ? `${EINSCHAETZUNG_NAMEN[einschaetzung]}: Platz ${besterPlatz} von ${teilnehmer}, fast unabhängig vom Spiel.`
        : `${EINSCHAETZUNG_NAMEN[einschaetzung]}: je nach Spiel Platz ${besterPlatz} bis ${schlechtesterPlatz} von ${teilnehmer}.`;
  }
  return {
    veranstaltung: v, drachenId, grund: pruefeStart(stand, veranstaltungId, drachenId), gemessen,
    zahlen: gemessen ? {
      basiswert: bed.basis.basiswert, korridor: k, bestenfalls, schlechtestenfalls: platzBei(0), stufen,
      personal: personal ? stufe(personal.erwartungP, personal.name) : null,
    } : null,
    einfluesse: korridorEinfluesse(stand, d, v), gegner: anzeigen, kampfgegner: kampfgegnerAnzeige, teilnehmer,
    startgebuehr: v.startgebuehr, gestundet: gestundeteGebuehr(stand, v), selbstMoeglich: pruefeSelbstFuehren(stand, v.id) === null,
    assistenzmodus: stand.einstellungen.assistenzmodus, einschaetzung, text,
    zuSchlagen: bestenZuerst.length > 0 ? { sieg: bestenZuerst[0]!, podest: bestenZuerst[2] ?? null } : null,
  };
}

/**
 * Einschätzung je Disziplin: im Feld nach dem Platz, im Ligakampf nach der Siegquote gegen den Gegner laut Spielplan
 * (`kampfSiegquote`) – dort zählt nur der Ausgang.
 */
function einschaetzungDerDisziplin(a: Minispielaufgabe, nachPlatz: Einschaetzung): { readonly einschaetzung: Einschaetzung; readonly siegquote: number | null } {
  switch (a.disziplin) {
    case 'kampf': {
      const q = kampfSiegquote(a);
      const k = KAMPF_AUSSICHT;
      return { einschaetzung: q >= k.favorit ? 'favorit' : q >= k.podium ? 'podium' : q >= k.aussenseiter ? 'aussenseiter' : 'chancenlos', siegquote: q };
    }
    case 'schau': case 'rennen': case 'zielschiessen': return { einschaetzung: nachPlatz, siegquote: null };
    default: return a satisfies never;
  }
}

/**
 * Wie oft der Drache gegen seinen Gegner gewinnt, durchschnittlich bis aufmerksam geführt (`KAMPF_AUSSICHT`): Anteil
 * der Siege nach Bändern (`ligaausgangAus`) aus Kämpfen mit verschiedenen Piloten (eigene Seeds, der Kampf bleibt derselbe).
 */
export function kampfSiegquote(a: Extract<Minispielaufgabe, { disziplin: 'kampf' }>): number {
  const k = KAMPF_AUSSICHT;
  let siege = 0;
  for (let i = 0; i < k.versuche; i++) {
    const p = k.p[i % k.p.length]!;
    if (kampfBeiP(a, p, erzeugePilot(p, aufgabenSeed(a.aufgabe.seed, `aussicht:${i}`))).sieger === 'eigen') siege++;
  }
  return siege / k.versuche;
}

// ---------------------------------------------------------------- Anschlagbrett

export type KampfAushang =
  | {
    readonly modus: 'liga';
    readonly ringregel: RingregelDef;
    readonly gegner: GegnerAnzeige | null;
    readonly spieltag: number;
    readonly spieltage: number;
    readonly siegpraemie: number;
  }
  | {
    readonly modus: 'turnier';
    readonly ringregel: RingregelDef | null;
    readonly setzplatz: number;
    readonly erstgegner: GegnerAnzeige;
    readonly teilnehmer: readonly TurnierTeilnehmer[];
    readonly preisgeld: readonly number[];
  };

export interface AnschlagEintrag {
  readonly veranstaltung: Veranstaltung;
  /** Grund, warum das Gestüt hier nicht starten kann (Ruf), sonst `null`. */
  readonly zugang: string | null;
  /** Bringt die Liga beim jetzigen Ruf keinen Ruf mehr, der Hinweis (`rufDeckelText`), sonst `null`. */
  readonly rufHinweis: string | null;
  /** Eigene Nennungen bei dieser Veranstaltung. */
  readonly genannt: readonly Nennung[];
  /** Im Kampf (Ligakampf oder Kampfturnier): Ringregel, Gegner und Modus-Daten; sonst `null`. */
  readonly kampf: KampfAushang | null;
}

export interface Anschlagbrett {
  readonly festtag: Festtag;
  /** `true`, wenn der Festtag in dieser Woche ist (dann kann man nennen). */
  readonly heute: boolean;
  readonly eintraege: readonly AnschlagEintrag[];
  readonly nennungen: Nennungen;
}


/**
 * Anschlagbrett: der Festtag dieser Woche bzw. der nächste, mit allen Veranstaltungen (je Liga das Rennen und die
 * Schau der offenen Klasse bzw. je Art eine Schau der Artklasse), Zugang nach Ruf, Hinweis auf den Ruf-Deckel und den
 * eigenen Nennungen. Die Aussicht je Drache liefert `startaussicht`, die passende Artklasse `veranstaltungFuer`.
 */
export function anschlagbrett(stand: Spielstand): Anschlagbrett {
  const heute = festtagInWoche(stand.woche);
  let f = heute;
  for (let w = stand.woche + 1; !f; w++) f = festtagInWoche(w);
  const n = nennungen(stand, f.id);
  return {
    festtag: f, heute: heute !== null, nennungen: n,
    eintraege: f.veranstaltungen.map((v) => ({
      veranstaltung: v,
      zugang: stand.gestuet.ruf < v.rufMindestens ? zugangsGrund(v) : null,
      rufHinweis: rufDeckelText(stand.gestuet.ruf, v.liga),
      genannt: n.starts.filter((x) => x.veranstaltungId === v.id),
      kampf: kampfAushang(stand, v),
    })),
  };
}

/** Ringregel und Gegner laut Spielplan (Ligakampf) bzw. Setzliste (Kampfturnier), sonst `null`. */
export function kampfAushang(stand: Spielstand, v: Veranstaltung): KampfAushang | null {
  switch (v.modus) {
    case 'feld': return null;
    case 'liga': {
      const los = kampfgegnerIndex(stand.zufall.seed, v);
      if (los === null) return null;
      const anzeigen = gegnerAnzeigen(stand, v, gegnerfeld(stand.zufall.seed, v, stellwerte(stand)));
      const r = ringregelVon(v);
      return {
        modus: 'liga',
        ringregel: RINGREGELN[r!],
        gegner: anzeigen[los] ?? null,
        spieltag: spieltagIndex(kalender(v.woche).wocheImJahr) ?? 0,
        spieltage: SPIELTAG_WOCHEN.length,
        siegpraemie: KAMPFLIGA.siegpraemie[v.liga],
      };
    }
    case 'turnier': {
      const w = stellwerte(stand);
      const offen = stand.wettbewerb.offeneStarts.find((x) => x.veranstaltungId === v.id)
        ?? stand.wettbewerb.ergebnisse.find((x) => x.veranstaltungId === v.id);
      const eigen = offen ? stand.drachen[offen.drachenId] : undefined;
      const qf = turnierViertelfinalGegner(stand, v, w, eigen);
      const anzeigen = gegnerAnzeigen(stand, v, gegnerfeld(stand.zufall.seed, v, w));
      const erstgegner = anzeigen.find((x) => x.gestuet === qf.gegner.gestuet)
        ?? { name: qf.gegner.name, gestuet: qf.gegner.gestuet, art: qf.gegner.art, bekannt: null, bekanntText: null, aushaengeschild: null };
      const r = ringregelVon(v);
      return {
        modus: 'turnier',
        ringregel: r ? RINGREGELN[r] : null,
        setzplatz: qf.setzplatz,
        erstgegner,
        teilnehmer: qf.teilnehmer,
        preisgeld: v.preisgeld,
      };
    }
    default: return v.modus satisfies never;
  }
}

// ---------------------------------------------------------------- Pokale

export interface Pokal {
  readonly veranstaltungId: string;
  readonly veranstaltung: string;
  readonly disziplin: Disziplin;
  readonly liga: Liga;
  readonly meisterschaft: boolean;
  readonly turnier?: true;
  readonly drachenId: string;
  readonly drache: string;
  readonly platz: 1 | 2 | 3;
  readonly woche: number;
  /** Pokal (1. Platz) bzw. Rosette (2. und 3. Platz). */
  readonly art: 'gold' | 'silber' | 'bronze';
}

/**
 * Pokale und Rosetten (Plätze 1–3) für Pokalschrank und Boxtür, abgeleitet aus den Ergebnissen (`ehrenplatz`: ein
 * Ligakampf bringt keinen; den Ligapokal gibt die Ehrung am Jahresende, `trophaeen`). Mit `drachenId` nur die eines Drachen.
 */
export function pokale(stand: Spielstand, drachenId?: string): Pokal[] {
  return stand.wettbewerb.ergebnisse
    .flatMap((e) => {
      const p = ehrenplatz(e);
      return p !== null && p <= 3 && (drachenId === undefined || e.drachenId === drachenId) ? [{ e, platz: p as 1 | 2 | 3 }] : [];
    })
    .map(({ e, platz }) => {
      return {
        veranstaltungId: e.veranstaltungId, veranstaltung: e.veranstaltung, disziplin: e.disziplin, liga: e.liga,
        meisterschaft: e.meisterschaft, ...(e.turnier ? { turnier: true as const } : {}),
        drachenId: e.drachenId, drache: stand.drachen[e.drachenId]?.name ?? e.drachenId, platz, woche: e.woche,
        art: platz === 1 ? 'gold' as const : platz === 2 ? 'silber' as const : 'bronze' as const,
      };
    });
}

export interface RanglistenZeile {
  readonly platz: number;
  readonly eintrag: Platzierung;
  /** Davor fehlen Plätze (archivierte Rangliste). */
  readonly lueckeDavor: boolean;
}

/**
 * Rangliste eines Ergebnisses zum Anzeigen: je Eintrag der Platz (Gleichstand teilt sich den Platz); bei archivierten Ranglisten Lücken davor bzw.
 * dahinter (`lueckeDanach`, wenn die letzten Plätze fehlen). `gekuerzt`, wenn nicht alle Teilnehmer dabei sind.
 */
export function ranglistenZeilen(e: Pick<StartErgebnis, 'rangliste' | 'teilnehmer' | 'disziplin' | 'direkt'>): {
  readonly zeilen: readonly RanglistenZeile[]; readonly gekuerzt: boolean; readonly lueckeDanach: boolean;
} {
  // Gleichstand teilt sich den Platz: Was gleich aussieht, steht gleich (`ordnungFuer`).
  const vor = ordnungFuer(e);
  const gekuerzt = e.rangliste.length < e.teilnehmer;
  let vorher = 0;
  const zeilen = e.rangliste.map((eintrag) => {
    const platz = eintrag.platz ?? 1 + e.rangliste.filter((x) => vor(x, eintrag) < 0).length;
    const zeile = { platz, eintrag, lueckeDavor: gekuerzt && platz > vorher + 1 };
    vorher = platz;
    return zeile;
  });
  return { zeilen, gekuerzt, lueckeDanach: gekuerzt && vorher < e.teilnehmer };
}

// ---------------------------------------------------------------- Worte zum Ergebnis

/** Was den Ausschlag gab, in Worten (ADR 0021): der Drache im Feld und die Führung. */
export interface ErgebnisWorte {
  /** „stark“, „ebenbürtig“, „unterlegen“; `null` bei Ergebnissen von vor ADR 0021. */
  readonly drache: string | null;
  /** „hervorragend“, „gut“, „ordentlich“, „schwach“; `null` im Assistenzmodus. */
  readonly fuehrung: string | null;
  /** Ein Satz, z. B. „Drache stark im Feld, Führung gut.“ */
  readonly text: string;
}

export function ergebnisWorte(e: Pick<StartErgebnis, 'p' | 'quelleP' | 'platzMittel' | 'teilnehmer'>): ErgebnisWorte {
  const drache = e.platzMittel === undefined ? null
    : DRACHE_IM_FELD.find((x) => e.platzMittel! / Math.max(1, e.teilnehmer) <= x.bisAnteil)?.wort ?? null;
  const fuehrung = e.quelleP === 'assistenz' ? null : FUEHRUNG_WORTE.find((x) => e.p >= x.ab)?.wort ?? null;
  const teile = [
    ...(drache ? [`Drache ${drache} im Feld`] : []),
    fuehrung ? `Führung ${fuehrung}` : 'Assistenzmodus',
  ];
  return { drache, fuehrung, text: `${teile.join(', ')}.` };
}
