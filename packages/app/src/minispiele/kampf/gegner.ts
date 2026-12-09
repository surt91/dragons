/**
 * Der Gegner im Kampf, wie ihn das Minispiel zeigt: Name, Gestüt, Art und Aussehen. Ist er das Aushängeschild eines
 * Rivalen (ADR 0027), trägt er dessen Namen und Aussehen; sonst steht er mit dem Referenzaussehen seiner Art im Ring
 * (Gegner haben kein eigenes Genom). Abgesetzt vom eigenen Drachen ist er durch die Farbe seiner Bänder.
 */
import type { Teilesatz } from '../../lib/drachenbilder.ts';
import { type ArtId, type AushaengeschildImFeld, type Aussehen, type GegnerAnzeige, REFERENZ_AUSSEHEN } from '@drachen/kern';

export interface KampfGegner {
  readonly name: string;
  readonly gestuet: string;
  readonly art: ArtId;
  readonly aussehen: Aussehen;
  readonly schild: AushaengeschildImFeld | null;
  /** Teilesatz, mit dem der Gegner gezeichnet wird (Grauschwinge: Skelett). */
  readonly teilesatz: Teilesatz;
  /** Größe im Kampf im Verhältnis zum eigenen Drachen (1 = gleich groß; Grauschwinge 2, ADR 0032/Q8). */
  readonly massstab: number;
}

/**
 * Aus dem Gegner der Aufgabe (`Minispielaufgabe.gegner`) und, beim Start, seiner Anzeige mit Aushängeschild
 * (`Startvorbereitung.kampfgegner`).
 */
export function kampfGegner(g: { readonly name: string; readonly gestuet: string; readonly art: ArtId }, anzeige: GegnerAnzeige | null = null): KampfGegner {
  const schild = anzeige?.aushaengeschild ?? null;
  return {
    name: anzeige?.name ?? g.name, gestuet: anzeige?.gestuet ?? g.gestuet, art: g.art,
    aussehen: schild?.imJahr.aussehen ?? REFERENZ_AUSSEHEN[g.art], schild, massstab: 1, teilesatz: 'lebend',
  };
}
