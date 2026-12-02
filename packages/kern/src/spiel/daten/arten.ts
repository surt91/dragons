/**
 * Die spielbaren Arten (ADR 0017): genau eine Liste. Alle Tabellen je Art im Spiel (Idealstandard, NPC-Werte,
 * Artklassen, Händler, Deckkatalog …) sind vollständige `Record`s über `SpielArt`; fehlt einer Art ein Eintrag, meldet
 * das der Compiler. Seit dem Himmelsdrachen (ADR 0029) sind alle Arten des Genetik-Katalogs (`ARTEN`) im Spiel; Arten
 * des Verwandtschaftsbaums ohne Gen-Cluster (Frost-, Gezeitendrache) sind es nicht.
 */
import type { ArtId } from '../../daten/referenz-aussehen.ts';

/**
 * Spielbare Arten. Die Reihenfolge der verbreiteten Arten ist die Reihenfolge der Zufallsauswahl bei Händler,
 * Deckkatalog und NPC-Feldern – nicht umstellen, sonst ändern sich alle Spiele mit demselben Seed.
 */
export const SPIEL_ARTEN = ['glutdrache', 'wyvern', 'funkendrache', 'lindwurm', 'himmelsdrache'] as const satisfies readonly ArtId[];
export type SpielArt = (typeof SPIEL_ARTEN)[number];

/**
 * Wie verbreitet eine Art im Land ist:
 * - `verbreitet`: Die Gestüte des Landes züchten sie. Sie steht im gemischten Händlerangebot und im Deckkatalog, ist
 *   Lieblingsart von Rivalen und tritt in der offenen Schauklasse an.
 * - `selten`: Kaum ein Gestüt züchtet sie. Ab dem Ruf `abRuf` bringt der Händler bei jeder Auffrischung zusätzlich
 *   ein Tier der Art mit, und der Deckkatalog führt je Jahreszeit zusätzlich einen Rüden der Art.
 */
export type Verbreitung = { readonly art: 'verbreitet' } | { readonly art: 'selten'; readonly abRuf: number };

export interface SpielArtDef {
  readonly verbreitung: Verbreitung;
}

/**
 * Daten je spielbarer Art. Die drei Arten des Langzeit-Slice sind verbreitet; der Lindwurm ist selten und kommt
 * mit der Regionalliga ins Spiel (Annahme in ADR 0017). Der Himmelsdrache ist selten und eine Art der höheren Ligen:
 * Händler und Deckkatalog führen ihn ab Ruf 40, mitten in der Regionalliga (vorläufig, ADR 0029).
 */
export const SPIEL_ART: Readonly<Record<SpielArt, SpielArtDef>> = {
  glutdrache: { verbreitung: { art: 'verbreitet' } },
  wyvern: { verbreitung: { art: 'verbreitet' } },
  funkendrache: { verbreitung: { art: 'verbreitet' } },
  lindwurm: { verbreitung: { art: 'selten', abRuf: 25 } },
  himmelsdrache: { verbreitung: { art: 'selten', abRuf: 40 } },
};

/** Artname im Genitiv („des Funkendrachen“, „des Lindwurms“) – vollständig über alle Arten. */
export const ART_GENITIV: Readonly<Record<ArtId, string>> = {
  glutdrache: 'Glutdrachen',
  wyvern: 'Wyvern',
  funkendrache: 'Funkendrachen',
  lindwurm: 'Lindwurms',
  himmelsdrache: 'Himmelsdrachen',
};

/** Ist die Art im Spiel? (Grenze zwischen Genetik-Katalog und Spielregeln.) */
export function istSpielArt(art: string | null | undefined): art is SpielArt {
  return art != null && (SPIEL_ARTEN as readonly string[]).includes(art);
}

/** Verbreitete Arten in der Reihenfolge von `SPIEL_ARTEN` (gemischtes Angebot, Deckkatalog, offene Klasse der NPCs). */
export const VERBREITETE_ARTEN: readonly SpielArt[] = SPIEL_ARTEN.filter((a) => SPIEL_ART[a].verbreitung.art === 'verbreitet');

/** Seltene Arten mit dem Ruf, ab dem Händler und Deckkatalog sie zusätzlich anbieten. */
export const SELTENE_ARTEN: readonly { readonly art: SpielArt; readonly abRuf: number }[] = SPIEL_ARTEN.flatMap((art) => {
  const v = SPIEL_ART[art].verbreitung;
  return v.art === 'selten' ? [{ art, abRuf: v.abRuf }] : [];
});
