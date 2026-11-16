/**
 * Besondere Tage (ADR 0013, drachenleben.md): drei je Jahreszeit, einzeln eingesetzt, sie verfallen am Ende der
 * Jahreszeit. Hier: Zähler, Brutpflege, Schauvorbereitung und Technik üben. Der Ausflug (zwei Schritte) steht in
 * `ausflug.ts`. Jeder Tag liefert einen kurzen Text (`TagErgebnis`), den die App als Szene zeigt.
 */
import { TAETIGKEITEN, ZUWENDUNG } from './daten/drachenleben.ts';
import {
  BESONDERE_TAGE, BRUTPFLEGE_TAG, SCHAUVORBEREITUNG, TAG_TEXTE, TECHNIK, TECHNIKEN, type TechnikDef, type TechnikLernweg,
} from './daten/zuwendung.ts';
import { type Handhabung, KEINE_HANDHABUNG } from './daten/minispiele.ts';
import { ANLAGE_DER_DISZIPLIN, GEBAEUDE } from './daten/wirtschaft.ts';
import { schreibeBindungsmomente } from './bindungsmomente.ts';
import { bindungsZuwachs, erfahrungsZuwachs, hatEigenheit, mitBindung, mitLebensbuch, saisonSchluessel } from './drachenleben.ts';
import { type Veranstaltung, naechsterFesttag } from './festtage.ts';
import {
  JAHRESZEIT_NAMEN, WOCHEN_JE_JAHR, alterInWochen, fuelleText, istEigen, kalender, lebensphase, mitDrache, mitZeitraumEreignis,
  phaenotypVon, rennklasseVon,
} from './grundlagen.ts';
import { DISZIPLIN, DISZIPLIN_NAMEN, RENNKLASSEN } from './daten/wettbewerb.ts';
import { EIGENHEITEN_AB_WOCHE } from './erzeugung.ts';
import {
  type BesondererTagArt, type Brief, type Disziplin, type Drache, type GenutzterTag, type Jahreszeit, LEISTUNGSATTRIBUTE,
  type Lehrauftrag, type Leistungsattribut, type Personal, type Rennklasse, type Spielstand, Spielfehler,
} from './typen.ts';
import { abwesenheitsGrund, schonungsGrund } from './unterwegs.ts';

/** Zahl für Texte: eine Nachkommastelle mit Komma, ohne „,0“. */
export function zahlText(x: number): string {
  return String(Math.round(x * 10) / 10).replace('.', ',');
}

// ---------------------------------------------------------------- Zähler

export interface BesondereTage {
  /** Saison („1-fruehling“) und Jahreszeit, in der die Tage gelten. */
  readonly saison: string;
  readonly jahreszeit: Jahreszeit;
  readonly gesamt: number;
  readonly uebrig: number;
  readonly genutzt: readonly GenutzterTag[];
  /** Letzte Woche (absolut), in der die übrigen Tage noch gelten; danach verfallen sie. */
  readonly letzteWoche: number;
  /** Ein begonnener Ausflug wartet auf die Wahl. */
  readonly ausflugLaeuft: boolean;
}

function genutzteTage(stand: Spielstand): readonly GenutzterTag[] {
  return stand.zuwendung.tage.saison === saisonSchluessel(stand.woche) ? stand.zuwendung.tage.genutzt : [];
}

/** Besondere Tage dieser Jahreszeit: wie viele noch übrig sind, was schon genutzt wurde, wann der Rest verfällt. */
export function besondereTage(stand: Spielstand): BesondereTage {
  const k = kalender(stand.woche);
  const genutzt = genutzteTage(stand);
  const ersteWoche = stand.woche - ((k.wocheImJahr - 1) % (WOCHEN_JE_JAHR / 4));
  return {
    saison: saisonSchluessel(stand.woche), jahreszeit: k.jahreszeit, gesamt: BESONDERE_TAGE.jeJahreszeit,
    uebrig: Math.max(0, BESONDERE_TAGE.jeJahreszeit - genutzt.length), genutzt, letzteWoche: ersteWoche + WOCHEN_JE_JAHR / 4 - 1,
    ausflugLaeuft: stand.zuwendung.ausflug !== null,
  };
}

