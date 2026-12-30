/** Faktoren des Basiswerts, die in jeder Disziplin gleich rechnen: Tagesform, Erfahrung und gelernte Techniken. */
import { technikWirkung } from '../besondere-tage.ts';
import { TAGESFORM_JE_ERSCHOEPFUNG } from '../daten/wettbewerb.ts';
import { erfahrungsFaktor, stimmungDef } from '../drachenleben.ts';
import type { Veranstaltung } from '../festtage.ts';
import type { Drache } from '../typen.ts';
import type { Faktoren } from './schnittstelle.ts';

export function faktoren(d: Drache, v: Veranstaltung): Faktoren {
  return {
    tagesform: Math.round((1 - TAGESFORM_JE_ERSCHOEPFUNG * d.erschoepfung) * stimmungDef(d.stimmung).tagesform * 10000) / 10000,
    erfahrung: erfahrungsFaktor(d.erfahrung[v.disziplin]), handhabung: technikWirkung(d, v).handhabung,
  };
}
