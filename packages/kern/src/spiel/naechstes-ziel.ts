/**
 * Nächstes Ziel (G8, ADR 0030): Woran arbeitet das Gestüt gerade? Eine reine Abfrage vorhandener Fortschritte, die
 * höchstens ein langfristiges Ziel wählt – für den einen Zettel an der Pinnwand, ohne eigene Regel und ohne Belohnung.
 *
 * - **Kandidaten** (`ZIEL_ARTEN`): die nächste Liga, der am weitesten gediehene Farbschlag (nur nach dem Wissen des
 *   Spielers, `farbschlagFortschritt`) und der Drache, der dem Ehrengast am nächsten ist. Jedes erst ab `ZIEL_AB`.
 * - **Wahl:** das Ziel mit dem größten erfüllten Anteil, bei Gleichstand das frühere in `ZIEL_ARTEN`. Die Anteile folgen
 *   den Zahlen auf dem Zettel und wachsen meist nur; deshalb wechselt er selten, ohne dass etwas gespeichert wird.
 * - **Anmeldbarer Farbschlag:** Er ist fertig gezüchtet und steht zurück, solange noch ein Farbschlag in Arbeit oder eine
 *   Liga offen ist. Sonst hinge er, bis der Spieler ihn anmeldet, auch wenn er ihn gar nicht will.
 */
import { FARBSCHLAG } from './daten/zucht.ts';
import { ZIEL_AB, ZIEL_ARTEN, type ZielArt } from './daten/pinnwand.ts';
import { EHRENGAST, LIGA_REIHENFOLGE, LIGEN } from './daten/wettbewerb.ts';
import { ehrengastWeg } from './ehrengast.ts';
import { type FarbschlagFortschritt, farbschlagFortschritt } from './farbschlag.ts';
import { idNummer, stallDrachen } from './grundlagen.ts';
import type { Drache, Liga, Spielstand } from './typen.ts';

export type NaechstesZiel =
  | { readonly art: 'liga'; readonly anteil: number; readonly liga: Liga; readonly ist: number; readonly soll: number }
  | { readonly art: 'farbschlag'; readonly anteil: number; readonly farbschlag: FarbschlagFortschritt }
  | { readonly art: 'ehrengast'; readonly anteil: number; readonly drache: Drache; readonly ist: number; readonly soll: number };

/** Erstes Ziel mit dem größten Anteil (die Reihenfolge entscheidet bei Gleichstand). */
function weitestes<Z extends NaechstesZiel>(ziele: readonly Z[]): Z | null {
  return ziele.reduce<Z | null>((bestes, z) => (bestes === null || z.anteil > bestes.anteil ? z : bestes), null);
}

/** Der Ruf-Deckel jeder Liga reicht bis zur Schwelle der nächsten: Das Ziel ist immer über die offenen Ligen erreichbar. */
function ligaZiel(stand: Spielstand): NaechstesZiel | null {
  const ruf = stand.gestuet.ruf;
  const liga = LIGA_REIHENFOLGE.find((l) => LIGEN[l].rufMindestens > ruf);
  if (!liga || stand.wettbewerb.ergebnisse.length < ZIEL_AB.liga) return null;
  const soll = LIGEN[liga].rufMindestens;
  return { art: 'liga', anteil: ruf / soll, liga, ist: ruf, soll };
}

/** Tiere und Generationen müssen beide reichen; der schwächere Teil zählt. Anmeldbares nur, wenn sonst nichts offen ist. */
function farbschlagZiel(stand: Spielstand): NaechstesZiel | null {
  const begonnen = farbschlagFortschritt(stand).filter((f) => !f.anerkannt && f.tiere.length >= ZIEL_AB.farbschlag);
  const inArbeit = begonnen.filter((f) => !f.bereit);
  const zeigbar = inArbeit.length > 0 || ligaZiel(stand) ? inArbeit : begonnen;
  return weitestes(zeigbar
    .map((f) => ({
      art: 'farbschlag' as const, farbschlag: f,
      anteil: Math.min(1, f.tiere.length / FARBSCHLAG.mindestTiere, f.generationen / FARBSCHLAG.mindestGenerationen),
    })));
}

/** Nur solange die Liga der Einladung dem Gestüt verschlossen ist; bei gleich vielen Bedingungen der ältere Eintrag. */
function ehrengastZiel(stand: Spielstand): NaechstesZiel | null {
  if (stand.gestuet.ruf >= LIGEN[EHRENGAST.liga].rufMindestens) return null;
  return weitestes(stallDrachen(stand).sort((a, b) => idNummer(a.id) - idNummer(b.id)).flatMap((drache) => {
    const weg = ehrengastWeg(stand, drache);
    const ist = weg.schritte.filter((x) => x.erfuellt).length;
    const soll = weg.schritte.length;
    return weg.eingeladen === null && ist >= ZIEL_AB.ehrengast ? [{ art: 'ehrengast' as const, anteil: ist / soll, drache, ist, soll }] : [];
  }));
}

const ZIELE = {
  liga: ligaZiel,
  farbschlag: farbschlagZiel,
  ehrengast: ehrengastZiel,
} as const satisfies Readonly<Record<ZielArt, (stand: Spielstand) => NaechstesZiel | null>>;

/** Das Ziel, das am nächsten ist, oder `null`, wenn keines begonnen oder alles erreicht ist. */
export function naechstesZiel(stand: Spielstand): NaechstesZiel | null {
  return weitestes(ZIEL_ARTEN.flatMap((art) => ZIELE[art](stand) ?? []));
}
