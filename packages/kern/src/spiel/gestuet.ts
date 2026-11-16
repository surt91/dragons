/** Gestüt-Verwaltung: Gebäude mit Ausbaustufen, Geräte, Personal und Einstellungen. */
import { GEBAEUDE, GERAETE, PERSONAL_KANDIDATEN, STALLBURSCHE, type PersonalKandidat } from './daten/wirtschaft.ts';
import {
  belegteBoxen, belegteNester, gebaeudeStufe, kapazitaet, ruhestaendler,
} from './grundlagen.ts';
import { type GebaeudeId, type GeraetId, type Personal, type Spielstand, Spielfehler } from './typen.ts';

function zahle(stand: Spielstand, betrag: number, wofuer: string): Spielstand {
  if (stand.gestuet.geld < betrag) throw new Spielfehler('zuWenigGeld', `Für ${wofuer} fehlen dir ${Math.ceil(betrag - stand.gestuet.geld)} Gold.`);
  return { ...stand, gestuet: { ...stand.gestuet, geld: stand.gestuet.geld - betrag } };
}

// ---------------------------------------------------------------- Gebäude

/** Preis der nächsten Ausbaustufe oder `null`, wenn das Gebäude voll ausgebaut ist. */
export function ausbauPreis(stand: Spielstand, g: GebaeudeId): number | null {
  const def = GEBAEUDE[g];
  if (!def) return null;
  return def.stufen[gebaeudeStufe(stand, g)]?.preis ?? null;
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
    naechsteStufe: naechste ? { name: naechste.name, kapazitaet: naechste.kapazitaet, preis: naechste.preis, beschreibung: naechste.beschreibung } : null,
    ausbauGrund: pruefeAusbau(stand, g),
  };
}

// ---------------------------------------------------------------- Geräte

/** Belegte Stellplätze im Labor. */
export function belegteStellplaetze(stand: Spielstand): number {
  return stand.geraete.reduce((s, g) => s + (GERAETE[g]?.ort === 'labor' ? GERAETE[g].stellplaetze : 0), 0);
}

/** Prüft einen Gerätekauf; liefert den Grund oder `null`. */
export function pruefeGeraetekauf(stand: Spielstand, geraet: GeraetId): string | null {
  const def = GERAETE[geraet];
  if (!def) return `Gerät ${geraet} gibt es nicht.`;
  if (stand.geraete.includes(geraet)) return `${def.name} ist schon vorhanden.`;
  if (def.ort === 'labor' && belegteStellplaetze(stand) + def.stellplaetze > kapazitaet(stand, 'labor')) {
    return `Im Labor ist nicht genug Platz für ${def.name}.`;
  }
  if (stand.gestuet.geld < def.preis) return `Dir fehlen ${Math.ceil(def.preis - stand.gestuet.geld)} Gold.`;
  return null;
}

export function kaufeGeraet(stand: Spielstand, geraet: GeraetId): Spielstand {
  const def = GERAETE[geraet];
  if (!def) throw new Spielfehler('unbekanntesGeraet', `Gerät ${geraet} gibt es nicht.`);
  if (stand.geraete.includes(geraet)) throw new Spielfehler('schonVorhanden', `${def.name} ist schon vorhanden.`);
  const grund = pruefeGeraetekauf(stand, geraet);
  if (grund) throw new Spielfehler(grund.startsWith('Im Labor') ? 'laborVoll' : 'zuWenigGeld', grund);
  return { ...zahle(stand, def.preis, def.name), geraete: [...stand.geraete, geraet] };
}

// ---------------------------------------------------------------- Personal

export function personalAusKandidat(k: PersonalKandidat): Personal {
  return { id: k.id, name: k.name, rolle: k.rolle, disziplin: k.disziplin, fach: k.fach, stufe: k.stufe, gehalt: k.gehalt };
}

/** Kandidaten, die noch nicht angestellt sind. */
export function personalKandidaten(stand: Spielstand): PersonalKandidat[] {
  return PERSONAL_KANDIDATEN.filter((k) => !stand.personal.some((p) => p.id === k.id));
}

export function stellePersonalEin(stand: Spielstand, kandidatId: string): Spielstand {
  const k = PERSONAL_KANDIDATEN.find((x) => x.id === kandidatId);
  if (!k) throw new Spielfehler('unbekannterKandidat', `${kandidatId} sucht keine Stelle.`);
  if (stand.personal.some((p) => p.id === k.id)) throw new Spielfehler('schonAngestellt', `${k.name} ist schon angestellt.`);
  const s = zahle(stand, k.handgeld, `das Handgeld von ${k.name}`);
  return { ...s, personal: [...s.personal, personalAusKandidat(k)] };
}

export function entlassePersonal(stand: Spielstand, personalId: string): Spielstand {
  if (personalId === STALLBURSCHE.id) throw new Spielfehler('stallbursche', 'Der Stallbursche gehört zum Gestüt.');
  if (!stand.personal.some((p) => p.id === personalId)) throw new Spielfehler('unbekanntesPersonal', `${personalId} ist nicht angestellt.`);
  return { ...stand, personal: stand.personal.filter((p) => p.id !== personalId) };
}

/** Assistenzmodus (Barrierefreiheit): Spieler-p ist immer 0,5. */
export function setzeAssistenzmodus(stand: Spielstand, an: boolean): Spielstand {
  return { ...stand, einstellungen: { ...stand.einstellungen, assistenzmodus: an } };
}
