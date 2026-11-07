/**
 * Post statt nur Wochenbericht (raumansichten.md, Kontor): Briefe vom Stallburschen (Wochenbrief),
 * vom Verband (Mitteilungen, Registrierung), Einladungen zu Veranstaltungen, Urkunden und Abschiedsbriefe.
 */
import { type Brief, type Spielstand, Spielfehler } from './typen.ts';

/** Höchstzahl gespeicherter Briefe; ältere gelesene fallen zuerst heraus. */
export const POST_MAX = 200;

export const ABSENDER = {
  stallbursche: 'Stallbursche Jost',
  verband: 'Verband der Drachenzüchter',
  festkomitee: 'Festkomitee',
} as const;

export type BriefEntwurf = Omit<Brief, 'id' | 'woche' | 'gelesen'>;

/** Legt einen neuen, ungelesenen Brief in den Poststapel (Woche = aktuelle Woche). */
export function schreibeBrief(stand: Spielstand, entwurf: BriefEntwurf): Spielstand {
  const n = stand.post.filter((b) => b.woche === stand.woche).length + 1;
  const brief: Brief = { id: `B${stand.woche}-${n}`, woche: stand.woche, gelesen: false, ...entwurf };
  let post = [...stand.post, brief];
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
