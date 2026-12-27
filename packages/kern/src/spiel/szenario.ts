/**
 * Szenario-Modus (ADR 0056): Ziel, Frist und Ausgang eines Szenarios. Der Katalog steht in `daten/szenarien.ts`, den
 * Start baut `neuesSpiel` (Startweg `szenario`).
 *
 * Gespeichert ist nur, welches Szenario läuft und wie es ausging (`stand.szenario`); Ziel, Frist und Restzeit kommen
 * aus dem Katalog. Entschieden wird am Ende jeder Woche (`szenarioImWochenwechsel`), ohne Zufall. Ist es entschieden,
 * bleibt der Ausgang stehen und das Spiel läuft als gewöhnliches Gestüt weiter.
 */
import { ARTEN } from '../daten/arten.ts';
import { auftragWuenscheText, erfuelltAuftrag } from './auftraege.ts';
import { BINDUNGSSTUFEN } from './daten/drachenleben.ts';
import { SZENARIEN, SZENARIO_IDS, SZENARIO_TEXTE, type SzenarioDef, type SzenarioId, type SzenarioZiel } from './daten/szenarien.ts';
import { imWettbewerb, wettbewerbImAkkusativ } from './festtage.ts';
import { WOCHEN_JE_JAHR, eigeneDrachen, fuelleText, idNummer, lebensphase } from './grundlagen.ts';
import type { Drache, Lebensphase, Spielstand, SzenarioAusgang } from './typen.ts';
import { ehrenplatz } from './wettbewerb-einheit.ts';

/** Ausgewachsen: Erst dann zeigt ein Drache sein endgültiges Aussehen. */
const AUSGEWACHSEN = {
  schluepfling: false, jungdrache: false, halbstarker: false, adult: true, alt: true,
} as const satisfies Readonly<Record<Lebensphase, boolean>>;

const stufenRang = (stufe: string): number => BINDUNGSSTUFEN.findIndex((s) => s.stufe === stufe);

/** Womit das Ziel erreicht ist: der Drache, der es erfüllt, oder `null`, solange es offen ist. */
export function zielErreicht(stand: Spielstand, ziel: SzenarioZiel): string | null {
  const eigene = (passt: (d: Drache) => boolean): string | null =>
    eigeneDrachen(stand).filter(passt).sort((a, b) => idNummer(a.id) - idNummer(b.id))[0]?.id ?? null;
  switch (ziel.art) {
    case 'zucht':
      return eigene((d) => d.herkunft === 'zucht' && AUSGEWACHSEN[lebensphase(d, stand.woche)] && erfuelltAuftrag(d, stand.woche, ziel));
    case 'bindung': {
      const ab = BINDUNGSSTUFEN[stufenRang(ziel.stufe)]!.ab;
      return eigene((d) => d.bindung >= ab);
    }
    case 'wettbewerb': return stand.wettbewerb.ergebnisse.find((e) => {
      const platz = ehrenplatz(e);
      return e.disziplin === ziel.disziplin && e.liga === ziel.liga && platz !== null && platz <= ziel.platz;
    })?.drachenId ?? null;
    default: return ziel satisfies never;
  }
}

/** Das Ziel als Satz, aus seinen Daten. */
export function szenarioZielText(ziel: SzenarioZiel): string {
  switch (ziel.art) {
    case 'zucht': return fuelleText(SZENARIO_TEXTE.ziel.zucht, null, { wunsch: auftragWuenscheText(ziel) });
    case 'bindung': return fuelleText(SZENARIO_TEXTE.ziel.bindung, null, { stufe: BINDUNGSSTUFEN[stufenRang(ziel.stufe)]!.name });
    case 'wettbewerb':
      if (ziel.platz === 1) return fuelleText(SZENARIO_TEXTE.ziel.sieg, null, { wettbewerb: wettbewerbImAkkusativ(ziel.liga, ziel.disziplin) });
      return fuelleText(SZENARIO_TEXTE.ziel.wettbewerb, null, { wettbewerb: imWettbewerb(ziel.liga, ziel.disziplin), platz: String(ziel.platz) });
    default: return ziel satisfies never;
  }
}

export interface SzenarioKarte {
  readonly id: SzenarioId;
  readonly name: string;
  readonly stufe: SzenarioDef['stufe'];
  readonly lage: string;
  readonly ziel: string;
  readonly jahre: number;
  /** Arten der Gründer, z. B. „Funkendrache“; je Art einmal. */
  readonly arten: readonly string[];
  readonly gruender: number;
}

export function szenarioKarte(id: SzenarioId): SzenarioKarte {
  const s: SzenarioDef = SZENARIEN[id];
  return {
    id, name: s.name, stufe: s.stufe, lage: s.lage, ziel: szenarioZielText(s.ziel), jahre: s.jahre,
    arten: [...new Set(s.gruender.map((g) => ARTEN[g.art].name))], gruender: s.gruender.length,
  };
}

/** Alle Szenarien in der Reihenfolge der Auswahl. */
export function szenarioKarten(): readonly SzenarioKarte[] {
  return SZENARIO_IDS.map(szenarioKarte);
}

export interface SzenarioInfo extends SzenarioKarte {
  /** Absolute Woche, mit deren Beginn die Frist vorbei ist. */
  readonly fristWoche: number;
  /** Verbleibende Wochen, die laufende mitgezählt; 0 nach dem Ausgang. */
  readonly restWochen: number;
  /** `null`: läuft noch. */
  readonly ausgang: SzenarioAusgang | null;
}

/** Das Szenario dieses Gestüts oder `null` in einem gewöhnlichen Spiel. */
export function szenarioInfo(stand: Spielstand): SzenarioInfo | null {
  if (!stand.szenario) return null;
  const { id, ausgang = null } = stand.szenario;
  const fristWoche = SZENARIEN[id].jahre * WOCHEN_JE_JAHR;
  return { ...szenarioKarte(id), fristWoche, ausgang, restWochen: ausgang ? 0 : Math.max(0, fristWoche - stand.woche) };
}

/**
 * Wochenende: Ist das Ziel erreicht, ist das Szenario geschafft, sonst mit Ablauf der Frist verfehlt. Was in der letzten
 * Woche der Frist gelingt, zählt noch. Ein entschiedenes Szenario ändert sich nicht mehr.
 */
export function szenarioImWochenwechsel(stand: Spielstand): Spielstand {
  const s = stand.szenario;
  if (!s || s.ausgang) return stand;
  const woche = stand.woche - 1;
  const drachenId = zielErreicht(stand, SZENARIEN[s.id].ziel);
  const mit = (ausgang: SzenarioAusgang): Spielstand => ({ ...stand, szenario: { ...s, ausgang } });
  if (drachenId !== null) return mit({ art: 'geschafft', woche, drachenId });
  return stand.woche >= SZENARIEN[s.id].jahre * WOCHEN_JE_JAHR ? mit({ art: 'verfehlt', woche }) : stand;
}