/** Prüft, ob gerade ein besonderer Tag möglich ist (noch einer übrig, kein Ausflug offen); Grund oder `null`. */
export function pruefeBesondererTag(stand: Spielstand): string | null {
  if (stand.zuwendung.ausflug) return 'Erst den begonnenen Ausflug zu Ende bringen.';
  if (besondereTage(stand).uebrig <= 0) return `In diesem ${JAHRESZEIT_NAMEN[kalender(stand.woche).jahreszeit]} sind alle besonderen Tage verbraucht.`;
  return null;
}

/** Verbraucht einen besonderen Tag (intern; auch vom Ausflug genutzt) und merkt ihn für den Brief über den Zeitraum. */
export function nutzeTag(stand: Spielstand, art: BesondererTagArt, ziel: string, text: string, drachenId?: string): Spielstand {
  const saison = saisonSchluessel(stand.woche);
  const s: Spielstand = {
    ...stand,
    zuwendung: { ...stand.zuwendung, tage: { saison, genutzt: [...genutzteTage(stand), { art, ziel, woche: stand.woche, text }] } },
  };
  return mitZeitraumEreignis(s, { art: 'besondererTag', text, ...(drachenId ? { drachenId } : {}) });
}

/** Stimmungspunkte aus einem besonderen Tag für die Stimmung dieser Woche (wie Pflegen oder Spielen). */
export function mitTagesStimmung(stand: Spielstand, drachenId: string, punkte: number): Spielstand {
  if (punkte === 0) return stand;
  const alt = stand.zuwendung.stimmung[drachenId] ?? 0;
  return { ...stand, zuwendung: { ...stand.zuwendung, stimmung: { ...stand.zuwendung.stimmung, [drachenId]: alt + punkte } } };
}

/** Ergebnis eines besonderen Tags – für das Szenenfenster der App. */
export interface TagErgebnis {
  readonly art: BesondererTagArt;
  /** Drachen- bzw. Ei-ID. */
  readonly zielId: string;
  readonly titel: string;
  readonly text: string;
  /** Kurze Zeilen zur Wirkung, z. B. „Bindung +1,2“, „Fundstück: …“. */
  readonly wirkungen: readonly string[];
  /** Bindungsmomente, die der Tag ausgelöst hat (Briefe; als eigenes Fenster zeigen). */
  readonly bindungsmomente: readonly Brief[];
}

/** Bindung durch einen besonderen Tag setzen; liefert Drache und den Zuwachs. */
export function tagesBindung(d: Drache, woche: number, grundwert: number): { drache: Drache; zuwachs: number } {
  const vorher = d.bindung;
  const x = mitBindung(d, d.bindung + bindungsZuwachs(d, lebensphase(d, woche), grundwert), woche).drache;
  return { drache: x, zuwachs: x.bindung - vorher };
}

/** Schreibt fällige Bindungsmomente nach einem besonderen Tag. */
export function abschliessen(stand: Spielstand): { stand: Spielstand; bindungsmomente: Brief[] } {
  const r = schreibeBindungsmomente(stand);
  return { stand: r.stand, bindungsmomente: r.briefe };
}

function eigenerImStall(stand: Spielstand, drachenId: string): Drache | string {
  const d = stand.drachen[drachenId];
  if (!d || !istEigen(d)) return 'Der Drache gehört nicht zum Gestüt.';
  return abwesenheitsGrund(stand, drachenId) ?? d;
}

// ---------------------------------------------------------------- Brutpflege

/** Prüft einen Tag Brutpflege für ein Ei im Nest oder ein Jungtier (Schlüpfling im Nest, Tier in der Kinderstube). */
export function pruefeBrutpflege(stand: Spielstand, zielId: string): string | null {
  const allgemein = pruefeBesondererTag(stand);
  if (allgemein) return allgemein;
  const ei = stand.eier[zielId];
  if (ei) return ei.zustand === 'nest' ? null : 'Brutpflege braucht ein Ei im Nest.';
  const d = stand.drachen[zielId];
  if (!d || d.status !== 'stall') return 'Dieses Ei oder Jungtier gibt es nicht.';
  if (lebensphase(d, stand.woche) === 'schluepfling' || d.kinderstube) return null;
  return `${d.rufname} ist kein Jungtier mehr.`;
}

