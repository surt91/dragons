/** Gestüt-Verwaltung: Gebäude mit Ausbaustufen, Geräte, Personal (inkl. Entwicklung & Fortbildung) und Einstellungen. */
import { WAPPEN_FARBEN, WAPPEN_SYMBOLE } from './daten/gruendung.ts';
import {
  FORTBILDUNG, GEBAEUDE, GERAETE, KOSTEN, PERSONAL_ENTWICKLUNG, PERSONAL_KANDIDATEN, STALLBURSCHE, type PersonalKandidat,
} from './daten/wirtschaft.ts';
import {
  belegteBoxen, belegteNester, gebaeudeStufe, kapazitaet, ruhestaendler,
} from './grundlagen.ts';
import { preisNachGrad, stellwerte } from './stellwerte.ts';
import type { Stellwerte } from './daten/schwierigkeit.ts';
import { expeditionenVon } from './unterwegs.ts';
import {
  type AtelierDekoEintrag, type DekoRaumId, type Ereignis, type GebaeudeId, type GeraetId, type Personal, type Spielstand,
  Spielfehler, type Wappen,
} from './typen.ts';

function zahle(stand: Spielstand, betrag: number, wofuer: string): Spielstand {
  if (stand.gestuet.geld < betrag) throw new Spielfehler('zuWenigGeld', `Für ${wofuer} fehlen dir ${Math.ceil(betrag - stand.gestuet.geld)} Gold.`);
  return { ...stand, gestuet: { ...stand.gestuet, geld: stand.gestuet.geld - betrag } };
}

// ---------------------------------------------------------------- Gebäude

/** Preis der nächsten Ausbaustufe (nach dem Grad, `stellwerte`) oder `null`, wenn das Gebäude voll ausgebaut ist. */
export function ausbauPreis(stand: Spielstand, g: GebaeudeId): number | null {
  const def = GEBAEUDE[g];
  if (!def) return null;
  const naechste = def.stufen[gebaeudeStufe(stand, g)];
  return naechste ? preisNachGrad(stellwerte(stand), naechste.preis) : null;
}

/** Prüft einen Ausbau; liefert den Grund, warum er nicht geht, oder `null`. */
export function pruefeAusbau(stand: Spielstand, g: GebaeudeId): string | null {
  const def = GEBAEUDE[g];
  if (!def) return `Gebäude ${g} gibt es nicht.`;
  const preis = ausbauPreis(stand, g);
  if (preis === null) return `${def.name} ist voll ausgebaut.`;
  if (def.braucht && gebaeudeStufe(stand, def.braucht.gebaeude) < def.braucht.stufe) {
    const vorher = GEBAEUDE[def.braucht.gebaeude];
    return `Dafür muss erst „${vorher.stufen[def.braucht.stufe - 1]!.name}“ gebaut sein.`;
  }
  if (stand.gestuet.geld < preis) return `Dir fehlen ${Math.ceil(preis - stand.gestuet.geld)} Gold.`;
  return null;
}

/** Baut ein Gebäude auf die nächste Stufe aus (z. B. Holzstall → Fachwerkstall). */
export function baueAus(stand: Spielstand, g: GebaeudeId): Spielstand {
  const grund = pruefeAusbau(stand, g);
  if (grund) throw new Spielfehler('ausbauNichtMoeglich', grund);
  const def = GEBAEUDE[g];
  const stufe = gebaeudeStufe(stand, g);
  const s = zahle(stand, ausbauPreis(stand, g)!, def.stufen[stufe]!.name);
  return { ...s, gebaeude: { ...s.gebaeude, [g]: stufe + 1 } };
}

export interface GebaeudeInfo {
  readonly id: GebaeudeId;
  readonly name: string;
  readonly stufe: number;
  readonly hoechsteStufe: number;
  /** Name der aktuellen Stufe (z. B. „Fachwerkstall“). */
  readonly stufenName: string;
  readonly beschreibung: string;
  readonly einheit: string;
  readonly kapazitaet: number;
  /** Belegt: Boxen (mit Notunterbringung), Nester, Stellplätze, Wiesenplätze. */
  readonly belegt: number;
  readonly naechsteStufe: { readonly name: string; readonly kapazitaet: number; readonly preis: number; readonly beschreibung: string } | null;
  /** Grund, warum der Ausbau gerade nicht geht, oder `null`. */
  readonly ausbauGrund: string | null;
}

