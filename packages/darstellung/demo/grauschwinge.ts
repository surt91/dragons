/**
 * Aussehen der Grauschwinge für die Prüfbögen (knochenfarben, ohne Hörner und Kamm), wie der Gegner
 * `GRAUSCHWINGE_GEGNER` in der App (`packages/app/src/fenster/ProbeFenster.svelte`).
 */
import { type Aussehen, REFERENZ_AUSSEHEN } from '@drachen/kern';

export const GRAUSCHWINGE: Aussehen = {
  ...REFERENZ_AUSSEHEN.glutdrache,
  kopfTyp: 'schlank', kopfLaenge: 78, kopfHoehe: 36, schnauze: 1.05, beinDicke: 0.78, hornLaenge: 0, kamm: 0, wangenStacheln: 0,
  rueckenTyp: 'keine', rueckenGroesse: 0, schwanzSpitze: 'keine', spitzenGroesse: 0,
  farbe: { h: 40, s: 0.18, l: 0.80 }, bauch: { h: 42, s: 0.14, l: 0.85 }, haut: { h: 40, s: 0.16, l: 0.80 },
  horn: { h: 38, s: 0.16, l: 0.74 }, auge: { h: 205, s: 0.65, l: 0.78 },
  muster: { ...REFERENZ_AUSSEHEN.glutdrache.muster, kontrast: 0 }, schillern: 0,
};
