export { bauen, statur, kopfPunkt, allePunkte, tuerHoehe } from './bauen.ts';
export {
  HALTUNGSPROFILE, haltungsprofil, nackenForm, rollWinkel,
  type Haltungsprofil, type Posenprofil, type Gelenkkette, type Lage, type Leibfuehrung, type HalsZiel, type SchwanzForm,
} from './profil.ts';
export type {
  Geometrie, Rechteck, Bein, Fluegel, FluegelFeld, Knochen, Kopf, KopfStachel, Horn, RueckenElement, Schwanzspitze, Bodenkontakt,
} from './typen.ts';
export type { Punkt } from './vektor.ts';
export type { Kontrollpunkt, Roehre } from './kurven.ts';
export { roehre, umriss, catmull, glaetten } from './kurven.ts';
export {
  POSEN, BEWEGTE_POSEN, BOXTUER_VARIANTEN, GLEIT_HEBUNG, fluegelSchlag, fussBahn,
  type BauOptionen, type BeinArt, type BoxtuerVariante, type FluegelArt, type Schlag,
} from './haltung.ts';
