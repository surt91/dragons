/** Adressen der Musikstücke (`src/musik/musik-<stück>.opus`, erzeugt mit `werkzeuge/musik/`); geladen wird erst, was spielt. */
import type { Musikstueck } from './musikwahl.ts';

const DATEIEN = import.meta.glob<string>('../musik/*.opus', { eager: true, query: '?url', import: 'default' });

export const musikAdresse = (stueck: Musikstueck): string | undefined => DATEIEN[`../musik/musik-${stueck}.opus`];
