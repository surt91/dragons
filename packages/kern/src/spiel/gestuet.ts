/** Gestüt-Verwaltung: Geräte, Personal, Stallplätze und Einstellungen. */
import { GERAETE, KOSTEN, PERSONAL_KANDIDATEN, START, STALLBURSCHE, type PersonalKandidat } from './daten/wirtschaft.ts';
import { type GeraetId, type Personal, type Spielstand, Spielfehler } from './typen.ts';

function zahle(stand: Spielstand, betrag: number, wofuer: string): Spielstand {
  if (stand.gestuet.geld < betrag) throw new Spielfehler('zuWenigGeld', `Für ${wofuer} fehlen ${betrag - stand.gestuet.geld} Gold.`);
  return { ...stand, gestuet: { ...stand.gestuet, geld: stand.gestuet.geld - betrag } };
}

export function kaufeGeraet(stand: Spielstand, geraet: GeraetId): Spielstand {
  const def = GERAETE[geraet];
  if (!def) throw new Spielfehler('unbekanntesGeraet', `Gerät ${geraet} gibt es nicht.`);
  if (stand.geraete.includes(geraet)) throw new Spielfehler('schonVorhanden', `${def.name} ist schon im Labor.`);
  return { ...zahle(stand, def.preis, def.name), geraete: [...stand.geraete, geraet] };
}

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

export function stallplatzPreis(stand: Spielstand): number {
  return KOSTEN.stallplatzBasis + KOSTEN.stallplatzJeWeiterem * Math.max(0, stand.gestuet.stallplaetze - START.stallplaetze);
}

export function baueStallplatz(stand: Spielstand): Spielstand {
  const s = zahle(stand, stallplatzPreis(stand), 'einen neuen Stallplatz');
  return { ...s, gestuet: { ...s.gestuet, stallplaetze: s.gestuet.stallplaetze + 1 } };
}

/** Assistenzmodus (Barrierefreiheit): Spieler-p ist immer 0,5. */
export function setzeAssistenzmodus(stand: Spielstand, an: boolean): Spielstand {
  return { ...stand, einstellungen: { ...stand.einstellungen, assistenzmodus: an } };
}
