/**
 * Kleine Gesten in der Box (ADR 0062): Bürste und Ball sind nur zum Liebhaben da und ändern nichts am Spielstand. Je
 * Gegenstand und Bindungsstufe ein Satz, wie der Drache darauf reagiert (`{name}`, `{er}`, `{ihm}` nach `fuelleText`).
 */
import { type Bindungsstufe, type Drache, bindungsstufe, fuelleText } from '@drachen/kern';

export type Geste = 'buerste' | 'ball';

const GESTEN: Readonly<Record<Geste, Readonly<Record<Bindungsstufe, string>>>> = {
  buerste: {
    scheu: '{name} schnuppert an der Bürste und weicht einen Schritt zurück.',
    vertraut: '{name} hält still und lässt sich den Rücken bürsten.',
    verbunden: '{name} lehnt sich gegen die Bürste, bis du fast umfällst.',
    seelenband: '{name} schließt die Augen und brummt, noch bevor die Bürste {ihn} berührt.',
  },
  ball: {
    scheu: '{name} sieht dem Ball nach und bleibt lieber sitzen.',
    vertraut: '{name} stupst den Ball zu dir zurück.',
    verbunden: '{name} jagt dem Ball nach und bringt ihn stolz zurück.',
    seelenband: '{name} hat den Ball schon im Maul, bevor du ihn wirfst.',
  },
};

export function gestenText(geste: Geste, d: Drache): string {
  return fuelleText(GESTEN[geste][bindungsstufe(d.bindung)], d);
}
