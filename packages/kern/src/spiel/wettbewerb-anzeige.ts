/**
 * Anzeige der Wettbewerbe: Startaussicht vor der Nennung (ADR 0001, 0014), Anschlagbrett, Pokale und Ranglisten.
 * Abfragen, die den Spielstand nicht ändern.
 */
import { ASSISTENZ_P, AUSSICHT_STUFEN } from './daten/wettbewerb.ts';
import { type Festtag, type Veranstaltung, festtagInWoche, veranstaltung } from './festtage.ts';
import { eigenerDrache } from './grundlagen.ts';
import { type Disziplin, type Korridor, type Liga, type Platzierung, type Spielstand, type StartErgebnis } from './typen.ts';
import { type KorridorEinfluss, basiswert, gegnerfeld, imKorridor, korridorEinfluesse, korridorFuer } from './wettbewerb-wertung.ts';
import {
  type GegnerAnzeige, type Nennung, type Nennungen, gegnerAnzeigen, gestundeteGebuehr, nennungen, personalFuer, pruefeSelbstFuehren,
  pruefeStart, rufDeckelText, startzahlenSichtbar, zugangsGrund,
} from './wettbewerb.ts';

// ---------------------------------------------------------------- Startaussicht

/** Platz und Preisgeld bei einer bestimmten Spielerleistung. */
export interface Aussichtsstufe {
  readonly p: number;
  /** „schwach“, „durchschnittlich“, „geübt“ bzw. der Name aus dem Personal. */
  readonly name: string;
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
  readonly korridor: Korridor;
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
  const b = basiswert(d, v, stand.woche).basiswert;
  const k = korridorFuer(stand, d, v, b);
  const gegner = gegnerfeld(stand.zufall.seed, v);
  const andere = [
    ...gegner.map((g) => g.erwartet),
    ...stand.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id).map((e) => e.ergebnis),
  ];
  const platzBei = (p: number) => 1 + andere.filter((x) => x > imKorridor(k, p)).length;
  const stufe = (p: number, name: string): Aussichtsstufe => {
    const platz = platzBei(p);
    return { p, name, platz, preisgeld: v.preisgeld[platz - 1] ?? 0 };
  };
  const stufen = AUSSICHT_STUFEN.map((x) => stufe(x.p, x.name));
  const personal = personalFuer(stand, v.disziplin);
  const teilnehmer = andere.length + 1;
  const bestenfalls = platzBei(1);
  const mittel = platzBei(ASSISTENZ_P);
  const einschaetzung: Einschaetzung = bestenfalls > v.preisgeld.length ? 'chancenlos'
    : mittel === 1 ? 'favorit' : mittel <= v.preisgeld.length ? 'podium' : 'aussenseiter';
  const gemessen = startzahlenSichtbar(stand);
  let text: string;
  if (!gemessen) {
    text = einschaetzung === 'chancenlos' ? 'Chancenlos: Für einen Preis reicht es wohl nicht.' : `${EINSCHAETZUNG_NAMEN[einschaetzung]}.`;
  } else {
    const plaetze = stufen.map((x) => x.platz);
    const besterPlatz = Math.min(...plaetze);
    const schlechtesterPlatz = Math.max(...plaetze);
    text = einschaetzung === 'chancenlos'
      ? `Chancenlos: bestenfalls Platz ${bestenfalls} von ${teilnehmer}.`
      : besterPlatz === schlechtesterPlatz
        ? `${EINSCHAETZUNG_NAMEN[einschaetzung]}: Platz ${besterPlatz} von ${teilnehmer}, fast unabhängig vom Spiel.`
        : `${EINSCHAETZUNG_NAMEN[einschaetzung]}: je nach Spiel Platz ${besterPlatz} bis ${schlechtesterPlatz} von ${teilnehmer}.`;
  }
  return {
    veranstaltung: v, drachenId, grund: pruefeStart(stand, veranstaltungId, drachenId), gemessen,
    zahlen: gemessen ? {
      basiswert: b, korridor: k, bestenfalls, schlechtestenfalls: platzBei(0), stufen,
      personal: personal ? stufe(personal.erwartungP, personal.name) : null,
    } : null,
    einfluesse: korridorEinfluesse(stand, d, v), gegner: gegnerAnzeigen(stand, v, gegner), teilnehmer,
    startgebuehr: v.startgebuehr, gestundet: gestundeteGebuehr(stand, v), selbstMoeglich: pruefeSelbstFuehren(stand, v.festtag) === null,
    assistenzmodus: stand.einstellungen.assistenzmodus, einschaetzung, text,
  };
}

// ---------------------------------------------------------------- Anschlagbrett

export interface AnschlagEintrag {
  readonly veranstaltung: Veranstaltung;
  /** Grund, warum das Gestüt hier nicht starten kann (Ruf), sonst `null`. */
  readonly zugang: string | null;
  /** Bringt die Liga beim jetzigen Ruf keinen Ruf mehr, der Hinweis (`rufDeckelText`), sonst `null`. */
  readonly rufHinweis: string | null;
  /** Eigene Nennungen bei dieser Veranstaltung. */
  readonly genannt: readonly Nennung[];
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
    })),
  };
}

// ---------------------------------------------------------------- Pokale

export interface Pokal {
  readonly veranstaltungId: string;
  readonly veranstaltung: string;
  readonly disziplin: Disziplin;
  readonly liga: Liga;
  readonly meisterschaft: boolean;
  readonly drachenId: string;
  readonly drache: string;
  readonly platz: 1 | 2 | 3;
  readonly woche: number;
  /** Pokal (1. Platz) bzw. Rosette (2. und 3. Platz). */
  readonly art: 'gold' | 'silber' | 'bronze';
}

/**
 * Pokale und Rosetten (Plätze 1–3) für Pokalschrank und Boxtür, abgeleitet aus den Ergebnissen.
 * Mit `drachenId` nur die eines Drachen.
 */
export function pokale(stand: Spielstand, drachenId?: string): Pokal[] {
  return stand.wettbewerb.ergebnisse
    .filter((e) => e.platz <= 3 && (drachenId === undefined || e.drachenId === drachenId))
    .map((e) => {
      const platz = e.platz as 1 | 2 | 3;
      return {
        veranstaltungId: e.veranstaltungId, veranstaltung: e.veranstaltung, disziplin: e.disziplin, liga: e.liga,
        meisterschaft: e.meisterschaft, drachenId: e.drachenId, drache: stand.drachen[e.drachenId]?.name ?? e.drachenId, platz, woche: e.woche,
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
 * Rangliste eines Ergebnisses zum Anzeigen: je Eintrag der Platz; bei archivierten Ranglisten Lücken davor bzw.
 * dahinter (`lueckeDanach`, wenn die letzten Plätze fehlen). `gekuerzt`, wenn nicht alle Teilnehmer dabei sind.
 */
export function ranglistenZeilen(e: Pick<StartErgebnis, 'rangliste' | 'teilnehmer'>): {
  readonly zeilen: readonly RanglistenZeile[]; readonly gekuerzt: boolean; readonly lueckeDanach: boolean;
} {
  let vorher = 0;
  const zeilen = e.rangliste.map((eintrag, i) => {
    const platz = eintrag.platz ?? i + 1;
    const zeile = { platz, eintrag, lueckeDavor: platz > vorher + 1 };
    vorher = platz;
    return zeile;
  });
  return { zeilen, gekuerzt: e.rangliste.length < e.teilnehmer, lueckeDanach: vorher < e.teilnehmer };
}
