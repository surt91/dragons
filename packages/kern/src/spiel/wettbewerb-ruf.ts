/**
 * Ruf-, Liga-, Klassen- und Titelregeln der Wettbewerbe (ADR 0011, 0013, 0017, 0033).
 *
 * Wird über `wettbewerb.ts` vollständig weitergereicht, sodass alle Aufrufer weiterhin `wettbewerb.ts` bzw. den
 * Paket-Index nutzen können.
 */
import { ARTEN } from '../daten/arten.ts';
import { type Phaenotyp } from '../genetik/phaenotyp.ts';
import { RUF } from './daten/wirtschaft.ts';
import {
  ARTIKEL, DISZIPLIN, DISZIPLIN_NAMEN, type Jahreswertungsmodus, LIGA_REIHENFOLGE, LIGEN, RENNKLASSEN,
  WETTBEWERBSMODUS, type Wettbewerbsmodus, type WettbewerbsmodusDef,
} from './daten/wettbewerb.ts';
import { mitLebensbuch } from './drachenleben.ts';
import { type Festtag, type Veranstaltung, artklasse, festtag, ligaImDativ } from './festtage.ts';
import { hauptart, phaenotypVon, rennklasseVon } from './grundlagen.ts';
import { type Disziplin, type Drache, type Liga, type Spielstand } from './typen.ts';
import { ehrenplatz } from './wettbewerb-einheit.ts';

// ---------------------------------------------------------------- Liga-Modus, Klassen & Gebühren

/**
 * Belegt ein Start dieses Modus eine der Nennungen des Festtags? Ligakampf (ADR 0033) und Kampfturnier (ADR 0034) nicht:
 * Sie zählen nicht gegen das Nennungslimit und dürfen zusätzlich zum selbst geführten Start selbst ausgetragen werden.
 */
export function belegtNennung(modus: Wettbewerbsmodus): boolean {
  return WETTBEWERBSMODUS[modus].belegtNennung;
}

/** Sperrgrund, wenn in der Kampfliga schon ein eigener Drache genannt ist (je Gestüt und Spieltag ein Kämpfer). */
export const EINER_JE_GESTUET_TEXT = 'Je Gestüt kämpft an einem Spieltag ein Drache.';

/** Passender Sperrgrund für Veranstaltungen mit einem Starter je Gestüt (Ligakampf bzw. Kampfturnier). */
export function einerJeGestuetText(modus: Wettbewerbsmodus): string {
  switch (modus) {
    case 'turnier': return 'Im Kampfturnier kämpft je Gestüt nur ein Drache.';
    case 'liga':
    case 'feld': return EINER_JE_GESTUET_TEXT;
    default: return modus satisfies never;
  }
}

/** Startet je Gestüt nur ein Drache in dieser Veranstaltung (`WETTBEWERBSMODUS[modus].einerJeGestuet`)? */
export function einerJeGestuet(modus: Wettbewerbsmodus): boolean {
  return WETTBEWERBSMODUS[modus].einerJeGestuet;
}

/** Kontingent-Gruppe für `SELBST_GEFUEHRT_JE_FESTTAG` (`feld` oder `kampf`). */
export function selbstGruppe(modus: Wettbewerbsmodus): WettbewerbsmodusDef['selbstGruppe'] {
  return WETTBEWERBSMODUS[modus].selbstGruppe;
}

/**
 * Passt der Drache in die Klasse der Veranstaltung? Artklasse der Schau: seine Art; Rennklasse (ADR 0017): ob er
 * fliegt, aus seinem Aussehen. Liefert den Grund oder `null` (offene Klasse: immer `null`).
 */
export function klassenGrund(d: Drache, v: Veranstaltung, ph: Phaenotyp = phaenotypVon(d)): string | null {
  if (v.klasse && v.klasse !== 'offen') {
    const art = hauptart(d.artanteile);
    if (!art) return 'Heute gibt es keine offene Klasse für Mischlinge.';
    if (art !== v.klasse) {
      const eigene = artklasse(festtag(v.festtag), v.liga, art);
      return eigene
        ? `${d.rufname} startet in der Artklasse ${ARTEN[art].name}.`
        : `Diese Klasse ist nur für die Art ${ARTEN[v.klasse].name}.`;
    }
  }
  if (v.rennklasse) {
    const eigene = rennklasseVon(ph);
    if (eigene !== v.rennklasse) return `${d.rufname} startet im ${RENNKLASSEN[eigene].name}.`;
  }
  return null;
}

/** Startgebühr, die angeschrieben wird (Dorfliga, wenn das Geld fehlt), sonst 0. */
export function gestundeteGebuehr(stand: Spielstand, v: Veranstaltung): number {
  return stand.gestuet.geld < v.startgebuehr && LIGEN[v.liga].nenngeldStunden ? v.startgebuehr : 0;
}

