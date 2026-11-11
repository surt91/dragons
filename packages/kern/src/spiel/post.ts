/**
 * Post (raumansichten.md, Kontor): Briefe vom Stallburschen (Bericht über den Zeitraum seit dem letzten Halt),
 * vom Verband (Mitteilungen, Registrierung), Einladungen zu Festtagen, Urkunden, Schlupf- und Halterbriefe,
 * Bindungsmomente und Abschiedsbriefe.
 */
import { POST_MAX, ZEITRAUM_BRIEFE_MAX } from './daten/post.ts';
import { type Brief, type Spielstand, Spielfehler } from './typen.ts';

export { POST_MAX, ZEITRAUM_BRIEFE_MAX };

export const ABSENDER = {
  stallbursche: 'Stallbursche Jost',
  verband: 'Verband der Drachenzüchter',
  festkomitee: 'Festkomitee',
} as const;

export type BriefEntwurf = Omit<Brief, 'id' | 'woche' | 'gelesen'>;

/**
 * Briefschluss als eigener Absatz: Grußformel und Name auf getrennten Zeilen („Herzliche Grüße aus Heiligenbronn“,
 * darunter „Pfarrer Anselm“). Die Anzeige bricht einfache Zeilenumbrüche innerhalb eines Absatzes um.
 */
export function briefschluss(gruss: string, name: string): string {
  return `${gruss}\n${name}`;
}

/** Legt einen neuen, ungelesenen Brief in den Poststapel (Woche = aktuelle Woche). */
export function schreibeBrief(stand: Spielstand, entwurf: BriefEntwurf): Spielstand {
  const n = stand.post.filter((b) => b.woche === stand.woche).length + 1;
  const brief: Brief = { id: `B${stand.woche}-${n}`, woche: stand.woche, gelesen: false, ...entwurf };
  let post = [...stand.post, brief];
  const routine = (b: Brief) => b.art === 'zeitraum' || b.art === 'wochenbrief';
  while (post.filter(routine).length > ZEITRAUM_BRIEFE_MAX) {
    const i = post.findIndex((b) => routine(b) && b.gelesen);
    const k = i >= 0 ? i : post.findIndex(routine);
    post = post.filter((_, j) => j !== k);
  }
  while (post.length > POST_MAX) {
    const i = post.findIndex((b) => b.gelesen);
    post = post.filter((_, k) => k !== (i >= 0 ? i : 0));
  }
  return { ...stand, post };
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