/** Was in einem Gebäude belegt ist (zu seiner Kapazität); Gebäude ohne Kapazität belegen nichts. */
const BELEGT: { readonly [g in GebaeudeId]: (stand: Spielstand) => number } = {
  stall: belegteBoxen,
  bruthaus: belegteNester,
  labor: belegteStellplaetze,
  kontor: () => 0,
  sonnenwiese: (stand) => ruhestaendler(stand).length,
  werkbank: () => 0,
  praesentationsring: () => 0,
  flugparcours: () => 0,
  schiessstand: () => 0,
  kampfring: () => 0,
};

/** Alles über ein Gebäude für Übersicht und Bauplatz-Schilder. */
export function gebaeudeInfo(stand: Spielstand, g: GebaeudeId): GebaeudeInfo {
  const def = GEBAEUDE[g];
  const stufe = gebaeudeStufe(stand, g);
  const aktuell = def.stufen[stufe - 1];
  const naechste = def.stufen[stufe];
  const belegt = BELEGT[g](stand);
  return {
    id: g, name: def.name, stufe, hoechsteStufe: def.stufen.length,
    stufenName: aktuell?.name ?? 'Bauplatz', beschreibung: aktuell?.beschreibung ?? '', einheit: def.einheit,
    kapazitaet: kapazitaet(stand, g), belegt,
    naechsteStufe: naechste ? { name: naechste.name, kapazitaet: naechste.kapazitaet, preis: ausbauPreis(stand, g)!, beschreibung: naechste.beschreibung } : null,
    ausbauGrund: pruefeAusbau(stand, g),
  };
}

// ---------------------------------------------------------------- Geräte

/** Belegte Stellplätze im Labor. */
export function belegteStellplaetze(stand: Spielstand): number {
  return stand.geraete.reduce((s, g) => s + (GERAETE[g]?.ort === 'labor' ? GERAETE[g].stellplaetze : 0), 0);
}

/** Preis eines Geräts (nach dem Grad, `stellwerte`). */
export function geraetPreis(stand: Spielstand, geraet: GeraetId): number {
  return preisNachGrad(stellwerte(stand), GERAETE[geraet].preis);
}

/** Warum ein Gerät im Labor keinen Platz hat (kein Labor gebaut oder zu wenig Stellplätze), oder `null`. */
export function laborSperre(stand: Spielstand, geraet: GeraetId): { readonly code: 'keinLabor' | 'laborVoll'; readonly grund: string } | null {
  const def = GERAETE[geraet];
  if (def.ort !== 'labor') return null;
  if (gebaeudeStufe(stand, 'labor') === 0) return { code: 'keinLabor', grund: `Für ${def.name} brauchst du erst ein Labor.` };
  if (belegteStellplaetze(stand) + def.stellplaetze > kapazitaet(stand, 'labor')) {
    return { code: 'laborVoll', grund: `Im Labor ist nicht genug Platz für ${def.name}.` };
  }
  return null;
}

/** Prüft einen Gerätekauf; liefert den Grund oder `null`. */
export function pruefeGeraetekauf(stand: Spielstand, geraet: GeraetId): string | null {
  const def = GERAETE[geraet];
  if (!def) return `Gerät ${geraet} gibt es nicht.`;
  if (stand.geraete.includes(geraet)) return `${def.name} ist schon vorhanden.`;
  const sperre = laborSperre(stand, geraet);
  if (sperre) return sperre.grund;
  const kosten = geraetPreis(stand, geraet);
  if (stand.gestuet.geld < kosten) return `Dir fehlen ${Math.ceil(kosten - stand.gestuet.geld)} Gold.`;
  return null;
}