/**
 * Ein Tag Brutpflege: Am Ei wirkt er wie `BRUTPFLEGE_TAG.einheiten` frühere Tagewerke (Schlupfchance, Startbindung
 * und Startwerte beim Schlupf), beim Jungtier bringt er Wachstum, Prägung und viel frühe Bindung.
 */
export function pflegeBrut(stand: Spielstand, zielId: string): { stand: Spielstand; ergebnis: TagErgebnis } {
  const grund = pruefeBrutpflege(stand, zielId);
  if (grund) throw new Spielfehler('brutpflegeNichtMoeglich', grund);
  const n = BRUTPFLEGE_TAG.einheiten;
  const ei = stand.eier[zielId];
  if (ei) {
    const mutter = stand.drachen[ei.mutter]?.rufname ?? ei.mutter;
    let s: Spielstand = { ...stand, eier: { ...stand.eier, [ei.id]: { ...ei, brutpflege: ei.brutpflege + n } } };
    s = nutzeTag(s, 'brutpflege', ei.id, `Brutpflege am Ei von ${mutter}.`);
    const t = TAG_TEXTE.brutpflegeEi;
    return {
      stand: s,
      ergebnis: {
        art: 'brutpflege', zielId, titel: t.titel, text: fuelleText(t.text, null, { mutter }), bindungsmomente: [],
        wirkungen: [`Schlupfchance +${Math.round(ZUWENDUNG.brutpflegeSchlupf * n * 100)} Prozentpunkte`, 'Mehr Bindung und bessere Startwerte beim Schlupf'],
      },
    };
  }
  let d = stand.drachen[zielId]!;
  d = {
    ...d,
    entwicklung: Object.fromEntries(LEISTUNGSATTRIBUTE.map((a) => [a, Math.min(1, d.entwicklung[a] + ZUWENDUNG.brutpflegeEntwicklung * n)])) as Record<Leistungsattribut, number>,
  };
  if (alterInWochen(d, stand.woche) < EIGENHEITEN_AB_WOCHE) d = { ...d, praegung: { ...d.praegung, zuwendung: d.praegung.zuwendung + n } };
  const b = tagesBindung(d, stand.woche, TAETIGKEITEN.brutpflege.bindung * BRUTPFLEGE_TAG.bindungsFaktor);
  let s = mitTagesStimmung(mitDrache(stand, b.drache), d.id, 1);
  s = nutzeTag(s, 'brutpflege', d.id, `Brutpflege mit ${d.rufname}.`, d.id);
  const fertig = abschliessen(s);
  const t = TAG_TEXTE.brutpflegeJungtier;
  return {
    stand: fertig.stand,
    ergebnis: {
      art: 'brutpflege', zielId, titel: fuelleText(t.titel, d), text: fuelleText(t.text, d), bindungsmomente: fertig.bindungsmomente,
      wirkungen: [`Bindung +${zahlText(b.zuwachs)}`, 'Etwas besseres Wachstum'],
    },
  };
}

// ---------------------------------------------------------------- Schauvorbereitung

function genanntBei(stand: Spielstand, drachenId: string, festtagId: string): boolean {
  return [...stand.wettbewerb.offeneStarts, ...stand.wettbewerb.ergebnisse].some((x) => x.drachenId === drachenId && x.festtag === festtagId);
}

