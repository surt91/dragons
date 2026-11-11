/**
 * Post (raumansichten.md, Kontor): wie viele Briefe der Poststapel aufhebt.
 */

/** Höchstzahl gespeicherter Briefe; ältere gelesene fallen zuerst heraus. */
export const POST_MAX = 200;

/**
 * Höchstzahl der Berichte über einen Zeitraum (etwa ein Jahr Halte): Ältere fallen heraus (zuerst gelesene), damit
 * die Routine die übrige Post nicht verdrängt.
 */
export const ZEITRAUM_BRIEFE_MAX = 30;

/**
 * Einladungen zu Festtagen, die mindestens so viele Wochen zurückliegen (ein Spieljahr), fallen aus dem Poststapel:
 * Sie nennen nur Startgebühren und Preisgelder eines vergangenen Festtags; Urkunden und Ergebnisse bleiben.
 */
export const EINLADUNG_AUFBEWAHREN_WOCHEN = 24;