export function kaufeGeraet(stand: Spielstand, geraet: GeraetId): Spielstand {
  const def = GERAETE[geraet];
  if (!def) throw new Spielfehler('unbekanntesGeraet', `Gerät ${geraet} gibt es nicht.`);
  if (stand.geraete.includes(geraet)) throw new Spielfehler('schonVorhanden', `${def.name} ist schon vorhanden.`);
  const grund = pruefeGeraetekauf(stand, geraet);
  if (grund) throw new Spielfehler(laborSperre(stand, geraet)?.code ?? 'zuWenigGeld', grund);
  return { ...zahle(stand, geraetPreis(stand, geraet), def.name), geraete: [...stand.geraete, geraet] };
}

// ---------------------------------------------------------------- Personal

/** Angestelltes Personal aus einem Kandidaten; das Gehalt nach dem Grad steht danach im Stand. */
export function personalAusKandidat(w: Stellwerte, k: PersonalKandidat): Personal {
  return { id: k.id, name: k.name, rolle: k.rolle, disziplin: k.disziplin, fach: k.fach, stufe: k.stufe, gehalt: preisNachGrad(w, k.gehalt) };
}

/** Kandidaten, die noch nicht angestellt sind, mit Gehalt und Handgeld nach dem Grad (`stellwerte`). */
export function personalKandidaten(stand: Spielstand): PersonalKandidat[] {
  const w = stellwerte(stand);
  return PERSONAL_KANDIDATEN.filter((k) => !stand.personal.some((p) => p.id === k.id))
    .map((k) => ({ ...k, gehalt: preisNachGrad(w, k.gehalt), handgeld: preisNachGrad(w, k.handgeld) }));
}

export function stellePersonalEin(stand: Spielstand, kandidatId: string): Spielstand {
  const k = PERSONAL_KANDIDATEN.find((x) => x.id === kandidatId);
  if (!k) throw new Spielfehler('unbekannterKandidat', `${kandidatId} sucht keine Stelle.`);
  if (stand.personal.some((p) => p.id === k.id)) throw new Spielfehler('schonAngestellt', `${k.name} ist schon angestellt.`);
  const w = stellwerte(stand);
  const s = zahle(stand, preisNachGrad(w, k.handgeld), `das Handgeld von ${k.name}`);
  return { ...s, personal: [...s.personal, personalAusKandidat(w, k)] };
}

/** Prüft, ob eine angestellte Person entlassen werden kann; Grund oder `null`. */
export function pruefeEntlassen(stand: Spielstand, personalId: string): string | null {
  if (personalId === STALLBURSCHE.id) return 'Der Stallbursche gehört zum Gestüt.';
  const p = stand.personal.find((x) => x.id === personalId);
  if (!p) return `${personalId} ist nicht angestellt.`;
  if (p.rolle === 'kundschafter' && expeditionenVon(stand).unterwegs.length > 0) {
    return `${p.name} begleitet gerade eine Expedition.`;
  }
  return null;
}

export function entlassePersonal(stand: Spielstand, personalId: string): Spielstand {
  if (personalId === STALLBURSCHE.id) throw new Spielfehler('stallbursche', 'Der Stallbursche gehört zum Gestüt.');
  if (!stand.personal.some((p) => p.id === personalId)) throw new Spielfehler('unbekanntesPersonal', `${personalId} ist nicht angestellt.`);
  const grund = pruefeEntlassen(stand, personalId);
  if (grund) throw new Spielfehler('entlassenNichtMoeglich', grund);
  return { ...stand, personal: stand.personal.filter((p) => p.id !== personalId) };
}

// ---------------------------------------------------------------- Personal-Entwicklung und Fortbildung (Spieltest 2, Nr. 32)

/** Obergrenze des Könnens bzw. der Stufe einer angestellten Person (aus den Stammdaten, Rückfall: heutige Stufe). */
export function personalMaxStufe(p: Pick<Personal, 'id' | 'stufe'>): number {
  if (p.id === STALLBURSCHE.id) return STALLBURSCHE.maxStufe;
  return PERSONAL_KANDIDATEN.find((k) => k.id === p.id)?.maxStufe ?? p.stufe;
}