/** Prüft einen Tag Schauvorbereitung für den nächsten Festtag (diese Woche oder später); Grund oder `null`. */
export function pruefeSchauvorbereitung(stand: Spielstand, drachenId: string): string | null {
  const allgemein = pruefeBesondererTag(stand);
  if (allgemein) return allgemein;
  const d = eigenerImStall(stand, drachenId);
  if (typeof d === 'string') return d;
  if (d.status === 'ruhestand') return `${d.rufname} genießt den Ruhestand.`;
  const phase = lebensphase(d, stand.woche);
  if (phase !== 'halbstarker' && phase !== 'adult' && phase !== 'alt') return `${d.rufname} ist noch zu jung für die Schau.`;
  const f = naechsterFesttag(stand.woche);
  if (genanntBei(stand, drachenId, f.id)) return `Zu spät: ${d.rufname} ist für „${f.name}“ schon angemeldet.`;
  const tage = d.schauvorbereitung?.festtag === f.id ? d.schauvorbereitung.tage : 0;
  if (tage >= SCHAUVORBEREITUNG.maxTage) return `${d.rufname} ist für „${f.name}“ schon bestens vorbereitet.`;
  return null;
}

/** Ein Tag Schauvorbereitung: Glanz und Präsentation – der Schau-Basiswert am nächsten Festtag steigt je Tag um `SCHAUVORBEREITUNG.bonusJeTag`. */
export function bereiteSchauVor(stand: Spielstand, drachenId: string): { stand: Spielstand; ergebnis: TagErgebnis } {
  const grund = pruefeSchauvorbereitung(stand, drachenId);
  if (grund) throw new Spielfehler('schauvorbereitungNichtMoeglich', grund);
  const f = naechsterFesttag(stand.woche);
  let d = stand.drachen[drachenId]!;
  const tage = (d.schauvorbereitung?.festtag === f.id ? d.schauvorbereitung.tage : 0) + 1;
  d = { ...d, schauvorbereitung: { festtag: f.id, tage } };
  const b = tagesBindung(d, stand.woche, TAETIGKEITEN.schauvorbereitung.bindung);
  let s = mitTagesStimmung(mitDrache(stand, b.drache), d.id, hatEigenheit(d, 'eitel') ? 2 : 1);
  s = nutzeTag(s, 'schauvorbereitung', d.id, `Schauvorbereitung mit ${d.rufname} für „${f.name}“.`, d.id);
  const fertig = abschliessen(s);
  const t = TAG_TEXTE.schauvorbereitung;
  return {
    stand: fertig.stand,
    ergebnis: {
      art: 'schauvorbereitung', zielId: drachenId, titel: fuelleText(t.titel, d, { festtag: f.name }),
      text: fuelleText(t.text[Math.min(tage, t.text.length) - 1]!, d), bindungsmomente: fertig.bindungsmomente,
      wirkungen: [`Schau bei „${f.name}“: +${Math.round(SCHAUVORBEREITUNG.bonusJeTag * tage * 100)} % Basiswert`, `Bindung +${zahlText(b.zuwachs)}`],
    },
  };
}

/** Faktor der Schauvorbereitung auf den Schau-Basiswert dieser Veranstaltung (1 ohne Vorbereitung). */
export function vorbereitungsFaktor(d: Pick<Drache, 'schauvorbereitung'>, v: Pick<Veranstaltung, 'disziplin' | 'festtag'>): number {
  if (!DISZIPLIN[v.disziplin].schauvorbereitung || d.schauvorbereitung?.festtag !== v.festtag) return 1;
  return 1 + SCHAUVORBEREITUNG.bonusJeTag * Math.min(SCHAUVORBEREITUNG.maxTage, d.schauvorbereitung.tage);
}

// ---------------------------------------------------------------- Techniken

/** Wirkt eine Technik bei dieser Veranstaltung? */
export function technikWirkt(def: TechnikDef, v: Pick<Veranstaltung, 'disziplin' | 'strecke' | 'rennklasse' | 'zielbahn' | 'ringregel' | 'klasse' | 'woche'>): boolean {
  const a = def.anwendung;
  if (a.disziplin !== v.disziplin) return false;
  if (a.strecke && v.strecke !== a.strecke) return false;
  if (a.zielbahn && v.zielbahn !== a.zielbahn) return false;
  if (a.ringregel && v.ringregel !== a.ringregel) return false;
  if (a.rennklasse && v.rennklasse !== a.rennklasse) return false;
  if (a.klasse === 'offen' && v.klasse !== 'offen') return false;
  if (a.klasse === 'art' && (v.klasse === undefined || v.klasse === 'offen')) return false;
  if (a.jahreszeit && kalender(v.woche).jahreszeit !== a.jahreszeit) return false;
  return true;
}