/**
 * Veranstaltung, in der ein Drache an einem Festtag in Liga und Disziplin starten würde: das Rennen seiner Rennklasse
 * (Flug- oder Bodenrennen), die Schau der offenen Klasse bzw. an Artklassen-Festtagen die Schau der Artklasse seiner
 * Art. `null` für Mischlinge an Artklassen-Festtagen (sie starten nur in der offenen Klasse) und für unbekannte
 * Drachen oder Festtage. Ob der Start erlaubt ist, sagt `pruefeStart`.
 */
export function veranstaltungFuer(stand: Spielstand, festtagId: string, liga: Liga, disziplin: Disziplin, drachenId: string): Veranstaltung | null {
  let f: Festtag;
  try {
    f = festtag(festtagId);
  } catch {
    return null;
  }
  const d = stand.drachen[drachenId];
  if (!d) return null;
  const ph = phaenotypVon(d);
  return f.veranstaltungen.find((v) => v.liga === liga && v.disziplin === disziplin && klassenGrund(d, v, ph) === null) ?? null;
}

// ---------------------------------------------------------------- Ruf aus den Ligen

/**
 * Ruf aus Platzierungen und Jahres-Ehrungen einer Liga (`punkte` laut Tabelle): nur solange der Ruf unter dem Deckel
 * der Liga liegt (`LIGEN[liga].rufBis`: Dorf 25, Regional 60, Königlich 100), und höchstens bis zum Deckel. Bei
 * Platzierungen zählt zudem je Festtag nur der beste eigene Platz (`werteStartAus`, `RUF_JE_FESTTAG_TEXT`).
 * `gedeckelt`: Es hätte Ruf gegeben, der Deckel hat ihn ganz oder teilweise geschluckt.
 */
export function ligaRuf(ruf: number, liga: Liga, punkte: number): { readonly ruf: number; readonly gedeckelt: boolean } {
  if (punkte <= 0) return { ruf: 0, gedeckelt: false };
  const zuwachs = Math.max(0, Math.min(punkte, LIGEN[liga].rufBis - ruf));
  return { ruf: zuwachs, gedeckelt: zuwachs < punkte };
}

/**
 * Zustand, wenn es am Festtag schon Ruf gab (je Festtag nur für den besten eigenen Platz; die Regel erklärt die App).
 */
export const RUF_JE_FESTTAG_TEXT = 'Ruf gab es heute schon.';

/**
 * Zustand, wenn eine Liga bei diesem Ruf keinen Ruf mehr bringt (für Anschlagbrett, Ergebnis und Urkunde), sonst
 * `null`: „Die Dorfliga bringt dir keinen Ruf mehr.“ Die Grenze selbst erklärt die App (Begriff „Ruf“).
 */
export function rufDeckelText(ruf: number, liga: Liga): string | null {
  const l = LIGEN[liga];
  if (ruf < l.rufBis) return null;
  return `Die ${l.bezeichnung} bringt dir keinen Ruf mehr.`;
}

/** Folge-Zeile für Briefe, wenn die Liga keinen Ruf mehr bringt: „Kein Ruf mehr aus der Dorfliga“. */
export function rufDeckelFolge(liga: Liga): string {
  return `Kein Ruf mehr aus der ${ligaImDativ(liga)}`;
}

/** Grund, wenn der Ruf für eine Liga fehlt: „Für die Regionalliga brauchst du Ruf 25.“ */
export function zugangsGrund(v: Veranstaltung): string {
  return `Für die ${LIGEN[v.liga].bezeichnung} brauchst du Ruf ${v.rufMindestens}.`;
}

/**
 * Deckel für Ruf aus Zucht und Handel (Halterbriefe, Vermittlung, Verkäufe, Farbschlag): der Ruf-Deckel der höchsten
 * Liga, in der das Gestüt schon auf dem Podest stand – ohne Podest der Deckel der Dorfliga (25) –, höchstens
 * `RUF.zuchtHoechstens` (60; darüber zählt nur die Königliche Liga). So bringt die Zucht zwar Ruf, hebt ein Gestüt
 * aber nicht an der Leiter der Ligen vorbei.
 */
export function zuchtRufDeckel(stand: Spielstand): number {
  let deckel = LIGEN[LIGA_REIHENFOLGE[0]!].rufBis;
  for (const e of stand.wettbewerb.ergebnisse) {
    const platz = ehrenplatz(e);
    if (platz !== null && platz <= 3) deckel = Math.max(deckel, LIGEN[e.liga].rufBis);
  }
  // Das Podest einer Ligatabelle am Jahresende zählt wie ein Podestplatz (ADR 0033).
  for (const e of stand.wettbewerb.ehrungen) if (tabellenPodestZaehlt(DISZIPLIN[e.disziplin].modus) && e.rang <= 3) deckel = Math.max(deckel, LIGEN[e.liga].rufBis);
  return Math.min(deckel, RUF.zuchtHoechstens);
}

