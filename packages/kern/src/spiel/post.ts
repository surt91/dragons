/**
 * Post (raumansichten.md, Kontor): Briefe vom Stallburschen (Bericht über den Zeitraum seit dem letzten Halt),
 * vom Verband (Mitteilungen, Registrierung), Einladungen zu Festtagen, Urkunden, Schlupf- und Halterbriefe,
 * Bindungsmomente und Abschiedsbriefe.
 */
import {
  AMTLICHER_GRUSS, BRIEF_STAPEL, BRIEF_TON, EINLADUNG_AUFBEWAHREN_WOCHEN, POST_MAX, POSTSTAPEL, ZEITRAUM_BRIEFE_MAX,
} from './daten/post.ts';
import { aufbewahrteBriefe } from './fundstuecke.ts';
import { type Brief, type BriefTon, type Spielstand, Spielfehler } from './typen.ts';

export { AMTLICHER_GRUSS, BRIEF_TON, EINLADUNG_AUFBEWAHREN_WOCHEN, POST_MAX, ZEITRAUM_BRIEFE_MAX };

export const ABSENDER = {
  stallbursche: 'Stallbursche Jost',
  verband: 'Verband der Drachenzüchter',
  festkomitee: 'Festkomitee',
} as const;

/** Was der Schreiber eines Briefs angibt; Ton, ID, Woche und `gelesen` setzt `schreibeBrief`. */
export type BriefEntwurf = Omit<Brief, 'id' | 'woche' | 'gelesen' | 'ton'>;

/** Ton eines Briefs; Briefe aus älteren Spielständen ohne Ton gelten als `alltag`. */
export function briefTon(brief: Pick<Brief, 'ton'>): BriefTon {
  return brief.ton ?? 'alltag';
}

/**
 * Briefschluss als eigener Absatz: Grußformel und Name auf getrennten Zeilen („Herzliche Grüße aus Heiligenbronn“,
 * darunter „Pfarrer Anselm“). Die Anzeige bricht einfache Zeilenumbrüche innerhalb eines Absatzes um.
 */
export function briefschluss(gruss: string, name: string): string {
  return `${gruss}\n${name}`;
}

/**
 * Legt einen neuen, ungelesenen Brief in den Poststapel (Woche = aktuelle Woche, Ton nach `BRIEF_TON`). Jeder Stapel
 * (`BRIEF_STAPEL`, `POSTSTAPEL`) zählt eigene Kennungen und hat eine eigene Grenze: Briefe der Rivalen (ADR 0027)
 * verschieben keine Kennung und verdrängen keine andere Post.
 */
export function schreibeBrief(stand: Spielstand, entwurf: BriefEntwurf): Spielstand {
  const stapel = BRIEF_STAPEL[entwurf.art];
  const imStapel = (b: Brief) => BRIEF_STAPEL[b.art] === stapel;
  const n = stand.post.filter((b) => b.woche === stand.woche && imStapel(b)).length + 1;
  const brief: Brief = {
    id: `B${stand.woche}-${POSTSTAPEL[stapel].kennung}${n}`, woche: stand.woche, gelesen: false, ...entwurf, ton: BRIEF_TON[entwurf.art].ton,
  };
  let post = [...stand.post, brief];
  const routine = (b: Brief) => b.art === 'zeitraum' || b.art === 'wochenbrief';
  while (post.filter(routine).length > ZEITRAUM_BRIEFE_MAX) {
    const i = post.findIndex((b) => routine(b) && b.gelesen);
    const k = i >= 0 ? i : post.findIndex(routine);
    post = post.filter((_, j) => j !== k);
  }
  // Briefe, die der Schubladenschrank des Trophäenzimmers aufbewahrt, fallen nicht heraus (höchstens
  // `ERINNERUNGSWAND.briefeHoechstens`, weniger als `POST_MAX`).
  return { ...stand, post: gekappt(post, imStapel, POSTSTAPEL[stapel].hoechstens, aufbewahrteBriefe(stand)) };
}

/** Kappt einen Stapel auf `hoechstens` Briefe: zuerst gelesene, nie aufbewahrte; die übrigen Briefe bleiben. */
function gekappt(post: readonly Brief[], imStapel: (b: Brief) => boolean, hoechstens: number, aufbewahrt: ReadonlySet<string>): Brief[] {
  let x = [...post];
  while (x.filter(imStapel).length > hoechstens) {
    const i = x.findIndex((b) => imStapel(b) && b.gelesen && !aufbewahrt.has(b.id));
    const j = i >= 0 ? i : x.findIndex((b) => imStapel(b) && !aufbewahrt.has(b.id));
    if (j < 0) break;
    x = x.filter((_, k) => k !== j);
  }
  return x;
}

/**
 * Räumt alte Einladungen aus dem Poststapel (im Wochenablauf): Einladungen, die mindestens
 * `EINLADUNG_AUFBEWAHREN_WOCHEN` alt sind, gehören zu längst vergangenen Festtagen. Alle anderen Briefe bleiben.
 * Liefert denselben Stand, wenn nichts zu tun ist.
 */
export function raeumeEinladungenAuf(stand: Spielstand): Spielstand {
  const alt = (b: Brief) => b.art === 'einladung' && stand.woche - b.woche >= EINLADUNG_AUFBEWAHREN_WOCHEN;
  return stand.post.some(alt) ? { ...stand, post: stand.post.filter((b) => !alt(b)) } : stand;
}

export function markiereGelesen(stand: Spielstand, briefId: string): Spielstand {
  if (!stand.post.some((b) => b.id === briefId)) throw new Spielfehler('unbekannterBrief', `Brief ${briefId} gibt es nicht.`);
  return { ...stand, post: stand.post.map((b) => (b.id === briefId ? { ...b, gelesen: true } : b)) };
}

export function markiereAlleGelesen(stand: Spielstand): Spielstand {
  return { ...stand, post: stand.post.map((b) => (b.gelesen ? b : { ...b, gelesen: true })) };
}

/** Zahl der ungelesenen Briefe (Höhe des Poststapels, Zahl am Postsymbol). */
export function ungelesenePost(stand: Spielstand): number {
  return stand.post.filter((b) => !b.gelesen).length;
}