/** Gelernte Techniken eines Drachen (Fortschritt erreicht). */
export function gelernteTechniken(d: Pick<Drache, 'techniken'>): TechnikDef[] {
  return Object.entries(d.techniken ?? {}).filter(([id, t]) => t >= TECHNIK.tage && TECHNIKEN[id]).map(([id]) => TECHNIKEN[id]!);
}

/** Legt Änderungen der Handhabung zusammen: Faktoren multiplizieren sich, Verschiebungen addieren sich. */
function mitHandhabung(a: Handhabung, b: Partial<Handhabung>): Handhabung {
  return {
    sog: a.sog * (b.sog ?? 1),
    sprintKosten: a.sprintKosten * (b.sprintKosten ?? 1),
    haltezeit: a.haltezeit * (b.haltezeit ?? 1),
    korridorO: a.korridorO + (b.korridorO ?? 0),
    vorstossKosten: a.vorstossKosten + (b.vorstossKosten ?? 0),
    odemKosten: a.odemKosten + (b.odemKosten ?? 0),
    ausweichenKosten: a.ausweichenKosten + (b.ausweichenKosten ?? 0),
    ruhigesAuge: a.ruhigesAuge + (b.ruhigesAuge ?? 0),
  };
}

/**
 * Gelernte Techniken, die bei dieser Veranstaltung wirken: Übungstechniken als Faktor auf den Basiswert (+2 % je
 * Technik), Meistertechniken als Handhabung im Minispiel (ADR 0022).
 */
export function technikWirkung(
  d: Pick<Drache, 'techniken'>, v: Pick<Veranstaltung, 'disziplin' | 'strecke' | 'rennklasse' | 'zielbahn' | 'ringregel' | 'klasse' | 'woche'>,
): { faktor: number; handhabung: Handhabung; techniken: TechnikDef[] } {
  const techniken = gelernteTechniken(d).filter((t) => technikWirkt(t, v));
  let faktor = 1;
  let handhabung = KEINE_HANDHABUNG;
  for (const t of techniken) {
    const w = t.wirkung;
    switch (w.art) {
      case 'basiswert':
        faktor += TECHNIK.bonus;
        break;
      case 'handhabung':
        handhabung = mitHandhabung(handhabung, w.handhabung);
        break;
      default:
        w satisfies never;
    }
  }
  return { faktor, handhabung, techniken };
}

/** Wie man die Technik lernt, für die Anzeige: an besonderen Tagen oder vom Coach (Lehrauftrag). */
export type TechnikLernart = TechnikLernweg['weg'];

/** Was eine Meistertechnik im Minispiel ändert, in Worten; `null` bei Techniken, die den Basiswert heben. */
export function wirkungText(def: TechnikDef): string | null {
  const w = def.wirkung;
  switch (w.art) {
    case 'basiswert': return null;
    case 'handhabung': return w.text;
    default: return w satisfies never;
  }
}

/** Übungstage bis zur Technik und der Mentor, der sie verkürzt (nur Übungstechniken; Meistertechniken lehrt der Coach). */
function uebungstage(stand: Spielstand, d: Pick<Drache, 'id' | 'geschluepft'>, def: TechnikDef): { tage: number; mentor: Drache | null } {
  const l = def.lernweg;
  switch (l.weg) {
    case 'uebung': {
      const mentor = technikMentor(stand, d, def.id);
      return { tage: mentor ? TECHNIK.tageMitMentor : TECHNIK.tage, mentor };
    }
    case 'lehrauftrag': return { tage: TECHNIK.tage, mentor: null };
    default: return l satisfies never;
  }
}