/** Zählt ein Podest der Jahreswertung wie ein Podestplatz (Ruf-Deckel der Zucht)? Nur in der Kampfliga, deren Kämpfe keinen Platz haben. */
function tabellenPodestZaehlt(modus: Jahreswertungsmodus): boolean {
  switch (modus) {
    case 'feld': return false;
    case 'liga': return true;
    default: return modus satisfies never;
  }
}

/**
 * Ruf aus Zucht und Handel (`punkte` > 0) unter dem Deckel `zuchtRufDeckel`; Rufverlust (`punkte` < 0) gilt immer.
 * `gedeckelt`: Der Deckel hat Ruf ganz oder teilweise geschluckt.
 */
export function zuchtRuf(stand: Spielstand, punkte: number): { readonly ruf: number; readonly gedeckelt: boolean } {
  if (punkte <= 0) return { ruf: Math.max(punkte, -stand.gestuet.ruf), gedeckelt: false };
  const zuwachs = Math.max(0, Math.min(punkte, zuchtRufDeckel(stand) - stand.gestuet.ruf, 100 - stand.gestuet.ruf));
  return { ruf: zuwachs, gedeckelt: zuwachs < punkte && stand.gestuet.ruf < 100 };
}

/**
 * Zustand, wenn Ruf aus Zucht und Handel ausbleibt (z. B. nach einer Vermittlung): was für mehr Ruf fehlt. Die Grenze
 * selbst erklärt die App (Begriff „Ruf“).
 */
export function zuchtRufText(stand: Spielstand): string {
  const deckel = zuchtRufDeckel(stand);
  if (deckel >= RUF.zuchtHoechstens) return 'Mehr Ruf bringt dir jetzt nur die Königliche Liga.';
  const naechste = LIGA_REIHENFOLGE.find((l) => LIGEN[l].rufBis > deckel)!;
  return `Für mehr Ruf aus der Zucht fehlt ein Podestplatz in der ${ligaImDativ(naechste)}.`;
}

// ---------------------------------------------------------------- Titel

/** Siege in einer Disziplin, ab denen ein Drache den Titel „Champion“ trägt. */
export const CHAMPION_SIEGE = 3;

/** Trägt ein Drache mit so vielen Siegen in einer Disziplin den Championtitel? Die eine Stelle der Regel (Titel, Trophäe, Gedenktafel). */
export function istChampion(siegeInDisziplin: number): boolean {
  return siegeInDisziplin >= CHAMPION_SIEGE;
}

/** Ein Ergebnis, das einen Meistertitel bringt: Sieg in einer Meisterschaft (ein Ligakampf hat keinen Platz). */
export function istMeistersieg(e: { readonly meisterschaft: boolean; readonly platz?: number }): boolean {
  return e.meisterschaft && ehrenplatz(e) === 1;
}

/** Championtitel einer Disziplin, z. B. „Champion Schau“. */
export function championName(disziplin: Disziplin): string {
  return `Champion ${DISZIPLIN_NAMEN[disziplin]}`;
}

/**
 * Meistertitel einer Liga und Disziplin, z. B. „Dorfmeister im Rennen“, „Regionalmeister in der Schau“. Ohne Jahr
 * (Spieltest 2, Nr. 20): Wann er errungen wurde, steht im Lebensbuch und in der Laufbahn.
 */
export function meistertitel(liga: Liga, disziplin: Disziplin): string {
  return `${LIGEN[liga].meister} ${ARTIKEL[DISZIPLIN[disziplin].genus].imDativ} ${DISZIPLIN_NAMEN[disziplin]}`;
}

/** Trägt einen Titel ein, den der Drache noch nicht trägt (Titel stehen ohne Jahr, ein zweiter Sieg ändert nichts). */
export function mitTitel(d: Drache, titel: string): Drache {
  return d.titel.includes(titel) ? d : { ...d, titel: [...d.titel, titel] };
}

/**
 * Trägt den Championtitel einer Disziplin ein, wenn der Drache mit `siege` Siegen die Schwelle erreicht (`istChampion`)
 * und ihn noch nicht trägt. Für Siege im Feld und für den Ligapokal (`ehreGestuete`, ADR 0033).
 */
export function mitChampiontitel(d: Drache, disziplin: Disziplin, siege: number, woche: number): Drache {
  const champion = championName(disziplin);
  if (!istChampion(siege) || d.titel.includes(champion)) return d;
  return mitLebensbuch({ ...d, titel: [...d.titel, champion] }, { woche, art: 'titel', text: `Titel: ${champion} nach ${siege} Siegen.` });
}