/** Erfahrungspunkte für den nächsten Stufenaufstieg je Rolle. */
export function personalErfahrungSchwelle(rolle: Personal['rolle']): number {
  switch (rolle) {
    case 'coach': return PERSONAL_ENTWICKLUNG.coachJeStufe;
    case 'wissenschaftler': return PERSONAL_ENTWICKLUNG.wissenschaftlerJeStufe;
    case 'kundschafter': return PERSONAL_ENTWICKLUNG.kundschafterJeStufe;
    default: return rolle satisfies never;
  }
}

/** Ist diese angestellte Person gerade abwesend (auf Fortbildung)? */
export function personalAbwesend(stand: Pick<Spielstand, 'woche'>, p: Pick<Personal, 'fortbildung'>): boolean {
  return p.fortbildung !== undefined && stand.woche < p.fortbildung.bisWoche;
}

/** Preis einer Fortbildung nach dem Schwierigkeitsgrad (`stellwerte`), oder `null`, wenn nicht anwendbar. */
export function fortbildungPreis(stand: Spielstand, personalId: string): number | null {
  const p = stand.personal.find((x) => x.id === personalId);
  if (!p || p.id === STALLBURSCHE.id || p.stufe >= personalMaxStufe(p)) return null;
  const f = FORTBILDUNG[p.rolle];
  return preisNachGrad(stellwerte(stand), f.preisBasis + p.stufe * f.preisJeStufe);
}

/** Prüft, ob eine angestellte Person auf Fortbildung geschickt werden kann; Grund (ein Satz) oder `null`. */
export function pruefeFortbildung(stand: Spielstand, personalId: string): string | null {
  const p = stand.personal.find((x) => x.id === personalId);
  if (!p) return 'Diese Person ist nicht angestellt.';
  if (p.id === STALLBURSCHE.id) return 'Der Stallbursche ist im Stall unentbehrlich.';
  if (personalAbwesend(stand, p)) return `${p.name} ist schon auf Fortbildung.`;
  if (p.lehrauftrag) return `${p.name} hat gerade einen Lehrauftrag.`;
  if (p.rolle === 'kundschafter' && expeditionenVon(stand).unterwegs.length > 0) {
    return `${p.name} begleitet gerade eine Expedition.`;
  }
  if (p.stufe >= personalMaxStufe(p)) return `${p.name} hat das höchste Können schon erreicht.`;
  const preis = fortbildungPreis(stand, personalId)!;
  if (stand.gestuet.geld < preis) return `Dir fehlen ${Math.ceil(preis - stand.gestuet.geld)} Gold.`;
  return null;
}

/** Schickt eine angestellte Person gegen Gold auf Fortbildung; sie fehlt einige Wochen und kehrt eine Stufe besser zurück. */
export function schickeAufFortbildung(stand: Spielstand, personalId: string): Spielstand {
  const grund = pruefeFortbildung(stand, personalId);
  if (grund) throw new Spielfehler('fortbildungNichtMoeglich', grund);
  const p = stand.personal.find((x) => x.id === personalId)!;
  const preis = fortbildungPreis(stand, personalId)!;
  const wochen = FORTBILDUNG[p.rolle].wochen;
  const s = zahle(stand, preis, `die Fortbildung von ${p.name}`);
  return {
    ...s,
    personal: s.personal.map((x) => (x.id === personalId ? { ...x, fortbildung: { seit: stand.woche, bisWoche: stand.woche + wochen } } : x)),
  };
}

/** Alles über Entwicklung und Fortbildung einer angestellten Person – für Personalfenster und Gesindebörse. */
export interface PersonalEntwicklungInfo {
  readonly stufe: number;
  readonly maxStufe: number;
  readonly erfahrung: number;
  readonly erfahrungBisStufe: number;
  readonly fortbildung: { readonly seit: number; readonly bisWoche: number; readonly restWochen: number; readonly gesamtWochen: number } | null;
  readonly fortbildungPreis: number | null;
  readonly fortbildungWochen: number;
  readonly fortbildungGrund: string | null;
}