export interface TechnikInfo {
  readonly id: string;
  readonly name: string;
  readonly disziplin: Disziplin;
  /** Nur in dieser Rennklasse (Renntechniken), sonst `null`. */
  readonly rennklasse: Rennklasse | null;
  readonly anwendungText: string;
  readonly beschreibung: string;
  /** Übungstechnik (besondere Tage) oder Meistertechnik (Lehrauftrag eines Coaches, ADR 0022). */
  readonly lernart: TechnikLernart;
  /** Was eine Meistertechnik im Minispiel ändert (z. B. „Ein Schnellstoß kostet weniger Kraft.“); sonst `null`. */
  readonly wirkungText: string | null;
  /** Geübte Tage (0 bis `tage`); bei Meistertechniken 0 oder `tage`. */
  readonly fortschritt: number;
  /** Übungstage bis zur Technik: `TECHNIK.tage`, mit einem Mentor `TECHNIK.tageMitMentor`. */
  readonly tage: number;
  /** Ruheständler, der die Technik beherrscht und das Üben verkürzt (Rufname), sonst `null`. */
  readonly mentor: string | null;
  readonly gelernt: boolean;
  /** Begonnen oder gelernt (zählt zu den höchstens vier aktiven Techniken). */
  readonly aktiv: boolean;
  /** Warum gerade nicht geübt werden kann, oder `null`. Meistertechniken übt man nicht: Sie lehrt ein Coach. */
  readonly grund: string | null;
}

function aktiveTechniken(d: Pick<Drache, 'techniken'>): number {
  return Object.values(d.techniken ?? {}).filter((t) => t > 0).length;
}

/**
 * Laufender Lehrauftrag für diesen Drachen (ADR 0022): der Coach und sein Auftrag. Ein Auftrag für einen Drachen, der
 * nicht mehr im Stall steht, zählt nicht mehr; der Wochenlauf räumt ihn ab.
 */
export function lehrauftragFuer(stand: Spielstand, drachenId: string): { coach: Personal; auftrag: Lehrauftrag } | null {
  if (stand.drachen[drachenId]?.status !== 'stall') return null;
  for (const coach of stand.personal) {
    if (coach.lehrauftrag?.drachenId === drachenId) return { coach, auftrag: coach.lehrauftrag };
  }
  return null;
}

/** Plätze der höchstens vier Techniken, die ein Drache belegt: begonnene, gelernte und eine, die ihm gerade gelehrt wird. */
export function belegteTechnikPlaetze(stand: Spielstand, d: Pick<Drache, 'id' | 'techniken'>): number {
  return aktiveTechniken(d) + (lehrauftragFuer(stand, d.id) ? 1 : 0);
}

/**
 * Mentor für eine Übungstechnik (ADR 0022, drachenleben.md): ein Ruheständler des Gestüts, der sie beherrscht und vor
 * dem übenden Drachen geschlüpft ist. Er verkürzt das Üben auf `TECHNIK.tageMitMentor` Tage.
 */
export function technikMentor(stand: Spielstand, d: Pick<Drache, 'id' | 'geschluepft'>, technikId: string): Drache | null {
  return Object.values(stand.drachen).find((m) => m.status === 'ruhestand' && m.id !== d.id && m.geschluepft < d.geschluepft
    && (m.techniken?.[technikId] ?? 0) >= TECHNIK.tage) ?? null;
}

/** Übungstage bis zur Technik für diesen Drachen: mit Mentor weniger. */
export function technikTage(stand: Spielstand, d: Pick<Drache, 'id' | 'geschluepft'>, technikId: string): number {
  const def = TECHNIKEN[technikId];
  return def ? uebungstage(stand, d, def).tage : TECHNIK.tage;
}

