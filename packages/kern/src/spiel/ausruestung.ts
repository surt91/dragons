/**
 * Ausrüstung für Abenteuer (design/systeme/abenteuer.md, „Besitz“ und „Herkunft der Gegenstände“): Gegenstände gehören
 * dem Gestüt (`stand.ausfluege.gegenstaende`), jeder Drache hat sie auf dem Ausflug dabei, und sie werden nicht
 * verbraucht. Sie sind Schlüssel für Szenen, nie Leistungsboni. Alltägliches verkauft der Händler (`GEGENSTAENDE`,
 * Herkunft „haendler“), Besonderes findet man nur.
 */
import { ABENTEUER_TEXTE, GEGENSTAENDE, GEGENSTAND_IDS, type GegenstandHerkunft, type GegenstandId } from './daten/abenteuer.ts';
import { preisNachGrad, stellwerte } from './stellwerte.ts';
import { type Spielstand, Spielfehler } from './typen.ts';

export interface GegenstandInfo {
  readonly id: GegenstandId;
  readonly name: string;
  readonly beschreibung: string;
  readonly besessen: boolean;
  /** Preis beim Händler, `null` bei Fundstücken und Gefertigtem. */
  readonly preis: number | null;
  /** Woher er kommt: Händler, Fund oder Werkbank (gefertigt). */
  readonly herkunft: GegenstandHerkunft['art'];
}

/** Preis beim Händler nach dem Grad (`stellwerte`), `null` bei Fundstücken. */
function preisVon(stand: Spielstand, h: GegenstandHerkunft): number | null {
  switch (h.art) {
    case 'haendler': return preisNachGrad(stellwerte(stand), h.preis);
    case 'fund': return null;
    case 'werkbank': return null;
    default: return h satisfies never;
  }
}

function info(stand: Spielstand, id: GegenstandId): GegenstandInfo {
  const def = GEGENSTAENDE[id];
  return {
    id, name: def.name, beschreibung: def.beschreibung, besessen: stand.ausfluege.gegenstaende.includes(id), preis: preisVon(stand, def.herkunft),
    herkunft: def.herkunft.art,
  };
}

/** Was das Gestüt besitzt, in der Reihenfolge des Katalogs (Händlerware und Gefundenes). */
export function ausruestung(stand: Spielstand): GegenstandInfo[] {
  return GEGENSTAND_IDS.filter((id) => stand.ausfluege.gegenstaende.includes(id)).map((id) => info(stand, id));
}

/** Angebot des Händlers: alle Händlerwaren mit Preis, `besessen` und dem Grund, warum der Kauf nicht geht. */
export function gegenstandsAngebot(stand: Spielstand): (GegenstandInfo & { readonly grund: string | null })[] {
  return GEGENSTAND_IDS.filter((id) => preisVon(stand, GEGENSTAENDE[id].herkunft) !== null)
    .map((id) => ({ ...info(stand, id), grund: pruefeGegenstandkauf(stand, id) }));
}

/** Prüft den Kauf eines Gegenstands beim Händler; Grund oder `null`. */
export function pruefeGegenstandkauf(stand: Spielstand, id: string): string | null {
  if (!Object.hasOwn(GEGENSTAENDE, id)) return ABENTEUER_TEXTE.gegenstandUnbekannt;
  const g = id as GegenstandId;
  const preis = preisVon(stand, GEGENSTAENDE[g].herkunft);
  if (preis === null) return ABENTEUER_TEXTE.nichtZuKaufen;
  if (stand.ausfluege.gegenstaende.includes(g)) return ABENTEUER_TEXTE.schonDa;
  if (stand.gestuet.geld < preis) return ABENTEUER_TEXTE.zuWenigGeld;
  return null;
}

/** Kauft einen Gegenstand beim Händler: Er gehört danach dem Gestüt. */
export function kaufeGegenstand(stand: Spielstand, id: string): Spielstand {
  const grund = pruefeGegenstandkauf(stand, id);
  if (grund) throw new Spielfehler('gegenstandNichtKaeuflich', grund);
  const g = id as GegenstandId;
  const preis = preisVon(stand, GEGENSTAENDE[g].herkunft)!;
  return {
    ...stand,
    gestuet: { ...stand.gestuet, geld: Math.round((stand.gestuet.geld - preis) * 10) / 10 },
    ausfluege: { ...stand.ausfluege, gegenstaende: [...stand.ausfluege.gegenstaende, g] },
  };
}