export function personalStatus(stand: Spielstand, personalId: string): PersonalEntwicklungInfo | null {
  const p = stand.personal.find((x) => x.id === personalId);
  if (!p) return null;
  const maxStufe = personalMaxStufe(p);
  const erfahrungBisStufe = personalErfahrungSchwelle(p.rolle);
  const fb = p.fortbildung && stand.woche < p.fortbildung.bisWoche
    ? {
        seit: p.fortbildung.seit,
        bisWoche: p.fortbildung.bisWoche,
        restWochen: p.fortbildung.bisWoche - stand.woche,
        gesamtWochen: p.fortbildung.bisWoche - p.fortbildung.seit,
      }
    : null;
  return {
    stufe: p.stufe,
    maxStufe,
    erfahrung: p.stufe < maxStufe ? (p.erfahrung ?? 0) : 0,
    erfahrungBisStufe,
    fortbildung: fb,
    fortbildungPreis: fortbildungPreis(stand, personalId),
    fortbildungWochen: FORTBILDUNG[p.rolle].wochen,
    fortbildungGrund: pruefeFortbildung(stand, personalId),
  };
}

function rangBezeichnung(rolle: Personal['rolle'], stufe: number): string {
  switch (rolle) {
    case 'coach': return `Können ${stufe}`;
    case 'wissenschaftler':
    case 'kundschafter': return `Stufe ${stufe}`;
    default: return rolle satisfies never;
  }
}

function aufstiegsText(p: Pick<Personal, 'name' | 'rolle'>, neuStufe: number, quelle: 'erfahrung' | 'fortbildung'): string {
  const rang = rangBezeichnung(p.rolle, neuStufe);
  return quelle === 'fortbildung'
    ? `${p.name} kehrt von der Fortbildung zurück, jetzt ${rang}.`
    : `${p.name} erreicht ${rang} durch Erfahrung.`;
}

/**
 * Schreibt einer anwesenden angestellten Person Erfahrung gut; erreicht sie die Schwelle, steigt ihre Stufe um 1
 * (höchstens bis `personalMaxStufe`). Gibt bei Stufenaufstieg das Ereignis für den Wochenbericht zurück.
 */
export function mitPersonalErfahrung(stand: Spielstand, personalId: string, punkte: number): { stand: Spielstand; ereignis: Ereignis | null } {
  if (punkte <= 0) return { stand, ereignis: null };
  const p = stand.personal.find((x) => x.id === personalId);
  if (!p || personalAbwesend(stand, p)) return { stand, ereignis: null };
  const maxStufe = personalMaxStufe(p);
  if (p.stufe >= maxStufe) return { stand, ereignis: null };
  const schwelle = personalErfahrungSchwelle(p.rolle);
  let stufe = p.stufe;
  let erfahrung = (p.erfahrung ?? 0) + punkte;
  let aufgestiegen = false;
  while (erfahrung >= schwelle && stufe < maxStufe) {
    erfahrung -= schwelle;
    stufe += 1;
    aufgestiegen = true;
  }
  if (stufe >= maxStufe) erfahrung = 0;
  const neu: Personal = { ...p, stufe, ...(erfahrung > 0 ? { erfahrung } : {}) };
  if (erfahrung === 0 && 'erfahrung' in neu) delete (neu as { erfahrung?: number }).erfahrung;
  return {
    stand: { ...stand, personal: stand.personal.map((x) => (x.id === personalId ? neu : x)) },
    ereignis: aufgestiegen ? { art: 'personal', text: aufstiegsText(p, stufe, 'erfahrung') } : null,
  };
}

/**
 * Wochenlauf (nach dem Wechsel in die neue Woche): Abgelaufene Fortbildungen enden mit Stufenaufstieg; anwesende
 * Wissenschaftler sammeln langsam wöchentliche Berufserfahrung bis zu ihrer Obergrenze.
 */
const sammeltWochenerfahrung = (rolle: Personal['rolle']): boolean => {
  switch (rolle) {
    case 'wissenschaftler': return true;
    case 'coach': case 'kundschafter': return false;
    default: return rolle satisfies never;
  }
};