/** Gründe, aus denen ein Drache eine Technik gerade nicht lernen kann – gleich für Übung und Lehrauftrag. */
export function technikLernGrund(stand: Spielstand, drachenId: string, def: TechnikDef): string | null {
  const d = eigenerImStall(stand, drachenId);
  if (typeof d === 'string') return d;
  if (d.status === 'ruhestand') return `${d.rufname} genießt den Ruhestand.`;
  const phase = lebensphase(d, stand.woche);
  if (phase !== 'halbstarker' && phase !== 'adult' && phase !== 'alt') return `${d.rufname} ist noch zu jung für Techniken.`;
  const rennklasse = def.anwendung.rennklasse;
  if (rennklasse && rennklasseVon(phaenotypVon(d)) !== rennklasse) return `${def.name} gibt es nur im ${RENNKLASSEN[rennklasse].name}.`;
  const fortschritt = d.techniken?.[def.id] ?? 0;
  if (fortschritt >= TECHNIK.tage) return `${d.rufname} beherrscht ${def.name} schon.`;
  const gelehrt = lehrauftragFuer(stand, drachenId);
  if (gelehrt) {
    const t = TECHNIKEN[gelehrt.auftrag.technikId];
    return `${gelehrt.coach.name} lehrt ${d.rufname} gerade ${t?.name ?? 'eine Technik'}.`;
  }
  if (fortschritt === 0 && belegteTechnikPlaetze(stand, d) >= TECHNIK.maxAktiv) {
    return `Erst eine vergessen: ${d.rufname} hat schon ${TECHNIK.maxAktiv} Techniken.`;
  }
  return null;
}

/** Prüft einen Übungstag für eine Technik; Grund oder `null`. Meistertechniken lehrt nur ein Coach. */
export function pruefeTechnik(stand: Spielstand, drachenId: string, technikId: string): string | null {
  const def = TECHNIKEN[technikId];
  if (!def) return 'Diese Technik gibt es nicht.';
  const lernweg = def.lernweg;
  switch (lernweg.weg) {
    case 'uebung':
      break;
    case 'lehrauftrag':
      return `${def.name} übt man nicht an besonderen Tagen, sie lehrt ein Coach am ${GEBAEUDE[ANLAGE_DER_DISZIPLIN[def.anwendung.disziplin]].name}.`;
    default:
      return lernweg satisfies never;
  }
  const allgemein = pruefeBesondererTag(stand);
  if (allgemein) return allgemein;
  // Technik üben ist Training: Ein geschonter Drache übt nicht (Lehraufträge des Coaches laufen weiter).
  return schonungsGrund(stand, drachenId) ?? technikLernGrund(stand, drachenId, def);
}

/** Techniken eines Drachen mit Fortschritt – für die Boxansicht und das Fenster „Technik üben“. */
export function technikInfo(stand: Spielstand, drachenId: string): TechnikInfo[] {
  const d = stand.drachen[drachenId];
  return Object.values(TECHNIKEN).map((def) => {
    const fortschritt = Math.min(TECHNIK.tage, d?.techniken?.[def.id] ?? 0);
    const gelernt = fortschritt >= TECHNIK.tage;
    const weg = d && !gelernt ? uebungstage(stand, d, def) : { tage: TECHNIK.tage, mentor: null };
    return {
      id: def.id, name: def.name, disziplin: def.anwendung.disziplin, rennklasse: def.anwendung.rennklasse ?? null,
      anwendungText: def.anwendungText, beschreibung: def.beschreibung, lernart: def.lernweg.weg, wirkungText: wirkungText(def),
      fortschritt, tage: weg.tage, mentor: weg.mentor?.rufname ?? null,
      gelernt, aktiv: fortschritt > 0, grund: pruefeTechnik(stand, drachenId, def.id),
    };
  });
}

/**
 * Ein Tag Technik üben: ein Drittel des Wegs (mit Mentor die Hälfte), etwas Erfahrung in der Disziplin, etwas
 * Erschöpfung und Bindung. Ist die Technik gelernt, steht ihr Fortschritt auf `TECHNIK.tage` – auch mit Mentor, damit sie
 * gelernt bleibt, wenn der Mentor geht.
 */
