export { bauen, statur, kopfPunkt, allePunkte } from './bauen.ts';
export type {
  Geometrie, Rechteck, Bein, Fluegel, FluegelFeld, Knochen, Kopf, KopfStachel, Horn, RueckenElement, Schwanzspitze, Bodenkontakt,
} from './typen.ts';
export type { Punkt } from './vektor.ts';
export type { Kontrollpunkt, Roehre } from './kurven.ts';
export { roehre, umriss, catmull, glaetten } from './kurven.ts';
export {
  POSEN, BEWEGTE_POSEN, GLEIT_HEBUNG, fluegelSchlag, fussBahn,
  type BauOptionen, type BeinArt, type FluegelArt, type Schlag,
} from './haltung.ts';
