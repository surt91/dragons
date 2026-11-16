/**
 * Abenteuer mit mehreren Stationen (ADR 0032): ein Eintrag in `ABENTEUER`, nach dem Muster der Schatzsuchen
 * (`schatzsuchen.ts`). Die Stationen sind gewöhnliche Ausflugsszenen; die Kette entsteht hier aus den Daten:
 *
 *   Gerücht → Station 1 → Station 2 → … → letzte Station abgeschlossen = Abenteuer abgeschlossen
 *
 * - Die erste Station verlangt das Gerücht des Abenteuers, jede weitere, dass die vorige abgeschlossen ist; dazu die
 *   Gegenstände in `braucht`. Jede Station kommt am Ziel vor allen anderen Szenen (`vorrang`).
 * - Eine Station mit `amSelbenTag` folgt ohne neuen Ausflugstag: Jede abschließende Wahl der Station davor nennt sie
 *   als Folgeszene. Eine Station ohne die Angabe beginnt einen neuen Ausflugstag (so trägt ein Abenteuer über mehrere
 *   Tage). Misslingt eine Probe, endet der Tag; beim nächsten Ausflug dorthin kommt dieselbe Station wieder.
 * - Wahlen können der Drache öffnen (`oeffnetDurch`), einen Beinamen vergeben (`beiname`) und ein besonderes Fundstück
 *   bringen, alles über die Felder der Ausflugsszenen.
 *
 * Der Katalog ist leer, bis die erste Geschichte mit ihren Bildern kommt (ADR 0032: Inhalte mit Geschichte gehen nicht
 * ohne ihre Bilder nach `main`). Die Tests füllen ihn mit kleinen Testdaten.
 */
import type { GegenstandId, GeruechtId } from './abenteuer.ts';
import {
  type AusflugSzeneDef, type AusflugVoraussetzung, type AusflugWahlDef, type AusflugWahlen, type AusflugszielId, bildeWahlenAb,
} from './ausfluege.ts';

/** Eine Station eines Abenteuers; ihre `id` ist die ID der Szene (gespeichert in `stand.ausfluege.erlebt`). */
export interface AbenteuerStation {
  readonly id: string;
  readonly ziel: AusflugszielId;
  readonly titel: string;
  readonly text: string;
  /** Gegenstände, ohne die die Station nicht vorkommt (das Abenteuerbuch nennt sie). */
  readonly braucht?: readonly GegenstandId[];
  readonly passtZu?: AusflugSzeneDef['passtZu'];
  /** Folgt am selben Tag auf die vorige Station; fehlt = beginnt einen neuen Ausflugstag. */
  readonly amSelbenTag?: true;
  readonly wahl: AusflugWahlen;
}

export interface AbenteuerDef {
  readonly name: string;
  /** Seite im Abenteuerbuch. */
  readonly ziel: AusflugszielId;
  /** Das Gerücht, das das Abenteuer ankündigt; ohne es kommt die erste Station nicht vor. */
  readonly geruecht: GeruechtId;
  readonly stationen: readonly AbenteuerStation[];
}

/** Die Abenteuer (ADR 0032). Leer, bis die erste Geschichte mit ihren Bildern kommt. */
export const ABENTEUER = {} as const satisfies Readonly<Record<string, AbenteuerDef>>;
export type AbenteuerId = keyof typeof ABENTEUER;
export const ABENTEUER_IDS: readonly AbenteuerId[] = Object.keys(ABENTEUER) as AbenteuerId[];

/**
 * Ein Abenteuer nach Kennung. Über diese Abfrage statt `ABENTEUER[id]`, solange der Katalog leer sein kann: Dann ist
 * `AbenteuerId` `never`, und der Typ kennt keine Felder des Eintrags.
 */
export function abenteuerDef(id: AbenteuerId): AbenteuerDef {
  return ABENTEUER[id];
}

/**
 * Die Szenen eines Abenteuers: je Station eine Ausflugsszene mit den Voraussetzungen der Kette (Gerücht bzw. vorige
 * Station abgeschlossen, dazu `braucht`) und Vorrang am Ziel. Folgt die nächste Station am selben Tag, nennt jede
 * abschließende Wahl sie als Folgeszene.
 */
export function abenteuerSzenen(def: AbenteuerDef): AusflugSzeneDef[] {
  return def.stationen.map((station, i): AusflugSzeneDef => {
    const kette: AusflugVoraussetzung = i === 0
      ? { art: 'geruecht', geruecht: def.geruecht }
      : { art: 'abgeschlossen', szene: def.stationen[i - 1]!.id };
    const naechste = def.stationen[i + 1];
    const mitFolge = (w: AusflugWahlDef): AusflugWahlDef => (naechste?.amSelbenTag && w.ergebnis.schliesstAb
      ? { ...w, ergebnis: { ...w.ergebnis, folge: naechste.id } }
      : w);
    return {
      id: station.id, ziel: station.ziel, titel: station.titel, text: station.text, vorrang: true,
      ...(station.passtZu ? { passtZu: station.passtZu } : {}),
      voraussetzungen: [kette, ...(station.braucht ?? []).map((gegenstand): AusflugVoraussetzung => ({ art: 'gegenstand', gegenstand }))],
      wahl: bildeWahlenAb(station.wahl, mitFolge),
    };
  });
}
