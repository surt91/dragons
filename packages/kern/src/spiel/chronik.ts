/**
 * Gestütschronik (ADR 0052): Beim Jahreswechsel hält der Stand die Zahlen des alten Jahres fest, die sich später nicht
 * mehr ableiten lassen (`mitChronikEintrag`). Die Seite dazu kommt nach 1.0; alles andere, was sie braucht (Ergebnisse,
 * Ahnengalerie, Farbschläge, erste Male), bleibt dauerhaft im Stand.
 */
import { CHRONIK } from './daten/chronik.ts';
import { kalender } from './grundlagen.ts';
import type { ChronikEintrag, Spielstand } from './typen.ts';

const imJahr = (woche: number, jahr: number): boolean => kalender(woche).jahr === jahr;

/** Die Zahlen eines Jahres; vollständig nur, solange das Archiv noch nichts vom Jahr entfernt hat. */
function gezaehlt(stand: Spielstand, jahr: number): Pick<ChronikEintrag, 'geburten' | 'beiHaltern' | 'abgegeben'> {
  const drachen = Object.values(stand.drachen);
  const geschluepft = drachen.filter((d) => d.herkunft === 'zucht' && imJahr(d.geschluepft, jahr));
  const beiHaltern = geschluepft.filter((d) => d.beiHalter?.weg === 'ei').length;
  return {
    geburten: geschluepft.length - beiHaltern,
    beiHaltern,
    abgegeben: drachen.filter((d) => d.lebensbuch.some((l) => l.art === 'abgabe' && imJahr(l.woche, jahr))).length,
  };
}

/**
 * Wochenablauf, nach der Abrechnung und vor dem Archiv: In der ersten Woche eines Jahres hält der Stand die Zahlen des
 * alten fest. Sonst derselbe Stand. Gekappt auf `CHRONIK.jahreMax` Jahre.
 */
export function mitChronikEintrag(stand: Spielstand): Spielstand {
  const heute = kalender(stand.woche);
  if (heute.wocheImJahr !== 1 || heute.jahr === 1) return stand;
  const jahr = heute.jahr - 1;
  const eintrag: ChronikEintrag = { jahr, ...gezaehlt(stand, jahr), ruf: stand.gestuet.ruf, gold: Math.round(stand.gestuet.geld) };
  return { ...stand, chronik: [...(stand.chronik ?? []), eintrag].slice(-CHRONIK.jahreMax) };
}