export function personalImWochenwechsel(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[] } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  for (const p of stand.personal) {
    if (p.fortbildung && s.woche >= p.fortbildung.bisWoche) {
      const maxStufe = personalMaxStufe(p);
      const neuStufe = Math.min(maxStufe, p.stufe + 1);
      const { fortbildung: _, ...ohneFb } = p;
      const aktualisiert: Personal = neuStufe >= maxStufe
        ? (({ erfahrung: _e, ...rest }) => ({ ...rest, stufe: neuStufe }))(ohneFb)
        : { ...ohneFb, stufe: neuStufe };
      s = { ...s, personal: s.personal.map((x) => (x.id === p.id ? aktualisiert : x)) };
      ereignisse.push({ art: 'personal', text: aufstiegsText(p, neuStufe, 'fortbildung') });
      continue;
    }
    if (sammeltWochenerfahrung(p.rolle) && !personalAbwesend(s, p) && p.stufe < personalMaxStufe(p)) {
      const r = mitPersonalErfahrung(s, p.id, PERSONAL_ENTWICKLUNG.jeWoche);
      s = r.stand;
      if (r.ereignis) ereignisse.push(r.ereignis);
    }
  }
  return { stand: s, ereignisse };
}

/** Assistenzmodus (Barrierefreiheit): Spieler-p ist immer 0,5. */
export function setzeAssistenzmodus(stand: Spielstand, an: boolean): Spielstand {
  return { ...stand, einstellungen: { ...stand.einstellungen, assistenzmodus: an } };
}

/** Spielmodus ohne Abschied: Drachen bleiben dauerhaft im Ruhestand und nehmen am Lebensende keinen Abschied. */
export function setzeOhneAbschied(stand: Spielstand, an: boolean): Spielstand {
  return { ...stand, einstellungen: { ...stand.einstellungen, ohneAbschied: an } };
}

/** Preis für das Ändern des Gestütswappens bei der Malerin (nach dem Schwierigkeitsgrad). */
export function wappenAendernPreis(stand: Spielstand): number {
  return preisNachGrad(stellwerte(stand), KOSTEN.wappenAendern);
}

/** Prüft, ob das Gestütswappen bei der Malerin geändert werden kann; Grund (ein Satz) oder `null`. */
export function pruefeWappenAenderung(stand: Spielstand, wappen: Wappen): string | null {
  if (!(wappen.feld in WAPPEN_FARBEN) || !(wappen.figur in WAPPEN_FARBEN)) {
    return 'Unbekannte Wappenfarbe.';
  }
  if (!(wappen.symbol in WAPPEN_SYMBOLE)) {
    return 'Unbekanntes Wappensymbol.';
  }
  if (wappen.feld === wappen.figur) return 'Feld und Figur brauchen zwei verschiedene Farben.';
  const aktuell = stand.gestuet.wappen;
  if (aktuell && aktuell.feld === wappen.feld && aktuell.figur === wappen.figur && aktuell.symbol === wappen.symbol) {
    return 'Das ist bereits dein Wappen.';
  }
  const preis = wappenAendernPreis(stand);
  if (stand.gestuet.geld < preis) return `Dir fehlen ${Math.ceil(preis - stand.gestuet.geld)} Gold.`;
  return null;
}

/** Ändert das Gestütswappen über das Atelier der Malerin gegen Gold. */
export function aendereWappen(stand: Spielstand, wappen: Wappen): Spielstand {
  const grund = pruefeWappenAenderung(stand, wappen);
  if (grund) throw new Spielfehler('wappenNichtMoeglich', grund);
  const s = zahle(stand, wappenAendernPreis(stand), 'das neue Gestütswappen');
  return { ...s, gestuet: { ...s.gestuet, wappen } };
}

// ---------------------------------------------------------------- Atelier: Räume umdekorieren (ADR 0010, 2026-11-29)

/** Zugehöriges Gebäude je umdekorierbarem Raum (für Ausbaustufe & kostenloses Neumalen nach Ausbau; `null` = immer Stufe 1). */
export const DEKO_RAUM_GEBAEUDE = {
  kontor: 'kontor',
  stall: 'stall',
  bruthaus: 'bruthaus',
  labor: 'labor',
  box: 'stall',
  trainingsplatz: null,
  trophaeenzimmer: 'kontor',
} as const satisfies Readonly<Record<DekoRaumId, GebaeudeId | null>>;