export function uebeTechnik(stand: Spielstand, drachenId: string, technikId: string): { stand: Spielstand; ergebnis: TagErgebnis } {
  const grund = pruefeTechnik(stand, drachenId, technikId);
  if (grund) throw new Spielfehler('technikNichtMoeglich', grund);
  const def = TECHNIKEN[technikId]!;
  if (def.lernweg.weg !== 'uebung') throw new Spielfehler('technikNichtMoeglich', `${def.name} lehrt nur ein Coach.`);
  const uebung = def.lernweg.uebung;
  const disziplin = def.anwendung.disziplin;
  let d = stand.drachen[drachenId]!;
  const { tage, mentor } = uebungstage(stand, d, def);
  const geuebt = (d.techniken?.[technikId] ?? 0) + 1;
  const gelernt = geuebt >= tage;
  const fortschritt = gelernt ? TECHNIK.tage : geuebt;
  const erfahrung = erfahrungsZuwachs(d.erfahrung[disziplin], TECHNIK.erfahrung);
  d = {
    ...d,
    techniken: { ...(d.techniken ?? {}), [technikId]: fortschritt },
    erfahrung: { ...d.erfahrung, [disziplin]: Math.min(100, d.erfahrung[disziplin] + erfahrung) },
    erschoepfung: Math.min(1, Math.round((d.erschoepfung + TECHNIK.erschoepfung) * 10000) / 10000),
  };
  if (gelernt) d = mitLebensbuch(d, { woche: stand.woche, art: 'technik', text: `Technik gelernt: ${def.name}.`, bezug: def.id });
  const b = tagesBindung(d, stand.woche, TAETIGKEITEN.technik.bindung);
  let s = mitTagesStimmung(mitDrache(stand, b.drache), d.id, 0.5);
  s = nutzeTag(s, 'technik', d.id, gelernt ? `${d.rufname} hat ${def.name} gelernt.` : `${d.rufname} übt ${def.name}, Tag ${geuebt} von ${tage}.`, d.id);
  const fertig = abschliessen(s);
  // Mit Mentor ist der letzte Tag der dritte Satz, damit die Szene mit dem gelernten Kunststück endet.
  const satz = gelernt ? uebung.length : Math.min(geuebt, uebung.length - 1);
  return {
    stand: fertig.stand,
    ergebnis: {
      art: 'technik', zielId: drachenId, titel: fuelleText(TAG_TEXTE.technik.titel, d, { technik: def.name }),
      text: fuelleText(uebung[satz - 1]!, d), bindungsmomente: fertig.bindungsmomente,
      wirkungen: [
        gelernt ? gelerntZeile(def) : `${def.name}: Tag ${geuebt} von ${tage}`,
        ...(mentor ? [`${mentor.rufname} hilft als Mentor`] : []),
        `Erfahrung ${DISZIPLIN_NAMEN[disziplin]} +${zahlText(erfahrung)}`, `Bindung +${zahlText(b.zuwachs)}`,
      ],
    },
  };
}

/** Zeile zur Wirkung einer gelernten Übungstechnik: Basiswert bzw. (Kampf) die Handhabung. */
function gelerntZeile(def: TechnikDef): string {
  const text = wirkungText(def);
  return text ? `${def.name} gelernt, bei ${def.anwendungText}: ${text}` : `${def.name} gelernt: +${Math.round(TECHNIK.bonus * 100)} % Basiswert bei ${def.anwendungText}`;
}

/** Prüft, ob eine Technik vergessen werden kann (um Platz für eine neue zu machen); Grund oder `null`. */
export function pruefeVergessen(stand: Spielstand, drachenId: string, technikId: string): string | null {
  const d = eigenerImStall(stand, drachenId);
  if (typeof d === 'string') return d;
  if (!(d.techniken?.[technikId])) return `${d.rufname} kennt diese Technik nicht.`;
  return null;
}

/** Vergisst eine (gelernte oder begonnene) Technik – kein besonderer Tag nötig. */
export function vergesseTechnik(stand: Spielstand, drachenId: string, technikId: string): Spielstand {
  const grund = pruefeVergessen(stand, drachenId, technikId);
  if (grund) throw new Spielfehler('vergessenNichtMoeglich', grund);
  const d = stand.drachen[drachenId]!;
  const { [technikId]: _, ...techniken } = d.techniken ?? {};
  return mitDrache(stand, { ...d, techniken });
}
