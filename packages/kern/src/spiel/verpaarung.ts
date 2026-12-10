/**
 * Verpaarung (aufzucht.md, ADR 0007, 0012): Die Mutter ist immer ein eigenes Weibchen im Stall, das Gelege liegt
 * immer zu Hause. Vater ist ein eigenes Männchen, ein eingetragenes Halter-Männchen (Rückdeckung, höchstens zweimal
 * je Spieljahr, 40 Gold) oder ein Deckrüde aus dem Deckkatalog des Verbands (80–250 Gold, ein Gelege je Rüde und
 * Jahreszeit). Halter × Halter und Halter-Weibchen als Mutter gibt es nicht. Deckgebühren sind nur bei einem
 * Gelege fällig.
 */
import { erwarteteInzucht, trageEin } from '../abstammung.ts';
import { type Kreuzbarkeit, kreuzbarkeit } from '../kreuzbarkeit.ts';
import { BRUT } from './daten/aufzucht.ts';
import {
  type PartnerArt, deckruedAusKatalog, mitPartner, partnerArt, partnerGebuehr, pruefePartner,
} from './deckdienst.ts';
import { freieNester, istZuchtreif, kalender, mitDrache, zufallsstrom } from './grundlagen.ts';
import { type Drache, type Ei, type RivalenErstbegegnung, type Spielstand, Spielfehler } from './typen.ts';
import { gelegeChance, gelegeSpanne, legeEier } from './zucht.ts';
import { merkeRivalenBegegnungen, zuechter } from './rivalen.ts';
import { rivaleVon } from './wettbewerb-einheit.ts';
import { verbraucheDeckrecht } from './auftraege.ts';
import { abwesenheitsGrund } from './unterwegs.ts';

/** Prüft eine Verpaarung; liefert den Grund, warum sie nicht geht, oder `null`. */
export function pruefeVerpaarung(stand: Spielstand, mutterId: string, vaterId: string): string | null {
  const s = mitPartner(stand, vaterId);
  const m = s.drachen[mutterId];
  const v = s.drachen[vaterId];
  const art = partnerArt(stand, vaterId);
  if (!m || !v || (m.status !== 'stall' && m.status !== 'ruhestand') || art === null) {
    if (m?.status === 'halter') return 'Die Mutter muss in deinem Stall stehen.';
    return 'Der Vater gehört nicht zu deiner Zucht.';
  }
  if (mutterId === vaterId) return 'Ein Drache kann sich nicht mit sich selbst verpaaren.';
  if (m.geschlecht !== 'weiblich') return `${m.rufname} ist kein Weibchen.`;
  if (v.geschlecht !== 'maennlich') return `${v.rufname} ist kein Männchen.`;
  for (const d of [m, v]) if (d.status === 'ruhestand') return `${d.rufname} ist im Ruhestand.`;
  for (const d of [m, v]) {
    const weg = abwesenheitsGrund(stand, d.id);
    if (weg) return weg;
  }
  if (!istZuchtreif(m, s.woche)) return `${m.rufname} ist noch nicht zuchtreif.`;
  if (!istZuchtreif(v, s.woche)) return `${v.rufname} ist noch nicht zuchtreif.`;
  if (m.letzteVerpaarung === s.woche) return `${m.rufname} wurde diese Woche schon verpaart.`;
  if (m.letztesGelege !== null && s.woche - m.letztesGelege < BRUT.legepause) {
    const wieder = m.letztesGelege + BRUT.legepause;
    const k = kalender(wieder);
    return `${m.rufname} hat Legepause bis Woche ${k.wocheImJahr}, Jahr ${k.jahr}.`;
  }
  const partner = pruefePartner(stand, vaterId);
  if (partner) return partner;
  if (kreuzbarkeit(m.artanteile, v.artanteile).ritualNoetig) return 'Diese Kreuzung braucht ein Ritual, das es noch nicht gibt.';
  return null;
}

export interface Verpaarungsvorschau {
  readonly kreuzbarkeit: Kreuzbarkeit;
  /** Inzuchtkoeffizient, den der Nachwuchs hätte. */
  readonly inzucht: number;
  /** Chance auf ein Gelege. */
  readonly gelegeChance: number;
  readonly eier: { readonly min: number; readonly max: number };
  /** Freie Nester im Bruthaus (Eier kann man aber auch zwei Wochen lagern). */
  readonly freieNester: number;
  /** Eigenes Männchen, Rückdeckung oder Deckrüde des Verbands. */
  readonly partner: PartnerArt | null;
  /** Deckgebühr bei einem Gelege (0 bei eigenen Tieren). */
  readonly gebuehr: number;
  readonly grund: string | null;
}