/** Aktuelle Ausbaustufe eines umdekorierbaren Raums (0 = zugehöriges Gebäude noch nicht gebaut). */
export function dekoRaumStufe(stand: Spielstand, raum: DekoRaumId): number {
  const gebaeude = DEKO_RAUM_GEBAEUDE[raum];
  if (gebaeude === null) return 1;
  return gebaeudeStufe(stand, gebaeude);
}

/** Wurde der Raum auf einer niedrigeren Stufe umdekoriert, sodass das Neumalen der neuen Ausbaustufe kostenlos ist? */
export function istUmdekorierenKostenlosNachAusbau(stand: Spielstand, raum: DekoRaumId): boolean {
  const eintrag = stand.atelier?.deko[raum];
  if (!eintrag) return false;
  return dekoRaumStufe(stand, raum) > eintrag.stufe;
}

/** Gebühr der Malerin für das Umdekorieren eines Raums (0 Gold nach Gebäude-Ausbau, sonst `KOSTEN.umdekorieren` nach Grad). */
export function umdekorierPreis(stand: Spielstand, raum: DekoRaumId): number {
  if (istUmdekorierenKostenlosNachAusbau(stand, raum)) return 0;
  return preisNachGrad(stellwerte(stand), KOSTEN.umdekorieren);
}

/** Prüft einen Umdekorier-Auftrag; liefert den Sperrgrund oder `null`. */
export function pruefeUmdekorieren(stand: Spielstand, raum: DekoRaumId, beschreibung: string): string | null {
  if (!(raum in DEKO_RAUM_GEBAEUDE)) return 'Unbekannter Raum.';
  if (dekoRaumStufe(stand, raum) < 1) {
    const g = DEKO_RAUM_GEBAEUDE[raum]!;
    return `${GEBAEUDE[g].name} muss zuerst gebaut werden.`;
  }
  if (beschreibung.trim().length < 3) return 'Bitte beschreibe kurz, wie der Raum aussehen soll.';
  const preis = umdekorierPreis(stand, raum);
  if (stand.gestuet.geld < preis) return `Dir fehlen ${Math.ceil(preis - stand.gestuet.geld)} Gold.`;
  return null;
}

/**
 * Beauftragt die Malerin mit dem Umdekorieren eines Raums: zieht die Gebühr ab (0 Gold nach Ausbau) und merkt
 * Ausbaustufe und Beschreibung. Scheitern alle Entwürfe, stellt `erstatteUmdekorieren` den Betrag und Vorzustand wieder her.
 */
export function beauftrageUmdekorieren(
  stand: Spielstand, raum: DekoRaumId, beschreibung: string,
): { readonly stand: Spielstand; readonly bezahlt: number; readonly vorher: AtelierDekoEintrag | null } {
  const grund = pruefeUmdekorieren(stand, raum, beschreibung);
  if (grund) throw new Spielfehler('umdekorierenNichtMoeglich', grund);
  const preis = umdekorierPreis(stand, raum);
  const vorher = stand.atelier?.deko[raum] ?? null;
  const bezahltStand = preis > 0 ? zahle(stand, preis, 'das Umdekorieren') : stand;
  const eintrag: AtelierDekoEintrag = { stufe: dekoRaumStufe(stand, raum), beschreibung: beschreibung.trim() };
  return {
    stand: {
      ...bezahltStand,
      atelier: { deko: { ...(bezahltStand.atelier?.deko ?? {}), [raum]: eintrag } },
    },
    bezahlt: preis,
    vorher,
  };
}

/** Erstattet einen fehlgeschlagenen Umdekorier-Auftrag („Damit bin ich nicht zufrieden“) samt Vorzustand. */
export function erstatteUmdekorieren(
  stand: Spielstand, raum: DekoRaumId, bezahlt: number, vorher: AtelierDekoEintrag | null,
): Spielstand {
  const deko = { ...(stand.atelier?.deko ?? {}) };
  if (vorher) deko[raum] = vorher;
  else delete deko[raum];
  return {
    ...stand,
    gestuet: { ...stand.gestuet, geld: stand.gestuet.geld + Math.max(0, bezahlt) },
    atelier: { deko },
  };
}
