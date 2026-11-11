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
