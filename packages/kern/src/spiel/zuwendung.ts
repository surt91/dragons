/**
 * Zuwendung im Alltag (ADR 0013, ADR 0062, drachenleben.md): Das Personal pflegt jeden Drachen von selbst (Glanz,
 * Stimmung, Prägung der Jungtiere). Was der Spieler selbst tut, sind das Vorhaben der Jahreszeit (`vorhaben.ts`) und die
 * besonderen Tage (`besondere-tage.ts`, `ausflug.ts`); `moeglicheTage` nennt sie je Drache mit Grund.
 */
import { EIGENHEIT_WIRKUNG, TAG_ARTEN, ZUWENDUNG } from './daten/drachenleben.ts';
import { ausflugsziele } from './ausflug.ts';
import { pruefeTechnikUeben } from './besondere-tage.ts';
import { hatEigenheit } from './drachenleben.ts';
import { EIGENHEITEN_AB_WOCHE } from './erzeugung.ts';
import { alterInWochen, eigeneDrachen, hebeGlanz, idNummer, mitDrache } from './grundlagen.ts';
import type { BesondererTagArt, Drache, Ereignis, Spielstand } from './typen.ts';
import { abwesenheitsGrund } from './unterwegs.ts';
import { vierStellen, wirkeVorhaben } from './vorhaben.ts';

export interface MoeglicherTag {
  readonly art: BesondererTagArt;
  readonly name: string;
  readonly beschreibung: string;
  /** Warum gerade nicht (z. B. kein Tag mehr übrig, keine Technik möglich), sonst `null`. */
  readonly grund: string | null;
}

/**
 * Besondere Tage für einen Drachen (Ausflug, Technik üben) mit Grund – für Boxansicht und Plan der Jahreszeit; am Ei
 * leer. Die Auswahl im Einzelnen liefern `ausflugsziele` und `technikInfo`.
 */
export function moeglicheTage(stand: Spielstand, zielId: string): readonly MoeglicherTag[] {
  if (stand.eier[zielId]) return [];
  const tag = (art: BesondererTagArt, grund: string | null): MoeglicherTag => ({
    art, name: TAG_ARTEN[art].name, beschreibung: TAG_ARTEN[art].beschreibung, grund,
  });
  const ziele = ausflugsziele(stand, zielId).map((z) => z.grund);
  return [
    tag('ausflug', ziele.includes(null) ? null : (ziele[0] ?? 'Nicht möglich.')),
    tag('technik', pruefeTechnikUeben(stand, zielId)),
  ];
}

/** Trainingsfaktor aus Eigenheiten (Lernbegierig, Faulpelz). */
export function eigenheitTrainingsFaktor(d: Drache): number {
  return hatEigenheit(d, 'lernbegierig') ? EIGENHEIT_WIRKUNG.lernbegierig : hatEigenheit(d, 'faulpelz') ? EIGENHEIT_WIRKUNG.faulpelz : 1;
}

/** Faktor auf die Erschöpfung durch Training aus Eigenheiten (Faulpelz ermüdet langsamer). */
export function eigenheitErschoepfungsFaktor(d: Drache): number {
  return hatEigenheit(d, 'faulpelz') ? EIGENHEIT_WIRKUNG.faulpelzErschoepfung : 1;
}

/** Pflege durch das Personal (eine Woche). */
function pflege(d: Drache, woche: number): Drache {
  const f = hatEigenheit(d, 'eitel') ? 2 : 1;
  const jung = alterInWochen(d, woche) < EIGENHEITEN_AB_WOCHE;
  return {
    ...d,
    glanz: hebeGlanz(d.glanz, f * ZUWENDUNG.personalGlanz),
    praesentation: vierStellen(d.praesentation + ZUWENDUNG.personalPraesentation),
    ...(jung ? { praegung: { ...d.praegung, zuwendung: d.praegung.zuwendung + ZUWENDUNG.praegungJeWoche } } : {}),
  };
}

/**
 * Wertet die Zuwendung einer Woche aus (vor Fütterung und Training): Pflege durch das Personal, dann das Vorhaben der
 * Jahreszeit. Liefert Stand, Ereignisse und je Drache die Stimmungspunkte der Woche, samt denen aus besonderen Tagen
 * (noch ohne Obergrenze). Wer unterwegs ist, bekommt nichts davon.
 */
export function werteZuwendungAus(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[]; stimmung: ReadonlyMap<string, number> } {
  let s = stand;
  const stimmung = new Map<string, number>();
  const dazu = (id: string, punkte: number) => stimmung.set(id, (stimmung.get(id) ?? 0) + punkte);
  for (const d of eigeneDrachen(s).filter((x) => abwesenheitsGrund(stand, x.id) === null).sort((a, b) => idNummer(a.id) - idNummer(b.id))) {
    s = mitDrache(s, pflege(d, s.woche));
    dazu(d.id, ZUWENDUNG.personalStimmung * (hatEigenheit(d, 'eitel') ? 2 : 1));
  }
  const v = wirkeVorhaben(s);
  s = v.stand;
  for (const [id, punkte] of v.stimmung) dazu(id, punkte);
  for (const [id, punkte] of Object.entries(stand.zuwendung.stimmung)) dazu(id, punkte);
  return { stand: { ...s, zuwendung: { ...s.zuwendung, stimmung: {} } }, ereignisse: v.ereignisse, stimmung };
}
