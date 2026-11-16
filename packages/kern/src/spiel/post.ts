/**
 * Post (raumansichten.md, Kontor): Briefe vom Stallburschen (Bericht über den Zeitraum seit dem letzten Halt),
 * vom Verband (Mitteilungen, Registrierung), Einladungen zu Festtagen, Urkunden, Schlupf- und Halterbriefe,
 * Bindungsmomente und Abschiedsbriefe.
 */
import { AMTLICHER_GRUSS, BRIEF_TON, EINLADUNG_AUFBEWAHREN_WOCHEN, POST_MAX, ZEITRAUM_BRIEFE_MAX } from './daten/post.ts';
import { RIVALEN_POST } from './daten/rivalen.ts';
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
 * Legt einen neuen, ungelesenen Brief in den Poststapel (Woche = aktuelle Woche, Ton nach `BRIEF_TON`). Briefe der
 * Rivalen (ADR 0027) zählen eigens (`B<Woche>-R<n>`): So verschieben sie die Kennungen der übrigen Briefe nicht, und
 * ein Spiel verläuft mit und ohne sie gleich.
 */
export function schreibeBrief(stand: Spielstand, entwurf: BriefEntwurf): Spielstand {
  const rivale = entwurf.art === 'rivale';
  const n = stand.post.filter((b) => b.woche === stand.woche && (b.art === 'rivale') === rivale).length + 1;
  const brief: Brief = {
    id: `B${stand.woche}-${rivale ? 'R' : ''}${n}`, woche: stand.woche, gelesen: false, ...entwurf, ton: BRIEF_TON[entwurf.art].ton,
  };
  let post = [...stand.post, brief];
  const routine = (b: Brief) => b.art === 'zeitraum' || b.art === 'wochenbrief';
  while (post.filter(routine).length > ZEITRAUM_BRIEFE_MAX) {
    const i = post.findIndex((b) => routine(b) && b.gelesen);
    const k = i >= 0 ? i : post.findIndex(routine);
    post = post.filter((_, j) => j !== k);
  }
  // Briefe, die der Schubladenschrank des Trophäenzimmers aufbewahrt, fallen nicht heraus (höchstens
  // `ERINNERUNGSWAND.briefeHoechstens`, weniger als `POST_MAX`). Briefe der Rivalen zählen hier nicht mit: Sie haben
  // eine eigene Grenze und verdrängen keine andere Post.
  const aufbewahrt = aufbewahrteBriefe(stand);
  const vomRivalen = (b: Brief) => b.art === 'rivale';
  while (post.filter((b) => !vomRivalen(b)).length > POST_MAX) {
    const i = post.findIndex((b) => !vomRivalen(b) && b.gelesen && !aufbewahrt.has(b.id));
    const j = i >= 0 ? i : post.findIndex((b) => !vomRivalen(b) && !aufbewahrt.has(b.id));
    if (j < 0) break;
    post = post.filter((_, k) => k !== j);
  }
  while (post.filter(vomRivalen).length > RIVALEN_POST.aufbewahren) {
    const i = post.findIndex((b) => vomRivalen(b) && b.gelesen);
    const j = i >= 0 ? i : post.findIndex(vomRivalen);
    post = post.filter((_, k) => k !== j);
  }
  return { ...stand, post };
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