/** Vorschau für die App (ohne Zufall): Kreuzbarkeit, Inzucht, Gelegechance, Eierzahl, Gebühr – auch mit Deckrüden. */
export function verpaarungsvorschau(stand: Spielstand, mutterId: string, vaterId: string): Verpaarungsvorschau {
  const s = mitPartner(stand, vaterId);
  const m = s.drachen[mutterId];
  const v = s.drachen[vaterId];
  if (!m) throw new Spielfehler('unbekannterDrache', `Drache ${mutterId} ist unbekannt.`);
  if (!v) throw new Spielfehler('unbekannterDrache', `Drache ${vaterId} ist unbekannt.`);
  const k = kreuzbarkeit(m.artanteile, v.artanteile);
  return {
    kreuzbarkeit: k,
    inzucht: erwarteteInzucht(s.stammbaum, mutterId, vaterId),
    gelegeChance: gelegeChance(s, m, v, k),
    eier: gelegeSpanne(m),
    freieNester: freieNester(stand),
    partner: partnerArt(stand, vaterId),
    gebuehr: partnerGebuehr(stand, vaterId),
    grund: pruefeVerpaarung(stand, mutterId, vaterId),
  };
}

export interface Verpaarungsergebnis {
  readonly erfolg: boolean;
  readonly eier: readonly Ei[];
  readonly text: string;
  /** Bezahlte Deckgebühr (nur bei einem Gelege). */
  readonly gebuehr: number;
}

/**
 * Verpaart zwei Tiere. Bei Erfolg legt die Mutter 1–3 Eier ins Bruthaus (zunächst ungebrütet). Mit einem Deckrüden
 * kommt dieser als fremdes Tier in Spielstand und Stammbaum; Rückdeckung und Deckrüde kosten bei einem Gelege die
 * Deckgebühr.
 */
export function verpaareDrachen(
  stand: Spielstand, mutterId: string, vaterId: string,
): { stand: Spielstand; ergebnis: Verpaarungsergebnis; neuerRivale: RivalenErstbegegnung | null } {
  const grund = pruefeVerpaarung(stand, mutterId, vaterId);
  if (grund) throw new Spielfehler('verpaarungNichtMoeglich', grund);
  const art = partnerArt(stand, vaterId)!;
  const gebuehr = partnerGebuehr(stand, vaterId);
  const strom = zufallsstrom(stand);
  let s = strom.stand;
  const z = strom.zufall;
  const m = s.drachen[mutterId]!;
  const v: Drache = s.drachen[vaterId] ?? deckruedAusKatalog(s.zufall.seed, vaterId)!;
  const k = kreuzbarkeit(m.artanteile, v.artanteile);

  if (!z.chance(gelegeChance(s, m, v, k))) {
    s = mitDrache(s, { ...m, letzteVerpaarung: s.woche });
    const kosten = art === 'eigen' ? '' : ' Die Deckgebühr entfällt.';
    return {
      stand: s,
      ergebnis: {
        erfolg: false, eier: [], gebuehr: 0,
        text: `${m.rufname} und ${v.rufname}: diesmal kein Gelege.${kosten} Nächste Woche könnt ihr es wieder versuchen.`,
      },
      neuerRivale: null,
    };
  }
  let neuerRivale: RivalenErstbegegnung | null = null;
  if (art === 'deckrued') {
    const gestuet = v.herkunftGestuet ?? deckruedAusKatalog(s.zufall.seed, v.id)?.herkunftGestuet;
    const rivale = gestuet ? rivaleVon(gestuet) : null;
    if (rivale && zuechter(rivale)) {
      // Vor dem Eintragen des Deckakts prüfen, sonst leitet `alleErstbegegnungen` ihn gleich selbst ab.
      const merke = merkeRivalenBegegnungen(s, [{ rivale, anlass: 'deckdienst', woche: s.woche, drache: v.rufname, unser: m.rufname }]);
      s = merke.stand;
      neuerRivale = merke.neu[0] ?? null;
    }
  }
  if (art === 'deckrued' && !s.drachen[v.id]) {
    s = mitDrache({ ...s, stammbaum: trageEin(s.stammbaum, v.id) }, v);
  }
  const nutztDeckrecht = art === 'deckrued' && s.auftraege.deckrechte > 0;
  if (art !== 'eigen') {
    s = {
      ...s,
      gestuet: { ...s.gestuet, geld: s.gestuet.geld - gebuehr },
      zucht: { ...s.zucht, deckakte: [...s.zucht.deckakte, { woche: s.woche, mutter: m.id, vater: v.id, art, gebuehr }] },
    };
    if (nutztDeckrecht) s = verbraucheDeckrecht(s);
  }
  const { min, max } = gelegeSpanne(m);
  const anzahl = z.ganzzahl(min, max);
  const r = legeEier(s, mutterId, vaterId, anzahl, z);
  const deck = art === 'rueckdeckung'
    ? ` Die Rückdeckung kostet ${gebuehr} Gold.`
    : art === 'deckrued'
      ? (nutztDeckrecht ? ` ${v.rufname} deckt über ein freies Deckrecht.` : ` ${v.rufname} kostet ${gebuehr} Gold Deckgebühr.`)
      : '';
  return {
    stand: r.stand,
    ergebnis: {
      erfolg: true, eier: r.eier, gebuehr: art === 'eigen' ? 0 : gebuehr,
      text: `${m.rufname} hat ${anzahl === 1 ? 'ein Ei' : `${anzahl} Eier`} gelegt, ${anzahl === 1 ? 'es wartet' : 'sie warten'} im Bruthaus.${deck}`,
    },
    neuerRivale,
  };
}
